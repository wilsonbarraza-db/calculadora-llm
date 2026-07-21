export interface Model {
  id: string;
  name: string;
  provider: string;
  type: 'free' | 'paid';
  inputPerM: number;
  outputPerM: number;
  note?: string;
  context_length?: number | null;
}

export interface PricingEntry {
  i: number;
  o: number;
}

export type Source = 'openrouter' | 'openai' | 'anthropic' | 'google' | 'mistral' | 'deepseek' | 'local';

export type Currency = 'USD' | 'CLP' | 'EUR';

export type Filter = 'all' | 'free' | 'paid';

export type SortKey = 'name' | 'provider' | 'input' | 'output' | 'total';

export interface SourceInfo {
  label: string;
  url: string;
}

export interface StoreState {
  models: Model[];
  selectedIds: Set<string>;
  currentFilter: Filter;
  sortBy: SortKey;
  sortDir: 1 | -1;
  contextMap: Record<string, number>;
  loading: boolean;
  currency: Currency;
  darkMode: boolean;
  searchQuery: string;
  tokenCount: number;
}

export type Listener = () => void;

export interface ModelMapEntry {
  remotePattern: string;
  localId: string;
}
