import React from 'react';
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
  const floorLabel = floor >= 27 ? `B${floor - 26}F` : `${floor}F`;

  const bindDir = (dir: Direction) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onDirPress(dir);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onDirRelease(dir);
    },
    onPointerCancel: () => onDirRelease(dir),
    onLostPointerCapture: () => onDirRelease(dir),
  });

  return (
    <div className="mobile-hud-layer">
      {/* 顶部紧凑双行状态栏 */}
      <header className="mobile-top-bar">
        <div className="mobile-top-row">
          <div className="mobile-floor-pill">
            <span className="mobile-floor-code">{floorLabel}</span>
            <span className="mobile-floor-name">{floorName}</span>
          </div>
          <div className="mobile-core-stats">
            <span className="mstat lv">Lv.{hero.level}</span>
            <span className="mstat hp">HP {hero.hp}</span>
            <span className="mstat atk">攻 {hero.atk}</span>
            <span className="mstat def">防 {hero.def}</span>
          </div>
          <button
            type="button"
            className="mobile-mini-icon-btn"
            aria-label="返回主菜单"
            onClick={onBackToTitle}
          >
            <Home size={14} />
          </button>
        </div>

        <div className="mobile-sub-row">
          <div className="mobile-res-group">
            <span className="mstat gold">金 {hero.gold}</span>
            <span className="mstat exp">经 {hero.exp}</span>
          </div>
          <div className="mobile-keys-group">
            <span className="mkey yellow">
              <img src={spriteUrl('i_key_yellow')} alt="黄钥匙" />
              {hero.keys.yellow}
            </span>
            <span className="mkey blue">
              <img src={spriteUrl('i_key_blue')} alt="蓝钥匙" />
              {hero.keys.blue}
            </span>
            <span className="mkey red">
              <img src={spriteUrl('i_key_red')} alt="红钥匙" />
              {hero.keys.red}
            </span>
          </div>
          <button
            type="button"
            className="mobile-mini-icon-btn"
            aria-label={muted ? '开启音效' : '静音'}
            onClick={onToggleMute}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>
      </header>

      {/* 底部触控操控区（对话/战斗/弹窗时自动隐藏不遮挡） */}
      {!controlsHidden && (
        <div className="mobile-bottom-deck">
          {/* 左侧：虚拟十字键（D-Pad） */}
          <div className="mobile-dpad" aria-label="方向控制">
            <button type="button" className="dpad-btn up" aria-label="上" {...bindDir('up')}>
              <ArrowUp size={22} />
            </button>
            <button type="button" className="dpad-btn left" aria-label="左" {...bindDir('left')}>
              <ArrowLeft size={22} />
            </button>
            <div className="dpad-center" aria-hidden="true">
              ◆
            </div>
            <button type="button" className="dpad-btn right" aria-label="右" {...bindDir('right')}>
              <ArrowRight size={22} />
            </button>
            <button type="button" className="dpad-btn down" aria-label="下" {...bindDir('down')}>
              <ArrowDown size={22} />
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
              <span>图鉴</span>
            </button>
            <button
              type="button"
              className={`mact-btn ${hero.hasFlyer ? 'unlocked' : 'locked'}`}
              onClick={onOpenFlyer}
            >
              <Compass size={16} />
              <span>跳层</span>
            </button>
            <button
              type="button"
              className={`mact-btn ${canUndo ? '' : 'locked'}`}
              disabled={!canUndo}
              onClick={onUndo}
            >
              <Undo2 size={16} />
              <span>撤回</span>
            </button>
            <button type="button" className="mact-btn" onClick={onRotateCamera}>
              <RotateCw size={16} />
              <span>视角</span>
            </button>
            <button type="button" className="mact-btn" onClick={onOpenSave}>
              <Save size={16} />
              <span>存档</span>
            </button>
            <button type="button" className="mact-btn" onClick={onOpenSettings}>
              <Settings size={16} />
              <span>设置</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
