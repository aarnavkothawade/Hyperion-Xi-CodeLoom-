/* =============================================
   OptiAssist AI — Smart Inventory Management
============================================= */

import { $, $$, formatCurrency, calcMargin, generateId, showToast, downloadFile } from './utils.js';
import { loadData, saveData, addProduct, updateProduct, deleteProduct } from './data.js';

let bulkMode = false;
let selectedIds = new Set();

export function renderInventory() {
  const data = loadData();
  const container = $('#inventory-section');
  if (!container) return;

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">📦 Inventory</h2>
        <p class="section-subtitle">${data.products.length} products</p>
      </div>
    </div>

    <div class="inventory-toolbar">
      <div class="inventory-search">
        <input class="input-field" type="text" id="inv-search" placeholder="Search products...">
      </div>
      <div class="inventory-actions">
        <button class="btn btn-primary btn-sm" id="add-product-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Product
        </button>
        <button class="btn btn-secondary btn-sm" id="bulk-edit-btn">Bulk Edit</button>
      </div>
    </div>

    <div class="table-wrap">
      <table class="data-table" id="inventory-table">
        <thead>
          <tr>
            <th class="bulk-col hidden"><input type="checkbox" class="bulk-check" id="select-all"></th>
            <th>Product</th>
            <th>Category</th>
            <th>Stock</th>
            <th>Cost (₹)</th>
            <th>Selling (₹)</th>
            <th>Margin</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="inventory-tbody">
        </tbody>
      </table>
    </div>

    <div class="export-wrap">
      <button class="btn btn-secondary" id="export-excel-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
        Export My Data to Excel
      </button>
      <button class="btn btn-secondary bulk-action hidden" id="bulk-delete-btn">
        Delete Selected
      </button>
    </div>
  `;

  renderTableRows(data.products);
  setupInventoryEvents();
}

function renderTableRows(products) {
  const tbody = $('#inventory-tbody');
  if (!tbody) return;

  if (products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding:var(--space-xl)">No products yet. Click "Add Product" to get started!</td></tr>`;
    return;
  }

  tbody.innerHTML = products.map(p => {
    const margin = calcMargin(p.cost, p.selling);
    const isLow = p.stock <= 5;
    const marginClass = margin >= 30 ? 'high' : margin >= 15 ? 'medium' : 'low';
    const stockClass = p.stock > 20 ? 'high' : p.stock > 5 ? 'medium' : 'low';
    const stockPct = Math.min(100, (p.stock / 50) * 100);

    return `
      <tr class="${isLow ? 'low-stock' : ''}" data-id="${p.id}">
        <td class="bulk-col hidden"><input type="checkbox" class="bulk-check row-check" data-id="${p.id}"></td>
        <td><strong>${p.name}</strong></td>
        <td>${p.category}</td>
        <td>
          <div class="stock-cell">
            <span>${p.stock}</span>
            <div class="stock-bar"><div class="stock-bar__fill ${stockClass}" style="width:${stockPct}%"></div></div>
          </div>
        </td>
        <td>${formatCurrency(p.cost)}</td>
        <td>${formatCurrency(p.selling)}</td>
        <td><span class="margin-cell ${marginClass}">${margin}%</span></td>
        <td>
          <button class="btn btn-sm btn-secondary edit-product-btn" data-id="${p.id}" title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function setupInventoryEvents() {
  // Search
  const searchInput = $('#inv-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.toLowerCase();
      const data = loadData();
      const filtered = data.products.filter(p =>
        p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query)
      );
      renderTableRows(filtered);
    });
  }

  // Add Product
  $('#add-product-btn')?.addEventListener('click', () => showProductModal());

  // Bulk Edit Toggle
  $('#bulk-edit-btn')?.addEventListener('click', () => {
    bulkMode = !bulkMode;
    $$('.bulk-col').forEach(el => el.classList.toggle('hidden', !bulkMode));
    $$('.bulk-action').forEach(el => el.classList.toggle('hidden', !bulkMode));
    $('#bulk-edit-btn').textContent = bulkMode ? 'Cancel Bulk' : 'Bulk Edit';
  });

  // Select All
  $('#select-all')?.addEventListener('change', (e) => {
    $$('.row-check').forEach(cb => {
      cb.checked = e.target.checked;
      if (e.target.checked) selectedIds.add(cb.dataset.id);
      else selectedIds.delete(cb.dataset.id);
    });
  });

  // Bulk Delete
  $('#bulk-delete-btn')?.addEventListener('click', () => {
    if (selectedIds.size === 0) return showToast('Select items first', 'warning');
    let data = loadData();
    selectedIds.forEach(id => { data = deleteProduct(data, id); });
    selectedIds.clear();
    renderInventory();
    showToast('Items deleted', 'success');
  });

  // Row checkboxes
  document.addEventListener('change', (e) => {
    if (e.target.classList.contains('row-check')) {
      if (e.target.checked) selectedIds.add(e.target.dataset.id);
      else selectedIds.delete(e.target.dataset.id);
    }
  });

  // Edit buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.edit-product-btn');
    if (btn) {
      const data = loadData();
      const product = data.products.find(p => p.id === btn.dataset.id);
      if (product) showProductModal(product);
    }
  });

  // Export
  $('#export-excel-btn')?.addEventListener('click', exportToCSV);
}

function showProductModal(existingProduct = null) {
  const isEdit = !!existingProduct;
  const p = existingProduct || { name: '', category: '', stock: 0, cost: 0, selling: 0 };

  // Remove existing modal
  document.querySelector('.modal-overlay.product-modal')?.remove();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay product-modal open';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3 class="modal-title">${isEdit ? 'Edit Product' : 'Add New Product'}</h3>
        <button class="modal-close" id="close-product-modal">✕</button>
      </div>
      <div class="modal-body">
        <div class="input-group">
          <label class="input-label">Product Name</label>
          <input class="input-field" type="text" id="prod-name" value="${p.name}" placeholder="e.g., Basmati Rice (5kg)">
        </div>
        <div class="input-group">
          <label class="input-label">Category</label>
          <input class="input-field" type="text" id="prod-category" value="${p.category}" placeholder="e.g., Grains, Snacks...">
        </div>
        <div class="input-group">
          <label class="input-label">Stock Quantity</label>
          <input class="input-field" type="number" id="prod-stock" value="${p.stock}" min="0">
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-sm)">
          <div class="input-group">
            <label class="input-label">Cost Price (₹)</label>
            <input class="input-field" type="number" id="prod-cost" value="${p.cost}" min="0">
          </div>
          <div class="input-group">
            <label class="input-label">Selling Price (₹)</label>
            <input class="input-field" type="number" id="prod-selling" value="${p.selling}" min="0">
          </div>
        </div>
        <div id="prod-margin-preview" style="padding:var(--space-sm);background:var(--bg-tertiary);border-radius:var(--border-radius-sm);font-size:var(--font-size-sm);text-align:center">
          Margin: ${calcMargin(p.cost, p.selling)}%
        </div>
      </div>
      <div class="modal-footer">
        ${isEdit ? '<button class="btn btn-danger btn-sm" id="delete-prod-btn">Delete</button>' : ''}
        <button class="btn btn-secondary" id="cancel-prod-btn">Cancel</button>
        <button class="btn btn-primary" id="save-prod-btn">${isEdit ? 'Save Changes' : 'Add Product'}</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Auto margin calc
  const costInput = overlay.querySelector('#prod-cost');
  const sellingInput = overlay.querySelector('#prod-selling');
  const marginPreview = overlay.querySelector('#prod-margin-preview');

  const updateMargin = () => {
    const m = calcMargin(Number(costInput.value), Number(sellingInput.value));
    const cls = m >= 30 ? 'text-success' : m >= 15 ? 'text-warning' : 'text-danger';
    marginPreview.innerHTML = `Margin: <strong class="${cls}">${m}%</strong>`;
  };
  costInput.addEventListener('input', updateMargin);
  sellingInput.addEventListener('input', updateMargin);

  // Close
  overlay.querySelector('#close-product-modal').addEventListener('click', () => overlay.remove());
  overlay.querySelector('#cancel-prod-btn').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  // Delete
  overlay.querySelector('#delete-prod-btn')?.addEventListener('click', () => {
    let data = loadData();
    deleteProduct(data, existingProduct.id);
    overlay.remove();
    renderInventory();
    showToast('Product deleted', 'success');
  });

  // Save
  overlay.querySelector('#save-prod-btn').addEventListener('click', () => {
    const name = overlay.querySelector('#prod-name').value.trim();
    const category = overlay.querySelector('#prod-category').value.trim();
    const stock = Number(overlay.querySelector('#prod-stock').value);
    const cost = Number(overlay.querySelector('#prod-cost').value);
    const selling = Number(overlay.querySelector('#prod-selling').value);

    if (!name) return showToast('Enter product name', 'warning');
    if (selling <= 0) return showToast('Enter selling price', 'warning');

    let data = loadData();

    if (isEdit) {
      updateProduct(data, existingProduct.id, { name, category, stock, cost, selling });
      showToast('Product updated!', 'success');
    } else {
      addProduct(data, { id: generateId(), name, category, stock, cost, selling, image: '' });
      showToast('Product added!', 'success');
    }

    overlay.remove();
    renderInventory();
  });
}

function exportToCSV() {
  const data = loadData();

  if (data.products.length === 0 && data.sales.length === 0) {
    showToast('No data to export yet!', 'warning');
    return;
  }

  // Build an HTML table that Excel opens natively as .xls
  let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8"><style>
  th { background: #6c63ff; color: #fff; font-weight: bold; padding: 8px; }
  td { padding: 6px 8px; border: 1px solid #ddd; }
  .section-title { background: #f0f0f0; font-weight: bold; font-size: 14px; padding: 8px; }
  .summary-label { font-weight: bold; }
</style></head><body>`;

  // Products table
  html += `<h2>Inventory</h2>
<table border="1" cellpadding="4" cellspacing="0">
  <tr><th>Product Name</th><th>Category</th><th>Stock</th><th>Cost Price (₹)</th><th>Selling Price (₹)</th><th>Margin %</th></tr>`;
  data.products.forEach(p => {
    html += `<tr><td>${p.name}</td><td>${p.category}</td><td>${p.stock}</td><td>${p.cost}</td><td>${p.selling}</td><td>${calcMargin(p.cost, p.selling)}</td></tr>`;
  });
  html += `</table><br/>`;

  // Sales table
  if (data.sales.length > 0) {
    html += `<h2>Sales History</h2>
<table border="1" cellpadding="4" cellspacing="0">
  <tr><th>Date</th><th>Product</th><th>Category</th><th>Quantity</th><th>Revenue (₹)</th><th>Profit (₹)</th></tr>`;
    data.sales.slice(-100).forEach(s => {
      html += `<tr><td>${s.date}</td><td>${s.productName}</td><td>${s.category}</td><td>${s.quantity}</td><td>${s.revenue}</td><td>${s.profit}</td></tr>`;
    });
    html += `</table><br/>`;
  }

  // Customers table
  if (data.customers.length > 0) {
    html += `<h2>Customers</h2>
<table border="1" cellpadding="4" cellspacing="0">
  <tr><th>Name</th><th>Phone</th><th>Tag</th><th>Total Spent (₹)</th><th>Last Purchase</th></tr>`;
    data.customers.forEach(c => {
      html += `<tr><td>${c.name}</td><td>${c.phone || 'N/A'}</td><td>${c.tag || 'regular'}</td><td>${c.totalSpent || 0}</td><td>${c.lastPurchase || 'N/A'}</td></tr>`;
    });
    html += `</table><br/>`;
  }

  // Summary
  const totalRevenue = data.sales.reduce((s, v) => s + v.revenue, 0);
  const totalProfit = data.sales.reduce((s, v) => s + v.profit, 0);
  html += `<h2>Summary</h2>
<table border="1" cellpadding="4" cellspacing="0">
  <tr><td class="summary-label">Total Revenue</td><td>₹${totalRevenue.toLocaleString('en-IN')}</td></tr>
  <tr><td class="summary-label">Total Profit</td><td>₹${totalProfit.toLocaleString('en-IN')}</td></tr>
  <tr><td class="summary-label">Total Products</td><td>${data.products.length}</td></tr>
  <tr><td class="summary-label">Total Customers</td><td>${data.customers.length}</td></tr>
  <tr><td class="summary-label">Total Sales</td><td>${data.sales.length}</td></tr>
</table>`;

  html += `</body></html>`;

  downloadFile(html, 'optiassist_data.xls', 'application/vnd.ms-excel');
  showToast('Excel file downloaded!', 'success');
}
