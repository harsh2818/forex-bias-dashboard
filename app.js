// =============================================
// app.js — Main Dashboard Logic & Rendering
// =============================================

// Globals
let charts = {};

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  initClock();
  initMarketStatus();
  renderOverviewCards();
  renderStrengthGrid();
  renderBiasSnapshot();
  renderMacroQuickList();
  renderEvents();
  renderCOTOverviewChart();
  renderSentimentGauge();
  
  // Other tabs init
  renderCOTTable();
  renderCBGrid();
  renderGeoGrid();
  renderCMECards();
  renderOptionsGrid();
  renderResources();
  renderBiasTable();
  renderPairRecs('daily'); // default
  renderPairMatrix();
  
  // Render charts for default tab
  setTimeout(() => {
    initMacroCharts();
    initCMECharts();
    initBiasCharts();
    initIntermarketCharts();
  }, 500);

  // Initial COT detail render
  renderCOTDetail();
});

// ===== NAVIGATION & TABS =====
function showTab(tabId, btn) {
  // Hide all tabs
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  // Show selected tab
  document.getElementById('tab-' + tabId).classList.add('active');
  
  // Update buttons
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  btn.classList.add('active');
}

function showTFTab(tf, btn) {
  document.querySelectorAll('.tf-tab').forEach(el => el.classList.remove('active'));
  btn.classList.add('active');
  renderPairRecs(tf);
}

// ===== TOP NAV & STATUS =====
function initClock() {
  const timeEl = document.getElementById('liveTime');
  setInterval(() => {
    const now = new Date();
    timeEl.innerText = now.toUTCString();
    updateSessionBadges(now.getUTCHours());
  }, 1000);
}

function updateSessionBadges(utcHour) {
  const syd = document.getElementById('sydneyBadge');
  const tyo = document.getElementById('tokyoBadge');
  const lon = document.getElementById('londonBadge');
  const nyc = document.getElementById('newYorkBadge');
  
  syd.className = 'session-badge' + ((utcHour >= 22 || utcHour < 7) ? ' active' : '');
  tyo.className = 'session-badge' + ((utcHour >= 0 && utcHour < 9) ? ' active' : '');
  lon.className = 'session-badge' + ((utcHour >= 8 && utcHour < 16) ? ' active' : '');
  nyc.className = 'session-badge' + ((utcHour >= 13 && utcHour < 22) ? ' active' : '');
}

function initMarketStatus() {
  const d = new Date();
  const day = d.getUTCDay();
  const dot = document.getElementById('marketDot');
  const status = document.getElementById('marketStatus');
  
  if (day === 6 || (day === 0 && d.getUTCHours() < 21) || (day === 5 && d.getUTCHours() >= 21)) {
    dot.className = 'status-dot closed';
    status.innerText = 'MARKET CLOSED';
  } else {
    dot.className = 'status-dot';
    status.innerText = 'MARKET OPEN';
  }
}

function openAlertModal() {
  document.getElementById('alertModal').style.display = 'flex';
}
function closeAlertModal() {
  document.getElementById('alertModal').style.display = 'none';
}

function refreshAllData() {
  const btn = document.getElementById('refreshBtn');
  btn.innerText = 'Refreshing...';
  setTimeout(() => {
    btn.innerText = '↻ Refresh';
    // In real app, fetch new data here
  }, 800);
}

