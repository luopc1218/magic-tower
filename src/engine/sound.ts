import type { AudioProfile } from './settings';
import type { BgmZoneId } from './v112Melodies';

function getMonsterAttackSfxKey(monsterId: string): string {
  // 史莱姆族：真实粘液飞溅攻击声
  if (['m_0', 'm_1', 'm_3', 'm_11'].includes(monsterId)) return 'realistic/atk_slime';
  // 蝙蝠 / 魔龙：利爪撕咬声
  if (['m_2', 'm_8', 'm_9', 'm_32'].includes(monsterId)) return 'realistic/atk_claw';
  // 骷髅 / 影子 / 灵体：亡灵阴森斩击声
  if (['m_4', 'm_5', 'm_10', 'm_18', 'm_22', 'm_30'].includes(monsterId)) return 'realistic/atk_undead';
  // 法师 / 魔王：秘法咒术爆发声
  if (['m_12', 'm_13', 'm_17', 'm_19', 'm_20', 'm_23', 'm_24'].includes(monsterId)) return 'realistic/atk_magic';
  // 兽人 / 石怪 / 血影：巨兽咆哮重击声
  if (['m_6', 'm_16', 'm_31'].includes(monsterId)) return 'realistic/atk_beast';
  // 卫兵 / 骑士 / 武士 / 双剑士：兵器劈砍击甲声
  return 'realistic/atk_weapon';
}

function createConcertHallIR(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * 1.85);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, 2.4);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.78 + white * 0.22;
      data[i] = lp * env * 0.5;
    }
  }
  return buf;
}

/**
 * 胖老鼠《魔塔 V1.12》高保真音频引擎
 * - 全部 5 大楼层分区 BGM 均基于原版 SWF 真实母带音频（100% 保留原版主旋律，零错音/电子杂音）
 * - original（原版经典）：干净高通去底噪 + 过零点无缝循环
 * - rock（摇滚厚重重制）：真实原版母带 + 温暖电子管并行饱和 + 摇滚中低频冲击 EQ
 * - symphony（交响大厅重制）：真实原版母带 + 立体声音乐厅卷积混响 + 温暖弦乐频段润色
 * - 同时支持在 public/sfx/rock/ 或 public/sfx/symphony/ 放入同名自定义 MP3 曲目自动优先加载！
 */
