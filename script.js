const LOCAL_FALLBACK = [
    { id: 'gpt4o-mini', name: 'GPT-4o mini', provider: 'OpenAI', type: 'paid', inputPerM: 0.15, outputPerM: 0.6 },
    { id: 'claude-haiku', name: 'Claude 3 Haiku', provider: 'Anthropic', type: 'paid', inputPerM: 0.25, outputPerM: 1.25 },
    { id: 'gemini-flash', name: 'Gemini Flash', provider: 'Google', type: 'free', inputPerM: 0.35, outputPerM: 1.05 },
    { id: 'llama3-8b', name: 'Llama 3 8B', provider: 'Meta', type: 'free', inputPerM: 0, outputPerM: 0 },
    { id: 'mistral-7b', name: 'Mistral 7B', provider: 'Mistral AI', type: 'free', inputPerM: 0, outputPerM: 0 },
    { id: 'gemini-15-flash', name: 'Gemini 1.5 Flash', provider: 'Google', type: 'free', inputPerM: 0.35, outputPerM: 1.05 },
    { id: 'gpt4o', name: 'GPT-4o', provider: 'OpenAI', type: 'paid', inputPerM: 2.5, outputPerM: 10 },
    { id: 'gpt4-turbo', name: 'GPT-4 Turbo', provider: 'OpenAI', type: 'paid', inputPerM: 10, outputPerM: 30 },
    { id: 'claude-35-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', type: 'paid', inputPerM: 3, outputPerM: 15 },
    { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: 'Anthropic', type: 'paid', inputPerM: 15, outputPerM: 75 },
    { id: 'gemini-pro', name: 'Gemini Pro', provider: 'Google', type: 'paid', inputPerM: 1.25, outputPerM: 5 },
    { id: 'deepseek-v2', name: 'DeepSeek V2', provider: 'DeepSeek', type: 'paid', inputPerM: 0.55, outputPerM: 2.19 },
    { id: 'llama3-70b', name: 'Llama 3 70B', provider: 'Meta', type: 'paid', inputPerM: 0.8, outputPerM: 2.4 },
    { id: 'qwen2-7b', name: 'Qwen2 7B', provider: 'Alibaba', type: 'free', inputPerM: 0, outputPerM: 0 },
    { id: 'phi3-mini', name: 'Phi-3 Mini', provider: 'Microsoft', type: 'free', inputPerM: 0, outputPerM: 0 },
];

let models = JSON.parse(JSON.stringify(LOCAL_FALLBACK));
let selectedModels = new Set();
let currentFilter = 'all';
let loading = false;
let sortBy = 'name';
let sortDir = 1;
let contextMap = {};

const SOURCES = {
    openrouter: { label: 'OpenRouter', url: 'https://openrouter.ai/api/v1/models' },
    openai: { label: 'OpenAI', url: 'https://api.openai.com/v1/models' },
    anthropic: { label: 'Anthropic', url: 'https://api.anthropic.com/v1/messages' },
    google: { label: 'Google', url: 'https://generativelanguage.googleapis.com/v1beta/models' },
    mistral: { label: 'Mistral', url: 'https://api.mistral.ai/v1/models' },
    deepseek: { label: 'DeepSeek', url: 'https://api.deepseek.com/v1/models' },
};

function formatCurrency(amount) {
    if (amount === 0) return 'Gratis';
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'USD' }).format(amount);
}

