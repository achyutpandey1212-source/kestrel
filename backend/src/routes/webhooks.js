import { Router } from 'express';
import { IngestWebhookSchema } from '../validators/schemas.js';
import { ingestIncident } from '../services/ingestService.js';

const router = Router();

router.post('/ingest', async (req, res, next) => {
  try {
    const parsed = IngestWebhookSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: parsed.error.flatten() });
    }

    const userId = req.headers['x-user-id'] || 'global';
    const { incident, deduplicated } = await ingestIncident(parsed.data, { userId });
    res.status(deduplicated ? 200 : 201).json({
      success: true,
      deduplicated,
      incident,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
