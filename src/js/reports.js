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
        <button class="btn btn-primary" id="download-csv-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download CSV
        </button>
        <button class="btn btn-secondary" id="download-pdf-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
          Download PDF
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

/** Build complete report data as structured object */
function buildReportData(data) {
  const period = PERIODS[activePeriod];
  const today = new Date().toISOString().split('T')[0];
  const startDate = getDaysAgo(period.days);
  const sales = getSalesInRange(data, startDate, today);

  const totalRevenue = sales.reduce((s, v) => s + v.revenue, 0);
  const totalProfit = sales.reduce((s, v) => s + v.profit, 0);
  const totalOrders = sales.length;

  return { period, today, startDate, sales, totalRevenue, totalProfit, totalOrders };
}

/** Generate proper CSV content */
function generateCSV(data) {
  const report = buildReportData(data);

  const rows = [];
  rows.push(['OptiAssist AI - Business Report']);
  rows.push([`Period: ${report.period.label}`]);
  rows.push([`Generated: ${report.today}`]);
  rows.push([]);

  // Summary
  rows.push(['--- SUMMARY ---']);
  rows.push(['Metric', 'Value']);
  rows.push(['Total Revenue', report.totalRevenue]);
  rows.push(['Total Profit', report.totalProfit]);
  rows.push(['Total Orders', report.totalOrders]);
  rows.push(['Total Products', data.products.length]);
  rows.push(['Total Customers', data.customers.length]);
  rows.push([]);

  // Sales detail
  if (report.sales.length > 0) {
    rows.push(['--- SALES DETAIL ---']);
    rows.push(['Date', 'Product', 'Category', 'Qty', 'Revenue (₹)', 'Profit (₹)']);
    report.sales.forEach(s => {
      rows.push([s.date, s.productName, s.category, s.quantity, s.revenue, s.profit]);
    });
    rows.push([]);
  }

  // Inventory
  if (data.products.length > 0) {
    rows.push(['--- INVENTORY ---']);
    rows.push(['Product', 'Category', 'Stock', 'Cost (₹)', 'Selling (₹)', 'Margin %']);
    data.products.forEach(p => {
      const margin = p.selling > 0 ? Math.round(((p.selling - p.cost) / p.selling) * 100) : 0;
      rows.push([p.name, p.category, p.stock, p.cost, p.selling, margin + '%']);
    });
    rows.push([]);
  }

  // Customers
  if (data.customers.length > 0) {
    rows.push(['--- CUSTOMERS ---']);
    rows.push(['Name', 'Phone', 'Tag', 'Total Spent (₹)', 'Last Purchase']);
    data.customers.forEach(c => {
      rows.push([c.name, c.phone || 'N/A', c.tag || 'regular', c.totalSpent || 0, c.lastPurchase || 'N/A']);
    });
  }

  // Escape CSV values properly
  const csvContent = rows.map(row =>
    row.map(val => {
      const str = String(val ?? '');
      return str.includes(',') || str.includes('"') || str.includes('\n')
        ? `"${str.replace(/"/g, '""')}"`
        : str;
    }).join(',')
  ).join('\n');

  return csvContent;
}

