// ===== PAYMENTS MODULE =====
function renderPayments() {
  const paid    = DB.payments.filter(p=>p.status==='paid').reduce((s,p)=>s+Number(p.amount||0),0);
  const partial = DB.payments.filter(p=>p.status==='partial').reduce((s,p)=>s+Number(p.balance||0),0);
  const unpaid  = DB.payments.filter(p=>p.status==='unpaid').reduce((s,p)=>s+Number(p.balance||0),0);
  const later   = DB.payments.filter(p=>p.status==='pay_later').reduce((s,p)=>s+Number(p.balance||0),0);

  document.getElementById('paymentsPage').innerHTML = `
    <div class="stats-grid" style="margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon green">✅</div>
        <div class="stat-info">
          <div class="stat-label">Total Collected</div>
          <div class="stat-value" style="font-size:20px">${formatCurrency(paid)}</div>
          <div class="stat-change up">${DB.payments.filter(p=>p.status==='paid').length} transactions</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">◑</div>
        <div class="stat-info">
          <div class="stat-label">Partial Balance Due</div>
          <div class="stat-value" style="font-size:20px">${formatCurrency(partial)}</div>
          <div class="stat-change">${DB.payments.filter(p=>p.status==='partial').length} orders</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">✕</div>
        <div class="stat-info">
          <div class="stat-label">Unpaid</div>
          <div class="stat-value" style="font-size:20px">${formatCurrency(unpaid)}</div>
          <div class="stat-change down">${DB.payments.filter(p=>p.status==='unpaid').length} orders</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple">⏱</div>
        <div class="stat-info">
          <div class="stat-label">Pay Later</div>
          <div class="stat-value" style="font-size:20px">${formatCurrency(later)}</div>
          <div class="stat-change">${DB.payments.filter(p=>p.status==='pay_later').length} orders</div>
        </div>
      </div>
    </div>

    <div class="toolbar">
      <div class="toolbar-left">
        <div class="search-bar">
          <span>🔍</span>
          <input type="text" placeholder="Search payments…" oninput="filterPayments(this.value)">
        </div>
        <select class="form-control" style="width:auto" id="payStatusFilter" onchange="filterPayments('')">
          <option value="">All Status</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="unpaid">Unpaid</option>
          <option value="pay_later">Pay Later</option>
        </select>
        <select class="form-control" style="width:auto" id="payMethodFilter" onchange="filterPayments('')">
          <option value="">All Methods</option>
          <option value="Cash">Cash</option>
          <option value="GCash">GCash</option>
          <option value="Pay Later">Pay Later</option>
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-primary" onclick="openRecordPaymentModal()">➕ Record Payment</button>
      </div>
    </div>

    <div class="card">
      <div class="table-wrap" id="paymentTableWrap">
        ${renderPaymentTable(DB.payments)}
      </div>
    </div>`;
}

