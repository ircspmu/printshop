// ===== CUSTOMERS MODULE =====
function renderCustomers() {
  document.getElementById('customersPage').innerHTML = `
    <div class="stats-grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr));margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon blue">👥</div>
        <div class="stat-info"><div class="stat-label">Total Customers</div><div class="stat-value">${DB.customers.length}</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple">★</div>
        <div class="stat-info"><div class="stat-label">VIP</div><div class="stat-value">${DB.customers.filter(c=>c.status==='vip').length}</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon cyan">✦</div>
        <div class="stat-info"><div class="stat-label">New</div><div class="stat-value">${DB.customers.filter(c=>c.status==='new').length}</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">💰</div>
        <div class="stat-info">
          <div class="stat-label">Total Lifetime Value</div>
          <div class="stat-value" style="font-size:18px">${formatCurrency(DB.customers.reduce((s,c)=>s+Number(c.totalSpent||0),0))}</div>
        </div>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-bar">
          <span>🔍</span>
          <input type="text" placeholder="Search customers…" oninput="filterCustomers(this.value)">
        </div>
        <select class="form-control" style="width:auto" id="custStatusFilter" onchange="filterCustomers('')">
          <option value="">All Status</option>
          <option value="vip">VIP</option>
          <option value="active">Active</option>
          <option value="new">New</option>
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-primary" onclick="openNewCustomerModal()">➕ Add Customer</button>
      </div>
    </div>

    <div class="card">
      <div class="table-wrap" id="customerTableWrap">
        ${renderCustomerTable(DB.customers)}
      </div>
    </div>`;
}

