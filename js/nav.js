export function initClock() {
  const timeEl = document.getElementById('liveTime');
  if (!timeEl) return;
  const tick = () => {
    const now = new Date();
    timeEl.textContent = now.toUTCString();
    updateSessionBadges(now.getUTCHours());
  };
  tick();
  setInterval(tick, 1000);
}

function updateSessionBadges(utcHour) {
  const map = {
    sydneyBadge: utcHour >= 22 || utcHour < 7,
    tokyoBadge: utcHour >= 0 && utcHour < 9,
    londonBadge: utcHour >= 8 && utcHour < 16,
    newYorkBadge: utcHour >= 13 && utcHour < 22,
  };
  Object.entries(map).forEach(([id, active]) => {
    const el = document.getElementById(id);
    if (el) el.className = 'session-badge' + (active ? ' active' : '');
  });
}

export function initMarketStatus() {
  const d = new Date();
  const day = d.getUTCDay();
  const dot = document.getElementById('marketDot');
  const status = document.getElementById('marketStatus');
  const closed = day === 6 || (day === 0 && d.getUTCHours() < 21) || (day === 5 && d.getUTCHours() >= 21);
  if (dot) dot.className = 'status-dot' + (closed ? ' closed' : '');
  if (status) status.textContent = closed ? 'MARKET CLOSED' : 'MARKET OPEN';
}

export function showTab(tabId, btn) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-' + tabId)?.classList.add('active');
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  btn?.classList.add('active');
}

export function showTFTab(tf, btn) {
  document.querySelectorAll('.tf-tab').forEach(el => el.classList.remove('active'));
  btn?.classList.add('active');
  return tf;
}

export function openAlertModal() {
  document.getElementById('alertModal')?.classList.add('open');
}
export function closeAlertModal() {
  document.getElementById('alertModal')?.classList.remove('open');
}

window.showTab = showTab;
window.showTFTab = showTFTab;
window.openAlertModal = openAlertModal;
window.closeAlertModal = closeAlertModal;
