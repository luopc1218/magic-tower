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

/**
 * 严格校验并修复存档快照，杜绝刷新继续游戏时出现坐标错位、楼层缺失或数值 NaN 错乱
 */
export function sanitizeSnapshot(raw: unknown): GameSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<GameSnapshot>;
  if (!s.hero || typeof s.hero !== 'object' || !s.floors || typeof s.floors !== 'object') {
    return null;
  }

  const currentFloor = safeInt(s.currentFloor, 0, 0, 26);
  const rawFloors = s.floors as Record<string | number, unknown>;
  const freshFloors = cloneInitialFloors();
  const floors: Record<number, TileCell[][]> = {};

  for (let f = 0; f <= 26; f++) {
    const candidate = rawFloors[f] ?? rawFloors[String(f)];
    if (isValidGrid(candidate)) {
      floors[f] = candidate.map((row) =>
        row.map((cell) => ({
          kind: cell.kind,
          ...(cell.id ? { id: String(cell.id) } : {}),
          ...(VALID_FACING.includes(cell.dir as Direction) ? { dir: cell.dir as Direction } : {}),
        }))
      );
    } else {
      floors[f] = freshFloors[f];
    }
  }

  const h = s.hero;
  const keys = (h.keys ?? {}) as Partial<Record<'yellow' | 'blue' | 'red', unknown>>;
  const facing = VALID_FACING.includes(h.facing as Direction) ? (h.facing as Direction) : 'down';

  const fl = (s.flags ?? {}) as Partial<GameSnapshot['flags']>;
  const visitedRaw = Array.isArray(fl.visitedFloors)
    ? fl.visitedFloors.map((n) => safeInt(n, 0, 0, 26))
    : [0];
  if (!visitedRaw.includes(currentFloor)) visitedRaw.push(currentFloor);
  const visitedFloors = Array.from(new Set(visitedRaw)).sort((a, b) => a - b);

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
      hasIceWand: Boolean(h.hasIceWand),
      hasFireWand: Boolean(h.hasFireWand),
      hasHeartWand: Boolean(h.hasHeartWand),
      weaponTier: safeInt(h.weaponTier, 0, 0, 5),
      shieldTier: safeInt(h.shieldTier, 0, 0, 5),
      weaponName: typeof h.weaponName === 'string' ? h.weaponName : '空手',
      shieldName: typeof h.shieldName === 'string' ? h.shieldName : '无盾',
      x: safeInt(h.x, 5, 0, 10),
      y: safeInt(h.y, 9, 0, 10),
      facing,
    },
    flags: {
      fairyIntroDone: Boolean(fl.fairyIntroDone),
      crossDelivered: Boolean(fl.crossDelivered),
      thief2fOpened: Boolean(fl.thief2fOpened),
      thief18fOpened: Boolean(fl.thief18fOpened),
      princessMet: Boolean(fl.princessMet),
      boss16Defeated: Boolean(fl.boss16Defeated),
      boss19Defeated: Boolean(fl.boss19Defeated),
      boss21Defeated: Boolean(fl.boss21Defeated),
      finalBossDefeated: Boolean(fl.finalBossDefeated),
      elder15Bought: Boolean(fl.elder15Bought),
      merchant15Bought: Boolean(fl.merchant15Bought),
      elder16Done: Boolean(fl.elder16Done),
      dragonAwakened: Boolean(fl.dragonAwakened),
      playSeconds: safeInt(fl.playSeconds, 0, 0),
      visitedFloors,
      maxFloorReached: Math.max(currentFloor, safeInt(fl.maxFloorReached, currentFloor, 0, 26)),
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
    const parsed = JSON.parse(raw) as StoredAutoSave;
    if (parsed?.version !== SCHEMA_VERSION) return null;
    return sanitizeSnapshot(parsed.snapshot);
  } catch {
    return null;
  }
}
