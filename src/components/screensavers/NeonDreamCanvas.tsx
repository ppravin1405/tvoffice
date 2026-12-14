import { useEffect, useRef, useState } from 'react';
import { Clock, Palette, Sparkles, X } from 'lucide-react';

interface NeonDreamCanvasProps {
  onClose: () => void;
}

type PaletteKey = 'magenta' | 'amber' | 'green';

const PALETTES: Record<PaletteKey, { colA: string; colB: string; sky: [string, string, string] }> = {
  magenta: { colA: '#FF2A6D', colB: '#05D9E8', sky: ['#14052B', '#3A0A45', '#7A1A5E'] },
  amber: { colA: '#FFD400', colB: '#FF3C28', sky: ['#1A0A02', '#3D1305', '#7A2A0A'] },
  green: { colA: '#39FF88', colB: '#00C2B8', sky: ['#021A12', '#05352C', '#0A5A4A'] },
};

interface Tower {
  x: number;
  w: number;
  h: number;
  layer: number;
  windows: { rx: number; ry: number; phase: number; on: boolean }[];
  sign: boolean;
  signUsesA: boolean;
  signY: number;
}

export function NeonDreamCanvas({ onClose }: NeonDreamCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scene, setScene] = useState<'grid' | 'city'>('grid');
  const [palette, setPalette] = useState<PaletteKey>('magenta');
  const [showClock, setShowClock] = useState(true);

  const stateRef = useRef({ scene, palette, showClock });
  useEffect(() => {
    stateRef.current = { scene, palette, showClock };
  }, [scene, palette, showClock]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        onClose();
      } else if (e.key.toLowerCase() === 'm') {
        setScene((s) => (s === 'grid' ? 'city' : 'grid'));
      } else if (e.key.toLowerCase() === 'c') {
        setShowClock((c) => !c);
      } else if (e.key === '1') {
        setPalette('magenta');
      } else if (e.key === '2') {
        setPalette('amber');
      } else if (e.key === '3') {
        setPalette('green');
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
    let towers: Tower[] = [];
    const drops: { x: number; y: number; len: number; speed: number }[] = [];
    const stars: { x: number; y: number; phase: number }[] = [];

    const buildScene = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      towers = [];
      const layers = [
        [0.05, 0.09, 0.25, 0.5],
        [0.06, 0.11, 0.3, 0.65],
        [0.07, 0.13, 0.4, 0.8],
      ];
      for (let z = 0; z < 3; z++) {
        let x = -w * 0.05;
        while (x < w * 1.05) {
          const tw = (layers[z][0] + Math.random() * (layers[z][1] - layers[z][0])) * w;
          const th = (layers[z][2] + Math.random() * (layers[z][3] - layers[z][2])) * h;
          const windows = Array.from({ length: 28 }, () => ({
            rx: Math.random(),
            ry: Math.random(),
            phase: Math.random() * Math.PI * 2,
            on: Math.random() > 0.38,
          }));
          towers.push({
            x,
            w: tw,
            h: th,
            layer: z,
            windows,
            sign: Math.random() > 0.55,
            signUsesA: Math.random() > 0.5,
            signY: 0.25 + Math.random() * 0.45,
          });
          x += tw * (0.72 + Math.random() * 0.35);
        }
      }

      drops.length = 0;
      for (let i = 0; i < 110; i++) {
        drops.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 10 + Math.random() * 18,
          speed: 380 + Math.random() * 340,
        });
      }

      stars.length = 0;
      for (let i = 0; i < 80; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.44,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    buildScene();
    window.addEventListener('resize', buildScene);

    const startMs = performance.now();
    let prevMs = startMs;
    let animId = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prevMs) * 0.001));
      prevMs = now;
      const t = Math.max(0, (now - startMs) * 0.001);
      const { scene: curScene, palette: curPal, showClock: clockOn } = stateRef.current;
      const pal = PALETTES[curPal];

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, pal.sky[0]);
      sky.addColorStop(0.55, pal.sky[1]);
      sky.addColorStop(1, pal.sky[2]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      if (curScene === 'grid') {
        const hz = h * 0.48;
        // Stars
        for (const s of stars) {
          const a = 0.35 + 0.5 * Math.sin(t * 1.4 + s.phase);
          ctx.fillStyle = `rgba(255,255,255,${a})`;
          ctx.fillRect(s.x, s.y, 1.5, 1.5);
        }

        // Synthwave striped sun
        const sunR = Math.min(w, h) * 0.19;
        const sunX = w * 0.5;
        const sunY = hz - sunR * 0.32;
        ctx.save();
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.clip();
        const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
        sunGrad.addColorStop(0, pal.colA);
        sunGrad.addColorStop(1, pal.colB);
        ctx.fillStyle = sunGrad;
        ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
        // Horizontal sun stripes
        ctx.fillStyle = pal.sky[1];
        for (let i = 0; i < 6; i++) {
          const sy = sunY + sunR * (0.05 + i * 0.14);
          const sh = 2 + i * 2.2;
          ctx.fillRect(sunX - sunR, sy, sunR * 2, sh);
        }
        ctx.restore();

        // Twin mountains
        const drawMountain = (x0: number, peakH: number, x1: number) => {
          ctx.beginPath();
          ctx.moveTo(x0, hz);
          ctx.lineTo((x0 + x1) * 0.5, hz - peakH);
          ctx.lineTo(x1, hz);
          ctx.closePath();
          ctx.fillStyle = '#090314';
          ctx.fill();
          ctx.strokeStyle = pal.colB;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        };
        drawMountain(w * 0.08, h * 0.21, w * 0.36);
        drawMountain(w * 0.64, h * 0.24, w * 0.93);

        // Floor
        const floor = ctx.createLinearGradient(0, hz, 0, h);
        floor.addColorStop(0, '#120420');
        floor.addColorStop(1, '#04020a');
        ctx.fillStyle = floor;
        ctx.fillRect(0, hz, w, h - hz);

        // Perspective grid lines
        ctx.strokeStyle = pal.colA;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.55;
        const cols = 18;
        for (let i = -cols; i <= cols; i++) {
          ctx.beginPath();
          ctx.moveTo(w * 0.5 + i * (w * 0.025), hz);
          ctx.lineTo(w * 0.5 + i * (w * 0.16), h);
          ctx.stroke();
        }
        // Moving horizontal lines
        const scroll = (t * 0.55) % 1;
        for (let i = 0; i < 14; i++) {
          const p = (i + scroll) / 14;
          const y = hz + Math.pow(p, 2.15) * (h - hz);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else {
        // Neon Rain City
        const base = h * 0.92;
        for (let z = 0; z < 3; z++) {
          const shade = z === 0 ? '#0c051a' : z === 1 ? '#080312' : '#04020a';
          for (const tw of towers) {
            if (tw.layer !== z) continue;
            const top = base - tw.h;
            ctx.fillStyle = shade;
            ctx.fillRect(tw.x, top, tw.w, tw.h);
            ctx.strokeStyle = z === 2 ? pal.colB : pal.colA;
            ctx.globalAlpha = 0.25 + z * 0.15;
            ctx.strokeRect(tw.x, top, tw.w, tw.h);

            // Windows
            ctx.globalAlpha = 0.65;
            for (const win of tw.windows) {
              if (!win.on) continue;
              const flicker = 0.65 + 0.35 * Math.sin(t * 2.2 + win.phase);
              ctx.fillStyle = win.phase > 3.1 ? pal.colA : pal.colB;
              ctx.globalAlpha = flicker * (0.25 + z * 0.22);
              ctx.fillRect(tw.x + 6 + win.rx * (tw.w - 14), top + 10 + win.ry * (tw.h - 24), 4, 6);
            }

            if (tw.sign && z >= 1) {
              ctx.globalAlpha = 0.85;
              ctx.fillStyle = tw.signUsesA ? pal.colA : pal.colB;
              ctx.fillRect(tw.x + tw.w * 0.2, top + tw.h * tw.signY, tw.w * 0.6, 4);
            }
            ctx.globalAlpha = 1;
          }
        }

        // Wet street reflection
        ctx.fillStyle = '#04020b';
        ctx.fillRect(0, base, w, h - base);

        // Rain streaks
        ctx.strokeStyle = 'rgba(200, 240, 255, 0.35)';
        ctx.lineWidth = 1;
        for (const d of drops) {
          d.y += d.speed * dt;
          d.x -= d.speed * 0.12 * dt;
          if (d.y > h) {
            d.y = -20;
            d.x = Math.random() * w;
          }
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.12, d.y + d.len);
          ctx.stroke();
        }
      }

      // Drifting clock
      if (clockOn) {
        const nowDate = new Date();
        const hh = String(nowDate.getHours()).padStart(2, '0');
        const mm = String(nowDate.getMinutes()).padStart(2, '0');
        const dateStr = nowDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
        const cx = w * 0.5 + Math.sin(t * 0.08) * w * 0.06;
        const cy = h * 0.24 + Math.cos(t * 0.06) * h * 0.03;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.font = `200 ${Math.round(Math.min(w, h) * 0.11)}px "Outfit", sans-serif`;
        ctx.fillText(`${hh}:${mm}`, cx, cy);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.font = `300 ${Math.round(Math.min(w, h) * 0.024)}px "Outfit", sans-serif`;
        ctx.fillText(dateStr, cx, cy + Math.min(w, h) * 0.075);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', buildScene);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black select-none" role="dialog" aria-label="Neon Dream Screensaver">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex flex-wrap items-center gap-2 px-4 py-2 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-xs text-white/85">
        <button
          onClick={() => setScene((s) => (s === 'grid' ? 'city' : 'grid'))}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:bg-white/15"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{scene === 'grid' ? 'Synthwave Grid' : 'Rain City'}</span>
        </button>
        <span className="text-white/25">|</span>
        <div className="flex items-center gap-1.5 px-1">
          <Palette className="w-3.5 h-3.5 text-white/60" />
          {(['magenta', 'amber', 'green'] as PaletteKey[]).map((p) => (
            <button
              key={p}
              onClick={() => setPalette(p)}
              className={`px-2 py-0.5 rounded-full capitalize ${palette === p ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'}`}
            >
              {p}
            </button>
          ))}
        </div>
        <span className="text-white/25">|</span>
        <button
          onClick={() => setShowClock((c) => !c)}
          className={`flex items-center gap-1 px-2 py-1 rounded-full ${showClock ? 'bg-white/15 text-white' : 'text-white/60'}`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Clock</span>
        </button>
        <button
          onClick={onClose}
          className="flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/15 ml-1"
        >
          <X className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      </div>
    </div>
  );
}
