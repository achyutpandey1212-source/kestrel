# 05 — Frontend UI, Marketing & Design System Specification
**Product:** Kestrel — Autonomous Incident Diagnosis & Gated Remediation  
**Stack:** React 18 (Vite) + Tailwind CSS v4 + GSAP (`@gsap/react`) + Lenis (Landing only) + Firebase Auth + Lucide Icons + Axios  
**Default Theme:** Dark-first (`html.dark`), with Light Mode toggle via circular View Transition wipe.

---

## 1. Visual System & Tokens (Derived from `06_DESIGN_SYSTEM.md`)
- **Framed Sheet Shell:** `p-2 bg-page` (`#050505` dark / `#262626` light) framing a `rounded-3xl` (`24px`) `bg-surface` (`#101010` dark / `#FFFFFF` light) container.
- **Typography (Self-Hosted via Fontsource — Zero Layout Shift):**
  - **Display (`font-serif`):** `Fraunces Variable` (`font-weight: 300`, tight tracking `-0.06em` to `-0.08em`).
  - **UI & Body (`font-sans`):** `Inter Variable` (`400` / `500`, tracking `-0.01em` to `-0.02em`, hierarchy via opacity steps `100% / 70% / 60% / 40%`).
  - **Telemetry & Code (`font-mono`):** `DM Mono` (`400` / `500` for stack traces, patch diffs, latencies, commit SHAs).
- **Palette:**
  - **Kestrel Rust (Brand Accent):** `#FB7A3C` (dark) / `#C2410C` (light) — specular CTA & brand highlights.
  - **Semantic Status (Separated from Brand):** Critical `#EF4444`, Awaiting Approval `#F59E0B`, Resolved `#22C55E`, Muted/Rejected `#6B6F74`.

---

## 2. Two-Experience Flow
1. **Hormozi Value-Equation Landing View (`LandingView.jsx`):**
   - Lenis smooth scroll + subtle diagonal telemetry streaks + interactive incident-density dot-matrix `<canvas>` dissolve.
   - High-converting headline focused on **Dream Outcome + 18-Second Time Delay + Zero Kubernetes Effort**.
   - 3 interactive engineering proof cards (`max-w-[1112px]`, `gap-3`, `ring-1 ring-edge`) with hover micro-simulations.
   - Direct entry into **Mission Control** via **1-Click Live Demo** (instant judge access) or **Firebase Auth** (Google / Email Sign-In modal).
2. **Mission Control Workspace (`MissionControl.jsx`):**
   - Native crisp scroll (no wheel smoothing inside data panes).
   - **TopBar:** Kestrel geometric bird logo + wordmark, live API/MongoDB health badge, Crash Simulator presets, Workspace Settings modal trigger, Theme toggle, User/Auth pill.
   - **AgentPipelineGraph (`useGSAP`):** 5-node horizontal pipeline (`Ingest → Compress → Diagnose → Approval Gate → Execute`) with animated SVG connector drawing (`strokeDashoffset`) and node state transitions.
   - **IncidentFeed + IncidentDetailPanel + HitlActionBar + TraceLogConsole:** Full inspection of AI root cause, proposed code patch (with copy), compressed stack trace, 1-click Approve/Reject, and per-node millisecond audit logs.
