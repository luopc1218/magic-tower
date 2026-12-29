import React, { useEffect, useState } from 'react';
import { sound } from '../engine/sound';
import { resolveAssetUrl } from '../engine/spriteLoader';
import { PROLOGUE_LINES_I18N, tr, UI, useLang } from '../engine/i18n';

interface OpeningPrologueProps {
  onComplete: () => void;
}

export const OpeningPrologue: React.FC<OpeningPrologueProps> = ({ onComplete }) => {
  const lang = useLang();
  const paragraphs = PROLOGUE_LINES_I18N[lang];
  const [visibleCount, setVisibleCount] = useState(1);
  const [fadingOut, setFadingOut] = useState(false);

  const finish = () => {
    if (fadingOut) return;
    sound.uiConfirm();
    setFadingOut(true);
    window.setTimeout(() => {
      onComplete();
    }, 220);
  };

  // 每 2.4 秒自动浮现下一段经典前情提要
  useEffect(() => {
    if (visibleCount >= paragraphs.length) return;
    const id = window.setTimeout(() => {
      sound.dialogue();
      setVisibleCount((c) => Math.min(paragraphs.length, c + 1));
    }, 2400);
    return () => window.clearTimeout(id);
  }, [visibleCount, paragraphs.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        e.preventDefault();
        finish();
      } else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        if (visibleCount < paragraphs.length) {
          sound.dialogue();
          setVisibleCount((c) => c + 1);
        } else {
          finish();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visibleCount, fadingOut, paragraphs.length]);

  const allShown = visibleCount >= paragraphs.length;

  return (
    <div
      className={`prologue-root ${fadingOut ? 'fading-out' : ''}`}
      onClick={() => {
        if (visibleCount < paragraphs.length) {
          sound.dialogue();
          setVisibleCount((c) => c + 1);
        } else {
          finish();
        }
      }}
    >
      <div
        className="prologue-bg"
        style={{ backgroundImage: `url('${resolveAssetUrl('/sprites/title_bg.jpg?v=1')}')` }}
      />
      <div className="prologue-vignette" />

      <div className="prologue-content">
        <div className="prologue-kicker">{tr(UI.prologueKicker, lang)}</div>
        <div className="prologue-lines">
          {paragraphs.map((text, idx) => (
            <p
              key={idx}
              className={`prologue-line ${idx < visibleCount ? 'shown' : ''}`}
            >
              {text}
            </p>
          ))}
        </div>

        <div className="prologue-prompt">
          <span className="pc-only">
            {allShown ? tr(UI.prologuePcDone, lang) : tr(UI.prologuePcNext, lang)}
          </span>
          <span className="mobile-only">
            {allShown ? tr(UI.prologueMobDone, lang) : tr(UI.prologueMobNext, lang)}
          </span>
        </div>
      </div>

      <button
        type="button"
        className="prologue-skip-btn"
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
      >
        {tr(UI.skip, lang)}<span className="pc-only"> (Esc)</span>
      </button>
    </div>
  );
};
