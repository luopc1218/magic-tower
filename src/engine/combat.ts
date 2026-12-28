import { CombatPreview, HeroState, MonsterDef } from '../types/game';

/**
 * 计算单场确定性战斗的精确战损、回合数、以及现代魔塔核心 QoL：下一攻击临界点
 */
export function calculateCombat(hero: Pick<HeroState, 'atk' | 'def' | 'hp'>, monster: MonsterDef): CombatPreview {
  const heroDmgPerHit = Math.max(0, hero.atk - monster.def);
  const monsterDmgPerHit = Math.max(0, monster.atk - hero.def);

  if (heroDmgPerHit <= 0) {
    // 无法破防：计算破防后需要加多少攻击才能打赢，这里标记为不可战胜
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

  // 勇者先攻，每击打掉 heroDmgPerHit
  const heroHitsNeeded = Math.ceil(monster.hp / heroDmgPerHit);
  const monsterHits = Math.max(0, heroHitsNeeded - 1);
  const totalDamage = monsterHits * monsterDmgPerHit;

  // 计算下一攻击临界点：最少增加多少攻击可以使 heroHitsNeeded 至少减 1
  let nextCritAtkNeeded: number | null = null;
  let nextCritDmgSaved = 0;

  if (heroHitsNeeded > 1 && monsterDmgPerHit > 0) {
    const targetHits = heroHitsNeeded - 1;
    const neededDmgPerHit = Math.ceil(monster.hp / targetHits);
    const neededAtk = monster.def + neededDmgPerHit;
    const deltaAtk = neededAtk - hero.atk;
    if (deltaAtk > 0) {
      nextCritAtkNeeded = deltaAtk;
      const newMonsterHits = Math.max(0, Math.ceil(monster.hp / (neededAtk - monster.def)) - 1);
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
