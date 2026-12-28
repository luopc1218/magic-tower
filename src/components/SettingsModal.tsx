import React, { useEffect, useState } from 'react';
import { Settings, Volume2, Swords, Eye, Sparkles, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AudioProfile, GameSettings, GraphicsQuality } from '../engine/settings';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

const AUDIO_LABELS: Record<AudioProfile, string> = {
  remastered: '重制版',
  remixed: '改编版',
  original: '原版',
};
const AUDIO_ORDER: AudioProfile[] = ['remastered', 'remixed', 'original'];

const QUALITY_LABELS: Record<GraphicsQuality, string> = {
  high: '高',
  medium: '中',
  low: '低',
};
const QUALITY_ORDER: GraphicsQuality[] = ['high', 'medium', 'low'];

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onChange, onClose }) => {
  const [cursor, setCursor] = useState(0);
  const rowCount = 4;

  const adjustRow = (row: number, delta: 1 | -1) => {
    if (row === 0) {
      const idx = AUDIO_ORDER.indexOf(settings.audioProfile);
      const next = AUDIO_ORDER[(idx + delta + AUDIO_ORDER.length) % AUDIO_ORDER.length];
      onChange({ ...settings, audioProfile: next });
    } else if (row === 1) {
      onChange({ ...settings, skipBattle: !settings.skipBattle });
    } else if (row === 2) {
      onChange({ ...settings, showDamage: !settings.showDamage });
    } else if (row === 3) {
      const idx = QUALITY_ORDER.indexOf(settings.graphicsQuality);
      const next = QUALITY_ORDER[(idx + delta + QUALITY_ORDER.length) % QUALITY_ORDER.length];
      onChange({ ...settings, graphicsQuality: next });
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'o') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        e.stopPropagation();
        setCursor((c) => (c - 1 + rowCount) % rowCount);
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        e.stopPropagation();
        setCursor((c) => (c + 1) % rowCount);
      } else if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        e.stopPropagation();
        adjustRow(cursor, -1);
      } else if (k === 'arrowright' || k === 'd' || k === 'enter' || k === ' ') {
        e.preventDefault();
        e.stopPropagation();
        adjustRow(cursor, 1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [cursor, settings, onChange, onClose]);

  const rows = [
    {
      icon: Volume2,
      title: '音效与音乐',
      value: AUDIO_LABELS[settings.audioProfile],
      accent: settings.audioProfile === 'original' ? 'silver' : 'gold',
    },
    {
      icon: Swords,
      title: '跳过战斗',
      value: settings.skipBattle ? '开' : '关',
      accent: settings.skipBattle ? 'amber' : 'silver',
    },
    {
      icon: Eye,
      title: '显示战损',
      value: settings.showDamage ? '开' : '关',
      accent: settings.showDamage ? 'emerald' : 'muted',
    },
    {
      icon: Sparkles,
      title: '画质等级',
      value: QUALITY_LABELS[settings.graphicsQuality],
      accent: settings.graphicsQuality === 'high' ? 'gold' : settings.graphicsQuality === 'medium' ? 'amber' : 'emerald',
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            <Settings size={16} /> 设置
          </h3>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="关闭">
            <X size={15} />
          </button>
        </div>

        <div className="settings-list">
          {rows.map((row, idx) => {
            const Icon = row.icon;
            const active = idx === cursor;
            return (
              <div
                key={row.title}
                className={`settings-row ${active ? 'active' : ''}`}
                onMouseEnter={() => setCursor(idx)}
                onClick={() => adjustRow(idx, 1)}
              >
                <div className="settings-row-title">
                  <Icon size={15} />
                  <span>{row.title}</span>
                </div>
                <div className={`settings-row-val tone-${row.accent}`}>
                  <ChevronLeft
                    size={14}
                    className="settings-arrow"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustRow(idx, -1);
                    }}
                  />
                  <span>{row.value}</span>
                  <ChevronRight
                    size={14}
                    className="settings-arrow"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustRow(idx, 1);
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="modal-footer-hint">点击或 ←→ 切换 · Esc 返回</div>
      </div>
    </div>
  );
};
