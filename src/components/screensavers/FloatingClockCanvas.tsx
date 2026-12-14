import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface FloatingClockCanvasProps {
  onClose: () => void;
}

const GLYPHS = '0123456789:.';
const CARRY_HALF_SEC = 1.6;
const PALETTE = [
  [0x2b, 0x5c, 0xff],
  [0x00, 0xa3, 0x9a],
  [0x8a, 0x3f, 0xfc],
  [0xe0, 0x66, 0x1b],
  [0xd6, 0x33, 0x6c],
];
const GLOW_CYCLE_SEC = 60;

const FREQ_Y = [0.72, 0.86, 0.64, 0.91, 0.78, 0.69, 0.83];
const FREQ_X = [0.48, 0.57, 0.43, 0.53, 0.61, 0.49, 0.55];
const FREQ_R = [0.37, 0.44, 0.33, 0.47, 0.39, 0.35, 0.42];
const PHASE = [0.0, 1.4, 2.7, 3.9, 5.1, 0.9, 2.3];
const BASE_Y = [-7, 8, -3, -10, 9, -4, -8];
const BASE_R = [-6.5, 5.5, -3.0, 7.0, -7.5, 4.0, 6.0];

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function carryState(slot: number, sec: number): { cur: number; next: number; progress: number; active: boolean } {
  const divs = [36000, 3600, 600, 60, 10, 1];
  const mods = [3, 10, 6, 10, 6, 10];
  const div = divs[slot];
  const mod = mods[slot];
  const cur = Math.floor(sec / div) % mod;
  const rem = sec % div;

  if (slot === 0 && cur === 2 && Math.floor(sec / 3600) === 23) {
    // 23 -> 00 rollover
    const remDay = sec % 86400;
    if (86400 - remDay <= CARRY_HALF_SEC) {
      const p = smoothstep((CARRY_HALF_SEC - (86400 - remDay)) / (2 * CARRY_HALF_SEC));
      return { cur: 2, next: 0, progress: p, active: true };
    }
  }
  if (slot === 1 && Math.floor(sec / 3600) === 23) {
    const remDay = sec % 86400;
    if (86400 - remDay <= CARRY_HALF_SEC) {
      const p = smoothstep((CARRY_HALF_SEC - (86400 - remDay)) / (2 * CARRY_HALF_SEC));
      return { cur: 3, next: 0, progress: p, active: true };
    }
  }

  if (div - rem <= CARRY_HALF_SEC) {
    const p = smoothstep((CARRY_HALF_SEC - (div - rem)) / (2 * CARRY_HALF_SEC));
    return { cur, next: (cur + 1) % mod, progress: p, active: true };
  }
  if (rem <= CARRY_HALF_SEC && sec >= div) {
    const prev = (cur - 1 + mod) % mod;
    const p = smoothstep((CARRY_HALF_SEC + rem) / (2 * CARRY_HALF_SEC));
    return { cur: prev, next: cur, progress: p, active: true };
  }
  return { cur, next: cur, progress: 0, active: false };
}

export function FloatingClockCanvas({ onClose }: FloatingClockCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const startMs = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const render = (nowMs: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const t = Math.max(0, (nowMs - startMs) * 0.001);

      const scale = Math.min(w / 1280, h / 720);
      const sz = Math.max(46, Math.min(130, 96 * Math.max(0.65, scale)));
      const step = sz * 0.98;
      const fadeR = step * 2.75;
      const carryTravel = sz * 1.55;

      // Ambient glow interpolation
      const cyclePos = ((t % GLOW_CYCLE_SEC) / GLOW_CYCLE_SEC) * PALETTE.length;
      const idxA = ((Math.floor(cyclePos) % PALETTE.length) + PALETTE.length) % PALETTE.length;
      const idxB = (idxA + 1) % PALETTE.length;
      const f = cyclePos - Math.floor(cyclePos);
      const cA = PALETTE[idxA];
      const cB = PALETTE[idxB];
      const r = Math.round(cA[0] + (cB[0] - cA[0]) * f);
      const g = Math.round(cA[1] + (cB[1] - cA[1]) * f);
      const b = Math.round(cA[2] + (cB[2] - cA[2]) * f);

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.55);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.24)`);
      grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.08)`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.font = `200 ${sz}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const dw = ctx.measureText('0').width * 1.18;
      const pw = dw * 0.58;
      const streamGap = dw * 0.16;

      const now = new Date();
      const frac = now.getMilliseconds() * 0.001;
      const sec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + frac;

      const driftX = Math.sin(t * 0.025) * w * 0.045;
      const driftY = Math.sin(t * 0.018 + 1.1) * h * 0.035;
      const totalW = dw * 6 + pw * 2 + streamGap;
      let x = (w - totalW) * 0.5 + driftX + dw * 0.5;
      const cy = h * 0.5 + driftY;

      const drawGlyph = (ch: string, gx: number, gy: number, rotDeg: number, alpha: number) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate((rotDeg * Math.PI) / 180);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      };

      for (let i = 0; i < 7; i++) {
        const bx = x + Math.cos(t * FREQ_X[i] + PHASE[i]) * 4.5;
        const by = cy + BASE_Y[i] + Math.sin(t * FREQ_Y[i] + PHASE[i]) * 9;
        const br = BASE_R[i] + Math.sin(t * FREQ_R[i] + PHASE[i]) * 3.8;

        if (i % 3 === 2) {
          const ch = GLYPHS[10 + Math.floor(i / 5)];
          drawGlyph(ch, bx, by - (i === 2 ? sz * 0.05 : 0), br, 0.92);
        } else {
          const slot = i - Math.floor(i / 3);
          const cs = carryState(slot, sec);
          if (!cs.active) {
            drawGlyph(GLYPHS[cs.cur], bx, by, br, 1);
          } else {
            const p = cs.progress;
            if (1 - p > 0.01) {
              drawGlyph(
                GLYPHS[cs.cur],
                bx - Math.sin(p * Math.PI) * 9.9,
                by - p * carryTravel,
                br - p * 9.5,
                1 - p
              );
            }
            if (p > 0.01) {
              drawGlyph(
                GLYPHS[cs.next],
                bx + Math.sin((1 - p) * Math.PI) * 9.9,
                by + (1 - p) * carryTravel,
                br + (1 - p) * 9.5,
                p
              );
            }
          }
        }
        x += i % 3 !== 0 ? (dw + pw) * 0.5 : dw;
      }

      // Continuously flowing upward stream for the last second digit (slot 5)
      const streamX = x + streamGap;
      const curSec = now.getSeconds() % 10;
      const sub = frac;
      for (let offset = -3; offset <= 3; offset++) {
        const digit = ((curSec + offset) % 10 + 10) % 10;
        const dy = (offset - sub) * step;
        const dist = Math.abs(dy);
        if (dist > fadeR) continue;
        const alpha = Math.pow(1 - dist / fadeR, 1.4);
        const swayX = Math.sin(t * 0.8 + (curSec + offset) * 0.7) * 6;
        const tilt = Math.cos(t * 0.65 + (curSec + offset) * 0.5) * 4.5;
        drawGlyph(GLYPHS[digit], streamX + swayX, cy + dy, tilt, alpha);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 bg-black cursor-pointer select-none"
      onClick={onClose}
      role="dialog"
      aria-label="Floating Clock Screensaver"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs text-white/75">
        <span>Floating Clock · Press any key or click to return</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="p-1 rounded-full hover:bg-white/15 text-white"
          aria-label="Exit screensaver"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