// ===== TAB: OVERVIEW =====
function renderOverviewCards() {
  // DXY
  document.getElementById('dxyValue').innerText = DB.metrics.dxy.value.toFixed(2);
  const dxyChg = DB.metrics.dxy.change;
  document.getElementById('dxyChange').className = 'card-change ' + (dxyChg>=0?'positive':'negative');
  document.getElementById('dxyChange').innerText = `${dxyChg>=0?'▲ +':'▼ '}${dxyChg} (${DB.metrics.dxy.pct}%)`;
  
  // VIX
  document.getElementById('vixValue').innerText = DB.metrics.vix.value.toFixed(2);
  const vixChg = DB.metrics.vix.change;
  document.getElementById('vixChange').className = 'card-change ' + (vixChg>=0?'positive':'negative');
  document.getElementById('vixChange').innerText = `${vixChg>=0?'▲ +':'▼ '}${vixChg} (${DB.metrics.vix.pct}%)`;
  
  // Gold
  document.getElementById('goldValue').innerText = DB.metrics.gold.value.toLocaleString();
  
  // Crude
  document.getElementById('crudValue').innerText = DB.metrics.crude.value.toFixed(2);
  
  // Bonds
  document.getElementById('bondsValue').innerText = DB.metrics.us10y.value.toFixed(2) + '%';
}

function renderStrengthGrid() {
  const grid = document.getElementById('strengthGrid');
  const items = Object.entries(DB.cot).map(([cur, data]) => ({ cur, strength: data.strength })).sort((a,b)=>b.strength-a.strength);
  
  let html = '';
  items.forEach(item => {
    let cls = 'neutral';
    if(item.strength > 60) cls = 'bull';
    if(item.strength < 45) cls = 'bear';
    html += `
      <div class="strength-row">
        <div class="strength-label">${item.cur}</div>
        <div class="strength-bar-bg">
          <div class="strength-bar ${cls}" style="width: ${item.strength}%"></div>
        </div>
        <div class="strength-val">${item.strength}</div>
      </div>
    `;
  });
  grid.innerHTML = html;
}

function renderBiasSnapshot() {
  const snap = document.getElementById('biasSnapshot');
  const items = Object.entries(DB.bias);
  let html = '';
  items.forEach(([cur, data]) => {
    let cls = 'neutral'; let text = 'NEUTRAL';
    if(data.daily === 2) { cls = 'strong-bull'; text = 'STRONG BULL'; }
    if(data.daily === 1) { cls = 'bull'; text = 'BULLISH'; }
    if(data.daily === -1) { cls = 'bear'; text = 'BEARISH'; }
    if(data.daily === -2) { cls = 'strong-bear'; text = 'STRONG BEAR'; }
    html += `
      <div class="bias-row">
        <span class="bias-pair">${cur}</span>
        <span class="bias-chip ${cls}">${text}</span>
      </div>
    `;
  });
  snap.innerHTML = html;
}

function renderEvents() {
  const grid = document.getElementById('eventsGrid');
  let html = '';
  DB.events.forEach(ev => {
    html += `
      <div class="event-card ${ev.impact}">
        <div class="event-time">${ev.day} — ${ev.time}</div>
        <div class="event-title">${ev.currency} ${ev.title}</div>
        <div class="event-meta">Prev: ${ev.prev} | Forecast: ${ev.forecast}</div>
        <div class="event-impact ${ev.impact}">${ev.impact} IMPACT</div>
      </div>
    `;
  });
  grid.innerHTML = html;
}

function renderMacroQuickList() {
  const list = document.getElementById('macroQuickList');
  let html = '';
  DB.macroQuick.forEach(m => {
    const icon = m.dir==='bull'?'🟢':m.dir==='bear'?'🔴':'🟡';
    html += `
      <div class="macro-item">
        <span>${m.label} <b>${m.value}</b></span>
        <span style="color:var(--text3)">${icon} ${m.note}</span>
      </div>
    `;
  });
  list.innerHTML = html;
}

// ===== CHARTS =====
Chart.defaults.color = '#94a3b8';
Chart.defaults.font.family = 'Inter';

function createChart(ctxId, type, data, options) {
  const ctx = document.getElementById(ctxId);
  if(!ctx) return null;
  if(charts[ctxId]) charts[ctxId].destroy();
  charts[ctxId] = new Chart(ctx, { type, data, options });
  return charts[ctxId];
}

