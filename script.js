const LOCAL_FALLBACK = [
    { id: 'gpt4o-mini', name: 'GPT-4o mini', provider: 'OpenAI', type: 'paid', inputPerM: 0.15, outputPerM: 0.60, note: 'Datos locales' },
    { id: 'claude-haiku', name: 'Claude 3 Haiku', provider: 'Anthropic', type: 'paid', inputPerM: 0.25, outputPerM: 1.25, note: 'Datos locales' },
    { id: 'gemini-flash', name: 'Gemini Flash', provider: 'Google', type: 'free', inputPerM: 0.35, outputPerM: 1.05, note: 'Datos locales' },
    { id: 'llama3-8b', name: 'Llama 3 8B', provider: 'Meta', type: 'free', inputPerM: 0, outputPerM: 0, note: 'Local/OS' },
    { id: 'mistral-7b', name: 'Mistral 7B', provider: 'Mistral AI', type: 'free', inputPerM: 0, outputPerM: 0, note: 'Local/OS' },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', provider: 'Google', type: 'free', inputPerM: 0.35, outputPerM: 1.05, note: 'Datos locales' },
    { id: 'gpt4o', name: 'GPT-4o', provider: 'OpenAI', type: 'paid', inputPerM: 2.50, outputPerM: 10.00, note: 'Datos locales' },
    { id: 'gpt4-turbo', name: 'GPT-4 Turbo', provider: 'OpenAI', type: 'paid', inputPerM: 10.00, outputPerM: 30.00, note: 'Datos locales' },
    { id: 'claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', type: 'paid', inputPerM: 3.00, outputPerM: 15.00, note: 'Datos locales' },
    { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: 'Anthropic', type: 'paid', inputPerM: 15.00, outputPerM: 75.00, note: 'Datos locales' },
    { id: 'gemini-pro', name: 'Gemini Pro', provider: 'Google', type: 'paid', inputPerM: 1.25, outputPerM: 5.00, note: 'Datos locales' },
    { id: 'deepseek-v2', name: 'DeepSeek V2', provider: 'DeepSeek', type: 'paid', inputPerM: 0.55, outputPerM: 2.19, note: 'Datos locales' },
    { id: 'llama3-70b', name: 'Llama 3 70B', provider: 'Meta', type: 'paid', inputPerM: 0.80, outputPerM: 2.40, note: 'Datos locales' },
    { id: 'qwen2-7b', name: 'Qwen2 7B', provider: 'Alibaba', type: 'free', inputPerM: 0, outputPerM: 0, note: 'Local/OS' },
    { id: 'phi3-mini', name: 'Phi-3 Mini', provider: 'Microsoft', type: 'free', inputPerM: 0, outputPerM: 0, note: 'Local/OS' },
];

let models = [...LOCAL_FALLBACK];
let selectedModels = new Set();
let currentFilter = 'all';
let lastUpdated = null;
let loading = false;

const OPENROUTER_API = 'https://openrouter.ai/api/v1/models';

async function fetchRemoteModels() {
    const res = await fetch(OPENROUTER_API);
    if (!res.ok) throw new Error('Error consultando OpenRouter');
    const data = await res.json();
    return data.data || [];
}

function bestMatchId(remote) {
    const key = (remote.id || '').toLowerCase();
    const name = (remote.name || '').toLowerCase();
    const map = [
        ['gpt-4o-mini', 'gpt4o-mini'],
        ['gpt-4o', 'gpt4o'],
        ['gpt-4-turbo', 'gpt4-turbo'],
        ['claude-3.5-sonnet', 'claude-3.5-sonnet'],
        ['claude-3-sonnet', 'claude-3.5-sonnet'],
        ['claude-3-haiku', 'claude-haiku'],
        ['claude-3-opus', 'claude-3-opus'],
        ['gemini-2.0-flash', 'gemini-flash'],
        ['gemini-1.5-flash', 'gemini-1.5-flash'],
        ['gemini-pro', 'gemini-pro'],
        ['deepseek-v2.5', 'deepseek-v2'],
        ['deepseek-v2', 'deepseek-v2'],
        ['llama-3.1-8b', 'llama3-8b'],
        ['llama-3.1-70b', 'llama3-70b'],
        ['llama-3-8b', 'llama3-8b'],
        ['llama-3-70b', 'llama3-70b'],
        ['mistral-7b', 'mistral-7b'],
        ['mixtral-8x7b', 'mistral-7b'],
        ['qwen2-7b', 'qwen2-7b'],
        ['qwen2.5-7b', 'qwen2-7b'],
        ['phi-3', 'phi3-mini'],
        ['phi3', 'phi3-mini'],
    ];
    for (const [needle, localId] of map) {
        if (key.includes(needle) || name.includes(needle)) return localId;
    }
    return null;
}

function normalizeType(remote) {
    const key = (remote.id || '').toLowerCase();
    if (key.includes('free') || remote.pricing?.prompt === '0' && remote.pricing?.completion === '0') return 'free';
    return 'paid';
}

