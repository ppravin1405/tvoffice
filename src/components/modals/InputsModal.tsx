import { useEffect, useState } from 'react';
import { CheckCircle2, Tv, X } from 'lucide-react';

interface InputsModalProps {
  activeInput: string;
  onSelect: (input: string) => void;
  onClose: () => void;
}

const INPUTS = [
  { id: 'home', name: 'CleanYourTV Home', detail: 'Active launcher · Android TV', connected: true },
  { id: 'hdmi1', name: 'HDMI 1 · Apple TV 4K', detail: 'CEC Ready · 3840×2160 @ 60Hz', connected: true },
  { id: 'hdmi2', name: 'HDMI 2 · Game Console', detail: 'ALLM / VRR supported', connected: true },
  { id: 'hdmi3', name: 'HDMI 3 (eARC)', detail: 'Soundbar · Dolby Atmos', connected: true },
  { id: 'av', name: 'AV Composite', detail: 'No signal detected', connected: false },
  { id: 'tuner', name: 'Live TV · Tuner', detail: 'Digital antenna input', connected: false },
];

export function InputsModal({ activeInput, onSelect, onClose }: InputsModalProps) {
  const [selected, setSelected] = useState(activeInput);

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xl p-6"
      onClick={onClose}
      role="dialog"
      aria-label="TV Inputs"
    >
      <div
        className="w-full max-w-md rounded-3xl bg-neutral-900/90 border border-white/15 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Tv className="w-5 h-5 text-white/80" />
            <h2 className="text-xl font-light text-white">Inputs</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {INPUTS.map((inp) => {
            const isCurrent = selected === inp.id;
            return (
              <button
                key={inp.id}
                onClick={() => {
                  setSelected(inp.id);
                  onSelect(inp.id);
                }}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-left transition border ${
                  isCurrent
                    ? 'bg-white/15 border-white/30 text-white'
                    : 'bg-white/[0.04] border-transparent hover:bg-white/10 text-white/80'
                }`}
              >
                <div>
                  <div className="text-sm font-medium flex items-center gap-2">
                    <span>{inp.name}</span>
                    {inp.connected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                  </div>
                  <div className="text-xs text-white/50 mt-0.5">{inp.detail}</div>
                </div>
                {isCurrent && <CheckCircle2 className="w-4 h-4 text-white" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
