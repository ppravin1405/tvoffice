import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Maximize2, RotateCcw, Upload, X } from 'lucide-react';

interface WallpaperClockScreensaverProps {
  wallpaperUrl: string;
  defaultWallpaperUrl: string;
  onChangeWallpaper: (dataUrl: string | null) => void;
  onClose: () => void;
}

export function WallpaperClockScreensaver({
  wallpaperUrl,
  defaultWallpaperUrl,
  onChangeWallpaper,
  onClose,
}: WallpaperClockScreensaverProps) {
  const [now, setNow] = useState(() => new Date());
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('cover');
  const [drift, setDrift] = useState({ x: 0, y: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Gentle burn-in drift for the clock overlay
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (ms: number) => {
      const sec = Math.max(0, (ms - start) * 0.001);
      setDrift({
        x: Math.sin(sec * 0.06) * 14,
        y: Math.cos(sec * 0.045) * 10,
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const secStr = String(now.getSeconds()).padStart(2, '0');
  const dateStr = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black select-none cursor-pointer overflow-hidden"
      onClick={onClose}
      role="dialog"
      aria-label="Wallpaper Clock Screensaver"
    >
      {/* Background blurred ambient layer */}
      <img
        src={wallpaperUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-30 pointer-events-none"
      />

      {/* Main wallpaper */}
      <div className="absolute inset-0 flex items-center justify-center p-0">
        <img
          src={wallpaperUrl}
          alt="Screensaver wallpaper"
          className={`w-full h-full transition-all duration-500 ${
            fitMode === 'cover' ? 'object-cover' : 'object-contain p-8 sm:p-14'
          }`}
        />
      </div>

      {/* Subtle bottom gradient for crisp clock legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

      {/* Drifting Time & Date Overlay */}
      <div
        className="pointer-events-none absolute bottom-14 left-8 sm:left-14 text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]"
        style={{ transform: `translate3d(${drift.x}px, ${drift.y}px, 0)` }}
      >
        <div className="flex items-baseline gap-2">
          <span className="text-6xl sm:text-8xl font-extralight tracking-tight tabular-nums leading-none">
            {timeStr}
          </span>
          <span className="text-2xl sm:text-3xl font-extralight text-white/70 tabular-nums">
            :{secStr}
          </span>
        </div>
        <p className="text-base sm:text-xl font-light text-white/85 mt-1.5">{dateStr}</p>
      </div>

      {/* Controls Bar */}
      <div
        className="fixed bottom-6 right-6 flex items-center gap-2 px-3.5 py-2 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs text-white/85 cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:bg-white/15"
          title="Load wallpaper.jpeg from your device"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Change wallpaper.jpeg</span>
        </button>
        <button
          onClick={() => setFitMode((m) => (m === 'contain' ? 'cover' : 'contain'))}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:bg-white/15"
          title="Toggle Fit / Fill"
        >
          {fitMode === 'contain' ? <Maximize2 className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
          <span>{fitMode === 'contain' ? 'Fit' : 'Fill'}</span>
        </button>
        {wallpaperUrl !== defaultWallpaperUrl && (
          <button
            onClick={() => onChangeWallpaper(null)}
            className="flex items-center gap-1 px-2 py-1 rounded-full hover:bg-white/15"
            title="Reset to default wallpaper"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={onClose}
          className="flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/15"
        >
          <X className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      </div>
    </div>
  );
}
