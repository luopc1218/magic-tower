import { useEffect, useState } from 'react';
import { Language, loadSettings } from './settings';

let currentLanguage: Language = loadSettings().language;
const listeners = new Set<(lang: Language) => void>();

const DOC_TITLES: Record<Language, string> = {
  zh: '魔塔 · HD-2D',
  en: 'Magic Tower · HD-2D',
  ja: '魔法の塔 · HD-2D',
};

const HTML_LANG: Record<Language, string> = {
  zh: 'zh-CN',
  en: 'en',
  ja: 'ja',
};

export function getLanguage(): Language {
  return currentLanguage;
}

export function setLanguage(lang: Language): void {
  currentLanguage = lang;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = DOC_TITLES[lang];
  }
  for (const cb of listeners) cb(lang);
}

// 初始化文档语言与标题
setLanguage(currentLanguage);

export function useLang(): Language {
  const [lang, setLangState] = useState<Language>(currentLanguage);
  useEffect(() => {
    const cb = (next: Language) => setLangState(next);
    listeners.add(cb);
    setLangState(currentLanguage);
    return () => {
      listeners.delete(cb);
    };
  }, []);
  return lang;
}

export const LANGUAGE_LABELS: Record<Language, string> = {
  zh: '简体中文',
  en: 'English',
  ja: '日本語',
};

export const LANGUAGE_ORDER: Language[] = ['zh', 'en', 'ja'];

export type Tr = Record<Language, string>;

export function tr(entry: Tr, lang: Language = currentLanguage): string {
  return entry[lang] ?? entry.zh;
}

/* ==================== 魔物名称（全 40 种） ==================== */
export const MONSTER_NAMES: Record<string, Tr> = {
  m_0: { zh: '绿头怪', en: 'Green Slime', ja: 'グリーンスライム' },
  m_1: { zh: '红头怪', en: 'Red Slime', ja: 'レッドスライム' },
  m_2: { zh: '小蝙蝠', en: 'Small Bat', ja: '小コウモリ' },
  m_3: { zh: '青头怪', en: 'Black Slime', ja: 'ブラックスライム' },
  m_4: { zh: '骷髅人', en: 'Skeleton', ja: 'スケルトン' },
  m_5: { zh: '骷髅士兵', en: 'Skeleton Soldier', ja: 'スケルトン兵' },
  m_6: { zh: '兽面人', en: 'Orc', ja: 'オーク' },
  m_7: { zh: '初级卫兵', en: 'Junior Guard', ja: '見習い衛兵' },
  m_8: { zh: '大蝙蝠', en: 'Big Bat', ja: '大コウモリ' },
  m_9: { zh: '红蝙蝠', en: 'Vampire Bat', ja: 'レッドバット' },
  m_10: { zh: '白衣武士', en: 'White Knight', ja: '白衣の騎士' },
  m_11: { zh: '怪王', en: 'Slime Lord', ja: 'スライムロード' },
  m_12: { zh: '红衣法师', en: 'Red Mage', ja: '赤魔道士' },
  m_13: { zh: '红衣魔王', en: 'Crimson Lord', ja: '紅衣の魔王' },
  m_14: { zh: '金甲卫士', en: 'Golden Guard', ja: '黄金衛兵' },
  m_15: { zh: '金甲队长', en: 'Golden Captain', ja: '黄金隊長' },
  m_16: { zh: '骷髅队长', en: 'Skeleton Captain', ja: 'スケルトン隊長' },
  m_17: { zh: '灵法师', en: 'Spirit Mage', ja: '霊魔道士' },
  m_18: { zh: '灵武士', en: 'Spirit Warrior', ja: '霊騎士' },
  m_19: { zh: '冥灵魔王', en: 'Nether Demon King', ja: '冥霊魔王' },
  m_20: { zh: '麻衣法师', en: 'Hemp Mage', ja: '麻衣の魔道士' },
  m_21: { zh: '冥战士', en: 'Nether Warrior', ja: '冥界の戦士' },
  m_22: { zh: '冥队长', en: 'Nether Captain', ja: '冥界の隊長' },
  m_23: { zh: '初级法师', en: 'Apprentice Mage', ja: '初級魔道士' },
  m_24: { zh: '高级法师', en: 'Archmage', ja: '上級魔道士' },
  m_25: { zh: '石头怪人', en: 'Stone Golem', ja: 'ストーンゴーレム' },
  m_26: { zh: '兽面武士', en: 'Orc Warrior', ja: 'オーク戦士' },
  m_27: { zh: '双手剑士', en: 'Dual Swordsman', ja: '双剣士' },
  m_28: { zh: '冥卫兵', en: 'Nether Guard', ja: '冥界の衛兵' },
  m_29: { zh: '高级卫兵', en: 'Senior Guard', ja: '上級衛兵' },
  m_30: { zh: '影子战士', en: 'Shadow Warrior', ja: '影の戦士' },
  m_31: { zh: '血影', en: 'Blood Shadow', ja: 'ブラッドシャドウ' },
  m_32: { zh: '魔龙', en: 'Ancient Dragon', ja: '太古の魔竜' },
  m_33: { zh: '陨落勇者尸骸', en: 'Fallen Hero Husk', ja: '堕ちた勇者の骸' },
  m_34: { zh: '断剑勇者傀儡', en: 'Broken-Blade Puppet', ja: '折れ剣の傀儡' },
  m_35: { zh: '铁甲执念傀儡', en: 'Iron-Oath Puppet', ja: '鉄甲の執念傀儡' },
  m_36: { zh: '星辉堕落勇者', en: 'Starfall Hollow', ja: '星輝の堕勇者' },
  m_37: { zh: '噬誓尸傀骑士', en: 'Oath-Devourer Knight', ja: '誓い喰らいの騎士' },
  m_38: { zh: '假面王冠傀儡', en: 'Crowned Mask Puppet', ja: '仮面の王冠傀儡' },
  m_39: { zh: '最初的勇者之梦魇', en: 'Nightmare of the First Hero', ja: '始まりの勇者の悪夢' },
};

export function getMonsterName(id: string, fallback: string, lang: Language = currentLanguage): string {
  return MONSTER_NAMES[id]?.[lang] ?? fallback;
}

