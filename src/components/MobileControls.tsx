import React, { useRef, useState } from 'react';
import {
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

const JOYSTICK_MAX_RADIUS = 38;
const JOYSTICK_DEADZONE = 10;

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

  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activeDirRef = useRef<Direction | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeDir, setActiveDir] = useState<Direction | null>(null);

  const updateJoystickFromPoint = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    // 摇杆圆头跟随拇指位移（限制在圆环半径内）
    const clamped = Math.min(dist, JOYSTICK_MAX_RADIUS);
    const ratio = dist > 0.001 ? clamped / dist : 0;
    setKnobOffset({ x: dx * ratio, y: dy * ratio });

    let nextDir: Direction | null = null;
    if (dist >= JOYSTICK_DEADZONE) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        nextDir = dx > 0 ? 'right' : 'left';
      } else {
        nextDir = dy > 0 ? 'down' : 'up';
      }
    }

    const prevDir = activeDirRef.current;
    if (nextDir !== prevDir) {
      if (prevDir) onDirRelease(prevDir);
      activeDirRef.current = nextDir;
      setActiveDir(nextDir);
      if (nextDir) onDirPress(nextDir);
    }
  };

  const resetJoystick = () => {
    activePointerIdRef.current = null;
    const prevDir = activeDirRef.current;
    if (prevDir) {
      onDirRelease(prevDir);
      activeDirRef.current = null;
    }
    setActiveDir(null);
    setKnobOffset({ x: 0, y: 0 });
  };

  const handlePadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateJoystickFromPoint(e.clientX, e.clientY);
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromPoint(e.clientX, e.clientY);
  };

  const handlePadPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetJoystick();
  };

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
              aria-label={muted ? '开启音效' : '静音'}
              onClick={onToggleMute}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button
              type="button"
              className="mobile-mini-icon-btn"
              aria-label="返回主菜单"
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
      </header>

      {/* 底部触控操控区（对话/战斗/弹窗时自动隐藏不遮挡） */}
      {!controlsHidden && (
        <div className="mobile-bottom-deck">
          {/* 左侧：主流手游一体化 360° 虚拟摇杆轮盘（全盘可点可滑、零死角、无缝换向） */}
          <div
            ref={padRef}
            className={`mobile-joystick-base ${activeDir ? `dir-${activeDir}` : ''}`}
            aria-label="方向轮盘"
            onPointerDown={handlePadPointerDown}
            onPointerMove={handlePadPointerMove}
            onPointerUp={handlePadPointerEnd}
            onPointerCancel={handlePadPointerEnd}
            onLostPointerCapture={resetJoystick}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span className={`joy-arrow up ${activeDir === 'up' ? 'active' : ''}`} aria-hidden="true">▲</span>
            <span className={`joy-arrow down ${activeDir === 'down' ? 'active' : ''}`} aria-hidden="true">▼</span>
            <span className={`joy-arrow left ${activeDir === 'left' ? 'active' : ''}`} aria-hidden="true">◀</span>
            <span className={`joy-arrow right ${activeDir === 'right' ? 'active' : ''}`} aria-hidden="true">▶</span>
            <div
              className={`mobile-joystick-knob ${activeDir ? 'active' : ''}`}
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
              }}
            />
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
