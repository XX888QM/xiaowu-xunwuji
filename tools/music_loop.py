"""计算游戏配乐的节拍、循环切点和响度。直接运行可检查循环接缝。"""
import re
import subprocess

import numpy as np


HOP = 0.01  # 分析用的帧间隔（秒，大约；实际取整到采样点，features 会把实际值返回）


def features(mono, sr):
    """每 10ms 一帧：48 个频带的对数能量（归一化）+ 起音强度（频谱变亮了多少）。"""
    hop = int(sr * HOP)
    win = 2048
    n = 1 + (len(mono) - win) // hop
    if n < 1:
        raise ValueError('音频长度不足一帧')
    # 一次只对 128 帧做变换。完整乐曲只保留频带均值，不创建整首的采样索引和复数频谱。
    window = np.hanning(win)
    edges = np.unique(np.geomspace(2, win // 2, 49).astype(int))
    bands = np.empty((n, len(edges) - 1), dtype=np.float32)
    frames = np.lib.stride_tricks.sliding_window_view(mono, win)[::hop]
    for i in range(0, n, 128):
        mag = np.abs(np.fft.rfft(frames[i:i + 128] * window, axis=1)).astype(np.float32)
        for k, (a, b) in enumerate(zip(edges[:-1], edges[1:])):
            bands[i:i + len(mag), k] = mag[:, a:b].mean(axis=1)
    logb = np.log1p(bands * 20)
    flux = np.maximum(0, np.diff(logb, axis=0, prepend=logb[:1])).sum(axis=1)
    feat = logb - logb.mean(axis=1, keepdims=True)
    feat /= np.linalg.norm(feat, axis=1, keepdims=True) + 1e-6
    return feat, flux, hop / sr


def beat_seconds(flux, bpm, hop):
    """实际一拍多长：起音强度的自相关，在“名义 16 拍”左右 ±5% 里找峰（看 16 拍比看 1 拍准 16 倍）。"""
    x = flux - flux.mean()
    size = 1 << int(np.ceil(np.log2(len(x) * 2)))
    spec = np.fft.rfft(x, size)
    acf = np.fft.irfft(spec * np.conj(spec))[: len(x)]
    nominal = 16 * 60.0 / bpm / hop
    lo, hi = int(nominal * 0.95), int(nominal * 1.05)
    k = lo + int(np.argmax(acf[lo:hi + 1]))
    if lo < k < hi:  # 抛物线插值到不足一帧
        a, b, c = acf[k - 1], acf[k], acf[k + 1]
        k = k + 0.5 * (a - c) / (a - 2 * b + c + 1e-9)
    return k * hop / 16, float(acf[int(round(k))] / (acf[0] + 1e-9))


def loop_cut(y, sr, bpm, want=(44.0, 68.0), intro=8.0, outro=4.0, window=3.0):
    """从 y（[样本, 声道]）里切一段能首尾相接的整句（4 小节的整数倍）。返回 (循环好的音频, 信息)。"""
    mono = y.mean(axis=1)
    # 有些音轨在结尾留几秒静音：先去掉，outro 从真正的结尾往前算
    loud = np.flatnonzero(np.abs(mono) > 0.01)
    if len(loud):
        y, mono = y[: loud[-1] + 1], mono[: loud[-1] + 1]
    feat, flux, hop = features(mono, sr)
    beat, strength = beat_seconds(flux, bpm, hop)
    bar = beat * 4
    total = len(feat)
    w = int(window / hop)
    best = None
    for bars in range(4 * int(np.ceil(want[0] / bar / 4)), int(want[1] / bar) + 1, 4):
        centre = bars * bar / hop
        tol = max(2, int(centre * 0.004))  # 节拍已经量准了，长度只留 ±0.4% 微调
        for lag in range(int(centre) - tol, int(centre) + tol + 1):
            first = int(intro / hop)
            last = total - lag - w - int(outro / hop)
            if last <= first:
                continue
            sim = np.einsum('ij,ij->i', feat[first:last + w], feat[first + lag:last + w + lag])
            run = np.convolve(sim, np.ones(w, dtype=np.float32) / w, mode='valid')[: last - first]
            t = int(np.argmax(run))
            # 一样像的话要长的那段（循环长一点不容易听腻）：每多 1 秒加 0.002
            score = float(run[t]) + 0.002 * (bars * bar - want[0])
            if best is None or score > best[0]:
                best = (score, first + t, lag, bars, float(run[t]))
    if best is None:
        raise RuntimeError('音频太短，切不出循环')
    _, t0, lag, bars, sim = best
    start = int(round(t0 * hop * sr))
    length = int(round(lag * hop * sr))
    xf = int(beat * 2 * sr)  # 交叉淡化 2 拍
    out = y[start:start + length].copy()
    ramp = np.linspace(0, 1, xf, dtype=np.float32)[:, None]
    out[:xf] = y[start + length:start + length + xf] * (1 - ramp) + out[:xf] * ramp
    return out, dict(bpm=round(float(60 / beat), 2), beat_strength=round(strength, 3), bars=bars, seconds=round(length / sr, 2),
                     start=round(start / sr, 2), similarity=round(sim, 3))


def lufs(path):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                         capture_output=True, text=True, check=True).stderr
    tail = out[out.rfind('Summary:'):]
    loud = re.search(r'I:\s+(-?[\d.]+) LUFS', tail)
    peak = re.search(r'Peak:\s+(-?[\d.]+) dBFS', tail)
    if not loud or not peak:
        raise ValueError('无法测量有效响度或真峰值，请检查静音片段和音频格式')
    return float(loud.group(1)), float(peak.group(1))


def selftest():
    """合成一段 100 拍/分钟、每 8 小节重复一次的节拍音，前面加 9.3 秒杂音：切出来的必须是整小节，首尾采样点接得上。"""
    sr, bpm = 22050, 100
    beat = 60 / bpm
    rng = np.random.default_rng(1)
    phrase = np.zeros(int(sr * beat * 32), dtype=np.float32)
    t = np.arange(int(sr * beat)) / sr  # 一个音响满一拍（中间留空的话，空白帧没有可比的内容）
    for i in range(32):
        note = 220 * 2 ** (rng.integers(0, 12) / 12)
        a = int(i * beat * sr)
        phrase[a:a + len(t)] += (np.sin(2 * np.pi * note * t) * np.exp(-t * 3)).astype(np.float32)[: len(phrase) - a]
    y = np.concatenate([rng.normal(0, 0.05, int(sr * 9.3)).astype(np.float32), np.tile(phrase, 5)])[:, None]
    loop, info = loop_cut(y, sr, bpm)
    assert abs(info['bpm'] - bpm) < 0.3, info
    assert info['bars'] % 8 == 0 and abs(info['seconds'] - info['bars'] * 4 * beat) < 0.03, info
    assert info['similarity'] > 0.95, info
    # 首尾相接处不能有跳变：接缝两边的差不比曲子里相邻采样点的差大
    seam = abs(float(loop[0, 0] - loop[-1, 0]))
    assert seam <= float(np.abs(np.diff(loop[:, 0])).max()) + 1e-6, seam
    print('selftest ok', info)


if __name__ == '__main__':
    selftest()