/* ==================== 道具与 NPC 名称 ==================== */
export const ITEM_NAMES: Record<string, Tr> = {
  key_yellow: { zh: '黄钥匙', en: 'Yellow Key', ja: '黄の鍵' },
  key_blue: { zh: '蓝钥匙', en: 'Blue Key', ja: '青の鍵' },
  key_red: { zh: '红钥匙', en: 'Red Key', ja: '赤の鍵' },
  key_bundle: { zh: '钥匙盒', en: 'Key Box', ja: '鍵の宝箱' },
  gem_red: { zh: '红宝石', en: 'Red Gem', ja: '紅玉' },
  gem_blue: { zh: '蓝宝石', en: 'Blue Gem', ja: '蒼玉' },
  potion_red: { zh: '小血瓶', en: 'Red Potion', ja: '小ポーション' },
  potion_blue: { zh: '大血瓶', en: 'Blue Potion', ja: '大ポーション' },
  gold_bar: { zh: '大金块', en: 'Gold Bar', ja: '金塊' },
  sword_iron: { zh: '铁剑', en: 'Iron Sword', ja: '鉄の剣' },
  sword_steel: { zh: '钢剑', en: 'Steel Sword', ja: '鋼の剣' },
  sword_azure: { zh: '青锋剑', en: 'Azure Blade', ja: '青鋒の剣' },
  sword_holy: { zh: '圣光剑', en: 'Holy Sword', ja: '聖光の剣' },
  sword_star: { zh: '星光神剑', en: 'Starlight Sword', ja: '星光の神剣' },
  shield_iron: { zh: '铁盾', en: 'Iron Shield', ja: '鉄の盾' },
  shield_steel: { zh: '钢盾', en: 'Steel Shield', ja: '鋼の盾' },
  shield_gold: { zh: '黄金盾', en: 'Golden Shield', ja: '黄金の盾' },
  shield_star: { zh: '星光盾', en: 'Starlight Shield', ja: '星光の盾' },
  shield_radiant: { zh: '光芒神盾', en: 'Radiant Aegis', ja: '光芒の神盾' },
  book: { zh: '圣光徽', en: 'Sacred Emblem', ja: '聖光徽' },
  flyer: { zh: '风之罗盘', en: 'Wind Compass', ja: '風の羅針盤' },
  holy_water: { zh: '圣水', en: 'Holy Water', ja: '聖水' },
  cross: { zh: '幸运十字架', en: 'Lucky Cross', ja: '幸運の十字架' },
  hammer: { zh: '星光神榔', en: 'Star Hammer', ja: '星光の神槌' },
  feather: { zh: '小飞羽', en: 'Small Feather', ja: '小飛羽' },
  big_feather: { zh: '大飞羽', en: 'Great Feather', ja: '大飛羽' },
  wand_ice: { zh: '冰之灵杖', en: 'Ice Wand', ja: '氷の霊杖' },
  wand_fire: { zh: '炎之灵杖', en: 'Fire Wand', ja: '炎の霊杖' },
  wand_heart: { zh: '心之灵杖', en: 'Heart Wand', ja: '心の霊杖' },
  gem_abyss_red: { zh: '深渊血晶', en: 'Abyssal Crimson Crystal', ja: '深淵の血晶' },
  gem_abyss_blue: { zh: '深渊寒晶', en: 'Abyssal Frost Crystal', ja: '深淵の寒晶' },
  potion_abyss: { zh: '圣魂灵液', en: 'Soul Elixir', ja: '聖魂の霊薬' },
  abyss_chest_gold: { zh: '王室秘宝匣', en: 'Royal Abyssal Coffer', ja: '王室の秘宝箱' },
  abyss_keyring: { zh: '深渊秘钥串', en: 'Abyssal Master Keyring', ja: '深淵の秘鍵束' },
  abyss_chalice: { zh: '永生圣杯', en: 'Chalice of Immortality', ja: '永生の聖杯' },
  abyss_pickaxe: { zh: '深渊破壁镐', en: 'Abyssal Breaching Pick', ja: '深淵の破壁ツルハシ' },
  sword_godslayer: { zh: '弑神圣剑', en: 'Godslayer Blade', ja: '神殺しの聖剣' },
  shield_eternal: { zh: '永恒星盾', en: 'Eternal Star Shield', ja: '永遠の星盾' },
};

export function getItemName(id: string, fallback: string, lang: Language = currentLanguage): string {
  return ITEM_NAMES[id]?.[lang] ?? fallback;
}

/* ==================== 楼层名称与副标题（0F–26F + B1F–B3F） ==================== */
export const FLOOR_META_I18N: Record<number, { name: Tr; subtitle: Tr }> = {
  0: { name: { zh: '魔塔序章', en: 'Prologue', ja: '序章' }, subtitle: { zh: '仙子的托付', en: "Fairy's Entrustment", ja: '妖精の託し' } },
  1: { name: { zh: '第 1 层', en: '1F', ja: '1階' }, subtitle: { zh: '圣光徽与启程', en: 'Sacred Emblem & Departure', ja: '聖光徽と旅立ち' } },
  2: { name: { zh: '第 2 层', en: '2F', ja: '2階' }, subtitle: { zh: '囚徒秘室', en: 'Prisoner Cells', ja: '囚人の密室' } },
  3: { name: { zh: '第 3 层', en: '3F', ja: '3階' }, subtitle: { zh: '贪婪祭坛 · 铁剑', en: 'Altar of Greed · Iron Sword', ja: '強欲の祭壇・鉄の剣' } },
  4: { name: { zh: '第 4 层', en: '4F', ja: '4階' }, subtitle: { zh: '神偷的约定', en: "The Thief's Promise", ja: '盗賊との約束' } },
  5: { name: { zh: '第 5 层', en: '5F', ja: '5階' }, subtitle: { zh: '经验老人与铁盾', en: 'Sage & Iron Shield', ja: '賢者と鉄の盾' } },
  6: { name: { zh: '第 6 层', en: '6F', ja: '6階' }, subtitle: { zh: '魔塔长廊', en: 'Tower Corridor', ja: '魔塔の回廊' } },
  7: { name: { zh: '第 7 层', en: '7F', ja: '7階' }, subtitle: { zh: '风之罗盘密室', en: 'Wind Compass Vault', ja: '風の羅針盤の間' } },
  8: { name: { zh: '第 8 层', en: '8F', ja: '8階' }, subtitle: { zh: '卫兵哨站', en: 'Guard Outpost', ja: '衛兵の詰所' } },
  9: { name: { zh: '第 9 层', en: '9F', ja: '9階' }, subtitle: { zh: '十字架与青锋剑', en: 'Cross & Azure Blade', ja: '十字架と青鋒の剣' } },
  10: { name: { zh: '第 10 层', en: '10F', ja: '10階' }, subtitle: { zh: '骷髅队长之厅', en: 'Hall of Skeleton Captain', ja: 'スケルトン隊長の広間' } },
  11: { name: { zh: '第 11 层', en: '11F', ja: '11階' }, subtitle: { zh: '高级祭坛 · 黄金盾', en: 'High Altar · Golden Shield', ja: '上級祭壇・黄金の盾' } },
  12: { name: { zh: '第 12 层', en: '12F', ja: '12階' }, subtitle: { zh: '星光神榔与商人', en: 'Star Hammer & Merchant', ja: '星光の神槌と商人' } },
  13: { name: { zh: '第 13 层', en: '13F', ja: '13階' }, subtitle: { zh: '武道宗师之厅', en: 'Hall of the Grandmaster', ja: '武道宗師の広間' } },
  14: { name: { zh: '第 14 层', en: '14F', ja: '14階' }, subtitle: { zh: '圣水秘殿', en: 'Sanctum of Holy Water', ja: '聖水の秘殿' } },
  15: { name: { zh: '第 15 层', en: '15F', ja: '15階' }, subtitle: { zh: '圣光剑与星光盾', en: 'Holy Sword & Star Shield', ja: '聖光の剣と星光の盾' } },
  16: { name: { zh: '第 16 层', en: '16F', ja: '16階' }, subtitle: { zh: '红衣魔王前哨', en: 'Crimson Lord Outpost', ja: '紅衣の魔王の前哨' } },
  17: { name: { zh: '第 17 层', en: '17F', ja: '17階' }, subtitle: { zh: '魔将回廊', en: 'Corridor of Generals', ja: '魔将の回廊' } },
  18: { name: { zh: '第 18 层', en: '18F', ja: '18階' }, subtitle: { zh: '囚禁的公主', en: 'The Captive Princess', ja: '囚われの姫' } },
  19: { name: { zh: '第 19 层', en: '19F', ja: '19階' }, subtitle: { zh: '冥灵神殿 · 神装', en: 'Nether Temple · Relics', ja: '冥霊神殿・神装' } },
  20: { name: { zh: '第 20 层', en: '20F', ja: '20階' }, subtitle: { zh: '终焉前夜', en: 'Eve of the Finale', ja: '終焉の前夜' } },
  21: { name: { zh: '第 21 层', en: '21F', ja: '21階' }, subtitle: { zh: '冥灵魔王王座', en: 'Throne of the Demon King', ja: '冥霊魔王の玉座' } },
  22: { name: { zh: '第 22 层', en: '22F', ja: '22階' }, subtitle: { zh: '三灵杖圣坛（隐藏）', en: 'Altar of Three Wands', ja: '三霊杖の聖壇' } },
  23: { name: { zh: '第 23 层', en: '23F', ja: '23階' }, subtitle: { zh: '炎之灵杖秘境', en: 'Realm of the Fire Wand', ja: '炎の霊杖の秘境' } },
  24: { name: { zh: '地下秘层', en: 'Hidden Vault', ja: '地下秘層' }, subtitle: { zh: '飞羽宝库', en: 'Feather Treasury', ja: '飛羽の宝庫' } },
  25: { name: { zh: '第 25 层', en: '25F', ja: '25階' }, subtitle: { zh: '心之灵杖秘境', en: 'Realm of the Heart Wand', ja: '心の霊杖の秘境' } },
  26: { name: { zh: '最终圣域', en: 'Final Sanctum', ja: '最終聖域' }, subtitle: { zh: '血影决战', en: 'Final Showdown', ja: '最終決戦' } },
  27: { name: { zh: '地下 B1 层', en: 'B1F', ja: '地下 B1階' }, subtitle: { zh: '勇者营地', en: "Hero's Outpost", ja: '勇者の拠点' } },
  28: { name: { zh: '地下 B2 层', en: 'B2F', ja: '地下 B2階' }, subtitle: { zh: '勇者尸窖', en: 'Crypt of Fallen Heroes', ja: '勇者の屍窖' } },
  29: { name: { zh: '地下 B3 层', en: 'B3F', ja: '地下 B3階' }, subtitle: { zh: '断剑回廊', en: 'Corridor of Broken Blades', ja: '折れた剣の回廊' } },
  30: { name: { zh: '地下 B4 层', en: 'B4F', ja: '地下 B4階' }, subtitle: { zh: '执念迷宫', en: 'Labyrinth of Obsession', ja: '執念の迷宮' } },
  31: { name: { zh: '地下 B5 层', en: 'B5F', ja: '地下 B5階' }, subtitle: { zh: '王之宝库', en: "The King's Treasury", ja: '王の宝庫' } },
  32: { name: { zh: '地下 B6 层', en: 'B6F', ja: '地下 B6階' }, subtitle: { zh: '轮回长廊', en: 'Gallery of Recurrence', ja: '輪廻の回廊' } },
  33: { name: { zh: '地下 B7 层', en: 'B7F', ja: '地下 B7階' }, subtitle: { zh: '最初的梦魇', en: 'The First Nightmare', ja: '始まりの悪夢' } },
};

