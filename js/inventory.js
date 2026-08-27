// ===== INVENTORY MODULE =====
function renderInventory() {
  const categories = [...new Set(DB.inventory.map(i => i.category))];
  const lowStock   = DB.inventory.filter(i => Number(i.qty) <= Number(i.minQty)).length;

  document.getElementById('inventoryPage').innerHTML = `
    <div class="stats-grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr));margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon blue">📦</div>
        <div class="stat-info"><div class="stat-label">Total Items</div><div class="stat-value">${DB.inventory.length}</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">⚠️</div>
        <div class="stat-info">
          <div class="stat-label">Low Stock</div>
          <div class="stat-value">${lowStock}</div>
          <div class="stat-change ${lowStock>0?'down':'up'}">${lowStock>0?'Reorder needed':'All good'}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">💵</div>
        <div class="stat-info">
          <div class="stat-label">Total Value</div>
          <div class="stat-value" style="font-size:18px">${formatCurrency(DB.inventory.reduce((s,i)=>s+Number(i.qty||0)*Number(i.cost||0),0))}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">🏷️</div>
        <div class="stat-info"><div class="stat-label">Categories</div><div class="stat-value">${categories.length}</div></div>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-bar">
          <span>🔍</span>
          <input type="text" placeholder="Search inventory…" oninput="filterInventory(this.value)">
        </div>
        <select class="form-control" style="width:auto" id="invCatFilter" onchange="filterInventory('')">
          <option value="">All Categories</option>
          ${categories.map(c=>`<option value="${c}">${c}</option>`).join('')}
        </select>
        <select class="form-control" style="width:auto" id="invStockFilter" onchange="filterInventory('')">
          <option value="">All Levels</option>
          <option value="low">Low Stock Only</option>
          <option value="ok">Sufficient Only</option>
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-primary" onclick="openNewInventoryModal()">➕ Add Item</button>
      </div>
    </div>

    <div class="card">
      <div class="table-wrap" id="inventoryTableWrap">
        ${renderInventoryTable(DB.inventory)}
      </div>
    </div>`;
}

function renderInventoryTable(items) {
  if (!items.length) return `<div class="empty-state"><div class="empty-icon">📦</div><div class="empty-title">No items found</div></div>`;
  return `
    <table>
      <thead>
        <tr><th>ID</th><th>Item Name</th><th>Category</th><th>Stock Level</th><th>Qty</th><th>Min. Qty</th><th>Unit Cost</th><th>Total Value</th><th>Supplier</th><th>Actions</th></tr>
      </thead>
      <tbody>
        ${items.map(i => {
          const qty    = Number(i.qty || 0);
          const minQty = Number(i.minQty || 0);
          const isLow  = qty <= minQty;
          const pct    = Math.min(100, Math.round((qty / Math.max(minQty * 3, 1)) * 100));
          return `
            <tr>
              <td class="text-gray text-sm">${i.id}</td>
              <td class="font-semibold">${i.name}</td>
              <td><span class="badge badge-gray">${i.category}</span></td>
              <td style="min-width:140px">
                <div class="inv-level-bar">
                  <div class="progress-bar" style="flex:1"><div class="progress-fill ${isLow?'red':'green'}" style="width:${pct}%"></div></div>
                  ${isLow ? '<span class="badge badge-red" style="font-size:10px">Low</span>' : '<span class="badge badge-green" style="font-size:10px">OK</span>'}
                </div>
              </td>
              <td class="${isLow?'text-danger font-semibold':''}">${qty} ${i.unit}</td>
              <td class="text-gray">${minQty} ${i.unit}</td>
              <td>${formatCurrency(i.cost||0)}</td>
              <td class="font-semibold">${formatCurrency(qty * Number(i.cost||0))}</td>
              <td class="text-gray">${i.supplier||'—'}</td>
              <td>
                <div style="display:flex;gap:4px">
                  <button class="btn btn-ghost btn-sm" onclick="restockModal('${i.id}')" title="Restock">📥</button>
                  <button class="btn btn-ghost btn-sm" onclick="editInventoryItem('${i.id}')" title="Edit">✏️</button>
                  <button class="btn btn-ghost btn-sm" style="color:var(--danger)" onclick="deleteInventoryItem('${i.id}')" title="Delete">🗑</button>
                </div>
              </td>
            </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}

function filterInventory(val) {
  const q     = val.toLowerCase();
  const cat   = document.getElementById('invCatFilter')?.value || '';
  const stock = document.getElementById('invStockFilter')?.value || '';
  const filtered = DB.inventory.filter(i => {
    const matchQ     = (i.name||'').toLowerCase().includes(q) || (i.category||'').toLowerCase().includes(q);
    const matchCat   = !cat   || i.category === cat;
    const matchStock = !stock || (stock === 'low' ? Number(i.qty)<=Number(i.minQty) : Number(i.qty)>Number(i.minQty));
    return matchQ && matchCat && matchStock;
  });
  const wrap = document.getElementById('inventoryTableWrap');
  if (wrap) wrap.innerHTML = renderInventoryTable(filtered);
}

