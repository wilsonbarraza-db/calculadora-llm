import type { Model, Filter, SortKey, Currency, Listener, StoreState } from './types';
import { LOCAL_MODELS } from './data/local-models';

function loadPersistedIds(): Set<string> {
  try {
    const raw = localStorage.getItem('selectedModels');
    if (raw) return new Set<string>(JSON.parse(raw) as string[]);
  } catch { /* ignore */ }
  return new Set<string>();
}

function loadPersistedCurrency(): Currency {
  try {
    const val = localStorage.getItem('currency') as Currency | null;
    if (val && ['USD', 'CLP', 'EUR'].includes(val)) return val;
  } catch { /* ignore */ }
  return 'USD';
}

function loadPersistedDarkMode(): boolean {
  try {
    const val = localStorage.getItem('darkMode');
    if (val !== null) return val === 'true';
  } catch { /* ignore */ }
  return false;
}

class Store {
  private state: StoreState;
  private listeners: Set<Listener> = new Set();

  constructor() {
    this.state = {
      models: LOCAL_MODELS.map((m) => ({ ...m })),
      selectedIds: loadPersistedIds(),
      currentFilter: 'all',
      sortBy: 'name',
      sortDir: 1,
      contextMap: {},
      loading: false,
      currency: loadPersistedCurrency(),
      darkMode: loadPersistedDarkMode(),
      searchQuery: '',
      tokenCount: 0,
    };
  }

  getState(): StoreState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  private persistSelected() {
    try {
      localStorage.setItem('selectedModels', JSON.stringify([...this.state.selectedIds]));
    } catch { /* ignore */ }
  }

  private persistCurrency() {
    try {
      localStorage.setItem('currency', this.state.currency);
    } catch { /* ignore */ }
  }

  private persistDarkMode() {
    try {
      localStorage.setItem('darkMode', String(this.state.darkMode));
    } catch { /* ignore */ }
  }

  setModels(models: Model[]) {
    this.state.models = models;
    this.notify();
  }

  setContextMap(map: Record<string, number>) {
    this.state.contextMap = map;
  }

  toggleModel(id: string) {
    if (this.state.selectedIds.has(id)) {
      this.state.selectedIds.delete(id);
    } else {
      this.state.selectedIds.add(id);
    }
    this.persistSelected();
    this.notify();
  }

  setSelectedIds(ids: string[]) {
    this.state.selectedIds = new Set(ids);
    this.persistSelected();
    this.notify();
  }

  setFilter(filter: Filter) {
    this.state.currentFilter = filter;
    this.notify();
  }

  setSort(key: SortKey) {
    if (this.state.sortBy === key) {
      this.state.sortDir = (this.state.sortDir === 1 ? -1 : 1) as 1 | -1;
    } else {
      this.state.sortBy = key;
      this.state.sortDir = 1;
    }
    this.notify();
  }

  setSearchQuery(query: string) {
    this.state.searchQuery = query;
    this.notify();
  }

  setTokenCount(count: number) {
    this.state.tokenCount = count;
    this.notify();
  }

  setLoading(loading: boolean) {
    this.state.loading = loading;
    this.notify();
  }

  setCurrency(currency: Currency) {
    this.state.currency = currency;
    this.persistCurrency();
    this.notify();
  }

  toggleDarkMode() {
    this.state.darkMode = !this.state.darkMode;
    this.persistDarkMode();
    this.notify();
  }
}

export const store = new Store();
