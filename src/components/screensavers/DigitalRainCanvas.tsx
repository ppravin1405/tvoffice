import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface DigitalRainCanvasProps {
  onClose: () => void;
}

const GLYPHS = (() => {
  let s = '';
  for (let c = 0xff66; c <= 0xff9d; c++) s += String.fromCharCode(c);
  return s + '0123456789Z:.=*+-<>¦';
})();

const DROPS_PER_COLUMN = 2;
const FRAME_MS = 50; // 20 fps

export function DigitalRainCanvas({ onClose }: DigitalRainCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cell = 16;
    let columns = 0;
    let rows = 0;
    let rowPos: number[] = [];
    let speed: number[] = [];
    let lastRow: number[] = [];
    let lastGlyph: string[] = [];

    const newSpeed = () => 0.35 + Math.random() * 0.65;

    const init = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
      cell = Math.max(14, Math.min(20, Math.round(w / 80)));
      columns = Math.ceil(w / cell);
      rows = Math.floor(h / cell) + 1;
      const drops = columns * DROPS_PER_COLUMN;
      rowPos = new Array(drops);
      speed = new Array(drops);
      lastRow = new Array(drops);
      lastGlyph = new Array(drops);

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      for (let c = 0; c < drops; c++) {
        rowPos[c] = -Math.floor(Math.random() * rows * DROPS_PER_COLUMN);
        speed[c] = newSpeed();
        lastRow[c] = -1;
        lastGlyph[c] = '0';
      }
    };

    init();
    window.addEventListener('resize', init);

    const drawGlyph = (col: number, r: number, ch: string, color: string) => {
      const left = col * cell;
      const top = r * cell;
      ctx.fillStyle = '#000000';
      ctx.fillRect(left, top, cell, cell);
      ctx.fillStyle = color;
      ctx.font = `${Math.round(cell * 0.92)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      const cx = left + cell * 0.5;
      ctx.save();
      ctx.translate(cx, top + cell * 0.85);
      ctx.scale(-1, 1); // mirrored like the film
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    };

    let lastFrame = 0;
    let animId = 0;

    const tick = (now: number) => {
      if (now - lastFrame >= FRAME_MS) {
        lastFrame = now;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.09)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (let c = 0; c < rowPos.length; c++) {
          rowPos[c] += speed[c];
          const r = Math.floor(rowPos[c]);
          if (r === lastRow[c]) continue;
          if (lastRow[c] >= 0) {
            drawGlyph(c % columns, lastRow[c], lastGlyph[c], '#00FF41');
          }
          if (r >= rows) {
            rowPos[c] = -Math.floor(Math.random() * (rows / 3 + 1));
            speed[c] = newSpeed();
            lastRow[c] = -1;
            continue;
          }
          if (r >= 0) {
            const g = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            drawGlyph(c % columns, r, g, '#D8FFD8');
            lastRow[c] = r;
            lastGlyph[c] = g;
          }
        }

        for (let i = 0; i < Math.floor(rowPos.length / 6); i++) {
          const c = Math.floor(Math.random() * rowPos.length);
          const r = lastRow[c] - 1 - Math.floor(Math.random() * 12);
          if (r >= 0) {
            drawGlyph(c % columns, r, GLYPHS[Math.floor(Math.random() * GLYPHS.length)], 'rgba(0, 255, 65, 0.6)');
          }
        }
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', init);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 bg-black cursor-pointer select-none"
      onClick={onClose}
      role="dialog"
      aria-label="Digital Rain Screensaver"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-2 rounded-full bg-black/70 backdrop-blur-md border border-emerald-500/30 text-xs text-emerald-200/85">
        <span>Digital Rain · Press any key or click to return</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="p-1 rounded-full hover:bg-white/15 text-emerald-200"
          aria-label="Exit screensaver"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
