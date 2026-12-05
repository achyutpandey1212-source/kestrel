import React, { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Sun,
  Moon,
  ShieldCheck,
  Zap,
  GitPullRequest,
  Clock,
  CheckCircle2,
  Terminal,
  Sparkles,
} from 'lucide-react';
import { KestrelLogo } from './KestrelLogo';

gsap.registerPlugin(useGSAP);

const STREAKS = [
  { top: '14%', left: '8%', dur: '7.5s', delay: '0s', dx: '460px', dy: '186px', op: 0.16 },
  { top: '22%', left: '62%', dur: '9.2s', delay: '1.8s', dx: '380px', dy: '154px', op: 0.13 },
  { top: '48%', left: '18%', dur: '8.4s', delay: '3.1s', dx: '520px', dy: '210px', op: 0.12 },
  { top: '36%', left: '74%', dur: '10.1s', delay: '0.7s', dx: '340px', dy: '138px', op: 0.15 },
  { top: '68%', left: '44%', dur: '7.9s', delay: '2.4s', dx: '440px', dy: '178px', op: 0.11 },
];

function DotMatrixHorizon({ theme }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const step = 10;
      const cols = Math.floor(rect.width / step);
      const rows = Math.floor(rect.height / step);

      // Deterministic pseudo-random so resize never flickers wildly
      let seed = 42;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      for (let r = 0; r < rows; r++) {
        const yRatio = r / rows; // denser toward bottom
        for (let c = 0; c < cols; c++) {
          const p = rand();
          if (p > yRatio * 0.72) continue;

          const isAccent = rand() < 0.14;
          if (isAccent) {
            ctx.fillStyle =
              theme === 'dark'
                ? `rgba(251, 122, 60, ${0.28 + yRatio * 0.45})`
                : `rgba(194, 65, 12, ${0.25 + yRatio * 0.45})`;
          } else {
            ctx.fillStyle =
              theme === 'dark'
                ? `rgba(244, 244, 245, ${0.05 + yRatio * 0.14})`
                : `rgba(15, 15, 15, ${0.06 + yRatio * 0.14})`;
          }
          ctx.fillRect(c * step + 4, r * step + 4, 2, 2);
        }
      }
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full opacity-90"
    />
  );
}

