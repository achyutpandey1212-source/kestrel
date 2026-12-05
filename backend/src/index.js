import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB, getDbStatus } from './config/db.js';
import workspaceRoutes from './routes/workspace.js';
import webhookRoutes from './routes/webhooks.js';
import incidentRoutes from './routes/incidents.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'kestrel-backend',
    db: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/workspace', workspaceRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/incidents', incidentRoutes);

app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
  });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`[Kestrel] Backend listening on http://localhost:${PORT}`);
  });
});
