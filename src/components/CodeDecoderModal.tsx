import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, KeyRound, Lock, X } from 'lucide-react';
import {
  MECHANICS,
  calculatePrice,
  decodeCombination,
  formatRub,
} from '../data/mechanics';
import {
  SITE_BASE_INCLUDED,
  SITE_BASE_PRICE,
  SITE_MECHANICS,
  calculateSitePrice,
  decodeSiteCombination,
} from '../data/siteMechanics';
import { ProductMode } from './ProductPicker';

interface CodeDecoderModalProps {
  open: boolean;
  currentCode: string;
  onClose: () => void;
  onApplyCombination: (mode: ProductMode, selectedIds: string[], code: string) => void;
}

type UnifiedDecode =
  | { ok: false; error: string }
  | { ok: true; mode: 'bot'; code: string; selectedIds: string[] }
  | { ok: true; mode: 'site'; code: string; selectedIds: string[] };

function decodeAny(raw: string): UnifiedDecode {
  const upper = raw.toUpperCase().trim();
  const compact = upper.replace(/[^A-Z0-9]/g, '');

  if (compact.startsWith('GS')) {
    const res = decodeSiteCombination(upper);
    if (res.ok) return { ok: true, mode: 'site', code: res.code, selectedIds: res.selectedIds };
    return { ok: false, error: res.error || 'Код сайта не найден' };
  }

  if (compact.startsWith('GB')) {
    const res = decodeCombination(upper);
    if (res.ok) return { ok: true, mode: 'bot', code: res.code, selectedIds: res.selectedIds };
    return { ok: false, error: res.error || 'Код бота не найден' };
  }

  // Try bot first, then site if no prefix given
  const botTry = decodeCombination(upper);
  if (botTry.ok) return { ok: true, mode: 'bot', code: botTry.code, selectedIds: botTry.selectedIds };

  const siteTry = decodeSiteCombination(upper);
  if (siteTry.ok) return { ok: true, mode: 'site', code: siteTry.code, selectedIds: siteTry.selectedIds };

  return { ok: false, error: botTry.error || 'Код не найден — проверьте символы' };
}