function renderCOTOverviewChart() {
  const currencies = Object.keys(DB.cot);
  const nets = currencies.map(c => DB.cot[c].net);
  const colors = nets.map(n => n > 0 ? 'rgba(34,197,94,0.6)' : 'rgba(239,68,68,0.6)');
  const borderColors = nets.map(n => n > 0 ? '#22c55e' : '#ef4444');

  createChart('cotOverviewChart', 'bar', {
    labels: currencies,
    datasets: [{
      label: 'Net Positions',
      data: nets,
      backgroundColor: colors,
      borderColor: borderColors,
      borderWidth: 1
    }]
  }, {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { grid: { color: 'rgba(30,45,64,0.5)' } }, x: { grid: { display: false } } }
  });
}

function renderSentimentGauge() {
  const score = DB.metrics.riskSentiment;
  createChart('sentimentGauge', 'doughnut', {
    labels: ['Risk-Off', 'Neutral', 'Risk-On'],
    datasets: [{
      data: [100-score, score],
      backgroundColor: ['rgba(30,45,64,0.5)', score > 60 ? '#22c55e' : score < 40 ? '#ef4444' : '#eab308'],
      borderWidth: 0,
      circumference: 180,
      rotation: 270
    }]
  }, {
    responsive: false,
    cutout: '80%',
    plugins: { legend: { display: false }, tooltip: { enabled: false } }
  });
}

// ===== TAB: COT DETAIL =====
function renderCOTTable() {
  const tbody = document.getElementById('cotTableBody');
  let html = '';
  Object.entries(DB.cot).forEach(([cur, data]) => {
    const chgCls = data.chg > 0 ? 'positive' : 'negative';
    const sigCls = data.signal.includes('bull') ? 'strong-bull' : data.signal.includes('bear') ? 'strong-bear' : 'neutral';
    html += `
      <tr>
        <td><strong>${cur}</strong></td>
        <td>${data.net.toLocaleString()}</td>
        <td class="${chgCls}">${data.chg > 0 ? '+'+data.chg.toLocaleString() : data.chg.toLocaleString()}</td>
        <td>${data.assetMgr.toLocaleString()}</td>
        <td>${data.comm.toLocaleString()}</td>
        <td>${data.cotIndex}</td>
        <td><span class="bias-chip ${sigCls}">${data.signal.toUpperCase()}</span></td>
        <td>
          <div style="width:50px;height:4px;background:var(--bg2);border-radius:2px;overflow:hidden;display:inline-block;vertical-align:middle;margin-right:8px">
            <div style="width:${data.strength}%;height:100%;background:var(--accent)"></div>
          </div>
          ${data.strength}
        </td>
      </tr>
    `;
  });
  tbody.innerHTML = html;
}

