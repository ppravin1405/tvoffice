import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calendar,
  Clock,
  Film,
  Fish,
  Grid,
  Monitor,
  Music,
  Play,
  Search,
  Settings,
  Shield,
  Sparkles,
  Terminal,
  Tv,
  Wifi,
} from 'lucide-react';
import addonsRaw from './data/addons.json';
import type { ActiveScreen, AddonItem, DockApp, LauncherSettings } from './types/addon';
import { FloatingClockCanvas } from './components/screensavers/FloatingClockCanvas';
import { FlockCanvas } from './components/screensavers/FlockCanvas';
import { DigitalRainCanvas } from './components/screensavers/DigitalRainCanvas';
import { NeonDreamCanvas } from './components/screensavers/NeonDreamCanvas';
import { KoiPondCanvas } from './components/screensavers/KoiPondCanvas';
import { WallpaperClockScreensaver } from './components/screensavers/WallpaperClockScreensaver';
import { CapacityStatsModal } from './components/cards/CapacityStatsModal';
import { LunarCalendarsModal } from './components/cards/LunarCalendarsModal';
import { AddonDetailModal } from './components/modals/AddonDetailModal';
import { InputsModal } from './components/modals/InputsModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { DebloatGuideModal } from './components/modals/DebloatGuideModal';

const ADDONS = addonsRaw as AddonItem[];

const INTERACTIVE_IDS = new Set([
  'floating-clock',
  'flock',
  'digital-rain',
  'neon-dream',
  'koi-pond',
  'capacity-stats',
  'jewish-calendar',
  'hindu-calendar',
  'hindi-panchang',
  'nepali-calendar',
  'lich-van-nien',
]);

const DOCK_APPS: DockApp[] = [
  {
    id: 'netflix',
    name: 'Cinema',
    subtitle: '4K HDR · Zero sponsored rows',
    glow: 'rgba(229, 9, 20, 0.34)',
    accent: 'from-red-600/80 to-rose-950/90',
    badge: 'Streaming',
  },
  {
    id: 'youtube',
    name: 'SmartTube',
    subtitle: 'Ad-free video · Subscriptions',
    glow: 'rgba(239, 68, 68, 0.28)',
    accent: 'from-rose-500/80 to-neutral-900/95',
    badge: 'Video',
  },
  {
    id: 'plex',
    name: 'Local Media',
    subtitle: 'LAN library · Direct play',
    glow: 'rgba(245, 158, 11, 0.3)',
    accent: 'from-amber-500/80 to-stone-950/95',
    badge: 'Media Server',
  },
  {
    id: 'music',
    name: 'Music',
    subtitle: 'Lossless audio · AirPlay ready',
    glow: 'rgba(16, 185, 129, 0.28)',
    accent: 'from-emerald-500/80 to-neutral-950/95',
    badge: 'Audio',
  },
  {
    id: 'kodi',
    name: 'Player',
    subtitle: 'Home theater · Hardware decode',
    glow: 'rgba(56, 189, 248, 0.3)',
    accent: 'from-sky-500/80 to-slate-950/95',
    badge: 'HTPC',
  },
  {
    id: 'jellyfin',
    name: 'Jellyfin',
    subtitle: 'Self-hosted media · No telemetry',
    glow: 'rgba(168, 85, 247, 0.3)',
    accent: 'from-violet-500/80 to-neutral-950/95',
    badge: 'Self-Hosted',
  },
];

const DEFAULT_WALLPAPER_URL = '/assets/aistudio/logo_0321e139.png';

const DEFAULT_SETTINGS: LauncherSettings = {
  theme: 'pitch-black',
  showStats: true,
  dockSize: 4,
  dimLevel: 0,
  warmNight: false,
  homeWallpaper: true,
  screensaverApp: 'wallpaper-clock',
  idleTimeoutSec: 30,
};

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function addonGlow(id: string): string {
  if (id === 'digital-rain') return 'rgba(0, 255, 65, 0.22)';
  if (id === 'neon-dream') return 'rgba(255, 42, 109, 0.28)';
  if (id === 'koi-pond') return 'rgba(20, 184, 166, 0.28)';
  if (id === 'floating-clock') return 'rgba(99, 102, 241, 0.28)';
  if (id === 'flock') return 'rgba(125, 211, 252, 0.25)';
  if (id.includes('calendar') || id.includes('panchang') || id === 'lich-van-nien') {
    return 'rgba(245, 158, 11, 0.25)';
  }
  return 'rgba(59, 130, 246, 0.24)';
}

