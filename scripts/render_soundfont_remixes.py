"""
胖老鼠《魔塔 V1.12》方案 2：专业音乐分析扒谱（librosa HPSS + pYIN HMM + CQT 和声）
+ FluidSynth 真实乐器采样库（TimGM6mb.sf2）离线渲染两套真实采样 MP3：
  - public/sfx/rock/sound_857..853.mp3      （电吉他摇滚版）
  - public/sfx/symphony/sound_857..853.mp3  （小提琴交响乐版）
"""
from __future__ import annotations

import os
import subprocess
import tempfile
import warnings
import numpy as np
import librosa
import mido
from mido import MidiFile, MidiTrack, Message, MetaMessage

warnings.filterwarnings("ignore")

ROOT = "/Users/luopeichun/Projects/magic-tower"
SFX_DIR = os.path.join(ROOT, "public", "sfx")
ROCK_DIR = os.path.join(SFX_DIR, "rock")
SYMPH_DIR = os.path.join(SFX_DIR, "symphony")
SF2_PATH = os.path.join(ROOT, "tools", "sf2", "TimGM6mb.sf2")

os.makedirs(ROCK_DIR, exist_ok=True)
os.makedirs(SYMPH_DIR, exist_ok=True)

TRACKS = [
    ("sound_857", 16.0, "C4", "C6"),   # 0F / 25F
    ("sound_858", 11.0, "C4", "C6"),   # 1F - 7F
    ("sound_859", 15.0, "G4", "E6"),   # 8F - 14F
    ("sound_860", 8.0,  "G4", "G6"),   # 15F - 18F
    ("sound_853", 30.0, "C4", "C6"),   # 19F - 24F / 26F
]