function formatTokens(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

function sortModels(list) {
    const key = sortBy;
    const dir = sortDir;
    return [...list].sort((a, b) => {
        let av = key === 'input' ? a.inputPerM : key === 'output' ? a.outputPerM : key === 'total' ? (a.inputPerM + a.outputPerM) : (a[key] || '').toString().toLowerCase();
        let bv = key === 'input' ? b.inputPerM : key === 'output' ? b.outputPerM : key === 'total' ? (b.inputPerM + b.outputPerM) : (b[key] || '').toString().toLowerCase();
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
        return av.localeCompare(bv) * dir;
    });
}

function visibleModels() {
    const query = (document.getElementById('searchInput').value || '').toLowerCase().trim();
    const list = models.filter(m => {
        const matches = currentFilter === 'all' || m.type === currentFilter;
        if (!query) return matches;
        const hay = `${m.name} ${m.provider}`.toLowerCase();
        return matches && hay.includes(query);
    });
    return sortModels(list);
}

function renderModelList() {
    const container = document.getElementById('modelList');
    const list = visibleModels();
    container.innerHTML = list.map(model => {
        const isSelected = selectedModels.has(model.id);
        const badge = model.type === 'free' ? '<span class="badge badge-free">Gratis</span>' : '<span class="badge badge-paid">Pago</span>';
        const pricing = (model.inputPerM || model.outputPerM) ? `<div class="model-pricing">Input ${formatCurrency(model.inputPerM)} · Output ${formatCurrency(model.outputPerM)}</div>` : '';
        const meta = model.note ? `<div class="meta">${model.note}</div>` : '';
        return `
            <div class="model-card ${isSelected ? 'selected' : ''}" data-id="${model.id}" role="button" aria-pressed="${isSelected}">
                <div class="checkbox"><span></span></div>
                <div class="model-info">
                    <h4>${model.name} ${badge}</h4>
                    <span class="provider">${model.provider}</span>
                    ${meta}
                </div>
                ${pricing}
            </div>
        `;
    }).join('');
    document.querySelectorAll('.model-card').forEach(card => {
        card.addEventListener('click', () => toggleModel(card.dataset.id));
    });
}

function toggleModel(id) {
    if (selectedModels.has(id)) selectedModels.delete(id);
    else selectedModels.add(id);
    renderModelList();
    renderResults();
    renderTable();
}

function setSelectedModels(ids) {
    selectedModels = new Set(ids);
    renderModelList();
    renderResults();
    renderTable();
}

function selectedArray() {
    return models.filter(m => selectedModels.has(m.id));
}

function renderResults() {
    const tokens = parseInt(document.getElementById('tokenCount').value) || 0;
    const grid = document.getElementById('resultsGrid');
    const sel = selectedArray();
    document.getElementById('selectedCount').textContent = `${sel.length} seleccionado${sel.length === 1 ? '' : 's'}`;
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
    const tm = tokens / 1000000;
    grid.innerHTML = sel.map(model => {
        const total = model.inputPerM * tm + model.outputPerM * tm;
        return `
            <div class="result-card">
                <div class="model-name">${model.name}</div>
                <div class="cost">${formatCurrency(total)}</div>
                <div class="cost-label">por ${formatTokens(tokens)} tokens</div>
            </div>
        `;
    }).join('');
}

function renderTable() {
    const tbody = document.querySelector('#comparisonTable tbody');
    const list = sortBy === 'name' || sortBy === 'provider' ? visibleModels() : sortModels(models);
    tbody.innerHTML = list.map(model => {
        const isSelected = selectedModels.has(model.id);
        const rowStyle = isSelected ? 'background: rgba(37,99,235,0.04);' : '';
        const typeBadge = model.type === 'free' ? '<span class="badge badge-free">Gratis</span>' : '<span class="badge badge-paid">Pago</span>';
        const total = model.inputPerM + model.outputPerM;
        const context = contextMap[model.id] ? `${contextMap[model.id].toLocaleString()} tokens` : '';
        return `
            <tr class="${isSelected ? 'selected' : ''}" style="${rowStyle}" data-id="${model.id}">
                <td><div class="checkbox" style="margin:0"><span style="display:${isSelected ? 'block' : 'none'}">✓</span></div></td>
                <td><strong>${model.name}</strong></td>
                <td>${model.provider}</td>
                <td>${typeBadge}</td>
                <td>${model.inputPerM === 0 ? 'Gratis' : formatCurrency(model.inputPerM) + '/M'}</td>
                <td>${model.outputPerM === 0 ? 'Gratis' : formatCurrency(model.outputPerM) + '/M'}</td>
                <td><strong>${total === 0 ? 'Gratis' : formatCurrency(total) + '/M'}</strong></td>
                <td>${context}</td>
            </tr>
        `;
    }).join('');
    document.querySelectorAll('#comparisonTable tbody tr').forEach(tr => {
        tr.addEventListener('click', () => toggleModel(tr.dataset.id));
    });
}

async function fetchOpenRouter() {
    const res = await fetch('https://openrouter.ai/api/v1/models');
    if (!res.ok) throw new Error('OpenRouter error');
    const data = await res.json();
    return data.data || [];
}

async function fetchOpenAI() {
    const res = await fetch('https://api.openai.com/v1/models');
    if (!res.ok) throw new Error('OpenAI error');
    const data = await res.json();
    // OpenAI no expone precios en /v1/models, usamos fallback + info pública
    const pricingMap = {
        'gpt-4o': { i: 2.5, o: 10 },
        'gpt-4o-mini': { i: 0.15, o: 0.6 },
        'gpt-4-turbo': { i: 10, o: 30 },
        'gpt-4': { i: 30, o: 60 },
        'gpt-3.5-turbo': { i: 0.5, o: 1.5 },
    };
    return (data.data || []).map(m => {
        const id = (m.id || '').toLowerCase();
        const found = Object.keys(pricingMap).find(k => id.includes(k));
        const p = found ? pricingMap[found] : { i: 0, o: 0 };
        return {
            id: m.id,
            name: m.id,
            provider: 'OpenAI',
            type: (p.i === 0 && p.o === 0) ? 'free' : 'paid',
            inputPerM: p.i,
            outputPerM: p.o,
            note: 'Precios desde OpenAI pricing público / endpoint sin pricing preciso',
            context_length: null,
        };
    });
}

async function fetchAnthropic() {
    // Anthropic no expone lista pública de modelos por API sin auth; usamos catálogo público conocido
    const models = [
        { id: 'claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', inputPerM: 3, outputPerM: 15 },
        { id: 'claude-3.5-haiku', name: 'Claude 3.5 Haiku', inputPerM: 0.8, outputPerM: 4 },
        { id: 'claude-3-opus', name: 'Claude 3 Opus', inputPerM: 15, outputPerM: 75 },
        { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', inputPerM: 3, outputPerM: 15 },
        { id: 'claude-3-haiku', name: 'Claude 3 Haiku', inputPerM: 0.25, outputPerM: 1.25 },
    ];
    return models.map(m => ({ ...m, provider: 'Anthropic', type: 'paid', note: 'Precios desde publicados Anthropic' }));
}

async function fetchGoogle() {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyCzqD7xYDXUHU');
    if (!res.ok) throw new Error('Google AI error');
    const data = await res.json();
    const pricingMap = {
        'gemini-2.0-flash': { i: 0.10, o: 0.40 },
        'gemini-1.5-flash': { i: 0.35, o: 1.05 },
        'gemini-1.5-pro': { i: 1.25, o: 5.00 },
        'gemini-1.0-pro': { i: 1.25, o: 5.00 },
    };
    const out = [];
    for (const m of (data.models || [])) {
        const name = (m.name || '').replace('models/', '').toLowerCase();
        const found = Object.keys(pricingMap).find(k => name.includes(k));
        const p = found ? pricingMap[found] : { i: 0, o: 0 };
        out.push({
            id: m.name,
            name: m.name.replace('models/', ''),
            provider: 'Google',
            type: (p.i === 0 && p.o === 0) ? 'free' : 'paid',
            inputPerM: p.i,
            outputPerM: p.o,
            note: found ? 'Precios desde Google AI pricing público' : 'Gratis o precio no listado',
            context_length: m.input_token_limit || null,
        });
    }
    return out;
}

async function fetchMistral() {
    const res = await fetch('https://api.mistral.ai/v1/models');
    if (!res.ok) throw new Error('Mistral error');
    const data = await res.json();
    const pricingMap = {
        'mistral-large': { i: 2, o: 6 },
        'mistral-medium': { i: 1.0, o: 3 },
        'mixtral-8x7b': { i: 0.26, o: 0.78 },
        'open-mistral-7b': { i: 0, o: 0 },
    };
    return (data.data || []).map(m => {
        const id = (m.id || '').toLowerCase();
        const found = Object.keys(pricingMap).find(k => id.includes(k));
        const p = found ? pricingMap[found] : { i: 0, o: 0 };
        return {
            id: m.id,
            name: m.id,
            provider: 'Mistral AI',
            type: (p.i === 0 && p.o === 0) ? 'free' : 'paid',
            inputPerM: p.i,
            outputPerM: p.o,
            note: found ? 'Precios desde Mistral pricing público' : 'Precio no listado en API',
            context_length: null,
        };
    });
}

async function fetchDeepSeek() {
    const res = await fetch('https://api.deepseek.com/v1/models');
    if (!res.ok) throw new Error('DeepSeek error');
    const data = await res.json();
    const pricingMap = {
        'deepseek-chat': { i: 0.27, o: 1.10 },
        'deepseek-reasoner': { i: 0.55, o: 2.19 },
    };
    return (data.data || []).map(m => {
        const id = (m.id || '').toLowerCase();
        const found = Object.keys(pricingMap).find(k => id.includes(k));
        const p = found ? pricingMap[found] : { i: 0, o: 0 };
        return {
            id: m.id,
            name: m.id,
            provider: 'DeepSeek',
            type: (p.i === 0 && p.o === 0) ? 'free' : 'paid',
            inputPerM: p.i,
            outputPerM: p.o,
            note: found ? 'Precios desde DeepSeek pricing público' : 'Precio no listado en API',
            context_length: null,
        };
    });
}

const FETCHERS = {
    openrouter: fetchOpenRouter,
    openai: fetchOpenAI,
    anthropic: fetchAnthropic,
    google: fetchGoogle,
    mistral: fetchMistral,
    deepseek: fetchDeepSeek,
};

async function refreshPrices() {
    if (loading) return;
    const source = document.getElementById('sourceSelect').value;
    if (source === 'local') {
        models = JSON.parse(JSON.stringify(LOCAL_FALLBACK));
        contextMap = {};
        renderModelList();
        renderTable();
        renderResults();
        document.getElementById('updateStatus').textContent = 'Datos locales cargados';
        return;
    }
    const fetcher = FETCHERS[source];
    if (!fetcher) return;

    loading = true;
    const btn = document.getElementById('refreshBtn');
    const status = document.getElementById('updateStatus');
    const icon = document.getElementById('refreshIcon');
    const textEl = document.getElementById('refreshText');
    btn.disabled = true;
    status.textContent = `Actualizando desde ${SOURCES[source].label}...`;
    icon.textContent = '⏳';

    try {
        const remote = await fetcher();
        const merged = [];
        const map = [
            ['gpt-4o-mini', 'gpt4o-mini'],
            ['gpt-4o', 'gpt4o'],
            ['gpt-4-turbo', 'gpt4-turbo'],
            ['claude-3.5-sonnet', 'claude-35-sonnet'],
            ['claude-3-sonnet', 'claude-35-sonnet'],
            ['claude-3-haiku', 'claude-haiku'],
            ['claude-3-opus', 'claude-3-opus'],
            ['gemini-2.0-flash', 'gemini-flash'],
            ['gemini-1.5-flash', 'gemini-15-flash'],
            ['gemini-pro', 'gemini-pro'],
            ['deepseek-v2.5', 'deepseek-v2'],
            ['deepseek-v2', 'deepseek-v2'],
            ['llama-3.1-8b', 'llama3-8b'],
            ['llama-3.1-70b', 'llama3-70b'],
            ['llama-3-8b', 'llama3-8b'],
            ['llama-3-70b', 'llama3-70b'],
            ['mixtral-8x7b', 'mistral-7b'],
            ['qwen2-7b', 'qwen2-7b'],
            ['qwen2.5-7b', 'qwen2-7b'],
            ['phi-3', 'phi3-mini'],
            ['phi3', 'phi3-mini'],
        ];

        const seen = new Set();
        for (const r of remote) {
            const key = (r.id || '').toLowerCase();
            const name = (r.name || '').toLowerCase();
            const found = map.find(([k]) => key.includes(k) || name.includes(k));
            if (!found) continue;
            const id = found[1];
            if (seen.has(id)) continue;
            const model = models.find(m => m.id === id);
            merged.push({
                id,
                name: model ? model.name : r.name || id,
                provider: model ? model.provider : (r.provider || (r.id || '').split('/')[0] || SOURCES[source].label),
                type: r.type,
                inputPerM: r.inputPerM,
                outputPerM: r.outputPerM,
                note: `Actualizado desde ${SOURCES[source].label}`,
            });
            if (r.context_length) contextMap[id] = r.context_length;
            seen.add(id);
        }

        for (const m of models) if (!seen.has(m.id)) merged.push(m);
        models = merged;
        renderModelList();
        renderTable();
        renderResults();
        status.textContent = `Actualizado ${new Date().toLocaleTimeString()} · ${SOURCES[source].label}`;
        icon.textContent = '✅';
    } catch (err) {
        console.error(err);
        status.textContent = `Error desde ${SOURCES[source].label}. Se mantienen datos locales.`;
        icon.textContent = '⚠️';
    } finally {
        btn.disabled = false;
        textEl.textContent = 'Actualizar desde origen';
        loading = false;
    }
}

document.getElementById('tokenCount').addEventListener('input', renderResults);
document.getElementById('searchInput').addEventListener('input', renderModelList);
document.getElementById('refreshBtn').addEventListener('click', refreshPrices);

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderModelList();
    });
});

document.getElementById('selectAllBtn').addEventListener('click', () => {
    const ids = visibleModels().map(m => m.id);
    setSelectedModels(ids);
});

document.getElementById('clearAllBtn').addEventListener('click', () => {
    setSelectedModels([]);
});

document.getElementById('sortBtn').addEventListener('click', () => {
    const options = [
        { key: 'name', label: 'Ordenar por nombre' },
        { key: 'provider', label: 'Ordenar por proveedor' },
        { key: 'total', label: 'Ordenar por costo ↑' },
    ];
    const cur = options.find(o => o.key === sortBy) || options[0];
    const next = options[(options.indexOf(cur) + 1) % options.length];
    sortBy = next.key;
    sortDir = 1;
    document.getElementById('sortBtn').textContent = next.label;
    renderModelList();
    renderTable();
});

document.querySelectorAll('#comparisonTable th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
        const key = th.dataset.sort;
        if (sortBy === key) sortDir *= -1;
        else { sortBy = key; sortDir = 1; }
        renderModelList();
        renderTable();
    });
});

renderModelList();
renderTable();
renderResults();