export function CodeDecoderModal({
  open,
  currentCode,
  onClose,
  onApplyCombination,
}: CodeDecoderModalProps) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<UnifiedDecode | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setResult(null);
      setInput('');
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setResult(decodeAny(input));
  };

  const botBaseItems = MECHANICS.filter((m) => m.required);
  const botSelectedItems =
    result?.ok && result.mode === 'bot'
      ? MECHANICS.filter((m) => !m.required && result.selectedIds.includes(m.id))
      : [];
  const botPrice = result?.ok && result.mode === 'bot' ? calculatePrice(result.selectedIds) : null;

  const siteSelectedItems =
    result?.ok && result.mode === 'site'
      ? SITE_MECHANICS.filter((m) => result.selectedIds.includes(m.id))
      : [];
  const sitePrice =
    result?.ok && result.mode === 'site' ? calculateSitePrice(result.selectedIds) : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="decoder-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[390px] rounded-2xl border border-[#2C323E] bg-[#0F1218] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#E8B84A]" aria-hidden="true" />
            <h2 id="decoder-title" className="font-display text-sm font-semibold text-[#F4F5F7]">
              Проверка кода
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="cursor-pointer rounded-lg p-1.5 text-[#8A92A2] transition-colors hover:bg-[#1B202A] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-1.5 text-[11px] leading-relaxed text-[#8E96A5]">
          Введите код сборки бота («GB-») или сайта («GS-»), например{' '}
          <button
            type="button"
            onClick={() => {
              setInput(currentCode);
              setResult(decodeAny(currentCode));
            }}
            className="font-mono-num cursor-pointer text-[#E8B84A] underline-offset-2 hover:underline"
          >
            {currentCode}
          </button>
          .
        </p>

        <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            placeholder="GB-XXXX / GS-XXXX"
            maxLength={10}
            autoComplete="off"
            spellCheck={false}
            className="font-mono-num h-10 min-w-0 flex-1 rounded-xl border border-[#2D3442] bg-[#161A22] px-3 text-sm font-semibold uppercase tracking-wider text-[#F4F5F7] placeholder-[#616978] focus:border-[#E8B84A] focus:outline-none"
          />
          <button
            type="submit"
            className="h-10 cursor-pointer rounded-xl bg-[#E8B84A] px-3.5 text-xs font-semibold text-[#111216] transition-colors hover:bg-[#F2C968] whitespace-nowrap shrink-0"
          >
            Открыть
          </button>
        </form>

        {result && !result.ok && (
          <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {result.error}
          </div>
        )}

        {result && result.ok && (
          <div className="mt-3 rounded-xl border border-[#252B36] bg-[#141820] p-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#222732] pb-2">
              <div className="flex flex-col">
                <span className="font-mono-num text-xs font-semibold text-[#E8B84A]">
                  {result.code}
                </span>
                <span className="text-[10px] text-[#8E96A5]">
                  {result.mode === 'bot' ? 'Telegram-бот' : 'Сайт / приложение'}
                </span>
              </div>
              <span className="font-display font-mono-num text-base font-bold text-[#F5F6F8]">
                {result.mode === 'bot' && botPrice ? formatRub(botPrice.total) : null}
                {result.mode === 'site' && sitePrice !== null ? formatRub(sitePrice) : null}
              </span>
            </div>

            <div className="mt-2 max-h-[210px] space-y-1 overflow-y-auto pr-1">
              {result.mode === 'bot' && (
                <>
                  {botBaseItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-[12px] text-[#C8BE9F]"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Lock className="h-3 w-3 shrink-0 text-[#E8B84A]" aria-hidden="true" />
                        {item.name}
                      </span>
                      <span className="font-mono-num shrink-0 text-[#E8B84A]">
                        {item.price > 0 ? formatRub(item.price) : 'база'}
                      </span>
                    </div>
                  ))}
                  {botSelectedItems.length === 0 ? (
                    <div className="pt-1 text-[11px] text-[#7D8594]">
                      Минимальная сборка без доп. механик.
                    </div>
                  ) : (
                    botSelectedItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 text-[12px] text-[#D8DDE6]"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Check className="h-3 w-3 shrink-0 text-[#8F99AB]" aria-hidden="true" />
                          {item.name}
                        </span>
                        <span className="font-mono-num shrink-0 text-[#AAB2C0]">
                          {formatRub(item.price)}
                        </span>
                      </div>
                    ))
                  )}
                  {botPrice && botPrice.capDiscount > 0 && (
                    <div className="flex items-center justify-between gap-2 border-t border-[#222732] pt-1.5 text-[11px] text-[#C7A658]">
                      <span>Лимит макс. цены (4 700 ₽)</span>
                      <span className="font-mono-num">−{formatRub(botPrice.capDiscount)}</span>
                    </div>
                  )}
                </>
              )}

              {result.mode === 'site' && (
                <>
                  <div className="flex items-center justify-between gap-2 text-[12px] text-[#C8BE9F]">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Lock className="h-3 w-3 shrink-0 text-[#E8B84A]" aria-hidden="true" />
                      База ({SITE_BASE_INCLUDED.join(', ')})
                    </span>
                    <span className="font-mono-num shrink-0 text-[#E8B84A]">
                      {formatRub(SITE_BASE_PRICE)}
                    </span>
                  </div>
                  {siteSelectedItems.length === 0 ? (
                    <div className="pt-1 text-[11px] text-[#7D8594]">
                      Минимальная сборка сайта (только база).
                    </div>
                  ) : (
                    siteSelectedItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 text-[12px] text-[#D8DDE6]"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Check className="h-3 w-3 shrink-0 text-[#8F99AB]" aria-hidden="true" />
                          {item.name}
                        </span>
                        <span className="font-mono-num shrink-0 text-[#AAB2C0]">
                          {formatRub(item.price)}
                        </span>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onApplyCombination(result.mode, result.selectedIds, result.code);
                onClose();
              }}
              className="mt-3 flex h-9 w-full cursor-pointer items-center justify-center rounded-lg border border-[#E8B84A]/50 bg-[#1F1B13] text-xs font-semibold text-[#F2C968] transition-colors hover:bg-[#2A2418]"
            >
              Применить эту комбинацию
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