function openNewInventoryModal(existing = null) {
  const isEdit = !!existing;
  const i = existing || { id:'', name:'', category:'', qty:0, unit:'pcs', minQty:0, cost:0, supplier:'' };
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">${isEdit ? '✏️ Edit Item' : '➕ Add Inventory Item'}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Item Name *</label>
            <input class="form-control" id="iName" value="${i.name||''}" placeholder="e.g. A4 Bond Paper">
          </div>
          <div class="form-group">
            <label class="form-label">Category *</label>
            <input class="form-control" id="iCat" value="${i.category||''}" list="invCatList" placeholder="Paper, Ink, Media…">
            <datalist id="invCatList">${[...new Set(DB.inventory.map(x=>x.category))].map(c=>`<option value="${c}">`).join('')}</datalist>
          </div>
        </div>
        <div class="form-row-3">
          <div class="form-group">
            <label class="form-label">Quantity *</label>
            <input class="form-control" id="iQty" type="number" min="0" value="${i.qty||0}">
          </div>
          <div class="form-group">
            <label class="form-label">Unit</label>
            <input class="form-control" id="iUnit" value="${i.unit||'pcs'}" placeholder="pcs, ream, roll…">
          </div>
          <div class="form-group">
            <label class="form-label">Min. Qty *</label>
            <input class="form-control" id="iMinQty" type="number" min="0" value="${i.minQty||0}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Unit Cost (₱)</label>
            <input class="form-control" id="iCost" type="number" min="0" step="0.01" value="${i.cost||0}">
          </div>
          <div class="form-group">
            <label class="form-label">Supplier</label>
            <input class="form-control" id="iSupplier" value="${i.supplier||''}" placeholder="Supplier name">
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="saveInvBtn" onclick="saveInventoryItem('${i.id}')">${isEdit ? 'Save Changes' : 'Add Item'}</button>
      </div>
    </div>`;
  openModal();
}

async function saveInventoryItem(existingId) {
  const name     = document.getElementById('iName').value.trim();
  const category = document.getElementById('iCat').value.trim();
  const qty      = parseInt(document.getElementById('iQty').value) || 0;
  const unit     = document.getElementById('iUnit').value.trim() || 'pcs';
  const minQty   = parseInt(document.getElementById('iMinQty').value) || 0;
  const cost     = parseFloat(document.getElementById('iCost').value) || 0;
  const supplier = document.getElementById('iSupplier').value.trim();
  if (!name || !category) { showToast('Name and category are required.', 'error'); return; }

  const btn = document.getElementById('saveInvBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
  closeModal();

  if (existingId) {
    await optimisticUpdate('inventory', existingId, { name, category, qty, unit, minQty, cost, supplier }, renderInventory);
    showToast('Item updated!');
  } else {
    const id  = await nextId('inventory');
    const row = { id, name, category, qty, unit, minQty, cost, supplier };
    await optimisticAdd('inventory', row, renderInventory);
    showToast('Item added!');
  }
}

function restockModal(id) {
  const item = DB.inventory.find(x => x.id === id);
  if (!item) return;
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">📥 Restock — ${item.name}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <p style="color:var(--gray-600);margin-bottom:16px">Current stock: <strong>${item.qty} ${item.unit}</strong></p>
        <div class="form-group">
          <label class="form-label">Quantity to Add *</label>
          <input class="form-control" id="restockQty" type="number" min="1" value="10">
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-success" id="applyRestockBtn" onclick="applyRestock('${id}')">📥 Add Stock</button>
      </div>
    </div>`;
  openModal();
}

async function applyRestock(id) {
  const item = DB.inventory.find(x => x.id === id);
  const add  = parseInt(document.getElementById('restockQty').value) || 0;
  if (!item || add <= 0) { showToast('Enter a valid quantity.', 'error'); return; }

  const btn = document.getElementById('applyRestockBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
  closeModal();

  const newQty = Number(item.qty) + add;
  await optimisticUpdate('inventory', id, { qty: newQty }, renderInventory);
  showToast(`Added ${add} ${item.unit} to ${item.name}.`);
}

function editInventoryItem(id) {
  const item = DB.inventory.find(x => x.id === id);
  if (item) openNewInventoryModal(item);
}

async function deleteInventoryItem(id) {
  if (!confirm('Delete this inventory item?')) return;
  await optimisticDelete('inventory', id, renderInventory);
  showToast('Item deleted.', 'warning');
}
