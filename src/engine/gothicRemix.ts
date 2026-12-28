/**
 * 胖老鼠《魔塔 V1.12》双风格忠实主旋律 Remix 合成引擎（Web Audio API）
 * - 严格按从原版 5 首 MP3 扒谱提取的 V112_MELODIES 主旋律与低音声部 1:1 演奏
 * - 模式 A（rock · 电吉他摇滚 Remix）：过载主音电吉他演奏原版主旋律 + 失真强力和弦节奏吉他 + 电贝斯 + 摇滚鼓组
 * - 模式 B（symphony · 小提琴交响乐 Remix）：独奏哥特小提琴演奏原版主旋律 + 弦乐群(中提琴/大提琴)铺底 + 竖琴分解 + 定音鼓
 */

import { V112_MELODIES, type BgmZoneId } from './v112Melodies';

export type { BgmZoneId };
export type RemixArrangement = 'rock' | 'symphony';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function makeTubeDistortionCurve(drive: number): Float32Array<ArrayBuffer> {
  const n = 2048;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const k = Math.max(4, drive);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * (k * 0.14) + 0.08 * x * x);
  }
  return curve;
}

function createHallReverbIR(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * 1.7);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, 2.5);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.75 + white * 0.25;
      data[i] = lp * env * 0.55;
    }
  }
  return buf;
}

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 0.4);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

export class GothicRemixSynth {
  private ctx: AudioContext;
  private masterGain: GainNode;
  private busGain: GainNode;
  private reverbSend: GainNode;
  private guitarBus: GainNode;
  private guitarShaper: WaveShaperNode;
  private noiseBuf: AudioBuffer;

  private timerId: number | null = null;
  private currentZone: BgmZoneId | null = null;
  private currentStyle: RemixArrangement = 'rock';

  // 基于绝对时间轴的无缝循环调度游标
  private loopStartAudioTime = 0;
  private nextLeadIdx = 0;
  private nextBassIdx = 0;
  private nextBeatIdx = 0;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.008;
    comp.release.value = 0.14;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    this.busGain = ctx.createGain();
    this.busGain.gain.value = 0.92;

    // 交响音乐厅 / 哥特石室立体声混响
    const convolver = ctx.createConvolver();
    convolver.buffer = createHallReverbIR(ctx);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.38;

    // 电吉他专属电子管失真 + 4x12 音箱模拟链
    this.guitarBus = ctx.createGain();
    this.guitarBus.gain.value = 0.68;
    this.guitarShaper = ctx.createWaveShaper();
    this.guitarShaper.curve = makeTubeDistortionCurve(40);
    this.guitarShaper.oversample = '2x';

    const cabHp = ctx.createBiquadFilter();
    cabHp.type = 'highpass';
    cabHp.frequency.value = 130;

    const cabMid = ctx.createBiquadFilter();
    cabMid.type = 'peaking';
    cabMid.frequency.value = 920;
    cabMid.Q.value = 1.3;
    cabMid.gain.value = 4.0;

    const cabLp = ctx.createBiquadFilter();
    cabLp.type = 'lowpass';
    cabLp.frequency.value = 2750;
    cabLp.Q.value = 1.0;

    this.guitarBus.connect(this.guitarShaper);
    this.guitarShaper.connect(cabHp);
    cabHp.connect(cabMid);
    cabMid.connect(cabLp);
    cabLp.connect(this.busGain);
    cabLp.connect(this.reverbSend);

