/** Global dashboard state */
export let DB = null;

export function setDB(data) {
  DB = data;
}

export const charts = {};

export const MAJORS = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD'];

export function biasChip(val) {
  if (val === 2) return '<span class="bias-chip strong-bull">Strong Bull</span>';
  if (val === 1) return '<span class="bias-chip bull">Bullish</span>';
  if (val === 0) return '<span class="bias-chip neutral">Neutral</span>';
  if (val === -1) return '<span class="bias-chip bear">Bearish</span>';
  if (val === -2) return '<span class="bias-chip strong-bear">Strong Bear</span>';
  return val;
}

export function fmtChange(val, pct, decimals = 2) {
  const sign = val >= 0 ? '+' : '';
  const arrow = val >= 0 ? '▲' : '▼';
  return `${arrow} ${sign}${val.toFixed(decimals)} (${sign}${pct}%)`;
}

export function chgClass(val) {
  return val >= 0 ? 'positive' : 'negative';
}
