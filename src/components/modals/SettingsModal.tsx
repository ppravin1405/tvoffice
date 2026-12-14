import { useEffect, useRef } from 'react';
import { Image as ImageIcon, Moon, Play, Sliders, Sparkles, Sun, Upload, X } from 'lucide-react';
import type { LauncherSettings, ScreensaverId, ThemeId } from '../../types/addon';

interface SettingsModalProps {
  settings: LauncherSettings;
  onChange: (next: LauncherSettings) => void;
  onChangeWallpaper: (dataUrl: string | null) => void;
  onStartScreensaver: () => void;
  onClose: () => void;
}

const THEMES: { id: ThemeId; name: string; desc: string }[] = [
  { id: 'pitch-black', name: 'Pitch Black', desc: '4-app dock · subtle top-shelf ambient glow' },
  { id: 'aurora', name: 'Aurora', desc: 'Tinted emerald-indigo backdrop · frosted cards' },
  { id: 'six-columns', name: 'Six Columns', desc: '6-app dock · compact 6-column module grid' },
];

const SCREENSAVERS: { id: ScreensaverId; label: string }[] = [
  { id: 'wallpaper-clock', label: 'wallpaper.jpeg + Time' },
  { id: 'floating-clock', label: 'Floating Clock' },
  { id: 'neon-dream', label: 'Neon Dream' },
  { id: 'koi-pond', label: 'Koi Pond' },
  { id: 'digital-rain', label: 'Digital Rain' },
  { id: 'flock', label: 'Flock' },
];

const IDLE_OPTIONS: { sec: number; label: string }[] = [
  { sec: 0, label: 'Off' },
  { sec: 15, label: '15s' },
  { sec: 30, label: '30s' },
  { sec: 60, label: '1m' },
  { sec: 300, label: '5m' },
];

export function SettingsModal({
  settings,
  onChange,
  onChangeWallpaper,
  onStartScreensaver,
  onClose,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeWallpaper(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xl p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-label="Launcher Settings"
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-neutral-900/95 border border-white/15 p-6 sm:p-7 shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-white/80" />
            <h2 className="text-xl font-light text-white">Launcher & Add-on Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium text-white">
                <ImageIcon className="w-4 h-4 text-emerald-400" />
                <span>Home Wallpaper (wallpaper.jpeg)</span>
              </span>
              <button
                onClick={() => onChange({ ...settings, homeWallpaper: !settings.homeWallpaper })}
                className={`w-11 h-6 rounded-full transition relative ${
                  settings.homeWallpaper ? 'bg-emerald-500' : 'bg-white/20'
                }`}
                aria-pressed={settings.homeWallpaper}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    settings.homeWallpaper ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-white/55">Applies to both Home & Idle Screensaver</span>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
              <button
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-xs text-white"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload wallpaper.jpeg</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium text-white">
                <Sparkles className="w-4 h-4 text-sky-400" />
                <span>Idle Screensaver</span>
              </span>
              <button
                onClick={onStartScreensaver}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-black text-xs font-medium hover:bg-white/90 transition"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Start Now</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SCREENSAVERS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onChange({ ...settings, screensaverApp: s.id })}
                  className={`px-3 py-1.5 rounded-full text-xs transition ${
                    settings.screensaverApp === s.id
                      ? 'bg-sky-500 text-white font-medium'
                      : 'bg-white/10 text-white/70 hover:bg-white/15'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-white/60">Auto-start when idle</span>
              <div className="flex items-center gap-1">
                {IDLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.sec}
                    onClick={() => onChange({ ...settings, idleTimeoutSec: opt.sec })}
                    className={`px-2.5 py-1 rounded-full text-xs transition ${
                      settings.idleTimeoutSec === opt.sec
                        ? 'bg-white text-black font-medium'
                        : 'bg-white/10 text-white/65 hover:bg-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-white/50 mb-2.5">Theme Preset</p>
            <div className="space-y-2">
              {THEMES.map((t) => {
                const active = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() =>
                      onChange({
                        ...settings,
                        theme: t.id,
                        dockSize: t.id === 'six-columns' ? 6 : 4,
                      })
                    }
                    className={`w-full text-left px-4 py-3 rounded-2xl border transition ${
                      active
                        ? 'bg-white/15 border-white/30 text-white'
                        : 'bg-white/[0.04] border-transparent hover:bg-white/10 text-white/75'
                    }`}
                  >
                    <div className="text-sm font-medium">{t.name}</div>
                    <div className="text-xs text-white/50">{t.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10">
            <div>
              <div className="text-sm font-medium text-white">Show Stats Under Clock</div>
              <div className="text-xs text-white/50">Displays live CPU cores, memory & storage on Home</div>
            </div>
            <button
              onClick={() => onChange({ ...settings, showStats: !settings.showStats })}
              className={`w-11 h-6 rounded-full transition relative ${
                settings.showStats ? 'bg-emerald-500' : 'bg-white/20'
              }`}
              aria-pressed={settings.showStats}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                  settings.showStats ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium text-white">
                <Sun className="w-4 h-4 text-amber-300" />
                <span>Brightness Dimmer</span>
              </span>
              <span className="text-xs font-mono text-white/60">
                {Math.round((1 - settings.dimLevel) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.65}
              step={0.05}
              value={settings.dimLevel}
              onChange={(e) => onChange({ ...settings, dimLevel: parseFloat(e.target.value) })}
              className="w-full accent-amber-400"
            />
            <div className="flex items-center justify-between pt-1">
              <span className="flex items-center gap-2 text-sm text-white/85">
                <Moon className="w-4 h-4 text-amber-300" />
                <span>Warm Night Filter</span>
              </span>
              <button
                onClick={() => onChange({ ...settings, warmNight: !settings.warmNight })}
                className={`w-11 h-6 rounded-full transition relative ${
                  settings.warmNight ? 'bg-amber-500' : 'bg-white/20'
                }`}
                aria-pressed={settings.warmNight}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    settings.warmNight ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
