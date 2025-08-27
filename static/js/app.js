
// Preserve the exact UI/UX from the original HTML while persisting data in a Python (Flask + SQLite) backend.

// Utilities
function fmtBRL(n) {
    return `R$ ${Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
}
function parseBR(input) {
    // Accept both 1234.56 and 1.234,56 typed numbers; the input element is type=number, so we rely on value as-is
    const v = parseFloat(input);
    return isNaN(v) ? 0 : v;
}

// Date default today
const dateEl = document.getElementById('date');
if (dateEl && !dateEl.value) dateEl.valueAsDate = new Date();

// Tabs
function showTab(tabName) {
    const dashboardSection = document.getElementById('dashboardSection');
    const generatorSection = document.getElementById('generatorSection');
    const dashboardTab = document.getElementById('dashboardTab');
    const generatorTab = document.getElementById('generatorTab');

    if (tabName === 'dashboard') {
        dashboardSection.classList.remove('hidden');
        generatorSection.classList.add('hidden');
        dashboardTab.className = 'tab-button px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-medium transition-all text-sm sm:text-base bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md';
        generatorTab.className = 'tab-button px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-medium transition-all text-sm sm:text-base text-gray-600 hover:text-gray-800';
        updateDashboard();
    } else {
        dashboardSection.classList.add('hidden');
        generatorSection.classList.remove('hidden');
        generatorTab.className = 'tab-button px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-medium transition-all text-sm sm:text-base bg-gradient-to-r from-indigo-500 to-blue-500 text-white shadow-md';
        dashboardTab.className = 'tab-button px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-medium transition-all text-sm sm:text-base text-gray-600 hover:text-gray-800';
    }
}
window.showTab = showTab;

// API helpers
async function apiList() {
    const r = await fetch('/api/receipts');
    return r.json();
}
async function apiCreate(payload) {
    const r = await fetch('/api/receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!r.ok) {
        const err = await r.json().catch(()=>({error:'Erro ao salvar'}));
        throw new Error(err.error || 'Erro ao salvar');
    }
    return r.json();
}
async function apiDelete(id) {
    const r = await fetch(`/api/receipts/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error('Erro ao excluir');
    return r.json();
}

// Dashboard
async function updateDashboard() {
    try {
        const r = await fetch('/api/analytics');
        const data = await r.json();
        document.getElementById('totalReceipts').textContent = data.stats.totalReceipts;
        document.getElementById('totalAmount').textContent = fmtBRL(data.stats.totalAmount);
        document.getElementById('monthlyReceipts').textContent = data.stats.monthlyReceipts;
        document.getElementById('averageTicket').textContent = fmtBRL(data.stats.averageTicket);
        updateMonthlyChartData(data.monthlyData);
        updateTopClientsData(data.topClients);
        updateRecentActivityData(data.recent);
    } catch (e) {
        console.error(e);
    }
}

function updateMonthlyChartData(monthlyCounts) {
    const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    const maxValue = Math.max(...monthlyCounts, 1);
    const chartContainer = document.getElementById('monthlyChart');
    chartContainer.innerHTML = months.map((m, i) => {
        const height = (monthlyCounts[i] / maxValue) * 200;
        const colors = ['bg-blue-500','bg-green-500','bg-purple-500','bg-pink-500','bg-indigo-500','bg-red-500'];
        const color = colors[i % colors.length];
        return `
            <div class="flex flex-col items-center flex-1">
                <div class="w-full ${color} rounded-t transition-all hover:opacity-80" style="height:${height}px;min-height:4px" title="${m}: ${monthlyCounts[i]} recibos"></div>
                <span class="text-xs text-gray-600 mt-2">${m}</span>
            </div>
        `;
    }).join('');
}

