import { z } from 'zod';

export const IngestWebhookSchema = z.object({
  source: z.enum(['github', 'sentry', 'custom', 'simulator']).optional().default('custom'),
  service: z.string().min(1, 'service is required'),
  environment: z.string().optional().default('production'),
  errorMessage: z.string().min(1, 'errorMessage is required'),
  stackTrace: z.string().min(1, 'stackTrace is required'),
  commitSha: z.string().optional().default(''),
});

export const DiagnosisOutputSchema = z.object({
  title: z.string().min(3).max(140),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  rootCauseSummary: z.string().min(10),
  affectedFile: z.string().min(1),
  lineNumber: z.coerce.number().int().nonnegative().default(0),
  proposedFixCode: z.string().min(5),
  confidenceScore: z.coerce.number().min(0).max(100),
  riskLevel: z.enum(['SAFE', 'RISKY']),
});

export const SimulatePresetSchema = z.object({
  preset: z.enum(['payment_500', 'db_pool_exhausted', 'jwt_auth_crash']),
});

export const WorkspaceUpdateSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  githubRepo: z.string().max(120).optional(),
  discordWebhookUrl: z.string().max(300).optional(),
  notificationEmail: z.string().max(120).optional(),
  n8nAlertWebhookUrl: z.string().max(300).optional(),
  n8nExecuteWebhookUrl: z.string().max(300).optional(),
});

export const RejectIncidentSchema = z.object({
  reason: z.string().max(500).optional().default('Rejected by on-call engineer'),
});
