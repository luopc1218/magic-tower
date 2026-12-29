import type { AudioProfile } from './settings';
import type { BgmZoneId } from './v112Melodies';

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
 * 《魔塔 HD-2D》高保真音频引擎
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
  private lastStepAt = 0;
  private buffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private bgmSource: AudioBufferSourceNode | null = null;
  private activeBgmSources = new Set<AudioBufferSourceNode>();
  private bgmNodes: AudioNode[] = [];
  private bgmLoopTimer: number | null = null;
  private bgmToken = 0;
  private isStartingBgm = false;
  private currentBgmName: BgmZoneId | null = null;
  private currentBgmStyle: AudioProfile | null = null;
  private desiredBgmName: BgmZoneId = 'sound_857';
  private preloadedProfiles = new Set<AudioProfile>();
  private bgmPrefetchStarted = false;
  private stateListeners = new Set<(suspended: boolean) => void>();
  public audioProfile: AudioProfile = 'remixed';
  public muted = false;

  private getOrCreateCtx(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.ctx.addEventListener('statechange', () => {
          this.notifyAudioState();
        });
      }
    }
    return this.ctx;
  }

  private notifyAudioState() {
    const suspended = this.isSuspended();
    for (const cb of this.stateListeners) cb(suspended);
  }

  public isSuspended(): boolean {
    if (!this.ctx) return true;
    return this.ctx.state !== 'running';
  }

  public onAudioStateChange(cb: (suspended: boolean) => void): () => void {
    this.stateListeners.add(cb);
    cb(this.isSuspended());
    return () => {
      this.stateListeners.delete(cb);
    };
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    const ctx = this.getOrCreateCtx();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          this.notifyAudioState();
          if (!this.muted && !this.bgmSource && !this.isStartingBgm) {
            this.startBgmTrack(this.desiredBgmName);
          }
        })
        .catch(() => {});
    }
    if (!this.preloadedProfiles.has(this.audioProfile)) {
      this.preloadProfileSfx(this.audioProfile);
    }
    return ctx;
  }

  /** 启动阶段预解码首曲 BGM 与当前方案核心短音效（即使浏览器尚未解锁播放也可提前解码，点击瞬间 0ms 出声） */
  public async warmup(onStage?: (text: string) => void): Promise<void> {
    const ctx = this.getOrCreateCtx();
    if (!ctx) return;
    const profile = this.audioProfile;
    const firstBgmKey = profile === 'remixed' ? 'remixed/sound_857' : 'sound_857';
    onStage?.('正在预解码首曲背景音乐…');
    await this.loadSample(firstBgmKey);
    onStage?.('正在预解码核心音效…');
    await this.preloadProfileSfx(profile);
    this.scheduleBackgroundBgmPrefetch();
  }

  private scheduleBackgroundBgmPrefetch() {
    if (this.bgmPrefetchStarted || typeof window === 'undefined') return;
    this.bgmPrefetchStarted = true;
    const order: BgmZoneId[] = [
      'sound_858',
      'sound_859',
      'sound_860',
      'sound_853',
      'sound_b1_b5',
      'sound_b6_b7',
    ];
    let idx = 0;
    const stepNext = () => {
      if (idx >= order.length) return;
      const zone = order[idx++];
      const key =
        this.audioProfile === 'remixed' || zone === 'sound_b1_b5' || zone === 'sound_b6_b7'
          ? `remixed/${zone}`
          : zone;
      this.loadSample(key).finally(() => {
        window.setTimeout(stepNext, 700);
      });
    };
    window.setTimeout(stepNext, 900);
  }

  private async preloadProfileSfx(profile: AudioProfile) {
    if (this.preloadedProfiles.has(profile)) return;
    this.preloadedProfiles.add(profile);

    const keys =
      profile === 'original'
        ? [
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
            'music_20',
            'music_21',
            'music_22',
            'music_23',
            'music_24',
          ]
        : [
            'jrpg/ui_confirm',
            'jrpg/ui_move',
            'jrpg/ui_close',
            'jrpg/step_1',
            'jrpg/step_2',
            'jrpg/open_door',
            'jrpg/stairs',
            'jrpg/sword',
            'jrpg/sword_crit',
            'jrpg/shield',
            'jrpg/punch',
            'jrpg/enc_slime',
            'jrpg/enc_beast',
            'jrpg/enc_steel',
            'jrpg/enc_boss',
            'jrpg/battle_victory',
            'jrpg/boss_victory',
            'jrpg/level_up',
            'jrpg/shop_buy',
            'jrpg/save_load',
            'jrpg/blocked',
          ];

    // 分批并发（每批 4 个），避免一次性阻塞主线程或抢占首曲 BGM 解码
    const BATCH = 4;
    for (let i = 0; i < keys.length; i += BATCH) {
      await Promise.all(keys.slice(i, i + BATCH).map((k) => this.loadSample(k)));
    }
  }

  private loadSample(pathKey: string): Promise<AudioBuffer | null> {
    const ctx = this.getOrCreateCtx();
    if (!ctx) return Promise.resolve(null);
    const existing = this.buffers.get(pathKey);
    if (existing) return Promise.resolve(existing);
    const inflight = this.loading.get(pathKey);
    if (inflight) return inflight;

    const p = (async () => {
      try {
        let arr: ArrayBuffer;
        const embedded =
          typeof window !== 'undefined'
            ? (window as unknown as { __EMBEDDED_ASSETS__?: Record<string, string> }).__EMBEDDED_ASSETS__
            : undefined;
        const dataUri = embedded?.[`/sfx/${pathKey}.mp3`];
        if (dataUri) {
          try {
            // 浏览器原生 fetch(dataURI) 在底层 C++ 线程解码，比 JS 同步 atob 循环快数倍且不卡主线程
            const res = await fetch(dataUri);
            arr = await res.arrayBuffer();
          } catch {
            const b64 = dataUri.slice(dataUri.indexOf(',') + 1);
            const bin = atob(b64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            arr = bytes.buffer;
          }
        } else {
          const base = import.meta.env.BASE_URL || '/';
          const normalizedBase = base.endsWith('/') ? base : `${base}/`;
          const res = await fetch(`${normalizedBase}sfx/${pathKey}.mp3?v=sfx_jrpg_6`);
          if (!res.ok || !this.ctx) return null;
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('text/html')) return null;
          arr = await res.arrayBuffer();
        }
        if (!this.ctx) return null;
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
    if (floor >= 30) return 'sound_b6_b7';
    if (floor >= 27) return 'sound_b1_b5';
    if (floor === 0 || floor === 25) return 'sound_857';
    if (floor >= 1 && floor <= 7) return 'sound_858';
    if (floor >= 8 && floor <= 14) return 'sound_859';
    if (floor >= 15 && floor <= 18) return 'sound_860';
    return 'sound_853';
  }

  public stopBgm() {
    this.bgmToken++;
    this.isStartingBgm = false;
    if (this.bgmLoopTimer !== null) {
      window.clearTimeout(this.bgmLoopTimer);
      this.bgmLoopTimer = null;
    }
    // 同步彻底停止并销毁所有已登记的 BGM 音源，从根源杜绝任何双轨叠加！
    for (const src of this.activeBgmSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeBgmSources.clear();
    this.bgmSource = null;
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
    if (
      this.currentBgmName === track &&
      this.currentBgmStyle === this.audioProfile &&
      (this.bgmSource || this.isStartingBgm)
    ) {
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
    this.isStartingBgm = true;
    this.currentBgmName = track;
    this.currentBgmStyle = style;
    const token = ++this.bgmToken;

    // remixed -> 全新改编版 BGM；original -> 原版 v1.0 BGM（地下 7 层始终使用专属深渊 BGM）
    let buf: AudioBuffer | null = null;
    let isCustomFile = false;
    if (style === 'remixed' || track === 'sound_b1_b5' || track === 'sound_b6_b7') {
      buf = await this.loadSample(`remixed/${track}`);
      if (buf) isCustomFile = true;
    }
    if (!buf) {
      buf = await this.loadSample(track);
    }
    if (!buf || this.muted || this.audioProfile !== style || token !== this.bgmToken || this.desiredBgmName !== track) {
      if (token === this.bgmToken) {
        this.isStartingBgm = false;
      }
      return;
    }

    // 再次清理任何可能残留的旧音源，确保任意时刻至多 1 条 BGM 在发声
    for (const old of this.activeBgmSources) {
      try {
        old.stop();
        old.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeBgmSources.clear();

    const { loopStart, loopEnd } = this.getGaplessLoopBounds(buf);
    const playDur = Math.max(2.0, loopEnd - loopStart);
    // 成熟游戏混音标准：BGM 总线严格压在 0.14（比动作 SFX 低约 14dB），绝不盖住战斗/脚步/开门音效
    const BGM_LEVEL = 0.14;
    // 双轨等功率（Equal-Power sin/cos）平滑交叉淡化循环
    const xfade = Math.min(3.0, playDur * 0.18);
    const CURVE_STEPS = 64;
    const fadeInCurve = new Float32Array(CURVE_STEPS);
    const fadeOutCurve = new Float32Array(CURVE_STEPS);
    for (let i = 0; i < CURVE_STEPS; i++) {
      const t = i / (CURVE_STEPS - 1);
      fadeInCurve[i] = Math.sin(t * Math.PI * 0.5);
      fadeOutCurve[i] = Math.cos(t * Math.PI * 0.5);
    }

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(75, ctx.currentTime);

    const busGain = ctx.createGain();
    busGain.gain.setValueAtTime(BGM_LEVEL, ctx.currentTime);

    const nodes: AudioNode[] = [hp, busGain];
    if (style === 'original' || isCustomFile) {
      hp.connect(busGain);
    } else {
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
      dryGain.connect(busGain);
      warmLow.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(busGain);
      nodes.push(warmLow, dryGain, convolver, wetGain);
    }
    busGain.connect(ctx.destination);
    this.bgmNodes = nodes;

    const launchCycle = (isFirst: boolean) => {
      if (!this.ctx || this.muted || token !== this.bgmToken) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const deckGain = this.ctx.createGain();
      const fadeIn = isFirst ? 0.35 : xfade;
      deckGain.gain.setValueAtTime(0.0001, now);
      deckGain.gain.setValueCurveAtTime(fadeInCurve, now, fadeIn);

      // 末尾提前 xfade 秒等功率平滑淡出，与下一轮的等功率淡入精确互补（总响度恒定无凹陷）
      const fadeOutStart = now + Math.max(fadeIn + 0.2, playDur - xfade);
      deckGain.gain.setValueAtTime(1.0, fadeOutStart);
      deckGain.gain.setValueCurveAtTime(fadeOutCurve, fadeOutStart, xfade);

      src.connect(deckGain);
      deckGain.connect(hp);

      this.activeBgmSources.add(src);
      this.bgmSource = src;
      src.onended = () => {
        this.activeBgmSources.delete(src);
        try {
          src.disconnect();
          deckGain.disconnect();
        } catch {
          // ignore
        }
      };

      src.start(now, loopStart, playDur);

      // 提前 xfade 秒无缝启动下一轮循环
      const nextDelayMs = Math.max(500, Math.round((playDur - xfade) * 1000));
      this.bgmLoopTimer = window.setTimeout(() => launchCycle(false), nextDelayMs);
    };

    this.isStartingBgm = false;
    this.currentBgmName = track;
    this.currentBgmStyle = style;
    launchCycle(true);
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

    if (!this.bgmSource && !this.isStartingBgm && !this.muted) {
      this.startBgmTrack(this.desiredBgmName);
    }

    const buf = this.buffers.get(name);
    if (!buf) {
      const requestedAt = performance.now();
      this.loadSample(name).then((loaded) => {
        if (!loaded || this.muted || !this.ctx || performance.now() - requestedAt > 180) return;
        const src = this.ctx.createBufferSource();
        src.buffer = loaded;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(volume, this.ctx.currentTime);
        src.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(this.ctx.currentTime);
      });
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

  /** 按当前音频方案播放短音效：原版播放原始 SWF 采样，改编版/重制版播放统一精简的日式 RPG 高清音效 */
  private playPair(jrpgKey: string, originalKey: string, jrpgVol: number, originalVol: number) {
    if (this.audioProfile === 'original') {
      this.playOriginal(originalKey, originalVol);
    } else if (this.buffers.has(jrpgKey)) {
      this.playOriginal(jrpgKey, jrpgVol);
    } else {
      this.loadSample(jrpgKey);
      this.playOriginal(originalKey, originalVol);
    }
  }

  /** 勇者攻击音效（与原版一致：普攻/暴击两档，简洁干脆） */
  heroAttack(_weaponTier: number, _monsterId: string, isCrit: boolean) {
    if (isCrit) this.heavySlash();
    else this.swordSlash();
  }

  /** 魔物攻击/格挡音效（与原版一致：格挡/受击两档） */
  monsterAttack(_monsterId: string, _shieldTier: number, blocked: boolean) {
    if (blocked) this.shieldBlock();
    else this.heroHurt();
  }

  step() {
    const now = performance.now();
    // 连续按住方向键高速移动时，按自然步频（210ms 间隔）稳定触发脚步，防止多个脚步声重叠打架造成“一卡一卡”
    if (now - this.lastStepAt < 210) return;
    this.lastStepAt = now;
    const stepKey = (this.stepVariant++ % 2) === 0 ? 'jrpg/step_1' : 'jrpg/step_2';
    this.playPair(stepKey, 'music_00', 0.40, 0.34);
  }

  swordSlash() {
    this.playPair('jrpg/sword', 'music_12', 0.56, 0.58);
  }

  heavySlash() {
    this.playPair('jrpg/sword_crit', 'music_08', 0.64, 0.68);
  }

  shieldBlock() {
    this.playPair('jrpg/shield', 'music_13', 0.52, 0.54);
  }

  heroHurt() {
    this.playPair('jrpg/punch', 'music_05', 0.54, 0.56);
  }

  hit() {
    this.swordSlash();
  }

  uiMove() {
    this.playPair('jrpg/ui_move', 'music_09', 0.24, 0.20);
  }

  uiConfirm() {
    this.playPair('jrpg/ui_confirm', 'music_01', 0.32, 0.26);
  }

  uiClose() {
    this.playPair('jrpg/ui_close', 'music_07', 0.26, 0.22);
  }

  /** 遭遇魔物开战登场音效（对齐原版 SWF music_20/22/23/24） */
  encounter(monsterId: string) {
    if (['m_0', 'm_1', 'm_3', 'm_11'].includes(monsterId)) {
      this.playPair('jrpg/enc_slime', 'music_20', 0.46, 0.46);
    } else if (['m_13', 'm_19', 'm_31', 'm_32'].includes(monsterId)) {
      this.playPair('jrpg/enc_boss', 'music_24', 0.54, 0.56);
    } else if (['m_2', 'm_4', 'm_5', 'm_6', 'm_8', 'm_9', 'm_10', 'm_18', 'm_22', 'm_30'].includes(monsterId)) {
      this.playPair('jrpg/enc_beast', 'music_22', 0.46, 0.48);
    } else {
      this.playPair('jrpg/enc_steel', 'music_23', 0.46, 0.46);
    }
  }

  battleVictory() {
    this.playPair('jrpg/battle_victory', 'music_03', 0.50, 0.56);
  }

  /** 与原版 music_01 完全一致：拾取宝石/钥匙/药水/装备/对话统一使用同一个清脆交互音 */
  pickupGem() {
    this.playPair('jrpg/ui_confirm', 'music_01', 0.44, 0.62);
  }

  pickupKey() {
    this.playPair('jrpg/ui_confirm', 'music_01', 0.44, 0.62);
  }

  drinkPotion() {
    this.playPair('jrpg/ui_confirm', 'music_01', 0.44, 0.62);
  }

  equip() {
    this.playPair('jrpg/ui_confirm', 'music_01', 0.46, 0.66);
  }

  openDoor() {
    this.playPair('jrpg/open_door', 'music_07', 0.58, 0.66);
  }

  stairs() {
    this.playPair('jrpg/stairs', 'music_07', 0.76, 0.62);
  }

  shopBuy() {
    this.playPair('jrpg/shop_buy', 'music_11', 0.52, 0.64);
  }

  levelUp() {
    this.playPair('jrpg/level_up', 'music_04', 0.56, 0.68);
  }

  secret() {
    this.playPair('jrpg/battle_victory', 'music_03', 0.54, 0.66);
  }

  dialogue() {
    this.playPair('jrpg/ui_confirm', 'music_01', 0.30, 0.32);
  }

  saveLoad() {
    this.playPair('jrpg/save_load', 'music_21', 0.48, 0.58);
  }

  blocked() {
    this.playPair('jrpg/blocked', 'music_10', 0.44, 0.52);
  }

  bossVictory() {
    this.playPair('jrpg/boss_victory', 'music_03', 0.60, 0.74);
  }
}

export const sound = new V112SoundEngine();
