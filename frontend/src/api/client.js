import axios from 'axios';

const rawBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const API_BASE = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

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
