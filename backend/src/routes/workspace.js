import { Router } from 'express';
import { Workspace } from '../models/Workspace.js';
import { WorkspaceUpdateSchema } from '../validators/schemas.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    let workspace = await Workspace.findOne();
    if (!workspace) {
      workspace = await Workspace.create({ name: 'Kestrel Workspace' });
    }
    res.json({ success: true, workspace });
  } catch (err) {
    next(err);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const parsed = WorkspaceUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: parsed.error.flatten() });
    }

    let workspace = await Workspace.findOne();
    if (!workspace) {
      workspace = await Workspace.create(parsed.data);
    } else {
      Object.assign(workspace, parsed.data);
      await workspace.save();
    }

    res.json({ success: true, workspace });
  } catch (err) {
    next(err);
  }
});

export default router;
