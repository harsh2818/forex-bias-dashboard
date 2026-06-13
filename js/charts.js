import { charts } from './state.js';

Chart.defaults.color = '#94a3b8';
Chart.defaults.font.family = 'Inter';

export function createChart(ctxId, type, data, options) {
  const ctx = document.getElementById(ctxId);
  if (!ctx) return null;
  if (charts[ctxId]) charts[ctxId].destroy();
  charts[ctxId] = new Chart(ctx, { type, data, options });
  return charts[ctxId];
}

export function chartLabels(n) {
  return Array.from({ length: n }, (_, i) => `D-${n - i}`);
}
