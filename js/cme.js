import { DB } from './state.js';
import { createChart } from './charts.js';

export function renderCME() {
  renderCMECards();
  renderOptionsGrid();
  renderResources();
  initCMECharts();
}

function renderCMECards() {
  const r = document.getElementById('cmeCards');
  if (!r || !DB) return;
  r.innerHTML = DB.cme.map(c => `
    <div class="cme-card">
      <div class="cme-pair">${c.pair} Futures</div>
      <div class="cme-oi-val">${c.oi.toLocaleString()}</div>
      <div class="cme-oi">OI Chg: <span class="${c.oiChg > 0 ? 'positive' : 'negative'}">${c.oiChg > 0 ? '+' : ''}${c.oiChg.toLocaleString()}</span></div>
    </div>`).join('');
}

function renderOptionsGrid() {
  const g = document.getElementById('optionsGrid');
  if (!g || !DB) return;
  g.innerHTML = DB.cme.map(c => {
    const sig = c.pcr > 1.1 ? 'Bearish (Puts > Calls)' : c.pcr < 0.9 ? 'Bullish (Calls > Puts)' : 'Neutral';
    const cls = c.pcr > 1.1 ? 'negative' : c.pcr < 0.9 ? 'positive' : 'neutral';
    return `<div class="option-card">
      <div class="option-pair">${c.pair}</div>
      <div class="option-pcr">${c.pcr.toFixed(2)} <span class="option-label">P/C Ratio</span></div>
      <div class="option-label">Spot ref: <strong>${c.maxPain || '—'}</strong></div>
      <div class="option-signal ${cls}">${sig}</div>
    </div>`;
  }).join('');
}

function renderResources() {
  const g = document.getElementById('cmeResources');
  if (!g || !DB) return;
  g.innerHTML = DB.cmeResources.map(r => `
    <a href="${r.url}" target="_blank" rel="noopener" class="resource-link">
      <div class="resource-card"><div class="resource-name">${r.name} ↗</div><div class="resource-desc">${r.desc}</div></div>
    </a>`).join('');
}

export function initCMECharts() {
  if (!DB) return;
  createChart('cmeOIChart', 'bar', {
    labels: DB.cme.map(c => c.pair),
    datasets: [{ label: 'Open Interest', data: DB.cme.map(c => c.oi), backgroundColor: '#a855f7' }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });

  createChart('cmeVolumeChart', 'bar', {
    labels: DB.cme.map(c => c.pair),
    datasets: [{ label: 'Volume (est.)', data: DB.cme.map(c => c.vol), backgroundColor: '#3b82f6' }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });

  createChart('putCallChart', 'bar', {
    labels: DB.cme.map(c => c.pair),
    datasets: [{ label: 'P/C Ratio', data: DB.cme.map(c => c.pcr),
      backgroundColor: DB.cme.map(c => c.pcr > 1 ? 'rgba(239,68,68,0.6)' : 'rgba(34,197,94,0.6)') }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });

  createChart('optionLevelsChart', 'line', {
    labels: DB.cme.map(c => c.pair),
    datasets: [{ label: 'Spot Reference', data: DB.cme.map(c => c.maxPain), borderColor: '#f97316', pointRadius: 5, tension: 0.2 }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });
}
