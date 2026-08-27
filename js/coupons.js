// ===== COUPONS & DISCOUNTS MODULE =====
function renderCoupons() {
  const active    = DB.coupons.filter(c=>c.status==='active').length;
  const expired   = DB.coupons.filter(c=>c.status==='expired').length;
  const totalUses = DB.coupons.reduce((s,c)=>s+Number(c.uses||0),0);

  document.getElementById('couponsPage').innerHTML = `
    <div class="stats-grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr));margin-bottom:20px">
      <div class="stat-card"><div class="stat-icon green">🎟️</div><div class="stat-info"><div class="stat-label">Active Coupons</div><div class="stat-value">${active}</div></div></div>
      <div class="stat-card"><div class="stat-icon red">⏰</div><div class="stat-info"><div class="stat-label">Expired</div><div class="stat-value">${expired}</div></div></div>
      <div class="stat-card"><div class="stat-icon blue">📊</div><div class="stat-info"><div class="stat-label">Total Uses</div><div class="stat-value">${totalUses}</div></div></div>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-bar">
          <span>🔍</span>
          <input type="text" placeholder="Search coupons…" oninput="filterCoupons(this.value)">
        </div>
        <select class="form-control" style="width:auto" id="cpnStatusFilter" onchange="filterCoupons('')">
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-primary" onclick="openNewCouponModal()">➕ Create Coupon</button>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px" id="couponsGrid">
      ${renderCouponCards(DB.coupons)}
    </div>`;
}

function renderCouponCards(coupons) {
  if (!coupons.length) return `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">🎟️</div><div class="empty-title">No coupons found</div></div>`;
  return coupons.map(c => {
    const uses    = Number(c.uses||0);
    const maxUses = Number(c.maxUses||1);
    const usePct  = Math.min(100, Math.round((uses/maxUses)*100));
    return `
      <div class="coupon-card" style="${c.status==='expired'?'opacity:.6':''}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
          <div class="coupon-code">${c.code}</div>
          ${getStatusBadge(c.status)}
        </div>
        <div class="coupon-discount">${c.type==='percent'?c.value+'% OFF':'₱'+c.value+' OFF'} · Min. order ${formatCurrency(c.minOrder||0)}</div>
        <div style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--gray-500);margin-bottom:4px">
            <span>${uses} / ${maxUses} uses</span><span>${usePct}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill ${usePct>=100?'red':usePct>=75?'orange':'green'}" style="width:${usePct}%"></div>
          </div>
        </div>
        <div class="coupon-meta">
          <span>📅 Expires: ${formatDate(c.expiry)}</span>
          <span>🏷️ ${c.type==='percent'?'Percentage':'Fixed'}</span>
        </div>
        <div style="display:flex;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid var(--gray-100)">
          <button class="btn btn-outline btn-sm" onclick="editCoupon('${c.id}')">✏️ Edit</button>
          <button class="btn btn-ghost btn-sm" style="color:var(--danger)" onclick="deleteCoupon('${c.id}')">🗑 Delete</button>
          <button class="btn btn-ghost btn-sm" onclick="copyCouponCode('${c.code}')" style="margin-left:auto" title="Copy">📋 Copy</button>
        </div>
      </div>`;
  }).join('');
}

function filterCoupons(val) {
  const q      = val.toLowerCase();
  const status = document.getElementById('cpnStatusFilter')?.value || '';
  const filtered = DB.coupons.filter(c =>
    (c.code||'').toLowerCase().includes(q) && (!status || c.status===status)
  );
  const grid = document.getElementById('couponsGrid');
  if (grid) grid.innerHTML = renderCouponCards(filtered);
}

function openNewCouponModal(existing = null) {
  const isEdit = !!existing;
  const c = existing || { id:'', code:'', type:'percent', value:'', minOrder:'', maxUses:100, expiry:'', status:'active' };
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">${isEdit ? '✏️ Edit Coupon' : '➕ Create Coupon'}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Coupon Code *</label>
            <input class="form-control" id="cpnCode" value="${c.code||''}" placeholder="e.g. SAVE20" style="text-transform:uppercase" oninput="this.value=this.value.toUpperCase()">
          </div>
          <div class="form-group">
            <label class="form-label">Discount Type</label>
            <select class="form-control" id="cpnType">
              <option value="percent" ${c.type==='percent'?'selected':''}>Percentage (%)</option>
              <option value="fixed" ${c.type==='fixed'?'selected':''}>Fixed Amount (₱)</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Discount Value *</label>
            <input class="form-control" id="cpnValue" type="number" min="0" value="${c.value||''}" placeholder="e.g. 20">
          </div>
          <div class="form-group">
            <label class="form-label">Min. Order (₱)</label>
            <input class="form-control" id="cpnMin" type="number" min="0" value="${c.minOrder||0}" placeholder="0">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Max Uses</label>
            <input class="form-control" id="cpnMax" type="number" min="1" value="${c.maxUses||100}">
          </div>
          <div class="form-group">
            <label class="form-label">Expiry Date</label>
            <input class="form-control" id="cpnExpiry" type="date" value="${c.expiry||''}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select class="form-control" id="cpnStatus">
            <option value="active" ${c.status==='active'?'selected':''}>Active</option>
            <option value="expired" ${c.status==='expired'?'selected':''}>Expired / Disabled</option>
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="saveCpnBtn" onclick="saveCoupon('${c.id||''}')">${isEdit ? 'Save Changes' : 'Create Coupon'}</button>
      </div>
    </div>`;
  openModal();
}

async function saveCoupon(existingId) {
  const code     = document.getElementById('cpnCode').value.trim().toUpperCase();
  const type     = document.getElementById('cpnType').value;
  const value    = parseFloat(document.getElementById('cpnValue').value) || 0;
  const minOrder = parseFloat(document.getElementById('cpnMin').value) || 0;
  const maxUses  = parseInt(document.getElementById('cpnMax').value) || 100;
  const expiry   = document.getElementById('cpnExpiry').value;
  const status   = document.getElementById('cpnStatus').value;
  if (!code || !value) { showToast('Code and discount value are required.', 'error'); return; }

  const btn = document.getElementById('saveCpnBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
  closeModal();

  if (existingId) {
    await optimisticUpdate('coupons', existingId, { code, type, value, minOrder, maxUses, expiry, status }, renderCoupons);
    showToast('Coupon updated!');
  } else {
    const id  = await nextId('coupons');
    const row = { id, code, type, value, minOrder, maxUses, uses: 0, expiry, status };
    await optimisticAdd('coupons', row, renderCoupons);
    showToast('Coupon created!');
  }
}

function editCoupon(id) {
  const c = DB.coupons.find(x => x.id === id);
  if (c) openNewCouponModal(c);
}

async function deleteCoupon(id) {
  if (!confirm('Delete this coupon?')) return;
  await optimisticDelete('coupons', id, renderCoupons);
  showToast('Coupon deleted.', 'warning');
}

function copyCouponCode(code) {
  navigator.clipboard?.writeText(code)
    .then(() => showToast(`Copied "${code}" to clipboard!`))
    .catch(() => showToast(`Code: ${code}`, 'info'));
}
