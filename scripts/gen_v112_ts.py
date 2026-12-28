import json

data = json.load(open('/Users/luopeichun/Projects/magic-tower/swf_extracted/v112_parsed.json', encoding='utf-8'))

# 1. 生成完整的 33 种胖老鼠原版怪物表 src/data/monsters.ts
SPRITE_ALIAS = {
    0: 'm_green_slime',
    1: 'm_red_slime',
    2: 'm_small_bat',
    3: 'm_black_slime',
    4: 'm_skeleton',
    5: 'm_skeleton_soldier',
    6: 'm_orc',
    7: 'm_junior_guard',
    8: 'm_big_bat',
    9: 'm_red_bat',
    10: 'm_white_samurai',
    11: 'm_black_slime',
    12: 'm_red_mage',
    13: 'm_red_demon_lord',
    14: 'm_gold_guard',
    15: 'm_gold_captain',
    16: 'm_skeleton_captain',
    17: 'm_red_mage',
    18: 'm_nether_warrior',
    19: 'm_nether_lord',
    20: 'm_junior_mage',
    21: 'm_nether_warrior',
    22: 'm_gold_captain',
    23: 'm_junior_mage',
    24: 'm_red_mage',
    25: 'm_stone_golem',
    26: 'm_orc',
    27: 'm_dual_swordsman',
    28: 'm_nether_warrior',
    29: 'm_junior_guard',
    30: 'm_shadow_warrior',
    31: 'm_blood_shadow',
    32: 'm_magic_dragon',
}

lines = [
    "import { MonsterDef } from '../types/game';",
    "",
    "/**",
    " * 胖老鼠《魔塔 V1.12》1:1 原版 33 种怪物数值表（直接从魔塔V1.12.swf 提取）",
    " */",
    "export const MONSTERS: Record<string, MonsterDef> = {",
]

for k in sorted(data['monsters'].keys(), key=lambda x: int(x)):
    idx = int(k)
    hp, atk, df, gold, exp, name = data['monsters'][k]['fields']
    tier = 4 if idx in (13, 16, 19, 31, 32) else 3 if atk >= 200 else 2 if atk >= 40 else 1
    sprite = SPRITE_ALIAS.get(idx, 'm_skeleton')
    lines.append(f"  'm_{idx}': {{")
    lines.append(f"    id: 'm_{idx}',")
    lines.append(f"    name: '{name}',")
    lines.append(f"    hp: {hp},")
    lines.append(f"    atk: {atk},")
    lines.append(f"    def: {df},")
    lines.append(f"    gold: {gold},")
    lines.append(f"    exp: {exp},")
    lines.append(f"    tier: {tier},")
    lines.append(f"    spriteKey: '{sprite}',")
    lines.append(f"    description: '胖老鼠 V1.12 原版魔物 · {name}',")
    lines.append(f"  }},")

lines.append("};")
lines.append("")

with open('/Users/luopeichun/Projects/magic-tower/src/data/monsters.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))

# 2. 生成完整的 27 层原版地图数据 src/data/v112RawFloors.ts
flines = [
    "/**",
    " * 胖老鼠《魔塔 V1.12》全部 27 层原始 11x11 地图矩阵（直接从魔塔V1.12.swf 无损提取）",
    " * 0F: 序章 | 1F-21F: 主塔 | 22F-26F: 隐藏灵杖圣坛、血影与魔龙真结局线",
    " */",
    "export const V112_RAW_FLOORS: Record<number, number[][]> = {",
]
for i in range(27):
    grid = data['floors'][f'mt_line_{i:02d}']
    flines.append(f"  {i}: [")
    for row in grid:
        flines.append("    [" + ", ".join(f"{v:3d}" for v in row) + "],")
    flines.append("  ],")
flines.append("};")
flines.append("")

with open('/Users/luopeichun/Projects/magic-tower/src/data/v112RawFloors.ts', 'w', encoding='utf-8') as f:
    f.write('\n'.join(flines))

print('✅ Generated src/data/monsters.ts (33 monsters) and src/data/v112RawFloors.ts (27 floors)')
