#!/usr/bin/env python3
"""合成卡通音效（背景音乐剪辑见 tools/prepare_bgm.py）。

python3 tools/make_audio.py              # 全部重做
python3 tools/make_audio.py open close   # 只做这几个
有 ffmpeg 就直接编码成 audio/<名字>.mp3（单声道 22050Hz 48k，体积小）；没有就把 wav 留在 audio/raw/。
"""
import math
import os
import shutil
import subprocess
import sys
import tempfile
import wave
from array import array

SR = 22050


def midi(note):
    return 440.0 * (2.0 ** ((note - 69) / 12.0))


def write_wav(path, samples):
    peak = 1e-6
    for s in samples:
        a = abs(s)
        if a > peak:
            peak = a
    gain = 0.9 / peak
    pcm = array('h')
    for s in samples:
        v = s * gain
        if v > 1:
            v = 1
        elif v < -1:
            v = -1
        pcm.append(int(v * 32767))
    folder = os.path.dirname(path)
    if folder:
        os.makedirs(folder, exist_ok=True)
    with wave.open(path, 'wb') as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(SR)
        handle.writeframes(pcm.tobytes())


def mix(buf, start, tone):
    i0 = int(start * SR)
    for i, sample in enumerate(tone):
        j = i0 + i
        if 0 <= j < len(buf):
            buf[j] += sample


def bell(freq, dur, vol, decay=3.6):
    n = max(1, int(SR * dur))
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        env = math.exp(-decay * t)
        sample = (
            math.sin(2 * math.pi * freq * t) * 0.64
            + math.sin(2 * math.pi * freq * 2.0 * t) * 0.22
            + math.sin(2 * math.pi * freq * 2.997 * t) * 0.09
            + math.sin(2 * math.pi * freq * 4.02 * t) * 0.035
        )
        out[i] = sample * env * vol
    return out


def pluck(freq, dur, vol):
    n = max(1, int(SR * dur))
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        env = math.exp(-6.8 * t)
        sample = math.sin(2 * math.pi * freq * t) + 0.28 * math.sin(2 * math.pi * freq * 2 * t)
        out[i] = sample * env * vol
    return out


def pad(freq, dur, vol):
    n = max(1, int(SR * dur))
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        attack = min(1.0, t / 0.09)
        release = min(1.0, max(0.0, (dur - t) / 0.16))
        sample = math.sin(2 * math.pi * freq * t) * 0.7
        sample += math.sin(2 * math.pi * freq * 2.003 * t) * 0.2
        out[i] = sample * attack * release * vol
    return out


def kick():
    dur = 0.18
    n = int(SR * dur)
    out = [0.0] * n
    phase = 0.0
    for i in range(n):
        t = i / SR
        freq = 48 + 150 * math.exp(-22 * t)
        phase += 2 * math.pi * freq / SR
        out[i] = math.sin(phase) * math.exp(-9 * t) * 0.34
    return out


def hat(dur=0.045, vol=0.045):
    n = max(1, int(SR * dur))
    out = [0.0] * n
    state = 2463534242
    prev = 0.0
    for i in range(n):
        state = (1664525 * state + 1013904223) & 0xFFFFFFFF
        noise = ((state / 4294967295) * 2 - 1)
        high = noise - prev
        prev = noise
        out[i] = high * math.exp(-70 * (i / SR)) * vol
    return out


def sweep(f0, f1, dur, vol, decay=3.0):
    n = max(1, int(SR * dur))
    out = [0.0] * n
    phase = 0.0
    for i in range(n):
        t = i / max(1, n - 1)
        freq = f0 + (f1 - f0) * (t ** 0.8)
        phase += 2 * math.pi * freq / SR
        env = math.sin(math.pi * min(1, t * 1.05)) * math.exp(-decay * (i / SR))
        out[i] = math.sin(phase) * env * vol
    return out


def wrap_loop(buf, body):
    """无缝循环：最后一小节之后还在响的尾音（body 之后那段）叠回开头，再截成正好 body 个采样。
    循环播放时最后一拍接回第一拍，余音也连着，不会“咔”一下断掉。"""
    out = buf[:body]
    for i in range(len(buf) - body):
        out[i % body] += buf[body + i]
    return out


def soft(freq, dur, vol):
    """软一点的长音（B 段主旋律）：正弦 + 一点三倍频，慢起音、轻颤音。"""
    n = max(1, int(SR * dur))
    out = [0.0] * n
    phase = 0.0
    for i in range(n):
        t = i / SR
        f = freq * (1 + 0.004 * math.sin(2 * math.pi * 5.2 * t) * min(1.0, t / 0.25))
        phase += 2 * math.pi * f / SR
        attack = min(1.0, t / 0.05)
        release = min(1.0, max(0.0, (dur - t) / 0.12))
        out[i] = (math.sin(phase) * 0.8 + math.sin(phase * 3) * 0.08) * attack * release * math.exp(-0.9 * t) * vol
    return out


