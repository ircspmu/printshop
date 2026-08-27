// ===== PRINT JOB MANAGEMENT MODULE =====
let orderFilter = 'all';

function renderOrders() {
  const filtered = orderFilter === 'all'
    ? DB.orders
    : DB.orders.filter(o => o.status === orderFilter);

  document.getElementById('ordersPage').innerHTML = `
    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-bar">
          <span>🔍</span>
          <input type="text" id="orderSearch" placeholder="Search orders…" oninput="filterOrderSearch(this.value)">
        </div>
        <select class="form-control" style="width:auto" onchange="orderFilter=this.value;renderOrders()">
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="in_production">In Production</option>
          <option value="ready">Ready for Pickup</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-primary" onclick="openNewOrderModal()">➕ New Print Job</button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Print Jobs</div>
          <div class="card-subtitle">${filtered.length} order${filtered.length !== 1 ? 's' : ''} found</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${['all','pending','in_production','ready','completed'].map(s => `
            <span class="badge ${orderFilter===s?'badge-blue':'badge-gray'}"
              style="cursor:pointer"
              onclick="orderFilter='${s}';renderOrders()">
              ${s === 'all' ? 'All' : s.replace('_',' ')}
            </span>
          `).join('')}
        </div>
      </div>
      <div class="table-wrap" id="orderTableWrap">
        ${renderOrderTable(filtered)}
      </div>
    </div>
  `;
}

