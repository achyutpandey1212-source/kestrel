# 03 â€” API & Database Schema Specification
**Product:** Kestrel  
**Version:** 1.0 (Zyrelyx MVP)  
**Base URL:** `http://localhost:5000/api` *(Production: `https://<render-app>.onrender.com/api`)*

---

## 1. MongoDB Mongoose Schemas

### 1.1 `Workspace` Collection (`workspaces`)
Single active workspace configuration for the MVP.

```js
{
  _id: ObjectId,
  name: { type: String, default: "Default Workspace" },
  githubRepo: { type: String, default: "" },          // Format: "owner/repo"
  discordWebhookUrl: { type: String, default: "" },   // Discord Incoming Webhook URL
  notificationEmail: { type: String, default: "" },   // Optional email alert
  n8nAlertWebhookUrl: { type: String, default: "" },  // Overrides env if set
  n8nExecuteWebhookUrl: { type: String, default: "" },
  createdAt: Date,
  updatedAt: Date
}
```

### 1.2 `Incident` Collection (`incidents`)

```js
{
  _id: ObjectId,
  fingerprint: { type: String, index: true },         // sha256(service + errorMessage + affectedFile)
  source: { type: String, enum: ["github", "sentry", "custom", "simulator"], default: "custom" },
  service: { type: String, required: true },          // e.g., "payment-service"
  environment: { type: String, default: "production" },
  errorMessage: { type: String, required: true },
  rawStackTrace: { type: String, required: true },
  compressedContext: { type: String, default: "" },   // Top 15 frames + file/line + commit diff
  commitSha: { type: String, default: "" },

  status: {
    type: String,
    enum: ["INGESTED", "COMPRESSING", "DIAGNOSING", "AWAITING_APPROVAL", "EXECUTING", "RESOLVED", "REJECTED", "FAILED"],
    default: "INGESTED"
  },

  diagnosis: {
    title: String,
    severity: { type: String, enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW"] },
    rootCauseSummary: String,
    affectedFile: String,
    lineNumber: Number,
    proposedFixCode: String,
    confidenceScore: Number,                          // 0 - 100
    riskLevel: { type: String, enum: ["SAFE", "RISKY"] },
    llmProvider: String                               // "gemini-2.5-flash" | "groq-llama-3.3-70b"
  },

  remediation: {
    alertSent: { type: Boolean, default: false },
    githubIssueUrl: { type: String, default: "" },
    githubIssueNumber: { type: Number, default: null },
    rejectionReason: { type: String, default: "" },
    resolvedAt: { type: Date, default: null }
  },

  traceLogs: [
    {
      node: String,                                   // "ingest" | "compress_context" | "diagnose_root_cause" | "hitl_gate" | "execute_remediation"
      status: { type: String, enum: ["started", "completed", "warning", "failed"] },
      durationMs: Number,
      message: String,
      timestamp: { type: Date, default: Date.now }
    }
  ],

  createdAt: Date,
  updatedAt: Date
}
```

---

## 2. Zod Validation Schemas

### 2.1 Incoming Webhook (`IngestWebhookSchema`)
```js
z.object({
  source: z.enum(["github", "sentry", "custom", "simulator"]).optional().default("custom"),
  service: z.string().min(1),
  environment: z.string().optional().default("production"),
  errorMessage: z.string().min(1),
  stackTrace: z.string().min(1),
  commitSha: z.string().optional().default("")
})
```

### 2.2 LLM Diagnosis Output (`DiagnosisOutputSchema`)
```js
z.object({
  title: z.string().min(3).max(120),
  severity: z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]),
  rootCauseSummary: z.string().min(10),
  affectedFile: z.string().min(1),
  lineNumber: z.number().int().nonnegative(),
  proposedFixCode: z.string().min(5),
  confidenceScore: z.number().min(0).max(100),
  riskLevel: z.enum(["SAFE", "RISKY"])
})
```

---

## 3. REST API Endpoints

### 3.1 Health Check
- **`GET /api/health`**
- **Response `200`:** `{ "ok": true, "db": "connected", "timestamp": "..." }`

### 3.2 Workspace Config
- **`GET /api/workspace`** â€” Returns the active workspace config (creates default if none exists).
- **`PUT /api/workspace`** â€” Updates `githubRepo`, `discordWebhookUrl`, `notificationEmail`, `n8nAlertWebhookUrl`, `n8nExecuteWebhookUrl`.
- **Response `200`:** `{ "success": true, "workspace": { ... } }`

### 3.3 Webhook Ingestion & Crash Simulator
- **`POST /api/webhooks/ingest`**
  - **Body:** Matches `IngestWebhookSchema`.
  - **Behavior:** Checks 5-min idempotency fingerprint â†’ saves `Incident` (`INGESTED`) â†’ kicks off LangGraph asynchronously â†’ returns immediately.
  - **Response `201` (or `200` if deduplicated):** `{ "success": true, "deduplicated": false, "incident": { ... } }`

- **`POST /api/incidents/simulate`**
  - **Body:** `{ "preset": "payment_500" | "db_pool_exhausted" | "jwt_auth_crash" }`
  - **Behavior:** Loads predefined realistic crash payload and routes it through the exact same `ingest` + LangGraph pipeline.
  - **Response `201`:** `{ "success": true, "incident": { ... } }`

### 3.4 Incident Feed & Detail
- **`GET /api/incidents`**
  - **Query:** Optional `?status=AWAITING_APPROVAL`
  - **Response `200`:** `{ "success": true, "incidents": [ ... ] }` (sorted newest first, max 50).

- **`GET /api/incidents/:id`**
  - **Response `200`:** `{ "success": true, "incident": { ... } }` (polled every 2s by frontend).

### 3.5 Human-in-the-Loop (HITL) Actions
- **`POST /api/incidents/:id/approve`**
  - **Guard:** Only allowed when `status === "AWAITING_APPROVAL"`.
  - **Behavior:** Sets `status = "EXECUTING"` â†’ triggers LangGraph `execute_remediation` node (n8n Stage 2 / fallback) â†’ creates GitHub Issue + Discord `âœ… Resolved` â†’ sets `status = "RESOLVED"`.
  - **Response `200`:** `{ "success": true, "incident": { ... } }`

- **`POST /api/incidents/:id/reject`**
  - **Body:** `{ "reason": "Optional human feedback" }`
  - **Guard:** Only allowed when `status === "AWAITING_APPROVAL"`.
  - **Behavior:** Sets `status = "REJECTED"`, stores `rejectionReason`, appends trace log. Zero external actions executed.
  - **Response `200`:** `{ "success": true, "incident": { ... } }`

