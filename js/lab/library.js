import { registry, selectStrategy, getSelected, STATUS_LABELS } from './state.js';

export function renderStats() {
  const row = document.getElementById('labStatsRow');
  if (!row || !registry) return;

  const s = registry.strategies;
  const counts = {
    total: s.length,
    idea: s.filter(x => x.status === 'idea').length,
    backtested: s.filter(x => x.status === 'backtested').length,
    paper: s.filter(x => x.status === 'paper').length,
  };

  row.innerHTML = `
    <div class="lab-stat-card"><div class="lab-stat-label">Total Strategies</div><div class="lab-stat-value">${counts.total}</div><div class="lab-stat-sub">In library</div></div>
    <div class="lab-stat-card"><div class="lab-stat-label">Awaiting Rules</div><div class="lab-stat-value">${counts.idea}</div><div class="lab-stat-sub">Send your first strategy</div></div>
    <div class="lab-stat-card"><div class="lab-stat-label">Backtested</div><div class="lab-stat-value">${counts.backtested}</div><div class="lab-stat-sub">Historical validation</div></div>
    <div class="lab-stat-card"><div class="lab-stat-label">Paper Trading</div><div class="lab-stat-value">${counts.paper}</div><div class="lab-stat-sub">Live simulation</div></div>`;

  document.getElementById('strategyCount').textContent = `${counts.total} strategies`;
}

export function renderGrid(onSelect) {
  const grid = document.getElementById('strategyGrid');
  if (!grid || !registry) return;

  grid.innerHTML = registry.strategies.map(st => `
    <div class="strategy-card status-${st.status}${st.id === getSelected()?.id ? ' selected' : ''}" data-id="${st.id}">
      <div class="strategy-card-header">
        <div class="strategy-name">${st.name}</div>
        <span class="status-badge ${st.status}">${STATUS_LABELS[st.status] || st.status}</span>
      </div>
      <div class="strategy-meta">
        <span class="meta-chip">${st.pair}</span>
        <span class="meta-chip">${st.timeframe}</span>
      </div>
      <p class="strategy-desc">${st.description}</p>
      <div class="strategy-source">Source: ${st.source}</div>
    </div>`).join('');

  grid.querySelectorAll('.strategy-card').forEach(card => {
    card.addEventListener('click', () => {
      selectStrategy(card.dataset.id);
      renderGrid(onSelect);
      onSelect?.(getSelected());
    });
  });
}

export function renderDetail(strategy) {
  const panel = document.getElementById('strategyDetail');
  const title = document.getElementById('detailTitle');
  const statusEl = document.getElementById('detailStatus');
  if (!panel || !strategy) return;

  title.textContent = strategy.name;
  statusEl.className = `status-badge ${strategy.status}`;
  statusEl.textContent = STATUS_LABELS[strategy.status] || strategy.status;

  const rulesHtml = strategy.rules?.length
    ? `<ul class="rules-list">${strategy.rules.map(r => `<li>${r}</li>`).join('')}</ul>`
    : '<p class="empty-hint">No rules defined yet. Send entry/exit conditions and we will add them here.</p>';

  const bt = strategy.backtest;
  const metricsHtml = bt ? `
    <div class="detail-metrics">
      <div class="detail-metric"><div class="detail-metric-val ${bt.netPips >= 0 ? 'positive' : 'negative'}">${bt.netPips >= 0 ? '+' : ''}${bt.netPips}</div><div class="detail-metric-label">Net Pips (tuned)</div></div>
      <div class="detail-metric"><div class="detail-metric-val">${bt.winRate}%</div><div class="detail-metric-label">Win Rate</div></div>
      <div class="detail-metric"><div class="detail-metric-val negative">${bt.maxDrawdownPips}</div><div class="detail-metric-label">Max DD</div></div>
      <div class="detail-metric"><div class="detail-metric-val">${bt.profitFactor}</div><div class="detail-metric-label">Profit Factor</div></div>
    </div>
    ${bt.baseline ? `<p class="lab-intro" style="margin-top:12px">Baseline (no filters): ${bt.baseline.totalTrades} trades, ${bt.baseline.netPips} pips · Tuned filters reduce noise.</p>` : ''}` : '';

  const paper = strategy.paper;
  const paperHtml = paper ? `
    <div class="detail-block"><h4>Paper Trading</h4>
      <p>Started: ${paper.startedAt || '—'} · Trades: ${paper.trades || 0} · Virtual P&amp;L: <strong class="${(paper.pnlPips || 0) >= 0 ? 'positive' : 'negative'}">${paper.pnlPips >= 0 ? '+' : ''}${paper.pnlPips || 0} pips</strong></p>
    </div>` : '';

  panel.innerHTML = `
    <div class="detail-grid">
      <div class="detail-block"><h4>Rules</h4>${rulesHtml}</div>
      <div class="detail-block">
        <h4>Setup</h4>
        <p><strong>Pair:</strong> ${strategy.pair}<br>
        <strong>Timeframe:</strong> ${strategy.timeframe}<br>
        <strong>Source:</strong> ${strategy.source}<br>
        <strong>Tags:</strong> ${(strategy.tags || []).join(', ')}</p>
        ${paperHtml}
      </div>
    </div>
    ${metricsHtml}
    ${!bt ? '<p class="lab-intro" style="margin-top:16px">⏳ Backtest pending — send rules to run historical simulation.</p>' : ''}`;
}