function renderOrderTable(orders) {
  if (!orders.length) return `
    <div class="empty-state">
      <div class="empty-icon">📋</div>
      <div class="empty-title">No orders found</div>
      <div class="empty-text">Adjust filters or add a new print job.</div>
    </div>`;

  return `
    <table>
      <thead>
        <tr>
          <th>Order ID</th><th>Customer</th><th>Service</th>
          <th>Size / Qty</th><th>Amount</th><th>Date</th>
          <th>Status</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${orders.map(o => `
          <tr>
            <td><span class="text-primary font-semibold">${o.id}</span></td>
            <td>${o.customer}</td>
            <td>${o.service}</td>
            <td>${o.size} × ${o.qty}</td>
            <td class="font-semibold">${formatCurrency(o.amount)}</td>
            <td>${formatDate(o.date)}</td>
            <td>${getStatusBadge(o.status)}</td>
            <td>
              <div style="display:flex;gap:4px">
                <button class="btn btn-ghost btn-sm" onclick="viewOrder('${o.id}')" title="View">👁</button>
                <button class="btn btn-ghost btn-sm" onclick="editOrderStatus('${o.id}')" title="Update Status">✏️</button>
                <button class="btn btn-ghost btn-sm" style="color:var(--danger)" onclick="deleteOrder('${o.id}')" title="Delete">🗑</button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

function filterOrderSearch(val) {
  const q = val.toLowerCase();
  const filtered = DB.orders.filter(o =>
    o.id.toLowerCase().includes(q) ||
    o.customer.toLowerCase().includes(q) ||
    o.service.toLowerCase().includes(q)
  );
  const wrap = document.getElementById('orderTableWrap');
  if (wrap) wrap.innerHTML = renderOrderTable(filtered);
}

function openNewOrderModal() {
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal modal-lg">
      <div class="modal-header">
        <span class="modal-title">➕ New Print Job</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Customer Name *</label>
            <input class="form-control" id="noCust" placeholder="e.g. Maria Santos" list="custList">
            <datalist id="custList">${DB.customers.map(c=>`<option value="${c.name}">`).join('')}</datalist>
          </div>
          <div class="form-group">
            <label class="form-label">Service *</label>
            <select class="form-control" id="noService">
              <option value="">Select service…</option>
              ${DB.products.map(p=>`<option value="${p.name}">${p.name}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Size / Specifications</label>
            <input class="form-control" id="noSize" placeholder="e.g. 4x8 ft, A4, Standard">
          </div>
          <div class="form-group">
            <label class="form-label">Quantity *</label>
            <input class="form-control" id="noQty" type="number" min="1" value="1">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Amount (₱) *</label>
            <input class="form-control" id="noAmount" type="number" min="0" placeholder="0.00">
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-control" id="noStatus">
              <option value="pending">Pending</option>
              <option value="in_production">In Production</option>
              <option value="ready">Ready for Pickup</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Notes</label>
          <textarea class="form-control" id="noNotes" placeholder="Special instructions, finishes, etc."></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="saveOrderBtn" onclick="saveNewOrder()">Save Print Job</button>
      </div>
    </div>`;
  openModal();
}

async function saveNewOrder() {
  const cust    = document.getElementById('noCust').value.trim();
  const service = document.getElementById('noService').value;
  const qty     = parseInt(document.getElementById('noQty').value) || 1;
  const amount  = parseFloat(document.getElementById('noAmount').value) || 0;
  const size    = document.getElementById('noSize').value.trim() || 'Standard';
  const status  = document.getElementById('noStatus').value;
  const notes   = document.getElementById('noNotes').value.trim();

  if (!cust || !service) { showToast('Please fill in required fields.', 'error'); return; }

  const btn = document.getElementById('saveOrderBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }

  const id    = await nextId('orders');
  const today = new Date().toISOString().split('T')[0];
  const row   = { id, customer:cust, service, size, qty, amount, status, date:today, notes };

  closeModal();
  await optimisticAdd('orders', row, renderOrders);
  showToast(`Print job ${id} created!`);
}

function viewOrder(id) {
  const o = DB.orders.find(x => x.id === id);
  if (!o) return;
  const statusFlow = ['pending','in_production','ready','completed'];
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal modal-lg">
      <div class="modal-header">
        <span class="modal-title">📋 Order Details — ${o.id}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="grid-2" style="gap:20px;margin-bottom:20px">
          <div><div style="font-size:12px;color:var(--gray-400);margin-bottom:4px">CUSTOMER</div><div class="font-semibold">${o.customer}</div></div>
          <div><div style="font-size:12px;color:var(--gray-400);margin-bottom:4px">ORDER DATE</div><div class="font-semibold">${formatDate(o.date)}</div></div>
          <div><div style="font-size:12px;color:var(--gray-400);margin-bottom:4px">SERVICE</div><div class="font-semibold">${o.service}</div></div>
          <div><div style="font-size:12px;color:var(--gray-400);margin-bottom:4px">SIZE / QTY</div><div class="font-semibold">${o.size} × ${o.qty}</div></div>
          <div><div style="font-size:12px;color:var(--gray-400);margin-bottom:4px">AMOUNT</div><div class="font-semibold text-primary" style="font-size:18px">${formatCurrency(o.amount)}</div></div>
          <div><div style="font-size:12px;color:var(--gray-400);margin-bottom:4px">STATUS</div>${getStatusBadge(o.status)}</div>
        </div>
        ${o.notes ? `<div style="background:var(--gray-50);border-radius:8px;padding:12px;margin-bottom:20px"><span style="font-size:12px;color:var(--gray-400)">NOTES: </span>${o.notes}</div>` : ''}
        <div style="font-size:13px;font-weight:600;color:var(--gray-700);margin-bottom:12px">PRODUCTION TIMELINE</div>
        <div class="timeline">
          ${statusFlow.map(s => {
            const idx    = statusFlow.indexOf(s);
            const curIdx = statusFlow.indexOf(o.status);
            const state  = idx < curIdx ? 'done' : idx === curIdx ? 'current' : 'pending';
            const icons  = { pending:'⏳', in_production:'⚙️', ready:'📦', completed:'✅' };
            const labels = { pending:'Order Received', in_production:'In Production', ready:'Ready for Pickup', completed:'Completed' };
            return `
              <div class="timeline-item">
                <div class="timeline-dot ${state}">${icons[s]}</div>
                <div class="timeline-content">
                  <div class="timeline-title" style="color:${state==='pending'?'var(--gray-400)':'var(--gray-800)'}">${labels[s]}</div>
                  <div class="timeline-time">${state==='done'?'Done':state==='current'?'Current stage':'Upcoming'}</div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Close</button>
        <button class="btn btn-primary" onclick="closeModal();editOrderStatus('${o.id}')">Update Status</button>
      </div>
    </div>`;
  openModal();
}

function editOrderStatus(id) {
  const o = DB.orders.find(x => x.id === id);
  if (!o) return;
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">✏️ Update Status — ${o.id}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <p style="color:var(--gray-600);margin-bottom:16px">
          Updating <strong>${o.customer}</strong> · <em>${o.service}</em>
        </p>
        <div class="form-group">
          <label class="form-label">New Status</label>
          <select class="form-control" id="editStatus">
            ${['pending','in_production','ready','completed','cancelled'].map(s =>
              `<option value="${s}" ${o.status===s?'selected':''}>${s.replace('_',' ').replace(/\b\w/g,c=>c.toUpperCase())}</option>`
            ).join('')}
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="applyStatusBtn" onclick="applyOrderStatus('${id}')">Update</button>
      </div>
    </div>`;
  openModal();
}

async function applyOrderStatus(id) {
  const newStatus = document.getElementById('editStatus').value;
  const btn = document.getElementById('applyStatusBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
  closeModal();
  await optimisticUpdate('orders', id, { status: newStatus }, renderOrders);
  showToast(`Order ${id} updated to "${newStatus.replace('_',' ')}".`);
}

async function deleteOrder(id) {
  if (!confirm(`Delete order ${id}? This cannot be undone.`)) return;
  await optimisticDelete('orders', id, renderOrders);
  showToast(`Order ${id} deleted.`, 'warning');
}
