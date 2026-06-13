import { DB } from './state.js';
import { createChart } from './charts.js';

export function renderMacro() {
  renderCBGrid();
  renderGeoGrid();
  initMacroCharts();
  const badge = document.getElementById('macroBadge');
  if (badge && DB?.meta?.generatedAt) {
    badge.textContent = 'Updated ' + new Date(DB.meta.generatedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  }
}

function renderCBGrid() {
  const grid = document.getElementById('cbGrid');
  if (!grid || !DB) return;
  grid.innerHTML = DB.centralBanks.map(cb => `
    <div class="cb-card" style="border-top-color:${cb.color}">
      <div class="cb-bank">${cb.bank}</div>
      <div class="cb-currency">${cb.currency}</div>
      <div class="cb-rate">${cb.rate.toFixed(2)}%</div>
      <div class="cb-stance ${cb.stance}">${cb.stance}</div>
      <div class="cb-next">Next: ${cb.next}</div>
    </div>`).join('');
}

function renderGeoGrid() {
  const grid = document.getElementById('geoGrid');
  if (!grid || !DB) return;
  grid.innerHTML = DB.geopolitical.map(g => `
    <div class="geo-card ${g.risk}">
      <div class="geo-title">${g.title}</div>
      <div class="geo-desc">${g.desc}</div>
      <div class="geo-impact">Impact: ${g.impact}</div>
    </div>`).join('');
}

export function initMacroCharts() {
  if (!DB) return;
  const labels = DB.centralBanks.map(cb => cb.currency);
  const usdRate = DB.centralBanks.find(cb => cb.currency === 'USD')?.rate || 5.25;
  const diffs = DB.centralBanks.map(cb => cb.rate - usdRate);

  createChart('rateDiffChart', 'bar', {
    labels, datasets: [{ label: 'Rate vs USD (%)', data: diffs,
      backgroundColor: diffs.map(d => d >= 0 ? 'rgba(34,197,94,0.6)' : 'rgba(239,68,68,0.6)') }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });

  createChart('inflationChart', 'bar', {
    labels, datasets: [{ label: 'CPI YoY (%)', data: DB.centralBanks.map(cb => cb.inflation), backgroundColor: 'rgba(239,68,68,0.6)' }]
  }, { responsive: true, maintainAspectRatio: false });

  createChart('gdpChart', 'bar', {
    labels, datasets: [{ label: 'GDP QoQ (%)', data: DB.centralBanks.map(cb => cb.gdp), backgroundColor: 'rgba(34,197,94,0.6)' }]
  }, { responsive: true, maintainAspectRatio: false });

  createChart('unemploymentChart', 'bar', {
    labels, datasets: [{ label: 'Unemployment (%)', data: DB.centralBanks.map(cb => cb.unemployment), backgroundColor: 'rgba(234,179,8,0.6)' }]
  }, { responsive: true, maintainAspectRatio: false });
}
