import { DB, MAJORS } from './state.js';

export function renderPairs(tf = 'daily') {
  renderPairRecs(tf);
  renderPairMatrix();
}

export function renderPairRecs(tf) {
  const c = document.getElementById('pairRecsContainer');
  if (!c || !DB) return;
  const recs = DB.pairRecs[tf] || [];

  if (!recs.length) {
    c.innerHTML = '<div class="empty-state">No high-confluence pairs for this timeframe right now.</div>';
    return;
  }

  c.innerHTML = recs.map(r => `
    <div class="pair-rec-card ${r.dir}">
      <div class="rec-header">
        <div class="rec-pair">${r.pair}</div>
        <div class="rec-direction ${r.dir}">${r.dir.toUpperCase()}</div>
      </div>
      <div class="rec-score">
        <span class="rec-score-label">Conviction</span>
        <div class="rec-score-bar"><div class="rec-score-fill" style="width:${r.score}%"></div></div>
        <span class="rec-score-val">${r.score}/100</span>
      </div>
      <div class="rec-confluences">${r.confs.map(conf => `<div class="rec-conf-item">${conf}</div>`).join('')}</div>
      <div class="rec-entry">Entry: ${r.entry || 'Wait for setup'}</div>
      <div class="rec-sl-tp"><div class="rec-sl">SL: ${r.sl}</div><div class="rec-tp">TP: ${r.tp}</div></div>
    </div>`).join('');
}

function renderPairMatrix() {
  const c = document.getElementById('pairMatrix');
  if (!c || !DB) return;

  let html = '<table class="pair-matrix-table"><tr><th>Base \\ Quote</th>';
  MAJORS.forEach(q => { html += `<th>${q}</th>`; });
  html += '</tr>';

  MAJORS.forEach(b => {
    html += `<tr><th>${b}</th>`;
    MAJORS.forEach(q => {
      if (b === q) { html += '<td class="matrix-na">—</td>'; return; }
      const diff = DB.bias[b].weekly - DB.bias[q].weekly;
      let cls = 'matrix-neutral', txt = 'NEUT';
      if (diff >= 2) { cls = 'matrix-bull'; txt = 'LONG'; }
      else if (diff <= -2) { cls = 'matrix-bear'; txt = 'SHORT'; }
      html += `<td><span class="matrix-cell ${cls}">${txt}</span></td>`;
    });
    html += '</tr>';
  });
  html += '</table>';
  c.innerHTML = html;
}
