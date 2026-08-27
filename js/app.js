// =====================================================
//  PrintShop Manager — App Router & Boot
// =====================================================

const pages = {
  dashboard: { title:'Dashboard',           icon:'🏠', render: renderDashboard },
  orders:    { title:'Print Jobs',          icon:'📋', render: renderOrders },
  pos:       { title:'POS System',          icon:'🛒', render: renderPOS },
  products:  { title:'Products & Services', icon:'🖼️', render: renderProducts },
  inventory: { title:'Inventory',           icon:'📦', render: renderInventory },
  customers: { title:'Customers',           icon:'👥', render: renderCustomers },
  payments:  { title:'Payments',            icon:'💳', render: renderPayments },
  analytics: { title:'Sales Analytics',    icon:'📊', render: renderAnalytics },
  coupons:   { title:'Coupons & Discounts', icon:'🎟️', render: renderCoupons },
  pricelist: { title:'Price List',          icon:'💰', render: renderPriceList },
};

let currentPage = 'dashboard';

// ── Navigation ─────────────────────────────────────────
function navigate(pageId) {
  if (!pages[pageId]) return;
  currentPage = pageId;

  document.querySelectorAll('.nav-item').forEach(el =>
    el.classList.toggle('active', el.dataset.page === pageId)
  );

  const p = pages[pageId];
  document.getElementById('pageTitle').textContent  = p.icon + ' ' + p.title;
  document.getElementById('breadcrumb').textContent = 'PrintShop Manager / ' + p.title;

  document.querySelectorAll('.page-content').forEach(el => el.classList.remove('active'));
  const pageEl = document.getElementById(pageId + 'Page');
  if (pageEl) pageEl.classList.add('active');

  p.render();

  document.getElementById('sidebar').classList.remove('open');
  history.replaceState(null, '', '#' + pageId);
}

// ── Modal helpers ───────────────────────────────────────
function openModal() {
  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

// ── Loading screen ──────────────────────────────────────
function showLoader(msg) {
  document.getElementById('appLoader').style.display = 'flex';
  const sub = document.getElementById('loaderSub');
  if (sub) sub.textContent = msg || '';
}

function hideLoader() {
  const loader = document.getElementById('appLoader');
  loader.style.opacity = '0';
  loader.style.transition = 'opacity .3s';
  setTimeout(() => { loader.style.display = 'none'; loader.style.opacity = '1'; }, 320);
}

// ── Connection status badge ──────────────────────────────
function setConnectionStatus(connected) {
  const badge = document.getElementById('connStatus');
  if (!badge) return;
  if (connected) {
    badge.textContent = '● Google Sheets';
    badge.style.color = 'var(--success)';
    badge.title = 'Connected to Google Sheets';
  } else {
    badge.textContent = '● Local Mode';
    badge.style.color = 'var(--warning)';
    badge.title = 'No Sheets URL configured — using local data';
  }
}

// ── Boot sequence ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  showLoader('Loading data…');

  // Mobile sidebar
  const menuBtn = document.getElementById('menuBtn');
  const sidebar = document.getElementById('sidebar');
  if (menuBtn) menuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));

  document.addEventListener('click', e => {
    if (window.innerWidth <= 768 && !sidebar.contains(e.target) && e.target !== menuBtn) {
      sidebar.classList.remove('open');
    }
  });

  // Modal: close on backdrop click or Escape
  document.getElementById('modalOverlay').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  // Load data
  try {
    const useSheets = !!GSHEET_CONFIG.WEB_APP_URL;
    showLoader(useSheets ? 'Connecting to Google Sheets…' : 'Loading local data…');
    await loadAll();
    setConnectionStatus(useSheets);
    showToast(useSheets ? 'Connected to Google Sheets ✓' : 'Running in local mode', useSheets ? 'success' : 'warning');
  } catch (err) {
    hideLoader();
    showToast('Failed to load data: ' + err.message, 'error');
    console.error('Boot error:', err);
    return;
  }

  // Update pending badge
  const pendingCount = DB.orders.filter(o => o.status === 'pending').length;
  const badge = document.getElementById('pendingBadge');
  if (badge) badge.textContent = pendingCount;

  hideLoader();

  // Route to hash or default
  const hash = window.location.hash.replace('#', '') || 'dashboard';
  navigate(pages[hash] ? hash : 'dashboard');
});

// ── Misc UI ─────────────────────────────────────────────
function checkMobile() {
  const menuBtn = document.getElementById('menuBtn');
  if (menuBtn) menuBtn.style.display = window.innerWidth <= 768 ? 'flex' : 'none';
}
window.addEventListener('resize', checkMobile);

function showNotifications() {
  const panel = document.getElementById('notifPanel');
  if (panel) panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

document.addEventListener('click', e => {
  const panel = document.getElementById('notifPanel');
  const bellBtn = e.target.closest('[onclick="showNotifications()"]');
  if (panel && !panel.contains(e.target) && !bellBtn) {
    panel.style.display = 'none';
  }
});
