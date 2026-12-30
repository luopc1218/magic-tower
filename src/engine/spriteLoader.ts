/**
 * HD-2D 高清像素精灵资源管理器（完整覆盖魔塔 全部 33 种独立魔物 + 2 帧动画 + 5 位 NPC + 29 种独立道具）
 */

const ANIMATED_MONSTERS = [
  'm_green_slime',
  'm_red_slime',
  'm_black_slime',
  'm_king_slime',
  'm_small_bat',
  'm_big_bat',
  'm_red_bat',
  'm_skeleton',
  'm_skeleton_soldier',
  'm_skeleton_captain',
  'm_orc',
  'm_orc_warrior',
  'm_stone_golem',
  'm_junior_guard',
  'm_senior_guard',
  'm_nether_guard',
  'm_gold_guard',
  'm_gold_captain',
  'm_junior_mage',
  'm_hemp_mage',
  'm_red_mage',
  'm_senior_mage',
  'm_spirit_mage',
  'm_white_samurai',
  'm_spirit_warrior',
  'm_dual_swordsman',
  'm_nether_warrior',
  'm_nether_captain',
  'm_shadow_warrior',
  'm_red_demon_lord',
  'm_nether_lord',
  'm_blood_shadow',
  'm_magic_dragon',
  // 隐藏 7 层地下室专属：历代陨落勇者尸骸与傀儡
  'm_fallen_corpse',
  'm_broken_puppet',
  'm_iron_puppet',
  'm_star_fallen',
  'm_oath_corpse',
  'm_crown_puppet',
  'm_puppet_king',
] as const;

const ANIMATED_NPCS = [
  'npc_fairy',
  'npc_elder',
  'npc_merchant',
  'npc_thief',
  'npc_princess',
] as const;

const STATIC_SPRITES = [
  'hero',
  'hero_down_0', 'hero_down_1', 'hero_down_2', 'hero_down_3',
  'hero_left_0', 'hero_left_1', 'hero_left_2', 'hero_left_3',
  'hero_right_0', 'hero_right_1', 'hero_right_2', 'hero_right_3',
  'hero_up_0', 'hero_up_1', 'hero_up_2', 'hero_up_3',
  'shop_altar',
  'stairs_up',
  'stairs_down',
  'stairs_up_down',
  'stairs_up_up',
  'stairs_up_left',
  'stairs_up_right',
  'stairs_down_down',
  'stairs_down_up',
  'stairs_down_left',
  'stairs_down_right',
  'tile_wall',
  'tile_wall_gore',
  'tile_floor',
  'tile_floor_blood',
  'tile_floor_bones',
  'tile_floor_chain',
  'tile_lava',
  'tile_starry',
  'door_yellow',
  'door_blue',
  'door_red',
  'door_iron',
  // 全部 29 种独立原版道具
  'i_key_yellow',
  'i_key_blue',
  'i_key_red',
  'i_key_bundle',
  'i_gem_red',
  'i_gem_blue',
  'i_potion_red',
  'i_potion_blue',
  'i_sword_iron',
  'i_sword_steel',
  'i_sword_azure',
  'i_sword_holy',
  'i_sword_star',
  'i_shield_iron',
  'i_shield_steel',
  'i_shield_gold',
  'i_shield_star',
  'i_shield_radiant',
  'i_book',
  'i_flyer',
  'i_holy_water',
  'i_cross',
  'i_lucky_coin',
  'i_pickaxe',
  'i_feather',
  'i_big_feather',
  'i_wand_ice',
  'i_wand_fire',
  'i_wand_heart',
  'i_gem_abyss_red',
  'i_gem_abyss_blue',
  'i_potion_abyss',
  'i_sword_godslayer',
  'i_shield_eternal',
  'i_abyss_gold',
  'i_abyss_keyring',
  'i_abyss_chalice',
  'i_abyss_pickaxe',
] as const;

export const ALL_PRELOAD_SPRITE_KEYS: string[] = [
  ...STATIC_SPRITES,
  ...ANIMATED_NPCS,
  ...ANIMATED_MONSTERS,
];

const SPRITE_KEYS: string[] = ALL_PRELOAD_SPRITE_KEYS;

export const SPRITE_VERSION = 'v112_hd2d_23';

const SPRITE_ALIASES: Record<string, string> = {};

export function resolveAssetUrl(pathWithQuery: string): string {
  if (typeof window !== 'undefined') {
    const embedded = (window as unknown as { __EMBEDDED_ASSETS__?: Record<string, string> }).__EMBEDDED_ASSETS__;
    if (embedded) {
      const clean = pathWithQuery.split('?')[0];
      if (embedded[clean]) return embedded[clean];
    }
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${pathWithQuery.replace(/^\//, '')}`;
}

export function spriteUrl(key: string): string {
  const resolved = SPRITE_ALIASES[key] ?? key;
  return resolveAssetUrl(`/sprites/${resolved}.png?v=${SPRITE_VERSION}`);
}

class SpriteRegistry {
  private cache = new Map<string, HTMLImageElement>();
  private initialized = false;

  init() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    for (const key of SPRITE_KEYS) {
      const img = new Image();
      img.onload = () => {
        this.cache.set(key, img);
      };
      img.src = spriteUrl(key);
    }
  }

  get(key: string): HTMLImageElement | undefined {
    if (!this.initialized) this.init();
    return this.cache.get(key);
  }
}

export const spriteRegistry = new SpriteRegistry();