class V112SoundEngine {
  private ctx: AudioContext | null = null;
  private hallIR: AudioBuffer | null = null;
  private stepVariant = 0;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private bgmSource: AudioBufferSourceNode | null = null;
  private bgmNodes: AudioNode[] = [];
  private bgmToken = 0;
  private currentBgmName: BgmZoneId | null = null;
  private currentBgmStyle: AudioProfile | null = null;
  private desiredBgmName: BgmZoneId = 'sound_857';
  public audioProfile: AudioProfile = 'remastered';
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
      'realistic/punch',
      'realistic/sword',
      'realistic/sword_crit',
      'realistic/shield',
      'realistic/atk_slime',
      'realistic/atk_claw',
      'realistic/atk_beast',
      'realistic/atk_undead',
      'realistic/atk_magic',
      'realistic/atk_weapon',
      'realistic/step_1',
      'realistic/step_2',
      'realistic/step_3',
      'realistic/step_4',
    ];
    for (const name of sfxList) {
      this.loadSample(name);
    }
  }

  private loadSample(pathKey: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return Promise.resolve(null);
    const existing = this.buffers.get(pathKey);
    if (existing) return Promise.resolve(existing);
    const inflight = this.loading.get(pathKey);
    if (inflight) return inflight;

    const p = (async () => {
      try {
        const res = await fetch(`/sfx/${pathKey}.mp3?v=lyria4_full_2`);
        if (!res.ok || !this.ctx) return null;
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('text/html')) return null;
        const arr = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(arr);
        this.buffers.set(pathKey, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loading.delete(pathKey);
      }
    })();

    this.loading.set(pathKey, p);
    return p;
  }

  private getBgmForFloor(floor: number): BgmZoneId {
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
    for (const node of this.bgmNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.bgmNodes = [];
    this.currentBgmName = null;
    this.currentBgmStyle = null;
  }

  public setAudioProfile(profile: AudioProfile) {
    if (this.audioProfile === profile) return;
    this.audioProfile = profile;
    this.stopBgm();
    if (!this.muted) {
      const ctx = this.ensureCtx();
      if (ctx) {
        this.startBgmTrack(this.desiredBgmName);
      }
    }
  }

  public playFloorBgm(floor: number) {
    const track = this.getBgmForFloor(floor);
    this.desiredBgmName = track;
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.currentBgmName === track && this.currentBgmStyle === this.audioProfile && this.bgmSource) {
      return;
    }
    this.startBgmTrack(track);
  }

  private getGaplessLoopBounds(buf: AudioBuffer): { loopStart: number; loopEnd: number } {
    const ch0 = buf.getChannelData(0);
    const len = ch0.length;
    const sr = buf.sampleRate;
    const threshold = 0.012;
    let startIdx = 0;
    while (startIdx < len - 1 && Math.abs(ch0[startIdx]) < threshold) startIdx++;
    while (startIdx > 0 && ch0[startIdx] * ch0[startIdx - 1] > 0) startIdx--;
    let endIdx = len - 1;
    while (endIdx > startIdx + sr && Math.abs(ch0[endIdx]) < threshold) endIdx--;
    while (endIdx < len - 1 && ch0[endIdx] * ch0[endIdx - 1] > 0) endIdx++;
    const loopStart = startIdx / sr;
    const loopEnd = Math.max(loopStart + 0.5, endIdx / sr);
    return { loopStart, loopEnd };
  }

  private async startBgmTrack(track: BgmZoneId) {
    const ctx = this.ctx;
    const style = this.audioProfile;
    if (!ctx || this.muted) return;

    this.stopBgm();
    const token = ++this.bgmToken;

    // remastered -> Lyria 4 原旋律完整重制版；remixed -> Lyria 3.5 全新改编版；original -> 原版 V1.12
    let buf: AudioBuffer | null = null;
    let isCustomFile = false;
    if (style === 'remastered' || style === 'remixed') {
      buf = await this.loadSample(`${style}/${track}`);
      if (buf) isCustomFile = true;
    }
    if (!buf) {
      buf = await this.loadSample(track);
    }
    if (!buf || this.muted || this.audioProfile !== style || token !== this.bgmToken || this.desiredBgmName !== track) {
      return;
    }

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const { loopStart, loopEnd } = this.getGaplessLoopBounds(buf);
    src.loop = true;
    src.loopStart = loopStart;
    src.loopEnd = loopEnd;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(75, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.30, now + 0.35);

    const nodes: AudioNode[] = [hp, masterGain];
    src.connect(hp);

    if (style === 'original' || isCustomFile) {
      hp.connect(masterGain);
    } else {
      // 改编版：大教堂交响混响 + 温暖低中频母带增强（100% 保留原版旋律）
      if (!this.hallIR) {
        this.hallIR = createConcertHallIR(ctx);
      }
      const warmLow = ctx.createBiquadFilter();
      warmLow.type = 'peaking';
      warmLow.frequency.value = 260;
      warmLow.Q.value = 0.9;
      warmLow.gain.value = 3.5;

      const dryGain = ctx.createGain();
      dryGain.gain.value = 0.74;

      const convolver = ctx.createConvolver();
      convolver.buffer = this.hallIR;

      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.44;

      hp.connect(warmLow);
      warmLow.connect(dryGain);
      dryGain.connect(masterGain);

      warmLow.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(masterGain);

      nodes.push(warmLow, dryGain, convolver, wetGain);
    }

    masterGain.connect(ctx.destination);
    src.start(now, loopStart);

    this.bgmSource = src;
    this.bgmNodes = nodes;
    this.currentBgmName = track;
    this.currentBgmStyle = style;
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

  /** 按当前音频方案播放勇者攻击音效（重制版/改编版用写实采样；原版用 V1.12 经典音效） */
  heroAttack(weaponTier: number, _monsterId: string, isCrit: boolean) {
    if (this.audioProfile === 'original') {
      if (isCrit) this.heavySlash();
      else this.swordSlash();
      return;
    }
    if (weaponTier <= 0) {
      this.playOriginal('realistic/punch', isCrit ? 0.82 : 0.65);
    } else if (isCrit) {
      this.playOriginal('realistic/sword_crit', 0.72);
    } else {
      this.playOriginal('realistic/sword', 0.62);
    }
  }

  /** 按当前音频方案播放魔物攻击/格挡音效 */
  monsterAttack(monsterId: string, _shieldTier: number, blocked: boolean) {
    if (this.audioProfile === 'original') {
      if (blocked) this.shieldBlock();
      else this.heroHurt();
      return;
    }
    if (blocked) {
      this.playOriginal('realistic/shield', 0.62);
    } else {
      this.playOriginal(getMonsterAttackSfxKey(monsterId), 0.65);
    }
  }

  step() {
    if (this.audioProfile !== 'original') {
      const idx = (this.stepVariant++ % 4) + 1;
      this.playOriginal(`realistic/step_${idx}`, 0.34);
    } else {
      this.playOriginal('music_00', 0.25);
    }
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
