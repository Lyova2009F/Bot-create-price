import { useEffect, useRef, useState } from 'react';

interface LoadingScreenProps {
  onComplete: () => void;
}

const DURATION_MS = 3800;
const FADE_MS = 650;

const STAGES = [
  { threshold: 0, text: 'Запуск модулей' },
  { threshold: 28, text: 'Загрузка тарифов Standoff 2' },
  { threshold: 62, text: 'Генерация кодов комбинаций' },
  { threshold: 90, text: 'Готово к расчёту' },
];

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    let exitTimer: number | null = null;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / DURATION_MS);
      // Smooth slight ease so 0->100 feels snappy and weighted
      const eased = 1 - Math.pow(1 - ratio, 1.55);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        setExiting(true);
        exitTimer = window.setTimeout(() => {
          onCompleteRef.current();
        }, FADE_MS);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (exitTimer !== null) window.clearTimeout(exitTimer);
    };
  }, []);

  // Converging gold spark vortex canvas inside the splash screen
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const onResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', onResize);

    interface Spark {
      angle: number;
      radius: number;
      speed: number;
      radialVel: number;
      size: number;
      alpha: number;
      hue: string;
    }

    const sparks: Spark[] = Array.from({ length: 64 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 64 + Math.random() * 0.2,
      radius: 90 + Math.random() * 210,
      speed: (i % 2 === 0 ? 1 : -1) * (0.0026 + Math.random() * 0.0055),
      radialVel: -(0.12 + Math.random() * 0.18),
      size: 1.1 + Math.random() * 2.1,
      alpha: 0.34 + Math.random() * 0.5,
      hue: i % 3 === 0 ? 'rgba(248, 219, 134,' : 'rgba(232, 184, 74,',
    }));

    const startTime = performance.now();
    let raf = 0;

    const draw = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / DURATION_MS);
      const cx = w / 2;
      const cy = h / 2 - 14;

      ctx.clearRect(0, 0, w, h);

      // Central expanding gold aura
      const auraR = 95 + t * 140;
      const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraR);
      aura.addColorStop(0, `rgba(232, 184, 74, ${0.18 + Math.sin(t * Math.PI) * 0.14})`);
      aura.addColorStop(0.5, 'rgba(232, 184, 74, 0.05)');
      aura.addColorStop(1, 'rgba(7, 8, 11, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Slow breathing shockwave rings
      for (let r = 0; r < 2; r++) {
        const wave = ((elapsed / 3200) + r * 0.5) % 1;
        ctx.strokeStyle = `rgba(232, 184, 74, ${(1 - wave) * 0.2})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx, cy, 52 + wave * 130, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Gently drifting orbiting sparks with soft trails
      sparks.forEach((s) => {
        s.angle += s.speed * (1 + t * 0.35);
        s.radius += s.radialVel;
        if (s.radius < 40) {
          s.radius = 180 + Math.random() * 140;
          s.angle = Math.random() * Math.PI * 2;
        }

        const x = cx + Math.cos(s.angle) * s.radius;
        const y = cy + Math.sin(s.angle) * s.radius;
        const tx = cx + Math.cos(s.angle - s.speed * 14) * (s.radius + 9);
        const ty = cy + Math.sin(s.angle - s.speed * 14) * (s.radius + 9);

        ctx.strokeStyle = `${s.hue} ${(s.alpha * 0.42).toFixed(3)})`;
        ctx.lineWidth = s.size * 0.7;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.fillStyle = `${s.hue} ${s.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, s.size, 0, Math.PI * 2);
        ctx.fill();
      });

      if (elapsed < DURATION_MS + FADE_MS) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const currentStage =
    [...STAGES].reverse().find((s) => progress >= s.threshold)?.text || STAGES[0].text;

  return (
    <div
      role="status"
      aria-label="Загрузка GoldBot Calc"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#06070A] transition-all duration-[650ms] ease-out ${
        exiting ? 'pointer-events-none scale-[1.04] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Animated hex grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 48%, rgba(232,184,74,0.16), transparent 56%), linear-gradient(rgba(232,184,74,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(232,184,74,0.06) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 34px 34px, 34px 34px',
        }}
      />

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <div className="relative z-10 flex w-full max-w-[300px] flex-col items-center px-6 text-center">
        {/* Animated precision emblem */}
        <div className="relative flex h-28 w-28 items-center justify-center">
          {/* Outer dashed rotating ring */}
          <svg
            viewBox="0 0 120 120"
            className="loader-spin-slow absolute inset-0 h-full w-full text-[#E8B84A]/45"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="55"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.1"
              strokeDasharray="6 9"
            />
          </svg>

          {/* Counter-rotating inner arc ring */}
          <svg
            viewBox="0 0 120 120"
            className="loader-spin-reverse absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)] text-[#F6D57E]/75"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeDasharray="48 34 18 34"
              strokeLinecap="round"
            />
          </svg>

          {/* Hexagon emblem drawing itself */}
          <svg
            viewBox="0 0 80 80"
            className="relative h-16 w-16 drop-shadow-[0_0_18px_rgba(232,184,74,0.45)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="goldHexGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F9DF8B" />
                <stop offset="50%" stopColor="#E8B84A" />
                <stop offset="100%" stopColor="#B88725" />
              </linearGradient>
            </defs>
            <polygon
              points="40,6 70,23 70,57 40,74 10,57 10,23"
              fill="rgba(232,184,74,0.09)"
              stroke="url(#goldHexGrad)"
              strokeWidth="2.4"
              strokeLinejoin="round"
              className="loader-hex-draw"
            />
            <path
              d="M40 22 L52 40 L40 58 L28 40 Z"
              fill="url(#goldHexGrad)"
              className="loader-diamond-pulse"
            />
          </svg>
        </div>

        {/* Brand reveal with metallic shimmer */}
        <div className="loader-title-rise mt-5">
          <h1 className="loader-shimmer-text font-display text-2xl font-bold tracking-tight">
            GoldBot Calc
          </h1>
          <p className="mt-1.5 text-[11px] font-medium tracking-wide text-[#B7A67E]">
            Telegram-бот Standoff 2
          </p>
        </div>

        {/* Progress bar & percentage */}
        <div className="mt-7 w-full">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="text-[#9CA3B2] transition-opacity duration-200">{currentStage}</span>
            <span className="font-mono-num font-semibold text-[#E8B84A]">{progress}%</span>
          </div>

          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#1B1F27]">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-[#B88424] via-[#F2C968] to-[#FFF0B3]"
              style={{
                width: `${progress}%`,
                boxShadow: '0 0 14px rgba(232,184,74,0.75)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
