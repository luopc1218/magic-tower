/**
 * 胖老鼠《魔塔 V1.12》重制版打击感战斗音效引擎（Web Audio 物理建模 + 材质分层）
 * 根据【武器类型（空手 / 铁钢剑 / 青锋剑 / 圣光剑 / 神圣剑）】与【魔物材质（史莱姆 / 骷髅骨骸 / 重甲石像 / 秘法结界 / 血肉巨兽）】
 * 实时合成高辨识度、极具打击感的重制战斗音效！
 */

export type MonsterMaterial = 'slime' | 'bone' | 'armor' | 'magic' | 'flesh';
export type MonsterAttackKind = 'slime' | 'claw' | 'magic' | 'weapon';

export function getMonsterMaterial(monsterId: string): MonsterMaterial {
  if (['m_0', 'm_1', 'm_3', 'm_11'].includes(monsterId)) return 'slime';
  if (['m_4', 'm_5', 'm_10'].includes(monsterId)) return 'bone';
  if (['m_7', 'm_14', 'm_15', 'm_16', 'm_21', 'm_25', 'm_26', 'm_27', 'm_28', 'm_29'].includes(monsterId)) {
    return 'armor';
  }
  if (['m_12', 'm_13', 'm_17', 'm_19', 'm_20', 'm_23', 'm_24'].includes(monsterId)) return 'magic';
  return 'flesh';
}

export function getMonsterAttackKind(monsterId: string): MonsterAttackKind {
  if (['m_0', 'm_1', 'm_3', 'm_11'].includes(monsterId)) return 'slime';
  if (['m_2', 'm_8', 'm_9', 'm_31', 'm_32'].includes(monsterId)) return 'claw';
  if (['m_12', 'm_13', 'm_17', 'm_19', 'm_20', 'm_23', 'm_24'].includes(monsterId)) return 'magic';
  return 'weapon';
}

export class RemasteredCombatSfx {
  private noiseCache = new WeakMap<AudioContext, AudioBuffer>();

  private getNoise(ctx: AudioContext): AudioBuffer {
    let buf = this.noiseCache.get(ctx);
    if (!buf) {
      const len = Math.floor(ctx.sampleRate * 0.45);
      buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseCache.set(ctx, buf);
    }
    return buf;
  }

  private playTone(
    ctx: AudioContext,
    type: OscillatorType,
    fStart: number,
    fEnd: number,
    dur: number,
    vol: number,
    delay = 0
  ) {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, t);
    if (fEnd !== fStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t + dur);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playFilteredNoise(
    ctx: AudioContext,
    filterType: BiquadFilterType,
    fStart: number,
    fEnd: number,
    q: number,
    dur: number,
    vol: number,
    delay = 0
  ) {
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoise(ctx);
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(fStart, t);
    if (fEnd !== fStart) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t + dur);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  /** 勇者攻击命中：叠加【武器挥击层】+【魔物材质受击层】+【暴击重击层】 */
  public playHeroAttack(ctx: AudioContext, weaponTier: number, monsterId: string, isCrit: boolean) {
    const mat = getMonsterMaterial(monsterId);
    const tier = Math.max(0, Math.min(5, weaponTier));

    // ---- 1. 武器挥击与锋刃层 ----
    if (tier === 0) {
      // 空手重拳：厚实低频拳击闷响 + 紧凑皮手套啪击
      this.playTone(ctx, 'sine', 165, 46, 0.11, 0.42);
      this.playFilteredNoise(ctx, 'bandpass', 1050, 420, 1.4, 0.065, 0.28);
    } else if (tier <= 2) {
      // 铁剑 / 钢剑：干脆利落的冷钢破风 + 金属刃鸣
      this.playFilteredNoise(ctx, 'bandpass', 2600, 820, 1.8, 0.085, 0.26);
      this.playTone(ctx, 'triangle', 1480 + tier * 220, 680, 0.07, 0.16);
      this.playTone(ctx, 'sine', 140, 52, 0.09, 0.24);
    } else if (tier === 3) {
      // 青锋剑：寒冰晶锋斩击 + 清脆高频晶鸣
      this.playFilteredNoise(ctx, 'bandpass', 3600, 1200, 2.2, 0.095, 0.25);
      this.playTone(ctx, 'sine', 2480, 1860, 0.13, 0.14);
      this.playTone(ctx, 'triangle', 3720, 2800, 0.11, 0.09);
    } else if (tier === 4) {
      // 圣光 / 翡翠魔剑：附魔重斩 + 能量共鸣扫频
      this.playFilteredNoise(ctx, 'bandpass', 3000, 700, 1.5, 0.11, 0.28);
      this.playTone(ctx, 'sawtooth', 880, 310, 0.11, 0.12);
      this.playTone(ctx, 'sine', 1760, 1320, 0.14, 0.12);
    } else {
      // 黄金 / 神圣圣剑：宏大重剑破空 + 圣钟泛音共鸣
      this.playFilteredNoise(ctx, 'bandpass', 3400, 640, 1.4, 0.12, 0.30);
      this.playTone(ctx, 'sine', 130, 42, 0.13, 0.32);
      this.playTone(ctx, 'sine', 1046, 1046, 0.18, 0.13);
      this.playTone(ctx, 'triangle', 2093, 1980, 0.16, 0.09);
    }

    // ---- 2. 魔物材质受击反馈层（延迟 16ms 模拟接触瞬间） ----
    const hitDelay = 0.016;
    if (mat === 'slime') {
      // 史莱姆：弹性湿润粘液飞溅（快速上扬再回落的泡泡共振）
      this.playTone(ctx, 'sine', 340, 920, 0.06, 0.22, hitDelay);
      this.playTone(ctx, 'sine', 820, 220, 0.09, 0.18, hitDelay + 0.035);
      this.playFilteredNoise(ctx, 'bandpass', 1400, 520, 3.2, 0.09, 0.20, hitDelay);
    } else if (mat === 'bone') {
      // 骷髅骨骸：清脆干裂的骨头碰撞咔哒声（双段木质/骨质短促共振）
      this.playTone(ctx, 'triangle', 1080, 620, 0.038, 0.26, hitDelay);
      this.playTone(ctx, 'triangle', 1680, 940, 0.042, 0.20, hitDelay + 0.022);
      this.playFilteredNoise(ctx, 'highpass', 2200, 1800, 1.2, 0.045, 0.18, hitDelay);
    } else if (mat === 'armor') {
      // 重甲 / 卫兵 / 石怪：硬核金属交击铿锵声（非谐波钢板泛音群）
      this.playTone(ctx, 'square', 640, 590, 0.11, 0.10, hitDelay);
      this.playTone(ctx, 'sine', 1290, 1240, 0.13, 0.16, hitDelay);
      this.playTone(ctx, 'triangle', 2480, 2320, 0.12, 0.12, hitDelay);
      this.playFilteredNoise(ctx, 'highpass', 3200, 2400, 1.0, 0.07, 0.20, hitDelay);
    } else if (mat === 'magic') {
      // 法师 / 魔王：秘法能量护盾碎裂声（高频晶振 + 空气爆裂）
      this.playTone(ctx, 'sine', 1860, 2960, 0.09, 0.15, hitDelay);
      this.playTone(ctx, 'triangle', 1240, 620, 0.12, 0.14, hitDelay + 0.015);
      this.playFilteredNoise(ctx, 'bandpass', 4200, 1600, 2.0, 0.11, 0.22, hitDelay);
    } else {
      // 蝙蝠 / 兽人 / 血影 / 魔龙：厚重血肉实感重击
      this.playTone(ctx, 'sine', 135, 40, 0.12, 0.34, hitDelay);
      this.playFilteredNoise(ctx, 'lowpass', 950, 260, 1.0, 0.09, 0.26, hitDelay);
    }

    // ---- 3. 原版 2× 暴击专属震撼爆发层 ----
    if (isCrit) {
      this.playTone(ctx, 'sine', 110, 28, 0.20, 0.44, 0.01);
      this.playTone(ctx, 'triangle', 1320, 2640, 0.14, 0.18, 0.015);
      this.playFilteredNoise(ctx, 'bandpass', 2400, 600, 1.1, 0.16, 0.28, 0.01);
    }
  }

