import { Direction, GameSnapshot, SaveSlotMeta, TileCell } from '../types/game';
import { cloneInitialFloors } from '../data/floors';

const STORAGE_PREFIX = 'magic_tower_v112_hd2d_slot_';
const AUTO_SAVE_KEY = 'magic_tower_v112_hd2d_autosave_v2';
const SCHEMA_VERSION = 2;

export interface StoredSave {
  version?: number;
  meta: SaveSlotMeta;
  snapshot: GameSnapshot;
}

interface StoredAutoSave {
  version: number;
  snapshot: GameSnapshot;
}

const VALID_FACING: Direction[] = ['up', 'down', 'left', 'right'];

function safeInt(v: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : fallback;
  return Math.max(min, Math.min(max, n));
}

function isValidGrid(grid: unknown): grid is TileCell[][] {
  return (
    Array.isArray(grid) &&
    grid.length === 11 &&
    grid.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 11 &&
        row.every((cell) => cell && typeof cell === 'object' && typeof cell.kind === 'string')
    )
  );
}

const MAX_FLOOR = 33; // 0..26F + B1F..B7F (27..33)

function hasEntity(grid: TileCell[][] | undefined, kind: TileCell['kind'], id?: string): boolean {
  if (!grid) return false;
  for (let y = 0; y < 11; y++) {
    for (let x = 0; x < 11; x++) {
      const c = grid[y]?.[x];
      if (!c) continue;
      if (c.kind === kind && (id === undefined || c.id === id)) return true;
    }
  }
  return false;
}

/**
 * 严格校验并修复存档快照（双向自愈：地图状态 ↔ 剧情节点），完整兼容所有旧版本存档，杜绝跨版本读档错位或剧情断链
 */
