import type { Model, Source, SourceInfo, PricingEntry } from './types';
import { store } from './store';
import { ANTHROPIC_CATALOG, OPENAI_PRICING, GOOGLE_PRICING, MISTRAL_PRICING, DEEPSEEK_PRICING, MODEL_ID_MAP } from './data/pricing-data';
import { LOCAL_MODELS } from './data/local-models';

const SOURCES: Record<string, SourceInfo> = {
  openrouter: { label: 'OpenRouter', url: 'https://openrouter.ai/api/v1/models' },
  openai: { label: 'OpenAI', url: 'https://api.openai.com/v1/models' },
  anthropic: { label: 'Anthropic', url: 'https://api.anthropic.com/v1/messages' },
  google: { label: 'Google', url: 'https://generativelanguage.googleapis.com/v1beta/models' },
  mistral: { label: 'Mistral', url: 'https://api.mistral.ai/v1/models' },
  deepseek: { label: 'DeepSeek', url: 'https://api.deepseek.com/v1/models' },
};

const CACHE_TTL = 5 * 60 * 1000;

function cacheKey(source: string): string {
  return `cache_${source}`;
}

function cacheGet<T>(source: string): T | null {
  try {
    const raw = sessionStorage.getItem(cacheKey(source));
    if (!raw) return null;
    const { data, timestamp } = JSON.parse(raw) as { data: T; timestamp: number };
    if (Date.now() - timestamp > CACHE_TTL) {
      sessionStorage.removeItem(cacheKey(source));
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function cacheSet<T>(source: string, data: T): void {
  try {
    sessionStorage.setItem(
      cacheKey(source),
      JSON.stringify({ data, timestamp: Date.now() }),
    );
  } catch { /* ignore */ }
}

async function retryFetch(url: string, retries = 2): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (res.ok) return res;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 500));
      }
    } catch {
      if (attempt >= retries) throw new Error(`Failed after ${retries + 1} attempts: ${url}`);
      await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 500));
    }
  }
  throw new Error(`Failed after ${retries + 1} attempts: ${url}`);
}

function findPricing(map: Record<string, PricingEntry>, id: string): PricingEntry {
  const found = Object.keys(map).find((k) => id.includes(k));
  if (found) {
    const entry = map[found];
    if (entry) return entry;
  }
  return { i: 0, o: 0 };
}

function matchModelId(remoteId: string): string | undefined {
  const key = remoteId.toLowerCase();
  const entry = MODEL_ID_MAP.find(
    (m) => key.includes(m.remotePattern),
  );
  return entry?.localId;
}

function mergeRemoteData(
  remote: Model[],
  currentModels: Model[],
  source: string,
): { models: Model[]; contextMap: Record<string, number> } {
  const merged: Model[] = [];
  const contextMap: Record<string, number> = {};
  const seen = new Set<string>();

  for (const r of remote) {
    const localId = matchModelId(r.id);
    if (!localId) continue;
    if (seen.has(localId)) continue;
    seen.add(localId);

    const existing = currentModels.find((m) => m.id === localId);
    merged.push({
      id: localId,
      name: existing ? existing.name : r.name || localId,
      provider: existing ? existing.provider : r.provider || SOURCES[source]?.label || source,
      type: r.type,
      inputPerM: r.inputPerM,
      outputPerM: r.outputPerM,
      note: `Actualizado desde ${SOURCES[source]?.label ?? source}`,
    });
    if (r.context_length) contextMap[localId] = r.context_length;
  }

  for (const m of currentModels) {
    if (!seen.has(m.id)) merged.push(m);
  }

  return { models: merged, contextMap };
}

async function fetchOpenRouter(): Promise<Model[]> {
  const cached = cacheGet<Model[]>('openrouter');
  if (cached) return cached;

  const res = await retryFetch('https://openrouter.ai/api/v1/models');
  const data = (await res.json()) as { data?: { id: string; name?: string; pricing?: { prompt: string; completion: string }; context_length?: number }[] };
  const models: Model[] = (data.data || []).map((m) => ({
    id: m.id,
    name: m.name || m.id,
    provider: 'OpenRouter',
    type: 'paid',
    inputPerM: m.pricing ? parseFloat(m.pricing.prompt) || 0 : 0,
    outputPerM: m.pricing ? parseFloat(m.pricing.completion) || 0 : 0,
    context_length: m.context_length,
  }));

  cacheSet('openrouter', models);
  return models;
}

