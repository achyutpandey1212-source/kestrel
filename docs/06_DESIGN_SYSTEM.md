# 06 — Design System Study & Kestrel Adaptation
**Reference studied:** https://divyanshsharma.com (public portfolio by a fellow MSIT student)
**Purpose:** Learn *why* it feels clean and fast, then adapt the principles for Kestrel. We borrow the **craft**, not his brand, copy, avatar, logos or illustrations.

> **Evidence labels used below:** **[Observed]** = read directly from the site's shipped HTML/CSS/JS or screenshots. **[Inferred]** = my conclusion from that evidence. **[Unknown]** = could not be confirmed.

---

## 1. How the reference is built

| Layer | Finding | Evidence |
| :--- | :--- | :--- |
| Framework | **Next.js (App Router)** on **Vercel** | [Observed] `/_next/static/*`, `x-vercel-id`, `X-Matched-Path` headers |
| Styling | **Tailwind CSS v3** + CSS-variable color tokens (shadcn-style) | [Observed] utility classes, `rgb(var(--v2-*)/alpha)` color definitions |
| Smooth scroll | **Lenis** (`html.lenis`, `lerp` default 0.1, `smoothWheel` on) | [Observed] class on `<html>`, Lenis options in chunk `108-*.js` |
| Theming | **next-themes**, class-based `.light` / `.dark`, View-Transitions circular wipe | [Observed] ThemeProvider in layout chunk, `startViewTransition` in a chunk |
| UI primitives | **Radix** tooltip, **lucide** icons | [Observed] chunk fingerprints |
| Analytics | PostHog (proxied via `/pulse`) | [Observed] layout chunk |
| Motion | Mostly **CSS** keyframes/transitions + IntersectionObserver reveals + a few `<canvas>` 2D effects. **No GSAP, no Framer Motion, no Three.js detected** | [Observed] no library signatures for them |
| Images | `next/image` with `fetchPriority="high"` on the hero avatar, `loading="lazy"` elsewhere | [Observed] |
| Fonts | `next/font/google`, `font-display: swap`, **metric-matched fallback faces** (`size-adjust`, `ascent-override`) | [Observed] `@font-face` fallbacks in CSS |

**Why it feels smooth [Inferred]:** it animates almost only `transform` and `opacity`, gates animation behind IntersectionObserver or hover, ships four fonts with zero layout shift, and keeps the DOM very flat (flex-only layout: 271 `flex` vs 2 `grid`).

---

## 2. Typography (the single biggest reason it looks "expensive")

**Four-font system [Observed]:**

| Role | Font | Used for | Key settings |
| :--- | :--- | :--- | :--- |
| Display / headings | **Fraunces** (variable serif) | H1, H2 | `font-weight: 300` (light), **tight negative tracking −0.06em to −0.08em**, line-height 1.02–1.2 |
| UI / body | **Inter** (variable) | H3, paragraphs, nav, buttons | 15–16px body, tracking −0.01em to −0.03em, weights 400/500 |
| Labels / data | **DM Mono** (400, 500) | eyebrows, dates, pills, code-ish metadata | 11–13px, **UPPERCASE**, tracking +0.06em to +0.18em |
| Accent | **Caveat** (handwriting) | rare decorative notes only | used sparingly |

**Type scale [Observed, from classes + browser measurements]:**
- Hero H1: `clamp(1.875rem, 4vw, 4rem)` → ~57.6px at 1440, weight 300, tracking −0.08em
- Big section H2: `clamp(1.875rem, 5.4vw, 4.25rem)` → 68px, line-height 1.02, tracking −0.06em
- Small section H2: `clamp(1.5rem, 3vw, 2.375rem)` → 38px, tracking −0.06em
- H3: 17px → 20px, weight 500, tracking −0.02em
- Body: 13.5px mobile → 15px desktop, line-height 1.55, color at **60% opacity**
- Mono label: 13px uppercase, tracking 0.14em

**Pattern worth stealing [Inferred]:** a *light, tightly-tracked serif* for emotion + a *neutral sans* for reading + a *mono* for anything that is "data/system". Three voices, each with one job.

---

## 3. Color system [Observed]

Everything is a CSS variable stored as bare RGB so Tailwind opacity modifiers work (`text-ink-muted/60`).

| Token | Light | Dark | Role |
| :--- | :--- | :--- | :--- |
| `--v2-page` | `38 38 38` | `5 5 5` | Outer **bezel** around the app sheet |
| `--v2-surface` | `255 255 255` | `16 16 16` | Main sheet / cards |
| `--v2-raised` | `246 246 246` | `23 23 23` | Hover fills, raised areas |
| `--v2-ink` | `15 15 15` | `244 244 245` | Primary text |
| `--v2-ink-muted` | `49 51 54` | `200 202 205` | Secondary text (used at /40 /60 /70) |
| `--v2-ink-faint` | `172 172 172` | `107 111 116` | Tertiary / placeholders |
| `--v2-accent` | `250 104 0` | `255 122 47` | Single accent (CTA, highlights) |
| `--v2-border` | `227 227 227` | `38 38 38` | Solid borders |
| `--v2-dashed` | `216 216 216` | `48 48 48` | Dashed borders / rings |
| `--v2-hairline` | `213 213 213` | `42 42 42` | 1px dividers |
| `--v2-pill` | `237 237 237` | `29 29 29` | Pill backgrounds |