function renderCOTDetail() {
  const cur = document.getElementById('cotPairSelect').value;
  const d = DB.cot[cur];
  const hist = DB.cotHistory[cur] || DB.cotHistory['EUR']; // fallback for demo
  
  // Cards
  document.getElementById('cotCards').innerHTML = `
    <div class="cot-card">
      <div class="cot-card-title">Leverage Funds Net</div>
      <div class="cot-card-value" style="color:${d.net>0?'var(--green)':'var(--red)'}">${d.net.toLocaleString()}</div>
      <div class="cot-card-change ${d.chg>0?'positive':'negative'}">${d.chg>0?'▲ +':'▼ '}${d.chg.toLocaleString()} vs last week</div>
    </div>
    <div class="cot-card">
      <div class="cot-card-title">Asset Managers Net</div>
      <div class="cot-card-value">${d.assetMgr.toLocaleString()}</div>
      <div class="cot-card-change">Real money flow</div>
    </div>
    <div class="cot-card">
      <div class="cot-card-title">Commercials Net</div>
      <div class="cot-card-value">${d.comm.toLocaleString()}</div>
      <div class="cot-card-change">Hedgers (Counter-trend)</div>
    </div>
  `;
  
  // Interpretation
  let interp = '';
  if(d.net > 0 && d.chg > 0) interp = `Leverage funds are <strong>Net Long</strong> and added to their position. This is a <strong>bullish trend continuation</strong> signal.`;
  if(d.net < 0 && d.chg < 0) interp = `Leverage funds are <strong>Net Short</strong> and added to their shorts. This is a <strong>bearish trend continuation</strong> signal.`;
  if(d.cotIndex > 80) interp += ` <br><br>⚠️ <strong>Warning:</strong> COT Index is above 80, indicating extreme bullish positioning. Risk of long squeeze or reversal is high.`;
  if(d.cotIndex < 20) interp += ` <br><br>⚠️ <strong>Warning:</strong> COT Index is below 20, indicating extreme bearish positioning. Risk of short squeeze is high.`;
  document.getElementById('cotInterpretation').innerHTML = interp;
  
  // Charts
  createChart('cotDetailChart', 'line', {
    labels: DB.cotHistory.labels,
    datasets: [{
      label: 'Net Positioning',
      data: hist,
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59,130,246,0.1)',
      fill: true,
      tension: 0.4
    }]
  }, { responsive: true, maintainAspectRatio: false });
  
  // Fake index chart
  const indexData = hist.map(v => Math.min(100, Math.max(0, 50 + (v / 1000))));
  createChart('cotIndexChart', 'line', {
    labels: DB.cotHistory.labels,
    datasets: [{
      label: 'COT Index',
      data: indexData,
      borderColor: '#a855f7',
      borderDash: [5, 5],
      tension: 0.1
    }]
  }, { 
    responsive: true, maintainAspectRatio: false,
    scales: { y: { min: 0, max: 100 } }
  });
}

// ===== TAB: MACRO =====
function renderCBGrid() {
  const grid = document.getElementById('cbGrid');
  let html = '';
  DB.centralBanks.forEach(cb => {
    html += `
      <div class="cb-card" style="border-top-color:${cb.color}">
        <div class="cb-bank">${cb.bank}</div>
        <div class="cb-currency">${cb.currency}</div>
        <div class="cb-rate">${cb.rate.toFixed(2)}%</div>
        <div class="cb-stance ${cb.stance}">${cb.stance}</div>
        <div class="cb-next">Next: ${cb.next}</div>
      </div>
    `;
  });
  grid.innerHTML = html;
}

function initMacroCharts() {
  const labels = DB.centralBanks.map(cb => cb.currency);
  const rates = DB.centralBanks.map(cb => cb.rate);
  const inf = DB.centralBanks.map(cb => cb.inflation);
  
  createChart('rateDiffChart', 'bar', {
    labels, datasets: [{
      label: 'Interest Rate (%)', data: rates, backgroundColor: 'rgba(59,130,246,0.6)'
    }]
  }, { responsive: true, maintainAspectRatio: false });
  
  createChart('inflationChart', 'bar', {
    labels, datasets: [{
      label: 'CPI YoY (%)', data: inf, backgroundColor: 'rgba(239,68,68,0.6)'
    }]
  }, { responsive: true, maintainAspectRatio: false });
  
  createChart('gdpChart', 'bar', {
    labels, datasets: [{
      label: 'GDP QoQ (%)', data: DB.centralBanks.map(cb => cb.gdp), backgroundColor: 'rgba(34,197,94,0.6)'
    }]
  }, { responsive: true, maintainAspectRatio: false });
  
  createChart('unemploymentChart', 'bar', {
    labels, datasets: [{
      label: 'Unemployment (%)', data: DB.centralBanks.map(cb => cb.unemployment), backgroundColor: 'rgba(234,179,8,0.6)'
    }]
  }, { responsive: true, maintainAspectRatio: false });
}

function renderGeoGrid() {
  const grid = document.getElementById('geoGrid');
  let html = '';
  DB.geopolitical.forEach(g => {
    html += `
      <div class="geo-card ${g.risk}">
        <div class="geo-title">${g.title}</div>
        <div class="geo-desc">${g.desc}</div>
        <div class="geo-impact">Impact: ${g.impact}</div>
      </div>
    `;
  });
  grid.innerHTML = html;
}

