import { useEffect, useState } from 'react';
import { Check, Copy, Play, Shield, Terminal, Tv, X } from 'lucide-react';
import type { AddonItem } from '../../types/addon';

interface AddonDetailModalProps {
  addon: AddonItem;
  hasInteractivePort: boolean;
  onLaunchInteractive: (id: string) => void;
  onClose: () => void;
}

export function AddonDetailModal({
  addon,
  hasInteractivePort,
  onLaunchInteractive,
  onClose,
}: AddonDetailModalProps) {
  const [copied, setCopied] = useState(false);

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

  const adbSnippet = `cd cleanyourtv/addons/${addon.id} && ./gradlew assembleRelease\nTV_HOST=<tv-ip> tools/venv/bin/python -I tools/manage.py install ${addon.id}`;

  const copyCmd = () => {
    navigator.clipboard?.writeText(adbSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-label={addon.title}
    >
      <div
        className="w-full max-w-3xl rounded-3xl bg-neutral-900/95 border border-white/15 overflow-hidden shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {addon.screenshot && (
          <div className="relative aspect-video w-full bg-black overflow-hidden border-b border-white/10">
            <img
              src={addon.screenshot}
              alt={`${addon.title} on Android TV`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-transparent to-black/30" />
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-white/50">
                <span>{addon.packageId || `addons/${addon.id}`}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-light text-white mt-1">{addon.title}</h2>
            </div>

            <div className="flex items-center gap-2">
              {hasInteractivePort && (
                <button
                  onClick={() => onLaunchInteractive(addon.id)}
                  className="flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black text-sm font-medium hover:bg-white/90 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Run Live Preview</span>
                </button>
              )}
              {!addon.screenshot && (
                <button
                  onClick={onClose}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-white/75 leading-relaxed mt-4">{addon.summary}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
              <div className="flex items-center gap-2 text-xs text-white/55 mb-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>Android Permissions</span>
              </div>
              {addon.permissions.length === 0 ? (
                <p className="text-sm text-emerald-300">None — completely offline, zero network access</p>
              ) : (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {addon.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-mono text-white/85"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
              <div className="flex items-center gap-2 text-xs text-white/55 mb-1.5">
                <Tv className="w-3.5 h-3.5 text-sky-400" />
                <span>Tested On</span>
              </div>
              <p className="text-xs text-white/80 leading-relaxed line-clamp-3">{addon.testedOn}</p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-black/60 border border-white/10 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-2 text-xs text-white/60">
                <Terminal className="w-3.5 h-3.5" />
                <span>Sideload to your Android TV via ADB</span>
              </span>
              <button
                onClick={copyCmd}
                className="flex items-center gap-1.5 text-xs text-white/70 hover:text-white px-2.5 py-1 rounded-full bg-white/10"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="text-xs font-mono text-white/75 overflow-x-auto whitespace-pre-wrap">{adbSnippet}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
