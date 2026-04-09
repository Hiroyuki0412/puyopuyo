import { useEffect, useRef } from 'react';
import type { PuyoColor } from '../types/game';

export interface PoppingCell {
  row: number;
  col: number;
  color: PuyoColor;
}

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  size: number;
  color: string;
  life: number;   // 0 → 1 (start full, decay to 0)
}

const COLOR_HEX: Record<PuyoColor, string> = {
  red:    '#ff4466',
  blue:   '#4488ff',
  green:  '#44ee88',
  yellow: '#ffdd22',
  purple: '#cc44ff',
};

// Must match GameBoard.css layout: repeat(6/12, 52px), gap 2px, padding 6px
const CELL_STEP = 54; // 52 + 2
const PAD       = 6;
const HALF_CELL = 26; // 52 / 2

// Canvas dimensions = board inner area
// width:  PAD*2 + 6*52 + 5*2 = 334
// height: PAD*2 + 12*52 + 11*2 = 658
const CW = 334;
const CH = 658;

function cellCenter(row: number, col: number) {
  return {
    x: PAD + col * CELL_STEP + HALF_CELL,
    y: PAD + row * CELL_STEP + HALF_CELL,
  };
}

export function ParticleCanvas({ poppingCells }: { poppingCells: PoppingCell[] }) {
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const particles   = useRef<Particle[]>([]);
  const rafRef      = useRef(0);
  const prevKey     = useRef('');

  // Spawn new particles whenever poppingCells changes
  useEffect(() => {
    if (poppingCells.length === 0) return;
    const key = poppingCells.map(c => `${c.row},${c.col}`).join('|');
    if (key === prevKey.current) return;
    prevKey.current = key;

    poppingCells.forEach(({ row, col, color }) => {
      const { x: cx, y: cy } = cellCenter(row, col);
      const hex = COLOR_HEX[color];

      // 14 particles per popping cell
      for (let i = 0; i < 14; i++) {
        const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.4;
        const speed = 1.8 + Math.random() * 3.8;
        particles.current.push({
          x: cx + (Math.random() - 0.5) * 8,
          y: cy + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,   // slight upward bias
          size: 2.5 + Math.random() * 3.5,
          color: hex,
          life: 1,
        });
      }
    });
  }, [poppingCells]);

  // RAF animation loop (runs once on mount)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const loop = () => {
      ctx.clearRect(0, 0, CW, CH);
      particles.current = particles.current.filter(p => p.life > 0);

      for (const p of particles.current) {
        p.x  += p.vx;
        p.y  += p.vy;
        p.vy += 0.13;   // gravity
        p.vx *= 0.97;   // air friction
        p.life -= 0.024;

        const a = Math.max(0, p.life);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.shadowBlur  = 12;
        ctx.shadowColor = p.color;
        ctx.fillStyle   = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={CW}
      height={CH}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 6,
        borderRadius: '12px',
      }}
    />
  );
}
