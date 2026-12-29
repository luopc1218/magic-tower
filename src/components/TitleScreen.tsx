import React, { useEffect, useMemo, useState } from 'react';
import { sound } from '../engine/sound';
import { resolveAssetUrl } from '../engine/spriteLoader';
import { Volume2, VolumeX, Globe } from 'lucide-react';
import { GameSnapshot } from '../types/game';
import { GameSettings } from '../engine/settings';
import { LANGUAGE_LABELS, tr, UI, useLang } from '../engine/i18n';

interface TitleScreenProps {
  autoSave: GameSnapshot | null;
  settings: GameSettings;
  muted: boolean;
  entered: boolean;
  disabled: boolean;
  onEnterTitle: () => void;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenLoad: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onCycleLanguage: () => void;
}

const EMBERS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${8 + ((i * 17) % 86)}%`,
  delay: `${(i * 0.42) % 6.5}s`,
  dur: `${6 + (i % 5) * 1.2}s`,
  size: `${2 + (i % 3)}px`,
  warm: i % 3 !== 0,
}));

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab']);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  autoSave,
  muted,
  entered,
  disabled,
  onEnterTitle,
  onStartNew,
  onContinue,
  onOpenLoad,
  onOpenSettings,
  onToggleMute,
  onCycleLanguage,
}) => {
  const lang = useLang();
  const options = useMemo(
    () => [
      ...(autoSave
        ? [
            {
              id: 'continue',
              label: tr(UI.continueAdventure, lang),
              meta: `${autoSave.currentFloor >= 27 ? `B${autoSave.currentFloor - 26}F` : `${autoSave.currentFloor}F`} · Lv.${autoSave.hero.level}`,
              action: onContinue,
            },
          ]
        : []),
      { id: 'new', label: tr(UI.startNew, lang), meta: '', action: onStartNew },
      { id: 'load', label: tr(UI.loadSave, lang), meta: '', action: onOpenLoad },
      { id: 'settings', label: tr(UI.settings, lang), meta: '', action: onOpenSettings },
    ],
    [autoSave, lang, onContinue, onStartNew, onOpenLoad, onOpenSettings]
  );

  const [selected, setSelected] = useState(0);
  const [bootReady, setBootReady] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return (
      Boolean((window as unknown as { __BOOT_READY__?: boolean }).__BOOT_READY__) ||
      !document.getElementById('boot-splash')
    );
  });

  useEffect(() => {
    if (bootReady) return;
    const onReady = () => setBootReady(true);
    window.addEventListener('mt:boot-ready', onReady, { once: true });
    return () => window.removeEventListener('mt:boot-ready', onReady);
  }, [bootReady]);

  useEffect(() => {
    if (selected >= options.length) {
      setSelected(0);
    }
  }, [options.length, selected]);

  // 阶段一：加载完成后「按任意键或点击继续」封面，任意交互同步解锁音频并展开主菜单
  useEffect(() => {
    if (entered || !bootReady || disabled) return;
    const triggerEnter = () => {
      onEnterTitle();
    };
    const onKey = (e: KeyboardEvent) => {
      if (MODIFIER_KEYS.has(e.key)) return;
      e.preventDefault();
      triggerEnter();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [entered, bootReady, disabled, onEnterTitle]);

  // 阶段二：主菜单键盘导航
  useEffect(() => {
    if (!entered || disabled) return;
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
  }, [entered, disabled, options, selected, onOpenSettings, onToggleMute]);

  return (
    <div
      className={`aaa-title-root ${entered ? 'is-menu' : 'is-press-any'}`}
      onClick={!entered && bootReady ? onEnterTitle : undefined}
    >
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

      {!entered ? (
        /* 单机风格 Press Any Key 标题封面 */
        <div className="aaa-press-stage">
          <div className="aaa-logo-block aaa-press-logo">
            <div className="aaa-logo-kicker">TOWER OF THE SORCERER</div>
            <h1 className="aaa-logo-main">{tr(UI.gameTitle, lang)}</h1>
            <div className="aaa-logo-rule aaa-press-rule">
              <span className="aaa-rule-bar" />
              <span className="aaa-rule-gem">◆</span>
              <span className="aaa-rule-ver">{tr(UI.versionBadge, lang)}</span>
              <span className="aaa-rule-gem">◆</span>
              <span className="aaa-rule-bar" />
            </div>
          </div>

          <div className="aaa-press-prompt" role="button" tabIndex={0}>
            <span className="aaa-press-cn pc-only">{tr(UI.pressAnyPc, lang)}</span>
            <span className="aaa-press-cn mobile-only">{tr(UI.pressAnyMobile, lang)}</span>
            <span className="aaa-press-en pc-only">PRESS ANY KEY OR CLICK TO CONTINUE</span>
            <span className="aaa-press-en mobile-only">TAP SCREEN TO CONTINUE</span>
          </div>
        </div>
      ) : (
        <>
          {/* 左侧无框沉浸式主菜单排布 */}
          <div className="aaa-title-stage aaa-menu-reveal">
            <div className="aaa-logo-block">
              <div className="aaa-logo-kicker">TOWER OF THE SORCERER</div>
              <h1 className="aaa-logo-main">{tr(UI.gameTitle, lang)}</h1>
              <div className="aaa-logo-rule">
                <span className="aaa-rule-bar" />
                <span className="aaa-rule-gem">◆</span>
                <span className="aaa-rule-ver">{tr(UI.versionBadge, lang)}</span>
                <span className="aaa-rule-bar short" />
              </div>
            </div>

            <nav className="aaa-menu" aria-label="Main Menu">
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

          {/* 左下角极简音频与语言快捷开关 */}
          <div className="aaa-bottom-pills">
            <button type="button" className="aaa-mute-pill" onClick={onToggleMute}>
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              <span>{muted ? tr(UI.muted, lang) : tr(UI.soundOn, lang)}</span>
            </button>
            <button
              type="button"
              className="aaa-mute-pill"
              onClick={() => {
                sound.uiConfirm();
                onCycleLanguage();
              }}
            >
              <Globe size={14} />
              <span>{LANGUAGE_LABELS[lang]}</span>
            </button>
          </div>

          {/* 右下角极简操作提示 */}
          <div className="aaa-corner-hint">{tr(UI.titleCornerHint, lang)}</div>
        </>
      )}
    </div>
  );
};
