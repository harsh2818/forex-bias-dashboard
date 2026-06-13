import { DB } from './state.js';
import { createChart, chartLabels } from './charts.js';

export function renderIntermarket() {
  if (!DB?.intermarket) return;
  const im = DB.intermarket;
  const labels = chartLabels(30);

  dualLine('goldUsdChart', labels, im.goldUsd?.gold, im.goldUsd?.dxy, 'Gold', 'DXY');
  dualLine('spxJpyChart', labels, im.spxJpy?.spx, im.spxJpy?.usdjpy, 'S&P 500', 'USD/JPY');
  dualLine('oilCadChart', labels, im.oilCad?.crude, im.oilCad?.usdcad, 'WTI Oil', 'USD/CAD');
  dualLine('bondsChart', labels, im.bonds?.us10y, im.bonds?.tnx_proxy, 'US 10Y', 'EU proxy');

  renderCorrelationMatrix(im.correlations || []);
}

function dualLine(id, labels, a, b, labelA, labelB) {
  if (!a?.length || !b?.length) return;
  const n = Math.min(a.length, b.length, labels.length);
  createChart(id, 'line', {
    labels: labels.slice(-n),
    datasets: [
      { label: labelA, data: a.slice(-n), borderColor: '#fbbf24', yAxisID: 'y', tension: 0.2, pointRadius: 0 },
      { label: labelB, data: b.slice(-n), borderColor: '#3b82f6', yAxisID: 'y1', tension: 0.2, pointRadius: 0 },
    ]
  }, {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } },
    scales: { y: { position: 'left' }, y1: { position: 'right', grid: { drawOnChartArea: false } } }
  });
}

function renderCorrelationMatrix(rows) {
  const el = document.getElementById('correlationMatrix');
  if (!el) return;
  if (!rows.length) {
    el.innerHTML = '<div class="empty-state">Insufficient price history for correlations.</div>';
    return;
  }
  const fmt = v => `<td class="${v > 0.3 ? 'positive' : v < -0.3 ? 'negative' : ''}">${v >= 0 ? '+' : ''}${v.toFixed(2)}</td>`;
  el.innerHTML = `<table class="data-table correlation-table">
    <thead><tr><th>Pair</th><th>DXY</th><th>Gold</th><th>Oil</th><th>SPX</th></tr></thead>
    <tbody>${rows.map(r => `<tr><td><strong>${r.pair}</strong></td>${fmt(r.dxy)}${fmt(r.gold)}${fmt(r.oil)}${fmt(r.spx)}</tr>`).join('')}</tbody>
  </table>`;
}
