export interface MechanicItem {
  id: string;
  name: string;
  shortDesc: string;
  price: number;
  required?: boolean;
  exclusiveGroup?: string;
  conflictsWith?: string[];
  tag?: string;
}

export interface PresetBundle {
  id: string;
  label: string;
  ids: string[];
}

export const MIN_TOTAL = 900;
export const MAX_TOTAL = 4700;

// Exactly 14 blocks: 2 required base blocks (total min = 900 ₽) + 12 optional blocks.
// Raw sum of max-compatible selection = 900 + 3850 = 4750 ₽, capped transparently at MAX_TOTAL = 4700 ₽.
export const MECHANICS: MechanicItem[] = [
  {
    id: 'buy-gold',
    name: 'Купить голду',
    shortDesc: 'Базовый раздел продажи',
    price: 0,
    required: true,
    tag: 'база',
  },
  {
    id: 'support',
    name: 'Поддержка',
    shortDesc: 'Связь и тикеты',
    price: 900,
    required: true,
    tag: 'база',
  },
  {
    id: 'help-section',
    name: 'Помощь',
    shortDesc: 'FAQ и инструкции',
    price: 300,
  },
  {
    id: 'profile',
    name: 'Профиль',
    shortDesc: 'ID, баланс, статус',
    price: 250,
  },
  {
    id: 'promocodes',
    name: 'Промокоды',
    shortDesc: 'Скидки и бонус-коды',
    price: 400,
  },
  {
    id: 'calculator',
    name: 'Калькулятор',
    shortDesc: 'Расчёт с комиссией',
    price: 250,
  },
  {
    id: 'my-orders',
    name: 'Мои заказы',
    shortDesc: 'История и статусы',
    price: 700,
  },
  {
    id: 'referral',
    name: 'Реферальная',
    shortDesc: 'Ссылки и бонусы',
    price: 550,
  },
  {
    id: 'reviews',
    name: 'Отзывы',
    shortDesc: 'Витрина покупателей',
    price: 250,
  },
  {
    id: 'golden-case',
    name: 'Золотой кейс',
    shortDesc: 'Бонус с мини-игрой',
    price: 300,
    conflictsWith: ['simple-bonus'],
    tag: 'игра',
  },
  {
    id: 'safe-crack',
    name: 'Взлом сейфа',
    shortDesc: 'Игра подбора кода',
    price: 200,
    conflictsWith: ['simple-bonus'],
    tag: 'игра',
  },
  {
    id: 'simple-bonus',
    name: 'Просто бонус',
    shortDesc: 'Бонус без игр',
    price: 150,
    conflictsWith: ['golden-case', 'safe-crack'],
    tag: 'без игр',
  },
  {
    id: 'admin-half',
    name: 'Админ 50%',
    shortDesc: 'Половина функций',
    price: 450,
    exclusiveGroup: 'admin-panel',
    tag: 'часть',
  },
  {
    id: 'admin-full',
    name: 'Админ 100%',
    shortDesc: 'Полный функционал',
    price: 650,
    exclusiveGroup: 'admin-panel',
    tag: 'полная',
  },
];

// Stable bit positions for all 12 optional mechanics (supports 2^12 = 4096 unique states).
export const OPTIONAL_BIT_ORDER: string[] = [
  'help-section', // bit 0
  'profile', // bit 1
  'promocodes', // bit 2
  'calculator', // bit 3
  'my-orders', // bit 4
  'referral', // bit 5
  'reviews', // bit 6
  'golden-case', // bit 7
  'safe-crack', // bit 8
  'simple-bonus', // bit 9
  'admin-half', // bit 10
  'admin-full', // bit 11
];

export const PRESET_BUNDLES: PresetBundle[] = [
  {
    id: 'min',
    label: 'Мин',
    ids: [],
  },
  {
    id: 'start',
    label: 'Старт',
    ids: ['help-section', 'profile', 'reviews', 'simple-bonus'],
  },
  {
    id: 'opt',
    label: 'Опт',
    ids: ['profile', 'promocodes', 'calculator', 'my-orders', 'golden-case', 'admin-half'],
  },
  {
    id: 'max',
    label: 'Макс',
    ids: [
      'help-section',
      'profile',
      'promocodes',
      'calculator',
      'my-orders',
      'referral',
      'reviews',
      'golden-case',
      'safe-crack',
      'admin-full',
    ],
  },
];

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 32 unambiguous chars
const MASK_XOR = 0x9c3;

