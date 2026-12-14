import { useEffect, useState } from 'react';
import { Cpu, HardDrive, Monitor, MemoryStick, X } from 'lucide-react';

interface CapacityStatsModalProps {
  onClose: () => void;
}

interface StorageInfo {
  quotaMB: number | null;
  usageMB: number | null;
}

export function CapacityStatsModal({ onClose }: CapacityStatsModalProps) {
  const [storage, setStorage] = useState<StorageInfo>({ quotaMB: null, usageMB: null });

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

  useEffect(() => {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then((est) => {
        setStorage({
          quotaMB: est.quota ? Math.round(est.quota / (1024 * 1024)) : null,
          usageMB: est.usage ? Math.round((est.usage / (1024 * 1024)) * 10) / 10 : null,
        });
      });
    }
  }, []);

  const navAny = navigator as Navigator & { deviceMemory?: number };
  const deviceMemoryGB = navAny.deviceMemory ?? null;
  const cores = navigator.hardwareConcurrency ?? null;

  const usagePct =
    storage.quotaMB && storage.usageMB !== null
      ? Math.min(100, Math.max(2, Math.round((storage.usageMB / storage.quotaMB) * 100)))
      : 4;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-6"
      onClick={onClose}
      role="dialog"
      aria-label="Capacity Stats"
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-neutral-900/90 border border-white/15 p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-400 font-medium">Module Card · com.lionlev.tv.capacity</p>
            <h2 className="text-3xl font-light text-white mt-1">Capacity Stats</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
            <div className="flex items-center gap-2.5 text-white/60 text-sm mb-2">
              <MemoryStick className="w-4 h-4 text-emerald-400" />
              <span>Device Memory</span>
            </div>
            <div className="text-2xl font-light text-white">
              {deviceMemoryGB ? `${deviceMemoryGB} GB` : 'Browser Protected'}
            </div>
            <p className="text-xs text-white/45 mt-1">
              Reported via Navigator Device Memory API
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
            <div className="flex items-center gap-2.5 text-white/60 text-sm mb-2">
              <HardDrive className="w-4 h-4 text-sky-400" />
              <span>Origin Storage</span>
            </div>
            <div className="text-2xl font-light text-white">
              {storage.quotaMB !== null ? `${storage.usageMB ?? 0} / ${storage.quotaMB} MB` : 'Calculating...'}
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/10 mt-3 overflow-hidden">
              <div className="h-full bg-sky-400 rounded-full" style={{ width: `${usagePct}%` }} />
            </div>
          </div>

          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
            <div className="flex items-center gap-2.5 text-white/60 text-sm mb-2">
              <Cpu className="w-4 h-4 text-amber-400" />
              <span>Logical Processors</span>
            </div>
            <div className="text-2xl font-light text-white">
              {cores ? `${cores} threads` : 'Unavailable'}
            </div>
            <p className="text-xs text-white/45 mt-1">Hardware concurrency available to UI</p>
          </div>

          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
            <div className="flex items-center gap-2.5 text-white/60 text-sm mb-2">
              <Monitor className="w-4 h-4 text-violet-400" />
              <span>Display Surface</span>
            </div>
            <div className="text-2xl font-light text-white">
              {window.innerWidth} × {window.innerHeight}
            </div>
            <p className="text-xs text-white/45 mt-1">
              Scale factor {window.devicePixelRatio || 1}x · Screen {window.screen.width} × {window.screen.height}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
