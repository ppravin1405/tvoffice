import { useEffect, useRef, useState } from 'react';
import { Droplets, Wind, X } from 'lucide-react';

interface KoiPondCanvasProps {
  onClose: () => void;
}

interface KoiFish {
  x: number;
  y: number;
  heading: number;
  speed: number;
  colors: [string, string];
  spine: { x: number; y: number }[];
  turn: number;
  len: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface LilyPad {
  x: number;
  y: number;
  r: number;
  notch: number;
  hasLotus: boolean;
}

const KOI_COLORS: [string, string][] = [
  ['#f2ece1', '#e84d2a'], // Kohaku
  ['#1b1d24', '#e84d2a'], // Showa
  ['#f5c147', '#d89b22'], // Ogon
  ['#7aa6c2', '#e05f3a'], // Asagi
  ['#8c5e3c', '#b88358'], // Chagoi
  ['#f4f1ea', '#22242a'], // Sanke
];

export function KoiPondCanvas({ onClose }: KoiPondCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [breathing, setBreathing] = useState(false);
  const [breathText, setBreathText] = useState('Breathe in · 4s');
  const breathingRef = useRef(breathing);
  const addRippleRef = useRef<((x: number, y: number) => void) | null>(null);

  useEffect(() => {
    breathingRef.current = breathing;
  }, [breathing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setBreathing((b) => !b);
      } else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        addRippleRef.current?.(
          window.innerWidth * (0.2 + Math.random() * 0.6),
          window.innerHeight * (0.2 + Math.random() * 0.6)
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const koi: KoiFish[] = Array.from({ length: 8 }, (_, i) => {
      const x = w * (0.15 + Math.random() * 0.7);
      const y = h * (0.15 + Math.random() * 0.7);
      const heading = Math.random() * Math.PI * 2;
      const len = 6 + (i % 3);
      return {
        x,
        y,
        heading,
        speed: 32 + Math.random() * 18,
        colors: KOI_COLORS[i % KOI_COLORS.length],
        spine: Array.from({ length: 10 }, (__, s) => ({
          x: x - Math.cos(heading) * s * len,
          y: y - Math.sin(heading) * s * len,
        })),
        turn: (Math.random() - 0.5) * 0.5,
        len,
      };
    });

    const pads: LilyPad[] = [
      { x: 0.14, y: 0.2, r: 36, notch: 0.4, hasLotus: true },
      { x: 0.19, y: 0.28, r: 24, notch: 1.9, hasLotus: false },
      { x: 0.84, y: 0.75, r: 42, notch: 3.1, hasLotus: true },
      { x: 0.78, y: 0.83, r: 26, notch: 4.5, hasLotus: false },
      { x: 0.86, y: 0.19, r: 30, notch: 2.3, hasLotus: false },
    ];

    const ripples: Ripple[] = [];
    addRippleRef.current = (rx: number, ry: number) => {
      ripples.push({ x: rx, y: ry, r: 4, maxR: 110 + Math.random() * 60, alpha: 0.65 });
    };

    let lastMs = performance.now();
    const startMs = lastMs;
    let animId = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastMs) * 0.001));
      lastMs = now;
      const t = Math.max(0, (now - startMs) * 0.001);

