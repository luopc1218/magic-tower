import { Direction, FloorDef, TileCell } from '../types/game';
import { V112_RAW_FLOORS } from './v112RawFloors';
import { BASEMENT_FLOORS } from './basementFloors';

const BLOCKING_RAW = new Set([1, 15, 19, 20]);

/**
 * 根据原版地图实际相邻地形与落点标记（97/98），精确计算每处楼梯的开放入口朝向
 */
function inferStairEntryDir(raw: number[][], x: number, y: number, floor: number): Direction {
  // 22F 左右两侧传送梯靠边墙，入口明确朝向房间内部
  if (floor === 22 && x === 0) return 'right';
  if (floor === 22 && x === 10) return 'left';
  if (floor === 21 && x === 5 && y === 7) return 'up';

  const candidates: Array<{ dir: Direction; dx: number; dy: number }> = [
    { dir: 'down', dx: 0, dy: 1 },
    { dir: 'up', dx: 0, dy: -1 },
    { dir: 'left', dx: -1, dy: 0 },
    { dir: 'right', dx: 1, dy: 0 },
  ];

  // 1. 优先指向原版上下楼出生落点标记（97 / 98 / 99）
  for (const c of candidates) {
    const nx = x + c.dx;
    const ny = y + c.dy;
    if (nx >= 0 && nx < 11 && ny >= 0 && ny < 11) {
      const nv = raw[ny][nx];
      if (nv === 97 || nv === 98 || nv === 99) return c.dir;
    }
  }

  // 2. 次选任意非墙/岩浆/星海的可通行邻格
  for (const c of candidates) {
    const nx = x + c.dx;
    const ny = y + c.dy;
    if (nx >= 0 && nx < 11 && ny >= 0 && ny < 11 && !BLOCKING_RAW.has(raw[ny][nx])) {
      return c.dir;
    }
  }

  return 'down';
}

/**
 * 将胖老鼠《魔塔 V1.12》原始整数格子 ID 1:1 映射为引擎 TileCell
 */
function mapV112Cell(v: number): TileCell {
  // 地板与落点标记
  if (v === 0 || v === 97 || v === 98 || v === 99) return { kind: 'floor' };
  // 墙体、岩浆、星海、暗墙
  if (v === 1) return { kind: 'wall' };
  if (v === 19) return { kind: 'lava' };
  if (v === 20 || v === 15) return { kind: 'starry' };
  if (v === 115) return { kind: 'fake_wall' };

  // 门与楼梯
  if (v === 2) return { kind: 'door_yellow' };
  if (v === 3) return { kind: 'door_blue' };
  if (v === 4) return { kind: 'door_red' };
  if (v === 5) return { kind: 'door_iron' };
  if (v === 13) return { kind: 'stairs_up' };
  if (v === 14) return { kind: 'stairs_down' };

  // 3F / 11F 贪婪之神祭坛
  if (v === 21) return { kind: 'shop_left' };
  if (v === 22) return { kind: 'shop_center' };
  if (v === 23) return { kind: 'shop_right' };

  // NPC 与剧情触发格
  if (v === 24) return { kind: 'npc', id: 'fairy' };
  if (v === 25) return { kind: 'npc', id: 'thief' };
  if (v === 26) return { kind: 'npc', id: 'elder' };
  if (v === 27) return { kind: 'npc', id: 'merchant' };
  if (v === 28) return { kind: 'npc', id: 'princess' };
  if (v === 119) return { kind: 'event_trigger', id: 'boss_16f_intro' };
  if (v === 129) return { kind: 'event_trigger', id: 'boss_19f_intro' };

  // 物品
  const itemMap: Record<number, string> = {
    6: 'key_yellow',
    7: 'key_blue',
    8: 'key_red',
    9: 'gem_blue',
    10: 'gem_red',
    11: 'potion_red',
    12: 'potion_blue',
    30: 'feather',
    31: 'big_feather',
    32: 'flyer',
    33: 'holy_water',
    34: 'book',
    35: 'cross',
    36: 'key_bundle',
    38: 'hammer',
    39: 'gold_bar',
    71: 'sword_iron',
    72: 'sword_steel',
    73: 'sword_azure',
    74: 'sword_holy',
    75: 'sword_star',
    76: 'shield_iron',
    77: 'shield_steel',
    78: 'shield_gold',
    79: 'shield_star',
    80: 'shield_radiant',
    201: 'wand_ice',
    202: 'wand_fire',
    203: 'wand_heart',
  };
  if (itemMap[v]) return { kind: 'item', id: itemMap[v] };

  // 常规怪物与 Boss（40..70 -> m_0..m_30）
  if (v >= 40 && v <= 70) {
    return { kind: 'monster', id: `m_${v - 40}` };
  }

  // 3x3 巨型血影（181..189，中心战斗格 188）
  if (v === 188) return { kind: 'monster', id: 'm_31' };
  if (v >= 181 && v <= 189) return { kind: 'boss_part', id: 'm_31' };

  // 3x3 巨型魔龙（191..199，中心战斗格 198）
  if (v === 198) return { kind: 'monster', id: 'm_32' };
  if (v >= 191 && v <= 199) return { kind: 'boss_part', id: 'm_32' };

  return { kind: 'floor' };
}

