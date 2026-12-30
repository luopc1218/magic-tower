import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Swords, Zap } from 'lucide-react';
import { MonsterDef } from '../types/game';
import { sound } from '../engine/sound';
import { spriteUrl } from '../engine/spriteLoader';
import { getMonsterName, tr, UI, useLang } from '../engine/i18n';

export interface ActiveBattle {
  monster: MonsterDef;
  targetX: number;
  targetY: number;
  heroStartHp: number;
  heroLevel: number;
  heroAtk: number;
  heroDef: number;
  weaponTier: number;
  shieldTier: number;
  heroDmgPerHit: number;
  monsterDmgPerHit: number;
  totalDamage: number;
  rounds: number;
}

export interface BattleResult {
  actualDamage: number;
  critCount: number;
}

interface BattleOverlayProps {
  battle: ActiveBattle;
  fastMode: boolean;
  onComplete: (result: BattleResult) => void;
}

type MonsterAttackStyle = 'claw' | 'magic' | 'slime' | 'weapon';
type HeroCombatPhase = 'idle' | 'windup' | 'smear' | 'follow' | 'guard' | 'guard_hit';

function getMonsterAttackStyle(monsterId: string): MonsterAttackStyle {
  if (['m_0', 'm_1', 'm_3', 'm_11'].includes(monsterId)) return 'slime';
  if (['m_2', 'm_8', 'm_9', 'm_31', 'm_32'].includes(monsterId)) return 'claw';
  if (['m_12', 'm_13', 'm_17', 'm_19', 'm_20', 'm_23', 'm_24'].includes(monsterId)) return 'magic';
  return 'weapon';
}

