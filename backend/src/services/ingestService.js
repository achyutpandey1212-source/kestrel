import crypto from 'crypto';
import { Incident } from '../models/Incident.js';
import { runDiagnosisGraph } from '../agent/incidentGraph.js';

function computeFingerprint(service, errorMessage, stackTrace) {
  const firstFrame = (stackTrace.split('\n')[1] || '').trim();
  return crypto
    .createHash('sha256')
    .update(`${service}|${errorMessage}|${firstFrame}`)
    .digest('hex');
}

export async function ingestIncident(payload, { bypassDedupe = false, userId = 'global' } = {}) {
  const fingerprint = computeFingerprint(payload.service, payload.errorMessage, payload.stackTrace);

  if (!bypassDedupe) {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    const existing = await Incident.findOne({
      userId,
      fingerprint,
      status: { $in: ['INGESTED', 'COMPRESSING', 'DIAGNOSING', 'AWAITING_APPROVAL'] },
      createdAt: { $gte: fiveMinAgo },
    });

    if (existing) {
      return { incident: existing, deduplicated: true };
    }
  }

  const incident = await Incident.create({
    userId,
    fingerprint,
    source: payload.source || 'custom',
    service: payload.service,
    environment: payload.environment || 'production',
    errorMessage: payload.errorMessage,
    rawStackTrace: payload.stackTrace,
    commitSha: payload.commitSha || '',
    status: 'INGESTED',
    traceLogs: [
      {
        node: 'ingest',
        status: 'completed',
        durationMs: 0,
        message: `Incident ingested from ${payload.source || 'custom'} (${payload.service}/${payload.environment || 'production'}).`,
        timestamp: new Date(),
      },
    ],
  });

  // Fire LangGraph asynchronously so the HTTP response returns immediately
  runDiagnosisGraph(incident._id).catch((err) => {
    console.error(`[Agent] Diagnosis graph failed for ${incident._id}:`, err.message);
  });

  return { incident, deduplicated: false };
}