  /** 魔物反击：根据护盾阶位（无伤格挡）或魔物攻击类型（勇者受击）播放专属音效 */
  public playMonsterAttack(ctx: AudioContext, monsterId: string, shieldTier: number, blocked: boolean) {
    const tier = Math.max(0, Math.min(5, shieldTier));
    if (blocked) {
      if (tier === 0) {
        // 空手格挡：紧实闷响
        this.playTone(ctx, 'sine', 210, 92, 0.08, 0.30);
        this.playFilteredNoise(ctx, 'lowpass', 720, 300, 1.0, 0.05, 0.18);
      } else if (tier <= 2) {
        // 铁盾 / 钢盾：厚重盾牌格挡“当！”
        this.playTone(ctx, 'triangle', 520, 480, 0.14, 0.22);
        this.playTone(ctx, 'sine', 1140, 1080, 0.15, 0.16);
        this.playFilteredNoise(ctx, 'bandpass', 2400, 1200, 1.8, 0.06, 0.18);
      } else {
        // 金盾 / 星光盾 / 神圣盾：清越圣盾弹反钟鸣
        this.playTone(ctx, 'sine', 660, 650, 0.18, 0.20);
        this.playTone(ctx, 'sine', 1320, 1310, 0.19, 0.15);
        this.playTone(ctx, 'triangle', 2640, 2500, 0.15, 0.10);
      }
      return;
    }

    // 勇者受击（按魔物攻击方式区分：粘液 / 利爪 / 魔法 / 兵器）
    const kind = getMonsterAttackKind(monsterId);
    if (kind === 'slime') {
      this.playTone(ctx, 'sine', 420, 160, 0.11, 0.28);
      this.playFilteredNoise(ctx, 'bandpass', 1200, 380, 2.4, 0.10, 0.22);
    } else if (kind === 'claw') {
      this.playFilteredNoise(ctx, 'bandpass', 3200, 900, 1.8, 0.09, 0.30);
      this.playTone(ctx, 'sawtooth', 320, 95, 0.09, 0.16);
    } else if (kind === 'magic') {
      this.playTone(ctx, 'sawtooth', 680, 180, 0.14, 0.16);
      this.playFilteredNoise(ctx, 'bandpass', 2800, 800, 2.0, 0.12, 0.22);
    } else {
      this.playTone(ctx, 'sine', 150, 48, 0.11, 0.34);
      this.playFilteredNoise(ctx, 'bandpass', 1500, 420, 1.3, 0.08, 0.24);
    }
  }
}
