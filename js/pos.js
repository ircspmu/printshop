// ===== POS SYSTEM MODULE =====
let posCategory = 'all';

function renderPOS() {
  const categories = ['all', ...new Set(DB.posProducts.map(p => p.category))];
  document.getElementById('posPage').innerHTML = `
    <div class="pos-layout">
      <!-- Products Panel -->
      <div class="pos-products">
        <div class="pos-products-header">
          <div class="toolbar" style="margin-bottom:10px">
            <div class="search-bar" style="max-width:100%">
              <span>🔍</span>
              <input type="text" id="posSearch" placeholder="Search products…" oninput="filterPosProducts(this.value)">
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${categories.map(c => `
              <span class="badge ${posCategory===c?'badge-blue':'badge-gray'}"
                style="cursor:pointer;padding:5px 12px"
                onclick="posCategory='${c}';renderPOSProducts()">
                ${c === 'all' ? 'All' : c}
              </span>`).join('')}
          </div>
        </div>
        <div class="pos-products-grid" id="posProductsGrid">
          ${renderPOSProductCards(DB.posProducts)}
        </div>
      </div>

      <!-- Cart Panel -->
      <div class="pos-cart">
        <div class="pos-cart-header">
          <span>🛒 Cart</span>
          <span id="cartCount" style="background:var(--primary);color:#fff;border-radius:20px;padding:2px 8px;font-size:12px">0</span>
        </div>
        <div class="pos-cart-items" id="cartItems">
          <div class="empty-state" style="padding:40px 20px">
            <div class="empty-icon">🛒</div>
            <div class="empty-title">Cart is empty</div>
            <div class="empty-text">Click products to add them.</div>
          </div>
        </div>
        <div class="pos-cart-footer">
          <div id="cartCustomer" style="margin-bottom:12px">
            <label class="form-label">Customer (optional)</label>
            <input class="form-control" id="posCustomer" placeholder="Walk-in customer name" list="posCustList">
            <datalist id="posCustList">${DB.customers.map(c=>`<option value="${c.name}">`).join('')}</datalist>
          </div>
          <div id="cartSummary" class="hidden">
            <div class="cart-summary-row">
              <span>Subtotal</span>
              <span id="cartSubtotal">₱0.00</span>
            </div>
            <div class="cart-summary-row">
              <span>Discount</span>
              <div style="display:flex;align-items:center;gap:6px">
                <input type="number" id="discountInput" style="width:70px;padding:4px 8px;border:1px solid var(--gray-200);border-radius:6px;font-size:12px" placeholder="0" min="0" oninput="updateCartTotals()">
                <span style="font-size:12px;color:var(--gray-400)">₱</span>
              </div>
            </div>
            <div class="cart-summary-row total">
              <span>Total</span>
              <span id="cartTotal">₱0.00</span>
            </div>
            <div class="form-group mt-12" style="margin-bottom:10px">
              <label class="form-label">Payment Method</label>
              <select class="form-control" id="paymentMethod">
                <option value="Cash">Cash</option>
                <option value="GCash">GCash</option>
                <option value="Pay Later">Pay Later</option>
              </select>
            </div>
          </div>
          <button class="btn btn-success btn-block btn-lg" id="checkoutBtn" onclick="checkout()" style="display:none">
            ✅ Checkout
          </button>
          <button class="btn btn-outline btn-block btn-sm mt-8" id="clearCartBtn" onclick="clearCart()" style="display:none;color:var(--danger)">
            🗑 Clear Cart
          </button>
        </div>
      </div>
    </div>`;
  renderCartUI();
}

function renderPOSProductCards(products) {
  const filtered = posCategory === 'all' ? products : products.filter(p => p.category === posCategory);
  if (!filtered.length) return `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">🔍</div><div class="empty-title">No products found</div></div>`;
  return filtered.map(p => `
    <div class="pos-product-card" onclick="addToCart('${p.id}')">
      <div class="pos-product-icon">${p.icon||'📄'}</div>
      <div class="pos-product-name">${p.name}</div>
      <div class="pos-product-price">${formatCurrency(p.price||0)}</div>
    </div>`).join('');
}

function renderPOSProducts() {
  const grid = document.getElementById('posProductsGrid');
  if (grid) grid.innerHTML = renderPOSProductCards(DB.posProducts);
}

function filterPosProducts(val) {
  const q = val.toLowerCase();
  const filtered = DB.posProducts.filter(p =>
    (p.name||'').toLowerCase().includes(q) || (p.category||'').toLowerCase().includes(q)
  );
  const grid = document.getElementById('posProductsGrid');
  if (grid) grid.innerHTML = renderPOSProductCards(filtered);
}

function addToCart(productId) {
  const product = DB.posProducts.find(p => p.id === productId);
  if (!product) return;
  const existing = cart.find(c => c.id === productId);
  if (existing) { existing.qty++; }
  else { cart.push({ id: productId, name: product.name, price: Number(product.price||0), qty: 1, icon: product.icon||'📄' }); }
  renderCartUI();
}

function removeFromCart(productId) {
  cart = cart.filter(c => c.id !== productId);
  renderCartUI();
}

