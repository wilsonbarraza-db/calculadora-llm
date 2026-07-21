import { store } from './store';
import { renderModelList, renderResults, renderTable, syncDarkMode, syncCurrency } from './ui';
import { visibleModels } from './calculations';
import { refreshPrices } from './pricing';
import './styles.css';

import type { Source, Filter, Currency } from './types';

function $(id: string): HTMLElement | null {
  return document.getElementById(id);
}

let debounceTimer: ReturnType<typeof setTimeout>;

function setupEventListeners() {
  const tokenInput = $('tokenCount') as HTMLInputElement | null;
  tokenInput?.addEventListener('input', () => {
    store.setTokenCount(parseInt(tokenInput.value) || 0);
  });

  const searchInput = $('searchInput') as HTMLInputElement | null;
  searchInput?.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      store.setSearchQuery((searchInput.value || '').toLowerCase().trim());
    }, 250);
  });

  $('refreshBtn')?.addEventListener('click', async () => {
    const select = $('sourceSelect') as HTMLSelectElement | null;
    const source = (select?.value || 'local') as Source;
    const status = $('updateStatus');
    const icon = $('refreshIcon');
    const btn = $('refreshBtn') as HTMLButtonElement | null;
    const textEl = $('refreshText');

    if (btn) btn.disabled = true;
    if (icon) icon.textContent = '⏳';
    if (textEl) textEl.textContent = 'Actualizando...';
    if (status) status.textContent = 'Actualizando...';

    const { success, message } = await refreshPrices(source);

    if (btn) btn.disabled = false;
    if (icon) icon.textContent = success ? '✅' : '⚠️';
    if (textEl) textEl.textContent = 'Actualizar desde origen';
    if (status) status.textContent = message;
  });

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      store.setFilter((btn as HTMLElement).dataset.filter as Filter);
    });
  });

  $('selectAllBtn')?.addEventListener('click', () => {
    const state = store.getState();
    const ids = visibleModels(
      state.models,
      state.currentFilter,
      state.searchQuery,
      state.sortBy,
      state.sortDir,
    ).map((m) => m.id);
    store.setSelectedIds(ids);
  });

  $('clearAllBtn')?.addEventListener('click', () => {
    store.setSelectedIds([]);
  });

  $('sortBtn')?.addEventListener('click', () => {
    const options: { key: 'name' | 'provider' | 'total'; label: string }[] = [
      { key: 'name', label: 'Ordenar por nombre' },
      { key: 'provider', label: 'Ordenar por proveedor' },
      { key: 'total', label: 'Ordenar por costo ↑' },
    ];
    const state = store.getState();
    const curIdx = options.findIndex((o) => o.key === state.sortBy);
    const idx = curIdx >= 0 ? curIdx : 0;
    const next = options[(idx + 1) % options.length]!;
    const btn = $('sortBtn');
    if (btn) btn.textContent = next.label;
    store.setSort(next.key);
  });

  document.querySelectorAll('#comparisonTable th[data-sort]').forEach((th) => {
    th.addEventListener('click', () => {
      const key = (th as HTMLElement).dataset.sort as 'name' | 'provider' | 'input' | 'output' | 'total';
      store.setSort(key);
    });
  });

  const currencySelect = $('currencySelect') as HTMLSelectElement | null;
  currencySelect?.addEventListener('change', () => {
    store.setCurrency(currencySelect.value as Currency);
  });

  $('darkModeToggle')?.addEventListener('click', () => {
    store.toggleDarkMode();
  });

  document.querySelectorAll('.btn[data-slider]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = parseFloat((btn as HTMLElement).dataset.slider!);
      const input = $('tokenCount') as HTMLInputElement | null;
      if (input) {
        input.value = String(val * 1000000);
        store.setTokenCount(val * 1000000);
      }
    });
  });
}

store.subscribe(() => {
  const state = store.getState();
  renderModelList();
  renderResults();
  renderTable();
  syncDarkMode(state.darkMode);
});

syncDarkMode(store.getState().darkMode);
syncCurrency(store.getState().currency);
setupEventListeners();
renderModelList();
renderResults();
renderTable();
