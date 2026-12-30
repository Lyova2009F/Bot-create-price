import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, Lock, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { AnimatedPrice } from './components/AnimatedPrice';
import { CodeDecoderModal } from './components/CodeDecoderModal';
import { LoadingScreen } from './components/LoadingScreen';
import { MechanicCard } from './components/MechanicCard';
import { ParticleBackground } from './components/ParticleBackground';
import { ProductMode, ProductPicker } from './components/ProductPicker';
import {
  MAX_TOTAL,
  MECHANICS,
  MIN_TOTAL,
  PRESET_BUNDLES,
  applyMechanicToggle,
  calculatePrice,
  encodeCombination,
  formatNumber,
  formatRub,
  pluralizeMechanics,
} from './data/mechanics';
import {
  SITE_BASE_INCLUDED,
  SITE_BASE_PRICE,
  SITE_MAX_TOTAL,
  SITE_MECHANICS,
  SITE_MIN_TOTAL,
  SITE_PRESET_BUNDLES,
  calculateSitePrice,
  encodeSiteCombination,
} from './data/siteMechanics';

const BOT_STORAGE_KEY = 'goldbot_calc_mobile_v3';
const SITE_STORAGE_KEY = 'goldbot_calc_site_v1';

function loadBotIds(): string[] {
  const fallback = ['profile', 'promocodes', 'golden-case'];
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(BOT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return fallback;
    const validIds = new Set(MECHANICS.filter((m) => !m.required).map((m) => m.id));
    return parsed.filter((id): id is string => typeof id === 'string' && validIds.has(id));
  } catch {
    return fallback;
  }
}

function loadSiteIds(): string[] {
  const fallback = ['site-status', 'site-miner'];
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(SITE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return fallback;
    const validIds = new Set(SITE_MECHANICS.map((m) => m.id));
    return parsed.filter((id): id is string => typeof id === 'string' && validIds.has(id));
  } catch {
    return fallback;
  }
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    document.body.removeChild(area);
  }
}