function updateQty(productId, delta) {
  const item = cart.find(c => c.id === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(productId);
  else renderCartUI();
}

function renderCartUI() {
  const countEl    = document.getElementById('cartCount');
  const itemsEl    = document.getElementById('cartItems');
  const summaryEl  = document.getElementById('cartSummary');
  const checkoutBtn = document.getElementById('checkoutBtn');
  const clearBtn   = document.getElementById('clearCartBtn');
  if (!itemsEl) return;

  const totalQty = cart.reduce((s, c) => s + c.qty, 0);
  if (countEl) countEl.textContent = totalQty;

  if (cart.length === 0) {
    itemsEl.innerHTML = `
      <div class="empty-state" style="padding:40px 20px">
        <div class="empty-icon">🛒</div>
        <div class="empty-title">Cart is empty</div>
        <div class="empty-text">Click products to add them.</div>
      </div>`;
    if (summaryEl) summaryEl.classList.add('hidden');
    if (checkoutBtn) checkoutBtn.style.display = 'none';
    if (clearBtn) clearBtn.style.display = 'none';
    return;
  }

  itemsEl.innerHTML = cart.map(item => `
    <div class="cart-item">
      <span style="font-size:20px">${item.icon}</span>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${formatCurrency(item.price)} each</div>
      </div>
      <div class="cart-item-qty">
        <button class="qty-btn" onclick="updateQty('${item.id}',-1)">−</button>
        <span class="qty-value">${item.qty}</span>
        <button class="qty-btn" onclick="updateQty('${item.id}',1)">+</button>
      </div>
      <div class="cart-item-total">${formatCurrency(item.price * item.qty)}</div>
      <button class="btn btn-ghost" style="padding:4px;color:var(--danger)" onclick="removeFromCart('${item.id}')">✕</button>
    </div>`).join('');

  if (summaryEl) summaryEl.classList.remove('hidden');
  if (checkoutBtn) checkoutBtn.style.display = 'flex';
  if (clearBtn) clearBtn.style.display = 'flex';
  updateCartTotals();
}

function updateCartTotals() {
  const subtotal  = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const discount  = parseFloat(document.getElementById('discountInput')?.value) || 0;
  const total     = Math.max(0, subtotal - discount);
  const subEl     = document.getElementById('cartSubtotal');
  const totEl     = document.getElementById('cartTotal');
  if (subEl) subEl.textContent = formatCurrency(subtotal);
  if (totEl) totEl.textContent = formatCurrency(total);
}

async function checkout() {
  if (cart.length === 0) return;
  const subtotal  = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const discount  = parseFloat(document.getElementById('discountInput')?.value) || 0;
  const total     = Math.max(0, subtotal - discount);
  const customer  = document.getElementById('posCustomer')?.value.trim() || 'Walk-in Customer';
  const method    = document.getElementById('paymentMethod')?.value || 'Cash';

  // Disable checkout button
  const btn = document.getElementById('checkoutBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Processing…'; }

  const orderId   = await nextId('orders');
  const payId     = await nextId('payments');
  const today     = new Date().toISOString().split('T')[0];
  const services  = cart.map(c => c.name).join(', ');
  const totalQty  = cart.reduce((s, c) => s + c.qty, 0);

  const orderRow  = { id: orderId, customer, service: services, size: 'POS Sale', qty: totalQty, amount: total, status: 'completed', date: today, notes: `POS - ${method}` };
  const payRow    = { id: payId, orderId, customer, amount: total, balance: 0, method, status: method === 'Pay Later' ? 'pay_later' : 'paid', date: today };

  // Optimistic writes (don't re-render mid-checkout)
  DB.orders.unshift(orderRow);
  DB.payments.unshift(payRow);

  if (GSHEET_CONFIG.WEB_APP_URL) {
    try {
      await Promise.all([
        GS.add('orders', orderRow),
        GS.add('payments', payRow),
      ]);
    } catch (err) {
      showToast('Sync failed: ' + err.message, 'error');
    }
  }

  // Show receipt
  document.getElementById('modalOverlay').innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">🧾 Receipt — ${orderId}</span>
        <button class="modal-close" onclick="closeModal()">×</button>
      </div>
      <div class="modal-body">
        <div style="text-align:center;margin-bottom:20px">
          <div style="font-size:40px">✅</div>
          <div style="font-size:18px;font-weight:700;color:var(--success);margin-top:8px">
            Payment ${method === 'Pay Later' ? 'Deferred' : 'Successful'}
          </div>
        </div>
        <div style="background:var(--gray-50);border-radius:10px;padding:16px;margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px"><span style="color:var(--gray-500)">Order ID</span><strong>${orderId}</strong></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:8px"><span style="color:var(--gray-500)">Customer</span><strong>${customer}</strong></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:8px"><span style="color:var(--gray-500)">Payment</span><strong>${method}</strong></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:8px"><span style="color:var(--gray-500)">Subtotal</span><span>${formatCurrency(subtotal)}</span></div>
          ${discount > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:8px"><span style="color:var(--danger)">Discount</span><span style="color:var(--danger)">−${formatCurrency(discount)}</span></div>` : ''}
          <div style="display:flex;justify-content:space-between;border-top:1px solid var(--gray-200);padding-top:8px;margin-top:4px">
            <strong>TOTAL</strong><strong style="font-size:18px;color:var(--primary)">${formatCurrency(total)}</strong>
          </div>
        </div>
        <div style="font-size:12px;color:var(--gray-400);border-top:1px dashed var(--gray-200);padding-top:12px">
          ${cart.map(c=>`<div style="display:flex;justify-content:space-between"><span>${c.name} ×${c.qty}</span><span>${formatCurrency(c.price*c.qty)}</span></div>`).join('')}
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal();clearCart()">New Transaction</button>
        <button class="btn btn-primary" onclick="closeModal();clearCart()">Done</button>
      </div>
    </div>`;
  openModal();
  showToast(`Sale complete! ${formatCurrency(total)} via ${method}.`);
}

function clearCart() {
  cart = [];
  renderCartUI();
}
