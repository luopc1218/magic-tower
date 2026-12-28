"""
从胖老鼠《魔塔 V1.12》原版 5 首 BGM（public/sfx/sound_857..853.mp3）
高精度提取真实主旋律（Lead）与低音声部（Bass），输出为 TypeScript 乐谱模块 src/engine/v112Melodies.ts，
供「电吉他摇滚 Remix」与「小提琴交响乐 Remix」双编曲引擎 1:1 忠实演奏原版主旋律！
"""
from __future__ import annotations

import json
import os
import subprocess
import tempfile
import wave
import numpy as np

ROOT = "/Users/luopeichun/Projects/magic-tower"
SFX_DIR = os.path.join(ROOT, "public", "sfx")
OUT_TS = os.path.join(ROOT, "src", "engine", "v112Melodies.ts")

# 每首原版 BGM 的分析参数：(id, 最大截取时长秒, 主旋律频段Hz, 低音频段Hz, 节拍间隔秒)
TRACK_SPECS = [
    ("sound_857", 15.6, (250.0, 1200.0), (65.0, 210.0), 0.54),   # 0F / 25F
    ("sound_858", 10.2, (250.0, 1100.0), (65.0, 210.0), 0.48),   # 1F - 7F
    ("sound_859", 14.1, (380.0, 1500.0), (65.0, 220.0), 0.46),   # 8F - 14F
    ("sound_860", 7.25, (440.0, 1750.0), (65.0, 230.0), 0.42),   # 15F - 18F (避开 C#4 持续低音铺底)
    ("sound_853", 28.0, (250.0, 1300.0), (65.0, 210.0), 0.42),   # 19F - 24F / 26F 终章核心乐段
]


def detect_pitch_hps(seg: np.ndarray, sr: int, fmin: float, fmax: float, harmonics: int = 3) -> int | None:
    nfft = 8192
    w = seg * np.hanning(len(seg))
    spec = np.abs(np.fft.rfft(w, n=nfft))
    freqs = np.fft.rfftfreq(nfft, 1.0 / sr)

    hps = spec.copy()
    for h in range(2, harmonics + 1):
        dec = spec[::h]
        hps[: len(dec)] *= dec

    mask = (freqs >= fmin) & (freqs <= fmax)
    idx = np.where(mask)[0]
    if len(idx) == 0:
        return None
    best = idx[int(np.argmax(hps[idx]))]
    band_mean = float(np.mean(spec[idx])) + 1e-9
    if hps[best] < 1e-12 or spec[best] < band_mean * 1.8:
        return None
    f = float(freqs[best])
    midi = int(round(69.0 + 12.0 * np.log2(f / 440.0)))
    return midi


def smooth_sequence(seq: list[int | None]) -> list[int | None]:
    out = list(seq)
    # 消除单帧毛刺
    for i in range(1, len(out) - 1):
        if out[i - 1] == out[i + 1] and out[i] != out[i - 1]:
            out[i] = out[i - 1]
    # 消除偶发单帧八度跳变
    for i in range(1, len(out) - 1):
        a, b, c = out[i - 1], out[i], out[i + 1]
        if a is not None and b is not None and c is not None:
            if abs(b - a) == 12 and abs(c - a) <= 5:
                out[i] = a
    return out


def rle_notes(seq: list[int | None], step_sec: float, min_frames: int, clamp_lo: int, clamp_hi: int) -> list[list[float]]:
    events: list[list[float]] = []
    i = 0
    n = len(seq)
    while i < n:
        m = seq[i]
        j = i + 1
        while j < n and seq[j] == m:
            j += 1
        if m is not None and (j - i) >= min_frames:
            # 将音高规整到舒适乐器音域（保留音名不变，仅做八度折叠）
            pitch = int(m)
            while pitch < clamp_lo:
                pitch += 12
            while pitch > clamp_hi:
                pitch -= 12
            start = round(i * step_sec, 3)
            dur = round((j - i) * step_sec, 3)
            events.append([start, dur, pitch])
        i = j
    return events


def transcribe_track(name: str, max_sec: float, lead_band: tuple[float, float], bass_band: tuple[float, float], beat_sec: float) -> dict:
    mp3_path = os.path.join(SFX_DIR, f"{name}.mp3")
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = tf.name
    try:
        subprocess.run(
            ["afconvert", "-f", "WAVE", "-d", "LEI16@22050", "-c", "1", mp3_path, wav_path],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        with wave.open(wav_path, "rb") as w:
            sr = w.getframerate()
            frames = w.getnframes()
            data = np.frombuffer(w.readframes(frames), dtype=np.int16).astype(np.float32) / 32768.0
    finally:
        if os.path.exists(wav_path):
            os.unlink(wav_path)

    # 去除头尾空白，保证无缝循环
    nz = np.where(np.abs(data) > 0.014)[0]
    if len(nz) > 0:
        data = data[nz[0] : nz[-1] + 1]

    dur = min(len(data) / sr, max_sec)
    data = data[: int(dur * sr)]

    step_sec = 0.055
    hop = int(sr * step_sec)
    win = int(sr * 0.13)

    lead_raw: list[int | None] = []
    bass_raw: list[int | None] = []

    for pos in range(0, max(1, len(data) - win), hop):
        seg = data[pos : pos + win]
        rms = float(np.sqrt(np.mean(seg * seg)))
        if rms < 0.011:
            lead_raw.append(None)
            bass_raw.append(None)
            continue
        lead_raw.append(detect_pitch_hps(seg, sr, lead_band[0], lead_band[1], harmonics=3))
        bass_raw.append(detect_pitch_hps(seg, sr, bass_band[0], bass_band[1], harmonics=2))

    lead_clean = smooth_sequence(lead_raw)
    bass_clean = smooth_sequence(bass_raw)

    lead_events = rle_notes(lead_clean, step_sec, min_frames=2, clamp_lo=60, clamp_hi=84)
    bass_events = rle_notes(bass_clean, step_sec, min_frames=3, clamp_lo=36, clamp_hi=52)

    loop_dur = round(len(lead_raw) * step_sec, 3)
    print(f"✓ {name}: loop={loop_dur:.2f}s, lead={len(lead_events)} notes, bass={len(bass_events)} notes")
    return {
        "loopDuration": loop_dur,
        "beatSec": beat_sec,
        "lead": lead_events,
        "bass": bass_events,
    }


def main() -> None:
    result = {}
    for name, msec, lband, bband, bsec in TRACK_SPECS:
        result[name] = transcribe_track(name, msec, lband, bband, bsec)

    ts_content = (
        "// Auto-generated from original FatMouse V1.12 SWF BGM tracks via scripts/transcribe_v112_bgm.py\n"
        "// Each note tuple is [startSec, durSec, midiPitch]\n\n"
        "export type BgmZoneId = 'sound_857' | 'sound_858' | 'sound_859' | 'sound_860' | 'sound_853';\n\n"
        "export interface TranscribedTrack {\n"
        "  loopDuration: number;\n"
        "  beatSec: number;\n"
        "  lead: [number, number, number][];\n"
        "  bass: [number, number, number][];\n"
        "}\n\n"
        f"export const V112_MELODIES: Record<BgmZoneId, TranscribedTrack> = {json.dumps(result, separators=(',', ':'))};\n"
    )
    with open(OUT_TS, "w", encoding="utf-8") as f:
        f.write(ts_content)
    print(f"✓ Wrote {OUT_TS}")


if __name__ == "__main__":
    main()
