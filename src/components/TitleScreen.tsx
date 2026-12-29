import React, { useEffect, useMemo, useState } from 'react';
import { sound } from '../engine/sound';
import { resolveAssetUrl } from '../engine/spriteLoader';
import { Volume2, VolumeX } from 'lucide-react';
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

const EMBERS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${8 + ((i * 17) % 86)}%`,
  delay: `${(i * 0.42) % 6.5}s`,
  dur: `${6 + (i % 5) * 1.2}s`,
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
              meta: `${autoSave.currentFloor >= 27 ? `B${autoSave.currentFloor - 26}F` : `${autoSave.currentFloor}F`} · Lv.${autoSave.hero.level}`,
              action: onContinue,
            },
          ]
        : []),
      { id: 'new', label: '开始游戏', meta: '', action: onStartNew },
      { id: 'load', label: '读取存档', meta: '', action: onOpenLoad },
      { id: 'settings', label: '设置', meta: '', action: onOpenSettings },
    ],
    [autoSave, onContinue, onStartNew, onOpenLoad, onOpenSettings]
  );

  const [selected, setSelected] = useState(0);
  const [audioLocked, setAudioLocked] = useState(() => sound.isSuspended());

  useEffect(() => {
    return sound.onAudioStateChange((suspended) => {
      setAudioLocked(suspended);
    });
  }, []);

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
        sound.uiMove();
        setSelected((s) => (s - 1 + options.length) % options.length);
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        sound.uiMove();
        setSelected((s) => (s + 1) % options.length);
      } else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        sound.uiConfirm();
        options[selected]?.action();
      } else if (k === 'o') {
        e.preventDefault();
        sound.uiConfirm();
        onOpenSettings();
      } else if (k === 'm') {
        e.preventDefault();
        onToggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, options, selected, onOpenSettings, onToggleMute]);

  return (
    <div className="aaa-title-root">
      {/* 全屏手绘哥特魔塔主视觉插画 + 缓慢呼吸推镜 */}
      <div
        className="aaa-title-art"
        style={{ backgroundImage: `url('${resolveAssetUrl('/sprites/title_bg.jpg?v=1')}')` }}
      />
      <div className="aaa-title-scrim" />

      {/* 飘散火星粒子 */}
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

      {/* 左侧无框沉浸式主菜单排布 */}
      <div className="aaa-title-stage">
        <div className="aaa-logo-block">
          <div className="aaa-logo-kicker">TOWER OF THE SORCERER</div>
          <h1 className="aaa-logo-main">魔 塔</h1>
          <div className="aaa-logo-rule">
            <span className="aaa-rule-bar" />
            <span className="aaa-rule-gem">◆</span>
            <span className="aaa-rule-ver">v1.0 · HD-2D</span>
            <span className="aaa-rule-bar short" />
          </div>
        </div>

        <nav className="aaa-menu" aria-label="主菜单">
          {options.map((opt, idx) => {
            const active = idx === selected;
            return (
              <button
                key={opt.id}
                type="button"
                className={`aaa-menu-btn ${active ? 'active' : ''}`}
                onMouseEnter={() => {
                  if (selected !== idx) sound.uiMove();
                  setSelected(idx);
                }}
                onClick={() => {
                  sound.uiConfirm();
                  opt.action();
                }}
              >
                <span className="aaa-menu-gem">{active ? '◆' : ''}</span>
                <span className="aaa-menu-text">{opt.label}</span>
                {opt.meta && <span className="aaa-menu-meta">{opt.meta}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* 左下角极简音频开关（浏览器未解锁自动播放时轻提示，点击任意处 0ms 瞬时出声） */}
      <button type="button" className="aaa-mute-pill" onClick={onToggleMute}>
        {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        <span>{muted ? '已静音' : audioLocked ? '点击任意处开启音乐' : '音效开'}</span>
      </button>

      {/* 右下角极简操作提示 */}
      <div className="aaa-corner-hint">↑↓ / 鼠标选择 · Enter / 点击进入</div>
    </div>
  );
};
