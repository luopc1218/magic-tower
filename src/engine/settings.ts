export type AudioProfile = 'remixed' | 'original';
export type GraphicsQuality = 'high' | 'medium' | 'low';

export interface GameSettings {
  audioProfile: AudioProfile;
  showDamage: boolean;
  graphicsQuality: GraphicsQuality;
}

const SETTINGS_KEY = 'magic_tower_v112_settings_v3';

export const DEFAULT_SETTINGS: GameSettings = {
  audioProfile: 'remixed',
  showDamage: true,
  graphicsQuality: 'high',
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawProfile = parsed.audioProfile ?? parsed.musicStyle;
    const audioProfile: AudioProfile =
      rawProfile === 'original' ? 'original' : 'remixed';
    return {
      audioProfile,
      showDamage: typeof parsed.showDamage === 'boolean' ? parsed.showDamage : DEFAULT_SETTINGS.showDamage,
      graphicsQuality:
        parsed.graphicsQuality === 'high' ||
        parsed.graphicsQuality === 'medium' ||
        parsed.graphicsQuality === 'low'
          ? parsed.graphicsQuality
          : DEFAULT_SETTINGS.graphicsQuality,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota errors
  }
}