export function getFloorText(floor: number, lang: Language = currentLanguage): { name: string; subtitle: string; code: string } {
  const meta = FLOOR_META_I18N[floor];
  const code = floor >= 27 ? `B${floor - 26}F` : `${floor}F`;
  return {
    name: meta?.name[lang] ?? code,
    subtitle: meta?.subtitle[lang] ?? '',
    code,
  };
}

/* ==================== 商店配置三语 ==================== */
export const SHOP_TITLE_I18N: Record<string, Tr> = {
  gold_altar_3f: { zh: '3F 贪婪祭坛', en: '3F Altar of Greed', ja: '3階 強欲の祭壇' },
  gold_altar_11f: { zh: '11F 高级祭坛', en: '11F High Altar', ja: '11階 上級祭壇' },
  exp_elder_5f: { zh: '5F 经验老人', en: '5F EXP Sage', ja: '5階 経験の賢者' },
  exp_elder_13f: { zh: '13F 高级经验老人', en: '13F Master Sage', ja: '13階 上級賢者' },
  key_buyer_5f: { zh: '5F 钥匙商人', en: '5F Key Merchant', ja: '5階 鍵商人' },
  key_seller_12f: { zh: '12F 钥匙回收商人', en: '12F Key Broker', ja: '12階 鍵買取商' },
  elder_15f_sword: { zh: '15F 神秘老人', en: '15F Mysterious Elder', ja: '15階 謎の老人' },
  merchant_15f_shield: { zh: '15F 神秘商人', en: '15F Mysterious Merchant', ja: '15階 謎の商人' },
  abyss_altar_b4f: { zh: '炼魂深渊祭坛', en: 'Abyssal Soul Altar', ja: '煉魂の深淵祭壇' },
};