export default function App() {
  const initialBotIds = useMemo(() => loadBotIds(), []);
  const initialSiteIds = useMemo(() => loadSiteIds(), []);

  const [loading, setLoading] = useState(true);
  // `null` = initial choice screen (Bot vs Site)
  const [productMode, setProductMode] = useState<ProductMode | null>(null);

  const [botSelectedIds, setBotSelectedIds] = useState<string[]>(initialBotIds);
  const [siteSelectedIds, setSiteSelectedIds] = useState<string[]>(initialSiteIds);

  const [lastDelta, setLastDelta] = useState<{ amount: number; id: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [decoderOpen, setDecoderOpen] = useState(false);

  const deltaSeq = useRef(0);
  const toastTimer = useRef<number | null>(null);
  const codeTimer = useRef<number | null>(null);
  const brandTapsRef = useRef<number[]>([]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 1800);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BOT_STORAGE_KEY, JSON.stringify(botSelectedIds));
    } catch {
      // Ignore storage quota issues.
    }
  }, [botSelectedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(SITE_STORAGE_KEY, JSON.stringify(siteSelectedIds));
    } catch {
      // Ignore storage quota issues.
    }
  }, [siteSelectedIds]);

  const botPrice = useMemo(() => calculatePrice(botSelectedIds), [botSelectedIds]);
  const siteTotal = useMemo(() => calculateSitePrice(siteSelectedIds), [siteSelectedIds]);

  const botCode = useMemo(() => encodeCombination(botSelectedIds), [botSelectedIds]);
  const siteCode = useMemo(() => encodeSiteCombination(siteSelectedIds), [siteSelectedIds]);

  const activeTotal = productMode === 'site' ? siteTotal : botPrice.total;
  const activeCode = productMode === 'site' ? siteCode : botCode;

  const activeBotPresetId = useMemo(() => {
    const sorted = [...botSelectedIds].sort().join(',');
    return PRESET_BUNDLES.find((p) => [...p.ids].sort().join(',') === sorted)?.id ?? null;
  }, [botSelectedIds]);

  const activeSitePresetId = useMemo(() => {
    const sorted = [...siteSelectedIds].sort().join(',');
    return SITE_PRESET_BUNDLES.find((p) => [...p.ids].sort().join(',') === sorted)?.id ?? null;
  }, [siteSelectedIds]);

  const pushDelta = useCallback((diff: number) => {
    if (diff === 0) return;
    deltaSeq.current += 1;
    setLastDelta({ amount: diff, id: deltaSeq.current });
  }, []);

  // Triple-tap on "GoldBot Calc" opens the secret combination code decoder (works for GB- & GS-)
  const handleBrandTap = useCallback(() => {
    const now = Date.now();
    const recent = brandTapsRef.current.filter((ts) => now - ts < 1400);
    recent.push(now);
    brandTapsRef.current = recent;

    if (recent.length >= 3) {
      brandTapsRef.current = [];
      setDecoderOpen(true);
    }
  }, []);

  const handleToggleBotMechanic = useCallback(
    (id: string) => {
      const nextIds = applyMechanicToggle(botSelectedIds, id);
      const nextTotal = calculatePrice(nextIds).total;
      const diff = nextTotal - botPrice.total;
      const wasSelected = botSelectedIds.includes(id);

      setBotSelectedIds(nextIds);
      pushDelta(diff);

      if (!wasSelected) {
        const removed = botSelectedIds.filter((prevId) => !nextIds.includes(prevId));
        if (removed.length > 0) {
          const removedName = MECHANICS.find((m) => m.id === removed[0])?.name;
          if (removedName) showToast(`Заменено: ${removedName}`);
        }
      }
    },
    [botSelectedIds, botPrice.total, pushDelta, showToast],
  );

  const handleToggleSiteMechanic = useCallback(
    (id: string) => {
      const nextIds = siteSelectedIds.includes(id)
        ? siteSelectedIds.filter((x) => x !== id)
        : [...siteSelectedIds, id];
      const nextTotal = calculateSitePrice(nextIds);
      const diff = nextTotal - siteTotal;

      setSiteSelectedIds(nextIds);
      pushDelta(diff);
    },
    [siteSelectedIds, siteTotal, pushDelta],
  );

  const handleApplyBotPreset = useCallback(
    (presetId: string) => {
      const preset = PRESET_BUNDLES.find((p) => p.id === presetId);
      if (!preset) return;
      const nextTotal = calculatePrice(preset.ids).total;
      const diff = nextTotal - botPrice.total;
      setBotSelectedIds(preset.ids);
      if (diff !== 0) pushDelta(diff);
    },
    [botPrice.total, pushDelta],
  );

  const handleApplySitePreset = useCallback(
    (presetId: string) => {
      const preset = SITE_PRESET_BUNDLES.find((p) => p.id === presetId);
      if (!preset) return;
      const nextTotal = calculateSitePrice(preset.ids);
      const diff = nextTotal - siteTotal;
      setSiteSelectedIds(preset.ids);
      if (diff !== 0) pushDelta(diff);
    },
    [siteTotal, pushDelta],
  );

  const handleReset = useCallback(() => {
    if (productMode === 'site') {
      const diff = SITE_BASE_PRICE - siteTotal;
      setSiteSelectedIds([]);
      if (diff !== 0) pushDelta(diff);
      showToast(`Сброшено к базе (${formatRub(SITE_BASE_PRICE)})`);
      return;
    }
    const diff = MIN_TOTAL - botPrice.total;
    setBotSelectedIds([]);
    if (diff !== 0) pushDelta(diff);
    showToast(`Сброшено к базе (${formatRub(MIN_TOTAL)})`);
  }, [productMode, siteTotal, botPrice.total, pushDelta, showToast]);

  const handleCopyCode = useCallback(async () => {
    await copyText(activeCode);
    setCopiedCode(true);
    showToast(`Код ${activeCode} скопирован`);
    if (codeTimer.current !== null) window.clearTimeout(codeTimer.current);
    codeTimer.current = window.setTimeout(() => setCopiedCode(false), 1600);
  }, [activeCode, showToast]);

  const handleApplyDecoded = useCallback(
    (mode: ProductMode, decodedIds: string[], code: string) => {
      setLastDelta(null);
      if (mode === 'site') {
        setSiteSelectedIds(decodedIds);
      } else {
        setBotSelectedIds(decodedIds);
      }
      setProductMode(mode);
      showToast(`Загружен код ${code}`);
    },
    [showToast],
  );

  const handleSwitchMode = useCallback((nextMode: ProductMode | null) => {
    setLastDelta(null);
    setCopiedCode(false);
    setProductMode(nextMode);
  }, []);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#07080B] text-[#F2F3F5]">
      {/* Lively animated particle backdrop */}
      <ParticleBackground />

      {/* Slow cinematic loading screen */}
      {loading && <LoadingScreen onComplete={() => setLoading(false)} />}

      {/* View 0: Start Choice Screen (Telegram-бот vs Сайт / приложение) */}
      {productMode === null && (
        <ProductPicker onSelect={handleSwitchMode} onBrandTap={handleBrandTap} />
      )}

      {/* View 1 & 2: Compact portrait phone-first single-screen calculator (ZERO scroll) */}
      {productMode !== null && (
        <div className="relative z-10 mx-auto flex h-full w-full max-w-[440px] flex-col px-2.5 pb-2.5 pt-1.5 sm:px-3">
          {/* Top bar: Back + Brand (triple-tap opens decoder) + Reset */}
          <header className="flex h-10 shrink-0 items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSwitchMode(null)}
                aria-label="Вернуться к выбору"
                title="К выбору"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#242934] bg-[#10131A]/85 text-[#9BA3B2] transition-colors hover:border-[#394152] hover:text-[#F2F4F7] shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleBrandTap}
                aria-label="GoldBot Calc"
                className="font-display cursor-pointer select-none truncate text-[12.5px] font-semibold tracking-tight text-[#F6F7F9] transition-opacity active:opacity-75 whitespace-nowrap"
              >
                GoldBot Calc
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Instant Бот / Сайт switcher */}
              <div className="flex items-center rounded-lg border border-[#242934] bg-[#0F1218]/90 p-0.5">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('bot')}
                  className={`h-6 cursor-pointer rounded-md px-2 text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                    productMode === 'bot'
                      ? 'bg-[#262C38] text-[#E8B84A]'
                      : 'text-[#848C9B] hover:text-[#E2E6ED]'
                  }`}
                >
                  Бот
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode('site')}
                  className={`h-6 cursor-pointer rounded-md px-2 text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                    productMode === 'site'
                      ? 'bg-[#262C38] text-[#E8B84A]'
                      : 'text-[#848C9B] hover:text-[#E2E6ED]'
                  }`}
                >
                  Сайт
                </button>
              </div>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Сбросить выбор"
                title="Сброс"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#242934] bg-[#10131A]/85 text-[#9BA3B2] transition-colors hover:border-[#394152] hover:text-[#F2F4F7]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Central animated price stage */}
          <section className="flex shrink-0 flex-col items-center pb-2 pt-0.5 text-center">
            <AnimatedPrice value={activeTotal} lastDelta={lastDelta} />

            {productMode === 'bot' ? (
              <div className="mt-1 text-[10.5px] text-[#98A0AE]">
                Бот · {formatNumber(MIN_TOTAL)}–{formatNumber(MAX_TOTAL)} ₽ ·{' '}
                {pluralizeMechanics(botSelectedIds.length)}
                {botPrice.capDiscount > 0 ? ` · лимит −${formatNumber(botPrice.capDiscount)} ₽` : ''}
              </div>
            ) : (
              <div className="mt-1 text-[10.5px] text-[#98A0AE]">
                Сайт · {formatNumber(SITE_MIN_TOTAL)}–{formatNumber(SITE_MAX_TOTAL)} ₽ ·{' '}
                {pluralizeMechanics(siteSelectedIds.length)}
              </div>
            )}
          </section>

          {/* Unique combination code bar */}
          <div className="flex h-9 shrink-0 items-center justify-between gap-2 rounded-xl border border-[#232833]/90 bg-[#0F1219]/85 px-3 backdrop-blur-[2px]">
            <div className="flex min-w-0 items-center gap-1.5 text-[11.5px]">
              <span className="text-[#828A99]">Код сборки:</span>
              <span className="font-mono-num font-semibold tracking-wider text-[#F2C968]">
                {activeCode}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-[#313847] bg-[#191E28] px-2.5 text-[10.5px] font-medium text-[#D8DDE6] transition-colors hover:border-[#E8B84A]/50 hover:text-[#F6D57E] whitespace-nowrap shrink-0"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3 w-3 text-[#E8B84A]" aria-hidden="true" />
                  Ок
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  Копия
                </>
              )}
            </button>
          </div>

          {/* Mechanics Grid: Bot (2×7) OR Site (Base banner + 2×4) */}
          {productMode === 'bot' ? (
            <section
              aria-label="Механики Telegram-бота"
              className="mt-2 grid min-h-0 flex-1 grid-cols-2 grid-rows-7 gap-1.5"
            >
              {MECHANICS.map((item) => (
                <MechanicCard
                  key={item.id}
                  item={item}
                  selected={Boolean(item.required) || botSelectedIds.includes(item.id)}
                  onToggle={handleToggleBotMechanic}
                />
              ))}
            </section>
          ) : (
            <section
              aria-label="Механики сайта и приложения"
              className="mt-2 grid min-h-0 flex-1 grid-cols-2 grid-rows-5 gap-1.5"
            >
              {/* Full-width locked base banner (750 ₽) */}
              <div className="col-span-2 flex h-full min-h-0 flex-col justify-between rounded-xl border border-[#E8B84A]/35 bg-[#18150F]/86 px-3 py-2 backdrop-blur-[2px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#F6EFE0]">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#E8B84A]" aria-hidden="true" />
                    База сайта (всегда включено)
                  </div>
                  <span className="font-mono-num text-[12.5px] font-bold text-[#E8B84A]">
                    {formatRub(SITE_BASE_PRICE)}
                  </span>
                </div>
                <div className="text-[10.5px] leading-snug text-[#BFB08C]">
                  {SITE_BASE_INCLUDED.join(' · ')}
                </div>
              </div>

              {/* 7 selectable optional site mechanics (all can be combined freely) */}
              {SITE_MECHANICS.map((item) => {
                const selected = siteSelectedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleToggleSiteMechanic(item.id)}
                    aria-pressed={selected}
                    className={`group relative flex h-full min-h-0 cursor-pointer flex-col justify-between rounded-xl border px-3 py-2 text-left backdrop-blur-[2px] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E8B84A] active:scale-[0.97] ${
                      selected
                        ? 'border-[#616A7B] bg-[#303642]/92 text-[#C2C8D3]'
                        : 'border-[#242934]/95 bg-[#10131A]/82 text-[#F1F3F6] hover:border-[#3E4554] hover:bg-[#171B24]/90'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="min-w-0">
                        <div
                          className={`truncate text-[12px] font-semibold leading-tight transition-colors ${
                            selected ? 'text-[#C8CDD8]' : 'text-[#F2F4F7]'
                          }`}
                        >
                          {item.name}
                        </div>
                        <div
                          className={`mt-0.5 truncate text-[10px] leading-tight transition-colors ${
                            selected ? 'text-[#969DAA]' : 'text-[#7F8898]'
                          }`}
                        >
                          {item.shortDesc}
                        </div>
                      </div>
                      <span
                        className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors ${
                          selected
                            ? 'border-[#7A8496] bg-[#454D5C] text-[#E3E7EE]'
                            : 'border-[#2F3644] bg-[#181C24] text-[#8E96A5] group-hover:border-[#E8B84A]/50 group-hover:text-[#E8B84A]'
                        }`}
                        aria-hidden="true"
                      >
                        {selected ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Plus className="h-3 w-3" />
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-mono-num text-[12px] font-semibold transition-colors ${
                          selected ? 'text-[#CDD2DC]' : 'text-[#E8B84A]'
                        }`}
                      >
                        +{formatRub(item.price)}
                      </span>
                      <span
                        className={`text-[9.5px] font-medium whitespace-nowrap transition-colors ${
                          selected ? 'text-[#B2B9C6]' : 'text-[#6F7786]'
                        }`}
                      >
                        {selected ? 'выбрано' : item.tag || 'добавить'}
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* 8th slot: Negotiable custom mechanics info card */}
              <div className="flex h-full min-h-0 flex-col justify-between rounded-xl border border-dashed border-[#343B49] bg-[#0E1117]/75 px-3 py-2 text-left backdrop-blur-[2px]">
                <div className="flex items-start justify-between gap-1.5">
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-semibold leading-tight text-[#DCE0E8]">
                      Другие механики
                    </div>
                    <div className="mt-0.5 truncate text-[10px] leading-tight text-[#7D8595]">
                      Любые доп. функции
                    </div>
                  </div>
                  <Sparkles
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B99A52]"
                    aria-hidden="true"
                  />
                </div>
                <div className="text-[11px] font-medium text-[#C7A658]">Цена договорная</div>
              </div>
            </section>
          )}

          {/* Bottom compact presets bar */}
          <footer className="mt-2 grid h-9 shrink-0 grid-cols-4 gap-1.5">
            {productMode === 'bot'
              ? PRESET_BUNDLES.map((preset) => {
                  const active = activeBotPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyBotPreset(preset.id)}
                      className={`h-9 cursor-pointer rounded-xl border text-[11.5px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#E8B84A] ${
                        active
                          ? 'border-[#E8B84A]/60 bg-[#1D1911]/90 text-[#E8B84A]'
                          : 'border-[#232833] bg-[#10131A]/85 text-[#9AA2B1] hover:text-[#F2F4F7]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })
              : SITE_PRESET_BUNDLES.map((preset) => {
                  const active = activeSitePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplySitePreset(preset.id)}
                      className={`h-9 cursor-pointer rounded-xl border text-[11.5px] font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#E8B84A] ${
                        active
                          ? 'border-[#E8B84A]/60 bg-[#1D1911]/90 text-[#E8B84A]'
                          : 'border-[#232833] bg-[#10131A]/85 text-[#9AA2B1] hover:text-[#F2F4F7]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
          </footer>
        </div>
      )}

      {/* Secret triple-tap Code Decoder Modal (decodes BOTH GB- and GS- codes) */}
      <CodeDecoderModal
        open={decoderOpen}
        currentCode={activeCode}
        onClose={() => setDecoderOpen(false)}
        onApplyCombination={handleApplyDecoded}
      />

      {/* Non-blocking compact toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-in pointer-events-none fixed bottom-13 left-1/2 z-40 rounded-lg border border-[#384050] bg-[#151922]/95 px-3 py-1.5 text-[11px] font-medium text-[#F2F4F7] shadow-xl backdrop-blur-sm whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
