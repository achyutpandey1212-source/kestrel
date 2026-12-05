import { Router } from 'express';
import { Incident } from '../models/Incident.js';
import { SIMULATOR_PRESETS } from '../data/simulatorPresets.js';
import { SimulatePresetSchema, RejectIncidentSchema } from '../validators/schemas.js';
import { ingestIncident } from '../services/ingestService.js';
import { runExecutionGraph } from '../agent/incidentGraph.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id'] || 'global';
    const filter = { userId };
    if (req.query.status) filter.status = req.query.status;
    const incidents = await Incident.find(filter).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, incidents });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ success: false, error: 'Incident not found' });
    }
    res.json({ success: true, incident });
  } catch (err) {
    next(err);
  }
});

router.post('/simulate', async (req, res, next) => {
  try {
    const parsed = SimulatePresetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: parsed.error.flatten() });
    }

    const userId = req.headers['x-user-id'] || 'global';
    const presetPayload = SIMULATOR_PRESETS[parsed.data.preset];
    const { incident } = await ingestIncident(presetPayload, { bypassDedupe: true, userId });
    res.status(201).json({ success: true, incident });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/approve', async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ success: false, error: 'Incident not found' });
    }
    if (incident.status !== 'AWAITING_APPROVAL') {
      return res.status(409).json({
        success: false,
        error: `Cannot approve incident in status '${incident.status}'. Must be AWAITING_APPROVAL.`,
      });
    }

    incident.status = 'EXECUTING';
    await incident.save();

    // Run Stage 2 Execution Graph asynchronously
    runExecutionGraph(incident._id).catch((err) => {
      console.error(`[Agent] Execution graph failed for ${incident._id}:`, err.message);
    });

    res.json({ success: true, incident });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reject', async (req, res, next) => {
  try {
    const parsed = RejectIncidentSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: parsed.error.flatten() });
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ success: false, error: 'Incident not found' });
    }
    if (incident.status !== 'AWAITING_APPROVAL') {
      return res.status(409).json({
        success: false,
        error: `Cannot reject incident in status '${incident.status}'. Must be AWAITING_APPROVAL.`,
      });
    }

    incident.status = 'REJECTED';
    incident.remediation.rejectionReason = parsed.data.reason;
    incident.traceLogs.push({
      node: 'hitl_gate',
      status: 'completed',
      durationMs: 0,
      message: `Human rejected remediation: "${parsed.data.reason}". Zero external actions executed.`,
      timestamp: new Date(),
    });
    await incident.save();

    res.json({ success: true, incident });
  } catch (err) {
    next(err);
  }
});

export default router;
