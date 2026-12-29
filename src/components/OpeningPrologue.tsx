import React, { useEffect, useState } from 'react';
import { sound } from '../engine/sound';
import { resolveAssetUrl } from '../engine/spriteLoader';

interface OpeningPrologueProps {
  onComplete: () => void;
}

const PROLOGUE_PARAGRAPHS = [
  '很久很久以前，在被群山与迷雾环绕的王国边境，矗立着一座被诅咒的神秘高塔——魔塔。',
  '邪恶的魔王率领魔物军团袭击了王都，掳走了美丽的公主，将她囚禁于魔塔深处。',
  '国王悲痛万分，向全国降下诏令：“无论是谁，只要能闯入魔塔、击败魔王并救回公主，便可迎娶公主，并继承王国的王位。”',
  '无数英雄踏入高塔，却再也没有人归来。如今，又一位年轻的勇者孤身跨越黑湖石桥，推开了魔塔沉重的铁门……',
];

export const OpeningPrologue: React.FC<OpeningPrologueProps> = ({ onComplete }) => {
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
    if (visibleCount >= PROLOGUE_PARAGRAPHS.length) return;
    const id = window.setTimeout(() => {
      sound.dialogue();
      setVisibleCount((c) => Math.min(PROLOGUE_PARAGRAPHS.length, c + 1));
    }, 2400);
    return () => window.clearTimeout(id);
  }, [visibleCount]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        e.preventDefault();
        finish();
      } else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        if (visibleCount < PROLOGUE_PARAGRAPHS.length) {
          sound.dialogue();
          setVisibleCount((c) => c + 1);
        } else {
          finish();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visibleCount, fadingOut]);

  const allShown = visibleCount >= PROLOGUE_PARAGRAPHS.length;

  return (
    <div
      className={`prologue-root ${fadingOut ? 'fading-out' : ''}`}
      onClick={() => {
        if (visibleCount < PROLOGUE_PARAGRAPHS.length) {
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
        <div className="prologue-kicker">◆ 序 幕 ◆</div>
        <div className="prologue-lines">
          {PROLOGUE_PARAGRAPHS.map((text, idx) => (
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
            {allShown ? '按 Space / Enter 或点击踏入魔塔' : '按 Space / 点击继续'}
          </span>
          <span className="mobile-only">
            {allShown ? '点击屏幕踏入魔塔' : '点击屏幕继续'}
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
        跳过<span className="pc-only"> (Esc)</span>
      </button>
    </div>
  );
};
