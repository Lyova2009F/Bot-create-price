import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  baseAlpha: number;
  phase: number;
  twinkleSpeed: number;
  layer: 0 | 1 | 2;
  color: string;
  isDiamond: boolean;
}

interface LightBeam {
  x: number;
  width: number;
  speed: number;
  alpha: number;
  angle: number;
}

const GOLD_PALETTE = [
  'rgba(232, 184, 74,',
  'rgba(248, 215, 124,',
  'rgba(204, 152, 48,',
  'rgba(220, 224, 236,',
];

export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const particleCount = Math.min(110, Math.max(62, Math.floor((width * height) / 12000)));
    const particles: Particle[] = [];

    for (let i = 0; i < particleCount; i++) {
      const layer = (i % 5 === 0 ? 2 : i % 2 === 0 ? 1 : 0) as 0 | 1 | 2;
      const speedScale = layer === 0 ? 0.19 : layer === 1 ? 0.41 : 0.64;
      const size =
        layer === 0
          ? 0.9 + Math.random() * 1.0
          : layer === 1
            ? 1.45 + Math.random() * 1.45
            : 2.3 + Math.random() * 2.1;
      const baseAlpha =
        layer === 0
          ? 0.18 + Math.random() * 0.2
          : layer === 1
            ? 0.34 + Math.random() * 0.34
            : 0.16 + Math.random() * 0.22;

      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.34) * speedScale * 0.85,
        vy: -(0.22 + Math.random() * 0.58) * speedScale,
        size,
        alpha: baseAlpha,
        baseAlpha,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.5 + Math.random() * 1.6,
        layer,
        color:
          layer === 0 && Math.random() > 0.52
            ? GOLD_PALETTE[3]
            : GOLD_PALETTE[Math.floor(Math.random() * 3)],
        isDiamond: layer === 1 && i % 6 === 0,
      });
    }

    const beams: LightBeam[] = [
      { x: width * 0.12, width: 155, speed: 0.1, alpha: 0.04, angle: 0.34 },
      { x: width * 0.58, width: 225, speed: 0.068, alpha: 0.028, angle: 0.34 },
      { x: width * 0.92, width: 115, speed: 0.135, alpha: 0.036, angle: 0.34 },
    ];

    let rafId = 0;
    let gridOffset = 0;
    let time = 0;
    let paused = false;

    const drawHexGrid = () => {
      const hexSize = 36;
      const hStep = hexSize * 1.732;
      const vStep = hexSize * 1.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 184, 74, 0.038)';
      ctx.lineWidth = 0.72;

      const startY = (gridOffset % vStep) - vStep;
      let row = 0;
      for (let y = startY; y < height + vStep; y += vStep) {
        const offsetX = row % 2 === 0 ? 0 : hStep / 2;
        for (let x = -hStep + offsetX; x < width + hStep; x += hStep) {
          ctx.beginPath();
          for (let s = 0; s < 6; s++) {
            const ang = (Math.PI / 3) * s + Math.PI / 6;
            const px = x + Math.cos(ang) * (hexSize * 0.92);
            const py = y + Math.sin(ang) * (hexSize * 0.92);
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        row++;
      }
      ctx.restore();
    };

    const drawAtmosphere = () => {
      // Rich deep obsidian backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#07080B');
      bg.addColorStop(0.32, '#0C0D12');
      bg.addColorStop(0.75, '#090A0F');
      bg.addColorStop(1, '#06070A');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Lively warm golden spotlight softly drifting behind central price
      const pulse = 1 + Math.sin(time * 0.68) * 0.075;
      const driftX = Math.sin(time * 0.32) * 26;
      const spot = ctx.createRadialGradient(
        width * 0.5 + driftX,
        height * 0.16,
        8,
        width * 0.5 + driftX,
        height * 0.16,
        Math.max(width, height) * 0.46 * pulse,
      );
      spot.addColorStop(0, 'rgba(232, 184, 74, 0.17)');
      spot.addColorStop(0.38, 'rgba(196, 144, 44, 0.055)');
      spot.addColorStop(1, 'rgba(7, 8, 11, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, width, height);

      // Subtle cool obsidian bottom glow for depth separation
      const rim = ctx.createRadialGradient(
        width * 0.5 - driftX * 0.6,
        height * 1.04,
        20,
        width * 0.5 - driftX * 0.6,
        height * 1.04,
        Math.max(width, height) * 0.52,
      );
      rim.addColorStop(0, 'rgba(110, 128, 168, 0.1)');
      rim.addColorStop(1, 'rgba(7, 8, 11, 0)');
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, width, height);
    };

    const drawBeams = () => {
      beams.forEach((beam) => {
        ctx.save();
        ctx.translate(beam.x, -60);
        ctx.rotate(beam.angle);
        const grad = ctx.createLinearGradient(0, 0, beam.width, 0);
        grad.addColorStop(0, 'rgba(232, 184, 74, 0)');
        grad.addColorStop(0.5, `rgba(232, 184, 74, ${beam.alpha})`);
        grad.addColorStop(1, 'rgba(232, 184, 74, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, -100, beam.width, height * 1.7);
        ctx.restore();

        if (!prefersReducedMotion) {
          beam.x += beam.speed;
          if (beam.x > width + 320) {
            beam.x = -beam.width - 210;
          }
        }
      });
    };

    const renderFrame = () => {
      if (paused) return;
      time += 0.016;
      if (!prefersReducedMotion) {
        gridOffset += 0.17;
      }

      drawAtmosphere();
      drawHexGrid();
      drawBeams();

      // Luminous constellation lines connecting nearby mid-layer sparks
      const midParticles = particles.filter((p) => p.layer === 1);
      ctx.lineWidth = 0.7;
      for (let i = 0; i < midParticles.length; i++) {
        const a = midParticles[i];
        for (let j = i + 1; j < midParticles.length; j++) {
          const b = midParticles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 10400) {
            const dist = Math.sqrt(distSq);
            const lineAlpha = (1 - dist / 102) * 0.135;
            ctx.strokeStyle = `rgba(232, 184, 74, ${lineAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw & update flying embers, sparks, and subtle diamond facets
      particles.forEach((p) => {
        if (!prefersReducedMotion) {
          p.x += p.vx + Math.sin(time * 0.95 + p.phase) * 0.11;
          p.y += p.vy;
          p.alpha = p.baseAlpha * (0.68 + Math.sin(time * p.twinkleSpeed + p.phase) * 0.32);

          if (p.y < -20) {
            p.y = height + 16;
            p.x = Math.random() * width;
          }
          if (p.x < -20) p.x = width + 16;
          if (p.x > width + 20) p.x = -16;
        }

        // Crisp motion trail on mid-layer sparks
        if (p.layer === 1) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 12, p.y - p.vy * 15);
          ctx.strokeStyle = `${p.color} ${(p.alpha * 0.48).toFixed(3)})`;
          ctx.lineWidth = p.size * 0.72;
          ctx.stroke();
        }

        // Soft glowing aura halo
        if (p.layer >= 1) {
          const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3.8);
          halo.addColorStop(0, `${p.color} ${(p.alpha * 0.7).toFixed(3)})`);
          halo.addColorStop(1, `${p.color} 0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Bright core: subtle rising diamond facet for select mid sparks
        ctx.fillStyle = `${p.color} ${Math.min(1, p.alpha * 1.32).toFixed(3)})`;
        if (p.isDiamond) {
          const d = p.size * 1.6;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - d);
          ctx.lineTo(p.x + d * 0.75, p.y);
          ctx.lineTo(p.x, p.y + d);
          ctx.lineTo(p.x - d * 0.75, p.y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        paused = true;
        cancelAnimationFrame(rafId);
      } else {
        paused = false;
        if (!prefersReducedMotion) {
          rafId = requestAnimationFrame(renderFrame);
        }
      }
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);
    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
