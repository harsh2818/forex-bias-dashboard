import { DB, chgClass, fmtChange } from './state.js';
import { createChart } from './charts.js';

export function renderOverview() {
  if (!DB) return;
  renderOverviewCards();
  renderStrengthGrid();
  renderBiasSnapshot();
  renderMacroQuickList();
  renderEvents();
  renderCOTOverviewChart();
  renderSentimentGauge();
}

function renderOverviewCards() {
  const m = DB.metrics;
  setText('dxyValue', m.dxy.value.toFixed(2));
  setChg('dxyChange', m.dxy.change, m.dxy.pct);
  setHtml('dxyWeekly', `Weekly: <span class="${chgClass(m.dxy.weekly)}">${m.dxy.weekly >= 0 ? '▲' : '▼'} ${m.dxy.weekly >= 0 ? '+' : ''}${m.dxy.weekly}%</span>`);

  setText('vixValue', m.vix.value.toFixed(2));
  setChg('vixChange', m.vix.change, m.vix.pct);
  const riskOn = m.riskSentiment >= 55;
  setHtml('vixSentiment', `Sentiment: <span class="${riskOn ? 'positive' : 'negative'}">${riskOn ? 'Risk-ON' : 'Risk-OFF'}</span>`);

  setText('goldValue', m.gold.value.toLocaleString(undefined, { maximumFractionDigits: 0 }));
  setChg('goldChange', m.gold.change, m.gold.pct, 1);

  setText('crudValue', m.crude.value.toFixed(2));
  setChg('crudChange', m.crude.change, m.crude.pct);
  setHtml('crudImpact', `Impact: <span class="${m.crude.change < 0 ? 'negative' : 'positive'}">${m.crude.change < 0 ? 'CAD bearish' : 'CAD supportive'}</span>`);

  setText('bondsValue', m.us10y.value.toFixed(2) + '%');
  setChg('bondsChange', m.us10y.change, m.us10y.pct, 2, false);
  setHtml('bondsImpact', `USD Impact: <span class="${chgClass(m.us10y.change)}">${m.us10y.change >= 0 ? 'Bullish' : 'Bearish'}</span>`);

  setText('fedRateValue', m.fedRate.toFixed(2) + '%');
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
function setHtml(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}
function setChg(id, change, pct, decimals = 2, showPct = true) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = 'card-change ' + chgClass(change);
  el.textContent = showPct ? fmtChange(change, pct, decimals) : `${change >= 0 ? '▲' : '▼'} ${change >= 0 ? '+' : ''}${change.toFixed(decimals)}`;
}

function renderStrengthGrid() {
  const grid = document.getElementById('strengthGrid');
  if (!grid) return;
  const items = Object.entries(DB.cot).map(([cur, d]) => ({ cur, strength: d.strength })).sort((a, b) => b.strength - a.strength);
  grid.innerHTML = items.map(item => {
    const cls = item.strength > 60 ? 'bull' : item.strength < 45 ? 'bear' : 'neutral';
    return `<div class="strength-row">
      <div class="strength-label">${item.cur}</div>
      <div class="strength-bar-bg"><div class="strength-bar ${cls}" style="width:${item.strength}%"></div></div>
      <div class="strength-val">${item.strength}</div>
    </div>`;
  }).join('');
}

function renderBiasSnapshot() {
  const snap = document.getElementById('biasSnapshot');
  if (!snap) return;
  snap.innerHTML = Object.entries(DB.bias).map(([cur, data]) => {
    const levels = {
      2: ['strong-bull', 'STRONG BULL'], 1: ['bull', 'BULLISH'], 0: ['neutral', 'NEUTRAL'],
      [-1]: ['bear', 'BEARISH'], [-2]: ['strong-bear', 'STRONG BEAR'],
    };
    const [cls, text] = levels[data.daily] ?? levels[0];
    return `<div class="bias-row"><span class="bias-pair">${cur}</span><span class="bias-chip ${cls}">${text}</span></div>`;
  }).join('');
}

function renderEvents() {
  const grid = document.getElementById('eventsGrid');
  if (!grid) return;
  grid.innerHTML = DB.events.map(ev => `
    <div class="event-card ${ev.impact}">
      <div class="event-time">${ev.day} — ${ev.time}</div>
      <div class="event-title">${ev.currency} ${ev.title}</div>
      <div class="event-meta">Prev: ${ev.prev} | Forecast: ${ev.forecast}</div>
      <div class="event-impact ${ev.impact}">${ev.impact} IMPACT</div>
    </div>`).join('');
}

function renderMacroQuickList() {
  const list = document.getElementById('macroQuickList');
  if (!list) return;
  list.innerHTML = DB.macroQuick.map(m => {
    const icon = m.dir === 'bull' ? '🟢' : m.dir === 'bear' ? '🔴' : '🟡';
    return `<div class="macro-item"><span>${m.label} <b>${m.value}</b></span><span class="macro-note">${icon} ${m.note}</span></div>`;
  }).join('');
}

function renderCOTOverviewChart() {
  const currencies = Object.keys(DB.cot);
  const nets = currencies.map(c => DB.cot[c].net);
  createChart('cotOverviewChart', 'bar', {
    labels: currencies,
    datasets: [{ label: 'Net Positions', data: nets,
      backgroundColor: nets.map(n => n > 0 ? 'rgba(34,197,94,0.6)' : 'rgba(239,68,68,0.6)'),
      borderColor: nets.map(n => n > 0 ? '#22c55e' : '#ef4444'), borderWidth: 1 }]
  }, { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
    scales: { y: { grid: { color: 'rgba(30,45,64,0.5)' } }, x: { grid: { display: false } } } });
}

function renderSentimentGauge() {
  const score = DB.metrics.riskSentiment;
  createChart('sentimentGauge', 'doughnut', {
    labels: ['Risk-Off', 'Risk-On'],
    datasets: [{ data: [100 - score, score],
      backgroundColor: ['rgba(30,45,64,0.5)', score > 60 ? '#22c55e' : score < 40 ? '#ef4444' : '#eab308'],
      borderWidth: 0, circumference: 180, rotation: 270 }]
  }, { responsive: false, cutout: '80%', plugins: { legend: { display: false }, tooltip: { enabled: false } } });
}