    this.busGain.connect(comp);
    this.reverbSend.connect(convolver);
    convolver.connect(comp);
    comp.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    this.noiseBuf = createNoiseBuffer(ctx);
  }

  public start(zone: BgmZoneId, style: RemixArrangement) {
    if (this.currentZone === zone && this.currentStyle === style && this.timerId !== null) return;
    this.stop();
    this.currentZone = zone;
    this.currentStyle = style;

    // 根据编曲风格微调混响湿度与吉他失真度
    this.reverbSend.gain.value = style === 'symphony' ? 0.52 : 0.26;
    this.guitarShaper.curve = makeTubeDistortionCurve(
      zone === 'sound_857' ? 24 : zone === 'sound_853' ? 52 : 40
    );

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(0.34, now + 0.32);

    this.loopStartAudioTime = now + 0.06;
    this.nextLeadIdx = 0;
    this.nextBassIdx = 0;
    this.nextBeatIdx = 0;
    this.timerId = window.setInterval(() => this.scheduler(), 25);
  }

  public stop() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.currentZone = null;
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.03);
    } catch {
      // ignore
    }
  }

  public isPlaying(zone?: BgmZoneId, style?: RemixArrangement): boolean {
    if (this.timerId === null) return false;
    if (zone && this.currentZone !== zone) return false;
    if (style && this.currentStyle !== style) return false;
    return true;
  }

  private scheduler() {
    if (!this.currentZone) return;
    const track = V112_MELODIES[this.currentZone];
    if (!track) return;
    const horizon = this.ctx.currentTime + 0.16;

    // 若已跨过当前循环末尾，则无间隙切入下一轮循环
    while (this.loopStartAudioTime + track.loopDuration <= this.ctx.currentTime) {
      this.loopStartAudioTime += track.loopDuration;
      this.nextLeadIdx = 0;
      this.nextBassIdx = 0;
      this.nextBeatIdx = 0;
    }

    // 调度当前轮与即将跨越到下一轮的音符
    const schedulePass = (baseTime: number, isNextLoop: boolean) => {
      let lIdx = isNextLoop ? 0 : this.nextLeadIdx;
      while (lIdx < track.lead.length) {
        const [start, dur, midi] = track.lead[lIdx];
        const t = baseTime + start;
        if (t > horizon) break;
        if (t >= this.ctx.currentTime - 0.05) {
          if (this.currentStyle === 'rock') {
            this.playRockLeadGuitar(midiToFreq(midi), t, Math.max(0.10, dur));
          } else {
            this.playSoloViolin(midiToFreq(midi), t, Math.max(0.12, dur));
          }
        }
        lIdx++;
      }
      if (!isNextLoop) this.nextLeadIdx = lIdx;

      let bIdx = isNextLoop ? 0 : this.nextBassIdx;
      while (bIdx < track.bass.length) {
        const [start, dur, midi] = track.bass[bIdx];
        const t = baseTime + start;
        if (t > horizon) break;
        if (t >= this.ctx.currentTime - 0.05) {
          if (this.currentStyle === 'rock') {
            this.playRockPowerChord(midi + 12, t, Math.max(0.18, dur));
            this.playElectricBass(midiToFreq(midi), t, Math.max(0.18, dur));
          } else {
            this.playOrchestralStrings(midi, t, Math.max(0.32, dur * 1.15));
            this.playConcertHarpArp(midi + 12, t, Math.min(0.45, dur));
          }
        }
        bIdx++;
      }
      if (!isNextLoop) this.nextBassIdx = bIdx;

      const halfBeat = track.beatSec * 0.5;
      const totalHalfBeats = Math.floor(track.loopDuration / halfBeat);
      let kIdx = isNextLoop ? 0 : this.nextBeatIdx;
      while (kIdx < totalHalfBeats) {
        const t = baseTime + kIdx * halfBeat;
        if (t > horizon) break;
        if (t >= this.ctx.currentTime - 0.05) {
          if (this.currentStyle === 'rock') {
            // 摇滚标准律动：强拍底鼓、次强拍军鼓、八分踩镲
            const mod8 = kIdx % 8;
            if (mod8 === 0 || mod8 === 3 || mod8 === 4) this.playKick(t);
            if (mod8 === 2 || mod8 === 6) this.playSnare(t, 0.14);
            this.playHiHat(t, mod8 % 2 === 0 ? 0.048 : 0.026);
          } else {
            // 交响乐定音鼓：每 4 拍强拍柔和定音鼓点缀
            if (kIdx % 8 === 0) {
              const bassMidi = track.bass[Math.max(0, bIdx - 1)]?.[2] ?? 40;
              this.playTimpani(midiToFreq(bassMidi), t);
            }
          }
        }
        kIdx++;
      }
      if (!isNextLoop) this.nextBeatIdx = kIdx;
    };

    schedulePass(this.loopStartAudioTime, false);
    if (this.loopStartAudioTime + track.loopDuration <= horizon) {
      // 预先无缝衔接下一循环开头
      this.loopStartAudioTime += track.loopDuration;
      this.nextLeadIdx = 0;
      this.nextBassIdx = 0;
      this.nextBeatIdx = 0;
      schedulePass(this.loopStartAudioTime, false);
    }
  }

  // ==================== 电吉他摇滚编曲乐器组 ====================

  private playRockLeadGuitar(freq: number, time: number, dur: number) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-4, time);
    osc2.detune.setValueAtTime(4, time);

    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.setValueAtTime(5.4, time);
    vibGain.gain.setValueAtTime(0, time);
    vibGain.gain.linearRampToValueAtTime(11, time + Math.min(0.11, dur * 0.45));
    vib.connect(vibGain);
    vibGain.connect(osc1.detune);
    vibGain.connect(osc2.detune);

    const env = ctx.createGain();
    const rel = 0.08;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.24, time + 0.009);
    env.gain.setValueAtTime(0.20, time + Math.max(0.02, dur - 0.02));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

    osc1.connect(env);
    osc2.connect(env);
    env.connect(this.guitarBus);

    const stopAt = time + dur + rel + 0.02;
    osc1.start(time);
    osc2.start(time);
    vib.start(time);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    vib.stop(stopAt);
  }

  private playRockPowerChord(rootMidi: number, time: number, dur: number) {
    const ctx = this.ctx;
    const env = ctx.createGain();
    const rel = 0.07;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.14, time + 0.007);
    env.gain.exponentialRampToValueAtTime(0.07, time + dur);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1650, time);
    lp.connect(env);
    env.connect(this.guitarBus);

    const stopAt = time + dur + rel + 0.02;
    for (const iv of [0, 7]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(rootMidi + iv), time);
      osc.connect(lp);
      osc.start(time);
      osc.stop(stopAt);
    }
  }

  private playElectricBass(freq: number, time: number, dur: number) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.30, time + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.05);
    osc.connect(lp);
    lp.connect(env);
    env.connect(this.busGain);
    osc.start(time);
    osc.stop(time + dur + 0.07);
  }

  // ==================== 小提琴交响乐编曲乐器组 ====================

  private playSoloViolin(freq: number, time: number, dur: number) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const bodyOsc = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    bodyOsc.type = 'triangle';

    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-3.5, time);
    osc2.detune.setValueAtTime(3.5, time);
    bodyOsc.frequency.setValueAtTime(freq, time);

    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.setValueAtTime(5.6, time);
    vibGain.gain.setValueAtTime(0, time);
    vibGain.gain.linearRampToValueAtTime(11, time + Math.min(0.11, dur * 0.45));
    vib.connect(vibGain);
    vibGain.connect(osc1.detune);
    vibGain.connect(osc2.detune);

    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.value = 520;
    bodyPeak.Q.value = 2.0;
    bodyPeak.gain.value = 4.8;

    const airLp = ctx.createBiquadFilter();
    airLp.type = 'lowpass';
    airLp.frequency.setValueAtTime(2200, time);
    airLp.frequency.linearRampToValueAtTime(3500, time + 0.06);
    airLp.Q.value = 0.85;

    const env = ctx.createGain();
    const atk = Math.min(0.045, dur * 0.3);
    const rel = 0.11;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.28, time + atk);
    env.gain.setValueAtTime(0.24, time + Math.max(atk, dur - 0.02));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

    const bodyMix = ctx.createGain();
    bodyMix.gain.value = 0.38;

    osc1.connect(bodyPeak);
    osc2.connect(bodyPeak);
    bodyOsc.connect(bodyMix);
    bodyMix.connect(bodyPeak);
    bodyPeak.connect(airLp);
    airLp.connect(env);

    env.connect(this.busGain);
    env.connect(this.reverbSend);

    const stopAt = time + dur + rel + 0.03;
    osc1.start(time);
    osc2.start(time);
    bodyOsc.start(time);
    vib.start(time);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    bodyOsc.stop(stopAt);
    vib.stop(stopAt);
  }

  /** 温暖大提琴 + 中提琴弦乐群铺底（根音 + 五度 + 高八度） */
  private playOrchestralStrings(bassMidi: number, time: number, dur: number) {
    const ctx = this.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1150;

    const env = ctx.createGain();
    const atk = Math.min(0.11, dur * 0.35);
    const rel = 0.22;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.14, time + atk);
    env.gain.setValueAtTime(0.11, time + Math.max(atk, dur - 0.04));
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + rel);

    lp.connect(env);
    env.connect(this.busGain);
    env.connect(this.reverbSend);

    const stopAt = time + dur + rel + 0.03;
    for (const [iv, det] of [[0, -5], [7, 4], [12, 6]] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(bassMidi + iv), time);
      osc.detune.setValueAtTime(det, time);
      osc.connect(lp);
      osc.start(time);
      osc.stop(stopAt);
    }
  }

  /** 古典竖琴分解点缀 */
  private playConcertHarpArp(rootMidi: number, time: number, span: number) {
    const ctx = this.ctx;
    const notes = [0, 7, 12];
    const step = Math.max(0.06, span / 3);
    notes.forEach((iv, idx) => {
      const t = time + idx * step;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(rootMidi + iv), t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.09, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);

      osc.connect(env);
      env.connect(this.busGain);
      env.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /** 交响定音鼓 */
  private playTimpani(freq: number, time: number) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.18, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.07);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.26, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.42);

    osc.connect(env);
    env.connect(this.busGain);
    env.connect(this.reverbSend);
    osc.start(time);
    osc.stop(time + 0.45);
  }

  // ==================== 摇滚鼓组 ====================

  private playKick(time: number) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.085);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.36, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
    osc.connect(env);
    env.connect(this.busGain);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  private playSnare(time: number, vol: number) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 0.85;
    const env = ctx.createGain();
    env.gain.setValueAtTime(vol, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
    src.connect(bp);
    bp.connect(env);
    env.connect(this.busGain);
    src.start(time);
    src.stop(time + 0.16);
  }

  private playHiHat(time: number, vol: number) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7600;
    const env = ctx.createGain();
    env.gain.setValueAtTime(vol, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    src.connect(hp);
    hp.connect(env);
    env.connect(this.busGain);
    src.start(time);
    src.stop(time + 0.055);
  }
}
