// ===== DASHBOARD MODULE =====
function renderDashboard() {
  const totalRevenue = DB.payments.filter(p => p.status === 'paid' || p.status === 'partial')
    .reduce((s, p) => s + p.amount, 0);
  const totalOrders = DB.orders.length;
  const pendingOrders = DB.orders.filter(o => o.status === 'pending').length;
  const inProduction = DB.orders.filter(o => o.status === 'in_production').length;
  const totalCustomers = DB.customers.length;
  const lowStock = DB.inventory.filter(i => i.qty <= i.minQty).length;

  const recentOrders = [...DB.orders].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0,5);

  document.getElementById('dashboardPage').innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue">💰</div>
        <div class="stat-info">
          <div class="stat-label">Total Revenue</div>
          <div class="stat-value">${formatCurrency(totalRevenue)}</div>
          <div class="stat-change up">↑ 8.4% this month</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">📋</div>
        <div class="stat-info">
          <div class="stat-label">Total Orders</div>
          <div class="stat-value">${totalOrders}</div>
          <div class="stat-change up">↑ 3 new today</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">⏳</div>
        <div class="stat-info">
          <div class="stat-label">Pending Orders</div>
          <div class="stat-value">${pendingOrders}</div>
          <div class="stat-change">Needs attention</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon blue">⚙️</div>
        <div class="stat-info">
          <div class="stat-label">In Production</div>
          <div class="stat-value">${inProduction}</div>
          <div class="stat-change">Currently running</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple">👥</div>
        <div class="stat-info">
          <div class="stat-label">Customers</div>
          <div class="stat-value">${totalCustomers}</div>
          <div class="stat-change up">↑ 2 new this week</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">📦</div>
        <div class="stat-info">
          <div class="stat-label">Low Stock Items</div>
          <div class="stat-value">${lowStock}</div>
          <div class="stat-change ${lowStock > 0 ? 'down' : 'up'}">${lowStock > 0 ? '⚠ Reorder needed' : '✓ All stocked'}</div>
        </div>
      </div>
    </div>

    <div class="grid-2 mb-24">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Revenue Overview</div>
            <div class="card-subtitle">Last 6 months</div>
          </div>
        </div>
        <div class="card-body">
          ${renderRevenueChart()}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Sales by Service</div>
            <div class="card-subtitle">This month</div>
          </div>
        </div>
        <div class="card-body">
          ${renderServiceBreakdown()}
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div class="card-title">Recent Print Jobs</div>
          <button class="btn btn-outline btn-sm" onclick="navigate('orders')">View All</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Service</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${recentOrders.map(o => `
                <tr>
                  <td><span class="text-primary font-semibold">${o.id}</span></td>
                  <td>${o.customer}</td>
                  <td>${o.service}</td>
                  <td class="font-semibold">${formatCurrency(o.amount)}</td>
                  <td>${getStatusBadge(o.status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">Quick Actions</div>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <button class="btn btn-primary btn-block" onclick="navigate('orders');setTimeout(openNewOrderModal,200)">
              ➕ New Print Job
            </button>
            <button class="btn btn-outline btn-block" onclick="navigate('pos')">
              🛒 Open POS
            </button>
            <button class="btn btn-outline btn-block" onclick="navigate('customers');setTimeout(openNewCustomerModal,200)">
              👤 Add Customer
            </button>
            <button class="btn btn-outline btn-block" onclick="navigate('inventory')">
              📦 Check Inventory
            </button>
            <button class="btn btn-outline btn-block" onclick="navigate('payments')">
              💳 View Payments
            </button>
            <button class="btn btn-outline btn-block" onclick="navigate('analytics')">
              📊 Sales Report
            </button>
          </div>

          <div class="mt-16">
            <div class="card-title mb-12" style="font-size:13px;color:var(--gray-500)">ORDER STATUS SUMMARY</div>
            ${[
              { label:'Completed', count: DB.orders.filter(o=>o.status==='completed').length, pct: Math.round(DB.orders.filter(o=>o.status==='completed').length/DB.orders.length*100), color:'green' },
              { label:'In Production', count: inProduction, pct: Math.round(inProduction/DB.orders.length*100), color:'' },
              { label:'Pending', count: pendingOrders, pct: Math.round(pendingOrders/DB.orders.length*100), color:'orange' },
              { label:'Ready for Pickup', count: DB.orders.filter(o=>o.status==='ready').length, pct: Math.round(DB.orders.filter(o=>o.status==='ready').length/DB.orders.length*100), color:'red' },
            ].map(s => `
              <div class="mb-12">
                <div class="flex justify-between mb-8" style="margin-bottom:4px">
                  <span style="font-size:13px;color:var(--gray-600)">${s.label}</span>
                  <span style="font-size:13px;font-weight:600">${s.count} (${s.pct}%)</span>
                </div>
                <div class="progress-bar">
                  <div class="progress-fill ${s.color}" style="width:${s.pct}%"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>

    <div class="card mt-24">
      <div class="card-header">
        <div class="card-title">Low Stock Alerts</div>
        <button class="btn btn-outline btn-sm" onclick="navigate('inventory')">Manage Inventory</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Item</th><th>Category</th><th>Current Qty</th><th>Min. Qty</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${DB.inventory.filter(i => i.qty <= i.minQty).map(i => `
              <tr>
                <td class="font-semibold">${i.name}</td>
                <td>${i.category}</td>
                <td class="text-danger font-semibold">${i.qty} ${i.unit}</td>
                <td>${i.minQty} ${i.unit}</td>
                <td><span class="badge badge-red">⚠ Low Stock</span></td>
              </tr>
            `).join('')}
            ${DB.inventory.filter(i => i.qty <= i.minQty).length === 0 ? `
              <tr><td colspan="5" class="text-center text-gray" style="padding:20px">✅ All inventory levels are healthy</td></tr>
            ` : ''}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderRevenueChart() {
  const maxRevenue = Math.max(...DB.salesData.monthly.map(m => m.revenue));
  return `
    <div class="chart-container">
      ${DB.salesData.monthly.map(m => {
        const pct = Math.round((m.revenue / maxRevenue) * 100);
        return `
          <div class="chart-bar" title="${m.month}: ${formatCurrency(m.revenue)}">
            <div class="chart-bar-fill" style="height:${pct}%" title="${formatCurrency(m.revenue)}"></div>
            <div class="chart-bar-label">${m.month}<br><span style="font-size:9px;color:var(--gray-500)">${formatCurrency(m.revenue).replace('₱','')}</span></div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderServiceBreakdown() {
  return `
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${DB.salesData.byService.map(s => `
        <div>
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span style="font-size:13px;color:var(--gray-700)">${s.name}</span>
            <span style="font-size:13px;font-weight:600;color:var(--gray-900)">${s.value}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${s.value}%;background:${s.color}"></div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
