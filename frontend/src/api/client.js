import axios from 'axios';

const rawBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const API_BASE = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

const wakeListeners = new Set();
let isWaking = false;
let wakePromise = null;

function notifyWake(state) {
  isWaking = state;
  wakeListeners.forEach((cb) => cb(state));
}

export function onWakeStateChange(cb) {
  wakeListeners.add(cb);
  cb(isWaking);
  return () => wakeListeners.delete(cb);
}

async function waitForBackendReady() {
  if (wakePromise) return wakePromise;
  notifyWake(true);

  wakePromise = (async () => {
    const maxAttempts = 20; // ~60s total
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const res = await axios.get(`${API_BASE}/health`, { timeout: 6000 });
        if (res.data?.ok && res.data?.db === 'connected') {
          notifyWake(false);
          wakePromise = null;
          return true;
        }
      } catch {
        // Still spinning up
      }
      await new Promise((r) => setTimeout(r, 3000));
    }
    notifyWake(false);
    wakePromise = null;
    throw new Error('Backend did not wake up in time');
  })();

  return wakePromise;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const config = error.config;
    const status = error.response?.status;
    const isColdStartError =
      !error.response || status === 502 || status === 503 || status === 504;

    if (config && !config._retriedAfterWake && isColdStartError) {
      config._retriedAfterWake = true;
      await waitForBackendReady();
      return api(config);
    }
    return Promise.reject(error);
  }
);

export function setApiUserId(uid) {
  if (uid) {
    api.defaults.headers.common['x-user-id'] = uid;
  } else {
    delete api.defaults.headers.common['x-user-id'];
  }
}

export async function fetchHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function fetchWorkspace() {
  const { data } = await api.get('/workspace');
  return data.workspace;
}

export async function updateWorkspace(payload) {
  const { data } = await api.put('/workspace', payload);
  return data.workspace;
}

export async function fetchIncidents() {
  const { data } = await api.get('/incidents');
  return data.incidents || [];
}

export async function fetchIncidentById(id) {
  const { data } = await api.get(`/incidents/${id}`);
  return data.incident;
}

export async function simulateIncident(preset) {
  const { data } = await api.post('/incidents/simulate', { preset });
  return data.incident;
}

export async function ingestCustomWebhook(payload) {
  const { data } = await api.post('/webhooks/ingest', payload);
  return data;
}

export async function approveIncident(id) {
  const { data } = await api.post(`/incidents/${id}/approve`);
  return data.incident;
}

export async function rejectIncident(id, reason) {
  const { data } = await api.post(`/incidents/${id}/reject`, { reason });
  return data.incident;
}
