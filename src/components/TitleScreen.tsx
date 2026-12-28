import React, { useEffect, useState } from 'react';
import { spriteUrl } from '../engine/spriteLoader';
import { Play, RotateCcw, FolderOpen, Volume2, VolumeX } from 'lucide-react';
import { GameSnapshot } from '../types/game';

interface TitleScreenProps {
  autoSave: GameSnapshot | null;
  muted: boolean;
  disabled: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenLoad: () => void;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  autoSave,
  muted,
  disabled,
  onStartNew,
  onContinue,
  onOpenLoad,
  onToggleMute,
}) => {
  const options = [
    ...(autoSave
      ? [{ id: 'continue', label: `继续冒险（${autoSave.currentFloor}F · Lv.${autoSave.hero.level}）`, icon: Play, action: onContinue }]
      : []),
    { id: 'new', label: '开始新冒险', icon: RotateCcw, action: onStartNew },
    { id: 'load', label: '读取存档', icon: FolderOpen, action: onOpenLoad },
  ];

  const [selected, setSelected] = useState(0);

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
      } else if (k === 'm') {
        e.preventDefault();
        onToggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, options, selected, onToggleMute]);

  return (
    <div className="title-screen">
      <div className="title-card">
        <div className="title-emblem-row">
          <img src={spriteUrl('npc_fairy')} alt="" className="title-sprite side" />
          <img src={spriteUrl('hero_down_0')} alt="勇者" className="title-sprite hero" />
          <img src={spriteUrl('m_nether_lord')} alt="" className="title-sprite side boss" />
        </div>

        <h1 className="title-logo">魔 塔</h1>
        <div className="title-version">V1.12 · HD-2D</div>

        <div className="title-menu">
          {options.map((opt, idx) => {
            const Icon = opt.icon;
            return (
              <div
                key={opt.id}
                className={`title-btn ${idx === selected ? 'primary' : ''}`}
              >
                <Icon size={16} />
                <span>{opt.label}</span>
              </div>
            );
          })}
        </div>

        <div className="title-footer">
          <div className="title-mute-btn">
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            <span>↑↓ 选择 · Enter 确认 · M {muted ? '开音' : '静音'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
