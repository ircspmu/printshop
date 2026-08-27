// ===== PRICE LIST MODULE =====
function renderPriceList() {
  const categories = [...new Set(DB.priceList.map(p => p.category))];
  document.getElementById('priceListPage').innerHTML = `
    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-bar">
          <span>🔍</span>
          <input type="text" placeholder="Search services…" oninput="filterPriceList(this.value)">
        </div>
        <select class="form-control" style="width:auto" id="plCatFilter" onchange="filterPriceList('')">
          <option value="">All Categories</option>
          ${categories.map(c=>`<option value="${c}">${c}</option>`).join('')}
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-outline" onclick="window.print()">🖨️ Print</button>
        <button class="btn btn-primary" onclick="openNewPriceModal()">➕ Add Service</button>
      </div>
    </div>
    <div id="priceListContent">
      ${renderPriceListByCategory(DB.priceList, categories)}
    </div>`;
}

function renderPriceListByCategory(items, cats) {
  if (!items.length) return `<div class="empty-state"><div class="empty-icon">💰</div><div class="empty-title">No price items found</div></div>`;
  const activeCats = cats || [...new Set(items.map(p=>p.category))];
  return activeCats.map(cat => {
    const catItems = items.filter(p=>p.category===cat);
    if (!catItems.length) return '';
    return `
      <div class="card mb-16">
        <div class="card-header">
          <div class="card-title" style="color:var(--primary)">${getCatIcon(cat)} ${cat}</div>
          <span class="badge badge-gray">${catItems.length} service${catItems.length>1?'s':''}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Service</th><th>Size / Spec</th><th>Price</th><th>Notes</th><th>Actions</th></tr></thead>
            <tbody>
              ${catItems.map(p => {
                const idx = DB.priceList.indexOf(p);
                return `
                  <tr>
                    <td class="font-semibold">${p.service}</td>
                    <td class="text-gray">${p.size||'—'}</td>
                    <td><span style="font-size:15px;font-weight:700;color:var(--primary)">${formatCurrency(p.price||0)}</span></td>
                    <td class="text-gray text-sm">${p.notes||'—'}</td>
                    <td>
                      <div style="display:flex;gap:4px">
                        <button class="btn btn-ghost btn-sm" onclick="editPriceItem(${idx})" title="Edit">✏️</button>
                        <button class="btn btn-ghost btn-sm" style="color:var(--danger)" onclick="deletePriceItem(${idx})" title="Delete">🗑</button>
                      </div>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }).join('');
}

function getCatIcon(cat) {
  const icons = { 'Large Format':'🖼️','Cards & ID':'💼','Documents':'📄','Photos':'📸','Stickers':'🏷️','Finishing':'✨' };
  return icons[cat] || '📦';
}

function filterPriceList(val) {
  const q   = val.toLowerCase();
  const cat = document.getElementById('plCatFilter')?.value || '';
  const filtered = DB.priceList.filter(p =>
    ((p.service||'').toLowerCase().includes(q)||(p.size||'').toLowerCase().includes(q)) &&
    (!cat || p.category===cat)
  );
  const content = document.getElementById('priceListContent');
  if (content) content.innerHTML = renderPriceListByCategory(filtered);
}

function openNewPriceModal(existing = null, idx = null) {
  const isEdit = existing !== null;
  const p = existing || { category:'', service:'', size:'', price:'', notes:'' };
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">${isEdit ? '✏️ Edit Price Item' : '➕ Add Service'}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Category *</label>
            <input class="form-control" id="plCat" value="${p.category||''}" list="plCatList" placeholder="e.g. Large Format">
            <datalist id="plCatList">${[...new Set(DB.priceList.map(x=>x.category))].map(c=>`<option value="${c}">`).join('')}</datalist>
          </div>
          <div class="form-group">
            <label class="form-label">Service Name *</label>
            <input class="form-control" id="plService" value="${p.service||''}" placeholder="e.g. Tarpaulin Print">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Size / Spec</label>
            <input class="form-control" id="plSize" value="${p.size||''}" placeholder="e.g. A4, per sq ft">
          </div>
          <div class="form-group">
            <label class="form-label">Price (₱) *</label>
            <input class="form-control" id="plPrice" type="number" min="0" step="0.01" value="${p.price||''}" placeholder="0.00">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Notes</label>
          <input class="form-control" id="plNotes" value="${p.notes||''}" placeholder="e.g. Min. 100 pcs, Full color">
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="savePlBtn" onclick="savePriceItem(${idx})">${isEdit ? 'Save Changes' : 'Add to Price List'}</button>
      </div>
    </div>`;
  openModal();
}

async function savePriceItem(existingIdx) {
  const category = document.getElementById('plCat').value.trim();
  const service  = document.getElementById('plService').value.trim();
  const size     = document.getElementById('plSize').value.trim() || 'Standard';
  const price    = parseFloat(document.getElementById('plPrice').value) || 0;
  const notes    = document.getElementById('plNotes').value.trim();
  if (!category || !service) { showToast('Category and service name are required.', 'error'); return; }

  const btn = document.getElementById('savePlBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }

  const newItem = { category, service, size, price, notes };

  if (existingIdx !== null && existingIdx >= 0) {
    // PriceList rows have no id — update in-place and sync full row
    const old = DB.priceList[existingIdx];
    Object.assign(old, newItem);
    closeModal();
    renderPriceList();
    // Sync: priceList uses row position, find by service+category match
    if (GSHEET_CONFIG.WEB_APP_URL) {
      try {
        // Use service name as identifier for update (sheet uses service column)
        await GS.update('priceList', old.service, newItem);
      } catch (err) {
        showToast('Sync failed: ' + err.message, 'error');
      }
    }
    showToast('Price item updated!');
  } else {
    DB.priceList.push(newItem);
    closeModal();
    renderPriceList();
    if (GSHEET_CONFIG.WEB_APP_URL) {
      try { await GS.add('priceList', newItem); }
      catch (err) { showToast('Sync failed: ' + err.message, 'error'); }
    }
    showToast('Service added to price list!');
  }
}

function editPriceItem(idx) {
  openNewPriceModal(DB.priceList[idx], idx);
}

async function deletePriceItem(idx) {
  if (!confirm('Remove this service from the price list?')) return;
  const item = DB.priceList.splice(idx, 1)[0];
  renderPriceList();
  if (GSHEET_CONFIG.WEB_APP_URL && item) {
    try { await GS.remove('priceList', item.service); }
    catch (err) { showToast('Sync failed: ' + err.message, 'error'); }
  }
  showToast('Service removed.', 'warning');
}