export const SHOP_OPT_I18N: Record<string, { label: Tr; cost: Tr }> = {
  g3_hp: { label: { zh: '生命 +800', en: 'HP +800', ja: 'HP +800' }, cost: { zh: '25 金币', en: '25 Gold', ja: '25 G' } },
  g3_atk: { label: { zh: '攻击 +4', en: 'ATK +4', ja: '攻撃 +4' }, cost: { zh: '25 金币', en: '25 Gold', ja: '25 G' } },
  g3_def: { label: { zh: '防御 +4', en: 'DEF +4', ja: '防御 +4' }, cost: { zh: '25 金币', en: '25 Gold', ja: '25 G' } },
  g11_hp: { label: { zh: '生命 +4000', en: 'HP +4,000', ja: 'HP +4000' }, cost: { zh: '100 金币', en: '100 Gold', ja: '100 G' } },
  g11_atk: { label: { zh: '攻击 +20', en: 'ATK +20', ja: '攻撃 +20' }, cost: { zh: '100 金币', en: '100 Gold', ja: '100 G' } },
  g11_def: { label: { zh: '防御 +20', en: 'DEF +20', ja: '防御 +20' }, cost: { zh: '100 金币', en: '100 Gold', ja: '100 G' } },
  e5_lv: { label: { zh: '提升 1 级（血+1000 攻+7 防+7）', en: 'Level +1 (HP+1000 ATK+7 DEF+7)', ja: 'Lv +1（HP+1000 攻+7 防+7）' }, cost: { zh: '100 经验', en: '100 EXP', ja: '100 EXP' } },
  e5_atk: { label: { zh: '攻击 +5', en: 'ATK +5', ja: '攻撃 +5' }, cost: { zh: '30 经验', en: '30 EXP', ja: '30 EXP' } },
  e5_def: { label: { zh: '防御 +5', en: 'DEF +5', ja: '防御 +5' }, cost: { zh: '30 经验', en: '30 EXP', ja: '30 EXP' } },
  e13_lv: { label: { zh: '提升 3 级（血+3000 攻+20 防+20）', en: 'Level +3 (HP+3000 ATK+20 DEF+20)', ja: 'Lv +3（HP+3000 攻+20 防+20）' }, cost: { zh: '270 经验', en: '270 EXP', ja: '270 EXP' } },
  e13_atk: { label: { zh: '攻击 +17', en: 'ATK +17', ja: '攻撃 +17' }, cost: { zh: '95 经验', en: '95 EXP', ja: '95 EXP' } },
  e13_def: { label: { zh: '防御 +17', en: 'DEF +17', ja: '防御 +17' }, cost: { zh: '95 经验', en: '95 EXP', ja: '95 EXP' } },
  buy_y: { label: { zh: '购买 黄钥匙 ×1', en: 'Buy Yellow Key ×1', ja: '黄の鍵 ×1 購入' }, cost: { zh: '10 金币', en: '10 Gold', ja: '10 G' } },
  buy_b: { label: { zh: '购买 蓝钥匙 ×1', en: 'Buy Blue Key ×1', ja: '青の鍵 ×1 購入' }, cost: { zh: '50 金币', en: '50 Gold', ja: '50 G' } },
  buy_r: { label: { zh: '购买 红钥匙 ×1', en: 'Buy Red Key ×1', ja: '赤の鍵 ×1 購入' }, cost: { zh: '100 金币', en: '100 Gold', ja: '100 G' } },
  sell_y: { label: { zh: '出售 黄钥匙 ×1（+7 金币）', en: 'Sell Yellow Key ×1 (+7 Gold)', ja: '黄の鍵 ×1 売却（+7 G）' }, cost: { zh: '1 黄', en: '1 Y-Key', ja: '黄 1' } },
  sell_b: { label: { zh: '出售 蓝钥匙 ×1（+35 金币）', en: 'Sell Blue Key ×1 (+35 Gold)', ja: '青の鍵 ×1 売却（+35 G）' }, cost: { zh: '1 蓝', en: '1 B-Key', ja: '青 1' } },
  sell_r: { label: { zh: '出售 红钥匙 ×1（+70 金币）', en: 'Sell Red Key ×1 (+70 Gold)', ja: '赤の鍵 ×1 売却（+70 G）' }, cost: { zh: '1 红', en: '1 R-Key', ja: '赤 1' } },
  buy_holy_sword: { label: { zh: '圣光剑（攻击 +120）', en: 'Holy Sword (ATK +120)', ja: '聖光の剣（攻撃 +120）' }, cost: { zh: '500 经验', en: '500 EXP', ja: '500 EXP' } },
  buy_star_shield: { label: { zh: '星光盾（防御 +120）', en: 'Starlight Shield (DEF +120)', ja: '星光の盾（防御 +120）' }, cost: { zh: '500 金币', en: '500 Gold', ja: '500 G' } },
  b4_hp: { label: { zh: '生命 +25000', en: 'HP +25,000', ja: 'HP +25000' }, cost: { zh: '500 金币', en: '500 Gold', ja: '500 G' } },
  b4_atk: { label: { zh: '攻击 +180', en: 'ATK +180', ja: '攻撃 +180' }, cost: { zh: '500 金币', en: '500 Gold', ja: '500 G' } },
  b4_def: { label: { zh: '防御 +180', en: 'DEF +180', ja: '防御 +180' }, cost: { zh: '500 金币', en: '500 Gold', ja: '500 G' } },
};

/* ==================== 序幕前情提要三语 ==================== */
export const PROLOGUE_LINES_I18N: Record<Language, string[]> = {
  zh: [
    '很久很久以前，在被群山与迷雾环绕的王国边境，矗立着一座被诅咒的神秘高塔——魔塔。',
    '邪恶的魔王率领魔物军团袭击了王都，掳走了美丽的公主，将她囚禁于魔塔深处。',
    '国王悲痛万分，向全国降下诏令：“无论是谁，只要能闯入魔塔、击败魔王并救回公主，便可迎娶公主，并继承王国的王位。”',
    '无数英雄踏入高塔，却再也没有人归来。如今，又一位年轻的勇者孤身跨越黑湖石桥，推开了魔塔沉重的铁门……',
  ],
  en: [
    'Long ago, on the misty border of the kingdom, stood a cursed and mysterious spire known as the Magic Tower.',
    'An evil Demon King led his legion of monsters against the royal capital, abducting the beloved Princess into the depths of the tower.',
    'Grief-stricken, the King issued a royal decree: "Whoever storms the Magic Tower, slays the Demon King, and rescues the Princess shall claim her hand and inherit the throne."',
    'Countless heroes entered the spire, yet none ever returned. Now, another young warrior crosses the dark lake bridge alone and pushes open the heavy iron gates…',
  ],
  ja: [
    'むかしむかし、深い霧と山々に囲まれた王国の辺境に、呪われた謎の巨塔「魔法の塔」がそびえ立っていた。',
    '邪悪なる魔王は魔物の軍勢を率いて王都を襲い、美しき姫を塔の奥深くへと連れ去ってしまった。',
    '嘆き悲しんだ国王は国中に布告した。「魔法の塔へ挑み、魔王を討ち、姫を救い出した者には、姫との婚姻と王位を授けよう」と。',
    '数多の勇者が塔へと挑んだが、誰一人として戻らなかった。そして今、また一人の若き勇者が黒い湖の石橋を渡り、重き鉄門を押し開く……',
  ],
};