export function sanitizeSnapshot(raw: unknown): GameSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<GameSnapshot>;
  if (!s.hero || typeof s.hero !== 'object' || !s.floors || typeof s.floors !== 'object') {
    return null;
  }

  const rawCurFloor = typeof s.currentFloor === 'number' && Number.isFinite(s.currentFloor)
    ? Math.floor(s.currentFloor)
    : 0;
  const clampedFromLegacyBasement = rawCurFloor > MAX_FLOOR;
  let currentFloor = safeInt(rawCurFloor, 0, 0, MAX_FLOOR);
  const rawFloors = s.floors as Record<string | number, unknown>;
  const freshFloors = cloneInitialFloors();
  const floors: Record<number, TileCell[][]> = {};

  for (let f = 0; f <= MAX_FLOOR; f++) {
    const candidate = rawFloors[f] ?? rawFloors[String(f)];
    if (isValidGrid(candidate)) {
      floors[f] = candidate.map((row) =>
        row.map((cell) => ({
          kind: cell.kind,
          ...(cell.id ? { id: String(cell.id) } : {}),
          ...(VALID_FACING.includes(cell.dir as Direction) ? { dir: cell.dir as Direction } : {}),
        }))
      );
    } else if (freshFloors[f]) {
      floors[f] = freshFloors[f];
    }
  }

  // 向下兼容旧版 3 层 / 4 层地下室存档 -> 平滑迁移到 7 层结构（27:B1营地 28:B2尸窖 29:B3回廊 30:B4迷宫 31:B5宝库 32:B6长廊 33:B7梦魇）
  const isLegacy3FloorBasement =
    !hasEntity(floors[27], 'shop_center') &&
    (hasEntity(floors[27], 'monster', 'm_33') || hasEntity(floors[28], 'npc', 'thief') || hasEntity(floors[29], 'npc', 'princess'));
  const isLegacy4FloorBasement =
    !isLegacy3FloorBasement &&
    (hasEntity(floors[29], 'npc', 'thief') || hasEntity(floors[30], 'npc', 'princess')) &&
    !hasEntity(floors[31], 'npc', 'thief');

  if (isLegacy3FloorBasement) {
    floors[33] = floors[29];
    floors[32] = freshFloors[32];
    floors[31] = floors[28];
    floors[30] = freshFloors[30];
    floors[29] = freshFloors[29];
    floors[28] = floors[27];
    floors[27] = freshFloors[27];
    if (currentFloor === 29) currentFloor = 33;
    else if (currentFloor === 28) currentFloor = 31;
    else if (currentFloor === 27) currentFloor = 28;
  } else if (isLegacy4FloorBasement) {
    floors[33] = floors[30];
    floors[32] = freshFloors[32];
    floors[31] = floors[29];
    floors[30] = freshFloors[30];
    floors[29] = freshFloors[29];
    if (currentFloor === 30) currentFloor = 33;
    else if (currentFloor === 29) currentFloor = 31;
  }

  // 修复旧版 B1F 入口被 (4..6, 2) 祭坛堵死的布局（直接替换为新版宽敞营地地图，原入口 (4..6,1) 仍为可通行空地）
  if (
    floors[27]?.[2]?.[5]?.kind === 'shop_center' &&
    floors[27]?.[1]?.[3]?.kind === 'wall'
  ) {
    floors[27] = freshFloors[27];
  }

  // 地下室 B1F-B7F 旧道具自动升级为专属深渊新道具（兼容所有旧存档）
  const basementItemUpgrade: Record<string, string> = {
    gold_bar: 'abyss_chest_gold',
    key_yellow: 'abyss_keyring',
    key_blue: 'abyss_keyring',
    key_red: 'abyss_keyring',
    key_bundle: 'abyss_keyring',
    holy_water: 'abyss_chalice',
  };
  for (let bf = 27; bf <= 33; bf++) {
    const grid = floors[bf];
    if (!grid) continue;
    for (let y = 0; y < 11; y++) {
      for (let x = 0; x < 11; x++) {
        const cell = grid[y]?.[x];
        if (cell?.kind === 'item' && cell.id && basementItemUpgrade[cell.id]) {
          grid[y][x] = { kind: 'item', id: basementItemUpgrade[cell.id] };
        }
      }
    }
  }

  const h = s.hero;
  const keys = (h.keys ?? {}) as Partial<Record<'yellow' | 'blue' | 'red', unknown>>;
  const facing = VALID_FACING.includes(h.facing as Direction) ? (h.facing as Direction) : 'down';

  const fl = (s.flags ?? {}) as Partial<GameSnapshot['flags']>;
  const visitedRaw = Array.isArray(fl.visitedFloors)
    ? fl.visitedFloors.map((n) => safeInt(n, 0, 0, MAX_FLOOR))
    : [0];
  if (!visitedRaw.includes(currentFloor)) visitedRaw.push(currentFloor);
  const visitedFloors = Array.from(new Set(visitedRaw)).sort((a, b) => a - b);

  // 对旧存档中尚未踏足过的地下楼层（B1F–B7F），自动同步为最新地图设计
  for (let bf = 27; bf <= 33; bf++) {
    if (!visitedFloors.includes(bf) && freshFloors[bf]) {
      floors[bf] = freshFloors[bf];
    }
  }
  // 检测旧版宽走廊或漏口版 B2F/B3F/B4F/B6F 布局，自动升级为严格堵口的新版单格窄廊地图
  let upgradedBasementFloor = false;
  if (floors[28]?.[0]?.[0]?.kind === 'wall' || floors[28]?.[2]?.[5]?.kind !== 'wall') {
    floors[28] = freshFloors[28];
    if (currentFloor === 28) upgradedBasementFloor = true;
  }
  if (floors[29]?.[10]?.[0]?.kind === 'wall' || floors[29]?.[5]?.[6]?.kind !== 'wall') {
    floors[29] = freshFloors[29];
    if (currentFloor === 29) upgradedBasementFloor = true;
  }
  if (floors[30]?.[0]?.[10]?.kind === 'wall' || floors[30]?.[5]?.[6]?.kind !== 'wall') {
    floors[30] = freshFloors[30];
    if (currentFloor === 30) upgradedBasementFloor = true;
  }
  if (floors[32]?.[2]?.[5]?.kind !== 'wall' || floors[32]?.[2]?.[3]?.kind !== 'wall') {
    floors[32] = freshFloors[32];
    if (currentFloor === 32) upgradedBasementFloor = true;
  }
  if (floors[31]?.[4]?.[8]?.kind === 'monster' && floors[31][4][8].id === 'm_37') {
    floors[31][4][8] = { kind: 'monster', id: 'm_38' };
  }
  if (floors[28]?.[5]?.[7]?.kind === 'door_yellow') floors[28][5][7] = { kind: 'wall' };
  if (floors[28]?.[8]?.[4]?.kind === 'door_yellow') floors[28][8][4] = { kind: 'wall' };
  if (floors[29]?.[4]?.[6]?.kind === 'door_yellow') floors[29][4][6] = { kind: 'wall' };
  if (floors[29]?.[7]?.[7]?.kind === 'door_yellow') {
    floors[29][7][7] = { kind: 'wall' };
    if (floors[29][6]?.[7]) floors[29][6][7] = { kind: 'wall' };
    if (floors[29][5]?.[7]) floors[29][5][7] = { kind: 'wall' };
  }
  if (floors[30]?.[4]?.[6]?.kind === 'door_yellow') floors[30][4][6] = { kind: 'wall' };
  if (floors[30]?.[7]?.[7]?.kind === 'door_yellow') {
    floors[30][7][7] = { kind: 'wall' };
    if (floors[30][6]?.[7]) floors[30][6][7] = { kind: 'wall' };
    if (floors[30][5]?.[7]) floors[30][5][7] = { kind: 'wall' };
  }
  if (floors[31]?.[5]?.[4]?.kind === 'wall' && floors[31]?.[4]?.[5]?.kind === 'npc') {
    floors[31][5][4] = { kind: 'floor' };
    if (floors[31][5]?.[6]?.kind === 'wall') floors[31][5][6] = { kind: 'floor' };
  }

  // ===== 双向自愈 Phase 1：从旧存档地图实际状态反推可能缺失的剧情 Flag =====
  const fairyIntroDone = Boolean(fl.fairyIntroDone) || floors[0]?.[8]?.[5]?.kind !== 'npc';
  const elder16Done = Boolean(fl.elder16Done) || floors[16]?.[4]?.[4]?.kind !== 'npc';
  const hasIceWand = Boolean(h.hasIceWand);
  const hasFireWand = Boolean(h.hasFireWand);
  const hasHeartWand = Boolean(h.hasHeartWand);
  // 若旧存档已完成 16F 老人剧情但尚未唤醒冰之灵杖，自动补回曾被旧版 sanitize 丢失的神秘宝物
  const hasMysteryRelic = Boolean(h.hasMysteryRelic) || (elder16Done && !hasIceWand);

  const boss16Defeated = Boolean(fl.boss16Defeated) || !hasEntity(floors[16], 'monster', 'm_13');
  const boss19Defeated = Boolean(fl.boss19Defeated) || !hasEntity(floors[19], 'monster', 'm_19');
  const boss21Defeated = Boolean(fl.boss21Defeated) || !hasEntity(floors[21], 'monster', 'm_19');

  const dragonAwakened =
    Boolean(fl.dragonAwakened) ||
    hasEntity(floors[26], 'monster', 'm_32') ||
    (hasIceWand && hasFireWand && hasHeartWand && !hasEntity(floors[24], 'door_iron'));

  const shadowDefeated =
    Boolean(fl.shadowDefeated) ||
    (visitedFloors.includes(26) && !dragonAwakened && !hasEntity(floors[26], 'monster', 'm_31'));

  const dragonDefeated =
    Boolean(fl.dragonDefeated) ||
    (dragonAwakened && !hasEntity(floors[26], 'monster', 'm_32'));

  // 兼容旧存档：无论是击败 26F 血影、还是旧版已提前唤醒魔龙却打不过的存档，都开启 0F 地下隐藏入口，确保旧档丝滑下地刷神装再战魔龙！
  const basementUnlocked =
    Boolean(fl.basementUnlocked) ||
    shadowDefeated ||
    dragonAwakened ||
    dragonDefeated ||
    floors[0]?.[9]?.[5]?.kind === 'stairs_down';

  const basementCleared =
    Boolean(fl.basementCleared) ||
    (visitedFloors.includes(33) && !hasEntity(floors[33], 'npc', 'princess'));

  const b2fThiefDone =
    Boolean(fl.b2fThiefDone) ||
    floors[31]?.[4]?.[3]?.kind === 'floor' ||
    floors[31]?.[4]?.[7]?.kind === 'floor';

  const thief2fOpened = Boolean(fl.thief2fOpened) || floors[2]?.[6]?.[1]?.kind === 'floor';
  const thief18fOpened = Boolean(fl.thief18fOpened) || floors[18]?.[8]?.[5]?.kind === 'floor';
  const princessMet = Boolean(fl.princessMet) || floors[18]?.[10]?.[10]?.kind === 'stairs_up';

  // ===== 双向自愈 Phase 2：根据剧情 Flag 同步修复所有关键机关格 =====
  if (boss21Defeated && hasIceWand && floors[21]?.[0]?.[5]) {
    floors[21][0][5] = { kind: 'stairs_up' };
  }
  if (thief2fOpened && floors[2]) {
    if (floors[2][6]?.[1]) floors[2][6][1] = { kind: 'floor' };
    if (floors[2][7]?.[7]) floors[2][7][7] = { kind: 'floor' };
    if (floors[2][7]?.[9]) floors[2][7][9] = { kind: 'floor' };
  }
  if (thief18fOpened && floors[18]) {
    if (floors[18][8]?.[5]) floors[18][8][5] = { kind: 'floor' };
    if (floors[18][9]?.[5]) floors[18][9][5] = { kind: 'floor' };
    if (floors[18][5]?.[5]) floors[18][5][5] = { kind: 'floor' };
    if (floors[4]?.[0]?.[5]?.kind === 'npc') floors[4][0][5] = { kind: 'floor' };
  }
  if (princessMet && floors[18]?.[10]?.[10]) {
    floors[18][10][10] = { kind: 'stairs_up' };
  }
  if (dragonAwakened && !dragonDefeated && floors[26]) {
    for (let r = 1; r <= 3; r++) {
      for (let c = 4; c <= 6; c++) {
        floors[26][r][c] =
          r === 3 && c === 5
            ? { kind: 'monster', id: 'm_32' }
            : { kind: 'boss_part', id: 'm_32' };
      }
    }
  }
  if (basementUnlocked) {
    if (floors[0]?.[9]?.[5]) floors[0][9][5] = { kind: 'stairs_down', dir: 'up' };
    if (floors[26]?.[10]?.[5]) floors[26][10][5] = { kind: 'stairs_down', dir: 'up' };
  }
  if (b2fThiefDone && floors[31]) {
    if (floors[31][4]?.[3]) floors[31][4][3] = { kind: 'floor' };
    if (floors[31][4]?.[7]) floors[31][4][7] = { kind: 'floor' };
  }

  let heroX = clampedFromLegacyBasement ? 5 : safeInt(h.x, 5, 0, 10);
  let heroY = clampedFromLegacyBasement ? 1 : safeInt(h.y, 9, 0, 10);
  // 若旧存档恰好停在 0F (5,9) 且该格升级后变为隐藏地下楼梯，自动微调至 (5,8) 避免重叠
  if (currentFloor === 0 && basementUnlocked && heroX === 5 && heroY === 9) {
    heroY = 8;
  }
  // 若玩家当前正好停在被自动升级为新版单格窄廊的地下层，安全重定位至该层入口空地，防止卡墙
  if (upgradedBasementFloor) {
    const safeSpawns: Record<number, [number, number]> = {
      28: [1, 0],
      29: [1, 10],
      30: [9, 0],
      32: [5, 1],
    };
    const sp = safeSpawns[currentFloor];
    if (sp) {
      heroX = sp[0];
      heroY = sp[1];
    }
  }

  return {
    currentFloor,
    floors,
    hero: {
      level: safeInt(h.level, 1, 1),
      hp: safeInt(h.hp, 1000, 1),
      atk: safeInt(h.atk, 10, 0),
      def: safeInt(h.def, 10, 0),
      gold: safeInt(h.gold, 0, 0),
      exp: safeInt(h.exp, 0, 0),
      keys: {
        yellow: safeInt(keys.yellow, 0, 0),
        blue: safeInt(keys.blue, 0, 0),
        red: safeInt(keys.red, 0, 0),
      },
      hasBook: Boolean(h.hasBook),
      hasFlyer: Boolean(h.hasFlyer),
      hasCross: Boolean(h.hasCross),
      hasHammer: Boolean(h.hasHammer),
      hasAbyssPickaxe: Boolean(h.hasAbyssPickaxe),
      hasMysteryRelic,
      hasIceWand,
      hasFireWand,
      hasHeartWand,
      weaponTier: safeInt(h.weaponTier, 0, 0, 5),
      shieldTier: safeInt(h.shieldTier, 0, 0, 5),
      weaponName: typeof h.weaponName === 'string' ? h.weaponName : '空手',
      shieldName: typeof h.shieldName === 'string' ? h.shieldName : '无盾',
      x: heroX,
      y: heroY,
      facing,
    },
    flags: {
      fairyIntroDone,
      crossDelivered: Boolean(fl.crossDelivered),
      thief2fOpened,
      thief18fOpened,
      princessMet,
      boss16Defeated,
      boss19Defeated,
      boss21Defeated,
      finalBossDefeated: Boolean(fl.finalBossDefeated),
      elder15Bought: Boolean(fl.elder15Bought),
      merchant15Bought: Boolean(fl.merchant15Bought),
      elder16Done,
      dragonAwakened,
      dragonDefeated,
      shadowDefeated,
      basementUnlocked,
      basementCleared,
      b2fThiefDone,
      b3fElderDone: Boolean(fl.b3fElderDone),
      b5fPrincessDone: Boolean(fl.b5fPrincessDone),
      b1fEntered: Boolean(fl.b1fEntered),
      b1fElderMet: Boolean(fl.b1fElderMet),
      b1fBuyerMet: Boolean(fl.b1fBuyerMet),
      b1fSellerMet: Boolean(fl.b1fSellerMet),
      playSeconds: safeInt(fl.playSeconds, 0, 0),
      visitedFloors,
      maxFloorReached: Math.max(currentFloor, safeInt(fl.maxFloorReached, currentFloor, 0, MAX_FLOOR)),
      steps: safeInt(fl.steps, 0, 0),
      monstersDefeated: safeInt(fl.monstersDefeated, 0, 0),
      gameCleared: Boolean(fl.gameCleared),
    },
  };
}

