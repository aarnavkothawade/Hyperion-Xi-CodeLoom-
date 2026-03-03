/* =============================================
   OptiAssist AI — Reporting Section
============================================= */

import { $, $$, formatCurrency, downloadFile, showToast } from './utils.js';
import { loadData, getDaysAgo, getSalesInRange } from './data.js';
import { renderLineChart, renderBarChart } from './charts.js';

let activePeriod = '1m';

const PERIODS = {
    '1m': { label: 'Past Month', days: 30 },
    '3m': { label: '3 Months', days: 90 },
    '6m': { label: '6 Months', days: 180 },
    '1y': { label: '1 Year', days: 365 }
};

export function renderReports() {
    const data = loadData();
    const container = $('#reports-section');
    if (!container) return;

    container.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">📋 Reports</h2>
        <p class="section-subtitle">Understand your business growth</p>
      </div>
    </div>

    <div class="period-tabs">
      ${Object.entries(PERIODS).map(([key, val]) =>
        `<button class="period-tab ${key === activePeriod ? 'active' : ''}" data-period="${key}">${val.label}</button>`
    ).join('')}
    </div>

    <div id="reports-content"></div>

    <div class="download-section">
      <h3>📥 Download Your Reports</h3>
      <p>Get a complete summary of your business data.</p>
      <div class="download-btns">
        <button class="btn btn-primary" id="download-report-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download Full Report (CSV)
        </button>
      </div>
    </div>
  `;

    renderReportContent(data);
    setupReportEvents(data);
}

function renderReportContent(data) {
    const content = $('#reports-content');
    if (!content) return;

    const period = PERIODS[activePeriod];
    const today = new Date().toISOString().split('T')[0];
    const startDate = getDaysAgo(period.days);
    const sales = getSalesInRange(data, startDate, today);

    const totalRevenue = sales.reduce((s, v) => s + v.revenue, 0);
    const totalProfit = sales.reduce((s, v) => s + v.profit, 0);
    const totalOrders = sales.length;
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    // Category breakdown
    const catMap = {};
    sales.forEach(s => {
        if (!catMap[s.category]) catMap[s.category] = { revenue: 0, quantity: 0 };
        catMap[s.category].revenue += s.revenue;
        catMap[s.category].quantity += s.quantity;
    });
    const topCategories = Object.entries(catMap).sort((a, b) => b[1].revenue - a[1].revenue);

    // Inventory turnover
    const totalInventoryValue = data.products.reduce((s, p) => s + (p.stock * p.cost), 0);
    const totalCOGS = sales.reduce((s, v) => s + (v.costPrice * v.quantity), 0);
    const turnover = totalInventoryValue > 0 ? (totalCOGS / totalInventoryValue).toFixed(1) : 0;

    content.innerHTML = `
    <!-- Summary Cards -->
    <div class="card-grid card-grid-2" style="margin-bottom:var(--space-lg)">
      <div class="card">
        <div class="card-title">Total Earnings</div>
        <div class="card-value">${formatCurrency(totalRevenue)}</div>
        <div class="card-footer">Avg. order: ${formatCurrency(avgOrderValue)}</div>
      </div>
      <div class="card">
        <div class="card-title">Total Profit</div>
        <div class="card-value text-success">${formatCurrency(totalProfit)}</div>
        <div class="card-footer">Margin: ${totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0}%</div>
      </div>
    </div>

    <!-- Revenue Trend Chart -->
    <div class="card report-card">
      <h3>💰 Earning Trends</h3>
      <div class="report-chart" id="report-revenue-chart"></div>
    </div>

    <!-- Profit Trend Chart -->
    <div class="card report-card">
      <h3>📈 Profit Trends</h3>
      <div class="report-chart" id="report-profit-chart"></div>
    </div>

    <!-- Category Breakdown -->
    <div class="card report-card">
      <h3>📊 Category Breakdown</h3>
      <div class="report-summary">
        ${topCategories.slice(0, 4).map(([cat, d]) => `
          <div class="report-summary-item">
            <div class="label">${cat}</div>
            <div class="value">${formatCurrency(d.revenue)}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Business Metrics -->
    <div class="card-grid card-grid-2" style="margin-top:var(--space-md)">
      <div class="card">
        <div class="card-title">Stock Turnover</div>
        <div class="card-value">${turnover}x</div>
        <div class="card-footer">How fast stock is selling</div>
      </div>
      <div class="card">
        <div class="card-title">Customers</div>
        <div class="card-value">${data.customers.length}</div>
        <div class="card-footer">${data.customers.filter(c => c.tag === 'frequent').length} frequent buyers</div>
      </div>
    </div>
  `;

    // Render charts after DOM update
    setTimeout(() => renderReportCharts(sales, period.days), 100);
}

function renderReportCharts(sales, totalDays) {
    // Group sales by week or day
    const bucketSize = totalDays > 60 ? 7 : 1;
    const numBuckets = Math.ceil(totalDays / bucketSize);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const revenueData = [];
    const profitData = [];

    for (let i = numBuckets - 1; i >= 0; i--) {
        const end = getDaysAgo(i * bucketSize);
        const start = getDaysAgo((i + 1) * bucketSize - 1);
        const bucket = sales.filter(s => s.date >= start && s.date <= end);
        const rev = bucket.reduce((s, v) => s + v.revenue, 0);
        const prf = bucket.reduce((s, v) => s + v.profit, 0);

        const d = new Date(end);
        const label = bucketSize > 1
            ? `${d.getDate()} ${months[d.getMonth()]}`
            : `${d.getDate()}`;

        revenueData.push({ value: rev, label: i % Math.max(1, Math.floor(numBuckets / 6)) === 0 ? label : '' });
        profitData.push({ value: prf, label: i % Math.max(1, Math.floor(numBuckets / 6)) === 0 ? label : '' });
    }

    const revChart = document.getElementById('report-revenue-chart');
    const prfChart = document.getElementById('report-profit-chart');

    if (revChart) renderLineChart(revChart, revenueData);
    if (prfChart) renderLineChart(prfChart, profitData, { lineColor: 'var(--color-success)', fillColor: 'var(--color-success-bg)' });
}

function setupReportEvents(data) {
    // Period tabs
    $$('.period-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            activePeriod = tab.dataset.period;
            $$('.period-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderReportContent(data);
        });
    });

    // Download
    $('#download-report-btn')?.addEventListener('click', () => {
        const period = PERIODS[activePeriod];
        const today = new Date().toISOString().split('T')[0];
        const startDate = getDaysAgo(period.days);
        const sales = getSalesInRange(data, startDate, today);

        let csv = `OptiAssist AI — Business Report (${period.label})\n`;
        csv += `Generated: ${today}\n\n`;

        csv += 'Summary\n';
        csv += `Total Revenue,${sales.reduce((s, v) => s + v.revenue, 0)}\n`;
        csv += `Total Profit,${sales.reduce((s, v) => s + v.profit, 0)}\n`;
        csv += `Total Orders,${sales.length}\n`;
        csv += `Customers,${data.customers.length}\n\n`;

        csv += 'Sales Detail\n';
        csv += 'Date,Product,Category,Qty,Revenue,Profit\n';
        sales.forEach(s => {
            csv += `${s.date},"${s.productName}","${s.category}",${s.quantity},${s.revenue},${s.profit}\n`;
        });

        csv += '\nInventory\n';
        csv += 'Product,Category,Stock,Cost,Selling,Margin%\n';
        data.products.forEach(p => {
            const m = p.selling > 0 ? Math.round(((p.selling - p.cost) / p.selling) * 100) : 0;
            csv += `"${p.name}","${p.category}",${p.stock},${p.cost},${p.selling},${m}\n`;
        });

        downloadFile(csv, `optiassist_report_${activePeriod}.csv`);
        showToast('Report downloaded!', 'success');
    });
}
