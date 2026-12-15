"""从 PCM 或无损原曲取整句循环，另存为小游戏用的 MP3。依赖 ffmpeg、ffprobe 和 numpy。

python3 -B tools/prepare_bgm.py 原曲.wav 新文件.mp3 --bpm 96
"""
import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np

from music_loop import loop_cut, lufs


RATE = 44100
FFMPEG = ['ffmpeg', '-nostdin', '-v', 'error', '-xerror']


def samples(path):
    raw = subprocess.check_output(FFMPEG + [
        '-protocol_whitelist', 'file,pipe', '-i', str(path.resolve()), '-map', '0:a:0', '-vn',
        '-t', '181', '-ac', '1', '-ar', str(RATE), '-f', 'f32le', 'pipe:1',
    ])
    return np.frombuffer(raw, dtype='<f4')


def source_codec(path):
    codec = subprocess.check_output([
        'ffprobe', '-v', 'error', '-protocol_whitelist', 'file,pipe', '-select_streams', 'a:0',
        '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', str(path.resolve()),
    ], text=True).strip()
    if not codec.startswith(('pcm_s', 'pcm_f', 'pcm_u')) and codec not in ('flac', 'alac'):
        raise ValueError(f'请从 PCM、FLAC 或 ALAC 原曲制作，实际编码为 {codec or "未知"}')
    return codec


def cut(audio, bpm):
    active = np.flatnonzero(np.abs(audio) > 0.01)
    if not len(active) or active[-1] < RATE * 63:
        raise ValueError('去除尾部静音后没有足够的音乐可供切分')
    loop, info = loop_cut(audio[:, None], RATE, bpm, want=(51, 69), intro=4, outro=5)
    if not 51 * RATE <= len(loop) <= 69 * RATE:
        raise ValueError('整句长度不在 51 至 69 秒内，请复核参考拍速')
    if np.max(np.abs(loop)) < 0.01 or info['beat_strength'] <= 0:
        raise ValueError('切点处没有足够的信号或节拍，请人工选段')
    # 在首拍附近选择电平低、斜率小的样本交界。整段循环平移，不改变音乐的拍数和时长。
    head = loop[:RATE // 8, 0]
    cut_at = 1 + int(np.argmin(np.abs(head[1:]) + np.abs(head[:-1]) + 2 * np.abs(np.diff(head))))
    info['shift_samples'] = cut_at
    return np.roll(loop, -cut_at, axis=0), info


def prepare(source, target, bpm):
    if target.suffix.lower() != '.mp3' or target.exists():
        raise ValueError('输出须为新的 .mp3 文件')
    if not 45 <= bpm <= 200:
        raise ValueError('请指定 45 至 200 之间的参考拍速')
    codec = source_codec(source)
    audio = samples(source)
    if not 65 <= len(audio) / RATE <= 180 or not np.isfinite(audio).all():
        raise ValueError('需要 65 至 180 秒的有效原曲')
    loop, info = cut(audio, bpm)
    info['source_codec'] = codec
    with TemporaryDirectory() as folder:
        raw = Path(folder) / 'loop.wav'
        mp3 = Path(folder) / 'loop.mp3'
        subprocess.run(FFMPEG + [
            '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', 'pipe:0', '-c:a', 'pcm_f32le', str(raw),
        ], input=loop.astype('<f4', copy=False).tobytes(), check=True)
        loudness, peak = lufs(str(raw))
        gain = min(-19.3 - loudness, -1.5 - peak)
        subprocess.run(FFMPEG + [
            '-i', str(raw), '-af', f'volume={gain:.3f}dB', '-map_metadata', '-1',
            '-codec:a', 'libmp3lame', '-b:a', '64k', str(mp3),
        ], check=True)
        decoded = samples(mp3)
        loudness, peak = lufs(str(mp3))
        if len(decoded) != len(loop) or peak > -1 or not -22 <= loudness <= -18:
            raise ValueError(f'请复核编码后的时长或电平，{loudness} LUFS，{peak} dBTP')
        if mp3.stat().st_size >= 600 * 1024:
            raise ValueError('超过单曲体积限制')
        seam = abs(float(decoded[0]) - float(decoded[-1]))
        if seam > np.max(np.abs(np.diff(decoded))):
            raise ValueError('首尾采样点跳变超过曲中最大跳变，请试听并换一个切点')
        info.update(lufs=loudness, dbtp=peak, seam=round(seam, 6), bytes=mp3.stat().st_size)
        with target.open('xb') as out:
            out.write(mp3.read_bytes())
    return info


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('target', type=Path)
    parser.add_argument('--bpm', type=float, required=True)
    args = parser.parse_args()
    print(json.dumps(prepare(args.source, args.target, args.bpm), ensure_ascii=False))
