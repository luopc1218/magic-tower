/**
 * 胖老鼠《魔塔 V1.12》1:1 原版音频引擎（零音轨重叠、过零点无缝循环、高通去底噪）
 * 严格按魔塔V1.12.swf action_069 L566-772 与 sprite 861 对齐：
 * - 0F / 25F:  sound_857.mp3 (sound_01)
 * - 1F - 7F:   sound_858.mp3 (sound_02)
 * - 8F - 14F:  sound_859.mp3 (sound_03)
 * - 15F - 18F: sound_860.mp3 (sound_04)
 * - 19F - 24F / 26F: sound_853.mp3 (sound_05)
 */
class V112SoundEngine {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private currentBgmName: string | null = null;
  private bgmSource: AudioBufferSourceNode | null = null;
  private bgmGain: GainNode | null = null;
  private desiredBgmName: string = 'sound_857';
  private bgmToken = 0;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.preloadAll();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private preloadAll() {
    const sfxList = [
      'music_00',
      'music_01',
      'music_03',
      'music_04',
      'music_05',
      'music_07',
      'music_08',
      'music_09',
      'music_10',
      'music_11',
      'music_12',
      'music_13',
      'music_21',
    ];
    for (const name of sfxList) {
      this.loadSample(name);
    }
  }

  private loadSample(name: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return Promise.resolve(null);
    const existing = this.buffers.get(name);
    if (existing) return Promise.resolve(existing);
    const inflight = this.loading.get(name);
    if (inflight) return inflight;

    const p = (async () => {
      try {
        const res = await fetch(`/sfx/${name}.mp3`);
        if (!res.ok || !this.ctx) return null;
        const arr = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(arr);
        this.buffers.set(name, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loading.delete(name);
      }
    })();

    this.loading.set(name, p);
    return p;
  }

  private getBgmForFloor(floor: number): string {
    if (floor === 0 || floor === 25) return 'sound_857';
    if (floor >= 1 && floor <= 7) return 'sound_858';
    if (floor >= 8 && floor <= 14) return 'sound_859';
    if (floor >= 15 && floor <= 18) return 'sound_860';
    return 'sound_853';
  }

  public stopBgm() {
    this.bgmToken++;
    if (this.bgmSource) {
      try {
        this.bgmSource.stop();
        this.bgmSource.disconnect();
      } catch {
        // ignore
      }
      this.bgmSource = null;
    }
    if (this.bgmGain) {
      try {
        this.bgmGain.disconnect();
      } catch {
        // ignore
      }
      this.bgmGain = null;
    }
    this.currentBgmName = null;
  }

  public playFloorBgm(floor: number) {
    const track = this.getBgmForFloor(floor);
    this.desiredBgmName = track;
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.currentBgmName === track && this.bgmSource) return;
    this.startBgmTrack(track);
  }

  private getGaplessLoopBounds(buf: AudioBuffer): { loopStart: number; loopEnd: number } {
    const ch0 = buf.getChannelData(0);
    const len = ch0.length;
    const sr = buf.sampleRate;
    const threshold = 0.012;

    let startIdx = 0;
    while (startIdx < len - 1 && Math.abs(ch0[startIdx]) < threshold) {
      startIdx++;
    }
    while (startIdx > 0 && ch0[startIdx] * ch0[startIdx - 1] > 0) {
      startIdx--;
    }

    let endIdx = len - 1;
    while (endIdx > startIdx + sr && Math.abs(ch0[endIdx]) < threshold) {
      endIdx--;
    }
    while (endIdx < len - 1 && ch0[endIdx] * ch0[endIdx - 1] > 0) {
      endIdx++;
    }

    const loopStart = startIdx / sr;
    const loopEnd = Math.max(loopStart + 0.5, endIdx / sr);
    return { loopStart, loopEnd };
  }

  private async startBgmTrack(track: string) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;

    const token = ++this.bgmToken;
    // 立刻停掉旧音轨，彻底杜绝任何异步残留或双音轨叠加！
    if (this.bgmSource) {
      try {
        this.bgmSource.stop();
        this.bgmSource.disconnect();
      } catch {
        // ignore
      }
      this.bgmSource = null;
      this.currentBgmName = null;
    }

    const buf = await this.loadSample(track);
    if (!buf || this.muted || token !== this.bgmToken || this.desiredBgmName !== track) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const { loopStart, loopEnd } = this.getGaplessLoopBounds(buf);
    src.loop = true;
    src.loopStart = loopStart;
    src.loopEnd = loopEnd;

    // 仅保留干净的 80Hz 高通滤除老式 MP3 低频底噪，绝不引入浑浊低音或多余回声
    const cleanHp = ctx.createBiquadFilter();
    cleanHp.type = 'highpass';
    cleanHp.frequency.setValueAtTime(80, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.28, now + 0.35);

    src.connect(cleanHp);
    cleanHp.connect(masterGain);
    masterGain.connect(ctx.destination);

    src.start(now, loopStart);
    this.bgmSource = src;
    this.bgmGain = masterGain;
    this.currentBgmName = track;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) {
      this.stopBgm();
    } else {
      const ctx = this.ensureCtx();
      if (ctx) {
        this.startBgmTrack(this.desiredBgmName);
      }
    }
  }

  private playOriginal(name: string, volume = 0.55) {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    if (!this.bgmSource && !this.muted) {
      this.startBgmTrack(this.desiredBgmName);
    }

    const buf = this.buffers.get(name);
    if (!buf) {
      this.loadSample(name);
      return;
    }

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(1.0, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  step() {
    this.playOriginal('music_00', 0.25);
  }

  swordSlash() {
    this.playOriginal('music_12', 0.55);
  }

  heavySlash() {
    this.playOriginal('music_08', 0.65);
  }

  shieldBlock() {
    this.playOriginal('music_13', 0.52);
  }

  heroHurt() {
    this.playOriginal('music_05', 0.55);
  }

  hit() {
    this.swordSlash();
  }

  pickupGem() {
    this.playOriginal('music_01', 0.52);
  }

  pickupKey() {
    this.playOriginal('music_01', 0.52);
  }

  drinkPotion() {
    this.playOriginal('music_01', 0.52);
  }

  equip() {
    this.playOriginal('music_01', 0.58);
  }

  openDoor() {
    this.playOriginal('music_07', 0.56);
  }

  stairs() {
    this.playOriginal('music_07', 0.56);
  }

  shopBuy() {
    this.playOriginal('music_11', 0.55);
  }

  levelUp() {
    this.playOriginal('music_04', 0.56);
  }

  secret() {
    this.playOriginal('music_03', 0.55);
  }

  dialogue() {
    this.playOriginal('music_01', 0.36);
  }

  saveLoad() {
    this.playOriginal('music_21', 0.52);
  }

  blocked() {
    this.playOriginal('music_10', 0.42);
  }

  bossVictory() {
    this.playOriginal('music_03', 0.65);
  }
}

export const sound = new V112SoundEngine();
