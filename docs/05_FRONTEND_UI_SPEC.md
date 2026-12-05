# 05 â€” Frontend UI & GSAP Specification
**Product:** Kestrel â€” Mission Control Dashboard  
**Stack:** React (Vite) + Tailwind CSS + GSAP + Lucide Icons + Axios  
**Aesthetic:** Dark-Mode DevOps Mission Control (`#090D16` background, `#111827` surface cards, `#1E293B` subtle borders, crisp monospace trace logs, Emerald/Amber/Crimson status accents).

---

## 1. Component Tree (`/frontend/src/`)

```text
src/
â”œâ”€â”€ api/
â”‚   â””â”€â”€ client.js                  # Axios instance (VITE_API_URL) + endpoint helpers
â”œâ”€â”€ components/
â”‚   â”œâ”€â”€ TopBar.jsx                 # Logo, live DB/API status pill, "Workspace Config" button
â”‚   â”œâ”€â”€ CrashSimulatorBar.jsx      # 3 one-click crash preset buttons + "Custom Webhook" modal
â”‚   â”œâ”€â”€ IncidentFeed.jsx           # Left sidebar: scrollable list of incidents with severity badges
â”‚   â”œâ”€â”€ AgentPipelineGraph.jsx     # Center-top: 5-node GSAP animated LangGraph execution pipeline
â”‚   â”œâ”€â”€ IncidentDetailPanel.jsx    # Center-bottom: Root Cause, Compressed Stack Trace, Patch Code Viewer
â”‚   â”œâ”€â”€ HitlActionBar.jsx          # Approve (Green) / Reject (Red + optional reason input) bar
â”‚   â”œâ”€â”€ TraceLogConsole.jsx        # Monospace live audit log showing node latencies & LLM provider
â”‚   â””â”€â”€ WorkspaceModal.jsx         # Modal to save GitHub Repo, Discord Webhook, Email, n8n URLs
â”œâ”€â”€ App.jsx                        # Main 2-column Mission Control layout + 2s polling controller
â””â”€â”€ main.jsx
```

---

## 2. Live 5-Node GSAP Pipeline (`AgentPipelineGraph.jsx`)

Displays 5 connected horizontal nodes:
1. **`INGEST`** (Webhook / Simulator)
2. **`COMPRESS`** (Context Trimmer)
3. **`DIAGNOSE`** (Gemini / Groq AI)
4. **`HITL GATE`** (Human Approval)
5. **`EXECUTE`** (n8n â†’ GitHub & Discord)

### Visual & GSAP Animation States
| Incident Status | Active Node | GSAP Animation |
| :--- | :--- | :--- |
| `INGESTED` | Node 1 (`INGEST`) | Pulse ring + connector line 1â†’2 draws left-to-right (`scaleX: 0 â†’ 1`) |
| `COMPRESSING` | Node 2 (`COMPRESS`) | Active cyan glow + spinner |
| `DIAGNOSING` | Node 3 (`DIAGNOSE`) | Active purple glow + connector 2â†’3 filled |
| `AWAITING_APPROVAL` | Node 4 (`HITL GATE`) | **Amber pulsing border** + `HitlActionBar` slides in (`y: 16 â†’ 0, opacity: 0 â†’ 1`) |
| `EXECUTING` | Node 5 (`EXECUTE`) | Active blue glow + connector 4â†’5 draws |
| `RESOLVED` | All 5 Green | Emerald checkmarks across all 5 nodes + GitHub Issue link badge pops in |
| `REJECTED` | Node 4 Red | Red halted badge on `HITL GATE`; Node 5 stays dimmed/skipped |
| `FAILED` | Failed Node Red | Crimson border + error banner |

---

## 3. Crash Simulator Presets (`CrashSimulatorBar.jsx`)

3 one-click buttons so judges can test the entire autonomous loop in 1 second:
1. **`ðŸ’³ Payment API 500`** (`preset: "payment_500"`) â€” Stripe webhook null pointer on guest checkout (`src/controllers/checkout.js:42`).
2. **`ðŸ—„ï¸ DB Pool Exhausted`** (`preset: "db_pool_exhausted"`) â€” MongoDB connection leak under spike (`src/db/pool.js:88`).
3. **`ðŸ” JWT Auth Crash`** (`preset: "jwt_auth_crash"`) â€” Unhandled `JsonWebTokenError` crashing auth middleware (`src/middleware/auth.js:27`).

---

## 4. Polling & State Synchronization (`App.jsx`)
- On mount: `GET /api/incidents` + `GET /api/workspace`.
- Whenever the selected incident has a non-terminal status (`INGESTED`, `COMPRESSING`, `DIAGNOSING`, `EXECUTING`), poll `GET /api/incidents/:id` every **2,000 ms**.
- Stop polling automatically once status reaches `AWAITING_APPROVAL`, `RESOLVED`, `REJECTED`, or `FAILED`.
- Clicking **Approve** calls `POST /api/incidents/:id/approve` and immediately resumes 2s polling until `RESOLVED`.
- Clicking **Reject** calls `POST /api/incidents/:id/reject` with optional `{ reason }` and updates UI immediately to `REJECTED`.

---

## 5. Environment Variables (`/frontend/.env`)
```env
VITE_API_URL=http://localhost:5000/api
```
*(In Vercel production, set `VITE_API_URL=https://<render-backend>.onrender.com/api`.)*

