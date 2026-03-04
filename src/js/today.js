/* =============================================
   OptiAssist AI — Today Action Panel
============================================= */

import { $, formatCurrency, formatDate, getDayName } from './utils.js';
import { loadData, getYesterday, getToday, getLowStockProducts, getInactiveCustomers, getSalesForDate, getDaysAgo, getSalesInRange } from './data.js';

export function renderTodayPanel() {
  const data = loadData();
  const container = $('#today-panel');
  if (!container) return;

  const yesterday = getYesterday();
  const yesterdaySales = getSalesForDate(data, yesterday);
  const todaySales = getSalesForDate(data, getToday());

  const yesterdayRevenue = yesterdaySales.reduce((s, v) => s + v.revenue, 0);
  const yesterdayProfit = yesterdaySales.reduce((s, v) => s + v.profit, 0);
  const todayRevenue = todaySales.reduce((s, v) => s + v.revenue, 0);
  const todayProfit = todaySales.reduce((s, v) => s + v.profit, 0);

  const lowStock = getLowStockProducts(data);
  const inactive = getInactiveCustomers(data);

  // AI growth suggestion based on data
  const suggestion = generateGrowthSuggestion(data);
  const promo = generatePromoMessage(data);

  container.innerHTML = `
    <div class="today-header">
      <div class="today-header__icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      </div>
      <div class="today-header__text">
        <h2>Today's Dashboard</h2>
        <p>${getDayName()}, ${formatDate(getToday())}</p>
      </div>
    </div>

    <!-- Stat Cards -->
    <div class="card-grid card-grid-2" style="margin-bottom:var(--space-lg)">
      <div class="card stat-card">
        <div class="stat-card__icon" style="background:var(--accent-primary-light);color:var(--accent-primary)">💰</div>
        <div class="stat-card__label">Yesterday's Revenue</div>
        <div class="stat-card__value">${formatCurrency(yesterdayRevenue)}</div>
        <div class="stat-card__change ${todayRevenue >= yesterdayRevenue ? 'up' : 'down'}">
          ${todayRevenue >= yesterdayRevenue ? '↑' : '↓'} Today so far: ${formatCurrency(todayRevenue)}
        </div>
      </div>
      <div class="card stat-card">
        <div class="stat-card__icon" style="background:var(--color-success-bg);color:var(--color-success)">📈</div>
        <div class="stat-card__label">Estimated Profit</div>
        <div class="stat-card__value">${formatCurrency(yesterdayProfit)}</div>
        <div class="stat-card__change ${todayProfit >= yesterdayProfit ? 'up' : 'down'}">
          ${todayProfit >= yesterdayProfit ? '↑' : '↓'} Today: ${formatCurrency(todayProfit)}
        </div>
      </div>
    </div>

    <!-- Alert Cards -->
    <div class="card-grid" style="margin-bottom:var(--space-lg)">
      ${lowStock.length > 0 ? `
      <div class="card alert-card">
        <div class="alert-card__icon" style="background:var(--color-warning-bg);color:var(--color-warning)">⚠️</div>
        <div class="alert-card__content">
          <h4>Low Stock Alert</h4>
          <p>${lowStock.slice(0, 3).map(p => `${p.name} (${p.stock} left)`).join(', ')}${lowStock.length > 3 ? ` +${lowStock.length - 3} more` : ''}</p>
          <div class="alert-card__action">
            <button class="btn btn-sm btn-secondary" onclick="document.querySelector('[data-page=inventory]').click()">View Inventory →</button>
          </div>
        </div>
      </div>` : ''}

      ${inactive.length > 0 ? `
      <div class="card alert-card">
        <div class="alert-card__icon" style="background:var(--accent-primary-light);color:var(--accent-primary)">👥</div>
        <div class="alert-card__content">
          <h4>Pending Follow-ups</h4>
          <p>${inactive.length} customer${inactive.length > 1 ? 's' : ''} haven't ordered in 30+ days: ${inactive.slice(0, 2).map(c => c.name).join(', ')}${inactive.length > 2 ? ` +${inactive.length - 2} more` : ''}</p>
          <div class="alert-card__action">
            <button class="btn btn-sm btn-secondary" onclick="document.querySelector('[data-page=whatsapp]').click()">Reach Out →</button>
          </div>
        </div>
      </div>` : ''}
    </div>

    <!-- AI Suggestion & Promo -->
    <div class="card-grid" style="gap:var(--space-md)">
      <div class="card ai-suggestion-premium">
        <div class="ai-suggestion-premium__sparkles">
          <span class="sparkle sparkle-1">✨</span>
          <span class="sparkle sparkle-2">💡</span>
          <span class="sparkle sparkle-3">🚀</span>
        </div>
        <div class="ai-suggestion-premium__badge">AI POWERED</div>
        <h4 class="ai-suggestion-premium__title">💡 Growth Tip of the Day</h4>
        <p class="ai-suggestion-premium__text">${suggestion}</p>
        <div class="ai-suggestion-premium__cta">
          <button class="btn btn-sm btn-primary" onclick="document.querySelector('[data-page=whatsapp]').click()">
            📱 Start Marketing →
          </button>
        </div>
      </div>

      <div class="card promo-card">
        <h4>📱 Ready-to-Send Promo</h4>
        <div class="promo-card__message">${promo}</div>
        <button class="btn btn-sm btn-success" onclick="document.querySelector('[data-page=whatsapp]').click()">
          Send via WhatsApp →
        </button>
      </div>
    </div>
  `;
}

