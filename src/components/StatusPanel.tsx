import React, { useEffect, useRef } from 'react';
import { HeroState } from '../types/game';
import { spriteUrl } from '../engine/spriteLoader';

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
  const floorLabel = floor === 0 ? '序章' : floor === 24 ? '地下层' : `第 ${floor} 层`;
  const hh = Math.floor(playSeconds / 3600);
  const mm = Math.floor((playSeconds % 3600) / 60);
  const ss = playSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const timeStr = hh > 0 ? `${pad(hh)}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;

  const refMaxHp = Math.max(1000, hero.level * 1000);
  const hpOrbPct = Math.max(12, Math.min(100, Math.round((hero.hp / refMaxHp) * 100)));
  const expOrbPct = Math.max(14, Math.min(100, Math.round(((hero.exp % 100) / 100) * 100) || (hero.exp > 0 ? 100 : 14)));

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
          <span className="crest-sub">{floor === 0 ? '魔塔入口' : floorSubtitle || floorName}</span>
          <span className="crest-orn">❖</span>
        </div>
        <div className="crest-meta">
          <span>步数 {steps}</span>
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
                [{entry.floor === 0 ? '0F' : entry.floor === 24 ? 'B1' : `${entry.floor}F`}]
              </span>
              <span className="flog-txt">{entry.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. 底部中央：经典暗黑破坏神 2 双球锻铁操作台（左红血球 + 中央腰带与属性 + 右蓝经验球） */}
      <div className="hud-bottom-dock">
        {/* 左侧鲜血生命球 */}
        <div className="dock-orb-frame left">
          <div className="dock-orb-glass">
            <div className="dock-orb-fill hp" style={{ height: `${hpOrbPct}%` }} />
            <div className="dock-orb-gloss" />
            <div className="dock-orb-readout">
              <span className="dock-orb-lbl">生命</span>
              <strong>{hero.hp}</strong>
            </div>
          </div>
        </div>

        {/* 中央锻铁石板操作台 */}
        <div className="dock-center-deck">
          {/* 上排：勇者肖像、等级、攻击、防御、金币 */}
          <div className="dock-stats-strip">
            <div className="dock-hero-badge">
              <img src={spriteUrl('hero_down_0')} alt="勇者" className="dock-avatar" />
              <span className="dock-lv">Lv.{hero.level}</span>
            </div>
            <div className="dock-stat atk">
              <span>攻</span>
              <strong>{hero.atk}</strong>
            </div>
            <div className="dock-stat def">
              <span>防</span>
              <strong>{hero.def}</strong>
            </div>
            <div className="dock-stat gold">
              <span>金</span>
              <strong>{hero.gold}</strong>
            </div>
          </div>

          {/* 下排：暗黑2 经典腰带槽位（武器 / 盾牌 / 三色钥匙 / 圣物与灵杖） */}
          <div className="dock-belt-strip">
            <div className={`belt-slot equip tier-${hero.weaponTier}`} title={hero.weaponName}>
              {hero.weaponTier > 0 ? (
                <img src={spriteUrl(WEAPON_ICON[hero.weaponTier])} alt="" />
              ) : (
                <span className="belt-empty">拳</span>
              )}
            </div>
            <div className={`belt-slot equip tier-${hero.shieldTier}`} title={hero.shieldName}>
              {hero.shieldTier > 0 ? (
                <img src={spriteUrl(SHIELD_ICON[hero.shieldTier])} alt="" />
              ) : (
                <span className="belt-empty">盾</span>
              )}
            </div>

            <div className="belt-divider" />

            <div className="belt-slot key">
              <img src={spriteUrl('i_key_yellow')} alt="黄" />
              <em className="slot-cnt">{hero.keys.yellow}</em>
            </div>
            <div className="belt-slot key">
              <img src={spriteUrl('i_key_blue')} alt="蓝" />
              <em className="slot-cnt">{hero.keys.blue}</em>
            </div>
            <div className="belt-slot key">
              <img src={spriteUrl('i_key_red')} alt="红" />
              <em className="slot-cnt">{hero.keys.red}</em>
            </div>

            <div className="belt-divider" />

            <div className={`belt-slot relic ${hero.hasBook ? 'owned' : ''}`} title="圣光徽 [L]">
              <img src={spriteUrl('i_book')} alt="" />
              <em className="slot-kbd">L</em>
            </div>
            <div className={`belt-slot relic ${hero.hasFlyer ? 'owned' : ''}`} title="风之罗盘 [G]">
              <img src={spriteUrl('i_flyer')} alt="" />
              <em className="slot-kbd">G</em>
            </div>
            <div className={`belt-slot relic ${hero.hasCross ? 'owned' : ''}`} title="幸运十字架">
              <img src={spriteUrl('i_cross')} alt="" />
            </div>
            <div className={`belt-slot relic ${hero.hasHammer ? 'owned' : ''}`} title="星光神榔">
              <img src={spriteUrl('i_pickaxe')} alt="" />
            </div>

            {(hero.hasIceWand || hero.hasFireWand || hero.hasHeartWand) && (
              <>
                <div className="belt-divider" />
                <div className={`belt-slot relic ${hero.hasIceWand ? 'owned' : ''}`} title="冰之灵杖">
                  <img src={spriteUrl('i_wand_ice')} alt="" />
                </div>
                <div className={`belt-slot relic ${hero.hasFireWand ? 'owned' : ''}`} title="炎之灵杖">
                  <img src={spriteUrl('i_wand_fire')} alt="" />
                </div>
                <div className={`belt-slot relic ${hero.hasHeartWand ? 'owned' : ''}`} title="心之灵杖">
                  <img src={spriteUrl('i_wand_heart')} alt="" />
                </div>
              </>
            )}
          </div>
        </div>

        {/* 右侧深蓝秘法经验球 */}
        <div className="dock-orb-frame right">
          <div className="dock-orb-glass">
            <div className="dock-orb-fill exp" style={{ height: `${expOrbPct}%` }} />
            <div className="dock-orb-gloss" />
            <div className="dock-orb-readout">
              <span className="dock-orb-lbl">经验</span>
              <strong>{hero.exp}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 4. 右下角：极简游戏按键刻纹 */}
      <div className="hud-floating-keys">
        <span>Q/E 旋转</span>
        <span>G 跳层</span>
        <span className={canUndo ? '' : 'dim'}>Z 撤回</span>
        <span>F 存档</span>
        <span className={showDamageOverlay ? 'on' : 'dim'}>V 显伤</span>
        <span>O 设置</span>
        <span className={muted ? 'dim' : 'on'}>M {muted ? '静音' : '音效'}</span>
        <span>ESC 标题</span>
      </div>
    </div>
  );
};
