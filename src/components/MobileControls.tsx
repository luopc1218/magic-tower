import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Compass,
  Home,
  RotateCw,
  Save,
  Settings,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Direction, HeroState } from '../types/game';
import { spriteUrl } from '../engine/spriteLoader';
import { getFloorText, tr, UI, useLang } from '../engine/i18n';

interface MobileControlsProps {
  floor: number;
  floorName: string;
  hero: HeroState;
  canUndo: boolean;
  muted: boolean;
  controlsHidden: boolean;
  onDirPress: (dir: Direction) => void;
  onDirRelease: (dir: Direction) => void;
  onOpenBestiary: () => void;
  onOpenFlyer: () => void;
  onUndo: () => void;
  onRotateCamera: () => void;
  onOpenSave: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onBackToTitle: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  floor,
  floorName,
  hero,
  canUndo,
  muted,
  controlsHidden,
  onDirPress,
  onDirRelease,
  onOpenBestiary,
  onOpenFlyer,
  onUndo,
  onRotateCamera,
  onOpenSave,
  onOpenSettings,
  onToggleMute,
  onBackToTitle,
}) => {
  const lang = useLang();
  const floorMeta = getFloorText(floor, lang);
  const floorLabel = floorMeta.code;

  const activeDirRef = useRef<Direction | null>(null);
  const [pressedDir, setPressedDir] = useState<Direction | null>(null);

  const releaseAll = () => {
    const prev = activeDirRef.current;
    if (prev) {
      onDirRelease(prev);
      activeDirRef.current = null;
    }
    setPressedDir(null);
  };

  // 进入战斗/对话/弹窗导致十字键卸载前强制释放方向，彻底杜绝战斗后卡死！
  useEffect(() => {
    if (controlsHidden) {
      releaseAll();
    }
  }, [controlsHidden]);

  const bindDir = (dir: Direction) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      if (activeDirRef.current && activeDirRef.current !== dir) {
        onDirRelease(activeDirRef.current);
      }
      activeDirRef.current = dir;
      setPressedDir(dir);
      onDirPress(dir);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (activeDirRef.current === dir) {
        releaseAll();
      } else {
        onDirRelease(dir);
      }
    },
    onPointerCancel: () => releaseAll(),
    onLostPointerCapture: () => {
      if (activeDirRef.current === dir) releaseAll();
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="mobile-hud-layer">
      {/* 顶部紧凑状态栏（三行清晰分区，绝不挤占重叠） */}
      <header className="mobile-top-bar">
        <div className="mobile-top-row">
          <div className="mobile-floor-pill">
            <span className="mobile-floor-code">{floorLabel}</span>
            <span className="mobile-floor-name">{floorMeta.subtitle || floorMeta.name || floorName}</span>
          </div>
          <div className="mobile-top-right">
            <span className="mstat lv">Lv.{hero.level}</span>
            <button
              type="button"
              className="mobile-mini-icon-btn"
              aria-label={muted ? tr(UI.soundOn, lang) : tr(UI.muted, lang)}
              onClick={onToggleMute}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button
              type="button"
              className="mobile-mini-icon-btn"
              aria-label={tr(UI.hkTitle, lang)}
              onClick={onBackToTitle}
            >
              <Home size={14} />
            </button>
          </div>
        </div>

        <div className="mobile-stats-grid">
          <span className="mstat hp">{tr(UI.hpShort, lang)} {hero.hp}</span>
          <span className="mstat atk">{tr(UI.atk, lang)} {hero.atk}</span>
          <span className="mstat def">{tr(UI.def, lang)} {hero.def}</span>
          <span className="mstat gold">{tr(UI.gold, lang)} {hero.gold}</span>
          <span className="mstat exp">{tr(UI.exp, lang)} {hero.exp}</span>
        </div>

        <div className="mobile-keys-row">
          <span className="mkey yellow">
            <img src={spriteUrl('i_key_yellow')} alt="" />
            {hero.keys.yellow}
          </span>
          <span className="mkey blue">
            <img src={spriteUrl('i_key_blue')} alt="" />
            {hero.keys.blue}
          </span>
          <span className="mkey red">
            <img src={spriteUrl('i_key_red')} alt="" />
            {hero.keys.red}
          </span>
        </div>
      </header>

      {/* 底部触控操控区（对话/战斗/弹窗时自动隐藏不遮挡） */}
      {!controlsHidden && (
        <div className="mobile-bottom-deck">
          {/* 左侧：一体式掌机大热区精准十字键（52×52px 大按钮零缝隙，单步精准不误拐） */}
          <div className="mobile-dpad-pad" aria-label="D-Pad" onContextMenu={(e) => e.preventDefault()}>
            <button
              type="button"
              className={`dpad-arm up ${pressedDir === 'up' ? 'pressed' : ''}`}
              aria-label="Up"
              {...bindDir('up')}
            >
              <ArrowUp size={24} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              className={`dpad-arm left ${pressedDir === 'left' ? 'pressed' : ''}`}
              aria-label="Left"
              {...bindDir('left')}
            >
              <ArrowLeft size={24} strokeWidth={2.5} />
            </button>
            <div className="dpad-pivot" aria-hidden="true">
              <span className="dpad-pivot-dot" />
            </div>
            <button
              type="button"
              className={`dpad-arm right ${pressedDir === 'right' ? 'pressed' : ''}`}
              aria-label="Right"
              {...bindDir('right')}
            >
              <ArrowRight size={24} strokeWidth={2.5} />
            </button>
            <button
              type="button"
              className={`dpad-arm down ${pressedDir === 'down' ? 'pressed' : ''}`}
              aria-label="Down"
              {...bindDir('down')}
            >
              <ArrowDown size={24} strokeWidth={2.5} />
            </button>
          </div>

          {/* 右侧：快捷功能键网格 */}
          <div className="mobile-action-grid">
            <button
              type="button"
              className={`mact-btn ${hero.hasBook ? 'unlocked' : 'locked'}`}
              onClick={onOpenBestiary}
            >
              <BookOpen size={16} />
              <span>{tr(UI.hkBook, lang)}</span>
            </button>
            <button
              type="button"
              className={`mact-btn ${hero.hasFlyer ? 'unlocked' : 'locked'}`}
              onClick={onOpenFlyer}
            >
              <Compass size={16} />
              <span>{tr(UI.hkFly, lang)}</span>
            </button>
            <button
              type="button"
              className={`mact-btn ${canUndo ? '' : 'locked'}`}
              disabled={!canUndo}
              onClick={onUndo}
            >
              <Undo2 size={16} />
              <span>{tr(UI.hkUndo, lang)}</span>
            </button>
            <button type="button" className="mact-btn" onClick={onRotateCamera}>
              <RotateCw size={16} />
              <span>{tr(UI.mobCamera, lang)}</span>
            </button>
            <button type="button" className="mact-btn" onClick={onOpenSave}>
              <Save size={16} />
              <span>{tr(UI.hkSave, lang)}</span>
            </button>
            <button type="button" className="mact-btn" onClick={onOpenSettings}>
              <Settings size={16} />
              <span>{tr(UI.hkSettings, lang)}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
