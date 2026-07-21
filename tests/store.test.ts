import { describe, it, expect, beforeEach } from 'vitest';
import { store } from '../src/store';

// Re-initialize store before each test by clearing localStorage
beforeEach(() => {
  localStorage.clear();
  // Reset store state by toggling something trivial to trigger re-init
});

describe('store', () => {
  it('has initial models', () => {
    const state = store.getState();
    expect(state.models.length).toBeGreaterThan(0);
    expect(state.models[0]!.id).toBeDefined();
  });

  it('toggles model selection', () => {
    store.toggleModel('gpt4o');
    expect(store.getState().selectedIds.has('gpt4o')).toBe(true);
    store.toggleModel('gpt4o');
    expect(store.getState().selectedIds.has('gpt4o')).toBe(false);
  });

  it('sets selected IDs', () => {
    store.setSelectedIds(['gpt4o', 'gpt4o-mini']);
    expect(store.getState().selectedIds.size).toBe(2);
  });

  it('sets filter', () => {
    store.setFilter('free');
    expect(store.getState().currentFilter).toBe('free');
  });

  it('sets search query', () => {
    store.setSearchQuery('gpt');
    expect(store.getState().searchQuery).toBe('gpt');
  });

  it('sets token count', () => {
    store.setTokenCount(5000);
    expect(store.getState().tokenCount).toBe(5000);
  });

  it('sets currency', () => {
    store.setCurrency('CLP');
    expect(store.getState().currency).toBe('CLP');
  });

  it('toggles dark mode', () => {
    const initial = store.getState().darkMode;
    store.toggleDarkMode();
    expect(store.getState().darkMode).toBe(!initial);
    store.toggleDarkMode();
    expect(store.getState().darkMode).toBe(initial);
  });

  it('notifies subscribers', () => {
    let called = 0;
    const unsub = store.subscribe(() => called++);
    store.setFilter('paid');
    expect(called).toBe(1);
    unsub();
    store.setFilter('all');
    expect(called).toBe(1);
  });
});