function addonIcon(id: string) {
  if (id === 'floating-clock') return <Clock className="w-4 h-4" />;
  if (id === 'digital-rain' || id === 'neon-dream') return <Sparkles className="w-4 h-4" />;
  if (id === 'koi-pond') return <Fish className="w-4 h-4" />;
  if (id === 'capacity-stats') return <Activity className="w-4 h-4" />;
  if (id.includes('calendar') || id.includes('panchang') || id === 'lich-van-nien') {
    return <Calendar className="w-4 h-4" />;
  }
  return <Grid className="w-4 h-4" />;
}

export function App() {
  const [now, setNow] = useState(() => new Date());
  const [settings, setSettings] = useState<LauncherSettings>(() => {
    try {
      const saved = localStorage.getItem('cleanyourtv_settings');
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [activeInput, setActiveInput] = useState('home');
  const [viewFilter, setViewFilter] = useState<'interactive' | 'all' | 'offline'>('interactive');
  const [search, setSearch] = useState('');
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [focusedDock, setFocusedDock] = useState<DockApp | null>(DOCK_APPS[0]);
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [wallpaperUrl, setWallpaperUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('cleanyourtv_wallpaper') || DEFAULT_WALLPAPER_URL;
    } catch {
      return DEFAULT_WALLPAPER_URL;
    }
  });

  const handleChangeWallpaper = (dataUrl: string | null) => {
    const next = dataUrl || DEFAULT_WALLPAPER_URL;
    setWallpaperUrl(next);
    try {
      if (dataUrl) localStorage.setItem('cleanyourtv_wallpaper', dataUrl);
      else localStorage.removeItem('cleanyourtv_wallpaper');
    } catch {
      // ignore quota errors
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('cleanyourtv_settings', JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    if (activeScreen !== null || settings.idleTimeoutSec <= 0) return;
    let timer = 0;
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setActiveScreen({ type: 'interactive', id: settings.screensaverApp });
      }, settings.idleTimeoutSec * 1000);
    };
    reset();
    const events: (keyof WindowEventMap)[] = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel'];
    for (const ev of events) window.addEventListener(ev, reset, { passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const ev of events) window.removeEventListener(ev, reset);
    };
  }, [activeScreen, settings.idleTimeoutSec, settings.screensaverApp]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const visibleAddons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ADDONS.filter((a) => {
      if (viewFilter === 'interactive' && !INTERACTIVE_IDS.has(a.id)) return false;
      if (viewFilter === 'offline' && a.permissions.length > 0) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.packageId.toLowerCase().includes(q)
      );
    });
  }, [viewFilter, search]);

  useEffect(() => {
    setFocusedIndex(0);
  }, [viewFilter, search]);

  const cols = settings.theme === 'six-columns' ? 6 : 4;

  useEffect(() => {
    if (activeScreen !== null) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (visibleAddons.length === 0) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setFocusedDock(null);
        setFocusedIndex((i) => Math.min(visibleAddons.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setFocusedDock(null);
        setFocusedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedDock(null);
        setFocusedIndex((i) => Math.min(visibleAddons.length - 1, i + cols));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedDock(null);
        setFocusedIndex((i) => Math.max(0, i - cols));
      } else if (e.key === 'Enter') {
        const item = visibleAddons[focusedIndex];
        if (!item) return;
        e.preventDefault();
        if (INTERACTIVE_IDS.has(item.id)) {
          setActiveScreen({ type: 'interactive', id: item.id });
        } else {
          setActiveScreen({ type: 'addon-detail', addon: item });
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeScreen, visibleAddons, focusedIndex, cols]);

  const focusedAddon = !focusedDock ? visibleAddons[focusedIndex] ?? null : null;
  const ambientGlow = focusedDock
    ? focusedDock.glow
    : focusedAddon
    ? addonGlow(focusedAddon.id)
    : 'rgba(59, 130, 246, 0.24)';

  const dockApps = DOCK_APPS.slice(0, settings.dockSize);
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const dateStr = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  const navAny = navigator as Navigator & { deviceMemory?: number };

  const renderDockIcon = (id: string) => {
    if (id === 'netflix') return <Film className="w-7 h-7 text-white" />;
    if (id === 'youtube') return <Play className="w-7 h-7 text-white fill-white/90" />;
    if (id === 'music') return <Music className="w-7 h-7 text-white" />;
    return <Tv className="w-7 h-7 text-white" />;
  };

  const launchAddon = (addon: AddonItem) => {
    if (INTERACTIVE_IDS.has(addon.id)) {
      setActiveScreen({ type: 'interactive', id: addon.id });
    } else {
      setActiveScreen({ type: 'addon-detail', addon });
    }
  };

  return (
    <div
      className={`min-h-screen relative text-white transition-colors duration-500 ${
        settings.theme === 'aurora'
          ? 'bg-gradient-to-b from-[#07111e] via-[#060913] to-black'
          : 'bg-black'
      }`}
    >
      {/* Home Screen Wallpaper */}
      {settings.homeWallpaper && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <img
            src={wallpaperUrl}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover opacity-35 transition-opacity duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/65 to-black/90" />
        </div>
      )}

      {/* Dynamic top-shelf ambient glow */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px] transition-all duration-700"
        style={{
          background: `radial-gradient(ellipse 75% 60% at 50% 0%, ${ambientGlow}, transparent 75%)`,
        }}
      />

      {/* Main TV Launcher Shell */}
      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-10 pt-6 pb-20">
        {/* Header Bar: Greeting + Clock + Three Frosted Action Buttons */}
        <header className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs uppercase tracking-[0.22em] text-white/50 font-medium">
                {getGreeting(now.getHours())} · CleanYourTV
              </span>
            </div>
            <div className="flex items-baseline gap-4 mt-1">
              <span className="text-5xl sm:text-6xl font-extralight tracking-tight tabular-nums">
                {timeStr}
              </span>
              <span className="text-sm sm:text-base font-light text-white/65">{dateStr}</span>
            </div>
            {settings.showStats && (
              <p className="text-xs font-mono text-white/45 mt-1.5">
                {navigator.hardwareConcurrency || 4} cores ·{' '}
                {navAny.deviceMemory ? `${navAny.deviceMemory} GB RAM · ` : ''}
                {window.innerWidth}×{window.innerHeight} · 0 ads · 0 telemetry
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveScreen({ type: 'inputs' })}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 text-xs sm:text-sm text-white/90 transition"
            >
              <Monitor className="w-4 h-4 text-white/75" />
              <span>{activeInput === 'home' ? 'Inputs' : activeInput.toUpperCase()}</span>
            </button>

            <button
              onClick={() => showToast('Wi-Fi connected · DNS ad-blocking active · ADB closed')}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 text-xs sm:text-sm text-white/90 transition"
            >
              <Wifi className="w-4 h-4 text-emerald-400" />
              <span>Home-5G</span>
            </button>

            <button
              onClick={() => setActiveScreen({ type: 'debloat' })}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 text-xs sm:text-sm text-white/90 transition"
            >
              <Terminal className="w-4 h-4 text-white/75" />
              <span>ADB Setup</span>
            </button>

            <button
              onClick={() => setActiveScreen({ type: 'interactive', id: settings.screensaverApp })}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 text-xs sm:text-sm text-white/90 transition"
              title="Launch Screensaver Now"
            >
              <Sparkles className="w-4 h-4 text-sky-400" />
              <span>
                Screensaver
                {settings.idleTimeoutSec > 0 ? ` · ${settings.idleTimeoutSec >= 60 ? `${settings.idleTimeoutSec / 60}m` : `${settings.idleTimeoutSec}s`}` : ''}
              </span>
            </button>

            <button
              onClick={() => setActiveScreen({ type: 'settings' })}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/10 text-xs sm:text-sm text-white/90 transition"
              aria-label="Launcher Settings"
            >
              <Settings className="w-4 h-4 text-white/75" />
              <span>Settings</span>
            </button>
          </div>
        </header>

        {/* Top Shelf + Apple-TV-Style Dock */}
        <section className="mt-10 sm:mt-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.2em] text-white/45 mb-2">
              {focusedDock ? focusedDock.badge : 'Module Card · Ready'}
            </p>
            <h1 className="text-4xl sm:text-5xl font-light tracking-tight text-white">
              {focusedDock ? focusedDock.name : focusedAddon?.title ?? 'CleanYourTV'}
            </h1>
            <p className="text-sm sm:text-base text-white/65 mt-2 line-clamp-2">
              {focusedDock
                ? focusedDock.subtitle
                : focusedAddon?.summary ?? 'Ad-free Android TV launcher and modular screensavers.'}
            </p>
          </div>

          <div className="p-2.5 rounded-3xl bg-white/[0.06] backdrop-blur-xl border border-white/10 inline-flex flex-wrap gap-2.5">
            {dockApps.map((app) => {
              const isFocused = focusedDock?.id === app.id;
              return (
                <button
                  key={app.id}
                  onMouseEnter={() => setFocusedDock(app)}
                  onFocus={() => setFocusedDock(app)}
                  onClick={() => {
                    setFocusedDock(app);
                    showToast(`${app.name} — dock shortcut (native Android TV app on device)`);
                  }}
                  className={`tv-tile group relative w-28 sm:w-32 h-20 rounded-2xl bg-gradient-to-br ${app.accent} flex flex-col items-center justify-center gap-1.5 border ${
                    isFocused
                      ? 'tv-tile-focused border-white/60 shadow-[0_14px_34px_rgba(0,0,0,0.65)]'
                      : 'border-white/10 opacity-85 hover:opacity-100'
                  }`}
                >
                  {renderDockIcon(app.id)}
                  <span className="text-xs font-medium tracking-wide text-white/95">{app.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Module Cards & Add-ons Grid */}
        <section className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setViewFilter('interactive')}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition ${
                  viewFilter === 'interactive'
                    ? 'bg-white text-black'
                    : 'bg-white/10 text-white/75 hover:bg-white/15'
                }`}
              >
                Interactive Live ({ADDONS.filter((a) => INTERACTIVE_IDS.has(a.id)).length})
              </button>
              <button
                onClick={() => setViewFilter('all')}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition ${
                  viewFilter === 'all'
                    ? 'bg-white text-black'
                    : 'bg-white/10 text-white/75 hover:bg-white/15'
                }`}
              >
                All Add-ons ({ADDONS.length})
              </button>
              <button
                onClick={() => setViewFilter('offline')}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition ${
                  viewFilter === 'offline'
                    ? 'bg-white text-black'
                    : 'bg-white/10 text-white/75 hover:bg-white/15'
                }`}
              >
                Zero-Permission Offline ({ADDONS.filter((a) => a.permissions.length === 0).length})
              </button>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 28 add-ons or packages..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-white/[0.07] border border-white/10 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/35"
              />
            </div>
          </div>

          <div
            className={`grid gap-5 ${
              settings.theme === 'six-columns'
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {visibleAddons.map((addon, idx) => {
              const isFocused = !focusedDock && focusedIndex === idx;
              const isLive = INTERACTIVE_IDS.has(addon.id);
              return (
                <button
                  key={addon.id}
                  onMouseEnter={() => {
                    setFocusedDock(null);
                    setFocusedIndex(idx);
                  }}
                  onFocus={() => {
                    setFocusedDock(null);
                    setFocusedIndex(idx);
                  }}
                  onClick={() => launchAddon(addon)}
                  className={`tv-tile group text-left rounded-2xl overflow-hidden bg-white/[0.04] border transition ${
                    isFocused
                      ? 'tv-tile-focused border-white/65 bg-white/[0.09] shadow-[0_18px_40px_rgba(0,0,0,0.75)]'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="relative aspect-video w-full bg-neutral-950 overflow-hidden">
                    {addon.screenshot ? (
                      <img
                        src={addon.screenshot}
                        alt={addon.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-neutral-900 to-black text-white/40">
                        <Tv className="w-7 h-7 mb-1" />
                        <span className="text-xs font-mono">{addon.id}</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      {isLive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white text-black text-[10px] font-semibold uppercase tracking-wider">
                          <Play className="w-2.5 h-2.5 fill-current" />
                          Live
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white/80 text-[10px] font-medium">
                          {addon.permissions.length === 0 ? (
                            <>
                              <Shield className="w-2.5 h-2.5 text-emerald-400" />
                              Offline APK
                            </>
                          ) : (
                            `${addon.permissions.length} perm${addon.permissions.length > 1 ? 's' : ''}`
                          )}
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
                      <span className="text-sm font-medium text-white truncate flex items-center gap-1.5">
                        <span className="text-white/75">{addonIcon(addon.id)}</span>
                        <span className="truncate">{addon.title}</span>
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5">
                    <p className="text-xs text-white/60 line-clamp-2 leading-relaxed">{addon.summary}</p>
                    <p className="text-[11px] font-mono text-white/35 mt-2 truncate">{addon.packageId}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {visibleAddons.length === 0 && (
            <div className="text-center py-16 text-white/50 text-sm">
              No add-ons match “{search}”.
            </div>
          )}
        </section>

        <footer className="mt-14 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-white/40">
          <span>Use Arrow Keys + Enter to navigate like a TV remote · Esc to go back</span>
          <span>CleanYourTV · Module-Card Launcher & 28 Add-ons</span>
        </footer>
      </div>

      {/* Brightness / Warm Night Overlay (from Brightness add-on) */}
      {(settings.dimLevel > 0 || settings.warmNight) && (
        <div
          className="pointer-events-none fixed inset-0 z-40 transition-all duration-300"
          style={{
            backgroundColor: settings.warmNight
              ? `rgba(255, 145, 40, ${0.12 + settings.dimLevel * 0.35})`
              : `rgba(0, 0, 0, ${settings.dimLevel})`,
            mixBlendMode: settings.warmNight ? 'multiply' : 'normal',
          }}
        />
      )}

      {/* Subtle Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-full bg-white/15 backdrop-blur-xl border border-white/20 text-xs text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Interactive Web Port Overlays */}
      {activeScreen?.type === 'interactive' && activeScreen.id === 'wallpaper-clock' && (
        <WallpaperClockScreensaver
          wallpaperUrl={wallpaperUrl}
          defaultWallpaperUrl={DEFAULT_WALLPAPER_URL}
          onChangeWallpaper={handleChangeWallpaper}
          onClose={() => setActiveScreen(null)}
        />
      )}
      {activeScreen?.type === 'interactive' && activeScreen.id === 'floating-clock' && (
        <FloatingClockCanvas onClose={() => setActiveScreen(null)} />
      )}
      {activeScreen?.type === 'interactive' && activeScreen.id === 'flock' && (
        <FlockCanvas onClose={() => setActiveScreen(null)} />
      )}
      {activeScreen?.type === 'interactive' && activeScreen.id === 'digital-rain' && (
        <DigitalRainCanvas onClose={() => setActiveScreen(null)} />
      )}
      {activeScreen?.type === 'interactive' && activeScreen.id === 'neon-dream' && (
        <NeonDreamCanvas onClose={() => setActiveScreen(null)} />
      )}
      {activeScreen?.type === 'interactive' && activeScreen.id === 'koi-pond' && (
        <KoiPondCanvas onClose={() => setActiveScreen(null)} />
      )}
      {activeScreen?.type === 'interactive' && activeScreen.id === 'capacity-stats' && (
        <CapacityStatsModal onClose={() => setActiveScreen(null)} />
      )}
      {activeScreen?.type === 'interactive' &&
        ['jewish-calendar', 'hindu-calendar', 'hindi-panchang', 'nepali-calendar', 'lich-van-nien'].includes(
          activeScreen.id
        ) && (
          <LunarCalendarsModal initialTab={activeScreen.id} onClose={() => setActiveScreen(null)} />
        )}

      {/* Add-on Detail & Launcher Modals */}
      {activeScreen?.type === 'addon-detail' && (
        <AddonDetailModal
          addon={activeScreen.addon}
          hasInteractivePort={INTERACTIVE_IDS.has(activeScreen.addon.id)}
          onLaunchInteractive={(id) => setActiveScreen({ type: 'interactive', id })}
          onClose={() => setActiveScreen(null)}
        />
      )}
      {activeScreen?.type === 'inputs' && (
        <InputsModal
          activeInput={activeInput}
          onSelect={(inp) => {
            setActiveInput(inp);
            setActiveScreen(null);
            showToast(`Switched input to ${inp.toUpperCase()}`);
          }}
          onClose={() => setActiveScreen(null)}
        />
      )}
      {activeScreen?.type === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onChangeWallpaper={handleChangeWallpaper}
          onStartScreensaver={() => setActiveScreen({ type: 'interactive', id: settings.screensaverApp })}
          onClose={() => setActiveScreen(null)}
        />
      )}
      {activeScreen?.type === 'debloat' && (
        <DebloatGuideModal onClose={() => setActiveScreen(null)} />
      )}
    </div>
  );
}

export default App;
