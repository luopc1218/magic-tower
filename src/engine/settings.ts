export type AudioProfile = 'remastered' | 'remixed' | 'original';
export type GraphicsQuality = 'high' | 'medium' | 'low';

export interface GameSettings {
  audioProfile: AudioProfile;
  skipBattle: boolean;
  showDamage: boolean;
  graphicsQuality: GraphicsQuality;
}

const SETTINGS_KEY = 'magic_tower_v112_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  audioProfile: 'remastered',
  skipBattle: false,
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
      rawProfile === 'remastered'
        ? 'remastered'
        : rawProfile === 'remixed' || rawProfile === 'rock' || rawProfile === 'symphony'
          ? 'remixed'
          : rawProfile === 'original'
            ? 'original'
            : DEFAULT_SETTINGS.audioProfile;
    return {
      audioProfile,
      skipBattle: typeof parsed.skipBattle === 'boolean' ? parsed.skipBattle : DEFAULT_SETTINGS.skipBattle,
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
