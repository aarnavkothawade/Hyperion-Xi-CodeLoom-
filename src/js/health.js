/* =============================================
   OptiAssist AI — Business Health & Growth Trends
============================================= */

import { $, formatCurrency } from './utils.js';
import { loadData, getDaysAgo, getSalesInRange } from './data.js';
import { renderBarChart, renderLineChart } from './charts.js';

export function renderHealthSection() {
    const data = loadData();
    const container = $('#health-section');
    if (!container) return;

    // This week vs last week
    const today = new Date().toISOString().split('T')[0];
    const thisWeekStart = getDaysAgo(6);
    const lastWeekStart = getDaysAgo(13);
    const lastWeekEnd = getDaysAgo(7);

    const thisWeekSales = getSalesInRange(data, thisWeekStart, today);
    const lastWeekSales = getSalesInRange(data, lastWeekStart, lastWeekEnd);

    const thisRevenue = thisWeekSales.reduce((s, v) => s + v.revenue, 0);
    const lastRevenue = lastWeekSales.reduce((s, v) => s + v.revenue, 0);
    const revenueChange = lastRevenue > 0 ? Math.round(((thisRevenue - lastRevenue) / lastRevenue) * 100) : 0;

    // Top category this week
    const catMap = {};
    thisWeekSales.forEach(s => {
        catMap[s.category] = (catMap[s.category] || 0) + s.revenue;
    });
    const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];

    // Slow-moving items (haven't sold this week)
    const soldIds = new Set(thisWeekSales.map(s => s.productId));
    const slowMoving = data.products.filter(p => !soldIds.has(p.id));

    // New customers (last purchase within 7 days)
    const newCustomers = data.customers.filter(c => c.lastPurchase >= thisWeekStart);

    container.innerHTML = `
    <div class="comparison-header">
      <h3>📊 Business Health</h3>
      <span class="vs-badge">This Week vs Last Week</span>
    </div>

    <div class="card-grid card-grid-2" style="margin-bottom:var(--space-lg)">
      <div class="card">
        <div class="card-title">Revenue Change</div>
        <div class="card-value ${revenueChange >= 0 ? 'text-success' : 'text-danger'}">
          ${revenueChange >= 0 ? '+' : ''}${revenueChange}%
        </div>
        <div style="margin-top:var(--space-xs);font-size:var(--font-size-xs);color:var(--text-tertiary)">
          ${formatCurrency(thisRevenue)} vs ${formatCurrency(lastRevenue)}
        </div>
      </div>
      <div class="card">
        <div class="card-title">Top Category</div>
        <div class="card-value" style="font-size:var(--font-size-lg)">${topCat ? topCat[0] : '—'}</div>
        <div style="margin-top:var(--space-xs);font-size:var(--font-size-xs);color:var(--text-tertiary)">
          ${topCat ? formatCurrency(topCat[1]) + ' this week' : 'No sales yet'}
        </div>
      </div>
    </div>

    <div class="card-grid card-grid-2" style="margin-bottom:var(--space-lg)">
      <div class="card">
        <div class="card-title">Slow-Moving Items</div>
        <div class="card-value" style="font-size:var(--font-size-lg)">${slowMoving.length}</div>
        <div style="margin-top:var(--space-sm);font-size:var(--font-size-xs);color:var(--text-tertiary)">
          ${slowMoving.slice(0, 2).map(p => p.name).join(', ') || 'All items selling!'}
        </div>
      </div>
      <div class="card">
        <div class="card-title">Active Customers</div>
        <div class="card-value" style="font-size:var(--font-size-lg)">${newCustomers.length}</div>
        <div style="margin-top:var(--space-xs);font-size:var(--font-size-xs);color:var(--text-tertiary)">
          Purchased this week
        </div>
      </div>
    </div>

    <!-- Revenue Trend Chart -->
    <div class="card" style="margin-bottom:var(--space-md)">
      <div class="card-title">Revenue Trend (Last 7 Days)</div>
      <div class="chart-container" id="health-revenue-chart"></div>
    </div>
  `;

    // Render revenue chart
    const chartData = [];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
        const dateStr = getDaysAgo(i);
        const daySales = data.sales.filter(s => s.date === dateStr);
        const rev = daySales.reduce((s, v) => s + v.revenue, 0);
        const d = new Date(dateStr);
        chartData.push({ value: rev, label: days[d.getDay()] });
    }

    setTimeout(() => {
        const chartEl = document.getElementById('health-revenue-chart');
        if (chartEl) renderBarChart(chartEl, chartData);
    }, 100);
}
