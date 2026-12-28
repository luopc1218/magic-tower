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
  const logListRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = logListRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [logs]);

  return (
    <aside className="status-panel">
      <div className="gothic-box hud-floor">
        <span className="hud-floor-num">{floorLabel}</span>
        <span className="hud-floor-name">{floor === 0 ? '魔塔入口' : floorName}</span>
      </div>

      <div className="gothic-box">
        <div className="hero-header">
          <div className="hero-identity">
            <img src={spriteUrl('hero_down_0')} alt="勇者" className="hero-avatar" />
            <div>
              <div className="hero-title">勇者</div>
              <div className="hero-steps-sub">
                步数 {steps} · {timeStr}
              </div>
            </div>
          </div>
          <span className="hero-lv">等级 {hero.level}</span>
        </div>

        <div className="stat-grid">
          <div className="stat-row hp">
            <span className="stat-label">生命</span>
            <span className="stat-val">{hero.hp}</span>
          </div>
          <div className="stat-row atk">
            <span className="stat-label">攻击</span>
            <span className="stat-val">{hero.atk}</span>
          </div>
          <div className="stat-row def">
            <span className="stat-label">防御</span>
            <span className="stat-val">{hero.def}</span>
          </div>
          <div className="stat-row gold">
            <span className="stat-label">金币</span>
            <span className="stat-val">{hero.gold}</span>
          </div>
          <div className="stat-row exp">
            <span className="stat-label">经验</span>
            <span className="stat-val">{hero.exp}</span>
          </div>
        </div>

        <div className="equip-strip">
          <div className="equip-item">
            {hero.weaponTier > 0 ? (
              <img src={spriteUrl(WEAPON_ICON[hero.weaponTier])} alt="" className="hud-px-icon" />
            ) : (
              <span className="equip-empty-mark">拳</span>
            )}
            <span>{hero.weaponName}</span>
          </div>
          <div className="equip-item">
            {hero.shieldTier > 0 ? (
              <img src={spriteUrl(SHIELD_ICON[hero.shieldTier])} alt="" className="hud-px-icon" />
            ) : (
              <span className="equip-empty-mark">无</span>
            )}
            <span>{hero.shieldName}</span>
          </div>
        </div>
      </div>

      <div className="gothic-box keys-row">
        <div className="key-cell yellow">
          <img src={spriteUrl('i_key_yellow')} alt="黄钥匙" className="hud-px-icon" />
          <span className="key-num">{hero.keys.yellow}</span>
        </div>
        <div className="key-cell blue">
          <img src={spriteUrl('i_key_blue')} alt="蓝钥匙" className="hud-px-icon" />
          <span className="key-num">{hero.keys.blue}</span>
        </div>
        <div className="key-cell red">
          <img src={spriteUrl('i_key_red')} alt="红钥匙" className="hud-px-icon" />
          <span className="key-num">{hero.keys.red}</span>
        </div>
      </div>

      <div className="gothic-box">
        <div className="relic-grid">
          <div className={`relic-chip ${hero.hasBook ? 'owned' : ''}`}>
            <img src={spriteUrl('i_book')} alt="" className="hud-px-icon sm" />
            <span>圣光徽 [L]</span>
          </div>
          <div className={`relic-chip ${hero.hasFlyer ? 'owned' : ''}`}>
            <img src={spriteUrl('i_flyer')} alt="" className="hud-px-icon sm" />
            <span>罗盘 [G]</span>
          </div>
          <div className={`relic-chip ${hero.hasCross ? 'owned' : ''}`}>
            <img src={spriteUrl('i_cross')} alt="" className="hud-px-icon sm" />
            <span>十字架</span>
          </div>
          <div className={`relic-chip ${hero.hasHammer ? 'owned' : ''}`}>
            <img src={spriteUrl('i_pickaxe')} alt="" className="hud-px-icon sm" />
            <span>星光神榔</span>
          </div>
        </div>

        {(hero.hasIceWand || hero.hasFireWand || hero.hasHeartWand) && (
          <div className="wand-row">
            <span className={hero.hasIceWand ? 'owned ice' : ''}>
              <img src={spriteUrl('i_wand_ice')} alt="" className="hud-px-icon sm" /> 冰
            </span>
            <span className={hero.hasFireWand ? 'owned fire' : ''}>
              <img src={spriteUrl('i_wand_fire')} alt="" className="hud-px-icon sm" /> 炎
            </span>
            <span className={hero.hasHeartWand ? 'owned heart' : ''}>
              <img src={spriteUrl('i_wand_heart')} alt="" className="hud-px-icon sm" /> 心
            </span>
          </div>
        )}
      </div>

      <div className="gothic-box hud-keys-help">
        <span className={canUndo ? '' : 'dim'}>Z 撤回</span>
        <span>Q 存读档</span>
        <span className={showDamageOverlay ? 'on' : 'dim'}>V 显伤</span>
        <span className={muted ? 'dim' : 'on'}>M {muted ? '静音' : '音效'}</span>
        <span>ESC 标题</span>
      </div>

      <div className="gothic-box hud-log-box">
        <div className="hud-log-title">行动纪事</div>
        <div className="hud-log-list" ref={logListRef}>
          {logs.map((entry) => (
            <div key={entry.id} className={`hud-log-item kind-${entry.kind}`}>
              <span className="hud-log-fl">
                {entry.floor === 0 ? '0F' : entry.floor === 24 ? 'B1' : `${entry.floor}F`}
              </span>
              <span className="hud-log-txt">{entry.text}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