export const BattleOverlay: React.FC<BattleOverlayProps> = ({
  battle,
  fastMode,
  onComplete,
}) => {
  const lang = useLang();
  const [heroHp, setHeroHp] = useState(battle.heroStartHp);
  const [monsterHp, setMonsterHp] = useState(battle.monster.hp);
  const [round, setRound] = useState(1);
  const [turn, setTurn] = useState<'hero' | 'monster' | 'victory'>('hero');
  const [heroPhase, setHeroPhase] = useState<HeroCombatPhase>('guard');
  const [monsterPhase, setMonsterPhase] = useState<'idle' | 'windup' | 'attack' | 'hit' | 'crit_hit'>('idle');
  const [heroPopup, setHeroPopup] = useState<string>('');
  const [monsterPopup, setMonsterPopup] = useState<string>('');
  const [isCritFlash, setIsCritFlash] = useState(false);
  const [slashKey, setSlashKey] = useState(0);
  const [monsterFxKey, setMonsterFxKey] = useState(0);
  const [holdingSpace, setHoldingSpace] = useState(false);

  const speedRef = useRef(fastMode ? 4 : 1);
  useEffect(() => {
    speedRef.current = holdingSpace || fastMode ? 4 : 1;
  }, [holdingSpace, fastMode]);

  const atkStyle = getMonsterAttackStyle(battle.monster.id);

  // 暴击机制：等级 < 200 沿用原版随机暴击（2倍）；等级 >= 200 触发 100% 必暴且暴击伤害为 200% * (等级 / 200)
  const simulation = useMemo(() => {
    const steps: Array<{ dmg: number; isCrit: boolean; monsterHpAfter: number }> = [];
    let mHp = battle.monster.hp;
    let actualDamage = 0;
    let critCount = 0;

    while (mHp > 0 && steps.length < 2000) {
      const isCrit =
        battle.heroLevel >= 200 ? true : Math.floor(Math.random() * 200) < battle.heroLevel;
      const dmg =
        battle.heroLevel >= 200
          ? Math.max(1, Math.floor(battle.heroDmgPerHit * (battle.heroLevel / 100)))
          : isCrit
            ? battle.heroDmgPerHit * 2
            : battle.heroDmgPerHit;
      if (isCrit) critCount += 1;
      mHp = Math.max(0, mHp - dmg);
      steps.push({ dmg, isCrit, monsterHpAfter: mHp });
      if (mHp > 0) {
        actualDamage += battle.monsterDmgPerHit;
      }
    }
    return { steps, actualDamage, critCount };
  }, [battle]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        setHoldingSpace(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        setHoldingSpace(false);
      }
    };
    const onHoldStart = () => setHoldingSpace(true);
    const onHoldEnd = () => setHoldingSpace(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerdown', onHoldStart, { capture: true });
    window.addEventListener('pointerup', onHoldEnd, { capture: true });
    window.addEventListener('pointercancel', onHoldEnd, { capture: true });
    window.addEventListener('touchstart', onHoldStart, { capture: true, passive: true });
    window.addEventListener('touchend', onHoldEnd, { capture: true });
    window.addEventListener('touchcancel', onHoldEnd, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerdown', onHoldStart, { capture: true });
      window.removeEventListener('pointerup', onHoldEnd, { capture: true });
      window.removeEventListener('pointercancel', onHoldEnd, { capture: true });
      window.removeEventListener('touchstart', onHoldStart, { capture: true });
      window.removeEventListener('touchend', onHoldEnd, { capture: true });
      window.removeEventListener('touchcancel', onHoldEnd, { capture: true });
    };
  }, [onComplete, simulation]);

  useEffect(() => {
    let cancelled = false;
    let currHeroHp = battle.heroStartHp;
    let currRound = 1;

    const waitScaled = (baseMs: number) =>
      new Promise<void>((resolve) => {
        let remaining = baseMs;
        let last = performance.now();
        const step = (now: number) => {
          if (cancelled) return;
          const dt = now - last;
          last = now;
          remaining -= dt * speedRef.current;
          if (remaining <= 0) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

    const runBattle = async () => {
      await waitScaled(45);

      for (const step of simulation.steps) {
        if (cancelled) return;
        const { dmg, isCrit, monsterHpAfter } = step;

        // ========== 勇者回合（190ms）：蓄力(50ms) -> 挥拳/挥斩爆发(75ms，清晰可见) -> 命中收招(65ms) ==========
        setTurn('hero');
        setHeroPhase('windup');
        await waitScaled(50);
        if (cancelled) return;

        setHeroPhase('smear');
        sound.heroAttack(battle.weaponTier ?? 0, battle.monster.id, isCrit);
        await waitScaled(75);
        if (cancelled) return;

        setHeroPhase('follow');
        setMonsterPhase(isCrit ? 'crit_hit' : 'hit');
        setIsCritFlash(isCrit);
        setSlashKey((k) => k + 1);
        setMonsterPopup(isCrit ? `${tr(UI.critHit, lang)}! -${dmg}` : `-${dmg}`);
        setMonsterHp(monsterHpAfter);
        await waitScaled(isCrit ? 115 : 65);
        if (cancelled) return;

        setIsCritFlash(false);
        setMonsterPhase('idle');
        if (monsterHpAfter <= 0) {
          setHeroPhase('guard');
          setTurn('victory');
          await waitScaled(140);
          if (!cancelled) {
            onComplete({ actualDamage: simulation.actualDamage, critCount: simulation.critCount });
          }
          return;
        }

        // ========== 魔物回合（165ms）：勇者举盾/防御 -> 魔物反击 ==========
        setTurn('monster');
        setHeroPhase('guard');
        setMonsterPhase('windup');
        await waitScaled(60);
        if (cancelled) return;

        setMonsterPhase('attack');
        setMonsterFxKey((k) => k + 1);
        if (battle.monsterDmgPerHit > 0) {
          setHeroPhase('guard_hit');
          setHeroPopup(`-${battle.monsterDmgPerHit}`);
          sound.monsterAttack(battle.monster.id, battle.shieldTier ?? 0, false);
        } else {
          setHeroPhase('guard');
          setHeroPopup('0');
          sound.monsterAttack(battle.monster.id, battle.shieldTier ?? 0, true);
        }
        currHeroHp = Math.max(1, currHeroHp - battle.monsterDmgPerHit);
        setHeroHp(currHeroHp);
        currRound += 1;
        setRound(currRound);

        await waitScaled(80);
        if (cancelled) return;

        setMonsterPhase('idle');
        setHeroPhase('guard');
        await waitScaled(25);
      }
    };

    runBattle();
    return () => {
      cancelled = true;
    };
  }, [battle, onComplete, simulation]);

  const heroHpPct = Math.max(0, Math.min(100, (heroHp / Math.max(1, battle.heroStartHp)) * 100));
  const monsterHpPct = Math.max(0, Math.min(100, (monsterHp / Math.max(1, battle.monster.hp)) * 100));

  const wTier = Math.max(0, Math.min(5, battle.weaponTier ?? 0));
  const sTier = Math.max(0, Math.min(5, battle.shieldTier ?? 0));
  const atkPrefix = wTier === 0 ? 'hero_fist' : `hero_w${wTier}`;
  const heroSpriteSrc =
    heroPhase === 'windup'
      ? spriteUrl(`${atkPrefix}_windup`)
      : heroPhase === 'smear'
        ? spriteUrl(`${atkPrefix}_smear`)
        : heroPhase === 'follow'
          ? spriteUrl(`${atkPrefix}_follow`)
          : spriteUrl(`hero_g${sTier}`);

  return (
    <div
      className="battle-overlay"
      onPointerDown={(e) => {
        e.preventDefault();
        setHoldingSpace(true);
      }}
      onPointerUp={() => setHoldingSpace(false)}
      onPointerCancel={() => setHoldingSpace(false)}
      onTouchStart={(e) => {
        e.preventDefault();
        setHoldingSpace(true);
      }}
      onTouchEnd={() => setHoldingSpace(false)}
      onTouchCancel={() => setHoldingSpace(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className={`battle-panel ${isCritFlash ? 'crit-shake' : ''}`}>
        <div className="battle-top-strip">
          <span className="battle-round">
            <Swords size={14} /> R{round}
          </span>
          <span className="battle-title">
            {holdingSpace ? (
              <span className="speed-pill">
                <Zap size={11} /> {tr(UI.speed4x, lang)}
              </span>
            ) : (
              <span className="battle-space-tip">
                <span className="pc-only">{tr(UI.battlePcHint, lang)}</span>
                <span className="mobile-only">{tr(UI.battleMobHint, lang)}</span>
              </span>
            )}
          </span>
        </div>

        <div className="battle-arena">
          {/* 左侧：勇者（举盾仅播放动作帧，不再叠加大型护盾提示图标） */}
          <div className={`fighter-card left ${heroPhase === 'guard_hit' ? 'hit-flash' : ''}`}>
            <div className={`fighter-sprite-wrap hero-anim-${heroPhase}`}>
              <img src={heroSpriteSrc} alt="勇者" />

              {heroPhase === 'guard_hit' && (
                <svg key={monsterFxKey} className={`monster-hit-fx fx-${atkStyle}`} viewBox="0 0 100 100">
                  {atkStyle === 'claw' && (
                    <>
                      <path d="M 18 20 L 76 74" stroke="#f43f5e" strokeWidth="6" strokeLinecap="round" />
                      <path d="M 32 14 L 84 62" stroke="#fda4af" strokeWidth="5" strokeLinecap="round" />
                      <path d="M 12 36 L 64 84" stroke="#e11d48" strokeWidth="5" strokeLinecap="round" />
                    </>
                  )}
                  {atkStyle === 'magic' && (
                    <>
                      <circle cx="50" cy="50" r="32" fill="rgba(168,85,247,0.35)" stroke="#e879f9" strokeWidth="4" />
                      <path d="M 50 12 L 42 48 L 60 52 L 46 88" fill="none" stroke="#fef08a" strokeWidth="4" />
                    </>
                  )}
                  {atkStyle === 'slime' && (
                    <>
                      <circle cx="48" cy="48" r="22" fill="rgba(74,222,128,0.45)" stroke="#4ade80" strokeWidth="4" />
                      <circle cx="28" cy="30" r="7" fill="#86efac" />
                      <circle cx="72" cy="64" r="8" fill="#22c55e" />
                    </>
                  )}
                  {atkStyle === 'weapon' && (
                    <path d="M 80 18 Q 30 48 22 82" fill="none" stroke="#e2e8f0" strokeWidth="7" strokeLinecap="round" />
                  )}
                </svg>
              )}

              {heroPopup && (
                <span
                  key={`hp-${round}-${heroHp}-${monsterFxKey}`}
                  className={`battle-dmg-pop ${battle.monsterDmgPerHit === 0 ? 'zero' : 'hurt'}`}
                >
                  {heroPopup}
                </span>
              )}
            </div>
            <div className="fighter-name">{tr(UI.hero, lang)}</div>
            <div className="hp-bar-track">
              <div className="hp-bar-fill hero" style={{ width: `${heroHpPct}%` }} />
            </div>
            <div className="fighter-stats">
              <span>
                HP <strong>{heroHp}</strong>
              </span>
              <span>
                {battle.heroAtk} / {battle.heroDef}
              </span>
            </div>
          </div>

          <div className="battle-vs-col">
            <div
              className={`vs-emblem ${
                turn === 'hero' ? 'slash-right' : turn === 'monster' ? 'slash-left' : 'win'
              }`}
            >
              VS
            </div>
          </div>

          {/* 右侧：魔物 */}
          <div
            className={`fighter-card right ${
              monsterPhase === 'crit_hit' ? 'crit-hit-flash' : monsterPhase === 'hit' ? 'hit-flash' : ''
            }`}
          >
            <div className={`fighter-sprite-wrap monster-anim-${monsterPhase === 'crit_hit' ? 'hit' : monsterPhase}`}>
              <img src={spriteUrl(battle.monster.spriteKey)} alt={battle.monster.name} />

              {(monsterPhase === 'hit' || monsterPhase === 'crit_hit') && (
                <svg key={slashKey} className="monster-slashed-fx" viewBox="0 0 100 100">
                  <path
                    d="M 14 16 Q 52 46 88 86"
                    fill="none"
                    stroke={monsterPhase === 'crit_hit' ? '#fb923c' : '#fef08a'}
                    strokeWidth={monsterPhase === 'crit_hit' ? '11' : '8'}
                    strokeLinecap="round"
                  />
                  {monsterPhase === 'crit_hit' && (
                    <path
                      d="M 86 16 Q 48 46 14 86"
                      fill="none"
                      stroke="#fef08a"
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                  )}
                  <path
                    d="M 22 24 Q 52 48 80 78"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              )}

              {monsterPopup && (
                <span
                  key={`mp-${round}-${monsterHp}-${slashKey}`}
                  className={`battle-dmg-pop ${isCritFlash ? 'crit' : 'hit'}`}
                >
                  {monsterPopup}
                </span>
              )}
            </div>
            <div className="fighter-name">
              {getMonsterName(battle.monster.id, battle.monster.name, lang)}
              {battle.monster.tier === 4 && <span className="boss-tag">BOSS</span>}
            </div>
            <div className="hp-bar-track">
              <div className="hp-bar-fill monster" style={{ width: `${monsterHpPct}%` }} />
            </div>
            <div className="fighter-stats">
              <span>
                HP <strong>{monsterHp}</strong>
              </span>
              <span>
                {battle.monster.atk} / {battle.monster.def}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
