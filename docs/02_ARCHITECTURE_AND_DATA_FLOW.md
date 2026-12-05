# 02 â€” System Architecture & Data Flow
**Product:** Kestrel  
**Version:** 1.0 (Zyrelyx MVP)  

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    A["Webhook Source /<br/>Crash Simulator"] -->|"POST /api/webhooks/ingest"| B["Express API +<br/>Zod Normalizer"]
    B -->|"Persist Incident"| C[("MongoDB Atlas M0")]
    B -->|"Trigger Graph"| D["LangGraph 4-Node<br/>State Machine"]

    subgraph Brain["LangGraph AI Brain"]
        direction TB
        N1["1. compress_context<br/>(Trim trace + GitHub diff)"] --> N2["2. diagnose_root_cause<br/>(Gemini 2.5 Flash -> Groq Fallback)"]
        N2 --> N3["3. hitl_gate<br/>(Pause: AWAITING_APPROVAL)"]
        N3 -->|"Human Approves"| N4["4. execute_remediation<br/>(Dispatch n8n Execute)"]
    end

    D --> N1
    N2 -->|"Stage 1 Alert"| E["n8n Automation Engine"]
    N4 -->|"Stage 2 Execute"| E

    E -->|"Embed Alert + Link"| F["Discord Webhook / Email"]
    E -->|"Create Issue + Patch"| G["GitHub REST API"]

    H["React + Tailwind + GSAP<br/>Mission Control UI"] <-->|"REST + 2s Polling"| B
```

---

## 2. Incident State Machine (Exact Transitions)

Every incident in MongoDB moves through strictly defined statesâ€”no ad-hoc strings:

| State | Trigger | Next Possible States | What Happens |
| :--- | :--- | :--- | :--- |
| `INGESTED` | Webhook or Simulator received | `COMPRESSING` | Payload validated by Zod, idempotency hash checked, saved to MongoDB. |
| `COMPRESSING` | LangGraph Node 1 starts | `DIAGNOSING` | Stack trace trimmed to top 15 frames; file/line extracted; optional GitHub commit diff fetched. |
| `DIAGNOSING` | LangGraph Node 2 starts | `AWAITING_APPROVAL` / `FAILED` | Gemini 2.5 Flash generates structured JSON diagnosis + patch (auto-fallback to Groq Llama 3.3 70B on error/rate-limit). |
| `AWAITING_APPROVAL` | Diagnosis saved + Stage 1 Alert sent | `EXECUTING` / `REJECTED` | n8n Stage 1 posts Discord embed + deep link. Graph pauses for human decision. |
| `EXECUTING` | Engineer clicks **Approve** | `RESOLVED` / `FAILED` | LangGraph resumes â†’ calls n8n Stage 2 (`kestrel-execute`) â†’ creates GitHub Issue + posts `âœ… Resolved` to Discord. |
| `RESOLVED` | n8n Stage 2 succeeds | *(Terminal)* | `githubIssueUrl` and `resolvedAt` saved to MongoDB. |
| `REJECTED` | Engineer clicks **Reject** | *(Terminal)* | Zero external actions taken; `rejectionReason` logged for v2.0 memory learning. |
| `FAILED` | Unrecoverable error | *(Terminal)* | Error logged in `traceLogs[]`; UI shows clear retry option. |

---

## 3. Reliability & Fallback Design (Zero-Crash Demo Guarantee)
1. **LLM Fallback Chain:**
   - Primary: `Gemini 2.5 Flash` (structured JSON mode, timeout 12s).
   - Fallback: `Groq Cloud (llama-3.3-70b-versatile)` if Gemini returns 429/5xx or times out.
   - All LLM outputs are parsed and validated through **Zod** before saving.
2. **Idempotency Guard:**
   - Compute `fingerprint = sha256(service + errorMessage + affectedFile)`.
   - If an identical `fingerprint` exists in `INGESTED | DIAGNOSING | AWAITING_APPROVAL` within the last 5 minutes, return the existing incident instead of duplicating.
3. **n8n Graceful Degradation:**
   - Backend calls n8n webhooks with a 6s timeout.
   - If n8n is unreachable (e.g., sleeping container), Backend logs a warning in `traceLogs[]` and falls back to direct HTTP POST to the configured Discord Webhook / GitHub API so the live demo **never breaks**.

---

## 4. Trace Logging (For GSAP Live Visualization)
Every LangGraph node appends a structured entry to `incident.traceLogs`:
```json
{
  "node": "diagnose_root_cause",
  "status": "completed",
  "provider": "gemini-2.5-flash",
  "durationMs": 1420,
  "message": "Identified null dereference in checkout.js:42 (94% confidence)",
  "timestamp": "2026-12-05T12:30:01Z"
}
```
The Frontend polls `GET /api/incidents/:id` every **2 seconds** while status is active, driving the GSAP 5-node pipeline animation smoothly.

---

## 5. Modularity for Future Hackathons (Zero Rewrite)
- **ContextCon (v2.0):** Add a `retrieve_memory` node right after `compress_context` (queries MCP server / vector store for past resolved & rejected incidents).
- **Twilio Voice AI (v3.0):** Add a `voice_escalation` adapter triggered at `AWAITING_APPROVAL` that calls the on-call engineer via Twilio Conversation Relay and hits the exact same `POST /api/incidents/:id/approve` endpoint.