**Rules [Inferred]:** one accent only; gray scale does all the work; hierarchy comes from **opacity steps of the same ink color** (100 → 70 → 60 → 40) instead of many different grays; dark mode is near-black, not blue-black.

---

## 4. Layout, spacing & negative space [Observed]

- **The "framed sheet":** `<main class="p-2">` over `bg-page` with sections as `bg-surface` inside a `rounded-3xl` sheet. The 8px dark bezel makes the whole site feel like a physical card/device.
- **Content column:** `max-w-[1112px]` centered (footer 1080px). Long copy capped at `68ch`; headings capped at `16ch`.
- **Section rhythm:** `py-14` mobile → **`py-20` (80px)** desktop, `px-6` → `px-9` (36px). Writing section gets extra bottom space (143px).
- **Gaps:** `gap-3` (12px) is the workhorse (59 uses); cards sit in a 3-column grid with 12px gaps; stacked blocks use `gap-8` (32px).
- **Radii hierarchy:** 10px (buttons/pills) → 12px (small cards) → 14px (project cards) → 24px (sheet) → 38px (big CTA). Full-round only for tags.
- **Borders:** 1px hairlines everywhere; **dashed** borders reserved for "system/craft" things (timeline rail, tool cards).
- **Shadows:** very soft, two-layer, low opacity (`0 1px 2px rgba(0,0,0,.04), 0 4px 12px -4px rgba(0,0,0,.08)`); in dark mode add an inset 1px top highlight `rgba(255,255,255,.06)`.

---

## 5. Motion & interaction [Observed unless noted]

| Pattern | Spec |
| :--- | :--- |
| Durations | 150ms (micro), 200ms (colors), 300ms (cards, nav), 500ms (image/grayscale), 700ms (reveals) |
| Reveal on scroll | `opacity 0→1` + `translateY(32px)→0`, **0.7s `cubic-bezier(.22,.61,.36,1)`**, triggered by IntersectionObserver |
| Line drawing | `ink-draw`: `stroke-dashoffset 100→0`, **0.62s `cubic-bezier(.32,.72,.4,1)`** |
| Button hover | `scale(1.03)`, 200ms; layered warm glow + inset highlights on the primary CTA |
| Card hover | soft deep shadow `0 18px 40px -24px rgba(0,0,0,.35)`; internal mini-animation wakes up |
| Nav pill hover | lifts `-1px`, inverts to solid ink |
| Marquee hover | pauses, card lifts `-2px`, dashed→solid border tinted with the tool's brand color |
| Ambient | ~15 diagonal "meteor" hairlines drifting (6–10.5s linear loops); bottom-of-hero `<canvas>` dot-matrix dissolve; dot-grain overlay (opacity .07/.1) |
| Smooth scroll | Lenis; `::-webkit-scrollbar { display:none }` |
| Accessibility [Inferred] | `motion-reduce:transition-none` present on menus |
| Hit areas | `.tap-area` expands click targets with `::after` insets without changing visual size |

**Not found [Unknown / not present]:** custom cursor (only an unused easter-egg class), scroll-jacking, parallax.

---

## 6. Components worth learning from

1. **Floating pill nav** — 40px-tall controls, soft shadow + inner highlight, hover inversion.
2. **Mono eyebrow + serif headline + muted sentence** stack above every section.
3. **Cards with a live micro-simulation** instead of screenshots (animates on hover/in-view only).
4. **Dashed vertical rail** linking timeline items (repeating-linear-gradient, 5px dash / 6px gap).
5. **Status/meta in mono**, titles in sans-medium, descriptions at 60% opacity.
6. **Glow-from-below CTA card** (radial gradients at bottom corners) with a large rounded radius.

---

## 7. Kestrel adaptation (what we keep, change and add)

### 7.1 Principles we adopt 1:1
1. **Framed sheet** (8px bezel, 24px radius sheet) as the app shell.
2. **Token system**: bare-RGB CSS variables → Tailwind v4 `@theme` colors; opacity-stepped ink.
3. **Three-voice type system**: Fraunces (light, −0.06em) / Inter / DM Mono uppercase.
4. **Hairline + soft-shadow** cards; dashed only for "pipeline/system" elements.
5. **Transform/opacity-only** animation, IntersectionObserver gating, `prefers-reduced-motion` respected.
6. **Generous negative space**: 80px section rhythm on marketing screens, 20–24px padding inside dashboard cards.

