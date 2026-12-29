import React, { useEffect, useState } from 'react';
import { Settings, Volume2, Eye, Sparkles, Globe, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AudioProfile, GameSettings, GraphicsQuality } from '../engine/settings';
import { LANGUAGE_LABELS, LANGUAGE_ORDER, tr, UI, useLang } from '../engine/i18n';
import { sound } from '../engine/sound';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

const AUDIO_ORDER: AudioProfile[] = ['remixed', 'original'];
const QUALITY_ORDER: GraphicsQuality[] = ['high', 'medium', 'low'];

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onChange, onClose }) => {
  const lang = useLang();
  const [cursor, setCursor] = useState(0);
  const rowCount = 4;

  const adjustRow = (row: number, delta: 1 | -1) => {
    if (row === 0) {
      const idx = AUDIO_ORDER.indexOf(settings.audioProfile);
      const next = AUDIO_ORDER[(idx + delta + AUDIO_ORDER.length) % AUDIO_ORDER.length];
      onChange({ ...settings, audioProfile: next });
    } else if (row === 1) {
      onChange({ ...settings, showDamage: !settings.showDamage });
    } else if (row === 2) {
      const idx = QUALITY_ORDER.indexOf(settings.graphicsQuality);
      const next = QUALITY_ORDER[(idx + delta + QUALITY_ORDER.length) % QUALITY_ORDER.length];
      onChange({ ...settings, graphicsQuality: next });
    } else if (row === 3) {
      const idx = LANGUAGE_ORDER.indexOf(settings.language);
      const next = LANGUAGE_ORDER[(idx + delta + LANGUAGE_ORDER.length) % LANGUAGE_ORDER.length];
      onChange({ ...settings, language: next });
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'o') {
        e.preventDefault();
        e.stopPropagation();
        sound.uiClose();
        onClose();
      } else if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        e.stopPropagation();
        sound.uiMove();
        setCursor((c) => (c - 1 + rowCount) % rowCount);
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        e.stopPropagation();
        sound.uiMove();
        setCursor((c) => (c + 1) % rowCount);
      } else if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        e.stopPropagation();
        sound.uiConfirm();
        adjustRow(cursor, -1);
      } else if (k === 'arrowright' || k === 'd' || k === 'enter' || k === ' ') {
        e.preventDefault();
        e.stopPropagation();
        sound.uiConfirm();
        adjustRow(cursor, 1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [cursor, settings, onChange, onClose]);

  const audioValue =
    settings.audioProfile === 'original' ? tr(UI.audioOriginal, lang) : tr(UI.audioRemixed, lang);
  const qualityValue =
    settings.graphicsQuality === 'high'
      ? tr(UI.qHigh, lang)
      : settings.graphicsQuality === 'medium'
        ? tr(UI.qMedium, lang)
        : tr(UI.qLow, lang);

  const rows = [
    {
      icon: Volume2,
      title: tr(UI.audioAndMusic, lang),
      value: audioValue,
      accent: settings.audioProfile === 'original' ? 'silver' : 'gold',
    },
    {
      icon: Eye,
      title: tr(UI.showDamage, lang),
      value: settings.showDamage ? tr(UI.on, lang) : tr(UI.off, lang),
      accent: settings.showDamage ? 'emerald' : 'muted',
    },
    {
      icon: Sparkles,
      title: tr(UI.graphicsQuality, lang),
      value: qualityValue,
      accent:
        settings.graphicsQuality === 'high'
          ? 'gold'
          : settings.graphicsQuality === 'medium'
            ? 'amber'
            : 'emerald',
    },
    {
      icon: Globe,
      title: tr(UI.language, lang),
      value: LANGUAGE_LABELS[settings.language],
      accent: 'gold',
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            <Settings size={16} /> {tr(UI.settings, lang)}
          </h3>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="settings-list">
          {rows.map((row, idx) => {
            const Icon = row.icon;
            const active = idx === cursor;
            return (
              <div
                key={idx}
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

        <div className="modal-footer-hint">
          <span className="pc-only">{tr(UI.settingsPcHint, lang)}</span>
          <span className="mobile-only">{tr(UI.settingsMobHint, lang)}</span>
        </div>
      </div>
    </div>
  );
};