/** Generate and download PDF report (uses browser print) */
function downloadPDF(data) {
  const report = buildReportData(data);

  // Build a printable HTML document
  const catMap = {};
  report.sales.forEach(s => {
    if (!catMap[s.category]) catMap[s.category] = { revenue: 0, quantity: 0 };
    catMap[s.category].revenue += s.revenue;
    catMap[s.category].quantity += s.quantity;
  });
  const topCategories = Object.entries(catMap).sort((a, b) => b[1].revenue - a[1].revenue);

  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>OptiAssist AI - Business Report</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', sans-serif; color: #1a1a2e; padding: 40px; line-height: 1.6; }
  h1 { font-size: 24px; margin-bottom: 4px; color: #6c63ff; }
  h2 { font-size: 16px; margin-top: 28px; margin-bottom: 12px; color: #333; border-bottom: 2px solid #6c63ff; padding-bottom: 4px; }
  .meta { color: #666; font-size: 13px; margin-bottom: 24px; }
  .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 16px 0; }
  .summary-card { background: #f8f9fa; border: 1px solid #e0e0e0; border-radius: 8px; padding: 16px; text-align: center; }
  .summary-card .label { font-size: 12px; color: #666; text-transform: uppercase; letter-spacing: 0.5px; }
  .summary-card .value { font-size: 22px; font-weight: 700; margin-top: 4px; }
  .summary-card .value.profit { color: #22c55e; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
  th { background: #f1f1f1; font-weight: 600; text-align: left; padding: 8px 12px; border: 1px solid #ddd; }
  td { padding: 8px 12px; border: 1px solid #ddd; }
  tr:nth-child(even) { background: #fafafa; }
  .footer { margin-top: 32px; text-align: center; color: #999; font-size: 11px; border-top: 1px solid #eee; padding-top: 12px; }
  @media print { body { padding: 20px; } .no-print { display: none; } }
</style></head><body>
  <h1>🚀 OptiAssist AI — Business Report</h1>
  <div class="meta">${report.period.label} &nbsp;|&nbsp; Generated: ${report.today}</div>

  <div class="summary-grid">
    <div class="summary-card"><div class="label">Revenue</div><div class="value">₹${report.totalRevenue.toLocaleString('en-IN')}</div></div>
    <div class="summary-card"><div class="label">Profit</div><div class="value profit">₹${report.totalProfit.toLocaleString('en-IN')}</div></div>
    <div class="summary-card"><div class="label">Orders</div><div class="value">${report.totalOrders}</div></div>
  </div>

  ${report.sales.length > 0 ? `
  <h2>Sales Detail</h2>
  <table>
    <tr><th>Date</th><th>Product</th><th>Category</th><th>Qty</th><th>Revenue</th><th>Profit</th></tr>
    ${report.sales.map(s => `<tr><td>${s.date}</td><td>${s.productName}</td><td>${s.category}</td><td>${s.quantity}</td><td>₹${s.revenue.toLocaleString('en-IN')}</td><td>₹${s.profit.toLocaleString('en-IN')}</td></tr>`).join('')}
  </table>` : '<p style="color:#888;margin-top:16px">No sales recorded in this period.</p>'}

  ${data.products.length > 0 ? `
  <h2>Inventory</h2>
  <table>
    <tr><th>Product</th><th>Category</th><th>Stock</th><th>Cost</th><th>Selling</th><th>Margin</th></tr>
    ${data.products.map(p => {
    const m = p.selling > 0 ? Math.round(((p.selling - p.cost) / p.selling) * 100) : 0;
    return `<tr><td>${p.name}</td><td>${p.category}</td><td>${p.stock}</td><td>₹${p.cost.toLocaleString('en-IN')}</td><td>₹${p.selling.toLocaleString('en-IN')}</td><td>${m}%</td></tr>`;
  }).join('')}
  </table>` : ''}

  ${topCategories.length > 0 ? `
  <h2>Category Breakdown</h2>
  <table>
    <tr><th>Category</th><th>Revenue</th><th>Qty Sold</th></tr>
    ${topCategories.map(([cat, d]) => `<tr><td>${cat}</td><td>₹${d.revenue.toLocaleString('en-IN')}</td><td>${d.quantity}</td></tr>`).join('')}
  </table>` : ''}

  ${data.customers.length > 0 ? `
  <h2>Customers</h2>
  <table>
    <tr><th>Name</th><th>Phone</th><th>Tag</th><th>Total Spent</th></tr>
    ${data.customers.map(c => `<tr><td>${c.name}</td><td>${c.phone || 'N/A'}</td><td>${c.tag || 'regular'}</td><td>₹${(c.totalSpent || 0).toLocaleString('en-IN')}</td></tr>`).join('')}
  </table>` : ''}

  <div class="footer">Generated by OptiAssist AI &nbsp;•&nbsp; ${report.today}</div>

  <script>window.onload = () => { window.print(); }</script>
</body></html>`;

  const printWindow = window.open('', '_blank', 'width=900,height=700');
  printWindow.document.write(html);
  printWindow.document.close();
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

  // CSV Download
  $('#download-csv-btn')?.addEventListener('click', () => {
    const csv = generateCSV(data);
    downloadFile(csv, `optiassist_report_${activePeriod}.csv`);
    showToast('CSV report downloaded!', 'success');
  });

  // PDF Download
  $('#download-pdf-btn')?.addEventListener('click', () => {
    downloadPDF(data);
    showToast('PDF report opened for printing!', 'success');
  });
}