/* ==================== 通用 UI 文案三语 ==================== */
export const UI = {
  gameTitle: { zh: '魔 塔', en: 'MAGIC TOWER', ja: '魔 法 の 塔' },
  versionBadge: { zh: 'v1.1 · HD-2D', en: 'v1.1 · HD-2D', ja: 'v1.1 · HD-2D' },
  continueAdventure: { zh: '继续冒险', en: 'Continue', ja: 'つづきから' },
  startNew: { zh: '开始游戏', en: 'New Game', ja: 'はじめから' },
  loadSave: { zh: '读取存档', en: 'Load Game', ja: 'ロード' },
  settings: { zh: '设置', en: 'Settings', ja: '設定' },
  soundOn: { zh: '音效开', en: 'Audio On', ja: '音声オン' },
  muted: { zh: '已静音', en: 'Muted', ja: 'ミュート' },
  titleCornerHint: { zh: '↑↓ / 鼠标选择 · Enter / 点击进入', en: '↑↓ / Mouse Select · Enter / Click Confirm', ja: '↑↓ / マウス選択 · Enter / クリック決定' },
  pressAnyPc: { zh: '按任意键或点击屏幕继续', en: 'Press Any Key or Click to Continue', ja: 'いずれかのキーまたはクリックで続行' },
  pressAnyMobile: { zh: '点击屏幕继续', en: 'Tap Screen to Continue', ja: '画面をタップして続行' },

  prologueKicker: { zh: '◆ 序 幕 ◆', en: '◆ PROLOGUE ◆', ja: '◆ プロローグ ◆' },
  prologuePcDone: { zh: '按 Space / Enter 或点击踏入魔塔', en: 'Press Space / Enter or Click to Enter', ja: 'Space / Enter またはクリックで塔へ' },
  prologuePcNext: { zh: '按 Space / 点击继续', en: 'Press Space / Click to Continue', ja: 'Space / クリックで次へ' },
  prologueMobDone: { zh: '点击屏幕踏入魔塔', en: 'Tap Screen to Enter the Tower', ja: '画面をタップして塔へ' },
  prologueMobNext: { zh: '点击屏幕继续', en: 'Tap Screen to Continue', ja: '画面をタップして次へ' },
  skip: { zh: '跳过', en: 'Skip', ja: 'スキップ' },

  hp: { zh: '生命', en: 'HP', ja: 'HP' },
  hpShort: { zh: '生', en: 'HP', ja: 'HP' },
  atk: { zh: '攻', en: 'ATK', ja: '攻' },
  atkFull: { zh: '攻击', en: 'ATK', ja: '攻撃' },
  def: { zh: '防', en: 'DEF', ja: '防' },
  defFull: { zh: '防御', en: 'DEF', ja: '防御' },
  gold: { zh: '金', en: 'G', ja: '金' },
  goldFull: { zh: '金币', en: 'Gold', ja: 'ゴールド' },
  exp: { zh: '经', en: 'EXP', ja: '経' },
  expFull: { zh: '经验', en: 'EXP', ja: '経験値' },
  keys: { zh: '钥匙', en: 'Keys', ja: '鍵' },
  steps: { zh: '步数', en: 'Steps', ja: '歩数' },
  fist: { zh: '拳', en: 'Fist', ja: '拳' },
  shieldEmpty: { zh: '盾', en: 'None', ja: '盾' },
  hero: { zh: '勇者', en: 'Hero', ja: '勇者' },
  towerEntrance: { zh: '魔塔入口', en: 'Tower Entrance', ja: '魔塔の入口' },

  // PC 右侧快捷键提示
  hkRotate: { zh: '旋转', en: 'Rotate', ja: '回転' },
  hkBook: { zh: '图鉴', en: 'Bestiary', ja: '図鑑' },
  hkFly: { zh: '跳层', en: 'Warp', ja: '移動' },
  hkUndo: { zh: '撤回', en: 'Undo', ja: '戻す' },
  hkSave: { zh: '存档', en: 'Save', ja: 'セーブ' },
  hkDmg: { zh: '显伤', en: 'Dmg', ja: '予測' },
  hkSettings: { zh: '设置', en: 'Settings', ja: '設定' },
  hkAudio: { zh: '音效', en: 'Audio', ja: '音声' },
  hkTitle: { zh: '标题', en: 'Title', ja: 'タイトル' },
  mobCamera: { zh: '视角', en: 'View', ja: '視点' },

  // 战斗
  speed4x: { zh: '4× 加速中', en: '4× Speed', ja: '4倍速' },
  battlePcHint: { zh: '按住 Space 4×', en: 'Hold Space 4×', ja: 'Space長押し 4倍' },
  battleMobHint: { zh: '长按屏幕 4×', en: 'Hold Screen 4×', ja: '長押し 4倍' },
  critHit: { zh: '暴击', en: 'CRIT', ja: '会心' },
  blockedHit: { zh: '格挡', en: 'BLOCK', ja: '防御' },

  // 设置
  audioAndMusic: { zh: '音效与音乐', en: 'Audio & Music', ja: '音楽・効果音' },
  audioRemixed: { zh: '改编版', en: 'Remixed', ja: 'アレンジ版' },
  audioOriginal: { zh: '原版', en: 'Original', ja: 'オリジナル' },
  showDamage: { zh: '显示战损', en: 'Damage Preview', ja: 'ダメージ予測' },
  on: { zh: '开', en: 'On', ja: 'オン' },
  off: { zh: '关', en: 'Off', ja: 'オフ' },
  graphicsQuality: { zh: '画质等级', en: 'Graphics Quality', ja: '画質設定' },
  qHigh: { zh: '高', en: 'High', ja: '高' },
  qMedium: { zh: '中', en: 'Medium', ja: '中' },
  qLow: { zh: '低', en: 'Low', ja: '低' },
  language: { zh: '语言 / Language', en: 'Language', ja: '言語 / Language' },
  settingsPcHint: { zh: '点击或 ←→ 切换 · Esc 返回', en: 'Click or ←→ Switch · Esc Back', ja: 'クリック / ←→ 切替 · Esc 戻る' },
  settingsMobHint: { zh: '点击选项切换 · 点击外部或 × 返回', en: 'Tap to change · Tap × to close', ja: 'タップで切替 · × で閉じる' },

  // 弹窗
  bestiaryTitle: { zh: '圣光徽', en: 'Sacred Emblem', ja: '聖光徽' },
  bestiaryPcHint: { zh: 'L / Esc 关闭', en: 'L / Esc Close', ja: 'L / Esc 閉じる' },
  noMonsters: { zh: '本层已无存活魔物', en: 'No monsters left on this floor', ja: 'この階に魔物は残っていません' },
  thMonster: { zh: '魔物', en: 'Monster', ja: '魔物' },
  thGoldExp: { zh: '金/经', en: 'G/EXP', ja: '金/経' },
  thDmg: { zh: '战损', en: 'Dmg', ja: '被ダメ' },
  thCrit: { zh: '攻击临界', en: 'Next Breakpoint', ja: '攻撃臨界' },
  thZeroDef: { zh: '无伤需防', en: '0-Dmg DEF', ja: '無傷防御' },
  cannotPierce: { zh: '无法破防', en: 'Unbreakable', ja: '貫通不可' },
  pierceNeed: { zh: '破防', en: 'pierce', ja: '貫通' },
  saveHp: { zh: '省', en: 'save', ja: '軽減' },

  shopPcHint: { zh: '↑↓ 选择 · Enter 购买 · Esc 离开', en: '↑↓ Select · Enter Buy · Esc Leave', ja: '↑↓ 選択 · Enter 購入 · Esc 出る' },
  shopMobHint: { zh: '点击商品购买 · 点击右上角 × 离开', en: 'Tap item to buy · Tap × to leave', ja: 'タップで購入 · × で出る' },

  flyerTitle: { zh: '风之罗盘 · 楼层传送', en: 'Wind Compass · Floor Warp', ja: '風の羅針盤・階層移動' },
  flyerPcHint: { zh: '方向键 / 点击选层 · Esc 关', en: 'Arrows / Click Warp · Esc Close', ja: '方向キー / クリック移動 · Esc 閉じる' },

  saveLoadTitle: { zh: '存档 / 读档', en: 'Save / Load', ja: 'セーブ / ロード' },
  loadOnlyTitle: { zh: '读取存档', en: 'Load Game', ja: 'ロード' },
  savePcHint: { zh: 'Enter 存入 · R 读取 · Esc 关', en: 'Enter Save · R Load · Esc Close', ja: 'Enter セーブ · R ロード · Esc 閉じる' },
  loadPcHint: { zh: '点击或 Enter 读取 · Esc 关', en: 'Click or Enter Load · Esc Close', ja: 'クリック / Enter ロード · Esc 閉じる' },
  slotLabel: { zh: '存档', en: 'Slot', ja: 'スロット' },
  emptySlot: { zh: '空白', en: 'Empty', ja: '空きスロット' },
  btnSave: { zh: '存档', en: 'Save', ja: 'セーブ' },
  btnLoad: { zh: '读取', en: 'Load', ja: 'ロード' },

  dlgPcLast: { zh: 'Space / Enter 继续', en: 'Space / Enter Continue', ja: 'Space / Enter 続ける' },
  dlgPcNext: { zh: 'Space / Enter 下一句', en: 'Space / Enter Next', ja: 'Space / Enter 次へ' },
  dlgMobLast: { zh: '点击继续', en: 'Tap to Continue', ja: 'タップで続ける' },
  dlgMobNext: { zh: '点击下一句', en: 'Tap for Next', ja: 'タップで次へ' },

  // 通关结算
  badgeSecret: { zh: 'SECRET ENDING · 真公主归来', en: 'SECRET ENDING · THE TRUE PRINCESS', ja: 'SECRET ENDING・真の姫の帰還' },
  badgeTrue: { zh: 'TRUE ENDING · 屠龙传说', en: 'TRUE ENDING · DRAGONSLAYER', ja: 'TRUE ENDING・竜殺しの伝説' },
  badgeNormal: { zh: 'NORMAL ENDING · 斩灭血影', en: 'NORMAL ENDING · BLOOD SHADOW SLAIN', ja: 'NORMAL ENDING・血影討伐' },
  titleSecret: { zh: '隐藏真结局 · 跨越尸骸的黎明', en: 'Secret Ending · Dawn Beyond the Fallen', ja: '隠し真エンディング・屍を越えた夜明け' },
  titleTrue: { zh: '真结局 · 屠龙凯旋', en: 'True Ending · Triumph Over the Dragon', ja: '真エンディング・魔竜討伐の凱旋' },
  titleNormal: { zh: '普通结局 · 黎明初现', en: 'Normal Ending · First Light of Dawn', ja: 'ノーマルエンド・夜明けの兆し' },
  epilogueSecret: {
    zh: '你穿过历代陨落勇者的尸窖，开启王之宝库，在地下最深处斩碎了「最初的勇者之梦魇」，亲手救出了真正的王国公主。',
    en: 'Crossing the crypt of fallen heroes and opening the King’s Treasury, you shattered the Nightmare of the First Hero in the deepest abyss and rescued the true Princess.',
    ja: '歴代の堕ちた勇者たちの屍窖を越え、王の宝庫を開き、地下最深部にて「始まりの勇者の悪夢」を討ち砕いたあなたは、ついに真の王女を救い出した。',
  },
  epilogueTrue: {
    zh: '你以三灵杖破除太古封印、亲手斩落深渊魔龙，回到第 18 层接出公主离开魔塔。然而在你转身牵起她手的那一刻，魔塔最底层似乎仍隐藏着未被发现的真相……',
    en: 'Breaking the ancient seal with the Three Wands, you slew the Ancient Dragon and returned to 18F to escort the Princess out. Yet as you took her hand, an unspoken truth still lingered beneath the tower’s lowest floor…',
    ja: '三つの霊杖で太古の封印を解き、深淵の魔竜を討ち果たしたあなたは18階で姫を迎え魔塔を後にした。だがその手を取った瞬間、塔の最下層にまだ見ぬ真実が潜んでいる気配が残っていた……',
  },
  epilogueNormal: {
    zh: '你斩灭了最终圣域中的深渊血影，护送公主平安逃离魔塔、重返王都。王国恢复了往日的宁静，但高塔深处仍隐约回荡着未竟的宿命……',
    en: 'You struck down the Blood Shadow in the Final Sanctum and safely escorted the Princess back to the capital. Peace returned to the realm, yet an unfinished fate still echoes deep within the tower…',
    ja: '最終聖域に潜むブラッドシャドウを討ち滅ぼし、姫と共に無事王都へ帰還した。王国に平穏は戻ったが、塔の奥底にはまだ終わらぬ宿命が響いている……',
  },
  hintSecret: {
    zh: '隐藏里结局线索：击败 26F 血影后，先不急着去 18F 找公主，试着回到 0F 最初的出生格进入地下隐藏关卡，集齐王之宝库神装后再去 24F 开启魔龙之门……',
    en: 'Secret Ending Hint: After defeating the 26F Blood Shadow, before visiting 18F, return to 0F’s starting tile to explore the hidden basement, claim the King’s Treasury relics, then unlock the 24F Dragon Gate…',
    ja: '隠しエンドの手がかり：26階の血影を倒した後、18階へ行く前に0階の最初のマスから地下へ降り、王の宝庫の神装を集めて24階の魔竜の門を開こう……',
  },
  hintTrue: {
    zh: '隐藏终章线索：击败 26F 血影后回到 0F 最初的出生格，可进入地下 B1F–B3F 隐藏关卡获取神装，之后前往 24F 开启魔龙之门挑战传说级【太古魔龙】！',
    en: 'Hidden Finale Hint: After slaying the 26F Blood Shadow, return to 0F’s starting tile to enter the hidden B1F–B3F basement, then unlock the 24F Dragon Gate to challenge the legendary Ancient Dragon!',
    ja: '隠し終章の手がかり：26階の血影討伐後に0階の最初のマスへ戻ると地下B1〜B3階へ進める。神装を得て24階の魔竜の門を開き、伝説の太古の魔竜へ挑もう！',
  },
  statRank: { zh: '评级', en: 'Rank', ja: 'ランク' },
  statDefeated: { zh: '讨伐', en: 'Slain', ja: '討伐数' },
  statStepsTime: { zh: '步数 / 用时', en: 'Steps / Time', ja: '歩数 / 時間' },
  statScore: { zh: '评分', en: 'Score', ja: 'スコア' },
  btnRestart: { zh: '重新挑战', en: 'Play Again', ja: 'もう一度挑む' },
  btnContinueExplore: { zh: '继续探索', en: 'Keep Exploring', ja: '探索を続ける' },
} as const;