def snare(vol=0.11):
    """轻轻的拍手/小军鼓：噪声 + 一点 190Hz 鼓皮。"""
    n = int(SR * 0.14)
    out = noise_click(0.14, vol, 28, 4242)
    for i in range(n):
        t = i / SR
        out[i] += math.sin(2 * math.pi * 190 * t) * math.exp(-30 * t) * vol * 0.6
    return out


_tone_cache = {}


def cached(kind, *args):
    """同一个音（同频率、同长度）合成一次反复用，整首曲子快很多。"""
    key = (kind,) + args
    if key not in _tone_cache:
        _tone_cache[key] = {'bell': bell, 'pluck': pluck, 'pad': pad, 'soft': soft}[kind](*args)
    return _tone_cache[key]




def build_tap():
    return sweep(880, 1320, 0.07, 0.35, 10)


def build_ok():
    buf = [0.0] * int(SR * 0.42)
    mix(buf, 0, sweep(480, 1480, 0.28, 0.55, 2.2))
    mix(buf, 0.05, bell(midi(81), 0.32, 0.28, 5))
    mix(buf, 0.12, bell(midi(86), 0.28, 0.22, 5.5))
    mix(buf, 0.02, hat(0.05, 0.08))
    return buf


def build_bad():
    buf = [0.0] * int(SR * 0.28)
    mix(buf, 0, sweep(320, 90, 0.22, 0.5, 6))
    mix(buf, 0, kick())
    return buf


def build_bonus():
    buf = [0.0] * int(SR * 0.45)
    mix(buf, 0, bell(midi(81), 0.28, 0.3, 6))
    mix(buf, 0.08, bell(midi(86), 0.26, 0.26, 6))
    mix(buf, 0.16, bell(midi(90), 0.24, 0.24, 6))
    return buf


def build_win():
    buf = [0.0] * int(SR * 0.9)
    notes = (74, 78, 81, 86)
    for index, note in enumerate(notes):
        mix(buf, index * 0.11, bell(midi(note), 0.55, 0.26, 3.2))
    mix(buf, 0.42, bell(midi(86), 0.4, 0.18, 3))
    return buf


def noise_click(dur, vol, decay, seed=12345):
    """一小下噪声“咔”：高通后的白噪声，衰减很快。"""
    n = max(1, int(SR * dur))
    out = [0.0] * n
    state = seed
    prev = 0.0
    for i in range(n):
        state = (1664525 * state + 1013904223) & 0xFFFFFFFF
        noise = (state / 4294967295) * 2 - 1
        high = noise - prev * 0.6
        prev = noise
        out[i] = high * math.exp(-decay * (i / SR)) * vol
    return out


def knock(freq, dur, vol, decay):
    """木头小敲击：正弦 + 二倍频，快速衰减。"""
    n = max(1, int(SR * dur))
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        out[i] = (math.sin(2 * math.pi * freq * t) + 0.35 * math.sin(2 * math.pi * freq * 2.4 * t)) * math.exp(-decay * t) * vol
    return out


def build_open():
    # 收纳盒开盖：“啵”一声往上滑
    buf = [0.0] * int(SR * 0.16)
    mix(buf, 0, sweep(520, 1150, 0.11, 0.42, 8))
    mix(buf, 0, noise_click(0.02, 0.18, 160))
    return buf


def build_close():
    # 合盖“咔哒”：一声脆的、紧跟一声闷的
    buf = [0.0] * int(SR * 0.16)
    mix(buf, 0, noise_click(0.03, 0.5, 120, 777))
    mix(buf, 0, knock(1500, 0.04, 0.35, 90))
    mix(buf, 0.045, knock(620, 0.09, 0.55, 45))
    mix(buf, 0.045, noise_click(0.02, 0.2, 200, 999))
    return buf


def build_combo(level):
    # 连找：和“找到了”同一个味道，每多连一下高两个半音，×3 起再加一声亮铃
    shift = 2 ** ((2 * (level - 1)) / 12.0)
    buf = [0.0] * int(SR * 0.5)
    mix(buf, 0, sweep(480 * shift, 1480 * shift, 0.26, 0.5, 2.4))
    mix(buf, 0.04, bell(midi(81 + 2 * (level - 1)), 0.32, 0.28, 5))
    mix(buf, 0.1, bell(midi(86 + 2 * (level - 1)), 0.3, 0.24, 5.5))
    if level >= 3:
        mix(buf, 0.17, bell(midi(93 + 2 * (level - 3)), 0.3, 0.2, 6))
    mix(buf, 0.02, hat(0.05, 0.08))
    return buf


def build_tick():
    # 倒计时滴答：木鱼一样短短一下
    buf = [0.0] * int(SR * 0.08)
    mix(buf, 0, knock(1750, 0.07, 0.6, 70))
    mix(buf, 0, noise_click(0.012, 0.15, 300))
    return buf


