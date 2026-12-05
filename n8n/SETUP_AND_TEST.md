# Kestrel — n8n 3-Minute Setup & Test Guide

## 1. Import Both Workflows into n8n
1. Open **n8n Cloud** (14-day free trial) or local n8n (`npx n8n`).
2. Click **Workflows → Import from File** and import:
   - `workflow_1_kestrel_alert.json`
   - `workflow_2_kestrel_execute.json`
3. In **Workflow 2 (`Create GitHub Issue` node)**, either set `GITHUB_TOKEN` in n8n Environment Variables or paste your GitHub Personal Access Token (`repo` scope) in the `Authorization` header (`Bearer ghp_...`).
4. Toggle **Active** ON for both workflows and copy their **Production Webhook URLs** into `kestrel/backend/.env`:
   - `N8N_ALERT_WEBHOOK_URL=https://<your-n8n>/webhook/kestrel-alert`
   - `N8N_EXECUTE_WEBHOOK_URL=https://<your-n8n>/webhook/kestrel-execute`

## 2. Quick Test (PowerShell)
```powershell
$body = @{
  incidentId = "test-001"
  service = "payment-service"
  severity = "CRITICAL"
  title = "Stripe Webhook Null Pointer"
  rootCauseSummary = "Guest checkout payload lacks customer.id"
  affectedFile = "src/controllers/checkout.js"
  lineNumber = 42
  confidenceScore = 95
  dashboardUrl = "http://localhost:5173/?incident=test-001"
  discordWebhookUrl = "YOUR_DISCORD_WEBHOOK_URL"
} | ConvertTo-Json

Invoke-RestMethod -Method Post -Uri "YOUR_N8N_ALERT_WEBHOOK_URL" -ContentType "application/json" -Body $body
```
