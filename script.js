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

const OPENROUTER_API = 'https://openrouter.ai/api/v1/models';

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
        grid.innerHTML = '<p>Seleccioná modelos y ingresá tokens para ver el costo</p>';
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
        const rowStyle = isSelected ? 'background: rgba(99,102,241,0.06);' : '';
        const typeBadge = model.type === 'free' ? '<span class="badge badge-free">Gratis</span>' : '<span class="badge badge-paid">Pago</span>';
        const total = model.inputPerM + model.outputPerM;
        const context = model.context_length ? `${model.context_length.toLocaleString()} tokens` : '';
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

async function refreshPrices() {
    if (loading) return;
    loading = true;
    const btn = document.getElementById('refreshBtn');
    const status = document.getElementById('updateStatus');
    const icon = document.getElementById('refreshIcon');
    const textEl = document.getElementById('refreshText');
    btn.disabled = true;
    status.textContent = 'Actualizando desde OpenRouter...';
    icon.textContent = '⏳';

    try {
        const res = await fetch(OPENROUTER_API, { headers: { 'Accept': 'application/json' } });
        if (!res.ok) throw new Error('Error consultando OpenRouter');
        const data = await res.json();
        const remote = data.data || [];

        const merged = [];
        const seen = new Set();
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

        for (const r of remote) {
            const key = (r.id || '').toLowerCase();
            const name = (r.name || '').toLowerCase();
            const localId = map.find(([k]) => key.includes(k) || name.includes(k));
            if (!localId) continue;
            const id = localId[1];
            if (seen.has(id)) continue;
            const pricing = r.pricing || {};
            const input = Number(pricing.prompt);
            const output = Number(pricing.completion);
            const model = models.find(m => m.id === id);
            merged.push({
                id,
                name: model ? model.name : r.name || id,
                provider: model ? model.provider : (r.id || '').split('/')[0] || 'OpenRouter',
                type: Number.isFinite(input) && Number.isFinite(output) && input === 0 && output === 0 ? 'free' : 'paid',
                inputPerM: Number.isFinite(input) ? Number((input * 1000000).toFixed(4)) : 0,
                outputPerM: Number.isFinite(output) ? Number((output * 1000000).toFixed(4)) : 0,
                note: `Origen: ${r.id} · Contexto: ${r.context_length?.toLocaleString() ?? '—'}`,
                context_length: r.context_length || null,
            });
            seen.add(id);
        }

        for (const m of models) if (!seen.has(m.id)) merged.push(m);
        models = merged;
        renderModelList();
        renderTable();
        renderResults();
        status.textContent = `Actualizado ${new Date().toLocaleTimeString()}`;
        icon.textContent = '✅';
    } catch (err) {
        console.error(err);
        status.textContent = 'Error al actualizar. Se mantienen datos locales.';
        icon.textContent = '⚠️';
    } finally {
        btn.disabled = false;
        textEl.textContent = 'Actualizar precios desde origen';
        loading = false;
    }
}

document.getElementById('tokenCount').addEventListener('input', renderResults);
document.getElementById('searchInput').addEventListener('input', renderModelList);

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

document.getElementById('refreshBtn').addEventListener('click', refreshPrices);

document.getElementById('sortBtn').addEventListener('click', () => {
    const options = [
        { key: 'name', label: 'Ordenar por nombre' },
        { key: 'provider', label: 'Ordenar por proveedor' },
        { key: 'total', label: 'Ordenar por costo total ↑' },
    ];
    const cur = options.find(o => o.key === sortBy) || options[0];
    // Cycle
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
