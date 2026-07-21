import { store } from './store';
import { visibleModels, formatCurrency, formatTokens, calculateCost, totalPerM, sortModels } from './calculations';
import type { Currency } from './types';

function $(id: string): HTMLElement | null {
  return document.getElementById(id);
}

export function renderModelList() {
  const container = $('modelList');
  if (!container) return;

  const state = store.getState();
  const list = visibleModels(
    state.models,
    state.currentFilter,
    state.searchQuery,
    state.sortBy,
    state.sortDir,
  );

  container.innerHTML = list
    .map((model) => {
      const isSelected = state.selectedIds.has(model.id);
      const badge =
        model.type === 'free'
          ? '<span class="badge badge-free">Gratis</span>'
          : '<span class="badge badge-paid">Pago</span>';
      const pricing =
        model.inputPerM || model.outputPerM
          ? `<div class="model-pricing">Input ${formatCurrency(model.inputPerM, state.currency)} · Output ${formatCurrency(model.outputPerM, state.currency)}</div>`
          : '';
      const meta = model.note ? `<div class="meta">${model.note}</div>` : '';
      return `
        <div class="model-card ${isSelected ? 'selected' : ''}" data-id="${model.id}" role="button" tabindex="0" aria-pressed="${isSelected}">
          <div class="checkbox" aria-hidden="true"><span></span></div>
          <div class="model-info">
            <h4>${model.name} ${badge}</h4>
            <span class="provider">${model.provider}</span>
            ${meta}
          </div>
          ${pricing}
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('.model-card').forEach((card) => {
    const el = card as HTMLElement;
    el.addEventListener('click', () => store.toggleModel(el.dataset.id!));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        store.toggleModel(el.dataset.id!);
      }
    });
  });
}

export function renderResults() {
  const grid = $('resultsGrid');
  const countEl = $('selectedCount');
  if (!grid || !countEl) return;

  const state = store.getState();
  const tokens = state.tokenCount;
  const sel = state.models.filter((m) => state.selectedIds.has(m.id));

  countEl.textContent = `${sel.length} seleccionado${sel.length === 1 ? '' : 's'}`;
  grid.setAttribute('aria-live', 'polite');

  if (tokens <= 0) {
    grid.className = 'results-grid empty-state';
    grid.innerHTML = '<p>Seleccioná modelos e ingresá tokens para ver el costo</p>';
    return;
  }
  if (sel.length === 0) {
    grid.className = 'results-grid empty-state';
    grid.innerHTML = '<p>Seleccioná al menos un modelo</p>';
    return;
  }

  grid.className = 'results-grid';
  grid.innerHTML = sel
    .map((model) => {
      const total = calculateCost(model, tokens);
      return `
        <div class="result-card" role="region" aria-label="${model.name}: ${formatCurrency(total, state.currency)}">
          <div class="model-name">${model.name}</div>
          <div class="cost">${formatCurrency(total, state.currency)}</div>
          <div class="cost-label">por ${formatTokens(tokens)} tokens</div>
        </div>
      `;
    })
    .join('');
}

export function renderTable() {
  const tbody = document.querySelector('#comparisonTable tbody');
  if (!tbody) return;

  const state = store.getState();
  const list =
    state.sortBy === 'name' || state.sortBy === 'provider'
      ? visibleModels(state.models, state.currentFilter, state.searchQuery, state.sortBy, state.sortDir)
      : sortModels(state.models, state.sortBy, state.sortDir);

  tbody.innerHTML = list
    .map((model) => {
      const isSelected = state.selectedIds.has(model.id);
      const rowStyle = isSelected ? `background: color-mix(in srgb, var(--primary) 4%, transparent);` : '';
      const typeBadge =
        model.type === 'free'
          ? '<span class="badge badge-free">Gratis</span>'
          : '<span class="badge badge-paid">Pago</span>';
      const total = totalPerM(model);
      const context = state.contextMap[model.id]
        ? `${state.contextMap[model.id]?.toLocaleString()} tokens`
        : '';
      return `
        <tr class="${isSelected ? 'selected' : ''}" style="${rowStyle}" data-id="${model.id}" tabindex="0">
          <td><div class="checkbox" style="margin:0"><span style="display:${isSelected ? 'block' : 'none'}">✓</span></div></td>
          <td><strong>${model.name}</strong></td>
          <td>${model.provider}</td>
          <td>${typeBadge}</td>
          <td>${model.inputPerM === 0 ? 'Gratis' : formatCurrency(model.inputPerM, state.currency) + '/M'}</td>
          <td>${model.outputPerM === 0 ? 'Gratis' : formatCurrency(model.outputPerM, state.currency) + '/M'}</td>
          <td><strong>${total === 0 ? 'Gratis' : formatCurrency(total, state.currency) + '/M'}</strong></td>
          <td>${context}</td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('tr').forEach((tr) => {
    const el = tr as HTMLElement;
    el.addEventListener('click', () => store.toggleModel(el.dataset.id!));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        store.toggleModel(el.dataset.id!);
      }
    });
  });
}

export function syncDarkMode(enabled: boolean) {
  document.documentElement.classList.toggle('dark', enabled);
}

export function syncCurrency(currency: Currency) {
  const select = $('currencySelect') as HTMLSelectElement | null;
  if (select) select.value = currency;
}