/** 将游戏运行时事件/日志/提示/飘字按当前语言完整本地化（中文原样返回，英/日文全量精准翻译并零残余汉字） */
export function translateRuntimeMessage(raw: string, lang: Language = currentLanguage): string {
  if (lang === 'zh' || !raw) return raw;

  let out = raw;

  // 1. 优先匹配完整长句与带参数的动态事件模板（在替换词条之前匹配，避免局部替换破坏句式）
  const sentenceMap: Array<[RegExp, string, string]> = [
    [/^踏入魔塔，与上方仙子对话开始冒险$/, 'Entered the Magic Tower. Talk to the Fairy ahead to begin!', '魔法の塔へ入った。上の妖精に話しかけて冒険を始めよう！'],
    [/^与上方仙子对话开始冒险$/, 'Talk to the Fairy ahead to begin your adventure', '上の妖精に話しかけて冒険を始めよう'],
    [/^仙子赠予黄、蓝、红钥匙各\s*1\s*把，并让开了道路！$/, 'The Fairy gave you 1 Yellow, Blue, and Red Key and cleared the path!', '妖精から黄・青・赤の鍵を各1本受け取り、道が開かれた！'],
    [/^仙子祝福生效！生命、攻击、防御全部提升\s*1\/3！$/, 'Fairy Blessing active! HP, ATK, and DEF all increased by 1/3!', '妖精の祝福が発動！HP・攻撃・防御がすべて1/3上昇した！'],
    [/^小偷帮你打开了第\s*2\s*层的铁门与密室暗门！快回去救出老人与商人吧！$/, 'The Thief unlocked the hidden doors on 2F! Go rescue the Elder and Merchant!', '盗賊が2階の隠し扉を開けてくれた！老人と商人を助けに行こう！'],
    [/^小偷用星光神榔凿开了第\s*18\s*层公主房间的隐藏通道！$/, 'The Thief smashed open the hidden passage to the Princess on 18F!', '盗賊が星光の神槌で18階の姫の部屋への隠し通路を切り開いた！'],
    [/^小偷凿开了左右两扇封墙，【王之宝库】已彻底开启！$/, 'The Thief smashed both walls open—the King’s Treasury is unlocked!', '盗賊が左右の壁をぶち抜き、【王の宝庫】が完全に開かれた！'],
    [/^仙子唤醒【冰之灵杖】！21F 通往第 22 层的隐藏阶梯已开启！$/, 'Ice Wand awakened! The hidden stairs from 21F to 22F are now open!', '【氷の霊杖】が目覚めた！21階から22階への隠し階段が開かれた！'],
    [/^仙子唤醒了神秘宝物，获得【冰之灵杖】！22F 隐藏线已激活！$/, 'The Fairy awakened the Mystery Relic into the Ice Wand!', '妖精が神秘の宝物を目覚めさせ、【氷の霊杖】を手に入れた！'],
    [/^获得【神秘宝物】！请带回 0F 交给仙子唤醒其真正力量！$/, 'Obtained Mystery Relic! Bring it to the Fairy on 0F to awaken it!', '【神秘の宝物】を入手！0階の妖精に届けて真の力を目覚めさせよう！'],
    [/^18F 右下角出现了通往第 19 层的隐藏阶梯！$/, 'A hidden staircase to 19F appeared in the southeast corner of 18F!', '18階の南東に19階へ続く隠し階段が現れた！'],
    [/^击败 16F 红衣魔王！魔气震荡，高层精锐魔物全属性提升了 1\/3！$/, 'Defeated the 16F Crimson Lord! Elite upper-floor monsters grew 1/3 stronger!', '16階の紅衣の魔王を討伐！上層の精鋭魔物が1/3強化された！'],
    [/^击败 19F 冥灵魔王！21F 王座的真·冥灵魔王已全面觉醒强化！$/, 'Defeated the 19F Demon King! The true Demon King on 21F has awakened!', '19階の冥霊魔王を討伐！21階玉座の真・冥霊魔王が覚醒した！'],
    [/^深渊血影已陨落！可以返回 18F 找公主撤离魔塔了$/, 'Blood Shadow defeated! Return to 18F to escort the Princess out.', 'ブラッドシャドウ討伐！18階の姫のもとへ戻ろう。'],
    [/^传说级太古魔龙已陨落！$/, 'The legendary Ancient Dragon has fallen!', '伝説の太古の魔竜がついに倒れた！'],
    [/^最初的勇者之梦魇已消散$/, 'The Nightmare of the First Hero has vanished.', '始まりの勇者の悪夢が消え去った。'],
    [/^已救出真正的公主！$/, 'Rescued the true Princess!', '真の王女を救い出した！'],
    [/^真公主已获救！$/, 'True Princess Rescued!', '真の王女救出！'],
    [/^魔龙之门开启！$/, 'Dragon Gate Opened!', '魔竜の門が開いた！'],
    [/^三灵杖破开了 24F 魔龙之门！前往 22F 找仙子即可再次挑战太古魔龙！$/, 'The Three Wands opened the 24F Dragon Gate! Visit the Fairy on 22F to face the Dragon!', '三霊杖が24階の魔竜の門を開いた！22階の妖精から太古の魔竜へ挑める！'],
    [/^这扇古老的机关铁门紧闭着，纹丝不动。$/, 'This ancient mechanical iron gate is sealed shut.', 'この古の仕掛け鉄門は固く閉ざされている。'],
    [/^机关铁门无法直接打开（去第 4 层找小偷帮忙）$/, 'Cannot open this iron gate directly (ask the Thief on 4F for help).', '鉄門は直接開けられない（4階の盗賊に頼もう）。'],
    [/^15F 神秘老人已将圣光剑交给你$/, 'The 15F Elder already gave you the Holy Sword.', '15階の謎の老人からはすでに聖光の剣を受け取っている。'],
    [/^15F 神秘商人已将星光盾卖给你$/, 'The 15F Merchant already sold you the Starlight Shield.', '15階の謎の商人からはすでに星光の盾を購入している。'],
    [/^发现暗道！$/, 'Secret Passage!', '隠し通路発見！'],
    [/^发现了隐藏通道$/, 'Discovered a hidden passage!', '隠し通路を発見した！'],
    [/^打不过！$/, 'Too Strong!', '勝てない！'],
    [/^无伤！\+(\d+)金$/, '0 Dmg! +$1G', '無傷！+$1G'],
    [/^暴击省(\d+)血!\s*-(\d+)$/, 'CRIT saved $1! -$2', '会心 $1軽減! -$2'],
    [/^实力不足，暂时无法击败「(.+?)」！$/, 'Not strong enough to defeat "$1" yet!', '実力不足で「$1」にまだ勝てない！'],
    [/^无法对「(.+?)」破防（需要攻击 > (\d+)）！$/, 'Cannot pierce "$1" (need ATK > $2)!', '「$1」の防御を貫通できない（攻撃 > $2 必要）！'],
    [/^生命不足以击败「(.+?)」（预计战损 (\d+)）！$/, 'Not enough HP to defeat "$1" (est. dmg $2)!', 'HP不足で「$1」に勝てない（予測被ダメ $2）！'],
    [/^击败「(.+?)」战损 (\d+) · 暴击×(\d+)\(省血(\d+)\) · 金\+(\d+) 经\+(\d+)$/, 'Defeated "$1" (-$2 HP, CRIT×$3 saved $4) · +$5G +$6 EXP', '「$1」討伐（-$2 HP・会心×$3 $4軽減）· +$5G +$6 EXP'],
    [/^击败「(.+?)」战损 (\d+) · 暴击×(\d+) · 金\+(\d+) 经\+(\d+)$/, 'Defeated "$1" (-$2 HP, CRIT×$3) · +$4G +$5 EXP', '「$1」討伐（-$2 HP・会心×$3）· +$4G +$5 EXP'],
    [/^击败「(.+?)」战损 (\d+) · 金\+(\d+) 经\+(\d+)$/, 'Defeated "$1" (-$2 HP) · +$3G +$4 EXP', '「$1」討伐（-$2 HP）· +$3G +$4 EXP'],
    [/^已传送至【最终圣域】！直面太古魔龙！$/, 'Warped to the Final Sanctum! Face the Ancient Dragon!', '【最終聖域】へ転送！太古の魔竜と対峙せよ！'],
    [/^已传送至【最终圣域】！直面深渊血影！$/, 'Warped to the Final Sanctum! Face the Blood Shadow!', '【最終聖域】へ転送！ブラッドシャドウと対峙せよ！'],
    [/^已存入存档\s*#(\d+)$/, 'Saved to Slot #$1', 'スロット #$1 にセーブした'],
    [/^已读取存档\s*#(\d+)$/, 'Loaded Slot #$1', 'スロット #$1 をロードした'],
    [/^读取存档\s*#(\d+)$/, 'Loaded Slot #$1', 'スロット #$1 をロードした'],
    [/^继续\s*(B?\d+F)$/, 'Resumed on $1', '$1 から再開'],
    [/^已撤回上一步$/, 'Undid last step', '一手前に戻した'],
    [/^使用黄钥匙打开了大门$/, 'Opened Yellow Door', '黄の鍵で扉を開けた'],
    [/^使用蓝钥匙打开了大门$/, 'Opened Blue Door', '青の鍵で扉を開けた'],
    [/^使用红钥匙打开了大门$/, 'Opened Red Door', '赤の鍵で扉を開けた'],
    [/^缺少黄钥匙！?$/, 'Need a Yellow Key!', '黄の鍵が足りない！'],
    [/^缺少蓝钥匙！?$/, 'Need a Blue Key!', '青の鍵が足りない！'],
    [/^缺少红钥匙！?$/, 'Need a Red Key!', '赤の鍵が足りない！'],
    [/^深渊秘钥 黄\+3 蓝\+2 红\+1$/, 'Abyssal Keys Y+3 B+2 R+1', '深淵の鍵 黄+3 青+2 赤+1'],
    [/^黄钥匙 \+3 · 蓝钥匙 \+2 · 红钥匙 \+1$/, 'Keys: Y+3 · B+2 · R+1', '黄鍵 +3・青鍵 +2・赤鍵 +1'],
    [/^永生圣杯 血×2 攻防\+60$/, 'Chalice HP×2 ATK/DEF+60', '永生の聖杯 HP×2 攻防+60'],
    [/^当前生命 ×2 · 攻防 \+60$/, 'HP ×2 · ATK/DEF +60', '現在HP×2・攻防+60'],
    [/^真公主已获救！塔顶深处传来古老铁门震颤的回响……$/, 'True Princess rescued! The ancient iron gate at the top of the tower trembles…', '真の姫を救出した！ 塔の頂の奥から古の鉄扉が震える響きが伝わる……'],
    [/^真公主已获救！$/, 'True Princess Rescued!', '真の姫を救出！'],
    [/^获得深渊破壁镐！$/, 'Obtained Abyssal Breaching Pick!', '深淵の破壁ツルハシを入手！'],
    [/^交回 B5F 小偷开启王之宝库$/, 'Bring to B5F Thief to open King’s Treasury', 'B5階の盗賊に渡して王の宝庫を開く'],
    [/^全钥匙\s*\+1$/, 'All Keys +1', '全鍵 +1'],
    [/^圣水\s*[·・]?\s*生命翻倍！?$/, 'Holy Water · HP ×2!', '聖水・HP2倍！'],
    [/^圣水\s*HP×2！?$/, 'Holy Water HP×2!', '聖水 HP×2！'],
    [/^获得十字架！?$/, 'Obtained Lucky Cross!', '幸運の十字架を入手！'],
    [/^已传送至\s*(.+)$/, 'Warped to $1', '$1 へ転送した'],
    [/^小飞羽\s*Lv\+1！?$/, 'Small Feather Lv+1!', '小飛羽 Lv+1！'],
    [/^大飞羽\s*Lv\+3！?$/, 'Great Feather Lv+3!', '大飛羽 Lv+3！'],
    [/^尚未获得【.*?】（位于第\s*1\s*层）$/, 'Sacred Emblem not found yet (on 1F)', '聖光徽をまだ入手していない（1階）'],
    [/^尚未获得【.*?】（位于第\s*7\s*层）$/, 'Wind Compass not found yet (on 7F)', '風の羅針盤をまだ入手していない（7階）'],
    [/^冥灵魔王的结界封锁了.*?！$/, 'The Demon King’s barrier seals the Wind Compass!', '冥霊魔王の結界が風の羅針盤を封じている！'],
    [/^金币不足！$/, 'Not enough Gold!', 'ゴールドが足りない！'],
    [/^经验不足！$/, 'Not enough EXP!', '経験値が足りない！'],
    [/^钥匙不足！$/, 'Not enough Keys!', '鍵が足りない！'],
    [/^空手$/, 'Unarmed', '素手'],
    [/^无盾$/, 'No Shield', '盾なし'],
  ];

  for (const [rx, enStr, jaStr] of sentenceMap) {
    if (rx.test(out)) {
      out = out.replace(rx, lang === 'en' ? enStr : jaStr);
      break;
    }
  }

  // 2. 替换中文魔物名、道具名、楼层名与副标题（按长度降序，避免子串误替换）
  const pairs: Array<[string, string]> = [];
  for (const entry of Object.values(MONSTER_NAMES)) {
    if (entry.zh && entry[lang]) pairs.push([entry.zh, entry[lang]]);
  }
  for (const entry of Object.values(ITEM_NAMES)) {
    if (entry.zh && entry[lang]) pairs.push([entry.zh, entry[lang]]);
  }
  for (const meta of Object.values(FLOOR_META_I18N)) {
    if (meta.subtitle.zh && meta.subtitle[lang]) pairs.push([meta.subtitle.zh, meta.subtitle[lang]]);
    if (meta.name.zh && meta.name[lang]) pairs.push([meta.name.zh, meta.name[lang]]);
  }
  pairs.sort((a, b) => b[0].length - a[0].length);
  for (const [zh, target] of pairs) {
    if (out.includes(zh)) {
      out = out.split(zh).join(target);
    }
  }

  // 3. 通用动词、属性词与标点兜底替换，确保英文/日文模式下零漏网中文
  const tailMap: Array<[RegExp, string, string]> = [
    [/2F 老人赠予/g, '2F Elder gifted ', '2階の老人から入手：'],
    [/2F 商人赠予/g, '2F Merchant gifted ', '2階の商人から入手：'],
    [/购得/g, 'Bought ', '購入：'],
    [/出售/g, 'Sold ', '売却：'],
    [/获得了\s*/g, 'Obtained ', '入手：'],
    [/获得\s*/g, 'Obtained ', '入手：'],
    [/拾取\s*/g, 'Picked up ', '入手：'],
    [/抵达\s*/g, 'Arrived at ', '到着：'],
    [/十字架/g, 'Lucky Cross', '幸運の十字架'],
    [/已传送至\s*/g, 'Warped to ', '転送：'],
    [/传送至\s*/g, 'Warped to ', '移動：'],
    [/提升\s*(\d+)\s*级/g, 'Level +$1', 'Lv +$1'],
    [/生命/g, 'HP', 'HP'],
    [/攻击/g, 'ATK', '攻撃'],
    [/防御/g, 'DEF', '防御'],
    [/金币/g, 'Gold', 'G'],
    [/经验/g, 'EXP', 'EXP'],
    [/等级/g, 'Lv', 'Lv'],
    [/战损/g, 'Dmg', '被ダメ'],
    [/暴击/g, 'CRIT', '会心'],
    [/攻([+-])/g, 'ATK$1', '攻撃$1'],
    [/防([+-])/g, 'DEF$1', '防御$1'],
    [/血([+-])/g, 'HP$1', 'HP$1'],
    [/金([+-])/g, 'G$1', 'G$1'],
    [/经([+-])/g, 'EXP$1', 'EXP$1'],
    [/【/g, '[', '【'],
    [/】/g, ']', '】'],
    [/：/g, ': ', '：'],
    [/！/g, '!', '！'],
    [/（/g, ' (', '（'],
    [/）/g, ')', '）'],
  ];

  for (const [rx, enStr, jaStr] of tailMap) {
    out = out.replace(rx, lang === 'en' ? enStr : jaStr);
  }
  return out;
}
