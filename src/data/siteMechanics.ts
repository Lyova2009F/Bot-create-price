export interface SiteMechanicItem {
  id: string;
  name: string;
  shortDesc: string;
  price: number;
  tag?: string;
}

export interface SitePresetBundle {
  id: string;
  label: string;
  ids: string[];
}

export const SITE_BASE_PRICE = 750;
export const SITE_MIN_TOTAL = 750;
export const SITE_MAX_TOTAL = 3500;

export const SITE_BASE_INCLUDED: string[] = [
  'Покупка голды',
  'Экран с покупкой',
  'Админ-панель заказов',
  'Отзывы',
];

export const SITE_MECHANICS: SiteMechanicItem[] = [
  {
    id: 'site-status',
    name: 'Статус заказа',
    shortDesc: 'Создан · в работе · готов',
    price: 600,
    tag: 'клиенту',
  },
  {
    id: 'site-miner',
    name: 'Игра «Минёр»',
    shortDesc: 'Мини-игра в бонусах',
    price: 250,
    tag: 'бонус',
  },
  {
    id: 'site-promocodes',
    name: 'Промокоды',
    shortDesc: 'Скидки и бонус-коды',
    price: 450,
    tag: 'бонус',
  },
  {
    id: 'site-referral',
    name: 'Реферальная',
    shortDesc: 'Вознаграждение за друзей',
    price: 600,
    tag: 'бонус',
  },
  {
    id: 'site-info',
    name: 'Информация',
    shortDesc: 'Правила и описание',
    price: 250,
    tag: 'раздел',
  },
  {
    id: 'site-support',
    name: 'Поддержка',
    shortDesc: 'Связь и помощь',
    price: 250,
    tag: 'раздел',
  },
  {
    id: 'site-calculator',
    name: 'Калькулятор',
    shortDesc: 'Система расчёта голды',
    price: 350,
    tag: 'система',
  },
];

export const SITE_BIT_ORDER: string[] = SITE_MECHANICS.map((m) => m.id);

export const SITE_PRESET_BUNDLES: SitePresetBundle[] = [
  { id: 'min', label: 'Мин', ids: [] },
  {
    id: 'start',
    label: 'Старт',
    ids: ['site-status', 'site-info', 'site-support'],
  },
  {
    id: 'bonus',
    label: 'Бонус',
    ids: ['site-miner', 'site-promocodes', 'site-referral'],
  },
  {
    id: 'max',
    label: 'Макс',
    ids: [...SITE_BIT_ORDER],
  },
];

export function calculateSitePrice(selectedIds: string[]): number {
  const extra = selectedIds.reduce((sum, id) => {
    const found = SITE_MECHANICS.find((m) => m.id === id);
    return sum + (found ? found.price : 0);
  }, 0);
  return SITE_BASE_PRICE + extra;
}

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 32 unambiguous chars
const SITE_MASK_XOR = 0x5d; // 7-bit xor salt

function computeSiteChecksum(mask: number): number {
  return ((mask * 193 + 0x4b) ^ 0xc9) & 0xff;
}

/**
 * Generates a unique, deterministic, reversible code (`GS-XXXX`)
 * for every possible combination of Site/App mechanics.
 */
export function encodeSiteCombination(selectedIds: string[]): string {
  const idSet = new Set(selectedIds);
  let mask = 0;
  SITE_BIT_ORDER.forEach((id, bit) => {
    if (idSet.has(id)) {
      mask |= 1 << bit;
    }
  });

  const scrambled = (mask ^ SITE_MASK_XOR) & 0x7f; // 7 bits
  const checksum = computeSiteChecksum(mask); // 8 bits
  // Pack into 20 bits (marker bit 1 at position 15 ensures zero overlap with GB codes)
  const payload = (0x80000 | (scrambled << 8) | checksum) & 0xfffff;

  let out = '';
  for (let i = 3; i >= 0; i--) {
    const idx = (payload >> (i * 5)) & 0x1f;
    out += CODE_ALPHABET[idx];
  }
  return `GS-${out}`;
}

export interface SiteDecodeResult {
  ok: boolean;
  error?: string;
  selectedIds: string[];
  code: string;
}

export function decodeSiteCombination(rawInput: string): SiteDecodeResult {
  const cleaned = rawInput
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^GS/, '');

  if (cleaned.length !== 4) {
    return {
      ok: false,
      error: 'Введите 4 символа кода (например, GS-XXXX)',
      selectedIds: [],
      code: '',
    };
  }

  let payload = 0;
  for (let i = 0; i < 4; i++) {
    const idx = CODE_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      return {
        ok: false,
        error: `Недопустимый символ «${cleaned[i]}» в коде`,
        selectedIds: [],
        code: '',
      };
    }
    payload = (payload << 5) | idx;
  }

  if ((payload & 0x80000) === 0) {
    return {
      ok: false,
      error: 'Код сайта не найден — проверьте символы',
      selectedIds: [],
      code: '',
    };
  }

  const scrambled = (payload >> 8) & 0x7f;
  const checksum = payload & 0xff;
  const mask = (scrambled ^ SITE_MASK_XOR) & 0x7f;

  if (checksum !== computeSiteChecksum(mask)) {
    return {
      ok: false,
      error: 'Код не найден — проверьте правильность символов',
      selectedIds: [],
      code: '',
    };
  }

  const selectedIds: string[] = [];
  SITE_BIT_ORDER.forEach((id, bit) => {
    if ((mask & (1 << bit)) !== 0) {
      selectedIds.push(id);
    }
  });

  return {
    ok: true,
    selectedIds,
    code: `GS-${cleaned}`,
  };
}
