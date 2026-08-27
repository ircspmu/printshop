// ===== PRODUCTS & SERVICES MODULE =====
function renderProducts() {
  const categories = [...new Set(DB.products.map(p => p.category))];
  document.getElementById('productsPage').innerHTML = `
    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-bar">
          <span>🔍</span>
          <input type="text" placeholder="Search products…" oninput="filterProducts(this.value)">
        </div>
        <select class="form-control" style="width:auto" id="prodCatFilter" onchange="filterProducts('')">
          <option value="">All Categories</option>
          ${categories.map(c=>`<option value="${c}">${c}</option>`).join('')}
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-primary" onclick="openNewProductModal()">➕ Add Product</button>
      </div>
    </div>
    <div class="grid-auto" id="productsGrid">
      ${renderProductCards(DB.products)}
    </div>`;
}

function renderProductCards(products) {
  if (!products.length) return `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">📦</div><div class="empty-title">No products found</div></div>`;
  return products.map(p => `
    <div class="product-card">
      <div class="product-card-img">${p.icon||'📄'}</div>
      <div class="product-card-body">
        <div class="product-card-name">${p.name}</div>
        <div class="product-card-cat"><span class="badge badge-gray">${p.category}</span></div>
        <div class="product-card-price">${formatCurrency(p.price||0)} <span style="font-size:11px;color:var(--gray-400)">${p.unit||''}</span></div>
        <div style="font-size:12px;color:var(--gray-400);margin-top:6px">${p.description||''}</div>
      </div>
      <div class="product-card-footer">
        <button class="btn btn-outline btn-sm" onclick="editProduct('${p.id}')">✏️ Edit</button>
        <button class="btn btn-ghost btn-sm" style="color:var(--danger)" onclick="deleteProduct('${p.id}')">🗑 Delete</button>
      </div>
    </div>`).join('');
}

function filterProducts(val) {
  const q   = val.toLowerCase();
  const cat = document.getElementById('prodCatFilter')?.value || '';
  const filtered = DB.products.filter(p =>
    ((p.name||'').toLowerCase().includes(q)||(p.category||'').toLowerCase().includes(q)) &&
    (!cat || p.category === cat)
  );
  const grid = document.getElementById('productsGrid');
  if (grid) grid.innerHTML = renderProductCards(filtered);
}

function openNewProductModal(existing = null) {
  const isEdit = !!existing;
  const p = existing || { id:'', name:'', category:'', price:'', unit:'per piece', icon:'📄', description:'' };
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">${isEdit ? '✏️ Edit Product' : '➕ Add Product'}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Product Name *</label>
            <input class="form-control" id="pName" value="${p.name||''}" placeholder="e.g. Tarpaulin Print">
          </div>
          <div class="form-group">
            <label class="form-label">Category *</label>
            <input class="form-control" id="pCat" value="${p.category||''}" list="catList" placeholder="e.g. Large Format">
            <datalist id="catList">${[...new Set(DB.products.map(x=>x.category))].map(c=>`<option value="${c}">`).join('')}</datalist>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Price (₱) *</label>
            <input class="form-control" id="pPrice" type="number" min="0" step="0.01" value="${p.price||''}" placeholder="0.00">
          </div>
          <div class="form-group">
            <label class="form-label">Unit</label>
            <input class="form-control" id="pUnit" value="${p.unit||'per piece'}" placeholder="per piece, per sq ft…">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Icon (emoji)</label>
          <input class="form-control" id="pIcon" value="${p.icon||'📄'}" placeholder="📄">
        </div>
        <div class="form-group">
          <label class="form-label">Description</label>
          <textarea class="form-control" id="pDesc" placeholder="Short description…">${p.description||''}</textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="saveProdBtn" onclick="saveProduct('${p.id}')">${isEdit ? 'Save Changes' : 'Add Product'}</button>
      </div>
    </div>`;
  openModal();
}

async function saveProduct(existingId) {
  const name        = document.getElementById('pName').value.trim();
  const category    = document.getElementById('pCat').value.trim();
  const price       = parseFloat(document.getElementById('pPrice').value) || 0;
  const unit        = document.getElementById('pUnit').value.trim() || 'per piece';
  const icon        = document.getElementById('pIcon').value.trim() || '📄';
  const description = document.getElementById('pDesc').value.trim();
  if (!name || !category) { showToast('Name and category are required.', 'error'); return; }

  const btn = document.getElementById('saveProdBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
  closeModal();

  if (existingId) {
    await optimisticUpdate('products', existingId, { name, category, price, unit, icon, description }, renderProducts);
    showToast('Product updated!');
  } else {
    const id  = await nextId('products');
    const row = { id, name, category, price, unit, icon, description };
    await optimisticAdd('products', row, renderProducts);
    showToast('Product added!');
  }
}

function editProduct(id) {
  const p = DB.products.find(x => x.id === id);
  if (p) openNewProductModal(p);
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  await optimisticDelete('products', id, renderProducts);
  showToast('Product deleted.', 'warning');
}
