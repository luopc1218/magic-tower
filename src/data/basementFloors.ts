import { Direction, FloorDef, TileCell } from '../types/game';

/**
 * 隐藏终章：塔底 7 层地下室（内部编号 27..33，界面显示 B1F..B7F）
 * 触发方式：26F 击败深渊血影后，不找 18F 假公主，回到 0F 出生格 (5, 9) 踏入出现的楼梯。
 *
 * 设计：
 * - B1F (27)：勇者营地 — 残火营地，汇聚全部商人（高级祭坛/高级经验老人/钥匙买商/钥匙卖商）与精简起步补给；
 * - B2F (28)：勇者尸窖 — 四室对称布局，低阶尸骸可直接击杀发育，高防精英把守金库引导先回 B1F 加点；
 * - B3F (29)：断剑回廊 — 环形回廊 + 内殿蓝门精英室 + 暗墙捷径；
 * - B4F (30)：执念迷宫 — 四象限迷宫 + 红门宝库，破防高阶尸傀方可通往王之宝库；
 * - B5F (31)：王之宝库 — 中央遇小偷(T)，凿开左右封墙开启藏有弑神圣剑、永恒星盾与永生圣杯的王之宝库；
 * - B6F (32)：轮回长廊 — 终极战前试炼长廊 + 双暗墙捷径 + 红蓝门补给室；
 * - B7F (33)：最初的梦魇 — 星海直桥尽头击杀 3x3「最初的勇者之梦魇」（略弱于 26F 魔龙），救出最北端真公主！
 */
interface RawBasementFloor {
  floor: number;
  name: string;
  subtitle: string;
  theme: FloorDef['theme'];
  upSpawn: { x: number; y: number };
  downSpawn: { x: number; y: number };
  rows: string[];
}

const RAW_BASEMENT: RawBasementFloor[] = [
  // B1F (27): 勇者营地
  {
    floor: 27,
    name: '地下 B1 层',
    subtitle: '勇者营地',
    theme: 'entrance',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '#K........#',
      '#.........#',
      '#...LCQ...#',
      '#.........#',
      '#p..E.M..g#',
      '#....N....#',
      '#.........#',
      '####...####',
      '#####.#####',
      '#####D#####',
    ],
  },
  // B2F (28): 勇者尸窖 — 主路 m_33/m_34 可先推进，东西蓝门金库由后期高阶 m_37 (防5100) 把守，引导后期传回扫荡
  {
    floor: 28,
    name: '地下 B2 层',
    subtitle: '勇者尸窖',
    theme: 'crypt',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '#a1.....1d#',
      '#p#Y###Y#p#',
      '#1...2...1#',
      '###Y#2#Y###',
      '#g5B...B5g#',
      '###Y#2#Y###',
      '#K2..3..2.#',
      '#a#Y###Y#d#',
      '##p.....p##',
      '#####D#####',
    ],
  },
  // B3F (29): 断剑回廊 — 外环 m_34/m_35 可绕行下层，内殿蓝门由后期巅峰 m_38 (防5500) 与 m_37 把守
  {
    floor: 29,
    name: '地下 B3 层',
    subtitle: '断剑回廊',
    theme: 'crypt',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '#.2.....2g#',
      '#.###Y###.#',
      '#2#a6.6d#2#',
      '#Y#p#B#p#Y#',
      '#3..3.3..3#',
      '#Y###Y###Y#',
      '#3#d5.5a#3#',
      '#.###F###.#',
      '#p3.....3.#',
      '#####D#####',
    ],
  },
  // B4F (30): 执念迷宫 — 主路 m_35/m_36 通往 B5F，东西红门双金库由后期 m_38 (防5500) 把守待成型后回访
  {
    floor: 30,
    name: '地下 B4 层',
    subtitle: '执念迷宫',
    theme: 'dungeon',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '#a3.....3d#',
      '#Y###Y###Y#',
      '#34..4..43#',
      '###B#4#B###',
      '#g6R...R6g#',
      '###Y#4#Y###',
      '#K4..4..4.#',
      '#p#Y###Y#p#',
      '##4.....4##',
      '#####D#####',
    ],
  },
  // B5F (31): 王之宝库 — 中央遇小偷(T)，左库 m_36 守弑神圣剑，右库 m_38 守永恒星盾（拿剑后再破右库）
  {
    floor: 31,
    name: '地下 B5 层',
    subtitle: '王之宝库',
    theme: 'sanctum',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '#####.#####',
      '#Wa#444#dS#',
      '#Hp#.#.#p.#',
      '#a4#.T.#6d#',
      '####.5.####',
      '#####B#####',
      '#.45Y5Y54g#',
      '#p###5###p#',
      '#####.#####',
      '#####D#####',
    ],
  },
  // B6F (32): 轮回长廊 — 终极战前试炼长廊 + 红门高级怪后藏【深渊破壁镐(I)】 + 双暗墙 (F)
  {
    floor: 32,
    name: '地下 B6 层',
    subtitle: '轮回长廊',
    theme: 'sanctum',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '#g5.....5.#',
      '#.#Y#I#Y#.#',
      '#5#a.6.d#5#',
      '#B###R###B#',
      '#p6..6..6p#',
      '#Y###Y###Y#',
      '#5#p6.6p#5#',
      '#.#F###F#.#',
      '#a6.....6d#',
      '#####D#####',
    ],
  },
  // B7F (33): 最初的梦魇 — 战前精英补给密室 -> 3x3「最初的勇者之梦魇」 -> 最北端 (5,1) 真公主
  {
    floor: 33,
    name: '地下 B7 层',
    subtitle: '最初的梦魇',
    theme: 'sanctum',
    upSpawn: { x: 5, y: 9 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '***********',
      '****#P#****',
      '****#.#****',
      '****xxx****',
      '****xxx****',
      '****xXx****',
      '****#6#****',
      '*pa6B6B6dp*',
      '****#p#****',
      '****#.#****',
      '*****U*****',
    ],
  },
];

