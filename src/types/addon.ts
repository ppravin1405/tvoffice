export interface AddonItem {
  id: string;
  title: string;
  packageId: string;
  permissions: string[];
  screenshot: string | null;
  summary: string;
  author: string;
  testedOn: string;
}

export type ThemeId = 'pitch-black' | 'aurora' | 'six-columns';

export interface DockApp {
  id: string;
  name: string;
  subtitle: string;
  glow: string;
  accent: string;
  badge: string;
}

export type ScreensaverId =
  | 'wallpaper-clock'
  | 'floating-clock'
  | 'neon-dream'
  | 'koi-pond'
  | 'digital-rain'
  | 'flock';

export interface LauncherSettings {
  theme: ThemeId;
  showStats: boolean;
  dockSize: 4 | 6;
  dimLevel: number; // 0 to 0.7
  warmNight: boolean;
  homeWallpaper: boolean;
  screensaverApp: ScreensaverId;
  idleTimeoutSec: number; // 0 = off, otherwise seconds before launching screensaver
}

export type ActiveScreen =
  | null
  | { type: 'interactive'; id: string }
  | { type: 'addon-detail'; addon: AddonItem }
  | { type: 'inputs' }
  | { type: 'settings' }
  | { type: 'debloat' };
