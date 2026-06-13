import { loadRegistry } from './api.js';
import { getSelected, selectStrategy } from './state.js';
import { renderStats, renderGrid, renderDetail } from './library.js';
import { renderBacktestTab } from './backtest.js';
import { renderPaperTab } from './paper.js';

function initClock() {
  const el = document.getElementById('liveTime');
  if (!el) return;
  const tick = () => { el.textContent = new Date().toUTCString(); };
  tick();
  setInterval(tick, 1000);
}

function initTabs() {
  document.querySelectorAll('[data-lab-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-lab-tab]').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.lab-section').forEach(s => s.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('lab-' + btn.dataset.labTab)?.classList.add('active');
      if (btn.dataset.labTab === 'backtest') renderBacktestTab();
      if (btn.dataset.labTab === 'paper') renderPaperTab();
    });
  });
}

function onStrategySelect(strategy) {
  renderDetail(strategy);
}

async function init() {
  initClock();
  initTabs();

  const overlay = document.getElementById('loadingOverlay');
  overlay?.classList.remove('hidden');

  try {
    await loadRegistry();
    renderStats();
    renderGrid(onStrategySelect);

    const firstId = document.querySelector('.strategy-card')?.dataset.id;
    if (firstId) {
      selectStrategy(firstId);
      renderGrid(onStrategySelect);
    }
    onStrategySelect(getSelected());

    const meta = document.getElementById('labFooterMeta');
    if (meta) meta.textContent = `Registry loaded · ${new Date().toLocaleDateString()}`;
  } catch (e) {
    console.error(e);
    document.getElementById('strategyGrid').innerHTML =
      '<div class="empty-state">Could not load strategies/registry.json. Serve via python3 scripts/serve.py</div>';
  } finally {
    overlay?.classList.add('hidden');
  }

  document.getElementById('refreshBtn')?.addEventListener('click', async () => {
    overlay?.classList.remove('hidden');
    await loadRegistry();
    renderStats();
    renderGrid(onStrategySelect);
    onStrategySelect(getSelected());
    renderBacktestTab();
    renderPaperTab();
    overlay?.classList.add('hidden');
  });
}

init();