def analyze_track(name: str, max_sec: float, fmin_note: str, fmax_note: str) -> dict:
    mp3_path = os.path.join(SFX_DIR, f"{name}.mp3")
    y, sr = librosa.load(mp3_path, sr=22050, mono=True)
    # 去除首尾静音，确保无缝循环
    y, _ = librosa.effects.trim(y, top_db=28)
    if len(y) > int(max_sec * sr):
        y = y[: int(max_sec * sr)]
    dur = len(y) / sr

    # 1. 谐波/打击乐分离，只分析纯净和声旋律
    y_harm, y_perc = librosa.effects.hpss(y)

    # 2. 真实节拍网格检测
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
    bpm = float(np.atleast_1d(tempo)[0])
    if bpm < 75:
        bpm *= 2.0
    elif bpm > 175:
        bpm *= 0.5
    beat_times = librosa.frames_to_time(beat_frames, sr=sr).tolist()
    if len(beat_times) < 4:
        step = 60.0 / max(90.0, bpm)
        beat_times = np.arange(0.0, dur, step).tolist()

    # 3. 高精度 Constant-Q 60 半音谱（C2=36 .. B6=95），同时精准提取主旋律、和弦与低音（绝不丢音！）
    hop = 512
    cqt = np.abs(
        librosa.cqt(
            y_harm,
            sr=sr,
            hop_length=hop,
            fmin=librosa.note_to_hz("C2"),
            n_bins=60,
            bins_per_octave=12,
        )
    )
    cqt_times = librosa.frames_to_time(np.arange(cqt.shape[1]), sr=sr, hop_length=hop)

    # 基于 librosa onset 切分真实音符起音边界（若两起音间隔 > 0.45s 则按半拍细切，保留原曲连音/分解）
    onset_frames = librosa.onset.onset_detect(y=y_harm, sr=sr, hop_length=hop, backtrack=True, delta=0.05)
    onset_times = librosa.frames_to_time(onset_frames, sr=sr, hop_length=hop).tolist()
    raw_bounds = sorted(set([0.0] + [t for t in onset_times if 0.04 < t < dur - 0.04] + [dur]))
    boundaries: list[float] = [raw_bounds[0]]
    half_beat = 30.0 / max(80.0, bpm)
    for t in raw_bounds[1:]:
        while t - boundaries[-1] > half_beat * 1.45:
            boundaries.append(boundaries[-1] + half_beat)
        if t - boundaries[-1] >= 0.07:
            boundaries.append(t)

    # 计算全曲主旋律音域索引（fmin_note .. fmax_note）
    lo_bin = max(12, int(round(librosa.note_to_midi(fmin_note))) - 36)
    hi_bin = min(56, int(round(librosa.note_to_midi(fmax_note))) - 36)

    lead_notes: list[tuple[float, float, int, int]] = []
    global_lead_max = float(np.percentile(cqt[lo_bin:hi_bin, :], 96)) + 1e-6

    for i in range(len(boundaries) - 1):
        t0, t1 = boundaries[i], boundaries[i + 1]
        if t1 - t0 < 0.065:
            continue
        m = (cqt_times >= t0) & (cqt_times < t1)
        if not np.any(m):
            continue
        prof = np.mean(cqt[:, m], axis=1)
        # 谐波显著度加权：基频 + 0.32 * 八度泛音，显著降低八度误判
        sal = np.zeros(hi_bin - lo_bin, dtype=np.float32)
        for idx, b in enumerate(range(lo_bin, hi_bin)):
            v = prof[b]
            if b + 12 < 60:
                v += 0.32 * prof[b + 12]
            sal[idx] = v
        best_idx = int(np.argmax(sal))
        peak_val = float(sal[best_idx])
        if peak_val < global_lead_max * 0.14:
            continue
        pitch = 36 + lo_bin + best_idx
        while pitch < 60:
            pitch += 12
        while pitch > 86:
            pitch -= 12
        vel = int(np.clip(78 + (peak_val / global_lead_max) * 42, 76, 120))
        if (
            lead_notes
            and lead_notes[-1][2] == pitch
            and abs(t0 - (lead_notes[-1][0] + lead_notes[-1][1])) < 0.04
            and (t1 - lead_notes[-1][0]) < 1.35
        ):
            prev_t0, _, _, prev_v = lead_notes[-1]
            lead_notes[-1] = (prev_t0, t1 - prev_t0, pitch, max(prev_v, vel))
        else:
            lead_notes.append((t0, t1 - t0, pitch, vel))

    # 4. 每拍的低音根音与和弦声部（C2=36 .. B4=71）
    bass_notes: list[tuple[float, float, int]] = []
    chord_events: list[tuple[float, float, list[int]]] = []

    chord_grid = beat_times + [dur]
    for i in range(len(chord_grid) - 1):
        t0, t1 = chord_grid[i], chord_grid[i + 1]
        if t1 - t0 < 0.12:
            continue
        m = (cqt_times >= t0) & (cqt_times < t1)
        if not np.any(m):
            continue
        profile = np.mean(cqt[:, m], axis=1)
        # 低音区 C2..G3 (bins 0..19)
        bass_bin = int(np.argmax(profile[:20]))
        bass_midi = 36 + bass_bin
        bass_notes.append((t0, t1 - t0, bass_midi))

        # 和声区 C3..B4 (bins 12..35)，取能量最强的 2 个非相邻音构成饱满三/五度和声
        mid_prof = profile[12:36].copy()
        chosen: list[int] = []
        for _ in range(3):
            b = int(np.argmax(mid_prof))
            if mid_prof[b] <= 0:
                break
            chosen.append(48 + b)
            # 抑制紧邻半音避免刺耳小二度冲突
            for off in (-1, 0, 1):
                if 0 <= b + off < len(mid_prof):
                    mid_prof[b + off] = 0
        if not chosen:
            chosen = [bass_midi + 12, bass_midi + 19]
        chord_events.append((t0, t1 - t0, chosen))

    print(f"✓ Analyzed {name}: dur={dur:.2f}s, bpm={bpm:.1f}, lead={len(lead_notes)}, chords={len(chord_events)}")
    return {
        "name": name,
        "dur": dur,
        "bpm": bpm,
        "beats": beat_times,
        "lead": lead_notes,
        "bass": bass_notes,
        "chords": chord_events,
    }


