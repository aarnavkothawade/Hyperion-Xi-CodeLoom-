/* =============================================
   OptiAssist AI — WhatsApp Growth Engine
============================================= */

import { $, $$, formatCurrency, getDayName, showToast } from './utils.js';
import { loadData, getDaysAgo } from './data.js';

let selectedSegment = '';
let selectedTone = 'friendly';

export function renderWhatsApp() {
  const data = loadData();
  const container = $('#whatsapp-section');
  if (!container) return;

  const frequent = data.customers.filter(c => c.tag === 'frequent');
  const inactive = data.customers.filter(c => c.lastPurchase < getDaysAgo(30));
  const bulk = data.customers.filter(c => c.tag === 'bulk');

  container.innerHTML = `
    <div class="whatsapp-hero">
      <h2>📱 Reach Your Customers</h2>
      <p>Send personalized messages to bring customers back and boost sales.</p>
      ${data.customers.length === 0
      ? '<p style="color:var(--text-secondary);margin-top:var(--space-sm)">Add customers in the Customers tab first to start reaching them.</p>'
      : `<button class="reach-btn" id="start-wa-wizard">
        <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
        Start Reaching Customers
      </button>`}
    </div>

    <div class="wa-wizard" id="wa-wizard">
      <!-- Step 1: Select Segment -->
      <div class="wa-step" id="wa-step-1">
        <h3 class="wa-step-header">Step 1: Who do you want to message?</h3>
        <div class="segment-cards">
          <div class="segment-card" data-segment="all">
            <h4>📢 All Customers</h4>
            <div class="count">${data.customers.length}</div>
            <p>Send to everyone</p>
          </div>
          <div class="segment-card" data-segment="frequent">
            <h4>🟢 Frequent Buyers</h4>
            <div class="count">${frequent.length}</div>
            <p>Your loyal customers</p>
          </div>
          <div class="segment-card" data-segment="inactive">
            <h4>🔴 Inactive Customers</h4>
            <div class="count">${inactive.length}</div>
            <p>Haven't ordered in 30+ days</p>
          </div>
          <div class="segment-card" data-segment="bulk">
            <h4>🟡 Bulk Buyers</h4>
            <div class="count">${bulk.length}</div>
            <p>High-volume purchasers</p>
          </div>
        </div>
      </div>

      <!-- Step 2: Choose Tone & Preview -->
      <div class="wa-step hidden" id="wa-step-2">
        <h3 class="wa-step-header">Step 2: Choose your message tone</h3>
        <div class="tone-selector">
          <button class="tone-btn" data-tone="formal">🤝 Formal</button>
          <button class="tone-btn selected" data-tone="friendly">😊 Friendly</button>
          <button class="tone-btn" data-tone="festive">🎉 Festive</button>
        </div>

        <h3 class="wa-step-header">Message Preview</h3>
        <div class="message-preview" id="wa-preview"></div>

        <h3 class="wa-step-header">Recipients</h3>
        <div class="wa-recipients" id="wa-recipients"></div>

        <div class="wa-send-actions">
          <button class="btn btn-secondary" id="wa-back-btn">← Back</button>
          <button class="reach-btn" id="wa-send-btn" style="flex:1">
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            Send via WhatsApp
          </button>
        </div>
      </div>
    </div>
  `;

  setupWhatsAppEvents(data);
}

