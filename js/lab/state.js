export let registry = null;
export let selectedId = null;
export const charts = {};

export function setRegistry(data) {
  registry = data;
}

export function selectStrategy(id) {
  selectedId = id;
}

export function getSelected() {
  return registry?.strategies?.find(s => s.id === selectedId) ?? null;
}

export const STATUS_LABELS = {
  idea: 'Idea',
  backtested: 'Backtested',
  paper: 'Paper Trading',
  live: 'Live',
  paused: 'Paused',
};
