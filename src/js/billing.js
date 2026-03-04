/* =============================================
   OptiAssist AI — Billing Module
============================================= */

import { $, $$, formatCurrency, generateId, showToast, downloadFile } from './utils.js';
import { loadData, saveData, addBill, updateCustomer } from './data.js';

export function renderBilling() {
  const data = loadData();
  if (!data.bills) data.bills = [];
  const container = $('#billing-section');
  if (!container) return;

  const todayStr = new Date().toISOString().split('T')[0];
  const todayBills = data.bills.filter(b => b.date === todayStr);
  const todayRevenue = todayBills.reduce((s, b) => s + b.payment, 0);
  const totalBills = data.bills.length;

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">🧾 Bills</h2>
        <p class="section-subtitle">${totalBills} bills total</p>
      </div>
      <button class="btn btn-primary btn-sm" id="create-bill-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Create Bill
      </button>
    </div>

    <!-- Stats Row -->
    <div class="billing-stats">
      <div class="card billing-stat-card">
        <div class="card-title">Today's Bills</div>
        <div class="card-value">${todayBills.length}</div>
      </div>
      <div class="card billing-stat-card">
        <div class="card-title">Today's Revenue</div>
        <div class="card-value text-success">${formatCurrency(todayRevenue)}</div>
      </div>
      <div class="card billing-stat-card">
        <div class="card-title">Total Bills</div>
        <div class="card-value">${totalBills}</div>
      </div>
    </div>

    <!-- Bills List -->
    <div id="bills-list" class="bills-list"></div>
  `;

  renderBillsList(data);
  setupBillingEvents();
}

function renderBillsList(data) {
  const listEl = $('#bills-list');
  if (!listEl) return;

  if (!data.bills || data.bills.length === 0) {
    listEl.innerHTML = `<div class="empty-state"><p>No bills yet. Click "Create Bill" to get started!</p></div>`;
    return;
  }

  // Sort newest first
  const sorted = [...data.bills].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return (b.time || '').localeCompare(a.time || '');
  });

  listEl.innerHTML = sorted.map(bill => `
    <div class="card bill-card" data-bill-id="${bill.id}">
      <div class="bill-card__header">
        <div class="bill-card__customer">
          <div class="bill-card__avatar">${bill.customerName.charAt(0).toUpperCase()}</div>
          <div>
            <div class="bill-card__name">${bill.customerName}</div>
            <div class="bill-card__date">${bill.date} · ${bill.time || ''}</div>
          </div>
        </div>
        <div class="bill-card__amount">${formatCurrency(bill.payment)}</div>
      </div>
      <div class="bill-card__items">
        ${bill.items.map(item => `<span class="bill-item-tag">${item.productName} ×${item.quantity}</span>`).join('')}
      </div>
      <div class="bill-card__actions">
        <button class="btn btn-sm btn-secondary view-bill-btn" data-bill-id="${bill.id}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          View
        </button>
        <button class="btn btn-sm btn-secondary download-bill-btn" data-bill-id="${bill.id}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          PDF
        </button>
        <button class="btn btn-sm btn-success send-bill-wa-btn" data-bill-id="${bill.id}">
          <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
          WhatsApp
        </button>
        <button class="btn btn-sm btn-danger delete-bill-btn" data-bill-id="${bill.id}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          Delete
        </button>
      </div>
    </div>
  `).join('');
}

function setupBillingEvents() {
  // Create Bill
  $('#create-bill-btn')?.addEventListener('click', () => showBillModal());

  // View, Download, WhatsApp buttons (delegated)
  document.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('.view-bill-btn');
    const downloadBtn = e.target.closest('.download-bill-btn');
    const waBtn = e.target.closest('.send-bill-wa-btn');

    if (viewBtn) {
      const data = loadData();
      const bill = (data.bills || []).find(b => b.id === viewBtn.dataset.billId);
      if (bill) showBillDetail(bill);
    }
    if (downloadBtn) {
      const data = loadData();
      const bill = (data.bills || []).find(b => b.id === downloadBtn.dataset.billId);
      if (bill) generateBillPDF(bill, data);
    }
    if (waBtn) {
      const data = loadData();
      const bill = (data.bills || []).find(b => b.id === waBtn.dataset.billId);
      if (bill) sendBillToWhatsApp(bill, data);
    }
    // Delete bill (does NOT reverse stock/customer changes — preserves report data)
    const deleteBtn = e.target.closest('.delete-bill-btn');
    if (deleteBtn) {
      const billId = deleteBtn.dataset.billId;
      if (confirm('Are you sure you want to delete this bill? This action cannot be undone.')) {
        const data = loadData();
        data.bills = (data.bills || []).filter(b => b.id !== billId);
        saveData(data);
        showToast('Bill deleted', 'success');
        renderBilling();
      }
    }
  });
}

function showBillModal() {
  const data = loadData();

  document.querySelector('.modal-overlay.bill-modal')?.remove();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay bill-modal open';
  overlay.innerHTML = `
    <div class="modal bill-create-modal">
      <div class="modal-header">
        <h3 class="modal-title">🧾 Create New Bill</h3>
        <button class="modal-close" id="close-bill-modal">✕</button>
      </div>
      <div class="modal-body">
        <div class="input-group">
          <label class="input-label">Customer</label>
          <select class="input-field" id="bill-customer">
            <option value="">— Select Customer —</option>
            ${data.customers.map(c => `<option value="${c.id}">${c.name} (${c.phone || 'No phone'})</option>`).join('')}
          </select>
          <div class="input-hint">Or type a new customer name below</div>
          <input class="input-field" type="text" id="bill-customer-new" placeholder="New customer name (optional)" style="margin-top:var(--space-xs)">
        </div>

        <div class="input-group">
          <label class="input-label">Select Products & Quantities</label>
          ${data.products.length === 0
      ? '<p class="text-muted" style="font-size:var(--font-size-sm)">No products in inventory. Add products first.</p>'
      : `<div class="bill-products-table-wrap">
              <table class="bill-products-table">
                <thead>
                  <tr>
                    <th style="width:30px"></th>
                    <th>Product</th>
                    <th style="width:80px">Price</th>
                    <th style="width:70px">Qty</th>
                    <th style="width:50px">Stock</th>
                    <th style="width:90px">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.products.map(p => `
                    <tr class="bill-product-row" data-id="${p.id}">
                      <td><input type="checkbox" class="bill-prod-cb" data-id="${p.id}" data-name="${p.name}" data-price="${p.selling}" data-stock="${p.stock}"></td>
                      <td class="bill-product-name">${p.name}</td>
                      <td>${formatCurrency(p.selling)}</td>
                      <td><input type="number" class="input-field bill-qty-input" data-id="${p.id}" value="0" min="0" max="${p.stock}" style="width:55px;padding:4px;text-align:center;font-size:var(--font-size-sm)"></td>
                      <td class="bill-stock-cell">${p.stock}</td>
                      <td class="bill-subtotal-cell" data-id="${p.id}">₹0</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>`}
        </div>

        <div class="bill-summary-section">
          <div class="bill-total-row">
            <span>Bill Total:</span>
            <span id="bill-total-display" class="bill-total-amount">${formatCurrency(0)}</span>
          </div>
          <div class="input-group" style="margin-top:var(--space-sm)">
            <label class="input-label">Payment Received (₹)</label>
            <input class="input-field" type="number" id="bill-payment" value="0" min="0">
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="cancel-bill-btn">Cancel</button>
        <button class="btn btn-primary" id="save-bill-btn">💾 Save Bill</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Close handlers
  overlay.querySelector('#close-bill-modal').addEventListener('click', () => overlay.remove());
  overlay.querySelector('#cancel-bill-btn').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  // Checkbox toggles — when checked, set qty to 1 if 0; when unchecked, set qty to 0
  overlay.querySelectorAll('.bill-prod-cb').forEach(cb => {
    cb.addEventListener('change', () => {
      const qtyInput = overlay.querySelector(`.bill-qty-input[data-id="${cb.dataset.id}"]`);
      if (qtyInput) {
        if (cb.checked && Number(qtyInput.value) === 0) {
          qtyInput.value = 1;
        } else if (!cb.checked) {
          qtyInput.value = 0;
        }
      }
      recalcBillTotal(overlay);
    });
  });

  // Qty input changes — auto-check/uncheck checkbox and update subtotal
  overlay.querySelectorAll('.bill-qty-input').forEach(input => {
    input.addEventListener('input', () => {
      const cb = overlay.querySelector(`.bill-prod-cb[data-id="${input.dataset.id}"]`);
      const qty = Number(input.value) || 0;
      if (cb) {
        cb.checked = qty > 0;
      }
      recalcBillTotal(overlay);
    });
  });

  // Save bill
  overlay.querySelector('#save-bill-btn').addEventListener('click', () => {
    saveBill(overlay);
  });
}

function recalcBillTotal(overlay) {
  let total = 0;
  overlay.querySelectorAll('.bill-qty-input').forEach(input => {
    const qty = Number(input.value) || 0;
    if (qty > 0) {
      const cb = overlay.querySelector(`.bill-prod-cb[data-id="${input.dataset.id}"]`);
      const price = cb ? Number(cb.dataset.price) : 0;
      const subtotal = price * qty;
      total += subtotal;
      // Update per-row subtotal cell
      const subtotalCell = overlay.querySelector(`.bill-subtotal-cell[data-id="${input.dataset.id}"]`);
      if (subtotalCell) subtotalCell.textContent = `₹${subtotal.toLocaleString('en-IN')}`;
    } else {
      const subtotalCell = overlay.querySelector(`.bill-subtotal-cell[data-id="${input.dataset.id}"]`);
      if (subtotalCell) subtotalCell.textContent = '₹0';
    }
  });

  const totalDisplay = overlay.querySelector('#bill-total-display');
  const paymentInput = overlay.querySelector('#bill-payment');
  if (totalDisplay) totalDisplay.textContent = formatCurrency(total);
  if (paymentInput) paymentInput.value = total;
}

function saveBill(overlay) {
  const data = loadData();

  // Get customer
  const customerSelect = overlay.querySelector('#bill-customer');
  const customerNewInput = overlay.querySelector('#bill-customer-new');
  let customerId = customerSelect.value;
  let customerName = '';

  if (customerId) {
    const customer = data.customers.find(c => c.id === customerId);
    customerName = customer ? customer.name : 'Unknown';
  } else if (customerNewInput.value.trim()) {
    customerName = customerNewInput.value.trim();
    // Optionally create the customer
    const newCust = {
      id: generateId(),
      name: customerName,
      phone: '',
      lastPurchase: new Date().toISOString().split('T')[0],
      frequency: 0,
      totalSpent: 0,
      tag: 'frequent'
    };
    data.customers.push(newCust);
    customerId = newCust.id;
  } else {
    showToast('Please select or enter a customer name', 'warning');
    return;
  }

  // Get selected products
  const checkedBoxes = overlay.querySelectorAll('.bill-prod-cb:checked');
  if (checkedBoxes.length === 0) {
    showToast('Please select at least one product', 'warning');
    return;
  }

  const items = [];
  let total = 0;
  let stockError = false;

  checkedBoxes.forEach(cb => {
    const productId = cb.dataset.id;
    const productName = cb.dataset.name;
    const price = Number(cb.dataset.price);
    const stock = Number(cb.dataset.stock);
    const qtyInput = overlay.querySelector(`.bill-qty-input[data-id="${productId}"]`);
    const qty = qtyInput ? Number(qtyInput.value) || 1 : 1;

    if (qty > stock) {
      showToast(`Not enough stock for ${productName} (${stock} available)`, 'warning');
      stockError = true;
      return;
    }

    items.push({
      productId,
      productName,
      quantity: qty,
      price,
      subtotal: price * qty
    });
    total += price * qty;
  });

  if (stockError) return;

  const payment = Number(overlay.querySelector('#bill-payment').value) || total;

  // Create bill
  const bill = {
    id: generateId(),
    customerId,
    customerName,
    items,
    total,
    payment,
    date: new Date().toISOString().split('T')[0],
    time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
  };

  // Add bill
  if (!data.bills) data.bills = [];
  data.bills.push(bill);

  // Deduct stock for each product
  items.forEach(item => {
    const product = data.products.find(p => p.id === item.productId);
    if (product) {
      product.stock = Math.max(0, product.stock - item.quantity);
    }
  });

  // Update customer totalSpent and frequency
  const customer = data.customers.find(c => c.id === customerId);
  if (customer) {
    customer.totalSpent = (customer.totalSpent || 0) + payment;
    customer.frequency = (customer.frequency || 0) + 1;
    customer.lastPurchase = bill.date;
  }

  saveData(data);
  overlay.remove();
  showToast('Bill created successfully! Stock updated.', 'success');
  renderBilling();
}

function showBillDetail(bill) {
  document.querySelector('.modal-overlay.bill-detail-modal')?.remove();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay bill-detail-modal open';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3 class="modal-title">🧾 Bill Details</h3>
        <button class="modal-close" id="close-detail-modal">✕</button>
      </div>
      <div class="modal-body">
        <div class="bill-detail-info">
          <div class="bill-detail-row">
            <span class="bill-detail-label">Customer</span>
            <span class="bill-detail-value">${bill.customerName}</span>
          </div>
          <div class="bill-detail-row">
            <span class="bill-detail-label">Date</span>
            <span class="bill-detail-value">${bill.date}</span>
          </div>
          <div class="bill-detail-row">
            <span class="bill-detail-label">Time</span>
            <span class="bill-detail-value">${bill.time || '—'}</span>
          </div>
        </div>

        <div class="bill-detail-table">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${bill.items.map(item => `
                <tr>
                  <td>${item.productName}</td>
                  <td>${item.quantity}</td>
                  <td>${formatCurrency(item.price)}</td>
                  <td>${formatCurrency(item.subtotal)}</td>
                </tr>
              `).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="text-align:right;font-weight:bold">Total:</td>
                <td style="font-weight:bold">${formatCurrency(bill.total)}</td>
              </tr>
              <tr>
                <td colspan="3" style="text-align:right;font-weight:bold;color:var(--color-success)">Payment:</td>
                <td style="font-weight:bold;color:var(--color-success)">${formatCurrency(bill.payment)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="detail-close-btn">Close</button>
        <button class="btn btn-primary" id="detail-pdf-btn">📄 Download PDF</button>
        <button class="btn btn-success" id="detail-wa-btn">📱 Send to WhatsApp</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector('#close-detail-modal').addEventListener('click', () => overlay.remove());
  overlay.querySelector('#detail-close-btn').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  overlay.querySelector('#detail-pdf-btn').addEventListener('click', () => {
    const data = loadData();
    generateBillPDF(bill, data);
  });

  overlay.querySelector('#detail-wa-btn').addEventListener('click', () => {
    const data = loadData();
    sendBillToWhatsApp(bill, data);
  });
}

/**
 * Generate a styled PDF bill using HTML-to-Blob approach
 */
function generateBillPDF(bill, data) {
  const settings = data.settings || {};
  const businessName = settings.businessName || 'My Business';

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; padding: 32px; color: #1a1a2e; max-width: 600px; margin: 0 auto; }
    .header { text-align: center; margin-bottom: 24px; border-bottom: 3px solid #6C47FF; padding-bottom: 16px; }
    .header h1 { font-size: 24px; color: #6C47FF; margin: 0 0 4px; }
    .header p { font-size: 12px; color: #666; margin: 0; }
    .bill-title { font-size: 20px; font-weight: bold; text-align: center; margin: 16px 0; color: #333; }
    .info-table { width: 100%; margin-bottom: 16px; }
    .info-table td { padding: 4px 8px; font-size: 13px; }
    .info-table td:first-child { font-weight: bold; color: #555; width: 120px; }
    table.items { width: 100%; border-collapse: collapse; margin: 16px 0; }
    table.items th { background: #6C47FF; color: #fff; padding: 10px 8px; text-align: left; font-size: 13px; }
    table.items td { padding: 8px; border-bottom: 1px solid #eee; font-size: 13px; }
    table.items tr:nth-child(even) { background: #f9f9fb; }
    .totals { margin-top: 12px; text-align: right; }
    .totals .total-row { display: flex; justify-content: flex-end; gap: 16px; padding: 6px 0; font-size: 14px; }
    .totals .total-row.final { font-size: 18px; font-weight: bold; color: #6C47FF; border-top: 2px solid #6C47FF; padding-top: 8px; }
    .footer { margin-top: 32px; text-align: center; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${businessName}</h1>
    <p>Generated by OptiAssist AI</p>
  </div>
  <div class="bill-title">INVOICE</div>
  <table class="info-table">
    <tr><td>Bill ID:</td><td>${bill.id}</td></tr>
    <tr><td>Customer:</td><td>${bill.customerName}</td></tr>
    <tr><td>Date:</td><td>${bill.date}</td></tr>
    <tr><td>Time:</td><td>${bill.time || '—'}</td></tr>
  </table>
  <table class="items">
    <thead>
      <tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr>
    </thead>
    <tbody>
      ${bill.items.map(item => `
        <tr>
          <td>${item.productName}</td>
          <td>${item.quantity}</td>
          <td>₹${item.price.toLocaleString('en-IN')}</td>
          <td>₹${item.subtotal.toLocaleString('en-IN')}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
  <div class="totals">
    <div class="total-row"><span>Total:</span><span>₹${bill.total.toLocaleString('en-IN')}</span></div>
    <div class="total-row final"><span>Payment Received:</span><span>₹${bill.payment.toLocaleString('en-IN')}</span></div>
    ${bill.payment < bill.total ? `<div class="total-row" style="color:#dc2626"><span>Balance Due:</span><span>₹${(bill.total - bill.payment).toLocaleString('en-IN')}</span></div>` : ''}
  </div>
  <div class="footer">
    <p>Thank you for your business! 🙏</p>
    <p>This bill was generated on ${new Date().toLocaleDateString('en-IN')} at ${new Date().toLocaleTimeString('en-IN')}</p>
  </div>
</body>
</html>`;

  // Use HTML to create a printable PDF
  const printWindow = window.open('', '_blank', 'width=700,height=900');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 500);
    showToast('Bill PDF opened for printing/saving', 'success');
  } else {
    // Fallback: download as HTML
    downloadFile(html, `bill_${bill.id}.html`, 'text/html');
    showToast('Bill downloaded as HTML. Open and print to save as PDF.', 'info');
  }
}

/**
 * Send bill to customer via WhatsApp
 */
function sendBillToWhatsApp(bill, data) {
  // Find customer phone
  const customer = data.customers.find(c => c.id === bill.customerId);
  const phone = customer?.phone?.replace(/\D/g, '') || '';

  // Build message
  const itemsList = bill.items.map(item =>
    `• ${item.productName} ×${item.quantity} = ₹${item.subtotal.toLocaleString('en-IN')}`
  ).join('\n');

  const businessName = data.settings?.businessName || 'My Business';

  const message = `🧾 *INVOICE — ${businessName}*\n\n` +
    `📅 Date: ${bill.date}\n` +
    `⏰ Time: ${bill.time || '—'}\n\n` +
    `📦 *Items:*\n${itemsList}\n\n` +
    `💰 *Total: ₹${bill.total.toLocaleString('en-IN')}*\n` +
    `✅ *Payment: ₹${bill.payment.toLocaleString('en-IN')}*\n` +
    (bill.payment < bill.total ? `⚠️ *Balance Due: ₹${(bill.total - bill.payment).toLocaleString('en-IN')}*\n` : '') +
    `\nThank you for your purchase! 🙏`;

  const encodedMsg = encodeURIComponent(message);

  if (phone && phone.length >= 10) {
    const waUrl = `https://wa.me/91${phone}?text=${encodedMsg}`;
    window.open(waUrl, '_blank');
    showToast(`Opening WhatsApp for ${bill.customerName}`, 'success');
  } else {
    // No phone — open WhatsApp without number (user can paste number)
    const waUrl = `https://wa.me/?text=${encodedMsg}`;
    window.open(waUrl, '_blank');
    showToast('Opening WhatsApp — please select the recipient', 'info');
  }
}