function setupWhatsAppEvents(data) {
  // Start wizard
  $('#start-wa-wizard')?.addEventListener('click', () => {
    $('#wa-wizard').classList.add('active');
    $('#start-wa-wizard').style.display = 'none';
  });

  // Segment selection
  $$('.segment-card').forEach(card => {
    card.addEventListener('click', () => {
      $$('.segment-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedSegment = card.dataset.segment;

      // Move to step 2
      $('#wa-step-1').classList.add('hidden');
      $('#wa-step-2').classList.remove('hidden');
      updatePreview(data);
      updateRecipientsList(data);
    });
  });

  // Tone selection
  $$('.tone-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.tone-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedTone = btn.dataset.tone;
      updatePreview(data);
    });
  });

  // Back button
  $('#wa-back-btn')?.addEventListener('click', () => {
    $('#wa-step-1').classList.remove('hidden');
    $('#wa-step-2').classList.add('hidden');
  });

  // Send button — opens WhatsApp for selected customer
  $('#wa-send-btn')?.addEventListener('click', () => {
    const preview = $('#wa-preview');
    const message = preview ? preview.textContent : '';

    // Get target customers
    const customers = getSegmentCustomers(data, selectedSegment);

    if (customers.length === 0) {
      showToast('No customers in this segment', 'warning');
      return;
    }

    // Open WhatsApp for first customer with a phone number
    const validCustomers = customers.filter(c => c.phone && c.phone.trim().length >= 10);
    if (validCustomers.length === 0) {
      showToast('No customers with valid phone numbers in this segment', 'warning');
      return;
    }

    const first = validCustomers[0];
    const phone = first.phone.replace(/\D/g, '');
    const encodedMsg = encodeURIComponent(message);
    const waUrl = `https://wa.me/91${phone}?text=${encodedMsg}`;
    window.open(waUrl, '_blank');

    showToast(`Opening WhatsApp for ${first.name}. ${validCustomers.length - 1} more to send.`, 'success');
  });
}

function getSegmentCustomers(data, segment) {
  switch (segment) {
    case 'frequent': return data.customers.filter(c => c.tag === 'frequent');
    case 'inactive': return data.customers.filter(c => c.lastPurchase < getDaysAgo(30));
    case 'bulk': return data.customers.filter(c => c.tag === 'bulk');
    default: return data.customers;
  }
}

/** Show the list of recipients with their saved phone numbers */
function updateRecipientsList(data) {
  const recipientsEl = $('#wa-recipients');
  if (!recipientsEl) return;

  const customers = getSegmentCustomers(data, selectedSegment);

  if (customers.length === 0) {
    recipientsEl.innerHTML = '<p style="color:var(--text-secondary);text-align:center">No customers in this segment</p>';
    return;
  }

  recipientsEl.innerHTML = `
        <div class="recipient-list">
            ${customers.map(c => {
    const hasPhone = c.phone && c.phone.trim().length >= 10;
    return `
                <div class="recipient-item ${hasPhone ? '' : 'no-phone'}">
                    <div class="recipient-name">${c.name}</div>
                    <div class="recipient-phone">${hasPhone ? '📱 ' + c.phone : '⚠️ No phone number'}</div>
                </div>`;
  }).join('')}
        </div>
        <p style="font-size:var(--font-size-xs);color:var(--text-secondary);margin-top:var(--space-sm)">
            ${customers.filter(c => c.phone && c.phone.trim().length >= 10).length} of ${customers.length} have phone numbers
        </p>
    `;
}

function updatePreview(data) {
  const preview = $('#wa-preview');
  if (!preview) return;

  // Get high-margin product
  const topProduct = data.products.length > 0
    ? data.products
      .filter(p => p.stock > 3)
      .sort((a, b) => ((b.selling - b.cost) / b.selling) - ((a.selling - a.cost) / a.selling))[0]
    : null;

  const productLine = topProduct
    ? `${topProduct.name} — just ${formatCurrency(topProduct.selling)}`
    : 'great deals on all products';

  const messages = {
    formal: `Respected Customer,\n\nWe are pleased to offer you our latest deals this ${getDayName()}.\n\n📦 ${productLine}\n\nVisit us today or place your order via WhatsApp for convenient delivery.\n\nThank you for your continued patronage.\nWarm regards`,
    friendly: `Hey there! 👋\n\nHappy ${getDayName()}! 🎉\n\nCheck out what's in store today:\n🔥 ${productLine}\n\nOrder via WhatsApp and we'll deliver to your door! 🚚\n\nSee you soon! 😊`,
    festive: `🎊✨ SPECIAL OFFER! ✨🎊\n\nCelebrate with us this ${getDayName()}!\n\n🎁 ${productLine}\n⭐ Limited time deals!\n🎉 Extra discounts for loyal customers!\n\nDon't miss out — order now! 🛒🚚`
  };

  preview.textContent = messages[selectedTone] || messages.friendly;
}