def build_fail():
    # 没过关：两声往下滑的“哇——哇”，软一点别吓人
    buf = [0.0] * int(SR * 0.95)
    for k, (f0, f1) in enumerate(((392, 330), (330, 247))):
        n = int(SR * 0.42)
        start = int(SR * k * 0.4)
        phase = 0.0
        for i in range(n):
            t = i / SR
            u = i / n
            freq = (f0 + (f1 - f0) * u) * (1 + 0.012 * math.sin(2 * math.pi * 6 * t))
            phase += 2 * math.pi * freq / SR
            env = min(1.0, t / 0.03) * (1 - u) ** 0.6
            s = math.sin(phase) * 0.6 + math.sin(phase * 2) * 0.22 + math.sin(phase * 3) * 0.1
            if 0 <= start + i < len(buf):
                buf[start + i] += s * env * 0.4
    return buf


def build_star():
    # 星星“叮”：亮亮的一声铃，带一点上方泛音
    buf = [0.0] * int(SR * 0.7)
    mix(buf, 0, bell(midi(93), 0.65, 0.34, 4.2))
    mix(buf, 0.03, bell(midi(100), 0.5, 0.14, 5.5))
    mix(buf, 0, noise_click(0.01, 0.06, 400))
    return buf


def encode_mp3(wav_path, mp3_path):
    ffmpeg = shutil.which('ffmpeg')
    if not ffmpeg:
        return False
    subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-i', wav_path, '-codec:a', 'libmp3lame',
                    '-b:a', '48k', '-ac', '1', '-ar', str(SR), mp3_path], check=True)
    return True


# 音效收尾（背景音乐不走这里）：
#   1. 结尾 12 毫秒淡出——有的音效（tap）是在声音还很响的时候截断的，每次点按末尾都“咔”一下；
#   2. 响度按用途拉齐（有声部分的均方根，dB）：奖励类（找到、连找、星星、过关）最响；
#      界面类（点按、开盖、合盖、滴答）轻一些，免得“开盖”比“找到”还响；出错类居中。
LOUDNESS = {
    'ok': -11.5, 'combo2': -11.5, 'combo3': -11.5, 'combo4': -11.5, 'combo5': -11.5,
    'star': -12.0, 'bonus': -11.5, 'win': -11.5,
    'bad': -13.0, 'fail': -12.5,
    'tap': -15.0, 'open': -15.5, 'close': -16.0, 'tick': -15.0,
}


def finish(name, samples):
    if name not in LOUDNESS:
        return samples, None
    out = list(samples)
    n = len(out)
    fade = min(n, int(SR * 0.012))
    for i in range(fade):
        out[n - 1 - i] *= i / fade
    peak = max(1e-6, max(abs(v) for v in out))
    loud = [v for v in out if abs(v) > peak * 0.05]
    rms = math.sqrt(sum(v * v for v in loud) / max(1, len(loud)))
    gain = (10 ** (LOUDNESS[name] / 20.0)) / max(1e-6, rms)
    gain = min(gain, 0.9 / peak)  # 别削波
    return [v * gain for v in out], gain


def write_wav_raw(path, samples):
    """按原样写（不再把峰值拉到 0.9），finish() 已经定好了响度。"""
    pcm = array('h')
    for s in samples:
        v = max(-1.0, min(1.0, s))
        pcm.append(int(v * 32767))
    folder = os.path.dirname(path)
    if folder:
        os.makedirs(folder, exist_ok=True)
    with wave.open(path, 'wb') as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(SR)
        handle.writeframes(pcm.tobytes())


BUILDERS = {
    'tap': build_tap,
    'ok': build_ok,
    'bad': build_bad,
    'bonus': build_bonus,
    'win': build_win,
    'open': build_open,
    'close': build_close,
    'combo2': lambda: build_combo(2),
    'combo3': lambda: build_combo(3),
    'combo4': lambda: build_combo(4),
    'combo5': lambda: build_combo(5),
    'tick': build_tick,
    'fail': build_fail,
    'star': build_star,
}


def main():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    names = sys.argv[1:] or list(BUILDERS)
    unknown = [n for n in names if n not in BUILDERS]
    if unknown:
        raise SystemExit('不认识的音效: ' + ', '.join(unknown))
    tmp = tempfile.mkdtemp()
    raw = os.path.join(root, 'audio', 'raw')
    for name in names:
        samples = BUILDERS[name]()
        wav = os.path.join(tmp, name + '.wav')
        samples, gain = finish(name, samples)
        if gain is None:
            write_wav(wav, samples)
        else:
            write_wav_raw(wav, samples)
        mp3 = os.path.join(root, 'audio', name + '.mp3')
        if encode_mp3(wav, mp3):
            print(name, round(len(samples) / SR, 2), 's', os.path.getsize(mp3), 'bytes mp3')
        else:
            os.makedirs(raw, exist_ok=True)
            shutil.copy(wav, os.path.join(raw, name + '.wav'))
            print(name, round(len(samples) / SR, 2), 's（没有 ffmpeg，wav 留在 audio/raw/）')
    shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