      // Pond floor gradient
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      bg.addColorStop(0, '#103b42');
      bg.addColorStop(0.65, '#09242b');
      bg.addColorStop(1, '#041216');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle light caustic ripples on pond floor
      ctx.strokeStyle = 'rgba(130, 220, 230, 0.04)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const cx = w * (0.2 + ((i * 0.17 + t * 0.01) % 0.7));
        const cy = h * (0.25 + ((i * 0.23 + Math.sin(t * 0.2 + i) * 0.05) % 0.6));
        ctx.beginPath();
        ctx.ellipse(cx, cy, 90 + Math.sin(t + i) * 18, 45 + Math.cos(t * 0.7 + i) * 12, t * 0.1, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Update & draw koi
      for (let kIdx = 0; kIdx < koi.length; kIdx++) {
        const k = koi[kIdx];
        if (breathingRef.current) {
          const orbitAngle = t * 0.22 + (kIdx / koi.length) * Math.PI * 2;
          const tx = w * 0.5 + Math.cos(orbitAngle) * 140;
          const ty = h * 0.5 + Math.sin(orbitAngle) * 140;
          const desired = Math.atan2(ty - k.y, tx - k.x);
          let diff = desired - k.heading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          k.heading += diff * dt * 1.4;
        } else {
          if (Math.random() < 0.02) k.turn = (Math.random() - 0.5) * 0.9;
          k.heading += k.turn * dt;
          const margin = 80;
          if (k.x < margin) k.heading += (0 - k.heading) * dt * 1.5;
          if (k.x > w - margin) k.heading += (Math.PI - k.heading) * dt * 1.5;
          if (k.y < margin) k.heading += (Math.PI * 0.5 - k.heading) * dt * 1.5;
          if (k.y > h - margin) k.heading += (-Math.PI * 0.5 - k.heading) * dt * 1.5;
        }

        k.x += Math.cos(k.heading) * k.speed * dt;
        k.y += Math.sin(k.heading) * k.speed * dt;
        k.spine[0] = { x: k.x, y: k.y };
        for (let s = 1; s < k.spine.length; s++) {
          const prev = k.spine[s - 1];
          const cur = k.spine[s];
          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          const d = Math.hypot(dx, dy) || 1;
          const wiggle = Math.sin(t * 5 + kIdx - s * 0.55) * 0.6;
          cur.x = prev.x + (dx / d) * k.len + Math.cos(k.heading + Math.PI * 0.5) * wiggle;
          cur.y = prev.y + (dy / d) * k.len + Math.sin(k.heading + Math.PI * 0.5) * wiggle;
        }

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        for (let s = 0; s < k.spine.length; s++) {
          const rad = Math.max(1.8, (1 - s / k.spine.length) * 8.5);
          ctx.beginPath();
          ctx.arc(k.spine[s].x + 6, k.spine[s].y + 8, rad, 0, Math.PI * 2);
          ctx.fill();
        }

        // Body segments
        for (let s = k.spine.length - 1; s >= 0; s--) {
          const rad = Math.max(1.8, (1 - s / k.spine.length) * 8.5);
          ctx.fillStyle = s === 1 || s === 4 ? k.colors[1] : k.colors[0];
          ctx.beginPath();
          ctx.arc(k.spine[s].x, k.spine[s].y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Lily pads
      for (const pad of pads) {
        const px = pad.x * w + Math.sin(t * 0.4 + pad.notch) * 4;
        const py = pad.y * h + Math.cos(t * 0.35 + pad.notch) * 3;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.arc(px, py, pad.r, pad.notch + 0.25, pad.notch + Math.PI * 2 - 0.25);
        ctx.closePath();
        ctx.fillStyle = '#255c3c';
        ctx.fill();
        ctx.strokeStyle = '#387d52';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (pad.hasLotus) {
          ctx.fillStyle = '#f4b5c8';
          for (let p = 0; p < 6; p++) {
            const a = (p / 6) * Math.PI * 2 + t * 0.05;
            ctx.beginPath();
            ctx.ellipse(px + Math.cos(a) * 6, py + Math.sin(a) * 6, 6, 3, a, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#f8df72';
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 58 * dt;
        rp.alpha = Math.max(0, 0.65 * (1 - rp.r / rp.maxR));
        if (rp.r >= rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(190, 240, 255, ${rp.alpha})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Breathing guide (4s in, 6s out)
      if (breathingRef.current) {
        const cycle = t % 10;
        const inhaling = cycle < 4;
        const frac = inhaling ? cycle / 4 : 1 - (cycle - 4) / 6;
        const smooth = frac * frac * (3 - 2 * frac);
        const radius = 58 + smooth * 58;
        setBreathText(inhaling ? 'Breathe in · 4s' : 'Breathe out · 6s');

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, radius, 0, Math.PI * 2);
        ctx.stroke();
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
      className="fixed inset-0 z-50 bg-black select-none cursor-pointer"
      onClick={(e) => addRippleRef.current?.(e.clientX, e.clientY)}
      role="dialog"
      aria-label="Koi Pond Screensaver"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      {breathing && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <span className="text-sm tracking-widest uppercase text-white/80 font-light">{breathText}</span>
        </div>
      )}
      <div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-xs text-white/85"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => addRippleRef.current?.(window.innerWidth * 0.5, window.innerHeight * 0.5)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:bg-white/15"
        >
          <Droplets className="w-3.5 h-3.5" />
          <span>Drop Pebble</span>
        </button>
        <button
          onClick={() => setBreathing((b) => !b)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${breathing ? 'bg-white/20 text-white' : 'hover:bg-white/15'}`}
        >
          <Wind className="w-3.5 h-3.5" />
          <span>{breathing ? 'Stop Breathing Guide' : 'Breathing Guide (4s/6s)'}</span>
        </button>
        <button onClick={onClose} className="flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/15">
          <X className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      </div>
    </div>
  );
}
