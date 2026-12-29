export type AudioProfile = 'remixed' | 'original';
export type GraphicsQuality = 'high' | 'medium' | 'low';
export type Language = 'zh' | 'en' | 'ja';

export interface GameSettings {
  audioProfile: AudioProfile;
  showDamage: boolean;
  graphicsQuality: GraphicsQuality;
  language: Language;
}

const SETTINGS_KEY = 'magic_tower_v112_settings_v3';

export function detectBrowserLanguage(): Language {
  if (typeof navigator === 'undefined') return 'zh';
  const raw = (navigator.language || 'zh').toLowerCase();
  if (raw.startsWith('ja')) return 'ja';
  if (raw.startsWith('zh')) return 'zh';
  return 'en';
}

export const DEFAULT_SETTINGS: GameSettings = {
  audioProfile: 'remixed',
  showDamage: true,
  graphicsQuality: 'high',
  language: detectBrowserLanguage(),
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, language: detectBrowserLanguage() };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawProfile = parsed.audioProfile ?? parsed.musicStyle;
    const audioProfile: AudioProfile =
      rawProfile === 'original' ? 'original' : 'remixed';
    const language: Language =
      parsed.language === 'zh' || parsed.language === 'en' || parsed.language === 'ja'
        ? parsed.language
        : detectBrowserLanguage();
    return {
      audioProfile,
      showDamage: typeof parsed.showDamage === 'boolean' ? parsed.showDamage : DEFAULT_SETTINGS.showDamage,
      graphicsQuality:
        parsed.graphicsQuality === 'high' ||
        parsed.graphicsQuality === 'medium' ||
        parsed.graphicsQuality === 'low'
          ? parsed.graphicsQuality
          : DEFAULT_SETTINGS.graphicsQuality,
      language,
    };
  } catch {
    return { ...DEFAULT_SETTINGS, language: detectBrowserLanguage() };
  }
}

export function saveSettings(s: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota errors
  }
}
