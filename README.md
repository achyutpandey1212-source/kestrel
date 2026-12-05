# Kestrel — Autonomous Incident Diagnosis & Gated Remediation

> **Your 2 AM production crash—diagnosed, patched, and ready to approve in 18 seconds.**

[![Live App](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=flat&logo=vercel)](https://kestrel-nu-mocha.vercel.app)
[![Demo Sandbox](https://img.shields.io/badge/Sandbox_Repo-GitHub_Issues-181717?style=flat&logo=github)](https://github.com/achyutpandey1212-source/kestrel-demo-sandbox/issues)
[![Stack](https://img.shields.io/badge/Stack-MERN_%2B_LangGraph_%2B_n8n-FB7A3C?style=flat)](#tech-stack)

**Kestrel** is a lightweight, zero-Kubernetes **Autonomous SRE Agent** built for startups (2–30 engineers) and solo founders. When a production crash webhook fires, Kestrel strips framework noise (**70%+ stack-trace compression**), isolates the exact broken file & line, generates a production-safe code patch via a **5-model LLM hot-failover chain**, alerts **Discord** via **n8n**, and pauses at a **Human-in-the-Loop (HITL) Approval Gate** before opening a real **GitHub Issue** with the fix.

---

## System Architecture

```mermaid
flowchart LR
    A["Webhook Source /<br/>1-Click Crash Simulator"] -->|"POST /api/webhooks/ingest"| B["Express API +<br/>Zod + SHA-256 Dedupe"]
    B -->|"Persist Per-User Incident"| C[("MongoDB Atlas")]
    B -->|"Async Invoke"| D["LangGraph 4-Node<br/>State Machine"]

    subgraph Brain["LangGraph AI Brain"]
        direction TB
        N1["1. compress_context<br/>(Strip noise + GitHub commit diff)"] --> N2["2. diagnose_root_cause<br/>(5-Model Gemini -> Groq Failover)"]
        N2 --> N3["3. hitl_gate<br/>(Pause: AWAITING_APPROVAL)"]
        N3 -->|"1-Click Human Approve"| N4["4. execute_remediation<br/>(Stage 2 Execution)"]
    end

    D --> N1
    N2 -->|"Stage 1 Alert"| E["n8n Cloud Automation<br/>(with Direct Fallback)"]
    N4 -->|"Stage 2 Execute"| E

    E -->|"Rich Embed + Deep Link"| F["Discord #incidents"]
    E -->|"Create Issue + Patch"| G["GitHub REST API"]

    H["React + Tailwind v4 + GSAP<br/>Mission Control UI"] <-->|"REST + 2s Polling +<br/>Render Cold-Start Queue"| B
```

### LangGraph Incident State Machine

```mermaid
stateDiagram-v2
    [*] --> INGESTED : Webhook / Simulator
    INGESTED --> COMPRESSING : Node 1 (compress_context)
    COMPRESSING --> DIAGNOSING : Node 2 (diagnose_root_cause)
    DIAGNOSING --> AWAITING_APPROVAL : Node 3 (n8n Stage 1 Alert)
    DIAGNOSING --> FAILED : All 5 LLMs unavailable
    AWAITING_APPROVAL --> EXECUTING : Engineer clicks Approve
    AWAITING_APPROVAL --> REJECTED : Engineer clicks Reject
    EXECUTING --> RESOLVED : Node 4 (GitHub Issue + Discord ✅)
    RESOLVED --> [*]
    REJECTED --> [*]
```

---

## Gallery

| Landing & Value Proposition | Mission Control — Live Pipeline |
| :---: | :---: |
| ![Kestrel Screenshot 1](frontend/public/gallery/Screenshot%202026-12-05%20231254.png) | ![Kestrel Screenshot 2](frontend/public/gallery/Screenshot%202026-12-05%20231342.png) |

| HITL Approval & Root-Cause Patch | Discord SRE Alert Embed |
| :---: | :---: |
| ![Kestrel Screenshot 3](frontend/public/gallery/Screenshot%202026-12-05%20231437.png) | ![Kestrel Screenshot 4](frontend/public/gallery/Screenshot%202026-12-05%20231511.png) |

| Resolved Pipeline & Audit Log | Auto-Created GitHub Issue |
| :---: | :---: |
| ![Kestrel Screenshot 5](frontend/public/gallery/Screenshot%202026-12-05%20231530.png) | ![Kestrel Screenshot 6](frontend/public/gallery/Screenshot%202026-12-05%20231558.png) |

---

## Key Engineering Highlights
- **Signal-Only Stack Compression:** Strips `node_modules` and `node:internal` frames (70%+ noise reduction) and attaches recent GitHub commit diffs before calling the LLM.
- **5-Model Cross-Provider Hot Failover:** `gemini-3.1-flash-lite` → `gemini-3-flash-preview` → `gemini-2.5-flash-lite` → `openai/gpt-oss-120b` (Groq) → `openai/gpt-oss-20b` (Groq), all enforced with strict **Zod JSON schemas**.
- **Human-in-the-Loop (HITL) Safety Lock:** AI never mutates repositories blindly; risky actions pause at `AWAITING_APPROVAL` until an engineer approves or rejects (logging rejection reasons for future memory learning).
- **Render Cold-Start Request Queue:** Frontend Axios interceptor detects `502/503/504` spin-up states, holds the request, polls `/api/health`, shows a live waking banner, and automatically replays the request once ready.
- **Per-User Workspace Isolation:** Firebase Auth (1-Click Anonymous Guest + Google/Email) scopes incident history per `uid`.

---

## Tech Stack
- **Frontend:** React 18 (Vite), Tailwind CSS v4, GSAP (`@gsap/react`), Lenis, Firebase Auth, Lucide Icons, Axios
- **Backend:** Node.js, Express, LangGraph (`@langchain/langgraph`), Zod, Mongoose (MongoDB Atlas)
- **AI & Automation:** Google Gemini API (`@google/genai`), Groq Cloud API, n8n Cloud (2-stage workflows), GitHub REST API, Discord Webhooks

---

## Local Setup

### 1. Clone & Install
```bash
git clone https://github.com/achyutpandey1212-source/kestrel.git
cd kestrel

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in both `backend/` and `frontend/`:

**`backend/.env`:**
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/kestrel
GEMINI_API_KEY=your_gemini_key
GROQ_API_KEY=your_groq_key
GITHUB_TOKEN=github_pat_your_token_with_issues_write
N8N_ALERT_WEBHOOK_URL=https://<workspace>.app.n8n.cloud/webhook/kestrel-alert
N8N_EXECUTE_WEBHOOK_URL=https://<workspace>.app.n8n.cloud/webhook/kestrel-execute
FRONTEND_URL=http://localhost:5173
```

**`frontend/.env`:**
```env
VITE_API_URL=http://localhost:5000/api
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

### 3. Import n8n Workflows
Import both 1-click JSON blueprints from `n8n/` into n8n Cloud or self-hosted n8n:
- `n8n/workflow_1_kestrel_alert.json`
- `n8n/workflow_2_kestrel_execute.json`

### 4. Run Locally
```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

---

## Roadmap
- **v1.0 (Live):** Core LangGraph 4-node diagnosis, n8n 2-stage remediation, GSAP Mission Control, Firebase Auth.
- **v2.0:** Persistent cross-incident memory & MCP Server (learning from past incidents and human rejections).
- **v3.0:** Twilio Conversation Relay live voice on-call briefing & phone-based incident approval.
