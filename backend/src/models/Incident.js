import mongoose from 'mongoose';

const traceLogSchema = new mongoose.Schema(
  {
    node: { type: String, required: true },
    status: {
      type: String,
      enum: ['started', 'completed', 'warning', 'failed'],
      required: true,
    },
    provider: { type: String, default: '' },
    durationMs: { type: Number, default: 0 },
    message: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    userId: { type: String, default: 'global', index: true },
    fingerprint: { type: String, index: true },
    source: {
      type: String,
      enum: ['github', 'sentry', 'custom', 'simulator'],
      default: 'custom',
    },
    service: { type: String, required: true, trim: true },
    environment: { type: String, default: 'production', trim: true },
    errorMessage: { type: String, required: true },
    rawStackTrace: { type: String, required: true },
    compressedContext: { type: String, default: '' },
    commitSha: { type: String, default: '' },

    status: {
      type: String,
      enum: [
        'INGESTED',
        'COMPRESSING',
        'DIAGNOSING',
        'AWAITING_APPROVAL',
        'EXECUTING',
        'RESOLVED',
        'REJECTED',
        'FAILED',
      ],
      default: 'INGESTED',
      index: true,
    },

    diagnosis: {
      title: String,
      severity: { type: String, enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] },
      rootCauseSummary: String,
      affectedFile: String,
      lineNumber: Number,
      proposedFixCode: String,
      confidenceScore: Number,
      riskLevel: { type: String, enum: ['SAFE', 'RISKY'] },
      llmProvider: String,
    },

    remediation: {
      alertSent: { type: Boolean, default: false },
      alertChannel: { type: String, default: '' },
      githubIssueUrl: { type: String, default: '' },
      githubIssueNumber: { type: Number, default: null },
      rejectionReason: { type: String, default: '' },
      resolvedAt: { type: Date, default: null },
    },

    traceLogs: [traceLogSchema],
  },
  { timestamps: true }
);

export const Incident = mongoose.model('Incident', incidentSchema);
