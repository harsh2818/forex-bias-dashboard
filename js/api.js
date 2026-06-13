import { setDB } from './state.js';
import { showToast } from './toast.js';

const DATA_URL = 'data.json';

export async function loadData(showNotice = false) {
  const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to load data (${res.status})`);
  const data = await res.json();
  setDB(data);
  updateFreshnessBadge(data.meta);
  if (showNotice) showToast('Dashboard data refreshed', 'success');
  return data;
}

function updateFreshnessBadge(meta) {
  const el = document.getElementById('dataFreshness');
  if (!el || !meta) return;
  const at = new Date(meta.generatedAt);
  const mins = Math.round((Date.now() - at.getTime()) / 60000);
  const label = mins < 2 ? 'Just updated' : mins < 60 ? `${mins}m ago` : `${Math.round(mins / 60)}h ago`;
  el.textContent = `Data: ${label} · COT ${meta.cotReportDate || '—'}`;
  el.title = `Sources: ${(meta.sources || []).join(', ')}`;
}

export async function refreshData(onDone) {
  const btn = document.getElementById('refreshBtn');
  btn?.classList.add('loading');
  btn && (btn.disabled = true);
  try {
    try {
      await fetch('/api/refresh', { method: 'POST' });
    } catch {
      /* static host — reload existing data.json only */
    }
    await loadData(true);
    onDone?.();
  } catch (e) {
    showToast(e.message || 'Refresh failed', 'error');
  } finally {
    btn?.classList.remove('loading');
    btn && (btn.disabled = false);
  }
}
