const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' && window.location.port !== '5174'
    ? '/api'
    : 'http://localhost:8080/api');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Invalid JSON response from server (HTTP ${res.status})`);
  }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const optimoraApi = {
  baseUrl: API_BASE,
  health: () => request('/health'),
  algorithms: () => request('/algorithms'),
  optimize: (items, capacity, algorithm, signal) =>
    request('/optimize', {
      method: 'POST',
      body: JSON.stringify({ items, capacity, algorithm }),
      signal,
    }),
  compare: (items, capacity, signal) =>
    request('/compare', {
      method: 'POST',
      body: JSON.stringify({ items, capacity }),
      signal,
    }),
  benchmark: (signal) => request('/benchmark', { method: 'POST', body: '{}', signal }),
  runTests: (signal) => request('/tests/run', { method: 'POST', body: '{}', signal }),
};

export const SAMPLE_DATASETS = [
  {
    id: 'lab_default',
    name: 'Research Lab Kit (Cap=7)',
    capacity: 7,
    items: [
      { id: 1, name: 'Item A', weight: 2, value: 20 },
      { id: 2, name: 'Item B', weight: 3, value: 30 },
      { id: 3, name: 'Item C', weight: 4, value: 50 },
    ],
  },
  {
    id: 'arctic_6',
    name: 'Arctic Expedition (n=6, W=15)',
    capacity: 15,
    items: [
      { id: 1, name: 'Cryo-Core Drill', weight: 2, value: 12 },
      { id: 2, name: 'Lidar Drone', weight: 3, value: 16 },
      { id: 3, name: 'Satellite Uplink', weight: 4, value: 22 },
      { id: 4, name: 'Thermal Array', weight: 5, value: 26 },
      { id: 5, name: 'Mass Spectrometer', weight: 7, value: 34 },
      { id: 6, name: 'Autonomous Rover', weight: 9, value: 40 },
    ],
  },
  {
    id: 'duplicates_ties',
    name: 'Duplicate Weights & Ties (W=10)',
    capacity: 10,
    items: [
      { id: 1, name: 'Probe Alpha', weight: 4, value: 20 },
      { id: 2, name: 'Probe Beta', weight: 4, value: 20 },
      { id: 3, name: 'Probe Gamma', weight: 4, value: 15 },
      { id: 4, name: 'Power Cell X', weight: 6, value: 30 },
      { id: 5, name: 'Power Cell Y', weight: 6, value: 30 },
    ],
  },
  {
    id: 'anti_reuse',
    name: '1D Anti-Reuse Check (w=3, W=9)',
    capacity: 9,
    items: [{ id: 1, name: 'Seismic Sensor', weight: 3, value: 10 }],
  },
];
