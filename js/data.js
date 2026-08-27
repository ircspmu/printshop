// =====================================================
//  PrintShop Manager — In-Memory DB + Helpers
//  DB is populated from Google Sheets on boot.
//  Modules read/write DB directly; GS service syncs
//  every mutation to the Sheet in the background.
// =====================================================

// ── Live in-memory store (filled by loadAll) ─────────
const DB = {
  orders:      [],
  customers:   [],
  products:    [],
  inventory:   [],
  payments:    [],
  coupons:     [],
  priceList:   [],
  posProducts: [],
  salesData: {
    monthly: [],
    byService: [],
  },
};

// ── Cart & transient state ────────────────────────────
let cart = [];

// ── Load all data from Sheets (or local fallback) ─────
async function loadAll() {
  const useSheets = !!GSHEET_CONFIG.WEB_APP_URL;

  let data;
  if (useSheets) {
    data = await GS.loadAll();
  } else if (GSHEET_CONFIG.USE_LOCAL_FALLBACK) {
    data = LOCAL_SEED;
  } else {
    throw new Error('No WEB_APP_URL configured and USE_LOCAL_FALLBACK is false.');
  }

  DB.orders      = data.orders      || [];
  DB.customers   = data.customers   || [];
  DB.products    = data.products    || [];
  DB.inventory   = data.inventory   || [];
  DB.payments    = data.payments    || [];
  DB.coupons     = data.coupons     || [];
  DB.priceList   = data.priceList   || [];
  DB.posProducts = data.posProducts || [];

  // Compute salesData from live orders/payments
  _computeSalesData();
}

// ── Derive salesData from real orders/payments ────────
function _computeSalesData() {
  // Monthly revenue — last 6 calendar months from today
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year:  d.getFullYear(),
      month: d.getMonth(),
      label: d.toLocaleString('en-PH', { month: 'short' }),
    });
  }

  DB.salesData.monthly = months.map(m => {
    const revenue = DB.payments
      .filter(p => {
        if (p.status !== 'paid' && p.status !== 'partial') return false;
        const pd = new Date(p.date);
        return pd.getFullYear() === m.year && pd.getMonth() === m.month;
      })
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    return { month: m.label, revenue };
  });

  // Revenue by service — top 4 + Others
  const serviceTotals = {};
  DB.orders.forEach(o => {
    const svc = o.service || 'Other';
    serviceTotals[svc] = (serviceTotals[svc] || 0) + Number(o.amount || 0);
  });
  const total = Object.values(serviceTotals).reduce((s, v) => s + v, 0) || 1;
  const sorted = Object.entries(serviceTotals).sort((a, b) => b[1] - a[1]);
  const colors = ['#2563eb', '#7c3aed', '#0891b2', '#16a34a', '#d97706'];
  const top = sorted.slice(0, 4);
  const othersVal = sorted.slice(4).reduce((s, [, v]) => s + v, 0);

  DB.salesData.byService = [
    ...top.map(([name, val], i) => ({
      name: name.split(' ')[0],
      value: Math.round((val / total) * 100),
      color: colors[i],
    })),
    ...(othersVal > 0 ? [{ name: 'Others', value: Math.round((othersVal / total) * 100), color: colors[4] }] : []),
  ];
}

// ── Next ID helpers ───────────────────────────────────
async function nextId(collection) {
  if (GSHEET_CONFIG.WEB_APP_URL) {
    return GS.nextId(collection);
  }
  // Local fallback: derive from current array length
  const prefixes = {
    orders: 'PJ', customers: 'C', products: 'P',
    inventory: 'I', payments: 'PAY', coupons: 'CPN', posProducts: 'PP',
  };
  const prefix = prefixes[collection] || 'ID';
  const n = DB[collection].length + 1;
  return prefix + '-' + String(n).padStart(3, '0');
}

// ── Formatting helpers ────────────────────────────────
function formatCurrency(n) {
  return '₱' + Number(n).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-PH', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

function getStatusBadge(status) {
  const map = {
    completed:     ['badge-green',  '✓ Completed'],
    in_production: ['badge-blue',   '⚙ In Production'],
    pending:       ['badge-orange', '⏳ Pending'],
    ready:         ['badge-purple', '📦 Ready for Pickup'],
    cancelled:     ['badge-red',    '✕ Cancelled'],
    paid:          ['badge-green',  '✓ Paid'],
    partial:       ['badge-orange', '◑ Partial'],
    unpaid:        ['badge-red',    '✕ Unpaid'],
    pay_later:     ['badge-purple', '⏱ Pay Later'],
    active:        ['badge-green',  '● Active'],
    expired:       ['badge-red',    '● Expired'],
    vip:           ['badge-purple', '★ VIP'],
    new:           ['badge-cyan',   '✦ New'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return `<span class="badge ${cls}">${label}</span>`;
}

function showToast(msg, type = 'success') {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <span class="toast-text">${msg}</span>
    <span class="toast-close" onclick="this.parentElement.remove()">×</span>`;
  document.getElementById('toastContainer').appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// ── Optimistic update helper ──────────────────────────
// Mutates DB immediately for instant UI, then syncs to Sheets.
// On error, reverts and shows a toast.
async function optimisticAdd(collection, row, renderFn) {
  DB[collection].unshift(row);
  if (renderFn) renderFn();
  if (!GSHEET_CONFIG.WEB_APP_URL) return; // local-only mode
  try {
    await GS.add(collection, row);
  } catch (err) {
    // Revert
    const idx = DB[collection].findIndex(r => r.id === row.id);
    if (idx > -1) DB[collection].splice(idx, 1);
    if (renderFn) renderFn();
    showToast('Sync failed: ' + err.message, 'error');
  }
}

async function optimisticUpdate(collection, id, changes, renderFn) {
  const item = DB[collection].find(r => String(r.id) === String(id));
  if (!item) return;
  const backup = { ...item };
  Object.assign(item, changes);
  if (renderFn) renderFn();
  if (!GSHEET_CONFIG.WEB_APP_URL) return;
  try {
    await GS.update(collection, id, changes);
  } catch (err) {
    Object.assign(item, backup);
    if (renderFn) renderFn();
    showToast('Sync failed: ' + err.message, 'error');
  }
}

async function optimisticDelete(collection, id, renderFn) {
  const idx = DB[collection].findIndex(r => String(r.id) === String(id));
  if (idx === -1) return;
  const backup = DB[collection].splice(idx, 1)[0];
  if (renderFn) renderFn();
  if (!GSHEET_CONFIG.WEB_APP_URL) return;
  try {
    await GS.remove(collection, id);
  } catch (err) {
    DB[collection].splice(idx, 0, backup);
    if (renderFn) renderFn();
    showToast('Sync failed: ' + err.message, 'error');
  }
}
