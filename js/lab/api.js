import { setRegistry } from './state.js';

const REGISTRY_URL = 'strategies/registry.json';

export async function loadRegistry() {
  const res = await fetch(`${REGISTRY_URL}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not load strategy registry');
  const data = await res.json();
  setRegistry(data);
  return data;
}

export async function loadBacktestResult(strategyId) {
  try {
    const res = await fetch(`strategies/results/${strategyId}.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}
