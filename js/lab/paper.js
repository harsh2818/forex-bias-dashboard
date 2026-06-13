import { registry } from './state.js';

export async function renderPaperTab() {
  let paperFile = null;
  try {
    const res = await fetch(`strategies/paper_trades.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) paperFile = await res.json();
  } catch { /* optional */ }

  const strategies = registry?.strategies?.filter(s => s.paper || s.status === 'paper') || [];
  const allTrades = [];

  strategies.forEach(s => {
    const p = s.paper || {};
    (p.openTrades || []).forEach(t => allTrades.push({ ...t, strategy: s.name }));
    (p.closedTrades || []).forEach(t => allTrades.push({ ...t, strategy: s.name }));
  });

  if (paperFile) {
    paperFile.openTrades?.forEach(t => allTrades.push({ ...t, strategy: 'XAUUSD SMC' }));
    paperFile.closedTrades?.forEach(t => {
      if (!allTrades.find(x => x.signalKey === t.signalKey && x.status === 'closed'))
        allTrades.push({ ...t, strategy: 'XAUUSD SMC' });
    });
  }

  const empty = document.getElementById('paperEmpty');
  const wrap = document.getElementById('paperTableWrap');
  const summary = document.getElementById('paperSummary');

  const open = allTrades.filter(t => t.status === 'open');
  const closed = allTrades.filter(t => t.status === 'closed');
  const pnl = closed.reduce((a, t) => a + (t.pnlPips || 0), 0);

  summary.innerHTML = `
    <div class="paper-stat"><div class="paper-stat-val">${open.length}</div><div class="paper-stat-label">Open paper trades</div></div>
    <div class="paper-stat"><div class="paper-stat-val">${closed.length}</div><div class="paper-stat-label">Closed trades</div></div>
    <div class="paper-stat"><div class="paper-stat-val ${pnl >= 0 ? 'positive' : 'negative'}">${pnl >= 0 ? '+' : ''}${pnl.toFixed(1)}</div><div class="paper-stat-label">Virtual P&amp;L (pips)</div></div>`;

  if (!allTrades.length) {
    empty?.classList.remove('hidden');
    wrap?.classList.add('hidden');
    return;
  }

  empty?.classList.add('hidden');
  wrap?.classList.remove('hidden');

  const uniq = [];
  const keys = new Set();
  allTrades.forEach(t => {
    const k = t.signalKey || `${t.openedAt}_${t.entry}`;
    if (!keys.has(k)) { keys.add(k); uniq.push(t); }
  });

  document.getElementById('paperTradesBody').innerHTML = uniq.map(t => `
    <tr>
      <td>${t.strategy || 'SMC'}</td>
      <td>${t.openedAt || '—'}</td>
      <td>${t.pair || 'XAUUSD'}</td>
      <td class="positive">${(t.dir || 'long').toUpperCase()}</td>
      <td>${t.entry}</td>
      <td>${t.sl}</td>
      <td>${t.tp}</td>
      <td><span class="status-badge ${t.status === 'open' ? 'paper' : 'backtested'}">${t.status}</span></td>
      <td class="${(t.pnlPips ?? t.unrealizedPips ?? 0) >= 0 ? 'positive' : 'negative'}">${
        t.pnlPips != null ? (t.pnlPips >= 0 ? '+' : '') + t.pnlPips
        : t.unrealizedPips != null ? (t.unrealizedPips >= 0 ? '+' : '') + t.unrealizedPips + ' (open)'
        : '—'}</td>
    </tr>`).join('');
}