### 7.2 Where Kestrel deliberately differs (our needs ≠ a portfolio)
| Topic | His site | Kestrel |
| :--- | :--- | :--- |
| Framework | Next.js | **React + Vite + Tailwind v4** (already scaffolded). SPA is fine; the live URL only needs to load fast. |
| Animation engine | CSS only | **GSAP** for the pipeline graph, reveals and number tickers (matches your stack + the hackathon story) |
| Smooth scroll | Lenis everywhere | Lenis **only on landing/login**. Dashboard panes use **native scroll** (data panels with nested scroll feel worse with smoothed wheel). |
| Accent | Orange | Our own accent so the brand is distinct (see 7.3) |
| Density | Airy, editorial | Airy **shell**, but compact **data cards** (13px mono metadata, 14–15px body) |
| Status semantics | none | Dedicated semantic colors (Critical/High/Medium/Low, Resolved, Rejected) that are **never** the brand accent |
| Fonts | next/font | **Self-hosted via `@fontsource-variable/fraunces`, `@fontsource-variable/inter`, `@fontsource/dm-mono`** (no external font request, fewer layout shifts). Skip Caveat (not needed). |

### 7.3 Proposed Kestrel tokens (draft for your approval)
- Neutrals: reuse the exact gray scale above (it is generic grayscale, not brand-specific).
- **Brand accent: "Kestrel Rust"** — light `194 65 12` (#C2410C), dark `251 122 60` (#FB7A3C). Inspired by the bird's rust-colored plumage; warmer/deeper than his bright orange so it reads as its own identity.
- Semantic: Critical `220 38 38` / High `234 88 12`→ **use amber** `217 119 6` to avoid clashing with accent / Medium `37 99 235` / Low `107 111 116` / Resolved `22 163 74` / Rejected `107 111 116`.
- Dark is the **default theme** (DevOps mission-control feel), light supported via toggle with the same circular View-Transition wipe.

### 7.4 Screen-by-screen mapping
| Screen | Design translation |
| :--- | :--- |
| **Landing + Login (Firebase)** | Centered Fraunces hero (light, −0.08em), one primary CTA ("Sign in with Google"), a secondary "Try live demo" (demo mode for judges), telemetry-streak background (our version of the meteors), bottom-edge **dot-matrix canvas that represents incident density**, Lenis scrolling. |
| **Mission Control (main app)** | Framed sheet shell. Left: incident feed (mono eyebrow "INCIDENTS", cards with severity pill + service in mono). Center: **Agent Pipeline** — 5 nodes joined by dashed rails that **draw themselves** (`ink-draw`, 0.62s) as each LangGraph node completes (GSAP `strokeDashoffset`, timeline per status). Right/below: diagnosis, compressed trace, patch viewer, Approve/Reject. |
| **Crash Simulator** | Floating pill bar (like his nav pill): three preset chips in DM Mono. |
| **Incident detail** | Mono eyebrow (status) → Fraunces title → muted root-cause paragraph (60% ink) → code block in DM Mono on `bg-raised` with hairline ring. |
| **HITL bar** | Primary Approve (accent, layered glow like his CTA), Reject as ghost pill; slides in with the 0.7s reveal easing. |
| **Trace log** | DM Mono 12px rows, timestamps at 40% ink, provider tag as mono pill. |
| **Workspace settings** | Radix-style modal: 24px radius, hairline border, soft shadow, 200ms fade+scale(.98→1). |
| **Logo** | Minimal kestrel-in-flight monogram (single-stroke SVG), animated stroke draw on load, reused as favicon. |

### 7.5 Performance budget (to match his smoothness)
1. Animate only `transform`, `opacity` (and SVG `stroke-dashoffset`); never `width/height/top/left`.
2. `will-change` only during active animations; remove after.
3. Pause canvas and ambient loops when off-screen (IntersectionObserver) or tab hidden.
4. One GSAP ticker; Lenis driven by `gsap.ticker` on landing only.
5. Self-hosted variable fonts with `font-display: swap`; preload the 2 above-the-fold files (Fraunces + Inter).
6. Code-split routes (`React.lazy`): landing, dashboard.
7. Polling stays at 2s but **stops on terminal states**; use a single memoized store so only changed cards re-render.
8. Respect `prefers-reduced-motion`: replace draws/reveals with instant state.
9. Target: Lighthouse Performance ≥ 90 on the deployed Vercel build, no layout shift on font load (CLS ≈ 0).

---

## 8. Limits of this study (honest unknowns)
- Browser sandbox blocked `getComputedStyle`, so computed values were derived from the compiled CSS and class strings plus bounding-box measurements, not live computed styles.
- Canvas drawing logic (hero dot-dissolve, GitHub heatmap) was identified but **not decompiled**; we will write our own.
- Lenis values are the library defaults visible in the bundle; the exact instance options were not isolated.
- Interactive objects (radio, book, envelope carousel) are bespoke craft pieces; we are **not** copying them.

---

## 9. Decisions needed before we rewrite `05_FRONTEND_UI_SPEC.md` and start building
1. **Accent color:** approve *Kestrel Rust* (#C2410C / #FB7A3C) or pick another.
2. **Default theme:** dark-first (recommended) or light-first.
3. **Landing page:** include a short marketing hero before login (recommended, ~1 section) or go straight to login/dashboard.
4. **Logo:** I draw a minimal kestrel SVG monogram (recommended) or you supply one.
