import { FloorDef, TileCell } from '../types/game';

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
  // B2F (28): 勇者尸窖 — 仿原版 1F/2F 全屏 11×11 单格窄廊，北侧蓝门 5 件宝库由 m_37 严格堵口、东北红门 5 件宝库由 m_38 严格堵口
  {
    floor: 28,
    name: '地下 B2 层',
    subtitle: '勇者尸窖',
    theme: 'crypt',
    upSpawn: { x: 1, y: 0 },
    downSpawn: { x: 1, y: 10 },
    rows: [
      'U.1#aag#adp',
      '##.#dp5#g6a',
      'ap1###B##R#',
      '#Y##.#.#..#',
      '#.2.1...2.#',
      '#.#Y###Y#.#',
      '#1#a#p.#d2#',
      '#p#d#12#a.#',
      '#Y##Y#Y##3#',
      '#K.2...3..#',
      'D.#g#pda###',
    ],
  },
  // B3F (29): 断剑回廊 — 仿原版 3F/6F 蛇形单格回廊，西北红门 m_38 宝库 + 正北蓝门 m_37 金库 + 中央暗墙(F) m_37 密室（全部严格堵口）
  {
    floor: 29,
    name: '地下 B3 层',
    subtitle: '断剑回廊',
    theme: 'crypt',
    upSpawn: { x: 1, y: 10 },
    downSpawn: { x: 9, y: 0 },
    rows: [
      'adp#g#adp.D',
      'gp6#5#2#3##',
      '##R#B#.#.##',
      '#..2...#2.#',
      '#.####Y##Y#',
      '#2#adp#.#3#',
      '#.#pa5#3#.#',
      '#Y###F#Y#Y#',
      '#.3.....3.#',
      '#.##Y#Y##.#',
      'U..2K#gp2.#',
    ],
  },
  // B4F (30): 执念迷宫 — 仿原版 8F/10F 多重锁室迷宫，西北/中央双红门 m_38 宝库 + 正北蓝门 m_37 宝库（全部严格堵口） + 南侧暗墙(F)
  {
    floor: 30,
    name: '地下 B4 层',
    subtitle: '执念迷宫',
    theme: 'dungeon',
    upSpawn: { x: 9, y: 0 },
    downSpawn: { x: 1, y: 10 },
    rows: [
      'aap#gda#3.U',
      'dp6#p5p#.##',
      '##R##B##3.#',
      '#..4...4..#',
      '#Y####Y##Y#',
      '#3#apd#.#4#',
      '#.#d6a#.#.#',
      '#Y##R##Y#Y#',
      '#.4...4..4#',
      '#.##F####.#',
      'D.#Kgp4...#',
    ],
  },
  // B5F (31): 王之宝库 — 对称王室双库，中央小偷(T)需 B6F【深渊破壁镐】凿开左右黑曜封墙，左库 m_36 守剑与圣杯，右库 m_38 守盾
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
      '#Hp#.#.#pg#',
      '#a4#.T.#6d#',
      '#pd#.5.#pa#',
      '#####B#####',
      '#a45Y5Y54d#',
      '#pg##5##gp#',
      '#####.#####',
      '#####D#####',
    ],
  },
  // B6F (32): 轮回长廊 — 全单格窄廊试炼 + 中央红门 R(5,5)->m_38(5,4) 严格堵口【深渊破壁镐 I(5,3)】 + 双暗墙(F)密室
  {
    floor: 32,
    name: '地下 B6 层',
    subtitle: '轮回长廊',
    theme: 'sanctum',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '#gp5...5pg#',
      '#Y#######Y#',
      '#5#a#I#d#5#',
      '#.#p#6#p#.#',
      '#.#Y#R#Y#.#',
      '#5...6...5#',
      '#Y###6###Y#',
      '#6#a#6#d#6#',
      '#p#F...F#p#',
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
    case 'U': return { kind: 'stairs_up' };
    case 'D': return { kind: 'stairs_down' };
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
  grid: bf.rows.map((row) =>
    row.split('').map((ch) => parseCell(ch))
  ),
}));