function renderCustomerTable(customers) {
  if (!customers.length) return `<div class="empty-state"><div class="empty-icon">👥</div><div class="empty-title">No customers found</div></div>`;
  return `
    <table>
      <thead>
        <tr><th>ID</th><th>Name</th><th>Contact</th><th>Address</th><th>Orders</th><th>Total Spent</th><th>Joined</th><th>Status</th><th>Actions</th></tr>
      </thead>
      <tbody>
        ${customers.map(c => `
          <tr>
            <td class="text-gray text-sm">${c.id}</td>
            <td>
              <div style="display:flex;align-items:center;gap:10px">
                <div class="avatar" style="width:30px;height:30px;font-size:11px">${(c.name||'?').split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
                <span class="font-semibold">${c.name}</span>
              </div>
            </td>
            <td><div style="font-size:12.5px">${c.email||'—'}</div><div style="font-size:12px;color:var(--gray-400)">${c.phone||'—'}</div></td>
            <td class="text-gray">${c.address||'—'}</td>
            <td class="font-semibold text-center">${c.totalOrders||0}</td>
            <td class="font-semibold">${formatCurrency(c.totalSpent||0)}</td>
            <td class="text-gray">${formatDate(c.joined)}</td>
            <td>${getStatusBadge(c.status)}</td>
            <td>
              <div style="display:flex;gap:4px">
                <button class="btn btn-ghost btn-sm" onclick="viewCustomer('${c.id}')" title="View">👁</button>
                <button class="btn btn-ghost btn-sm" onclick="editCustomer('${c.id}')" title="Edit">✏️</button>
                <button class="btn btn-ghost btn-sm" style="color:var(--danger)" onclick="deleteCustomer('${c.id}')" title="Delete">🗑</button>
              </div>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

function filterCustomers(val) {
  const q      = val.toLowerCase();
  const status = document.getElementById('custStatusFilter')?.value || '';
  const filtered = DB.customers.filter(c =>
    ((c.name||'').toLowerCase().includes(q) || (c.email||'').toLowerCase().includes(q) || (c.phone||'').includes(q)) &&
    (!status || c.status === status)
  );
  const wrap = document.getElementById('customerTableWrap');
  if (wrap) wrap.innerHTML = renderCustomerTable(filtered);
}

function viewCustomer(id) {
  const c = DB.customers.find(x => x.id === id);
  if (!c) return;
  const custOrders = DB.orders.filter(o => o.customer === c.name);
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal modal-lg">
      <div class="modal-header">
        <span class="modal-title">👤 ${c.name}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;padding:16px;background:var(--gray-50);border-radius:10px">
          <div class="avatar" style="width:56px;height:56px;font-size:20px">${(c.name||'?').split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
          <div>
            <div style="font-size:18px;font-weight:700">${c.name} ${getStatusBadge(c.status)}</div>
            <div style="color:var(--gray-500);font-size:13px">${c.email||'—'} · ${c.phone||'—'}</div>
            <div style="color:var(--gray-400);font-size:12px">${c.address||'—'} · Joined ${formatDate(c.joined)}</div>
          </div>
        </div>
        <div class="grid-3" style="gap:12px;margin-bottom:20px">
          <div style="text-align:center;padding:14px;background:var(--primary-light);border-radius:10px">
            <div style="font-size:22px;font-weight:700;color:var(--primary)">${c.totalOrders||0}</div>
            <div style="font-size:12px;color:var(--gray-500)">Total Orders</div>
          </div>
          <div style="text-align:center;padding:14px;background:var(--success-light);border-radius:10px">
            <div style="font-size:20px;font-weight:700;color:var(--success)">${formatCurrency(c.totalSpent||0)}</div>
            <div style="font-size:12px;color:var(--gray-500)">Total Spent</div>
          </div>
          <div style="text-align:center;padding:14px;background:var(--warning-light);border-radius:10px">
            <div style="font-size:20px;font-weight:700;color:var(--warning)">${formatCurrency(c.totalOrders>0?(c.totalSpent/c.totalOrders):0)}</div>
            <div style="font-size:12px;color:var(--gray-500)">Avg. Order</div>
          </div>
        </div>
        <div style="font-size:13px;font-weight:600;color:var(--gray-700);margin-bottom:10px">ORDER HISTORY</div>
        ${custOrders.length ? `
          <div class="table-wrap">
            <table>
              <thead><tr><th>Order ID</th><th>Service</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>${custOrders.map(o=>`
                <tr>
                  <td class="text-primary font-semibold">${o.id}</td>
                  <td>${o.service}</td>
                  <td class="font-semibold">${formatCurrency(o.amount)}</td>
                  <td>${formatDate(o.date)}</td>
                  <td>${getStatusBadge(o.status)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>` : `<div class="empty-state" style="padding:20px"><div class="empty-text">No orders yet.</div></div>`}
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Close</button>
        <button class="btn btn-primary" onclick="closeModal();editCustomer('${c.id}')">Edit Customer</button>
      </div>
    </div>`;
  openModal();
}

function openNewCustomerModal(existing = null) {
  const isEdit = !!existing;
  const c = existing || { id:'', name:'', email:'', phone:'', address:'', status:'active', totalOrders:0, totalSpent:0, joined:new Date().toISOString().split('T')[0] };
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">${isEdit ? '✏️ Edit Customer' : '➕ Add Customer'}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input class="form-control" id="cName" value="${c.name}" placeholder="e.g. Maria Santos">
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-control" id="cStatus">
              ${['active','vip','new'].map(s=>`<option value="${s}" ${c.status===s?'selected':''}>${s.replace(/\b\w/g,x=>x.toUpperCase())}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Email</label>
            <input class="form-control" id="cEmail" type="email" value="${c.email||''}" placeholder="email@example.com">
          </div>
          <div class="form-group">
            <label class="form-label">Phone</label>
            <input class="form-control" id="cPhone" value="${c.phone||''}" placeholder="09XXXXXXXXX">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Address</label>
          <input class="form-control" id="cAddress" value="${c.address||''}" placeholder="City / Municipality">
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="saveCustBtn" onclick="saveCustomer('${c.id}')">${isEdit ? 'Save Changes' : 'Add Customer'}</button>
      </div>
    </div>`;
  openModal();
}

async function saveCustomer(existingId) {
  const name    = document.getElementById('cName').value.trim();
  const email   = document.getElementById('cEmail').value.trim();
  const phone   = document.getElementById('cPhone').value.trim();
  const address = document.getElementById('cAddress').value.trim();
  const status  = document.getElementById('cStatus').value;
  if (!name) { showToast('Name is required.', 'error'); return; }

  const btn = document.getElementById('saveCustBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }

  closeModal();

  if (existingId) {
    await optimisticUpdate('customers', existingId, { name, email, phone, address, status }, renderCustomers);
    showToast('Customer updated!');
  } else {
    const id  = await nextId('customers');
    const row = { id, name, email, phone, address, status, totalOrders:0, totalSpent:0, joined:new Date().toISOString().split('T')[0] };
    await optimisticAdd('customers', row, renderCustomers);
    showToast('Customer added!');
  }
}

function editCustomer(id) {
  const c = DB.customers.find(x => x.id === id);
  if (c) openNewCustomerModal(c);
}

async function deleteCustomer(id) {
  if (!confirm('Delete this customer?')) return;
  await optimisticDelete('customers', id, renderCustomers);
  showToast('Customer deleted.', 'warning');
}
