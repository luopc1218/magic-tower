import React, { useEffect, useRef } from 'react';
import { HeroState } from '../types/game';
import { spriteUrl } from '../engine/spriteLoader';
import { getFloorText, getItemName, tr, translateRuntimeMessage, UI, useLang } from '../engine/i18n';

export interface ActionLogEntry {
  id: number;
  floor: number;
  text: string;
  kind: 'combat' | 'item' | 'shop' | 'event' | 'system';
}

interface StatusPanelProps {
  floor: number;
  floorName: string;
  floorSubtitle: string;
  hero: HeroState;
  steps: number;
  playSeconds: number;
  canUndo: boolean;
  showDamageOverlay: boolean;
  muted: boolean;
  logs: ActionLogEntry[];
}

const WEAPON_ICON: Record<number, string> = {
  1: 'i_sword_iron',
  2: 'i_sword_steel',
  3: 'i_sword_azure',
  4: 'i_sword_holy',
  5: 'i_sword_star',
};

const SHIELD_ICON: Record<number, string> = {
  1: 'i_shield_iron',
  2: 'i_shield_steel',
  3: 'i_shield_gold',
  4: 'i_shield_star',
  5: 'i_shield_radiant',
};

export const StatusPanel: React.FC<StatusPanelProps> = ({
  floor,
  floorName,
  floorSubtitle,
  hero,
  steps,
  playSeconds,
  canUndo,
  showDamageOverlay,
  muted,
  logs,
}) => {
  const lang = useLang();
  const floorMeta = getFloorText(floor, lang);
  const floorLabel = floorMeta.name;
  const hh = Math.floor(playSeconds / 3600);
  const mm = Math.floor((playSeconds % 3600) / 60);
  const ss = playSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const timeStr = hh > 0 ? `${pad(hh)}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;

  const logListRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = logListRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logs]);

  return (
    <div className="game-hud-layer">
      {/* 1. 顶部中央：悬浮雕石楼层徽章 */}
      <div className="hud-top-crest">
        <div className="crest-main">
          <span className="crest-orn">❖</span>
          <span className="crest-floor">{floorLabel}</span>
          <span className="crest-sep">·</span>
          <span className="crest-sub">{floor === 0 ? tr(UI.towerEntrance, lang) : floorMeta.subtitle || floorSubtitle || floorName}</span>
          <span className="crest-orn">❖</span>
        </div>
        <div className="crest-meta">
          <span>{tr(UI.steps, lang)} {steps}</span>
          <span>·</span>
          <span>{timeStr}</span>
        </div>
      </div>

      {/* 2. 左下角：半透明浮空游戏战斗/行动纪事流（支持滚轮翻看，无网页卡片边框） */}
      <div className="hud-floating-log">
        <div className="floating-log-list" ref={logListRef}>
          {logs.map((entry) => (
            <div key={entry.id} className={`flog-line kind-${entry.kind}`}>
              <span className="flog-fl">
                [{entry.floor >= 27 ? `B${entry.floor - 26}F` : `${entry.floor}F`}]
              </span>
              <span className="flog-txt">{translateRuntimeMessage(entry.text, lang)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. 底部中央：经典暗黑破坏神 2 双球锻铁操作台（左红血球 + 中央腰带与属性 + 右蓝经验球） */}
      <div className="hud-bottom-dock">
        {/* 左侧鲜血生命球 */}
        <div className="dock-orb-frame left">
          <div className="dock-orb-glass">
            <div className="dock-orb-fill hp" style={{ height: '100%' }} />
            <div className="dock-orb-gloss" />
            <div className="dock-orb-readout">
              <span className="dock-orb-lbl">{tr(UI.hp, lang)}</span>
              <strong>{hero.hp}</strong>
            </div>
          </div>
        </div>

        {/* 中央锻铁石板操作台 */}
        <div className="dock-center-deck">
          {/* 上排：勇者肖像、等级、攻击、防御、金币 */}
          <div className="dock-stats-strip">
            <div className="dock-hero-badge">
              <img src={spriteUrl('hero_down_0')} alt={tr(UI.hero, lang)} className="dock-avatar" />
              <span className="dock-lv">Lv.{hero.level}</span>
            </div>
            <div className="dock-stat atk">
              <span>{tr(UI.atk, lang)}</span>
              <strong>{hero.atk}</strong>
            </div>
            <div className="dock-stat def">
              <span>{tr(UI.def, lang)}</span>
              <strong>{hero.def}</strong>
            </div>
            <div className="dock-stat gold">
              <span>{tr(UI.gold, lang)}</span>
              <strong>{hero.gold}</strong>
            </div>
          </div>

          {/* 下排：暗黑2 经典腰带槽位（武器 / 盾牌 / 三色钥匙 / 圣物与灵杖） */}
          <div className="dock-belt-strip">
            <div className={`belt-slot equip tier-${hero.weaponTier}`} title={translateRuntimeMessage(hero.weaponName, lang)}>
              {hero.weaponTier > 0 ? (
                <img src={spriteUrl(WEAPON_ICON[hero.weaponTier])} alt="" />
              ) : (
                <span className="belt-empty">{tr(UI.fist, lang)}</span>
              )}
            </div>
            <div className={`belt-slot equip tier-${hero.shieldTier}`} title={translateRuntimeMessage(hero.shieldName, lang)}>
              {hero.shieldTier > 0 ? (
                <img src={spriteUrl(SHIELD_ICON[hero.shieldTier])} alt="" />
              ) : (
                <span className="belt-empty">{tr(UI.shieldEmpty, lang)}</span>
              )}
            </div>

            <div className="belt-divider" />

            <div className="belt-slot key">
              <img src={spriteUrl('i_key_yellow')} alt="" />
              <em className="slot-cnt">{hero.keys.yellow}</em>
            </div>
            <div className="belt-slot key">
              <img src={spriteUrl('i_key_blue')} alt="" />
              <em className="slot-cnt">{hero.keys.blue}</em>
            </div>
            <div className="belt-slot key">
              <img src={spriteUrl('i_key_red')} alt="" />
              <em className="slot-cnt">{hero.keys.red}</em>
            </div>

            <div className="belt-divider" />

            <div className={`belt-slot relic ${hero.hasBook ? 'owned' : ''}`} title={`${getItemName('book', '圣光徽', lang)} [L]`}>
              <img src={spriteUrl('i_book')} alt="" />
              <em className="slot-kbd">L</em>
            </div>
            <div className={`belt-slot relic ${hero.hasFlyer ? 'owned' : ''}`} title={`${getItemName('flyer', '风之罗盘', lang)} [G]`}>
              <img src={spriteUrl('i_flyer')} alt="" />
              <em className="slot-kbd">G</em>
            </div>
            <div className={`belt-slot relic ${hero.hasCross ? 'owned' : ''}`} title={getItemName('cross', '幸运十字架', lang)}>
              <img src={spriteUrl('i_cross')} alt="" />
            </div>
            <div className={`belt-slot relic ${hero.hasHammer ? 'owned' : ''}`} title={getItemName('hammer', '星光神榔', lang)}>
              <img src={spriteUrl('i_pickaxe')} alt="" />
            </div>

            {(hero.hasIceWand || hero.hasFireWand || hero.hasHeartWand) && (
              <>
                <div className="belt-divider" />
                <div className={`belt-slot relic ${hero.hasIceWand ? 'owned' : ''}`} title={getItemName('wand_ice', '冰之灵杖', lang)}>
                  <img src={spriteUrl('i_wand_ice')} alt="" />
                </div>
                <div className={`belt-slot relic ${hero.hasFireWand ? 'owned' : ''}`} title={getItemName('wand_fire', '炎之灵杖', lang)}>
                  <img src={spriteUrl('i_wand_fire')} alt="" />
                </div>
                <div className={`belt-slot relic ${hero.hasHeartWand ? 'owned' : ''}`} title={getItemName('wand_heart', '心之灵杖', lang)}>
                  <img src={spriteUrl('i_wand_heart')} alt="" />
                </div>
              </>
            )}
          </div>
        </div>

        {/* 右侧深蓝秘法经验球 */}
        <div className="dock-orb-frame right">
          <div className="dock-orb-glass">
            <div className="dock-orb-fill exp" style={{ height: '100%' }} />
            <div className="dock-orb-gloss" />
            <div className="dock-orb-readout">
              <span className="dock-orb-lbl">{tr(UI.expFull, lang)}</span>
              <strong>{hero.exp}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 4. 右下角：极简游戏按键刻纹 */}
      <div className="hud-floating-keys">
        <span>Q/E {tr(UI.hkRotate, lang)}</span>
        <span>G {tr(UI.hkFly, lang)}</span>
        <span className={canUndo ? '' : 'dim'}>Z {tr(UI.hkUndo, lang)}</span>
        <span>F {tr(UI.hkSave, lang)}</span>
        <span className={showDamageOverlay ? 'on' : 'dim'}>V {tr(UI.hkDmg, lang)}</span>
        <span>O {tr(UI.hkSettings, lang)}</span>
        <span className={muted ? 'dim' : 'on'}>M {muted ? tr(UI.muted, lang) : tr(UI.hkAudio, lang)}</span>
        <span>ESC {tr(UI.hkTitle, lang)}</span>
      </div>
    </div>
  );
};
