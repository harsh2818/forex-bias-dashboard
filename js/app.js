import { loadData, refreshData } from './api.js';
import { setLoading, showToast } from './toast.js';
import { initClock, initMarketStatus, showTFTab } from './nav.js';
import { renderOverview } from './overview.js';
import { renderCOT } from './cot.js';
import { renderMacro } from './macro.js';
import { renderCME } from './cme.js';
import { renderBias } from './bias.js';
import { renderPairs } from './pairs.js';
import { renderIntermarket } from './intermarket.js';

function renderAll() {
  renderOverview();
  renderCOT();
  renderMacro();
  renderCME();
  renderBias();
  renderPairs('daily');
  renderIntermarket();
}

async function init() {
  setLoading(true);
  initClock();
  initMarketStatus();

  try {
    await loadData();
    renderAll();
  } catch (e) {
    showToast('Failed to load dashboard data. Run: python3 scripts/build_data.py', 'error');
    console.error(e);
  } finally {
    setLoading(false);
  }

  document.getElementById('cotPairSelect')?.addEventListener('change', () => {
    import('./cot.js').then(m => m.renderCOTDetail());
  });
}

window.refreshAllData = () => refreshData(renderAll);

window.showTFTab = (tf, btn) => {
  showTFTab(tf, btn);
  renderPairs(tf);
};

init();
