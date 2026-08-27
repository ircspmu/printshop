// =====================================================
//  PrintShop Manager — Google Sheets API Client
//  All communication with the Apps Script Web App
//  goes through this file only.
// =====================================================

const GS = (() => {

  // ── Internal fetch helper ──────────────────────────
  async function _call(params) {
    const url = GSHEET_CONFIG.WEB_APP_URL;
    if (!url) throw new Error('WEB_APP_URL not set in config.js');

    // Apps Script Web Apps require GET with query params for reads
    // and POST with JSON body for writes (to avoid URL-length limits).
    const isWrite = params.action !== 'getAll' && params.action !== 'ping' && params.action !== 'getNextId';

    let response;
    if (isWrite) {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' }, // Apps Script requires text/plain for POST
        body: JSON.stringify(params),
        redirect: 'follow',
      });
    } else {
      const qs = new URLSearchParams(params).toString();
      response = await fetch(`${url}?${qs}`, { redirect: 'follow' });
    }

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    if (json && json.error) throw new Error(json.error);
    return json;
  }

  // ── Public API ──────────────────────────────────────

  /** Fetch all rows from a sheet as an array of objects */
  async function getAll(sheet) {
    const data = await _call({ action: 'getAll', sheet });
    return Array.isArray(data) ? data : [];
  }

  /** Append a new row and return { ok, id } */
  async function add(sheet, data) {
    return _call({ action: 'add', sheet, data });
  }

  /** Update row matching data.id, return { ok } */
  async function update(sheet, id, data) {
    return _call({ action: 'update', sheet, id, data });
  }

  /** Delete row matching id, return { ok } */
  async function remove(sheet, id) {
    return _call({ action: 'delete', sheet, id });
  }

  /** Get next auto-incremented ID string for a collection */
  async function nextId(sheet) {
    const res = await _call({ action: 'getNextId', sheet });
    return res.id;
  }

  /** Check if the Web App is reachable */
  async function ping() {
    try {
      const res = await _call({ action: 'ping' });
      return !!res.ok;
    } catch { return false; }
  }

  /** Load all 8 collections at once (parallel) */
  async function loadAll() {
    const [orders, customers, products, inventory, payments, coupons, priceList, posProducts] =
      await Promise.all([
        getAll('orders'),
        getAll('customers'),
        getAll('products'),
        getAll('inventory'),
        getAll('payments'),
        getAll('coupons'),
        getAll('priceList'),
        getAll('posProducts'),
      ]);
    return { orders, customers, products, inventory, payments, coupons, priceList, posProducts };
  }

  return { getAll, add, update, remove, nextId, ping, loadAll };
})();