function updateTopClientsData(top) {
    const container = document.getElementById('topClients');
    if (!top || top.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-8">Nenhum cliente ainda</p>';
        return;
    }
    const colors = ['bg-yellow-100 text-yellow-800','bg-gray-100 text-gray-800','bg-orange-100 text-orange-800','bg-blue-100 text-blue-800','bg-purple-100 text-purple-800'];
    const medals = ['🥇','🥈','🥉','4º','5º'];
    container.innerHTML = top.map((t, idx) => `
        <div class="flex items-center justify-between p-3 ${colors[idx]} rounded-lg">
            <div class="flex items-center">
                <span class="text-lg mr-3">${medals[idx]}</span>
                <div>
                    <p class="font-semibold">${t.payer}</p>
                    <p class="text-sm opacity-75">${t.count} recibo(s)</p>
                </div>
            </div>
            <div class="text-right">
                <p class="font-bold">${fmtBRL(t.total)}</p>
            </div>
        </div>
    `).join('');
}

function getTimeAgo(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    if (diffInSeconds < 60) return 'Agora mesmo';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}min atrás`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h atrás`;
    return `${Math.floor(diffInSeconds / 86400)}d atrás`;
}

function updateRecentActivityData(list) {
    const container = document.getElementById('recentActivity');
    if (!list || list.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-8">Nenhuma atividade recente</p>';
        return;
    }
    container.innerHTML = list.map(receipt => {
        const timeAgo = getTimeAgo(new Date(receipt.createdAt));
        return `
            <div class="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">
                <div class="flex items-center">
                    <div class="bg-green-100 text-green-600 rounded-full p-2 mr-4">
                        <i class="fas fa-plus text-sm"></i>
                    </div>
                    <div>
                        <p class="font-semibold">Recibo #${receipt.number} criado</p>
                        <p class="text-sm text-gray-600">${receipt.payer} - ${fmtBRL(receipt.amount)}</p>
                    </div>
                </div>
                <span class="text-xs text-gray-500">${timeAgo}</span>
            </div>
        `;
    }).join('');
}