// ===== TAB: CME =====
function renderCMECards() {
  const r = document.getElementById('cmeCards');
  let html = '';
  DB.cme.forEach(c => {
    html += `
      <div class="cme-card">
        <div class="cme-pair">${c.pair} Futures</div>
        <div class="cme-oi-val">${c.oi.toLocaleString()}</div>
        <div class="cme-oi">OI Chg: <span class="${c.oiChg>0?'positive':'negative'}">${c.oiChg>0?'+':''}${c.oiChg}</span></div>
      </div>
    `;
  });
  r.innerHTML = html;
}

function renderOptionsGrid() {
  const g = document.getElementById('optionsGrid');
  let html = '';
  DB.cme.forEach(c => {
    let sig = c.pcr > 1.1 ? 'Bearish (Puts > Calls)' : c.pcr < 0.9 ? 'Bullish (Calls > Puts)' : 'Neutral';
    let cls = c.pcr > 1.1 ? 'negative' : c.pcr < 0.9 ? 'positive' : 'neutral';
    html += `
      <div class="option-card">
        <div class="option-pair">${c.pair}</div>
        <div class="option-pcr">${c.pcr.toFixed(2)} <span class="option-label">P/C Ratio</span></div>
        <div class="option-label">Max Pain: <strong>${c.maxPain}</strong></div>
        <div class="option-signal ${cls}">${sig}</div>
      </div>
    `;
  });
  g.innerHTML = html;
}

function initCMECharts() {
  createChart('cmeOIChart', 'bar', {
    labels: DB.cme.map(c => c.pair),
    datasets: [{
      label: 'Open Interest', data: DB.cme.map(c => c.oi), backgroundColor: '#a855f7'
    }]
  }, { responsive: true, maintainAspectRatio: false });
  
  createChart('cmeVolumeChart', 'bar', {
    labels: DB.cme.map(c => c.pair),
    datasets: [{
      label: 'Volume', data: DB.cme.map(c => c.vol), backgroundColor: '#3b82f6'
    }]
  }, { responsive: true, maintainAspectRatio: false });
  
  createChart('putCallChart', 'bar', {
    labels: DB.cme.map(c => c.pair),
    datasets: [{
      label: 'P/C Ratio', data: DB.cme.map(c => c.pcr),
      backgroundColor: DB.cme.map(c => c.pcr > 1 ? 'rgba(239,68,68,0.6)' : 'rgba(34,197,94,0.6)')
    }]
  }, { responsive: true, maintainAspectRatio: false });
  
  createChart('optionLevelsChart', 'line', {
    labels: DB.cme.map(c => c.pair),
    datasets: [{
      label: 'Max Pain', data: DB.cme.map(c => c.maxPain), borderColor: '#f97316', type: 'line', pointRadius: 5
    }]
  }, { responsive: true, maintainAspectRatio: false });
}

function renderResources() {
  const g = document.getElementById('cmeResources');
  let html = '';
  DB.cmeResources.forEach(r => {
    html += `
      <a href="${r.url}" target="_blank" style="text-decoration:none; color:inherit;">
        <div class="resource-card">
          <div class="resource-name">${r.name} ↗</div>
          <div class="resource-desc">${r.desc}</div>
        </div>
      </a>
    `;
  });
  g.innerHTML = html;
}