async function fetchOpenAI(): Promise<Model[]> {
  const cached = cacheGet<Model[]>('openai');
  if (cached) return cached;

  const res = await retryFetch('https://api.openai.com/v1/models');
  const data = (await res.json()) as { data?: { id: string }[] };

  const models: Model[] = (data.data || []).map((m) => {
    const p = findPricing(OPENAI_PRICING, m.id);
    return {
      id: m.id,
      name: m.id,
      provider: 'OpenAI',
      type: p.i === 0 && p.o === 0 ? 'free' : 'paid',
      inputPerM: p.i,
      outputPerM: p.o,
      note: 'Precios desde OpenAI pricing público / endpoint sin pricing preciso',
      context_length: null,
    };
  });

  cacheSet('openai', models);
  return models;
}

async function fetchAnthropic(): Promise<Model[]> {
  return ANTHROPIC_CATALOG.map((m) => ({
    id: m.id,
    name: m.name,
    provider: 'Anthropic',
    type: 'paid' as const,
    inputPerM: m.inputPerM,
    outputPerM: m.outputPerM,
    note: 'Precios desde publicados Anthropic',
  }));
}

async function fetchGoogle(): Promise<Model[]> {
  const cached = cacheGet<Model[]>('google');
  if (cached) return cached;

  const res = await retryFetch(
    'https://generativelanguage.googleapis.com/v1beta/models',
  );
  const data = (await res.json()) as { models?: { name: string; input_token_limit?: number }[] };

  const models: Model[] = (data.models || []).map((m) => {
    const name = (m.name || '').replace('models/', '').toLowerCase();
    const p = findPricing(GOOGLE_PRICING, name);
    return {
      id: m.name,
      name: m.name.replace('models/', ''),
      provider: 'Google',
      type: p.i === 0 && p.o === 0 ? 'free' : 'paid',
      inputPerM: p.i,
      outputPerM: p.o,
      note: p.i === 0 && p.o === 0 ? 'Gratis o precio no listado' : 'Precios desde Google AI pricing público',
      context_length: m.input_token_limit || null,
    };
  });

  cacheSet('google', models);
  return models;
}

async function fetchMistral(): Promise<Model[]> {
  const cached = cacheGet<Model[]>('mistral');
  if (cached) return cached;

  const res = await retryFetch('https://api.mistral.ai/v1/models');
  const data = (await res.json()) as { data?: { id: string }[] };

  const models: Model[] = (data.data || []).map((m) => {
    const p = findPricing(MISTRAL_PRICING, m.id || '');
    return {
      id: m.id,
      name: m.id,
      provider: 'Mistral AI',
      type: p.i === 0 && p.o === 0 ? 'free' : 'paid',
      inputPerM: p.i,
      outputPerM: p.o,
      note: p.i === 0 && p.o === 0 ? 'Precio no listado en API' : 'Precios desde Mistral pricing público',
    };
  });

  cacheSet('mistral', models);
  return models;
}

async function fetchDeepSeek(): Promise<Model[]> {
  const cached = cacheGet<Model[]>('deepseek');
  if (cached) return cached;

  const res = await retryFetch('https://api.deepseek.com/v1/models');
  const data = (await res.json()) as { data?: { id: string }[] };

  const models: Model[] = (data.data || []).map((m) => {
    const p = findPricing(DEEPSEEK_PRICING, m.id || '');
    return {
      id: m.id,
      name: m.id,
      provider: 'DeepSeek',
      type: p.i === 0 && p.o === 0 ? 'free' : 'paid',
      inputPerM: p.i,
      outputPerM: p.o,
      note: p.i === 0 && p.o === 0 ? 'Precio no listado en API' : 'Precios desde DeepSeek pricing público',
    };
  });

  cacheSet('deepseek', models);
  return models;
}

const FETCHERS: Record<string, () => Promise<Model[]>> = {
  openrouter: fetchOpenRouter,
  openai: fetchOpenAI,
  anthropic: fetchAnthropic,
  google: fetchGoogle,
  mistral: fetchMistral,
  deepseek: fetchDeepSeek,
};

export async function refreshPrices(source: Source): Promise<{ success: boolean; message: string }> {
  if (source === 'local') {
    store.setModels(LOCAL_MODELS.map((m) => ({ ...m })));
    store.setContextMap({});
    return { success: true, message: 'Datos locales cargados' };
  }

  const fetcher = FETCHERS[source];
  if (!fetcher) return { success: false, message: `Fuente no soportada: ${source}` };

  store.setLoading(true);

  try {
    const remote = await fetcher();
    const currentModels = store.getState().models;
    const { models, contextMap } = mergeRemoteData(remote, currentModels, source);
    store.setModels(models);
    store.setContextMap(contextMap);
    const label = SOURCES[source]?.label ?? source;
    return { success: true, message: `Actualizado ${new Date().toLocaleTimeString()} · ${label}` };
  } catch (err) {
    console.error('Error fetching prices:', err);
    return { success: false, message: `Error desde ${SOURCES[source]?.label ?? source}. Se mantienen datos locales.` };
  } finally {
    store.setLoading(false);
  }
}
