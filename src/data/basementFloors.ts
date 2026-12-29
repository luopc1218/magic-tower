import { Direction, FloorDef, TileCell } from '../types/game';

/**
 * 隐藏终章：塔底 3 层地下室（内部编号 27..29，界面显示 B1F..B3F）
 * 触发方式：26F 击败太古魔龙后，不找 18F 假公主，回到 0F 出生格 (5, 9) 踏入出现的楼梯。
 *
 * 设计：
 * - B1F：勇者尸窖 — 一本道主廊 + 4 处奖品分叉，大量高经验精英尸骸傀儡喂经验；
 * - B2F：王之宝库 — 遇到小偷（地下唯一对话），凿开左右封墙开启藏有大量神装与大飞羽的王之宝库；
 * - B3F：最初的梦魇 — 星海直桥尽头击杀 3x3「最初的勇者之梦魇」，无台词直接上前救出最北端真公主真正通关！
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
  // B1F (27): 勇者营地 — 伙伴临时营地，汇聚全部商人（高级祭坛/高级经验老人/钥匙买商/钥匙卖商）与大量免费钥匙/属性补给
  {
    floor: 27,
    name: '地下 B1 层',
    subtitle: '勇者营地',
    theme: 'entrance',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '####...####',
      '#yk.LCQ.ky#',
      '#p.......p#',
      '#a..E.M..d#',
      '#g...N...g#',
      '#a.......d#',
      '#b..k.k..y#',
      '####...####',
      '#####.#####',
      '#####D#####',
    ],
  },
  // B2F (28): 勇者尸窖 — 精英怪喂经验 + 4 处严格夹道奖品分叉
  {
    floor: 28,
    name: '地下 B2 层',
    subtitle: '勇者尸窖',
    theme: 'crypt',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '#####.#####',
      '#a12Y1Y21d#',
      '#p###2###k#',
      '#####2#####',
      '#####B#####',
      '#####3#####',
      '#k23Y3Y32p#',
      '#a###3###d#',
      '#####.#####',
      '#####D#####',
    ],
  },
  // B3F (29): 王之宝库 — 中央遇小偷(T)，对话后凿开 (3,4) 与 (7,4) 墙体开启左右「王之宝库」
  {
    floor: 29,
    name: '地下 B3 层',
    subtitle: '王之宝库',
    theme: 'sanctum',
    upSpawn: { x: 5, y: 1 },
    downSpawn: { x: 5, y: 9 },
    rows: [
      '#####U#####',
      '#####.#####',
      '#Wa#444#dS#',
      '#Hp#.#.#pk#',
      '#aa#.T.#db#',
      '####.5.####',
      '#####B#####',
      '#k45Y5Y54g#',
      '#p###5###p#',
      '#####.#####',
      '#####D#####',
    ],
  },
  // B4F (30): 最初的梦魇 — 战前精英补给密室 -> 3x3「最初的勇者之梦魇」 -> 最北端 (5,1) 真公主
  {
    floor: 30,
    name: '地下 B4 层',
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
    case 'y': return { kind: 'item', id: 'key_yellow' };
    case 'b': return { kind: 'item', id: 'key_blue' };
    case 'r': return { kind: 'item', id: 'key_red' };
    case 'k': return { kind: 'item', id: 'key_bundle' };
    case 'a': return { kind: 'item', id: 'gem_abyss_red' };
    case 'd': return { kind: 'item', id: 'gem_abyss_blue' };
    case 'p': return { kind: 'item', id: 'potion_abyss' };
    case 'g': return { kind: 'item', id: 'gold_bar' };
    case 'H': return { kind: 'item', id: 'holy_water' };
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
