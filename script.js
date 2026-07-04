const MODELS = [
    // Gratuitos
    { id: 'gpt4o-mini', name: 'GPT-4o mini', provider: 'OpenAI', type: 'free', inputPerM: 0.15, outputPerM: 0.60, note: 'Cap gratuito en plataforma' },
    { id: 'claude-haiku', name: 'Claude 3 Haiku', provider: 'Anthropic', type: 'free', inputPerM: 0.25, outputPerM: 1.25, note: 'Nivel gratuito limitado' },
    { id: 'gemini-flash', name: 'Gemini Flash', provider: 'Google', type: 'free', inputPerM: 0, outputPerM: 0, note: 'Gratuito con límites' },
    { id: 'llama3-8b', name: 'Llama 3 8B', provider: 'Meta', type: 'free', inputPerM: 0, outputPerM: 0, note: 'Open source / local' },
    { id: 'mistral-7b', name: 'Mistral 7B', provider: 'Mistral AI', type: 'free', inputPerM: 0, outputPerM: 0, note: 'Open source / local' },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', provider: 'Google', type: 'free', inputPerM: 0, outputPerM: 0, note: 'Gratuito con límites' },
    // Pagados
    { id: 'gpt4o', name: 'GPT-4o', provider: 'OpenAI', type: 'paid', inputPerM: 2.50, outputPerM: 10.00 },
    { id: 'gpt4-turbo', name: 'GPT-4 Turbo', provider: 'OpenAI', type: 'paid', inputPerM: 10.00, outputPerM: 30.00 },
    { id: 'claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', type: 'paid', inputPerM: 3.00, outputPerM: 15.00 },
    { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: 'Anthropic', type: 'paid', inputPerM: 15.00, outputPerM: 75.00 },
    { id: 'gemini-pro', name: 'Gemini Pro', provider: 'Google', type: 'paid', inputPerM: 1.25, outputPerM: 5.00 },
    { id: 'deepseek-v2', name: 'DeepSeek V2', provider: 'DeepSeek', type: 'paid', inputPerM: 0.55, outputPerM: 2.19 },
    { id: 'llama3-70b', name: 'Llama 3 70B', provider: 'Meta', type: 'paid', inputPerM: 0.80, outputPerM: 2.40, note: 'API paga' },
];

let selectedModels = new Set();
let currentFilter = 'all';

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
    const filtered = currentFilter === 'all' ? MODELS : MODELS.filter(m => m.type === currentFilter);
    
    container.innerHTML = filtered.map(model => {
        const isSelected = selectedModels.has(model.id);
        const badge = model.type === 'free' ? '<span class="badge badge-free">Gratis</span>' : '<span class="badge badge-paid">Pago</span>';
        return `
            <div class="model-card ${isSelected ? 'selected' : ''}" data-id="${model.id}">
                <div class="checkbox"></div>
                <div class="model-info">
                    <h4>${model.name} ${badge}</h4>
                    <span class="provider">${model.provider}</span>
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
        resultsGrid.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 2rem;">Ingresá una cantidad de tokens para ver los costos</p>';
        return;
    }

    const selected = MODELS.filter(m => selectedModels.has(m.id));
    if (selected.length === 0) {
        resultsGrid.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 2rem;">Seleccioná al menos un modelo</p>';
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
    tbody.innerHTML = MODELS.map(model => {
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
                <td><strong>${model.inputPerM === 0 && model.outputPerM === 0 ? 'Gratis' : 'Desde ' + formatCurrency(Math.min(model.inputPerM, model.outputPerM || Infinity)) + '/M'}</strong></td>
            </tr>
        `;
    }).join('');
}

// Eventos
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

// Inicializar
renderModelList();
renderTable();
