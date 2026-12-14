import { useEffect, useState } from 'react';
import { Check, Copy, ShieldCheck, Terminal, X } from 'lucide-react';

interface DebloatGuideModalProps {
  onClose: () => void;
}

const COMMANDS = [
  {
    step: '1. Connect over Wi-Fi ADB & probe your TV',
    code: 'export TV_HOST=192.168.1.50\ntools/venv/bin/python -I tools/tv.py --probe',
  },
  {
    step: '2. Disable telemetry & stock ad home (reversible)',
    code: 'tools/disable.sh examples/xiaomi-mi-tv-4a/debloat.txt',
  },
  {
    step: '3. Build & install the CleanYourTV launcher',
    code: 'launcher/build-and-install.sh',
  },
  {
    step: '4. One-line restore if you ever change your mind',
    code: 'tools/restore.sh examples/xiaomi-mi-tv-4a/debloat.txt',
  },
];

export function DebloatGuideModal({ onClose }: DebloatGuideModalProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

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

  const copy = (idx: number, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-label="CleanYourTV Setup & Debloat Guide"
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-neutral-900/95 border border-white/15 p-6 sm:p-8 shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-400 font-medium">
              No Root · No Cable · Reversible
            </p>
            <h2 className="text-2xl sm:text-3xl font-light text-white mt-1">
              CleanYourTV Setup & Debloat Reference
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-4 mb-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-xs text-white/80 leading-relaxed">
            CleanYourTV uses <code className="font-mono text-emerald-300">pm disable-user --user 0</code> instead of
            uninstalling system packages, backs up your package list first, and keeps a Home guard so your TV always
            boots back into a working launcher.
          </div>
        </div>

        <div className="space-y-3">
          {COMMANDS.map((cmd, idx) => (
            <div key={cmd.step} className="rounded-2xl bg-black/55 border border-white/10 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center gap-2 text-xs font-medium text-white/80">
                  <Terminal className="w-3.5 h-3.5 text-white/50" />
                  {cmd.step}
                </span>
                <button
                  onClick={() => copy(idx, cmd.code)}
                  className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-white/75"
                >
                  {copiedIdx === idx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="text-xs font-mono text-white/70 overflow-x-auto whitespace-pre-wrap">{cmd.code}</pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