function findMarker(raw: number[][], marker: number, fallback: { x: number; y: number }) {
  for (let y = 0; y < 11; y++) {
    for (let x = 0; x < 11; x++) {
      if (raw[y][x] === marker) return { x, y };
    }
  }
  return fallback;
}

const FLOOR_TITLES: Record<number, { name: string; subtitle: string; theme: FloorDef['theme'] }> = {
  0: { name: '魔塔序章', subtitle: '仙子的托付', theme: 'entrance' },
  1: { name: '第 1 层', subtitle: '圣光徽与启程', theme: 'dungeon' },
  2: { name: '第 2 层', subtitle: '囚徒秘室', theme: 'dungeon' },
  3: { name: '第 3 层', subtitle: '贪婪祭坛 · 铁剑', theme: 'dungeon' },
  4: { name: '第 4 层', subtitle: '神偷的约定', theme: 'dungeon' },
  5: { name: '第 5 层', subtitle: '经验老人与铁盾', theme: 'dungeon' },
  6: { name: '第 6 层', subtitle: '魔塔长廊', theme: 'dungeon' },
  7: { name: '第 7 层', subtitle: '风之罗盘密室', theme: 'crypt' },
  8: { name: '第 8 层', subtitle: '卫兵哨站', theme: 'crypt' },
  9: { name: '第 9 层', subtitle: '十字架与青锋剑', theme: 'crypt' },
  10: { name: '第 10 层', subtitle: '骷髅队长之厅', theme: 'crypt' },
  11: { name: '第 11 层', subtitle: '高级祭坛 · 黄金盾', theme: 'crypt' },
  12: { name: '第 12 层', subtitle: '星光神榔与商人', theme: 'crypt' },
  13: { name: '第 13 层', subtitle: '武道宗师之厅', theme: 'crypt' },
  14: { name: '第 14 层', subtitle: '圣水秘殿', theme: 'sanctum' },
  15: { name: '第 15 层', subtitle: '圣光剑与星光盾', theme: 'sanctum' },
  16: { name: '第 16 层', subtitle: '红衣魔王前哨', theme: 'sanctum' },
  17: { name: '第 17 层', subtitle: '魔将回廊', theme: 'sanctum' },
  18: { name: '第 18 层', subtitle: '囚禁的公主', theme: 'sanctum' },
  19: { name: '第 19 层', subtitle: '冥灵神殿 · 神装', theme: 'sanctum' },
  20: { name: '第 20 层', subtitle: '终焉前夜', theme: 'sanctum' },
  21: { name: '第 21 层', subtitle: '冥灵魔王王座', theme: 'sanctum' },
  22: { name: '第 22 层', subtitle: '三灵杖圣坛（隐藏）', theme: 'entrance' },
  23: { name: '第 23 层', subtitle: '炎之灵杖秘境', theme: 'sanctum' },
  24: { name: '地下秘层', subtitle: '飞羽宝库', theme: 'crypt' },
  25: { name: '第 25 层', subtitle: '心之灵杖秘境', theme: 'sanctum' },
  26: { name: '最终圣域', subtitle: '血影决战', theme: 'sanctum' },
};

export const INITIAL_FLOORS: FloorDef[] = [
  ...Array.from({ length: 27 }, (_, floor) => {
    const raw = V112_RAW_FLOORS[floor];
    const meta = FLOOR_TITLES[floor];
    const upSpawn = findMarker(raw, 97, findMarker(raw, 99, { x: 5, y: 9 }));
    const downSpawn = findMarker(raw, 98, upSpawn);
    return {
      floor,
      name: meta.name,
      subtitle: meta.subtitle,
      theme: meta.theme,
      upSpawn,
      downSpawn,
      grid: raw.map((row, y) =>
        row.map((v, x) => {
          const cell = mapV112Cell(v);
          if (cell.kind === 'stairs_up' || cell.kind === 'stairs_down') {
            cell.dir = inferStairEntryDir(raw, x, y, floor);
          }
          return cell;
        })
      ),
    };
  }),
  ...BASEMENT_FLOORS,
];

export function cloneInitialFloors(): Record<number, TileCell[][]> {
  const result: Record<number, TileCell[][]> = {};
  for (const f of INITIAL_FLOORS) {
    result[f.floor] = f.grid.map((row) => row.map((cell) => ({ ...cell })));
  }
  return result;
}
