/* =============================================
   OptiAssist AI — Customer CRM Module
============================================= */

import { $, $$, formatCurrency, timeAgo, generateId, showToast } from './utils.js';
import { loadData, saveData, addCustomer, updateCustomer, getDaysAgo } from './data.js';

let activeFilter = 'all';

export function renderCRM() {
  const data = loadData();
  const container = $('#crm-section');
  if (!container) return;

  // Stats
  const total = data.customers.length;
  const frequent = data.customers.filter(c => c.tag === 'frequent').length;
  const inactive = data.customers.filter(c => c.lastPurchase < getDaysAgo(30)).length;
  const totalSpent = data.customers.reduce((s, c) => s + c.totalSpent, 0);

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">👥 Customers</h2>
        <p class="section-subtitle">${total} customers</p>
      </div>
      <button class="btn btn-primary btn-sm" id="add-customer-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
        Add Customer
      </button>
    </div>

    <!-- Stats Row -->
    <div class="customer-stats">
      <div class="card customer-stat-card">
        <div class="card-title">Total</div>
        <div class="card-value">${total}</div>
      </div>
      <div class="card customer-stat-card">
        <div class="card-title">Frequent</div>
        <div class="card-value text-success">${frequent}</div>
      </div>
      <div class="card customer-stat-card">
        <div class="card-title">Revenue</div>
        <div class="card-value">${formatCurrency(totalSpent)}</div>
      </div>
    </div>

    <!-- Filter Tags -->
    <div class="crm-toolbar">
      <div class="crm-filter-tags">
        <button class="filter-tag ${activeFilter === 'all' ? 'active' : ''}" data-filter="all">All</button>
        <button class="filter-tag ${activeFilter === 'frequent' ? 'active' : ''}" data-filter="frequent">🟢 Frequent Buyers</button>
        <button class="filter-tag ${activeFilter === 'inactive' ? 'active' : ''}" data-filter="inactive">🔴 Inactive (30+ days)</button>
        <button class="filter-tag ${activeFilter === 'bulk' ? 'active' : ''}" data-filter="bulk">🟡 Bulk Buyers</button>
      </div>
    </div>

    <!-- Customer List -->
    <div class="card-grid" id="customer-list">
    </div>
  `;

  renderCustomerList(data.customers);
  setupCRMEvents();
}

function renderCustomerList(customers) {
  const listEl = $('#customer-list');
  if (!listEl) return;

  const filtered = activeFilter === 'all' ? customers :
    activeFilter === 'inactive' ? customers.filter(c => c.lastPurchase < getDaysAgo(30)) :
      customers.filter(c => c.tag === activeFilter);

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="empty-state"><p>No customers in this category</p></div>`;
    return;
  }

  listEl.innerHTML = filtered.map(c => {
    const initials = c.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    const returnLevel = c.frequency >= 8 ? 'high' : c.frequency >= 4 ? 'medium' : 'low';
    const returnLabel = returnLevel === 'high' ? 'Likely to return' : returnLevel === 'medium' ? 'May return' : 'Needs attention';
    const isInactive = c.lastPurchase < getDaysAgo(30);

    return `
      <div class="card customer-card" data-id="${c.id}">
        <div class="customer-avatar">${initials}</div>
        <div class="customer-info">
          <div class="customer-name">${c.name}</div>
          <div class="customer-meta">📱 ${c.phone} · Last order: ${timeAgo(c.lastPurchase)}</div>
          <div class="customer-tags">
            ${c.tag === 'frequent' ? '<span class="tag tag-success">Frequent</span>' : ''}
            ${c.tag === 'bulk' ? '<span class="tag tag-warning">Bulk Buyer</span>' : ''}
            ${isInactive ? '<span class="tag tag-danger">Inactive</span>' : ''}
          </div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:var(--font-weight-bold);font-size:var(--font-size-sm)">${formatCurrency(c.totalSpent)}</div>
          <div class="return-indicator ${returnLevel}">
            ${returnLevel === 'high' ? '🟢' : returnLevel === 'medium' ? '🟡' : '🔴'} ${returnLabel}
          </div>
          <button class="btn btn-sm btn-danger delete-customer-btn" data-id="${c.id}" style="margin-top:6px;padding:4px 8px;font-size:11px">
            🗑️ Delete
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function setupCRMEvents() {
  // Filter tags
  $$('.filter-tag').forEach(tag => {
    tag.addEventListener('click', () => {
      activeFilter = tag.dataset.filter;
      $$('.filter-tag').forEach(t => t.classList.remove('active'));
      tag.classList.add('active');
      renderCustomerList(loadData().customers);
    });
  });

  // Add customer
  $('#add-customer-btn')?.addEventListener('click', () => showCustomerModal());

  // Click to edit (but not on delete button)
  document.addEventListener('click', (e) => {
    // Delete customer
    const deleteBtn = e.target.closest('.delete-customer-btn');
    if (deleteBtn) {
      e.stopPropagation();
      const custId = deleteBtn.dataset.id;
      const data = loadData();
      const customer = data.customers.find(c => c.id === custId);
      if (customer && confirm(`Delete customer "${customer.name}"? Sales & bill records will be preserved for reports.`)) {
        data.customers = data.customers.filter(c => c.id !== custId);
        saveData(data);
        showToast(`Customer "${customer.name}" deleted`, 'success');
        renderCRM();
      }
      return;
    }
    // Edit customer
    const card = e.target.closest('.customer-card');
    if (card && card.dataset.id) {
      const data = loadData();
      const customer = data.customers.find(c => c.id === card.dataset.id);
      if (customer) showCustomerModal(customer);
    }
  });
}

function showCustomerModal(existing = null) {
  const isEdit = !!existing;
  const c = existing || { name: '', phone: '', lastPurchase: new Date().toISOString().split('T')[0], frequency: 0, totalSpent: 0, tag: 'frequent' };

  document.querySelector('.modal-overlay.customer-modal')?.remove();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay customer-modal open';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3 class="modal-title">${isEdit ? 'Edit Customer' : 'Add Customer'}</h3>
        <button class="modal-close" id="close-cust-modal">✕</button>
      </div>
      <div class="modal-body">
        <div class="input-group">
          <label class="input-label">Customer Name</label>
          <input class="input-field" type="text" id="cust-name" value="${c.name}" placeholder="e.g., Customer Name">
        </div>
        <div class="input-group">
          <label class="input-label">Phone Number</label>
          <input class="input-field" type="tel" id="cust-phone" value="${c.phone}" placeholder="e.g., 98XXXXXXXX">
        </div>
        <div class="input-group">
          <label class="input-label">Last Purchase Date</label>
          <input class="input-field" type="date" id="cust-last" value="${c.lastPurchase}">
        </div>
        <div class="input-group">
          <label class="input-label">Total Spent (₹)</label>
          <input class="input-field" type="number" id="cust-spent" value="${c.totalSpent}" min="0">
        </div>
        <div class="input-group">
          <label class="input-label">Tag</label>
          <select class="input-field" id="cust-tag">
            <option value="frequent" ${c.tag === 'frequent' ? 'selected' : ''}>Frequent Buyer</option>
            <option value="bulk" ${c.tag === 'bulk' ? 'selected' : ''}>Bulk Buyer</option>
            <option value="inactive" ${c.tag === 'inactive' ? 'selected' : ''}>Inactive</option>
          </select>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="cancel-cust-btn">Cancel</button>
        <button class="btn btn-primary" id="save-cust-btn">${isEdit ? 'Save Changes' : 'Add Customer'}</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector('#close-cust-modal').addEventListener('click', () => overlay.remove());
  overlay.querySelector('#cancel-cust-btn').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  overlay.querySelector('#save-cust-btn').addEventListener('click', () => {
    const name = overlay.querySelector('#cust-name').value.trim();
    const phone = overlay.querySelector('#cust-phone').value.trim();
    if (!name) return showToast('Enter customer name', 'warning');

    const custData = {
      name,
      phone,
      lastPurchase: overlay.querySelector('#cust-last').value,
      frequency: 0,
      totalSpent: Number(overlay.querySelector('#cust-spent').value),
      tag: overlay.querySelector('#cust-tag').value
    };

    let data = loadData();
    if (isEdit) {
      updateCustomer(data, existing.id, custData);
      showToast('Customer updated!', 'success');
    } else {
      addCustomer(data, { id: generateId(), ...custData });
      showToast('Customer added!', 'success');
    }

    overlay.remove();
    renderCRM();
  });
}
