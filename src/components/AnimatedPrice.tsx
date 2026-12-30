import { useEffect, useRef, useState } from 'react';
import { formatNumber } from '../data/mechanics';

interface AnimatedPriceProps {
  value: number;
  lastDelta: { amount: number; id: number } | null;
}

export function AnimatedPrice({ value, lastDelta }: AnimatedPriceProps) {
  const [renderedText, setRenderedText] = useState(() => formatNumber(value));
  const displayedNumRef = useRef(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const target = Math.max(0, Math.round(value));
    const from = displayedNumRef.current;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || from === target) {
      displayedNumRef.current = target;
      setRenderedText(formatNumber(target));
      return;
    }

    const startTime = performance.now();
    const duration = 560;

    const frame = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      if (t >= 1) {
        displayedNumRef.current = target;
        setRenderedText(formatNumber(target));
        rafRef.current = null;
        return;
      }

      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(from + (target - from) * eased);
      displayedNumRef.current = current;
      setRenderedText(formatNumber(current));
      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [value]);

  return (
    <div className="relative flex w-full flex-col items-center justify-center">
      {/* Compact floating delta indicator */}
      <div className="pointer-events-none relative h-5 w-full overflow-visible">
        {lastDelta && (
          <span
            key={lastDelta.id}
            className={`animate-delta-float font-mono-num absolute left-1/2 top-0 text-[12px] font-semibold whitespace-nowrap ${
              lastDelta.amount > 0 ? 'text-[#F2C968]' : 'text-[#A0A8B8]'
            }`}
          >
            {lastDelta.amount > 0
              ? `+${formatNumber(lastDelta.amount)} ₽`
              : `−${formatNumber(Math.abs(lastDelta.amount))} ₽`}
          </span>
        )}
      </div>

      {/* Main smooth animated price */}
      <div className="flex items-baseline justify-center gap-1.5">
        <span
          className="font-display font-mono-num font-bold tracking-tight text-[#F7F8FA]"
          style={{
            fontSize: 'clamp(2.45rem, 11.5vw, 3.45rem)',
            lineHeight: 1.15,
            fontVariantNumeric: 'tabular-nums',
            textShadow: '0 0 40px rgba(232, 184, 74, 0.24)',
          }}
        >
          {renderedText}
        </span>
        <span
          className="font-display font-semibold text-[#E8B84A] select-none"
          style={{ fontSize: 'clamp(1.4rem, 6vw, 2rem)', lineHeight: 1 }}
          aria-hidden="true"
        >
          ₽
        </span>
      </div>
    </div>
  );
}
