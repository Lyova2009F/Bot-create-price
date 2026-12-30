import { ArrowRight, Globe, Send } from 'lucide-react';
import { MAX_TOTAL, MIN_TOTAL, formatNumber } from '../data/mechanics';
import { SITE_MAX_TOTAL, SITE_MIN_TOTAL } from '../data/siteMechanics';

export type ProductMode = 'bot' | 'site';

interface ProductPickerProps {
  onSelect: (mode: ProductMode) => void;
  onBrandTap: () => void;
}

export function ProductPicker({ onSelect, onBrandTap }: ProductPickerProps) {
  return (
    <div className="relative z-10 mx-auto flex h-full w-full max-w-[440px] flex-col px-3.5 pb-6 pt-2">
      {/* Top wordmark (triple-tap opens decoder too) */}
      <header className="flex h-10 shrink-0 items-center justify-center">
        <button
          type="button"
          onClick={onBrandTap}
          aria-label="GoldBot Calc"
          className="font-display cursor-pointer select-none text-[14px] font-semibold tracking-tight text-[#F6F7F9] transition-opacity active:opacity-75 whitespace-nowrap"
        >
          GoldBot Calc
        </button>
      </header>

      {/* Center picker cards */}
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <div className="text-center">
          <p className="text-[11px] font-medium tracking-wide text-[#B4A37C]">
            Продажа голды Standoff 2
          </p>
          <h1 className="font-display mt-1.5 text-[22px] font-bold tracking-tight text-[#F6F7F9]">
            Выберите формат
          </h1>
          <p className="mt-1.5 text-[12px] text-[#8F97A6]">
            Посчитайте стоимость нужной сборки — переключиться можно в любой момент
          </p>
        </div>

        <div className="flex w-full flex-col gap-3">
          {/* Option 1: Telegram-бот */}
          <button
            type="button"
            onClick={() => onSelect('bot')}
            className="group relative flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#2B313E] bg-[#10141C]/86 p-4 text-left backdrop-blur-[3px] transition-all duration-150 hover:border-[#E8B84A]/60 hover:bg-[#171B24]/92 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84A]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E8B84A]/35 bg-[#1B1811] text-[#E8B84A] transition-colors group-hover:bg-[#262013]">
                <Send className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-[14.5px] font-semibold text-[#F6F7F9]">
                  Telegram-бот
                </div>
                <div className="mt-0.5 text-[11px] text-[#8E96A5]">
                  Продажа, бонусы, игры и админка
                </div>
                <div className="font-mono-num mt-1.5 text-[12px] font-semibold text-[#E8B84A]">
                  {formatNumber(MIN_TOTAL)} – {formatNumber(MAX_TOTAL)} ₽
                </div>
              </div>
            </div>
            <ArrowRight
              className="h-4.5 w-4.5 shrink-0 text-[#6F7888] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#E8B84A]"
              aria-hidden="true"
            />
          </button>

          {/* Option 2: Сайт / приложение */}
          <button
            type="button"
            onClick={() => onSelect('site')}
            className="group relative flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#2B313E] bg-[#10141C]/86 p-4 text-left backdrop-blur-[3px] transition-all duration-150 hover:border-[#E8B84A]/60 hover:bg-[#171B24]/92 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8B84A]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E8B84A]/35 bg-[#1B1811] text-[#E8B84A] transition-colors group-hover:bg-[#262013]">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-[14.5px] font-semibold text-[#F6F7F9]">
                  Сайт / приложение
                </div>
                <div className="mt-0.5 text-[11px] text-[#8E96A5]">
                  База 750 ₽, статус, минёр и бонусы
                </div>
                <div className="font-mono-num mt-1.5 text-[12px] font-semibold text-[#E8B84A]">
                  {formatNumber(SITE_MIN_TOTAL)} – {formatNumber(SITE_MAX_TOTAL)} ₽
                </div>
              </div>
            </div>
            <ArrowRight
              className="h-4.5 w-4.5 shrink-0 text-[#6F7888] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#E8B84A]"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Quiet bottom hint */}
      <footer className="shrink-0 text-center text-[10.5px] text-[#6E7685]">
        Возможны дополнительные механики по договорённости
      </footer>
    </div>
  );
}