function renderPaymentTable(payments) {
  if (!payments.length) return `<div class="empty-state"><div class="empty-icon">💳</div><div class="empty-title">No payments found</div></div>`;
  return `
    <table>
      <thead>
        <tr><th>Pay ID</th><th>Order ID</th><th>Customer</th><th>Amount Paid</th><th>Balance Due</th><th>Method</th><th>Date</th><th>Status</th><th>Actions</th></tr>
      </thead>
      <tbody>
        ${payments.map(p => `
          <tr>
            <td class="text-gray text-sm">${p.id}</td>
            <td><span class="text-primary font-semibold">${p.orderId}</span></td>
            <td>${p.customer}</td>
            <td class="font-semibold">${formatCurrency(p.amount||0)}</td>
            <td class="${Number(p.balance)>0?'text-danger font-semibold':'text-gray'}">${Number(p.balance)>0?formatCurrency(p.balance):'—'}</td>
            <td>
              <span class="badge ${p.method==='GCash'?'badge-blue':p.method==='Cash'?'badge-green':'badge-gray'}">
                ${p.method==='GCash'?'📱':p.method==='Cash'?'💵':'⏱'} ${p.method||'—'}
              </span>
            </td>
            <td>${formatDate(p.date)}</td>
            <td>${getStatusBadge(p.status)}</td>
            <td>
              <div style="display:flex;gap:4px">
                ${p.status!=='paid'?`<button class="btn btn-ghost btn-sm text-success" onclick="markPaid('${p.id}')" title="Mark Paid">✅</button>`:''}
                <button class="btn btn-ghost btn-sm" style="color:var(--danger)" onclick="deletePayment('${p.id}')" title="Delete">🗑</button>
              </div>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

function filterPayments(val) {
  const q      = val.toLowerCase();
  const status = document.getElementById('payStatusFilter')?.value || '';
  const method = document.getElementById('payMethodFilter')?.value || '';
  const filtered = DB.payments.filter(p =>
    ((p.customer||'').toLowerCase().includes(q)||(p.orderId||'').toLowerCase().includes(q)||(p.id||'').toLowerCase().includes(q)) &&
    (!status || p.status===status) &&
    (!method || p.method===method)
  );
  const wrap = document.getElementById('paymentTableWrap');
  if (wrap) wrap.innerHTML = renderPaymentTable(filtered);
}

async function markPaid(id) {
  const p = DB.payments.find(x => x.id === id);
  if (!p) return;
  const totalAmount = Number(p.amount||0) + Number(p.balance||0);
  const changes = { amount: totalAmount, balance: 0, status: 'paid', method: (p.method==='-'?'Cash':p.method) };
  await optimisticUpdate('payments', id, changes, renderPayments);
  showToast(`Payment ${id} marked as fully paid.`);
}

function openRecordPaymentModal() {
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">➕ Record Payment</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Order ID *</label>
            <input class="form-control" id="rpOrderId" placeholder="e.g. PJ-009" list="orderIdList">
            <datalist id="orderIdList">${DB.orders.map(o=>`<option value="${o.id}">`).join('')}</datalist>
          </div>
          <div class="form-group">
            <label class="form-label">Customer *</label>
            <input class="form-control" id="rpCustomer" placeholder="Customer name" list="rpCustList">
            <datalist id="rpCustList">${DB.customers.map(c=>`<option value="${c.name}">`).join('')}</datalist>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Amount Paid (₱) *</label>
            <input class="form-control" id="rpAmount" type="number" min="0" step="0.01" placeholder="0.00">
          </div>
          <div class="form-group">
            <label class="form-label">Balance Due (₱)</label>
            <input class="form-control" id="rpBalance" type="number" min="0" step="0.01" placeholder="0.00">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Payment Method</label>
            <select class="form-control" id="rpMethod">
              <option value="Cash">Cash</option>
              <option value="GCash">GCash</option>
              <option value="Pay Later">Pay Later</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-control" id="rpStatus">
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="unpaid">Unpaid</option>
              <option value="pay_later">Pay Later</option>
            </select>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="savePayBtn" onclick="savePayment()">Record Payment</button>
      </div>
    </div>`;
  openModal();
}

async function savePayment() {
  const orderId  = document.getElementById('rpOrderId').value.trim();
  const customer = document.getElementById('rpCustomer').value.trim();
  const amount   = parseFloat(document.getElementById('rpAmount').value) || 0;
  const balance  = parseFloat(document.getElementById('rpBalance').value) || 0;
  const method   = document.getElementById('rpMethod').value;
  const status   = document.getElementById('rpStatus').value;
  if (!orderId || !customer) { showToast('Order ID and customer are required.', 'error'); return; }

  const btn = document.getElementById('savePayBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }

  const id    = await nextId('payments');
  const today = new Date().toISOString().split('T')[0];
  const row   = { id, orderId, customer, amount, balance, method, status, date: today };

  closeModal();
  await optimisticAdd('payments', row, renderPayments);
  showToast('Payment recorded!');
}

async function deletePayment(id) {
  if (!confirm('Delete this payment record?')) return;
  await optimisticDelete('payments', id, renderPayments);
  showToast('Payment record deleted.', 'warning');
}
