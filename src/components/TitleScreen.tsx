import React, { useEffect, useMemo, useState } from 'react';
import { spriteUrl } from '../engine/spriteLoader';
import { Play, RotateCcw, FolderOpen, Settings, Volume2, VolumeX } from 'lucide-react';
import { GameSnapshot } from '../types/game';
import { GameSettings } from '../engine/settings';

interface TitleScreenProps {
  autoSave: GameSnapshot | null;
  settings: GameSettings;
  muted: boolean;
  disabled: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenLoad: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

const EMBERS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${6 + ((i * 19) % 88)}%`,
  delay: `${(i * 0.45) % 6}s`,
  dur: `${5.5 + (i % 5) * 1.1}s`,
  size: `${2 + (i % 3)}px`,
  warm: i % 3 !== 0,
}));

export const TitleScreen: React.FC<TitleScreenProps> = ({
  autoSave,
  muted,
  disabled,
  onStartNew,
  onContinue,
  onOpenLoad,
  onOpenSettings,
  onToggleMute,
}) => {
  const options = useMemo(
    () => [
      ...(autoSave
        ? [
            {
              id: 'continue',
              label: '继续冒险',
              meta: `${autoSave.currentFloor === 0 ? '0F' : autoSave.currentFloor === 24 ? 'B1' : `${autoSave.currentFloor}F`} · Lv.${autoSave.hero.level}`,
              icon: Play,
              action: onContinue,
            },
          ]
        : []),
      { id: 'new', label: '开始游戏', meta: '', icon: RotateCcw, action: onStartNew },
      { id: 'load', label: '读取存档', meta: '', icon: FolderOpen, action: onOpenLoad },
      { id: 'settings', label: '设置', meta: '', icon: Settings, action: onOpenSettings },
    ],
    [autoSave, onContinue, onStartNew, onOpenLoad, onOpenSettings]
  );

  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (selected >= options.length) {
      setSelected(0);
    }
  }, [options.length, selected]);

  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        setSelected((s) => (s - 1 + options.length) % options.length);
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        setSelected((s) => (s + 1) % options.length);
      } else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        options[selected]?.action();
      } else if (k === 'o') {
        e.preventDefault();
        onOpenSettings();
      } else if (k === 'm') {
        e.preventDefault();
        onToggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, options, selected, onOpenSettings, onToggleMute]);

  const wTier = autoSave ? Math.max(0, Math.min(5, autoSave.hero.weaponTier ?? 0)) : 2;
  const sTier = autoSave ? Math.max(0, Math.min(5, autoSave.hero.shieldTier ?? 0)) : 2;
  const heroPreviewKey = `hero_eq/w${wTier}_s${sTier}_down_0`;

  return (
    <div className="gothic-title-root">
      <div className="gothic-title-bg" />
      <div className="gothic-title-arch" />
      <div className="gothic-embers" aria-hidden="true">
        {EMBERS.map((em) => (
          <span
            key={em.id}
            className={`gothic-ember ${em.warm ? 'warm' : 'gold'}`}
            style={{
              left: em.left,
              width: em.size,
              height: em.size,
              animationDelay: em.delay,
              animationDuration: em.dur,
            }}
          />
        ))}
      </div>

      <div className="gothic-title-panel">
        <div className="gothic-corner tl" />
        <div className="gothic-corner tr" />
        <div className="gothic-corner bl" />
        <div className="gothic-corner br" />

        <div className="gothic-diorama">
          <div className="gothic-diorama-glow" />
          <img src={spriteUrl('npc_fairy')} alt="" className="gothic-sprite fairy" />
          <img src={spriteUrl(heroPreviewKey)} alt="勇者" className="gothic-sprite hero" />
          <img src={spriteUrl('m_nether_lord')} alt="" className="gothic-sprite boss" />
          <div className="gothic-plinth" />
        </div>

        <div className="gothic-logo-wrap">
          <h1 className="gothic-logo">魔 塔</h1>
          <div className="gothic-ornament">
            <span className="orn-line" />
            <span className="orn-diamond">◆</span>
            <span className="orn-sub">V1.12 · HD-2D</span>
            <span className="orn-diamond">◆</span>
            <span className="orn-line" />
          </div>
        </div>

        <div className="gothic-menu">
          {options.map((opt, idx) => {
            const Icon = opt.icon;
            const active = idx === selected;
            return (
              <button
                key={opt.id}
                type="button"
                className={`gothic-menu-item ${active ? 'active' : ''}`}
                onMouseEnter={() => setSelected(idx)}
                onClick={opt.action}
              >
                <span className="gothic-cursor">{active ? '▶' : ''}</span>
                <Icon size={16} className="gothic-menu-icon" />
                <span className="gothic-menu-label">{opt.label}</span>
                {opt.meta && <span className="gothic-menu-meta">{opt.meta}</span>}
              </button>
            );
          })}
        </div>

        <div className="gothic-footer">
          <div className="gothic-footer-keys">
            <button type="button" className="gothic-mute-toggle" onClick={onToggleMute}>
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
              <span>{muted ? '已静音' : '音效开'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