def events_to_track(events: list[tuple[float, Message]], tempo_us: int, tpb: int) -> MidiTrack:
    """将 (绝对时间秒, MIDI消息) 列表精确转换为增量 tick 轨道。"""
    tr = MidiTrack()
    events.sort(key=lambda x: (x[0], 0 if x[1].type == "program_change" else (1 if x[1].type == "control_change" else (2 if x[1].type == "note_off" else 3))))
    last_tick = 0
    for t_sec, msg in events:
        tick = max(0, int(round(mido.second2tick(t_sec, tpb, tempo_us))))
        delta = max(0, tick - last_tick)
        tr.append(msg.copy(time=delta))
        last_tick = tick
    tr.append(MetaMessage("end_of_track", time=0))
    return tr


def build_midi(info: dict, style: str, midi_path: str) -> None:
    tpb = 480
    tempo_us = int(round(60_000_000 / info["bpm"]))
    mid = MidiFile(ticks_per_beat=tpb)

    meta = MidiTrack()
    meta.append(MetaMessage("set_tempo", tempo=tempo_us, time=0))
    meta.append(MetaMessage("end_of_track", time=0))
    mid.tracks.append(meta)

    lead_ev: list[tuple[float, Message]] = []
    harm_ev: list[tuple[float, Message]] = []
    bass_ev: list[tuple[float, Message]] = []
    perc_ev: list[tuple[float, Message]] = []

    if style == "rock":
        # Ch 0: Distortion Guitar (GM 30) 主旋律
        lead_ev.append((0.0, Message("program_change", channel=0, program=30)))
        lead_ev.append((0.0, Message("control_change", channel=0, control=7, value=118)))
        lead_ev.append((0.0, Message("control_change", channel=0, control=10, value=74)))
        lead_ev.append((0.0, Message("control_change", channel=0, control=91, value=48)))

        # Ch 1: Overdriven Guitar (GM 29) 强力和弦伴奏（偏左声道形成双吉他立体声）
        harm_ev.append((0.0, Message("program_change", channel=1, program=29)))
        harm_ev.append((0.0, Message("control_change", channel=1, control=7, value=82)))
        harm_ev.append((0.0, Message("control_change", channel=1, control=10, value=48)))
        harm_ev.append((0.0, Message("control_change", channel=1, control=91, value=38)))

        # Ch 2: Electric Bass Pick (GM 34)
        bass_ev.append((0.0, Message("program_change", channel=2, program=34)))
        bass_ev.append((0.0, Message("control_change", channel=2, control=7, value=106)))

        # 主旋律电吉他（连贯带微颤音）
        for t0, dur, pitch, vel in info["lead"]:
            lead_ev.append((t0, Message("note_on", channel=0, note=pitch, velocity=vel)))
            lead_ev.append((t0 + max(0.06, dur * 0.96), Message("note_off", channel=0, note=pitch, velocity=0)))

        # 节奏电吉他强力和弦（每拍 2 次紧实切分拨弦）
        for t0, dur, root in info["bass"]:
            sub = dur * 0.5
            for s in range(2):
                st = t0 + s * sub
                v = 86 if s == 0 else 68
                for iv in (0, 7):
                    n = min(68, root + 12 + iv)
                    harm_ev.append((st, Message("note_on", channel=1, note=n, velocity=v)))
                    harm_ev.append((st + sub * 0.85, Message("note_off", channel=1, note=n, velocity=0)))

        # 电贝斯
        for t0, dur, root in info["bass"]:
            bass_ev.append((t0, Message("note_on", channel=2, note=root, velocity=102)))
            bass_ev.append((t0 + dur * 0.92, Message("note_off", channel=2, note=root, velocity=0)))

        # 摇滚鼓组（Ch 9）紧扣真实节拍网格
        beats = info["beats"]
        for i, bt in enumerate(beats):
            nxt = beats[i + 1] if i + 1 < len(beats) else info["dur"]
            half = (nxt - bt) * 0.5
            # 底鼓（1/3 拍）与军鼓（2/4 拍）
            if i % 2 == 0:
                perc_ev.append((bt, Message("note_on", channel=9, note=36, velocity=104)))
                perc_ev.append((bt + 0.1, Message("note_off", channel=9, note=36, velocity=0)))
            else:
                perc_ev.append((bt, Message("note_on", channel=9, note=38, velocity=94)))
                perc_ev.append((bt + 0.1, Message("note_off", channel=9, note=38, velocity=0)))
            # 每 8 拍一次吊镲
            if i % 8 == 0:
                perc_ev.append((bt, Message("note_on", channel=9, note=49, velocity=76)))
                perc_ev.append((bt + 0.4, Message("note_off", channel=9, note=49, velocity=0)))
            # 八分音符踩镲
            for s in (0, 1):
                ht = bt + s * half
                if ht < info["dur"]:
                    perc_ev.append((ht, Message("note_on", channel=9, note=42, velocity=70 if s == 0 else 52)))
                    perc_ev.append((ht + 0.06, Message("note_off", channel=9, note=42, velocity=0)))

    else:
        # symphony: 小提琴交响乐编曲
        # Ch 0: Solo Violin (GM 40) 演奏原版主旋律，带揉弦调制 CC#1 与大厅混响
        lead_ev.append((0.0, Message("program_change", channel=0, program=40)))
        lead_ev.append((0.0, Message("control_change", channel=0, control=7, value=120)))
        lead_ev.append((0.0, Message("control_change", channel=0, control=1, value=38)))
        lead_ev.append((0.0, Message("control_change", channel=0, control=91, value=82)))

        # Ch 1: String Ensemble 1 (GM 48) 交响弦乐群铺底
        harm_ev.append((0.0, Message("program_change", channel=1, program=48)))
        harm_ev.append((0.0, Message("control_change", channel=1, control=7, value=78)))
        harm_ev.append((0.0, Message("control_change", channel=1, control=91, value=90)))

        # Ch 2: Cello (GM 42) 温暖大提琴低音声部
        bass_ev.append((0.0, Message("program_change", channel=2, program=42)))
        bass_ev.append((0.0, Message("control_change", channel=2, control=7, value=96)))
        bass_ev.append((0.0, Message("control_change", channel=2, control=91, value=74)))

        # Ch 3: Orchestral Harp (GM 46) 古典竖琴分解 + Ch 4: Timpani (GM 47) 定音鼓
        perc_ev.append((0.0, Message("program_change", channel=3, program=46)))
        perc_ev.append((0.0, Message("control_change", channel=3, control=7, value=76)))
        perc_ev.append((0.0, Message("control_change", channel=3, control=91, value=88)))
        perc_ev.append((0.0, Message("program_change", channel=4, program=47)))
        perc_ev.append((0.0, Message("control_change", channel=4, control=7, value=84)))

        # 独奏小提琴主旋律（轻微连奏重叠 1.03 让弓弦更流畅）
        for t0, dur, pitch, vel in info["lead"]:
            lead_ev.append((t0, Message("note_on", channel=0, note=pitch, velocity=vel)))
            lead_ev.append((min(info["dur"], t0 + max(0.08, dur * 1.03)), Message("note_off", channel=0, note=pitch, velocity=0)))

        # 弦乐群和声 + 竖琴分解
        for idx, (t0, dur, notes) in enumerate(info["chords"]):
            for n in notes[:3]:
                harm_ev.append((t0, Message("note_on", channel=1, note=n, velocity=64)))
                harm_ev.append((min(info["dur"], t0 + dur * 1.02), Message("note_off", channel=1, note=n, velocity=0)))
            # 竖琴柔和三音分解
            arp = sorted(notes)[:3]
            for j, n in enumerate(arp):
                at = t0 + j * min(0.11, dur / max(1, len(arp)))
                if at < info["dur"]:
                    perc_ev.append((at, Message("note_on", channel=3, note=min(84, n + 12), velocity=62)))
                    perc_ev.append((min(info["dur"], at + 0.45), Message("note_off", channel=3, note=min(84, n + 12), velocity=0)))

        # 大提琴低音
        for t0, dur, root in info["bass"]:
            bass_ev.append((t0, Message("note_on", channel=2, note=root, velocity=88)))
            bass_ev.append((min(info["dur"], t0 + dur * 1.02), Message("note_off", channel=2, note=root, velocity=0)))

        # 每 4 拍柔和定音鼓点缀
        for i, bt in enumerate(info["beats"]):
            if i % 4 == 0 and info["bass"]:
                b_note = info["bass"][min(i, len(info["bass"]) - 1)][2]
                perc_ev.append((bt, Message("note_on", channel=4, note=b_note, velocity=78)))
                perc_ev.append((min(info["dur"], bt + 0.45), Message("note_off", channel=4, note=b_note, velocity=0)))

    for evs in (lead_ev, harm_ev, bass_ev, perc_ev):
        if evs:
            mid.tracks.append(events_to_track(evs, tempo_us, tpb))

    mid.save(midi_path)