function computeChecksum(mask: number): number {
  return ((mask * 131 + 0x5a) ^ 0xa7) & 0xff;
}

/**
 * Generates a unique, deterministic, reversible 4-character Base32 code (`GB-XXXX`)
 * for EVERY valid combination of mechanics.
 */
export function encodeCombination(selectedIds: string[]): string {
  const idSet = new Set(selectedIds);
  let mask = 0;
  OPTIONAL_BIT_ORDER.forEach((id, bit) => {
    if (idSet.has(id)) {
      mask |= 1 << bit;
    }
  });

  const scrambled = (mask ^ MASK_XOR) & 0xfff;
  const checksum = computeChecksum(mask);
  const payload = (scrambled << 8) | checksum; // 20 bits exactly -> 4 Base32 chars

  let out = '';
  for (let i = 3; i >= 0; i--) {
    const idx = (payload >> (i * 5)) & 0x1f;
    out += CODE_ALPHABET[idx];
  }
  return `GB-${out}`;
}

export interface DecodeResult {
  ok: boolean;
  error?: string;
  selectedIds: string[];
  code: string;
}

/**
 * Reverses a `GB-XXXX` (or `XXXX`) code back into the exact combination of mechanic IDs,
 * validating the 8-bit checksum and conflict rules.
 */
export function decodeCombination(rawInput: string): DecodeResult {
  const cleaned = rawInput
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^GB/, '');

  if (cleaned.length !== 4) {
    return {
      ok: false,
      error: 'Введите 4 символа кода (например, GB-7K2M)',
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

  const scrambled = (payload >> 8) & 0xfff;
  const checksum = payload & 0xff;
  const mask = (scrambled ^ MASK_XOR) & 0xfff;

  if (checksum !== computeChecksum(mask)) {
    return {
      ok: false,
      error: 'Код не найден — проверьте правильность символов',
      selectedIds: [],
      code: '',
    };
  }

  const selectedIds: string[] = [];
  OPTIONAL_BIT_ORDER.forEach((id, bit) => {
    if ((mask & (1 << bit)) !== 0) {
      selectedIds.push(id);
    }
  });

  // Verify mutual exclusivity invariants
  const hasSimpleBonus = selectedIds.includes('simple-bonus');
  const hasGame = selectedIds.includes('golden-case') || selectedIds.includes('safe-crack');
  const hasBothAdmins = selectedIds.includes('admin-half') && selectedIds.includes('admin-full');
  if ((hasSimpleBonus && hasGame) || hasBothAdmins) {
    return {
      ok: false,
      error: 'Код содержит несовместимые механики',
      selectedIds: [],
      code: '',
    };
  }

  return {
    ok: true,
    selectedIds,
    code: `GB-${cleaned}`,
  };
}

export function calculatePrice(selectedIds: string[]): {
  rawTotal: number;
  capDiscount: number;
  total: number;
} {
  const baseSum = MECHANICS.filter((m) => m.required).reduce((sum, m) => sum + m.price, 0);
  const optionalSum = selectedIds.reduce((sum, id) => {
    const found = MECHANICS.find((m) => m.id === id && !m.required);
    return sum + (found ? found.price : 0);
  }, 0);

  const rawTotal = baseSum + optionalSum;
  const capDiscount = rawTotal > MAX_TOTAL ? rawTotal - MAX_TOTAL : 0;
  const total = Math.max(MIN_TOTAL, Math.min(MAX_TOTAL, rawTotal));
  return { rawTotal, capDiscount, total };
}

export function formatNumber(value: number): string {
  const n = Math.max(0, Math.round(value));
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatRub(value: number): string {
  return `${formatNumber(value)} ₽`;
}

export function applyMechanicToggle(currentIds: string[], targetId: string): string[] {
  const target = MECHANICS.find((m) => m.id === targetId);
  if (!target || target.required) return currentIds;

  if (currentIds.includes(targetId)) {
    return currentIds.filter((id) => id !== targetId);
  }

  let next = [...currentIds];

  if (target.exclusiveGroup) {
    next = next.filter((id) => {
      const m = MECHANICS.find((item) => item.id === id);
      return !m || m.exclusiveGroup !== target.exclusiveGroup;
    });
  }

  if (target.conflictsWith?.length) {
    next = next.filter((id) => !target.conflictsWith!.includes(id));
  }

  next.push(targetId);
  return next;
}

export function pluralizeMechanics(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} доп.`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} доп.`;
  return `${count} доп.`;
}