function mergeRemote(remote) {
    const pricing = remote.pricing || {};
    const input = Number(pricing.prompt || 0);
    const output = Number(pricing.completion || 0);
    const localId = bestMatchId(remote);
    const type = normalizeType(remote);
    const sourceNote = remote.id ? `Origen: ${remote.id}` : 'Origen API';
    const contextWindow = remote.context_length ? `Contexto: ${remote.context_length} tokens` : '';

    const item = {
        id: localId || (remote.id || remote.name || 'model-' + Math.random().toString(36).slice(2, 8)),
        name: remote.name || 'Modelo remoto',
        provider: (remote.id || '').split('/')[0] || 'OpenRouter',
        type,
        inputPerM: Number.isFinite(input) ? Number((input * 1000000).toFixed(4)) : 0,
        outputPerM: Number.isFinite(output) ? Number((output * 1000000).toFixed(4)) : 0,
        note: [sourceNote, contextWindow].filter(Boolean).join(' · '),
    };
    if (localId) {
        const local = models.find(m => m.id === localId);
        if (local) {
            item.name = local.name;
            item.provider = local.provider;
        }
    }
    return item;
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
        const remote = await fetchRemoteModels();
        const merged = [];

        // Models matched by id first
        const used = new Set();
        for (const r of remote) {
            const localId = bestMatchId(r);
            if (localId) {
                merged.push(mergeRemote(r));
                used.add(localId);
            }
        }

        // Models not matched but valid
        const fallbackIds = new Set(['qwen2-7b', 'phi3-mini']);
        for (const r of remote) {
            const localId = bestMatchId(r);
            if (!localId && !fallbackIds.has(r.id)) {
                const item = mergeRemote(r);
                if (item.inputPerM > 0 || item.outputPerM > 0) merged.push(item);
            }
        }

        // Keep unmatched local fallbacks
        for (const m of models) {
            if (!merged.find(x => x.id === m.id)) merged.push(m);
        }

        models = merged;
        lastUpdated = new Date();
        status.textContent = `Actualizado ${lastUpdated.toLocaleTimeString()}`;
        icon.textContent = '✅';
        renderModelList();
        renderTable();
    } catch (err) {
        console.error(err);
        status.textContent = 'Error al actualizar. Se mantienen datos locales.';
        icon.textContent = '⚠️';
    } finally {
        btn.disabled = false;
        loading = false;
        textEl.textContent = 'Actualizar precios';
    }
}

function formatCurrency(amount) {
    if (amount === 0) return 'Gratis';
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'USD' }).format(amount);
}

function formatTokens(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

function renderModelList() {
    const container = document.getElementById('modelList');
    const filtered = currentFilter === 'all' ? models : models.filter(m => m.type === currentFilter);

    container.innerHTML = filtered.map(model => {
        const isSelected = selectedModels.has(model.id);
        const badge = model.type === 'free' ? '<span class="badge badge-free">Gratis</span>' : '<span class="badge badge-paid">Pago</span>';
        const meta = model.note ? `<div class="meta">${model.note}</div>` : '';
        return `
            <div class="model-card ${isSelected ? 'selected' : ''}" data-id="${model.id}">
                <div class="checkbox"></div>
                <div class="model-info">
                    <h4>${model.name} ${badge}</h4>
                    <span class="provider">${model.provider}</span>
                    ${meta}
                </div>
            </div>
        `;
    }).join('');

    document.querySelectorAll('.model-card').forEach(card => {
        card.addEventListener('click', () => {
            const id = card.dataset.id;
            if (selectedModels.has(id)) {
                selectedModels.delete(id);
                card.classList.remove('selected');
            } else {
                selectedModels.add(id);
                card.classList.add('selected');
            }
            calculateCosts();
            renderTable();
        });
    });
}

function calculateCosts() {
    const tokens = parseInt(document.getElementById('tokenCount').value) || 0;
    const resultsGrid = document.getElementById('resultsGrid');

    if (tokens <= 0) {
        resultsGrid.innerHTML = '<p class="empty">Ingresá una cantidad de tokens para ver los costos</p>';
        return;
    }

    const selected = models.filter(m => selectedModels.has(m.id));
    if (selected.length === 0) {
        resultsGrid.innerHTML = '<p class="empty">Seleccioná al menos un modelo</p>';
        return;
    }

    const tokensInMillions = tokens / 1000000;
    resultsGrid.innerHTML = selected.map(model => {
        const inputCost = model.inputPerM * tokensInMillions;
        const outputCost = model.outputPerM * tokensInMillions;
        const totalCost = inputCost + outputCost;

        return `
            <div class="result-card">
                <div class="model-name">${model.name}</div>
                <div class="cost">${formatCurrency(totalCost)}</div>
                <div class="cost-label">por ${formatTokens(tokens)} tokens</div>
            </div>
        `;
    }).join('');
}

function renderTable() {
    const tbody = document.querySelector('#comparisonTable tbody');
    tbody.innerHTML = models.map(model => {
        const isSelected = selectedModels.has(model.id);
        const rowStyle = isSelected ? 'background: rgba(99, 102, 241, 0.05);' : '';
        const typeBadge = model.type === 'free' ? '<span class="badge badge-free">Gratis</span>' : '<span class="badge badge-paid">Pago</span>';

        return `
            <tr style="${rowStyle}">
                <td><strong>${model.name}</strong></td>
                <td>${typeBadge}</td>
                <td>${model.provider}</td>
                <td>${model.inputPerM === 0 ? 'Gratis' : formatCurrency(model.inputPerM) + '/M'}</td>
                <td>${model.outputPerM === 0 ? 'Gratis' : formatCurrency(model.outputPerM) + '/M'}</td>
                <td><strong>${model.inputPerM === 0 && model.outputPerM === 0 ? 'Gratis' : 'Desde ' + formatCurrency(Math.min(model.inputPerM, model.outputPerM === 0 ? Infinity : model.outputPerM)) + '/M'}</strong></td>
            </tr>
        `;
    }).join('');
}

document.getElementById('tokenCount').addEventListener('input', calculateCosts);

document.querySelectorAll('.input-actions .btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.getElementById('tokenCount').value = btn.dataset.slider * 1000000;
        calculateCosts();
    });
});

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderModelList();
    });
});

document.getElementById('refreshBtn').addEventListener('click', refreshPrices);

renderModelList();
renderTable();
