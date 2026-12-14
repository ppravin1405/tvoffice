import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus, Minus, X } from 'lucide-react';

interface FlockCanvasProps {
  onClose: () => void;
}

interface Boid {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const MIN_SPEED = 48;
const MAX_SPEED = 112;
const SEPARATION_WEIGHT = 1.65;
const ALIGNMENT_WEIGHT = 0.95;
const COHESION_WEIGHT = 0.8;

function shortestDelta(delta: number, extent: number): number {
  if (delta > extent * 0.5) return delta - extent;
  if (delta < -extent * 0.5) return delta + extent;
  return delta;
}

function wrap(value: number, extent: number): number {
  const r = value % extent;
  return r < 0 ? r + extent : r;
}

export function FlockCanvas({ onClose }: FlockCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [count, setCount] = useState(84);
  const [paused, setPaused] = useState(false);
  const countRef = useRef(count);
  const pausedRef = useRef(paused);

  useEffect(() => {
    countRef.current = count;
  }, [count]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        onClose();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCount((c) => Math.min(180, c + 12));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCount((c) => Math.max(24, c - 12));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const boids: Boid[] = [];
    let width = window.innerWidth;
    let height = window.innerHeight;

    const syncCount = (target: number) => {
      while (boids.length > target) boids.pop();
      while (boids.length < target) {
        const angle = Math.random() * Math.PI * 2;
        const speed = MIN_SPEED + Math.random() * (MAX_SPEED - MIN_SPEED);
        boids.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
        });
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    syncCount(countRef.current);
    window.addEventListener('resize', resize);

    let lastTime = performance.now();
    let animId = 0;

    const step = (dt: number) => {
      const n = boids.length;
      const neighborRadius = Math.min(width, height) * 0.15;
      const neighborRadiusSq = neighborRadius * neighborRadius;
      const separationRadiusSq = Math.pow(neighborRadius * 0.34, 2);
      const maxForce = MAX_SPEED * 0.8;

      const snapshot = boids.map((b) => ({ ...b }));

      const addSteering = (dx: number, dy: number, vx: number, vy: number, weight: number, acc: [number, number]) => {
        const mag = Math.hypot(dx, dy);
        if (mag < 0.001) return;
        let sx = (dx / mag) * MAX_SPEED - vx;
        let sy = (dy / mag) * MAX_SPEED - vy;
        const sl = Math.hypot(sx, sy);
        if (sl > maxForce) {
          sx = (sx / sl) * maxForce;
          sy = (sy / sl) * maxForce;
        }
        acc[0] += sx * weight;
        acc[1] += sy * weight;
      };

      for (let i = 0; i < n; i++) {
        let cx = 0,
          cy = 0,
          hx = 0,
          hy = 0,
          sx = 0,
          sy = 0;
        let neighbors = 0,
          close = 0;

        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const dx = shortestDelta(snapshot[j].x - snapshot[i].x, width);
          const dy = shortestDelta(snapshot[j].y - snapshot[i].y, height);
          const dSq = dx * dx + dy * dy;
          if (dSq > neighborRadiusSq || dSq < 0.0001) continue;
          cx += dx;
          cy += dy;
          hx += snapshot[j].vx;
          hy += snapshot[j].vy;
          neighbors++;
          if (dSq < separationRadiusSq) {
            const d = Math.sqrt(dSq);
            sx -= dx / d;
            sy -= dy / d;
            close++;
          }
        }

        const acc: [number, number] = [0, 0];
        if (neighbors > 0) {
          addSteering(cx / neighbors, cy / neighbors, snapshot[i].vx, snapshot[i].vy, COHESION_WEIGHT, acc);
          addSteering(
            hx / neighbors - snapshot[i].vx,
            hy / neighbors - snapshot[i].vy,
            snapshot[i].vx,
            snapshot[i].vy,
            ALIGNMENT_WEIGHT,
            acc
          );
        }
        if (close > 0) {
          addSteering(sx / close, sy / close, snapshot[i].vx, snapshot[i].vy, SEPARATION_WEIGHT, acc);
        }

        const b = boids[i];
        let nvx = snapshot[i].vx + acc[0] * dt;
        let nvy = snapshot[i].vy + acc[1] * dt;
        let spd = Math.hypot(nvx, nvy);
        if (spd < 0.001) {
          nvx = snapshot[i].vx;
          nvy = snapshot[i].vy;
          spd = Math.hypot(nvx, nvy);
        }
        const tspd = Math.max(MIN_SPEED, Math.min(MAX_SPEED, spd));
        b.vx = (nvx / spd) * tspd;
        b.vy = (nvy / spd) * tspd;
        b.x = wrap(snapshot[i].x + b.vx * dt, width);
        b.y = wrap(snapshot[i].y + b.vy * dt, height);
      }
    };

    const render = (now: number) => {
      syncCount(countRef.current);
      const dt = Math.min(0.04, Math.max(0, (now - lastTime) * 0.001));
      lastTime = now;

      if (!pausedRef.current && dt > 0) {
        step(dt);
      }

      const bg = ctx.createRadialGradient(width * 0.5, height * 0.45, 0, width * 0.5, height * 0.5, Math.max(width, height) * 0.75);
      bg.addColorStop(0, '#0a1628');
      bg.addColorStop(1, '#02040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      for (const b of boids) {
        const angle = Math.atan2(b.vy, b.vx);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-7, 4.5);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, -4.5);
        ctx.closePath();
        ctx.fillStyle = 'rgba(218, 238, 255, 0.9)';
        ctx.fill();
        ctx.restore();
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
    <div className="fixed inset-0 z-50 bg-black select-none" role="dialog" aria-label="Flock Simulation">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs text-white/85">
        <span className="font-medium text-white mr-1">Flock</span>
        <span className="text-white/65 tabular-nums">{count} birds</span>
        <span className="text-white/25">|</span>
        <button
          onClick={() => setPaused((p) => !p)}
          className="flex items-center gap-1 px-2 py-1 rounded-full hover:bg-white/15"
          title="OK / Space: Pause or resume"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span>{paused ? 'Resume' : 'Pause'}</span>
        </button>
        <button
          onClick={() => setCount((c) => Math.max(24, c - 12))}
          className="p-1 rounded-full hover:bg-white/15"
          title="Down arrow: -12 birds"
          aria-label="Remove 12 birds"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setCount((c) => Math.min(180, c + 12))}
          className="p-1 rounded-full hover:bg-white/15"
          title="Up arrow: +12 birds"
          aria-label="Add 12 birds"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <span className="text-white/25">|</span>
        <button
          onClick={onClose}
          className="flex items-center gap-1 px-2 py-1 rounded-full hover:bg-white/15"
          title="Esc / Back"
        >
          <X className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      </div>
    </div>
  );
}
