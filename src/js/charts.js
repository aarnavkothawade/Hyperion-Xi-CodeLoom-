/* =============================================
   OptiAssist AI — Lightweight SVG Charts
============================================= */

/** Render a mini bar chart into a container */
export function renderBarChart(container, data, options = {}) {
    const { height = 140, barColor = 'var(--chart-bar)', barSecondary = 'var(--chart-bar-secondary)', labels = true } = options;

    if (!data || data.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No data yet</p></div>';
        return;
    }

    const maxVal = Math.max(...data.map(d => d.value), 1);
    const barWidth = Math.min(32, Math.floor((container.clientWidth || 300) / data.length) - 6);
    const chartWidth = data.length * (barWidth + 6);

    let svg = `<svg width="100%" height="${height}" viewBox="0 0 ${chartWidth} ${height}" preserveAspectRatio="xMidYEnd meet">`;

    const barAreaHeight = labels ? height - 24 : height - 4;

    data.forEach((d, i) => {
        const barH = Math.max(2, (d.value / maxVal) * (barAreaHeight - 10));
        const x = i * (barWidth + 6) + 3;
        const y = barAreaHeight - barH;

        // Background bar
        svg += `<rect x="${x}" y="4" width="${barWidth}" height="${barAreaHeight - 4}" rx="4" fill="${barSecondary}" opacity="0.4"/>`;

        // Value bar
        svg += `<rect x="${x}" y="${y}" width="${barWidth}" height="${barH}" rx="4" fill="${d.color || barColor}" opacity="0.85">
      <animate attributeName="height" from="0" to="${barH}" dur="0.5s" fill="freeze"/>
      <animate attributeName="y" from="${barAreaHeight}" to="${y}" dur="0.5s" fill="freeze"/>
    </rect>`;

        // Label
        if (labels && d.label) {
            svg += `<text x="${x + barWidth / 2}" y="${height - 4}" text-anchor="middle" font-size="9" fill="var(--text-tertiary)" font-family="var(--font-family)">${d.label}</text>`;
        }
    });

    svg += '</svg>';
    container.innerHTML = svg;
}

/** Render a mini line chart into a container */
export function renderLineChart(container, data, options = {}) {
    const { height = 140, lineColor = 'var(--chart-line)', fillColor = 'var(--chart-fill)', showDots = true } = options;

    if (!data || data.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No data yet</p></div>';
        return;
    }

    const padding = 8;
    const chartWidth = container.clientWidth || 300;
    const maxVal = Math.max(...data.map(d => d.value), 1);
    const minVal = 0;
    const range = maxVal - minVal || 1;

    const points = data.map((d, i) => ({
        x: padding + (i / Math.max(data.length - 1, 1)) * (chartWidth - padding * 2),
        y: padding + (1 - (d.value - minVal) / range) * (height - padding * 2 - 20)
    }));

    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaD = pathD + ` L ${points[points.length - 1].x} ${height - 20} L ${points[0].x} ${height - 20} Z`;

    let svg = `<svg width="100%" height="${height}" viewBox="0 0 ${chartWidth} ${height}">`;

    // Fill area
    svg += `<path d="${areaD}" fill="${fillColor}" opacity="0.5">
    <animate attributeName="opacity" from="0" to="0.5" dur="0.6s" fill="freeze"/>
  </path>`;

    // Line
    svg += `<path d="${pathD}" fill="none" stroke="${lineColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <animate attributeName="stroke-dashoffset" from="1000" to="0" dur="0.8s" fill="freeze"/>
  </path>`;

    // Dots
    if (showDots) {
        points.forEach((p, i) => {
            svg += `<circle cx="${p.x}" cy="${p.y}" r="3.5" fill="${lineColor}" opacity="0.9">
        <animate attributeName="r" from="0" to="3.5" dur="0.4s" begin="${0.1 * i}s" fill="freeze"/>
      </circle>`;
        });
    }

    // Labels
    data.forEach((d, i) => {
        if (d.label && (i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 5) === 0)) {
            svg += `<text x="${points[i].x}" y="${height - 4}" text-anchor="middle" font-size="9" fill="var(--text-tertiary)" font-family="var(--font-family)">${d.label}</text>`;
        }
    });

    svg += '</svg>';
    container.innerHTML = svg;
}

/** Render a donut/ring chart */
export function renderDonutChart(container, value, total, options = {}) {
    const { size = 80, strokeWidth = 8, color = 'var(--accent-primary)', label = '' } = options;

    const pct = total > 0 ? (value / total) * 100 : 0;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (pct / 100) * circumference;
    const center = size / 2;

    const svg = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="var(--border-color)" stroke-width="${strokeWidth}"/>
      <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${color}" stroke-width="${strokeWidth}"
        stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" stroke-linecap="round"
        transform="rotate(-90 ${center} ${center})"
        style="transition: stroke-dashoffset 0.6s ease">
      </circle>
      <text x="${center}" y="${center}" text-anchor="middle" dominant-baseline="central"
        font-size="14" font-weight="700" fill="var(--text-primary)" font-family="var(--font-family)">
        ${Math.round(pct)}%
      </text>
    </svg>
    ${label ? `<span style="font-size:11px;color:var(--text-tertiary);margin-top:4px;display:block;text-align:center">${label}</span>` : ''}
  `;

    container.innerHTML = svg;
}