// ── Local fallback seed data (used when WEB_APP_URL is empty) ──
const LOCAL_SEED = {
  orders: [
    { id:'PJ-001', customer:'Maria Santos', service:'Tarpaulin Print', size:'4x8 ft', qty:2, amount:1200, status:'completed', date:'2026-08-20', notes:'Matte finish' },
    { id:'PJ-002', customer:'Jose Reyes', service:'Business Cards', size:'3.5x2 in', qty:500, amount:750, status:'in_production', date:'2026-08-21', notes:'UV coating' },
    { id:'PJ-003', customer:'Ana Cruz', service:'ID Lace Print', size:'Standard', qty:100, amount:350, status:'pending', date:'2026-08-22', notes:'' },
    { id:'PJ-004', customer:'Pedro Lim', service:'Flyer Printing', size:'A4', qty:200, amount:900, status:'ready', date:'2026-08-23', notes:'Both sides' },
    { id:'PJ-005', customer:'Rosa Dela Cruz', service:'Sticker Print', size:'A5', qty:50, amount:400, status:'pending', date:'2026-08-24', notes:'Vinyl sticker' },
    { id:'PJ-006', customer:'Lito Bautista', service:'Streamer Print', size:'2x6 ft', qty:1, amount:550, status:'completed', date:'2026-08-19', notes:'' },
    { id:'PJ-007', customer:'Grace Tan', service:'Tarpaulin Print', size:'3x5 ft', qty:3, amount:1650, status:'in_production', date:'2026-08-25', notes:'Glossy' },
    { id:'PJ-008', customer:'Ramon Flores', service:'Booklet Printing', size:'A5', qty:100, amount:2800, status:'pending', date:'2026-08-26', notes:'Saddle stitch' },
  ],
  customers: [
    { id:'C-001', name:'Maria Santos', email:'maria@email.com', phone:'09171234567', address:'Quezon City', totalOrders:12, totalSpent:15400, status:'active', joined:'2025-03-10' },
    { id:'C-002', name:'Jose Reyes', email:'jose@email.com', phone:'09281234567', address:'Makati City', totalOrders:8, totalSpent:9200, status:'active', joined:'2025-05-22' },
    { id:'C-003', name:'Ana Cruz', email:'ana@email.com', phone:'09091234567', address:'Manila', totalOrders:3, totalSpent:2100, status:'active', joined:'2026-01-15' },
    { id:'C-004', name:'Pedro Lim', email:'pedro@email.com', phone:'09351234567', address:'Pasig City', totalOrders:20, totalSpent:28000, status:'vip', joined:'2024-11-08' },
    { id:'C-005', name:'Rosa Dela Cruz', email:'rosa@email.com', phone:'09461234567', address:'Caloocan', totalOrders:5, totalSpent:4500, status:'active', joined:'2025-09-01' },
    { id:'C-006', name:'Lito Bautista', email:'lito@email.com', phone:'09571234567', address:'Las Piñas', totalOrders:1, totalSpent:550, status:'new', joined:'2026-08-19' },
    { id:'C-007', name:'Grace Tan', email:'grace@email.com', phone:'09681234567', address:'Parañaque', totalOrders:7, totalSpent:6800, status:'active', joined:'2025-07-14' },
    { id:'C-008', name:'Ramon Flores', email:'ramon@email.com', phone:'09791234567', address:'Taguig', totalOrders:2, totalSpent:3350, status:'active', joined:'2026-06-30' },
  ],
  products: [
    { id:'P-001', name:'Tarpaulin Print', category:'Large Format', price:150, unit:'per sq ft', icon:'🖼️', description:'High-quality tarpaulin printing.' },
    { id:'P-002', name:'Business Cards', category:'Cards & ID', price:1.5, unit:'per piece', icon:'💼', description:'Premium business cards.' },
    { id:'P-003', name:'Flyer Printing', category:'Documents', price:4, unit:'per piece (A4)', icon:'📄', description:'Full-color flyer printing.' },
    { id:'P-004', name:'Sticker Print', category:'Stickers', price:8, unit:'per piece', icon:'🏷️', description:'Vinyl stickers and decals.' },
    { id:'P-005', name:'ID Lace Print', category:'Cards & ID', price:3.5, unit:'per piece', icon:'🪪', description:'Personalized ID lace.' },
    { id:'P-006', name:'Streamer Print', category:'Large Format', price:120, unit:'per sq ft', icon:'🎊', description:'Indoor/outdoor streamers.' },
    { id:'P-007', name:'Booklet Printing', category:'Documents', price:25, unit:'per copy (A5)', icon:'📚', description:'Saddle-stitch booklets.' },
    { id:'P-008', name:'Photo Printing', category:'Photos', price:20, unit:'per 4R photo', icon:'📸', description:'High-resolution photos.' },
    { id:'P-009', name:'Canvas Print', category:'Large Format', price:200, unit:'per sq ft', icon:'🎨', description:'Gallery-quality canvas.' },
    { id:'P-010', name:'Lamination', category:'Finishing', price:15, unit:'per piece (A4)', icon:'✨', description:'Glossy or matte lamination.' },
    { id:'P-011', name:'Binding Service', category:'Finishing', price:50, unit:'per booklet', icon:'📎', description:'Spiral and hard-cover binding.' },
    { id:'P-012', name:'Envelope Print', category:'Documents', price:5, unit:'per piece', icon:'✉️', description:'Custom envelope printing.' },
  ],
  inventory: [
    { id:'I-001', name:'A4 Bond Paper (Ream)', category:'Paper', qty:48, unit:'ream', minQty:10, cost:220, supplier:'Paper World PH' },
    { id:'I-002', name:'A3 Bond Paper (Ream)', category:'Paper', qty:12, unit:'ream', minQty:5, cost:420, supplier:'Paper World PH' },
    { id:'I-003', name:'Tarpaulin Roll (10m)', category:'Media', qty:6, unit:'roll', minQty:2, cost:1800, supplier:'Print Media Supply' },
    { id:'I-004', name:'Vinyl Sticker Roll', category:'Media', qty:4, unit:'roll', minQty:2, cost:950, supplier:'Print Media Supply' },
    { id:'I-005', name:'Photo Paper (A4, Pack)', category:'Paper', qty:8, unit:'pack', minQty:3, cost:680, supplier:'Paper World PH' },
    { id:'I-006', name:'Cyan Ink Cartridge', category:'Ink', qty:3, unit:'pcs', minQty:2, cost:1200, supplier:'Inkjet Pro' },
    { id:'I-007', name:'Magenta Ink Cartridge', category:'Ink', qty:2, unit:'pcs', minQty:2, cost:1200, supplier:'Inkjet Pro' },
    { id:'I-008', name:'Yellow Ink Cartridge', category:'Ink', qty:5, unit:'pcs', minQty:2, cost:1200, supplier:'Inkjet Pro' },
    { id:'I-009', name:'Black Ink Cartridge', category:'Ink', qty:1, unit:'pcs', minQty:3, cost:1100, supplier:'Inkjet Pro' },
    { id:'I-010', name:'Lamination Pouch (A4)', category:'Finishing', qty:200, unit:'pcs', minQty:50, cost:5, supplier:'Print Supplies Co.' },
    { id:'I-011', name:'Spiral Coil (Pack)', category:'Finishing', qty:15, unit:'pack', minQty:5, cost:180, supplier:'Print Supplies Co.' },
    { id:'I-012', name:'Canvas Roll (5m)', category:'Media', qty:3, unit:'roll', minQty:1, cost:2500, supplier:'Print Media Supply' },
  ],
  payments: [
    { id:'PAY-001', orderId:'PJ-001', customer:'Maria Santos', amount:1200, method:'GCash', status:'paid', date:'2026-08-20', balance:0 },
    { id:'PAY-002', orderId:'PJ-002', customer:'Jose Reyes', amount:375, method:'Cash', status:'partial', date:'2026-08-21', balance:375 },
    { id:'PAY-003', orderId:'PJ-003', customer:'Ana Cruz', amount:0, method:'-', status:'unpaid', date:'2026-08-22', balance:350 },
    { id:'PAY-004', orderId:'PJ-004', customer:'Pedro Lim', amount:900, method:'GCash', status:'paid', date:'2026-08-23', balance:0 },
    { id:'PAY-005', orderId:'PJ-006', customer:'Lito Bautista', amount:550, method:'Cash', status:'paid', date:'2026-08-19', balance:0 },
    { id:'PAY-006', orderId:'PJ-007', customer:'Grace Tan', amount:500, method:'GCash', status:'partial', date:'2026-08-25', balance:1150 },
    { id:'PAY-007', orderId:'PJ-008', customer:'Ramon Flores', amount:0, method:'-', status:'pay_later', date:'2026-08-26', balance:2800 },
    { id:'PAY-008', orderId:'PJ-005', customer:'Rosa Dela Cruz', amount:400, method:'Cash', status:'paid', date:'2026-08-24', balance:0 },
  ],
  coupons: [
    { id:'CPN-001', code:'WELCOME20', type:'percent', value:20, minOrder:500, uses:45, maxUses:100, expiry:'2026-12-31', status:'active' },
    { id:'CPN-002', code:'FLAT100', type:'fixed', value:100, minOrder:1000, uses:12, maxUses:50, expiry:'2026-09-30', status:'active' },
    { id:'CPN-003', code:'VIP30', type:'percent', value:30, minOrder:2000, uses:8, maxUses:20, expiry:'2026-10-15', status:'active' },
    { id:'CPN-004', code:'SUMMER15', type:'percent', value:15, minOrder:300, uses:67, maxUses:60, expiry:'2026-07-31', status:'expired' },
    { id:'CPN-005', code:'GRAND50', type:'fixed', value:50, minOrder:500, uses:0, maxUses:200, expiry:'2026-11-30', status:'active' },
  ],
  priceList: [
    { category:'Large Format', service:'Tarpaulin Print', size:'per sq ft', price:150, notes:'Min. 4 sqft' },
    { category:'Large Format', service:'Streamer Print', size:'per sq ft', price:120, notes:'Min. 2 sqft' },
    { category:'Large Format', service:'Canvas Print', size:'per sq ft', price:200, notes:'Includes frame' },
    { category:'Cards & ID', service:'Business Cards', size:'3.5 x 2 in', price:1.5, notes:'Min. 100 pcs' },
    { category:'Cards & ID', service:'ID Lace Print', size:'Standard', price:3.5, notes:'Min. 50 pcs' },
    { category:'Documents', service:'Flyer (A4)', size:'A4', price:4, notes:'Full color' },
    { category:'Documents', service:'Flyer (A5)', size:'A5', price:2.5, notes:'Full color' },
    { category:'Documents', service:'Booklet', size:'A5', price:25, notes:'Per copy, saddle stitch' },
    { category:'Photos', service:'Photo Print 4R', size:'4R', price:20, notes:'Glossy/Matte' },
    { category:'Photos', service:'Photo Print 8R', size:'8R', price:60, notes:'Glossy/Matte' },
    { category:'Stickers', service:'Vinyl Sticker', size:'A5', price:8, notes:'Waterproof' },
    { category:'Stickers', service:'Die-Cut Sticker', size:'A5', price:12, notes:'Custom shape' },
    { category:'Finishing', service:'Lamination (A4)', size:'A4', price:15, notes:'Glossy/Matte' },
    { category:'Finishing', service:'Spiral Binding', size:'A4', price:50, notes:'Per booklet' },
  ],
  posProducts: [
    { id:'PP-001', name:'Tarpaulin 4x8ft', price:2400, icon:'🖼️', category:'Large Format' },
    { id:'PP-002', name:'Business Cards x100', price:150, icon:'💼', category:'Cards' },
    { id:'PP-003', name:'Flyer A4 x50', price:200, icon:'📄', category:'Documents' },
    { id:'PP-004', name:'Sticker A5', price:8, icon:'🏷️', category:'Stickers' },
    { id:'PP-005', name:'Photo 4R', price:20, icon:'📸', category:'Photos' },
    { id:'PP-006', name:'Lamination A4', price:15, icon:'✨', category:'Finishing' },
    { id:'PP-007', name:'Spiral Binding', price:50, icon:'📎', category:'Finishing' },
    { id:'PP-008', name:'Streamer 2x6ft', price:1440, icon:'🎊', category:'Large Format' },
    { id:'PP-009', name:'Canvas 2x2ft', price:800, icon:'🎨', category:'Large Format' },
    { id:'PP-010', name:'ID Lace x10', price:35, icon:'🪪', category:'Cards' },
    { id:'PP-011', name:'Booklet A5', price:25, icon:'📚', category:'Documents' },
    { id:'PP-012', name:'Photo 8R', price:60, icon:'📸', category:'Photos' },
  ],
};