// ===== TAB: BIAS =====
function renderBiasTable() {
  document.getElementById('biasUpdateTime').innerText = new Date().toUTCString();
  const b = document.getElementById('biasTableBody');
  let html = '';
  
  function getChip(val) {
    if(val===2) return '<span class="bias-chip strong-bull">Strong Bull</span>';
    if(val===1) return '<span class="bias-chip bull">Bullish</span>';
    if(val===0) return '<span class="bias-chip neutral">Neutral</span>';
    if(val===-1) return '<span class="bias-chip bear">Bearish</span>';
    if(val===-2) return '<span class="bias-chip strong-bear">Strong Bear</span>';
    return val;
  }
  
  Object.entries(DB.bias).forEach(([cur, data]) => {
    const ovTotal = data.daily + data.weekly + data.shortTerm + data.longTerm;
    const ovScore = ovTotal > 4 ? 2 : ovTotal > 1 ? 1 : ovTotal < -4 ? -2 : ovTotal < -1 ? -1 : 0;
    html += `
      <tr>
        <td><strong>${cur}</strong></td>
        <td>${getChip(data.daily)}</td>
        <td>${getChip(data.weekly)}</td>
        <td>${getChip(data.shortTerm)}</td>
        <td>${getChip(data.longTerm)}</td>
        <td><strong>${data.cotSignal.toUpperCase()}</strong></td>
        <td>${data.macroScore}/10</td>
        <td>${getChip(ovScore)}</td>
        <td style="font-size:10px; color:var(--text2)">${data.drivers.join(' • ')}</td>
      </tr>
    `;
  });
  b.innerHTML = html;
}

function initBiasCharts() {
  const labels = Object.keys(DB.bias);
  const scores = labels.map(c => DB.bias[c].macroScore);
  
  createChart('biasRadarChart', 'radar', {
    labels, datasets: [{
      label: 'Macro Score', data: scores,
      backgroundColor: 'rgba(59,130,246,0.2)', borderColor: '#3b82f6', pointBackgroundColor: '#3b82f6'
    }]
  }, {
    responsive: true, maintainAspectRatio: false,
    scales: { r: { grid: { color: 'rgba(30,45,64,0.5)' }, angleLines: { color: 'rgba(30,45,64,0.5)' }, ticks: { backdropColor: 'transparent', color: '#94a3b8' } } }
  });
  
  // Confluence chart
  const overall = labels.map(c => {
    const d = DB.bias[c];
    return d.daily + d.weekly + d.shortTerm + d.longTerm;
  });
  createChart('confluenceChart', 'bar', {
    labels, datasets: [{
      label: 'Overall Confluence', data: overall,
      backgroundColor: overall.map(v => v>0 ? '#22c55e' : v<0 ? '#ef4444' : '#eab308')
    }]
  }, { responsive: true, maintainAspectRatio: false });
}

// ===== TAB: PAIRS =====
function renderPairRecs(tf) {
  const c = document.getElementById('pairRecsContainer');
  let html = '';
  const recs = DB.pairRecs[tf];
  
  recs.forEach(r => {
    html += `
      <div class="pair-rec-card ${r.dir}">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div class="rec-pair">${r.pair}</div>
          <div class="rec-direction ${r.dir}">${r.dir.toUpperCase()}</div>
        </div>
        <div class="rec-score">
          <span class="rec-score-label">Conviction</span>
          <div class="rec-score-bar"><div class="rec-score-fill" style="width:${r.score}%"></div></div>
          <span class="rec-score-val">${r.score}/100</span>
        </div>
        <div class="rec-confluences">
          ${r.confs.map(conf => `<div class="rec-conf-item">${conf}</div>`).join('')}
        </div>
        <div class="rec-entry" style="margin-top:10px; padding:6px; background:var(--bg3); border-radius:var(--radius-sm); font-family:'JetBrains Mono', monospace; font-size:13px; font-weight:700; text-align:center; border:1px dashed var(--panel-border); color:var(--text);">Entry: ${r.entry || 'Wait for setup'}</div>
        <div class="rec-sl-tp">
          <div class="rec-sl">SL: ${r.sl}</div>
          <div class="rec-tp">TP: ${r.tp}</div>
        </div>
      </div>
    `;
  });
  c.innerHTML = html;
}