function generateGrowthSuggestion(data) {
  const suggestions = [];
  const lowStock = getLowStockProducts(data);
  const inactive = getInactiveCustomers(data);

  // Check high-margin products with good stock
  const highMargin = data.products
    .filter(p => p.stock > 5 && ((p.selling - p.cost) / p.selling) > 0.3)
    .sort((a, b) => ((b.selling - b.cost) / b.selling) - ((a.selling - a.cost) / a.selling));

  if (highMargin.length > 0) {
    suggestions.push(`Push "${highMargin[0].name}" today — it has ${Math.round(((highMargin[0].selling - highMargin[0].cost) / highMargin[0].selling) * 100)}% margin and you have ${highMargin[0].stock} in stock.`);
  }

  if (inactive.length > 0) {
    suggestions.push(`${inactive.length} customers haven't ordered in a month. A quick WhatsApp message with a small offer could bring them back.`);
  }

  if (lowStock.length > 0) {
    suggestions.push(`Restock ${lowStock[0].name} soon — only ${lowStock[0].stock} left. Running out means lost sales.`);
  }

  const dayOfWeek = new Date().getDay();
  if (dayOfWeek === 6 || dayOfWeek === 0) {
    suggestions.push("Weekend traffic is usually higher. Consider running a small combo deal to increase average order value.");
  }

  // Social media marketing tips
  suggestions.push("🚀 Start an Instagram page for your business! Post 3-5 product photos weekly with trending hashtags. Organic reach can bring 20-40% more customers.");
  suggestions.push("📣 Try a Facebook/Instagram ad run with just ₹200-500/day targeting your local area (5-10km radius). Even small budgets can bring significant foot traffic!");
  suggestions.push("📸 Share customer testimonials and behind-the-scenes content on Instagram Stories. Authentic content builds trust and drives repeat purchases.");
  suggestions.push("🎯 Create a Google My Business listing if you haven't yet. It's free and helps local customers find you when they search online.");
  suggestions.push("📱 Start a WhatsApp Business account and share your catalog. Customers love the convenience of ordering via chat!");

  if (suggestions.length === 0) {
    suggestions.push("Your business is running smoothly! Consider starting organic marketing through Instagram and Facebook to grow further. 🚀");
  }

  return suggestions[Math.floor(Math.random() * suggestions.length)];
}

function generatePromoMessage(data) {
  const topProducts = data.products
    .filter(p => p.stock > 3)
    .sort((a, b) => ((b.selling - b.cost) / b.selling) - ((a.selling - a.cost) / a.selling))
    .slice(0, 2);

  if (topProducts.length === 0) return "Hello! 🙏 Visit us today for great deals on all products!";

  return `Hello! 🙏 Check out today's specials:\n🔥 ${topProducts[0].name} — just ${formatCurrency(topProducts[0].selling)}\n${topProducts[1] ? `⭐ ${topProducts[1].name} — only ${formatCurrency(topProducts[1].selling)}\n` : ''}Order now for quick delivery! 🚚`;
}
