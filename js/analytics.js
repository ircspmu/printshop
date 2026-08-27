// ===== SALES ANALYTICS MODULE =====
function renderAnalytics() {
  const totalRevenue = DB.payments.filter(p => p.status === 'paid' || p.status === 'partial').reduce((s,p) => s + p.amount, 0);
  const totalOrders = DB.orders.length;
  const completedOrders = DB.orders.filter(o => o.status === 'completed').length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  document.getElementById('analyticsPage').innerHTML = `
    <div class="stats-grid" style="margin-bottom:24px">
      <div class="stat-card">
        <div class="stat-icon green">💰</div>
        <div class="stat-info">
          <div class="stat-label">Total Revenue</div>
          <div class="stat-value" style="font-size:20px">${formatCurrency(totalRevenue)}</div>
          <div class="stat-change up">↑ 8.4% vs last month</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon blue">📋</div>
        <div class="stat-info">
          <div class="stat-label">Total Orders</div>
          <div class="stat-value">${totalOrders}</div>
          <div class="stat-change up">↑ 12% vs last month</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple">✓</div>
        <div class="stat-info">
          <div class="stat-label">Completion Rate</div>
          <div class="stat-value">${totalOrders > 0 ? Math.round(completedOrders/totalOrders*100) : 0}%</div>
          <div class="stat-change up">↑ 3% vs last month</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">📊</div>
        <div class="stat-info">
          <div class="stat-label">Avg. Order Value</div>
          <div class="stat-value" style="font-size:20px">${formatCurrency(avgOrderValue)}</div>
          <div class="stat-change up">↑ 5% vs last month</div>
        </div>
      </div>
    </div>

    <div class="grid-2 mb-24">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📈 Monthly Revenue</div>
            <div class="card-subtitle">Last 6 months</div>
          </div>
        </div>
        <div class="card-body">
          ${renderFullRevenueChart()}
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🥧 Revenue by Service</div>
            <div class="card-subtitle">Current month</div>
          </div>
        </div>
        <div class="card-body">
          ${renderServicePieChart()}
        </div>
      </div>
    </div>

    <div class="grid-2 mb-24">
      <div class="card">
        <div class="card-header">
          <div class="card-title">🏆 Top Services</div>
        </div>
        <div class="card-body">
          ${renderTopServices()}
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">👥 Top Customers</div>
        </div>
        <div class="card-body">
          ${renderTopCustomers()}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">📅 Order Activity by Status</div>
      </div>
      <div class="card-body">
        ${renderOrderStatusChart()}
      </div>
    </div>
  `;
}

function renderFullRevenueChart() {
  const maxRevenue = Math.max(...DB.salesData.monthly.map(m => m.revenue));
  return `
    <div class="chart-container" style="height:260px;align-items:flex-end">
      ${DB.salesData.monthly.map(m => {
        const pct = Math.round((m.revenue / maxRevenue) * 100);
        return `
          <div class="chart-bar">
            <div style="font-size:10px;color:var(--gray-500);margin-bottom:4px">${formatCurrency(m.revenue).replace('₱','₱')}</div>
            <div class="chart-bar-fill" style="height:${pct}%;background:linear-gradient(180deg,var(--primary),#60a5fa)"></div>
            <div class="chart-bar-label">${m.month}</div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderServicePieChart() {
  let cumulativePct = 0;
  const gradientParts = DB.salesData.byService.map(s => {
    const start = cumulativePct;
    cumulativePct += s.value;
    return `${s.color} ${start}% ${cumulativePct}%`;
  }).join(', ');

  return `
    <div style="display:flex;align-items:center;gap:24px">
      <div style="width:140px;height:140px;border-radius:50%;background:conic-gradient(${gradientParts});flex-shrink:0;box-shadow:0 4px 12px rgba(0,0,0,.1)"></div>
      <div style="flex:1">
        ${DB.salesData.byService.map(s => `
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
            <div style="width:12px;height:12px;border-radius:3px;background:${s.color};flex-shrink:0"></div>
            <span style="font-size:13px;flex:1;color:var(--gray-700)">${s.name}</span>
            <span style="font-size:13px;font-weight:700;color:var(--gray-900)">${s.value}%</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderTopServices() {
  const serviceCount = {};
  DB.orders.forEach(o => {
    serviceCount[o.service] = (serviceCount[o.service] || 0) + 1;
  });
  const sorted = Object.entries(serviceCount).sort((a,b) => b[1]-a[1]).slice(0,5);
  const max = sorted[0]?.[1] || 1;
  return sorted.map(([name, count], idx) => `
    <div style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px">
        <span style="font-size:13px;color:var(--gray-700)"><strong>${idx+1}.</strong> ${name}</span>
        <span style="font-size:13px;font-weight:700">${count} orders</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${Math.round(count/max*100)}%;background:${['#2563eb','#7c3aed','#0891b2','#16a34a','#d97706'][idx]}"></div>
      </div>
    </div>
  `).join('');
}

function renderTopCustomers() {
  const sorted = [...DB.customers].sort((a,b) => b.totalSpent - a.totalSpent).slice(0,5);
  return `
    <div style="display:flex;flex-direction:column;gap:12px">
      ${sorted.map((c, idx) => `
        <div style="display:flex;align-items:center;gap:12px">
          <div style="width:24px;height:24px;border-radius:50%;background:${['#2563eb','#7c3aed','#0891b2','#16a34a','#d97706'][idx]};color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center">${idx+1}</div>
          <div class="avatar" style="width:32px;height:32px;font-size:11px">${c.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
          <div style="flex:1">
            <div style="font-size:13px;font-weight:600">${c.name}</div>
            <div style="font-size:11px;color:var(--gray-400)">${c.totalOrders} orders</div>
          </div>
          <div style="font-size:13px;font-weight:700;color:var(--primary)">${formatCurrency(c.totalSpent)}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderOrderStatusChart() {
  const statuses = ['completed','in_production','pending','ready','cancelled'];
  const labels = { completed:'Completed', in_production:'In Production', pending:'Pending', ready:'Ready', cancelled:'Cancelled' };
  const colors = { completed:'#16a34a', in_production:'#2563eb', pending:'#d97706', ready:'#7c3aed', cancelled:'#dc2626' };
  const counts = statuses.map(s => ({ label: labels[s], count: DB.orders.filter(o=>o.status===s).length, color: colors[s] }));
  const max = Math.max(...counts.map(c=>c.count), 1);

  return `
    <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:16px;align-items:flex-end;height:180px">
      ${counts.map(c => `
        <div style="display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end">
          <div style="font-size:16px;font-weight:700;color:${c.color}">${c.count}</div>
          <div style="width:100%;border-radius:8px 8px 0 0;background:${c.color};opacity:.85;height:${Math.round(c.count/max*100)}%;min-height:4px;transition:height .4s"></div>
          <div style="font-size:11px;color:var(--gray-500);text-align:center">${c.label}</div>
        </div>
      `).join('')}
    </div>
  `;
}
