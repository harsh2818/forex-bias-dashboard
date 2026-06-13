import { DB, biasChip } from './state.js';
import { createChart } from './charts.js';

export function renderCOT() {
  renderCOTTable();
  renderCOTDetail();
  const badge = document.getElementById('cotReportBadge');
  if (badge && DB?.meta) badge.textContent = `CFTC Week Ending ${DB.meta.cotReportDate}`;
}

export function renderCOTTable() {
  const tbody = document.getElementById('cotTableBody');
  if (!tbody || !DB) return;
  tbody.innerHTML = Object.entries(DB.cot).map(([cur, data]) => {
    const chgCls = data.chg > 0 ? 'positive' : 'negative';
    const sigCls = data.signal.includes('bull') ? 'strong-bull' : data.signal.includes('bear') ? 'strong-bear' : 'neutral';
    return `<tr>
      <td><strong>${cur}</strong></td>
      <td>${data.net.toLocaleString()}</td>
      <td class="${chgCls}">${data.chg > 0 ? '+' : ''}${data.chg.toLocaleString()}</td>
      <td>${data.assetMgr.toLocaleString()}</td>
      <td>${data.comm.toLocaleString()}</td>
      <td>${data.cotIndex}</td>
      <td><span class="bias-chip ${sigCls}">${data.signal.toUpperCase()}</span></td>
      <td><div class="inline-strength"><div class="inline-strength-fill" style="width:${data.strength}%"></div></div>${data.strength}</td>
    </tr>`;
  }).join('');
}

export function renderCOTDetail() {
  if (!DB) return;
  const cur = document.getElementById('cotPairSelect')?.value || 'EUR';
  const d = DB.cot[cur];
  const hist = DB.cotHistory[cur] || DB.cotHistory.EUR || [];
  if (!d) return;

  document.getElementById('cotCards').innerHTML = `
    <div class="cot-card"><div class="cot-card-title">Leverage Funds Net</div>
      <div class="cot-card-value" style="color:${d.net > 0 ? 'var(--green)' : 'var(--red)'}">${d.net.toLocaleString()}</div>
      <div class="cot-card-change ${d.chg > 0 ? 'positive' : 'negative'}">${d.chg > 0 ? '▲ +' : '▼ '}${d.chg.toLocaleString()} vs last week</div></div>
    <div class="cot-card"><div class="cot-card-title">Asset Managers Net</div>
      <div class="cot-card-value">${d.assetMgr.toLocaleString()}</div><div class="cot-card-change">Real money flow</div></div>
    <div class="cot-card"><div class="cot-card-title">Dealers Net</div>
      <div class="cot-card-value">${d.comm.toLocaleString()}</div><div class="cot-card-change">Institutional hedgers</div></div>`;

  let interp = '';
  if (d.net > 0 && d.chg > 0) interp = 'Leverage funds are <strong>Net Long</strong> and added — <strong>bullish continuation</strong>.';
  else if (d.net < 0 && d.chg < 0) interp = 'Leverage funds are <strong>Net Short</strong> and added — <strong>bearish continuation</strong>.';
  else if (d.net > 0 && d.chg < 0) interp = 'Net long but reducing — <strong>potential long unwinding</strong>.';
  else if (d.net < 0 && d.chg > 0) interp = 'Net short but covering — <strong>potential short squeeze setup</strong>.';
  else interp = 'Positioning is <strong>mixed</strong> — wait for clearer COT trend.';

  if (d.cotIndex >= 80) interp += '<br><br>⚠️ <strong>Extreme:</strong> COT Index ≥80 — crowded long, reversal risk elevated.';
  if (d.cotIndex <= 20) interp += '<br><br>⚠️ <strong>Extreme:</strong> COT Index ≤20 — crowded short, squeeze risk elevated.';
  document.getElementById('cotInterpretation').innerHTML = interp;

  createChart('cotDetailChart', 'line', {
    labels: DB.cotHistory.labels,
    datasets: [{ label: 'Lev Funds Net', data: hist, borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.1)', fill: true, tension: 0.4 }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });

  const indexData = hist.map((_, i, arr) => {
    const slice = arr.slice(0, i + 1);
    const below = slice.filter(v => v < arr[i]).length;
    return Math.round(100 * below / slice.length);
  });

  createChart('cotIndexChart', 'line', {
    labels: DB.cotHistory.labels,
    datasets: [{ label: 'COT Index', data: indexData, borderColor: '#a855f7', borderDash: [5, 5], tension: 0.1 }]
  }, { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } });
}

window.renderCOTDetail = renderCOTDetail;