// Form -> Preview
function generateReceipt() {
    const form = document.getElementById('receiptForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    const receiptNumber = document.getElementById('receiptNumber').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const payer = document.getElementById('payer').value;
    const document_field = document.getElementById('document').value;
    const description = document.getElementById('description').value;
    const date = new Date(document.getElementById('date').value);
    const receiver = document.getElementById('receiver').value;

    document.getElementById('previewNumber').textContent = receiptNumber;
    document.getElementById('previewAmount').textContent = fmtBRL(amount);
    document.getElementById('previewPayer').textContent = payer;
    document.getElementById('previewDocument').textContent = document_field || '-';
    document.getElementById('previewDescription').textContent = description;
    document.getElementById('previewDate').textContent = date.toLocaleDateString('pt-BR');
    document.getElementById('previewReceiver').textContent = receiver;

    const preview = document.querySelector('.receipt-preview');
    preview.classList.add('fade-in');
    preview.style.transform = 'scale(1.02)';
    setTimeout(() => { preview.style.transform = 'scale(1)'; }, 200);

    if (window.innerWidth < 1280) {
        setTimeout(() => {
            preview.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
    }
}
window.generateReceipt = generateReceipt;

// Save -> POST
async function saveReceipt(event) {
    const form = document.getElementById('receiptForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const payload = {
        number: document.getElementById('receiptNumber').value,
        amount: parseFloat(document.getElementById('amount').value),
        payer: document.getElementById('payer').value,
        document: document.getElementById('document').value,
        description: document.getElementById('description').value,
        date: document.getElementById('date').value,
        receiver: document.getElementById('receiver').value,
    };

    const button = event?.target;
    const originalText = button?.innerHTML;

    try {
        await apiCreate(payload);
        await displaySavedReceipts();
        // Update dashboard if visible
        if (!document.getElementById('dashboardSection').classList.contains('hidden')) {
            updateDashboard();
        }
        if (button) {
            button.innerHTML = '<i class="fas fa-check mr-2"></i>Salvo!';
            button.classList.remove('bg-green-600', 'hover:bg-green-700');
            button.classList.add('bg-green-500');
            if (navigator.vibrate) navigator.vibrate(100);
            setTimeout(() => {
                button.innerHTML = originalText;
                button.classList.remove('bg-green-500');
                button.classList.add('bg-green-600', 'hover:bg-green-700');
            }, 2000);
        }
    } catch (e) {
        alert(e.message);
    }
}
window.saveReceipt = saveReceipt;

// List -> render
async function displaySavedReceipts() {
    const savedReceipts = await apiList();
    const container = document.getElementById('savedReceipts');
    if (!savedReceipts || savedReceipts.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-6 sm:py-8 text-sm sm:text-base">Nenhum registro salvo ainda</p>';
        return;
    }
    container.innerHTML = savedReceipts.map(receipt => `
        <div class="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow">
            <div class="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                <div class="flex-1">
                    <div class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-2">
                        <span class="font-semibold text-base sm:text-lg">Recibo #${receipt.number}</span>
                        <span class="text-xl sm:text-2xl font-bold text-green-600">${fmtBRL(receipt.amount)}</span>
                    </div>
                    <div class="text-gray-600 mb-1 text-sm sm:text-base">
                        <i class="fas fa-user mr-2"></i>${receipt.payer}
                    </div>
                    <div class="text-gray-600 mb-1 text-sm sm:text-base">
                        <i class="fas fa-calendar mr-2"></i>${new Date(receipt.date).toLocaleDateString('pt-BR')}
                    </div>
                    <div class="text-gray-600 text-xs sm:text-sm">
                        <i class="fas fa-clipboard-list mr-2"></i>${receipt.description.length > 50 ? receipt.description.substring(0, 50) + '...' : receipt.description}
                    </div>
                </div>
                <div class="flex gap-2 sm:ml-4">
                    <button onclick="loadReceipt(${receipt.id})"
                            class="touch-friendly bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white px-3 py-2 rounded text-sm transition-all flex items-center justify-center min-w-[44px]">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteReceipt(${receipt.id})"
                            class="touch-friendly bg-red-500 hover:bg-red-600 active:bg-red-700 text-white px-3 py-2 rounded text-sm transition-all flex items-center justify-center min-w-[44px]">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}
window.displaySavedReceipts = displaySavedReceipts;

// Load into form (GET list and find by id in memory)
async function loadReceipt(id) {
    const savedReceipts = await apiList();
    const receipt = savedReceipts.find(r => r.id === id);
    if (receipt) {
        document.getElementById('receiptNumber').value = receipt.number;
        document.getElementById('amount').value = receipt.amount;
        document.getElementById('payer').value = receipt.payer;
        document.getElementById('document').value = receipt.document;
        document.getElementById('description').value = receipt.description;
        document.getElementById('date').value = receipt.date;
        document.getElementById('receiver').value = receipt.receiver;
        generateReceipt();
        scrollToTop();
    }
}
window.loadReceipt = loadReceipt;

// Delete
async function deleteReceipt(id) {
    if (!confirm('Tem certeza que deseja excluir este registro?')) return;
    await apiDelete(id);
    await displaySavedReceipts();
    if (!document.getElementById('dashboardSection').classList.contains('hidden')) {
        updateDashboard();
    }
    if (navigator.vibrate) navigator.vibrate([100,50,100]);
}
window.deleteReceipt = deleteReceipt;

// Print / PDF (keep behavior + make it useful)
function printReceipt() {
    window.print();
}
window.printReceipt = printReceipt;

function downloadPDF() {
    // Abre a janela de impressão para permitir "Salvar como PDF" mantendo o layout
    window.print();
}
window.downloadPDF = downloadPDF;

function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}
window.scrollToTop = scrollToTop;

// Auto-generate preview when all required fields filled
document.getElementById('receiptForm').addEventListener('input', function() {
    const requiredFields = ['receiptNumber','amount','payer','description','date','receiver'];
    const allFilled = requiredFields.every(field => document.getElementById(field).value.trim() !== '');
    if (allFilled) generateReceipt();
});

// Touch feedback
document.addEventListener('touchstart', function() {}, true);
document.addEventListener('touchstart', function(event) {
    if (event.touches.length > 1) event.preventDefault();
});
window.addEventListener('orientationchange', function() {
    setTimeout(function() { window.scrollTo(0,0); }, 500);
});
document.querySelectorAll('button, input, textarea').forEach(el => {
    el.addEventListener('touchstart', function(){ this.style.transform='scale(0.98)'; });
    el.addEventListener('touchend', function(){ this.style.transform='scale(1)'; });
});

// Initial load
displaySavedReceipts();
updateDashboard();
