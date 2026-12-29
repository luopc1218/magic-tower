export type Direction = 'up' | 'down' | 'left' | 'right';

export type KeyColor = 'yellow' | 'blue' | 'red';

export type TileKind =
  | 'floor'
  | 'wall'
  | 'lava'
  | 'starry'
  | 'fake_wall'
  | 'stairs_up'
  | 'stairs_down'
  | 'door_yellow'
  | 'door_blue'
  | 'door_red'
  | 'door_iron'
  | 'shop_left'
  | 'shop_center'
  | 'shop_right'
  | 'monster'
  | 'boss_part' // 3x3 巨型 Boss 周围占格
  | 'item'
  | 'npc'
  | 'event_trigger'; // 16F / 19F 等隐形剧情触发格

export interface TileCell {
  kind: TileKind;
  id?: string;
  dir?: Direction; // 楼梯入口朝向（上/下/左/右哪一侧为开放踏步入口）
}

export interface MonsterDef {
  id: string;
  name: string;
  hp: number;
  atk: number;
  def: number;
  gold: number;
  exp: number;
  tier: 1 | 2 | 3 | 4;
  spriteKey: string;
  description: string;
}

export interface ItemDef {
  id: string;
  name: string;
  category: 'key' | 'gem' | 'potion' | 'equipment' | 'relic';
  description: string;
  effectText: string;
}

export interface NpcDef {
  id: string;
  name: string;
  sprite: 'fairy' | 'elder' | 'merchant' | 'thief' | 'princess';
  title: string;
}

export interface FloorDef {
  floor: number;
  name: string;
  subtitle: string;
  theme: 'entrance' | 'dungeon' | 'crypt' | 'sanctum';
  upSpawn: { x: number; y: number };
  downSpawn: { x: number; y: number };
  grid: TileCell[][];
}

export interface HeroState {
  level: number;
  hp: number;
  atk: number;
  def: number;
  gold: number;
  exp: number;
  keys: Record<KeyColor, number>;
  hasBook: boolean;        // 圣光徽（怪物手册）
  hasFlyer: boolean;       // 风之罗盘（楼层传送器）
  hasCross: boolean;       // 9F 十字架
  hasHammer: boolean;      // 12F 星光神榔
  hasAbyssPickaxe?: boolean; // B6F 深渊破壁镐（交 B5F 小偷凿开王之宝库）
  hasMysteryRelic?: boolean; // 16F 神秘老人赠予的神秘宝物（交 0F 仙子换取冰之灵杖）
  hasIceWand: boolean;     // 冰之灵杖
  hasFireWand: boolean;    // 炎之灵杖
  hasHeartWand: boolean;   // 心之灵杖
  weaponTier: number;      // 0:空手 1:铁剑 2:钢剑 3:青锋剑 4:圣光剑 5:星光神剑
  shieldTier: number;      // 0:无盾 1:铁盾 2:钢盾 3:黄金盾 4:星光盾 5:光芒神盾
  weaponName: string;
  shieldName: string;
  x: number;
  y: number;
  facing: Direction;
}

export interface DialogueLine {
  speaker: string;
  sprite: NpcDef['sprite'] | 'hero' | 'boss';
  text: string;
}

export interface DialogueState {
  lines: DialogueLine[];
  currentIndex: number;
  onCompleteAction?: string;
}

export type ShopType =
  | 'gold_altar_3f'
  | 'gold_altar_11f'
  | 'exp_elder_5f'
  | 'exp_elder_13f'
  | 'key_buyer_5f'
  | 'key_seller_12f'
  | 'elder_15f_sword'
  | 'merchant_15f_shield'
  | 'abyss_altar_b4f';

export interface FloatingEffect {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  createdAt: number;
}

export interface CombatFlash {
  id: number;
  x: number;
  y: number;
  createdAt: number;
}

export interface DoorAnimation {
  id: number;
  x: number;
  y: number;
  kind: 'door_yellow' | 'door_blue' | 'door_red' | 'door_iron';
  startTime: number;
  duration: number;
}

export interface GameFlags {
  fairyIntroDone: boolean;
  crossDelivered: boolean;
  thief2fOpened: boolean;
  thief18fOpened: boolean;
  princessMet: boolean;
  boss16Defeated?: boolean;
  boss19Defeated?: boolean;
  boss21Defeated: boolean;
  finalBossDefeated: boolean;
  elder15Bought: boolean;
  merchant15Bought: boolean;
  elder16Done: boolean;
  dragonAwakened?: boolean;
  dragonDefeated?: boolean;
  shadowDefeated?: boolean;
  basementUnlocked?: boolean;
  basementCleared?: boolean;
  b2fThiefDone?: boolean;
  b3fElderDone?: boolean;
  b5fPrincessDone?: boolean;
  b1fEntered?: boolean;
  b1fElderMet?: boolean;
  b1fBuyerMet?: boolean;
  b1fSellerMet?: boolean;
  playSeconds?: number;
  visitedFloors: number[];
  maxFloorReached: number;
  steps: number;
  monstersDefeated: number;
  gameCleared: boolean;
}

export interface GameSnapshot {
  hero: HeroState;
  currentFloor: number;
  floors: Record<number, TileCell[][]>;
  flags: GameFlags;
}

export interface SaveSlotMeta {
  slot: number;
  savedAt: string;
  floor: number;
  level: number;
  hp: number;
  atk: number;
  def: number;
  steps: number;
}

export interface CombatPreview {
  canWin: boolean;
  damage: number;
  rounds: number;
  heroDmgPerHit: number;
  monsterDmgPerHit: number;
  nextCritAtkNeeded: number | null;
  nextCritDmgSaved: number;
  defForZeroDamage: number;
}