export function saveToSlot(slot: number, snapshot: GameSnapshot): SaveSlotMeta {
  const meta: SaveSlotMeta = {
    slot,
    savedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
    floor: snapshot.currentFloor,
    level: snapshot.hero.level,
    hp: snapshot.hero.hp,
    atk: snapshot.hero.atk,
    def: snapshot.hero.def,
    steps: snapshot.flags.steps,
  };
  const payload: StoredSave = { version: SCHEMA_VERSION, meta, snapshot };
  localStorage.setItem(`${STORAGE_PREFIX}${slot}`, JSON.stringify(payload));
  return meta;
}

export function loadFromSlot(slot: number): GameSnapshot | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${slot}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSave;
    return sanitizeSnapshot(parsed?.snapshot);
  } catch {
    return null;
  }
}

export function listSaveSlots(maxSlots = 5): (SaveSlotMeta | null)[] {
  const res: (SaveSlotMeta | null)[] = [];
  for (let i = 1; i <= maxSlots; i++) {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${i}`);
      if (!raw) {
        res.push(null);
        continue;
      }
      const parsed = JSON.parse(raw) as StoredSave;
      res.push(sanitizeSnapshot(parsed?.snapshot) ? parsed.meta : null);
    } catch {
      res.push(null);
    }
  }
  return res;
}

export function saveAutoSnapshot(snapshot: GameSnapshot) {
  try {
    const payload: StoredAutoSave = { version: SCHEMA_VERSION, snapshot };
    localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function loadAutoSnapshot(): GameSnapshot | null {
  try {
    const raw = localStorage.getItem(AUTO_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAutoSave>;
    // 兼容所有历史版本自动存档，交由 sanitizeSnapshot 统一迁移自愈
    if (!parsed || typeof parsed !== 'object' || !parsed.snapshot) return null;
    return sanitizeSnapshot(parsed.snapshot);
  } catch {
    return null;
  }
}
