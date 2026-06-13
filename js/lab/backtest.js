import { registry, charts } from './state.js';
import { loadBacktestResult } from './api.js';

Chart.defaults.color = '#94a3b8';
Chart.defaults.font.family = 'Inter';

function createChart(id, type, data, options) {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart(ctx, { type, data, options });
}

function renderComparison(comp) {
  const el = document.getElementById('compareTable');
  if (!el || !comp?.baseline || !comp?.tuned) {
    el && (el.innerHTML = '');
    return;
  }
  const b = comp.baseline;
  const t = comp.tuned;
  const row = (label, bv, tv, cls = '') =>
    `<tr><td class="row-label">${label}</td><td class="${cls}">${bv}</td><td class="${cls}">${tv}</td></tr>`;
  el.innerHTML = `<table class="compare-table">
    <thead><tr><th>Metric</th><th>Baseline</th><th>Tuned (Paper)</th></tr></thead>
    <tbody>
      ${row('Trades', b.totalTrades, t.totalTrades)}
      ${row('Win Rate', b.winRate + '%', t.winRate + '%')}
      ${row('Net Pips', b.netPips, t.netPips, (t.netPips || 0) >= 0 ? 'positive' : 'negative')}
      ${row('Profit Factor', b.profitFactor, t.profitFactor)}
      ${row('Max Drawdown', b.maxDrawdownPips, t.maxDrawdownPips, 'negative')}
    </tbody>
  </table>`;
}

export async function renderBacktestTab() {
  let fileData = null;
  for (const s of registry?.strategies || []) {
    const file = await loadBacktestResult(s.id);
    if (file?.summary) {
      fileData = file;
      s.backtest = { ...file.summary, trades: file.summary.trades, monthlyReturns: file.summary.monthlyReturns };
    }
  }

  const hasData = registry?.strategies?.some(s => s.backtest?.equity?.length);
  const empty = document.getElementById('backtestEmpty');
  const dash = document.getElementById('backtestDashboard');

  if (!hasData) {
    empty?.classList.remove('hidden');
    dash?.classList.add('hidden');
    return;
  }

  empty?.classList.add('hidden');
  dash?.classList.remove('hidden');

  renderComparison(fileData?.comparison);

  const active = registry.strategies.find(s => s.id === 'smc-sweep-bos-fvg-fib') || registry.strategies[0];
  const summary = active?.backtest || {};

  document.getElementById('backtestMetrics').innerHTML = [
    { label: 'Mode', val: 'Tuned · Paper', cls: '' },
    { label: 'Trades', val: summary.totalTrades ?? '—', cls: '' },
    { label: 'Win Rate', val: `${summary.winRate ?? '—'}%`, cls: '' },
    { label: 'Net Pips', val: summary.netPips ?? '—', cls: (summary.netPips || 0) >= 0 ? 'positive' : 'negative' },
    { label: 'Profit Factor', val: summary.profitFactor ?? '—', cls: '' },
    { label: 'Max DD', val: summary.maxDrawdownPips ?? '—', cls: 'negative' },
  ].map(m => `<div class="bt-metric"><div class="bt-metric-val ${m.cls}">${m.val}</div><div class="bt-metric-label">${m.label}</div></div>`).join('');

  const equity = summary.equity || [];
  createChart('equityChart', 'line', {
    labels: equity.map((_, i) => i + 1),
    datasets: [{ label: 'Equity (pips)', data: equity, borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.1)', fill: true, tension: 0.2, pointRadius: 0 }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });

  const monthly = summary.monthlyReturns || [];
  createChart('monthlyChart', 'bar', {
    labels: monthly.map(m => m.month),
    datasets: [{ label: 'Pips', data: monthly.map(m => m.pips), backgroundColor: monthly.map(m => m.pips >= 0 ? 'rgba(34,197,94,0.6)' : 'rgba(239,68,68,0.6)') }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });

  const trades = summary.trades || [];
  document.getElementById('backtestTradesBody').innerHTML = trades.length
    ? trades.map((t, i) => `<tr>
        <td>${i + 1}</td><td>${t.date}</td><td class="positive">${t.dir.toUpperCase()}</td>
        <td>${t.entry}</td><td>${t.exit}</td><td>${t.sl}</td><td>${t.tp}</td>
        <td class="${t.pips >= 0 ? 'positive' : 'negative'}">${t.pips >= 0 ? '+' : ''}${t.pips}</td>
        <td>${t.result}</td></tr>`).join('')
    : '<tr><td colspan="9" class="empty-state">No trades yet.</td></tr>';
}
