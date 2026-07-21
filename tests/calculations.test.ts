import { describe, it, expect } from 'vitest';
import { formatCurrency, formatTokens, calculateCost, totalPerM, sortModels, visibleModels } from '../src/calculations';
import type { Model } from '../src/types';

const mockModels: Model[] = [
  { id: 'a', name: 'Alpha', provider: 'P1', type: 'free', inputPerM: 0, outputPerM: 0 },
  { id: 'b', name: 'Beta', provider: 'P2', type: 'paid', inputPerM: 10, outputPerM: 30 },
  { id: 'c', name: 'Gamma', provider: 'P1', type: 'paid', inputPerM: 5, outputPerM: 15 },
];

describe('formatCurrency', () => {
  it('returns "Gratis" for zero', () => {
    expect(formatCurrency(0, 'USD')).toBe('Gratis');
  });

  it('formats USD correctly', () => {
    const result = formatCurrency(2.5, 'USD');
    expect(result).toContain('2.50');
  });

  it('formats CLP without decimals', () => {
    const result = formatCurrency(1, 'CLP');
    expect(result).toContain('950');
  });
});

describe('formatTokens', () => {
  it('formats millions as M', () => {
    expect(formatTokens(1000000)).toBe('1.00M');
  });

  it('formats thousands as K', () => {
    expect(formatTokens(1500)).toBe('1.5K');
  });

  it('returns plain number for small values', () => {
    expect(formatTokens(500)).toBe('500');
  });
});

describe('calculateCost', () => {
  it('calculates total cost for given tokens', () => {
    const cost = calculateCost(mockModels[1]!, 1000000);
    expect(cost).toBe(40);
  });

  it('returns 0 for free models', () => {
    const cost = calculateCost(mockModels[0]!, 5000000);
    expect(cost).toBe(0);
  });
});

describe('totalPerM', () => {
  it('sums input and output', () => {
    expect(totalPerM(mockModels[1]!)).toBe(40);
  });
});

describe('sortModels', () => {
  it('sorts by name ascending', () => {
    const sorted = sortModels(mockModels, 'name', 1);
    expect(sorted[0]!.id).toBe('a');
    expect(sorted[2]!.id).toBe('c');
  });

  it('sorts by name descending', () => {
    const sorted = sortModels(mockModels, 'name', -1);
    expect(sorted[0]!.id).toBe('c');
  });

  it('sorts by total cost', () => {
    const sorted = sortModels(mockModels, 'total', 1);
    expect(sorted[0]!.id).toBe('a');
    expect(sorted[2]!.id).toBe('b');
  });
});

describe('visibleModels', () => {
  it('filters by free models', () => {
    const result = visibleModels(mockModels, 'free', '', 'name', 1);
    expect(result).toHaveLength(1);
    expect(result[0]!.id).toBe('a');
  });

  it('filters by paid models', () => {
    const result = visibleModels(mockModels, 'paid', '', 'name', 1);
    expect(result).toHaveLength(2);
  });

  it('filters by search query', () => {
    const result = visibleModels(mockModels, 'all', 'beta', 'name', 1);
    expect(result).toHaveLength(1);
    expect(result[0]!.id).toBe('b');
  });

  it('returns all when filter is all and no query', () => {
    const result = visibleModels(mockModels, 'all', '', 'name', 1);
    expect(result).toHaveLength(3);
  });
});