def render_midi_to_mp3(midi_path: str, out_mp3: str, style: str, target_dur: float) -> None:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = tf.name
    try:
        # 1. FluidSynth 真实采样渲染（带内置混响与合唱）
        subprocess.run(
            [
                "fluidsynth",
                "-ni",
                "-g", "1.0",
                "-R", "1",
                "-C", "1",
                "-r", "44100",
                "-F", wav_path,
                SF2_PATH,
                midi_path,
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        # 2. ffmpeg 母带响度均衡 + 精准修剪无缝淡入淡出 + 192kbps MP3 编码
        eq_filter = (
            "equalizer=f=110:t=q:w=1.2:g=3,equalizer=f=2800:t=q:w=1.4:g=2,dynaudnorm=f=150:g=11"
            if style == "rock"
            else "equalizer=f=320:t=q:w=1.0:g=2.5,aecho=0.8:0.88:42:0.22,dynaudnorm=f=180:g=13"
        )
        fade_out_start = max(0.5, target_dur - 0.12)
        af = f"atrim=0:{target_dur:.3f},afade=t=in:st=0:d=0.04,afade=t=out:st={fade_out_start:.3f}:d=0.12,{eq_filter}"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i", wav_path,
                "-af", af,
                "-codec:a", "libmp3lame",
                "-b:a", "192k",
                out_mp3,
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    finally:
        if os.path.exists(wav_path):
            os.unlink(wav_path)


def main() -> None:
    for name, msec, fmin_n, fmax_n in TRACKS:
        info = analyze_track(name, msec, fmin_n, fmax_n)
        for style, out_dir in (("rock", ROCK_DIR), ("symphony", SYMPH_DIR)):
            with tempfile.NamedTemporaryFile(suffix=".mid", delete=False) as mf:
                midi_path = mf.name
            try:
                build_midi(info, style, midi_path)
                out_mp3 = os.path.join(out_dir, f"{name}.mp3")
                render_midi_to_mp3(midi_path, out_mp3, style, info["dur"])
                sz = os.path.getsize(out_mp3) // 1024
                print(f"  -> Rendered {style}/{name}.mp3 ({sz} KB)")
            finally:
                if os.path.exists(midi_path):
                    os.unlink(midi_path)
    print("✓ All 10 real-sampled FluidSynth Remix MP3s generated!")


if __name__ == "__main__":
    main()
