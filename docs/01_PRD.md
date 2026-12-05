# 01 â€” Product Requirements Document (PRD)
**Product:** Kestrel â€” Autonomous Incident Diagnosis & Gated Remediation SaaS  
**Version:** 1.0 (Zyrelyx MVP)  
**Date:** December 5, 2026  

---

## 1. Problem Statement
Small engineering teams, startups (2â€“30 engineers), and solo founders waste **30â€“60 minutes per production incident** manually digging through raw error logs, recent GitHub commits, and Slack threads to identify what broke. Existing AI SRE platforms (Resolve.ai, Datadog Bits, NeuBird) are enterprise-only, require Kubernetes/Datadog, and cost \$20k+/yearâ€”leaving small teams with no lightweight, autonomous incident resolution tool.

## 2. Product Vision & Multi-Hackathon Roadmap
Kestrel is a lightweight, zero-config **Autonomous Incident Responder** that ingests error webhooks, compresses context, diagnoses root causes via **LangGraph**, and executes **Human-in-the-Loop (HITL) gated remediation** via **n8n**.
- **v1.0 (Zyrelyx MVP â€” Dec 7):** Core MERN + LangGraph + n8n autonomous diagnosis, HITL approval dashboard, and automated GitHub/Slack/Discord/Email execution.
- **v2.0 (ContextCon â€” Jan 17):** Persistent cross-incident memory & MCP Server (learns from past incidents & human rejections).
- **v3.0 (Twilio Voice AI â€” Jan 25):** Real-time Twilio Conversation Relay voice briefing & phone-based incident approval.

---

## 3. Users & System Actors
1. **Engineer / On-Call Lead (Primary Human User):** Configures workspace integrations (GitHub repo, Slack/Discord webhook), monitors the live Mission Control Dashboard, inspects AI root-cause analysis & patch code, and clicks **Approve** or **Reject**.
2. **Monitored App / Webhook Source (System Actor):** Sends JSON error payloads to `POST /api/webhooks/ingest` (or triggered via the dashboard's 1-click Crash Simulator).

---

## 4. Functional Requirements (MVP Scope)

### FR-1: Workspace Configuration
- Engineer can save and update workspace settings (stored in MongoDB):
  - GitHub Repository (`owner/repo`)
  - Slack or Discord Incoming Webhook URL
  - Notification Email address
- Works out of the box with sensible defaults/demo mode if optional fields are blank.

### FR-2: Unified Webhook Ingestion & Crash Simulator
- `POST /api/webhooks/ingest` accepts GitHub/Sentry-style or generic JSON error payloads, validates via Zod, and enforces **idempotency** (duplicate error hashes within a window do not spawn duplicate incidents).
- Dashboard includes a **1-Click Crash Simulator** with **3 realistic presets** so judges can test the full pipeline live without external setup:
  1. `Payment API 500` (Stripe webhook null pointer in checkout)
  2. `MongoDB Connection Pool Exhausted` (connection leak under load)
  3. `JWT Auth Middleware Crash` (malformed token unhandled exception)

### FR-3: Autonomous Context Compression & Root-Cause Diagnosis (LangGraph)
- **Context Compressor:** Trims raw stack traces to the top 15 relevant frames + extracts file path & line number + attaches recent commit diff (if GitHub repo is connected).
- **AI Diagnosis:** Uses **Gemini API (Free Tier)** as primary and **Groq Cloud (Llama 3.3 70B Free Tier)** as automatic fallback.
- Outputs strict structured JSON:
  - `title`, `severity` (`CRITICAL` | `HIGH` | `MEDIUM` | `LOW`)
  - `rootCauseSummary` (plain English)
  - `affectedFile` & `lineNumber`
  - `proposedFixCode` (concrete code patch)
  - `confidenceScore` (0â€“100)
  - `riskLevel` (`SAFE` | `RISKY`)

### FR-4: Stage 1 Auto-Alert (n8n)
- Immediately after diagnosis, Backend triggers n8n Workflow 1 (`kestrel-alert`), which posts:
  - Root cause summary + severity + patch preview + **1-click deep link** to the dashboard incident page â†’ **Slack / Discord** and **Email**.

### FR-5: Human-in-the-Loop (HITL) Approval Gate
- Incident pauses in `AWAITING_APPROVAL` state on the Mission Control Dashboard.
- **If Engineer clicks `APPROVE`:**
  - LangGraph resumes â†’ triggers n8n Workflow 2 (`kestrel-execute`) â†’ creates a real **GitHub Issue** with the full diagnosis & patch code + posts `"âœ… Fix Approved & Executed"` to Slack/Discord.
  - Incident status updates to `RESOLVED` with audit timestamp and GitHub Issue URL.
- **If Engineer clicks `REJECT`:**
  - Zero external changes are made.
  - Optional rejection reason is stored in MongoDB (for future v2.0 memory learning).
  - Incident status updates to `REJECTED` (escalated to human).

### FR-6: Live Mission Control Dashboard (MERN + Tailwind + GSAP)
- Displays live **5-node animated GSAP pipeline** (`Ingest â†’ Compress â†’ Diagnose â†’ HITL Gate â†’ Execute`) reflecting real-time incident status.
- Displays Incident Feed, Compressed Stack Trace, AI Diagnosis, Syntax-Highlighted Patch Code, Trace Logs (with latency per step), and **Approve / Reject** actions.

---

## 5. Non-Functional Requirements
- **Budget:** â‚¹0 total (100% free tiers: Vercel, Render, MongoDB Atlas M0, Gemini Free, Groq Free, n8n self-hosted/Docker, Slack/Discord Webhooks, GitHub REST API).
- **Speed:** End-to-end diagnosis from webhook ingest to `AWAITING_APPROVAL` in **< 10 seconds**.
- **Reliability:** Automatic LLM fallback (Gemini â†’ Groq), strict JSON schema validation, graceful degradation if n8n/Slack is unreachable (never crashes the main app).

---

## 6. Explicit Non-Goals (Cut from v1.0 MVP)
- Authentication uses **Firebase Auth** (Google Sign-In / Email-Password + 1-click Demo Mode for judges) — no complex multi-tenant RBAC/org billing.
- No Slack/Discord interactive slash-command bots (approval happens on the web dashboard).
- No direct production SSH/Kubernetes auto-deployments (remediation is safely gated via GitHub Issues + n8n).
- No WhatsApp Business API (paid/approval friction).

---

## 7. Acceptance Criteria (Definition of Done for Zyrelyx)
1. Live deployed Frontend (Vercel) + Backend (Render) + MongoDB Atlas working 24/7.
2. Clicking any Crash Simulator preset runs the full LangGraph pipeline, animates all nodes in GSAP, sends a real Slack/Discord alert, and pauses at `AWAITING_APPROVAL`.
3. Clicking **Approve** creates a real GitHub Issue (link shown in UI) and marks the incident `RESOLVED`.
4. Clicking **Reject** halts execution cleanly and marks the incident `REJECTED`.

