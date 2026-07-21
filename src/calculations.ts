import type { Model, Currency, SortKey } from './types';

const CURRENCY_RATES: Record<Currency, { code: string; locale: string; rate: number }> = {
  USD: { code: 'USD', locale: 'en-US', rate: 1 },
  CLP: { code: 'CLP', locale: 'es-CL', rate: 950 },
  EUR: { code: 'EUR', locale: 'de-DE', rate: 0.92 },
};

export function formatCurrency(amount: number, currency: Currency = 'USD'): string {
  if (amount === 0) return 'Gratis';
  const info = CURRENCY_RATES[currency];
  const converted = amount * info.rate;
  return new Intl.NumberFormat(info.locale, {
    style: 'currency',
    currency: info.code,
    minimumFractionDigits: currency === 'CLP' ? 0 : 2,
    maximumFractionDigits: currency === 'CLP' ? 0 : 4,
  }).format(converted);
}

export function formatTokens(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}

export function getValue(model: Model, key: SortKey): number | string {
  switch (key) {
    case 'input':
      return model.inputPerM;
    case 'output':
      return model.outputPerM;
    case 'total':
      return model.inputPerM + model.outputPerM;
    default:
      return (model[key] || '').toString().toLowerCase();
  }
}

export function sortModels(list: Model[], sortBy: SortKey, sortDir: 1 | -1): Model[] {
  return [...list].sort((a, b) => {
    const av = getValue(a, sortBy);
    const bv = getValue(b, sortBy);
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortDir;
    return String(av).localeCompare(String(bv)) * sortDir;
  });
}

export function visibleModels(
  models: Model[],
  filter: 'all' | 'free' | 'paid',
  query: string,
  sortBy: SortKey,
  sortDir: 1 | -1,
): Model[] {
  const filtered = models.filter((m) => {
    const matchesFilter = filter === 'all' || m.type === filter;
    if (!query) return matchesFilter;
    const hay = `${m.name} ${m.provider}`.toLowerCase();
    return matchesFilter && hay.includes(query);
  });
  return sortModels(filtered, sortBy, sortDir);
}

export function calculateCost(model: Model, tokens: number): number {
  const tm = tokens / 1000000;
  return model.inputPerM * tm + model.outputPerM * tm;
}

export function totalPerM(model: Model): number {
  return model.inputPerM + model.outputPerM;
}
