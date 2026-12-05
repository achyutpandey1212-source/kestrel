# 04 â€” n8n Workflows Specification
**Product:** Kestrel  
**Version:** 1.0 (Zyrelyx MVP)  
**Hosting:** n8n Cloud (14-day free trial) or Docker/Render  

---

## 1. Overview (2 Modular Workflows)
Kestrel separates **Alerting** from **Execution** so no risky action ever fires without Human-in-the-Loop (HITL) approval:

1. **Workflow 1 (`kestrel-alert`):** Fired automatically when LangGraph finishes diagnosis (`AWAITING_APPROVAL`). Sends a rich **Discord Embed** + optional **Email** with a 1-click link to the Mission Control dashboard.
2. **Workflow 2 (`kestrel-execute`):** Fired *only* when the Engineer clicks **Approve**. Creates a real **GitHub Issue** containing the root cause + patch code, posts **`âœ… Approved & Executed`** to Discord, and returns the created `githubIssueUrl` back to the Backend.

---

## 2. Workflow 1: `kestrel-alert` (Stage 1 â€” Auto-Alert)

### Trigger
- **Node:** `Webhook` (Method: `POST`, Path: `/webhook/kestrel-alert`, Response Mode: `Immediately`)

### Input JSON Payload (Backend â†’ n8n)
```json
{
  "incidentId": "6751a2b3c4d5e6f708192021",
  "service": "payment-service",
  "severity": "CRITICAL",
  "title": "Null Pointer Dereference in Stripe Webhook Handler",
  "rootCauseSummary": "req.body.data.object.customer is undefined when invoice.payment_failed fires for guest checkouts.",
  "affectedFile": "src/controllers/checkout.js",
  "lineNumber": 42,
  "confidenceScore": 94,
  "dashboardUrl": "https://kestrel.vercel.app/incidents/6751a2b3c4d5e6f708192021",
  "discordWebhookUrl": "https://discord.com/api/webhooks/...",
  "notificationEmail": "oncall@example.com"
}
```

### Node-by-Node Flow in n8n
1. **Webhook (`POST /webhook/kestrel-alert`)** â€” Receives payload above.
2. **HTTP Request (Discord Embed):**
   - Method: `POST`
   - URL: `{{ $json.body.discordWebhookUrl }}`
   - Body (JSON):
     ```json
     {
       "username": "Kestrel",
       "embeds": [
         {
           "title": "ðŸš¨ [{{ $json.body.severity }}] {{ $json.body.title }}",
           "description": "**Service:** `{{ $json.body.service }}`\n**File:** `{{ $json.body.affectedFile }}:{{ $json.body.lineNumber }}`\n**Confidence:** {{ $json.body.confidenceScore }}%\n\n**Root Cause:**\n{{ $json.body.rootCauseSummary }}\n\nðŸ‘‰ **[Review Patch & Approve/Reject on Mission Control]({{ $json.body.dashboardUrl }})**",
           "color": 15548997
         }
       ]
     }
     ```
3. *(Optional)* **IF Node** (`notificationEmail` is not empty) â†’ **Gmail / SMTP Node** sending the same summary + deep link.

---

## 3. Workflow 2: `kestrel-execute` (Stage 2 â€” Gated Execution)

### Trigger
- **Node:** `Webhook` (Method: `POST`, Path: `/webhook/kestrel-execute`, Response Mode: `Using 'Respond to Webhook' Node`)

### Input JSON Payload (Backend â†’ n8n)
```json
{
  "incidentId": "6751a2b3c4d5e6f708192021",
  "service": "payment-service",
  "severity": "CRITICAL",
  "title": "Null Pointer Dereference in Stripe Webhook Handler",
  "rootCauseSummary": "req.body.data.object.customer is undefined when invoice.payment_failed fires for guest checkouts.",
  "affectedFile": "src/controllers/checkout.js",
  "lineNumber": 42,
  "proposedFixCode": "const customerId = req.body?.data?.object?.customer ?? null;\nif (!customerId) return res.status(200).json({ ignored: true });",
  "githubRepo": "owner/repo",
  "discordWebhookUrl": "https://discord.com/api/webhooks/...",
  "dashboardUrl": "https://kestrel.vercel.app/incidents/6751a2b3c4d5e6f708192021"
}
```

### Node-by-Node Flow in n8n
1. **Webhook (`POST /webhook/kestrel-execute`)** â€” Receives payload.
2. **HTTP Request (GitHub Create Issue):**
   - Method: `POST`
   - URL: `https://api.github.com/repos/{{ $json.body.githubRepo }}/issues`
   - Headers:
     - `Authorization`: `Bearer {{ $env.GITHUB_TOKEN }}` *(or n8n GitHub Credential)*
     - `Accept`: `application/vnd.github+json`
   - Body (JSON):
     ```json
     {
       "title": "[Kestrel] {{ $json.body.title }}",
       "body": "### Root Cause\n{{ $json.body.rootCauseSummary }}\n\n**File:** `{{ $json.body.affectedFile }}:{{ $json.body.lineNumber }}`\n**Severity:** `{{ $json.body.severity }}`\n\n### Proposed Fix Patch\n```js\n{{ $json.body.proposedFixCode }}\n```\n\n[View Full Agent Trace]({{ $json.body.dashboardUrl }})"
     }
     ```
3. **HTTP Request (Discord Resolved Embed):**
   - Method: `POST`
   - URL: `{{ $json.body.discordWebhookUrl }}`
   - Color: `5763719` (Green)
   - Description: `"âœ… **Fix Approved & Executed** for **{{ $json.body.title }}**\nðŸ”— GitHub Issue Created: {{ $node['GitHub Create Issue'].json.html_url }}"`
4. **Respond to Webhook:**
   - Returns JSON to Backend:
     ```json
     {
       "success": true,
       "githubIssueUrl": "{{ $node['GitHub Create Issue'].json.html_url }}",
       "githubIssueNumber": "{{ $node['GitHub Create Issue'].json.number }}"
     }
     ```

---

## 4. Fallback Guarantee (Backend-Side)
If `N8N_ALERT_WEBHOOK_URL` or `N8N_EXECUTE_WEBHOOK_URL` is unset or times out (> 6s), Backend automatically executes the exact same Discord Webhook POST and GitHub Issue POST directly via `axios` and logs `"n8n unreachable â€” executed via direct fallback"` in `traceLogs[]`.