function parseCell(ch: string): TileCell {
  switch (ch) {
    case '#': return { kind: 'wall' };
    case 'F': return { kind: 'fake_wall' };
    case '~': return { kind: 'lava' };
    case '*': return { kind: 'starry' };
    case 'Y': return { kind: 'door_yellow' };
    case 'B': return { kind: 'door_blue' };
    case 'R': return { kind: 'door_red' };
    case 'L': return { kind: 'shop_left' };
    case 'C': return { kind: 'shop_center' };
    case 'Q': return { kind: 'shop_right' };
    case 'U': return { kind: 'stairs_up', dir: 'down' };
    case 'D': return { kind: 'stairs_down', dir: 'up' };
    case 'K': return { kind: 'item', id: 'abyss_keyring' };
    case 'a': return { kind: 'item', id: 'gem_abyss_red' };
    case 'd': return { kind: 'item', id: 'gem_abyss_blue' };
    case 'p': return { kind: 'item', id: 'potion_abyss' };
    case 'g': return { kind: 'item', id: 'abyss_chest_gold' };
    case 'H': return { kind: 'item', id: 'abyss_chalice' };
    case 'I': return { kind: 'item', id: 'abyss_pickaxe' };
    case 'W': return { kind: 'item', id: 'sword_godslayer' };
    case 'S': return { kind: 'item', id: 'shield_eternal' };
    case 'E': return { kind: 'npc', id: 'elder' };
    case 'M': return { kind: 'npc', id: 'merchant_buy' };
    case 'N': return { kind: 'npc', id: 'merchant_sell' };
    case 'T': return { kind: 'npc', id: 'thief' };
    case 'P': return { kind: 'npc', id: 'princess' };
    case '1': return { kind: 'monster', id: 'm_33' };
    case '2': return { kind: 'monster', id: 'm_34' };
    case '3': return { kind: 'monster', id: 'm_35' };
    case '4': return { kind: 'monster', id: 'm_36' };
    case '5': return { kind: 'monster', id: 'm_37' };
    case '6': return { kind: 'monster', id: 'm_38' };
    case 'X': return { kind: 'monster', id: 'm_39' };
    case 'x': return { kind: 'boss_part', id: 'm_39' };
    default:  return { kind: 'floor' };
  }
}

export const BASEMENT_FLOORS: FloorDef[] = RAW_BASEMENT.map((bf) => ({
  floor: bf.floor,
  name: bf.name,
  subtitle: bf.subtitle,
  theme: bf.theme,
  upSpawn: bf.upSpawn,
  downSpawn: bf.downSpawn,
  grid: bf.rows.map((row, y) =>
    row.split('').map((ch) => {
      const cell = parseCell(ch);
      if (cell.kind === 'stairs_up') {
        cell.dir = (y === 10 ? 'up' : 'down') as Direction;
      } else if (cell.kind === 'stairs_down') {
        cell.dir = (y === 0 ? 'down' : 'up') as Direction;
      }
      return cell;
    })
  ),
}));
