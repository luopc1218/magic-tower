import { CombatPreview, HeroState, MonsterDef } from '../types/game';

/**
 * 200 级及以上暴击觉醒倍率：200% * (等级 / 200) = 等级 / 100（如 200 级为 2.0 倍，250 级为 2.5 倍）
 */
export function getGuaranteedCritMultiplier(level: number): number {
  return level >= 200 ? level / 100 : 1;
}

/**
 * 计算单场战斗的精确战损、回合数与下一攻击临界点：
 * - 等级 < 200：按基础非暴击伤害计算（保底安全线，避免随机暴击误导导致暴毙）；
 * - 等级 >= 200：100% 必暴，暴击伤害为 200% * (等级 / 200)，显伤与能否开战判定均计入必暴伤害！
 */
export function calculateCombat(
  hero: Pick<HeroState, 'level' | 'atk' | 'def' | 'hp'>,
  monster: MonsterDef
): CombatPreview {
  const heroDmgPerHit = Math.max(0, hero.atk - monster.def);
  const monsterDmgPerHit = Math.max(0, monster.atk - hero.def);

  if (heroDmgPerHit <= 0) {
    const atkToBreak = monster.def - hero.atk + 1;
    return {
      canWin: false,
      damage: Infinity,
      rounds: Infinity,
      heroDmgPerHit: 0,
      monsterDmgPerHit,
      nextCritAtkNeeded: atkToBreak,
      nextCritDmgSaved: 0,
      defForZeroDamage: Math.max(0, monster.atk - hero.def),
    };
  }

  const isGuaranteedCrit = hero.level >= 200;
  const effectiveDmgPerHit = isGuaranteedCrit
    ? Math.max(1, Math.floor(heroDmgPerHit * (hero.level / 100)))
    : heroDmgPerHit;

  // 勇者先攻，每击打掉 effectiveDmgPerHit
  const heroHitsNeeded = Math.ceil(monster.hp / effectiveDmgPerHit);
  const monsterHits = Math.max(0, heroHitsNeeded - 1);
  const totalDamage = monsterHits * monsterDmgPerHit;

  // 计算下一攻击临界点：最少增加多少攻击可以使 heroHitsNeeded 至少减 1
  let nextCritAtkNeeded: number | null = null;
  let nextCritDmgSaved = 0;

  if (heroHitsNeeded > 1 && monsterDmgPerHit > 0) {
    const targetHits = heroHitsNeeded - 1;
    const neededEffectiveDmg = Math.ceil(monster.hp / targetHits);
    const neededBaseDmg = isGuaranteedCrit
      ? Math.ceil((neededEffectiveDmg * 100) / hero.level)
      : neededEffectiveDmg;
    const neededAtk = monster.def + neededBaseDmg;
    const deltaAtk = neededAtk - hero.atk;
    if (deltaAtk > 0) {
      nextCritAtkNeeded = deltaAtk;
      const newEff = isGuaranteedCrit
        ? Math.max(1, Math.floor(neededBaseDmg * (hero.level / 100)))
        : neededBaseDmg;
      const newMonsterHits = Math.max(0, Math.ceil(monster.hp / newEff) - 1);
      nextCritDmgSaved = totalDamage - newMonsterHits * monsterDmgPerHit;
    }
  }

  return {
    canWin: hero.hp > totalDamage,
    damage: totalDamage,
    rounds: heroHitsNeeded,
    heroDmgPerHit,
    monsterDmgPerHit,
    nextCritAtkNeeded,
    nextCritDmgSaved,
    defForZeroDamage: Math.max(0, monster.atk - hero.def),
  };
}
