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

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = null;
    let isVisible = true;
    let dots = [];
    let width = 0;
    let height = 0;

    const buildGrid = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const step = 12;
      const cols = Math.floor(width / step);
      const rows = Math.floor(height / step);
      dots = [];

      let seed = 42;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      for (let r = 0; r < rows; r++) {
        const yRatio = (r + 1) / rows;
        for (let c = 0; c < cols; c++) {
          if (rand() > yRatio * 0.85) continue;
          dots.push({
            x: c * step + 5,
            y: r * step + 5,
            yRatio,
            phase: rand() * Math.PI * 2,
            speed: 0.7 + rand() * 1.4,
            accentBias: rand() < 0.22,
          });
        }
      }
    };

    const renderFrame = (now) => {
      if (!isVisible) return;
      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Two sweeping glow waves moving smoothly across the horizon
      const wave1X = ((t * 110) % (width + 320)) - 160;
      const wave2X = width - (((t * 75) % (width + 360)) - 180);

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const dist1 = Math.abs(d.x - wave1X);
        const dist2 = Math.abs(d.x - wave2X);
        const waveBoost =
          Math.max(0, 1 - dist1 / 170) * 0.85 + Math.max(0, 1 - dist2 / 140) * 0.55;
        const pulse = (Math.sin(t * d.speed + d.phase) + 1) * 0.5;

        const isLit = d.accentBias || waveBoost > 0.35;
        const alpha = Math.min(
          0.95,
          (0.08 + d.yRatio * 0.2) + pulse * 0.22 + waveBoost * 0.55
        );

        if (isLit) {
          ctx.fillStyle =
            theme === 'dark'
              ? `rgba(251, 122, 60, ${alpha})`
              : `rgba(194, 65, 12, ${alpha})`;
          if (waveBoost > 0.45) {
            ctx.shadowColor = theme === 'dark' ? 'rgba(251,122,60,0.8)' : 'rgba(194,65,12,0.5)';
            ctx.shadowBlur = 6;
          } else {
            ctx.shadowBlur = 0;
          }
        } else {
          ctx.shadowBlur = 0;
          ctx.fillStyle =
            theme === 'dark'
              ? `rgba(244, 244, 245, ${alpha * 0.55})`
              : `rgba(15, 15, 15, ${alpha * 0.5})`;
        }

        const size = waveBoost > 0.4 ? 2.6 : 2;
        ctx.fillRect(d.x, d.y, size, size);
      }
      ctx.shadowBlur = 0;

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    buildGrid();
    rafId = requestAnimationFrame(renderFrame);

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !prefersReduced) {
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(renderFrame);
        }
      },
      { threshold: 0 }
    );
    observer.observe(canvas);

    window.addEventListener('resize', buildGrid);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', buildGrid);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-36 w-full"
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

            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="hidden h-10 items-center rounded-[10px] border border-line bg-surface/85 px-4 text-[14px] font-medium leading-none tracking-[-0.01em] text-ink-muted backdrop-blur-md card-elevated transition-colors duration-200 hover:text-ink sm:inline-flex cursor-pointer"
              >
                Sign in
              </button>
            )}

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

        {/* SECTION 2: Architecture Micro-Simulations (3-Card Editorial Grid) */}
        <section id="architecture" className="px-6 py-20 sm:px-9 sm:py-28">
          <div className="mx-auto max-w-[1112px]">
            <h2 className="max-w-[18ch] font-serif text-[clamp(2rem,4.4vw,3.6rem)] font-light leading-[1.04] tracking-[-0.06em] text-ink">
              Engineered to never hallucinate on prod.
            </h2>
            <p className="mt-4 max-w-[52ch] text-[16px] leading-[1.55] tracking-[-0.015em] text-ink-muted/60">
              Every crash runs through a deterministic four-node LangGraph state machine with
              automatic model failover and a hard approval lock.
            </p>

            <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Card 1: Context Compression */}
              <div className="group relative flex min-h-[370px] flex-col justify-between overflow-hidden rounded-[18px] bg-raised p-6 ring-1 ring-edge transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_48px_-24px_rgba(0,0,0,0.65)]">
                <div className="flex items-center justify-between font-mono text-[11.5px] text-ink-faint">
                  <span>01 · Context Trimmer</span>
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-emerald-400">
                    -73% noise
                  </span>
                </div>

                {/* Clean Focal Visual */}
                <div className="my-7 flex flex-col items-center justify-center rounded-2xl border border-line/80 bg-surface/90 px-5 py-7 text-center">
                  <div className="font-serif text-[44px] font-light leading-none tracking-[-0.06em] text-ink">
                    250
                    <span className="ml-1.5 font-mono text-[13px] tracking-normal text-ink-faint">
                      / 804 chars
                    </span>
                  </div>
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-raised">
                    <div className="h-full w-[28%] rounded-full bg-gradient-to-r from-brand to-emerald-400 transition-all duration-500 group-hover:w-[73%]" />
                  </div>
                  <div className="mt-3 font-mono text-[11px] text-ink-muted/70">
                    checkout.js:42 · commit diff attached
                  </div>
                </div>

                <div>
                  <h3 className="text-[19px] font-medium leading-[1.2] tracking-[-0.025em] text-ink">
                    Signal-Only Compression
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.55] text-ink-muted/60">
                    Strips framework noise and attaches the exact recent commit diff so diagnosis
                    finishes in seconds.
                  </p>
                </div>
              </div>

              {/* Card 2: Dual-LLM Failover */}
              <div className="group relative flex min-h-[370px] flex-col justify-between overflow-hidden rounded-[18px] bg-raised p-6 ring-1 ring-edge transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_48px_-24px_rgba(0,0,0,0.65)]">
                <div className="flex items-center justify-between font-mono text-[11.5px] text-ink-faint">
                  <span>02 · Root-Cause Brain</span>
                  <span className="rounded-full bg-brand/10 px-2 py-0.5 text-brand">
                    5-Model Chain
                  </span>
                </div>

                {/* Clean Focal Visual */}
                <div className="my-7 flex flex-col gap-2.5 rounded-2xl border border-line/80 bg-surface/90 p-4">
                  <div className="flex items-center justify-between rounded-xl bg-raised px-3.5 py-2.5 font-mono text-[12px]">
                    <span className="inline-flex items-center gap-2 text-ink">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      Gemini 3.1 Flash-Lite
                    </span>
                    <span className="text-emerald-400">1.4s</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-dashed border-edge px-3.5 py-2.5 font-mono text-[12px] text-ink-muted/65 transition-colors duration-300 group-hover:border-brand/50 group-hover:text-ink">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-brand/70" />
                      Groq GPT-OSS-120B
                    </span>
                    <span>Standby</span>
                  </div>
                </div>

                <div>
                  <h3 className="text-[19px] font-medium leading-[1.2] tracking-[-0.025em] text-ink">
                    Zero-Drop Hot Failover
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.55] text-ink-muted/60">
                    If a primary model hits a 503 spike during an outage, Kestrel fails over
                    instantly with Zod-enforced JSON.
                  </p>
                </div>
              </div>

              {/* Card 3: Human-Gated Execution */}
              <div className="group relative flex min-h-[370px] flex-col justify-between overflow-hidden rounded-[18px] bg-raised p-6 ring-1 ring-edge transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_48px_-24px_rgba(0,0,0,0.65)]">
                <div className="flex items-center justify-between font-mono text-[11.5px] text-ink-faint">
                  <span>03 · HITL + n8n</span>
                  <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-400">
                    Gated
                  </span>
                </div>

                {/* Clean Focal Visual */}
                <div className="my-7 flex flex-col items-center justify-center rounded-2xl border border-line/80 bg-surface/90 px-5 py-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/10 text-amber-400 shadow-[0_0_24px_-4px_rgba(245,158,11,0.35)] transition-transform duration-300 group-hover:scale-105">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="my-2.5 h-5 w-px border-l border-dashed border-edge" />
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11.5px] text-emerald-400">
                    <GitPullRequest className="h-3.5 w-3.5" />
                    GitHub Issue #1 · n8n
                  </div>
                </div>

                <div>
                  <h3 className="text-[19px] font-medium leading-[1.2] tracking-[-0.025em] text-ink">
                    Human-in-the-Loop Lock
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.55] text-ink-muted/60">
                    Discord gets the root cause immediately, while GitHub patch issues fire only
                    after an engineer clicks Approve.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Hormozi Before vs. Kestrel Editorial Ledger */}
        <section id="contrast" className="px-6 py-20 sm:px-9 sm:py-24">
          <div className="mx-auto max-w-[1112px]">
            <h2 className="max-w-[20ch] font-serif text-[clamp(1.85rem,3.6vw,3rem)] font-light leading-[1.08] tracking-[-0.06em] text-ink">
              What changes the night you connect Kestrel.
            </h2>

            <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Old Way */}
              <div className="flex flex-col justify-between rounded-3xl border border-dashed border-edge bg-surface p-7 sm:p-8">
                <div>
                  <div className="flex items-baseline justify-between border-b border-line pb-5">
                    <span className="font-mono text-[12px] text-ink-faint">Without Kestrel</span>
                    <span className="font-serif text-[36px] font-light leading-none tracking-[-0.06em] text-ink-muted/50">
                      47 min
                    </span>
                  </div>

                  <div className="mt-6 divide-y divide-line/60 text-[14.5px] leading-[1.55] text-ink-muted/60">
                    <div className="flex gap-4 py-3.5">
                      <span className="w-16 shrink-0 font-mono text-[12px] text-ink-faint">02:04</span>
                      <span>Raw 500 webhook fires with 90 lines of Express stack frames.</span>
                    </div>
                    <div className="flex gap-4 py-3.5">
                      <span className="w-16 shrink-0 font-mono text-[12px] text-ink-faint">02:16</span>
                      <span>Manual git blame across repos to find the last deploy.</span>
                    </div>
                    <div className="flex gap-4 py-3.5">
                      <span className="w-16 shrink-0 font-mono text-[12px] text-ink-faint">02:34</span>
                      <span>Copy-pasting logs into chat and drafting a bug ticket by hand.</span>
                    </div>
                    <div className="flex gap-4 pt-3.5">
                      <span className="w-16 shrink-0 font-mono text-[12px] text-ink-faint">02:51</span>
                      <span>Team sees the root cause after users already hit errors.</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Kestrel Way */}
              <div
                className="flex flex-col justify-between rounded-3xl bg-raised p-7 ring-1 ring-edge sm:p-8"
                style={{
                  backgroundImage:
                    'radial-gradient(80% 60% at 100% 0%, var(--k-glow-soft), transparent 70%)',
                }}
              >
                <div>
                  <div className="flex items-baseline justify-between border-b border-line pb-5">
                    <span className="font-mono text-[12px] text-emerald-400">With Kestrel</span>
                    <span className="font-serif text-[36px] font-light leading-none tracking-[-0.06em] text-ink">
                      18 sec
                    </span>
                  </div>

                  <div className="mt-6 divide-y divide-line/60 text-[14.5px] leading-[1.55] text-ink">
                    <div className="flex items-baseline gap-4 py-3.5">
                      <span className="w-16 shrink-0 font-mono text-[12px] text-brand">0.2s</span>
                      <span>Webhook normalized &amp; deduplicated via SHA-256 fingerprint.</span>
                    </div>
                    <div className="flex items-baseline gap-4 py-3.5">
                      <span className="w-16 shrink-0 font-mono text-[12px] text-brand">1.8s</span>
                      <span>Stack trace compressed &amp; exact broken file + line isolated.</span>
                    </div>
                    <div className="flex items-baseline gap-4 py-3.5">
                      <span className="w-16 shrink-0 font-mono text-[12px] text-brand">4.4s</span>
                      <span>Drop-in patch generated &amp; Discord embed delivered via n8n.</span>
                    </div>
                    <div className="flex items-baseline gap-4 pt-3.5">
                      <span className="w-16 shrink-0 font-mono text-[12px] text-emerald-400">1 click</span>
                      <span>You tap Approve—GitHub Issue with patch opens automatically.</span>
                    </div>
                  </div>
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
            <span>LangGraph · Gemini 3.1 · Groq · n8n · MongoDB</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