export function LandingView({
  theme,
  onToggleTheme,
  onEnterConsole,
  onOpenAuth,
  user,
}) {
  const rootRef = useRef(null);

  // Lenis smooth scroll ONLY on LandingView (never inside Mission Control data panes)
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1,
    });

    document.documentElement.classList.add('lenis', 'lenis-smooth');

    let rafId;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      document.documentElement.classList.remove('lenis', 'lenis-smooth');
    };
  }, []);

  useGSAP(
    () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
      });
    },
    { scope: rootRef }
  );

  return (
    <main ref={rootRef} className="min-h-screen bg-page p-2">
      <div className="relative overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
        {/* Floating Navigation */}
        <header className="fixed inset-x-2 top-2 z-50 flex items-center justify-between px-5 py-4 sm:px-9">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface/85 px-3 py-1.5 backdrop-blur-md card-elevated">
            <KestrelLogo size="md" showWordmark />
            <span className="hidden h-3.5 w-px bg-hairline sm:inline-block" />
            <span className="hidden font-mono text-[11.5px] tracking-[-0.01em] text-ink-muted/60 sm:inline">
              Autonomous SRE
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <nav
              aria-label="Sections"
              className="hidden items-center rounded-xl border border-line bg-surface/85 px-1.5 py-1 backdrop-blur-md card-elevated md:flex"
            >
              <a
                href="#architecture"
                className="rounded-lg px-3.5 py-2 text-[14px] leading-none tracking-[-0.01em] text-ink-faint transition-colors duration-200 hover:text-ink"
              >
                Architecture
              </a>
              <a
                href="#contrast"
                className="rounded-lg px-3.5 py-2 text-[14px] leading-none tracking-[-0.01em] text-ink-faint transition-colors duration-200 hover:text-ink"
              >
                Why Kestrel
              </a>
            </nav>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-line bg-surface/85 text-ink-muted/80 backdrop-blur-md card-elevated transition-colors duration-200 hover:text-ink cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden h-10 items-center rounded-[10px] border border-line bg-surface/85 px-4 text-[14px] font-medium leading-none tracking-[-0.01em] text-ink-muted backdrop-blur-md card-elevated transition-colors duration-200 hover:text-ink sm:inline-flex cursor-pointer"
            >
              {user ? user.displayName || user.email?.split('@')[0] : 'Sign in'}
            </button>

            <button
              type="button"
              onClick={onEnterConsole}
              className="flex h-10 items-center rounded-[10px] bg-ink px-4 text-[14px] font-medium leading-none tracking-[-0.01em] text-surface transition-transform duration-200 hover:-translate-y-px cursor-pointer"
            >
              Open Console
            </button>
          </div>
        </header>

        {/* HERO SECTION — Alex Hormozi Value Equation */}
        <section className="relative flex min-h-[calc(100svh-16px)] flex-col items-center justify-center overflow-hidden px-6 pb-28 pt-28 text-center sm:px-9">
          {/* Subtle diagonal telemetry streaks */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {STREAKS.map((s, idx) => (
              <span
                key={idx}
                className="telemetry-streak absolute h-px w-28"
                style={{
                  top: s.top,
                  left: s.left,
                  '--streak-dur': s.dur,
                  '--streak-delay': s.delay,
                  '--streak-dx': s.dx,
                  '--streak-dy': s.dy,
                  '--streak-opacity': s.op,
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(var(--k-meteor), 0.55) 88%, #FB7A3C 100%)',
                }}
              />
            ))}
          </div>

          <div className="relative z-10 mx-auto flex max-w-[960px] flex-col items-center">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-line bg-raised px-3.5 py-1.5 font-mono text-[12px] tracking-[-0.01em] text-ink-muted/80">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Zero-Kubernetes Autonomous Incident Responder
            </div>

            <h1 className="hero-stagger mt-7 max-w-[20ch] font-serif text-[clamp(2.25rem,5.2vw,4.35rem)] font-light leading-[1.06] tracking-[-0.07em] text-ink">
              Your 2 AM production crash—diagnosed, patched, and ready to approve in 18 seconds.
            </h1>

            <p className="hero-stagger mt-6 max-w-[58ch] text-[15.5px] leading-[1.6] tracking-[-0.01em] text-ink-muted/70 sm:text-[17px]">
              Stop waking up to cryptic webhooks and 45-minute log hunts. Kestrel strips
              framework noise, pinpoints the exact broken line, writes the code fix, and
              pauses for your one-click sign-off before touching GitHub.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="hero-stagger mt-9 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onEnterConsole}
                className="btn-kestrel inline-flex items-center gap-2.5 rounded-2xl px-6 py-3.5 text-[16px] font-medium leading-none tracking-[-0.015em] cursor-pointer"
              >
                <Zap className="h-4 w-4" />
                Launch Live Mission Control
              </button>

              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 rounded-2xl border border-line bg-raised px-5 py-3.5 text-[15px] font-medium leading-none tracking-[-0.01em] text-ink transition-colors duration-200 hover:bg-pill cursor-pointer"
              >
                {user ? 'Account Connected' : 'Sign in with Google'}
              </button>
            </div>

            {/* Proof Bar (Concrete engineering numbers, zero fluff) */}
            <div className="hero-stagger mt-11 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 font-mono text-[12px] text-ink-muted/60">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-brand" />
                &lt; 10s median diagnosis
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                100% human-gated execution
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-ink-muted" />
                2-minute single-webhook setup
              </span>
            </div>
          </div>

          <DotMatrixHorizon theme={theme} />
        </section>

        {/* SECTION 2: Architecture Micro-Simulations (3-Card Grid) */}
        <section id="architecture" className="px-6 py-16 sm:px-9 sm:py-24">
          <div className="mx-auto max-w-[1112px]">
            <h2 className="max-w-[18ch] font-serif text-[clamp(1.85rem,4vw,3.35rem)] font-light leading-[1.06] tracking-[-0.06em] text-ink">
              Engineered to never hallucinate on prod.
            </h2>
            <p className="mt-3 max-w-[54ch] text-[15.5px] leading-[1.55] tracking-[-0.01em] text-ink-muted/60">
              Every crash runs through a deterministic four-node LangGraph state machine with
              automatic model failover and a hard approval lock.
            </p>

            <div className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-3">
              {/* Card 1: Context Compression */}
              <div className="group flex flex-col justify-between rounded-[14px] bg-raised p-5 ring-1 ring-edge transition-shadow duration-300 hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.45)]">
                <div>
                  <div className="flex items-center justify-between font-mono text-[12px] text-ink-faint">
                    <span>Node 01 · Context Trimmer</span>
                    <span className="text-emerald-500">-73% noise</span>
                  </div>

                  {/* Micro-simulation visual */}
                  <div className="mt-5 rounded-xl border border-line bg-surface p-3.5 font-mono text-[11.5px] leading-[1.55]">
                    <div className="text-red-400">
                      TypeError: Cannot read &apos;id&apos; of undefined
                    </div>
                    <div className="mt-1 text-ink">
                      → src/controllers/checkout.js:42:34
                    </div>
                    <div className="mt-1.5 line-through text-ink-muted/30 transition-opacity duration-300 group-hover:opacity-20">
                      at Layer.handle (node_modules/express/...)
                    </div>
                    <div className="line-through text-ink-muted/30 transition-opacity duration-300 group-hover:opacity-20">
                      at processTicksAndRejections (node:internal/...)
                    </div>
                    <div className="mt-2 inline-block rounded bg-emerald-500/10 px-2 py-0.5 text-[10.5px] text-emerald-400">
                      + git commit diff a4f91c2 attached
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="text-[18px] font-medium leading-[1.2] tracking-[-0.025em] text-ink">
                    Signal-Only Stack Compression
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.55] text-ink-muted/65">
                    Strips framework frames and attaches the exact recent GitHub commit diff so
                    diagnosis finishes in seconds instead of burning tokens.
                  </p>
                </div>
              </div>

              {/* Card 2: Dual-LLM Failover */}
              <div className="group flex flex-col justify-between rounded-[14px] bg-raised p-5 ring-1 ring-edge transition-shadow duration-300 hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.45)]">
                <div>
                  <div className="flex items-center justify-between font-mono text-[12px] text-ink-faint">
                    <span>Node 02 · Root-Cause Brain</span>
                    <span className="text-brand">94% confidence</span>
                  </div>

                  <div className="mt-5 space-y-2 rounded-xl border border-line bg-surface p-3.5 font-mono text-[11.5px]">
                    <div className="flex items-center justify-between rounded-lg bg-raised px-3 py-2">
                      <span className="inline-flex items-center gap-2 text-ink">
                        <Sparkles className="h-3.5 w-3.5 text-brand" />
                        Gemini 2.5 Flash
                      </span>
                      <span className="text-emerald-400">Primary · 1.4s</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-dashed border-edge px-3 py-2 text-ink-muted/70 transition-colors duration-300 group-hover:border-brand/50 group-hover:text-ink">
                      <span>Groq Llama 3.3 70B</span>
                      <span>Hot Standby · 0.6s</span>
                    </div>
                    <div className="pt-1 text-[11px] text-ink-faint">
                      Zod-enforced JSON schema · zero malformed patches
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="text-[18px] font-medium leading-[1.2] tracking-[-0.025em] text-ink">
                    Dual-Model Hot Failover
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.55] text-ink-muted/65">
                    If the primary model hits a rate limit during an outage spike, Kestrel switches
                    to Groq automatically without dropping the incident.
                  </p>
                </div>
              </div>

              {/* Card 3: Gated Remediation */}
              <div className="group flex flex-col justify-between rounded-[14px] bg-raised p-5 ring-1 ring-edge transition-shadow duration-300 hover:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.45)]">
                <div>
                  <div className="flex items-center justify-between font-mono text-[12px] text-ink-faint">
                    <span>Nodes 03–04 · HITL + n8n</span>
                    <span className="text-amber-400">Gated</span>
                  </div>

                  <div className="mt-5 rounded-xl border border-line bg-surface p-3.5 font-mono text-[11.5px]">
                    <div className="flex items-center justify-between text-amber-400">
                      <span>⏸ Paused at Approval Gate</span>
                      <span>Discord alerted</span>
                    </div>
                    <div className="my-2.5 h-4 w-px ml-3 border-l border-dashed border-edge" />
                    <div className="flex items-center justify-between rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-400 transition-transform duration-300 group-hover:translate-x-0.5">
                      <span className="inline-flex items-center gap-1.5">
                        <GitPullRequest className="h-3.5 w-3.5" />
                        GitHub Issue #142 opened
                      </span>
                      <span>n8n ✓</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="text-[18px] font-medium leading-[1.2] tracking-[-0.025em] text-ink">
                    Human-in-the-Loop Lock
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.55] text-ink-muted/65">
                    Discord gets the root cause immediately, while GitHub patch issues fire via n8n
                    only after an engineer clicks Approve.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Hormozi Before vs. Kestrel Timeline */}
        <section id="contrast" className="px-6 py-16 sm:px-9 sm:py-20">
          <div className="mx-auto max-w-[1112px]">
            <h2 className="font-serif text-[clamp(1.75rem,3.4vw,2.75rem)] font-light leading-[1.12] tracking-[-0.06em] text-ink">
              What changes the night you connect Kestrel.
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Old Way */}
              <div className="rounded-2xl border border-dashed border-edge p-6">
                <div className="font-mono text-[12px] text-red-400">
                  Without Kestrel · ~47 minutes lost
                </div>
                <ul className="mt-5 space-y-3.5 text-[14.5px] leading-[1.55] text-ink-muted/65">
                  <li>02:04 AM — Pager buzzes with a raw 500 webhook and 90 lines of Express frames.</li>
                  <li>02:16 AM — Half-awake git blame across three repositories to see who deployed last.</li>
                  <li>02:34 AM — Copy-pasting logs into a chat window and writing a bug ticket by hand.</li>
                  <li>02:51 AM — Team finally sees what broke in Discord after customers already churned.</li>
                </ul>
              </div>

              {/* Kestrel Way */}
              <div className="relative rounded-2xl bg-raised p-6 ring-1 ring-edge">
                <div className="font-mono text-[12px] text-emerald-400">
                  With Kestrel · 18 seconds end-to-end
                </div>
                <div className="relative mt-5">
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3 left-[9px] top-3 w-px"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(rgba(251,122,60,0.45) 0px, rgba(251,122,60,0.45) 5px, transparent 5px, transparent 10px)',
                    }}
                  />
                  <ol className="space-y-3.5 text-[14.5px] leading-[1.55] text-ink">
                    <li className="flex items-start gap-3">
                      <CheckCircle2 className="mt-1 h-[18px] w-[18px] shrink-0 text-brand" />
                      <span>
                        <strong className="font-medium">0.2s:</strong> Webhook normalized &amp; deduplicated via SHA-256 fingerprint.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle2 className="mt-1 h-[18px] w-[18px] shrink-0 text-brand" />
                      <span>
                        <strong className="font-medium">1.8s:</strong> Stack trace compressed &amp; exact broken file + line isolated.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle2 className="mt-1 h-[18px] w-[18px] shrink-0 text-brand" />
                      <span>
                        <strong className="font-medium">4.4s:</strong> Drop-in patch generated &amp; Discord embed delivered via n8n.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckCircle2 className="mt-1 h-[18px] w-[18px] shrink-0 text-emerald-400" />
                      <span>
                        <strong className="font-medium">1 Click:</strong> You tap Approve—GitHub Issue with patch opens automatically.
                      </span>
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: Rounded-[38px] Ambient Under-Glow CTA */}
        <footer className="px-6 pb-12 pt-8 sm:px-14 sm:pb-16">
          <div
            className="relative mx-auto max-w-[1080px] overflow-hidden rounded-[38px] bg-raised px-6 py-14 text-center ring-1 ring-edge sm:py-20"
            style={{
              backgroundImage:
                'radial-gradient(60% 70% at 50% 105%, var(--k-glow), transparent 72%)',
            }}
          >
            <h2 className="mx-auto max-w-[18ch] font-serif text-[clamp(1.75rem,4vw,3.1rem)] font-light leading-[1.1] tracking-[-0.07em] text-ink">
              Trigger a live crash right now and watch Kestrel solve it.
            </h2>
            <p className="mx-auto mt-4 max-w-[46ch] text-[15px] leading-[1.55] text-ink-muted/65">
              Three realistic production crash presets are wired into Mission Control—test the
              entire LangGraph + n8n loop in one click.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onEnterConsole}
                className="btn-kestrel inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-[15.5px] font-medium leading-none cursor-pointer"
              >
                <Zap className="h-4 w-4" />
                Open Mission Control
              </button>
            </div>
          </div>

          <div className="mx-auto mt-8 flex max-w-[1080px] flex-wrap items-center justify-between gap-4 px-2 font-mono text-[12px] text-ink-faint">
            <KestrelLogo size="md" showWordmark />
            <span>LangGraph · Gemini 2.5 · Groq · n8n · MongoDB</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
