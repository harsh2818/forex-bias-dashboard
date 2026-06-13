import { DB, biasChip } from './state.js';
import { createChart } from './charts.js';

export function renderBias() {
  renderBiasTable();
  initBiasCharts();
}

function renderBiasTable() {
  if (!DB) return;
  const el = document.getElementById('biasUpdateTime');
  if (el && DB.meta) el.textContent = new Date(DB.meta.generatedAt).toUTCString();

  const b = document.getElementById('biasTableBody');
  if (!b) return;

  b.innerHTML = Object.entries(DB.bias).map(([cur, data]) => {
    const total = data.daily + data.weekly + data.shortTerm + data.longTerm;
    const ov = total > 4 ? 2 : total > 1 ? 1 : total < -4 ? -2 : total < -1 ? -1 : 0;
    return `<tr>
      <td><strong>${cur}</strong></td>
      <td>${biasChip(data.daily)}</td>
      <td>${biasChip(data.weekly)}</td>
      <td>${biasChip(data.shortTerm)}</td>
      <td>${biasChip(data.longTerm)}</td>
      <td><strong>${String(data.cotSignal).toUpperCase()}</strong></td>
      <td>${data.macroScore}/10</td>
      <td>${biasChip(ov)}</td>
      <td class="drivers-cell">${data.drivers.join(' • ')}</td>
    </tr>`;
  }).join('');
}

export function initBiasCharts() {
  if (!DB) return;
  const labels = Object.keys(DB.bias);
  const scores = labels.map(c => DB.bias[c].macroScore);

  createChart('biasRadarChart', 'radar', {
    labels, datasets: [{ label: 'Macro Score', data: scores, backgroundColor: 'rgba(59,130,246,0.2)', borderColor: '#3b82f6', pointBackgroundColor: '#3b82f6' }]
  }, { responsive: true, maintainAspectRatio: false,
    scales: { r: { grid: { color: 'rgba(30,45,64,0.5)' }, angleLines: { color: 'rgba(30,45,64,0.5)' }, ticks: { backdropColor: 'transparent' } } } });

  const overall = labels.map(c => {
    const d = DB.bias[c];
    return d.daily + d.weekly + d.shortTerm + d.longTerm;
  });
  createChart('confluenceChart', 'bar', {
    labels, datasets: [{ label: 'Confluence', data: overall, backgroundColor: overall.map(v => v > 0 ? '#22c55e' : v < 0 ? '#ef4444' : '#eab308') }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });
}