function renderPairMatrix() {
  const c = document.getElementById('pairMatrix');
  const curs = ['USD','EUR','GBP','JPY','CHF','CAD','AUD','NZD'];
  
  let html = '<table class="pair-matrix-table"><tr><th>Base \\ Quote</th>';
  curs.forEach(q => html += `<th>${q}</th>`);
  html += '</tr>';
  
  curs.forEach(b => {
    html += `<tr><th>${b}</th>`;
    curs.forEach(q => {
      if(b===q) { html += '<td class="matrix-na">—</td>'; return; }
      const bScore = DB.bias[b].weekly;
      const qScore = DB.bias[q].weekly;
      const diff = bScore - qScore;
      
      let cls = 'matrix-neutral'; let txt = 'NEUT';
      if(diff >= 2) { cls = 'matrix-bull'; txt = 'LONG'; }
      if(diff <= -2) { cls = 'matrix-bear'; txt = 'SHORT'; }
      
      html += `<td><span class="matrix-cell ${cls}">${txt}</span></td>`;
    });
    html += '</tr>';
  });
  html += '</table>';
  c.innerHTML = html;
}

// ===== TAB: INTERMARKET =====
function initIntermarketCharts() {
  // Fake data for demo
  const labels = Array.from({length:30}, (_,i)=>i+1);
  const randData = (start) => { let arr=[]; let val=start; for(let i=0;i<30;i++){ val+=Math.random()*2-1; arr.push(val); } return arr; };
  
  createChart('goldUsdChart', 'line', {
    labels, datasets: [
      { label: 'Gold', data: randData(2000), borderColor: '#fbbf24', yAxisID: 'y' },
      { label: 'DXY', data: randData(104), borderColor: '#3b82f6', yAxisID: 'y1' }
    ]
  }, { responsive: true, maintainAspectRatio: false, scales: { y1: { position: 'right' } }});
  
  createChart('spxJpyChart', 'line', {
    labels, datasets: [
      { label: 'S&P 500', data: randData(5200), borderColor: '#22c55e', yAxisID: 'y' },
      { label: 'USD/JPY', data: randData(155), borderColor: '#ef4444', yAxisID: 'y1' }
    ]
  }, { responsive: true, maintainAspectRatio: false, scales: { y1: { position: 'right' } }});
  
  createChart('oilCadChart', 'line', {
    labels, datasets: [
      { label: 'WTI Oil', data: randData(78), borderColor: '#f97316', yAxisID: 'y' },
      { label: 'CAD Strength', data: randData(60), borderColor: '#a855f7', yAxisID: 'y1' }
    ]
  }, { responsive: true, maintainAspectRatio: false, scales: { y1: { position: 'right' } }});
  
  createChart('bondsChart', 'line', {
    labels, datasets: [
      { label: 'US 10Y', data: randData(4.6), borderColor: '#3b82f6' },
      { label: 'EU 10Y', data: randData(2.5), borderColor: '#6366f1' }
    ]
  }, { responsive: true, maintainAspectRatio: false });
  
  // Matrix
  document.getElementById('correlationMatrix').innerHTML = `
    <table class="data-table" style="text-align:center">
      <tr><th>Asset</th><th>DXY</th><th>Gold</th><th>Oil</th><th>SPX</th></tr>
      <tr><td><strong>EUR/USD</strong></td><td class="negative">-0.92</td><td class="positive">+0.65</td><td>+0.12</td><td>+0.45</td></tr>
      <tr><td><strong>USD/JPY</strong></td><td class="positive">+0.85</td><td class="negative">-0.55</td><td>+0.25</td><td class="positive">+0.75</td></tr>
      <tr><td><strong>USD/CAD</strong></td><td class="positive">+0.70</td><td class="negative">-0.40</td><td class="negative">-0.82</td><td class="negative">-0.60</td></tr>
      <tr><td><strong>AUD/USD</strong></td><td class="negative">-0.88</td><td class="positive">+0.72</td><td class="positive">+0.45</td><td class="positive">+0.80</td></tr>
    </table>
  `;
}
