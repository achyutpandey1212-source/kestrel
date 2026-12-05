import React, { useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Radio,
  Scissors,
  Cpu,
  ShieldAlert,
  GitPullRequest,
  Check,
  X,
} from 'lucide-react';

gsap.registerPlugin(useGSAP);

const STEPS = [
  { key: 'ingest', label: 'Ingest', sub: 'Zod + SHA-256', Icon: Radio },
  { key: 'compress', label: 'Compress', sub: 'Trim + Diff', Icon: Scissors },
  { key: 'diagnose', label: 'Diagnose', sub: 'Gemini / Groq', Icon: Cpu },
  { key: 'gate', label: 'Approval Gate', sub: 'Human Lock', Icon: ShieldAlert },
  { key: 'execute', label: 'Execute', sub: 'n8n + GitHub', Icon: GitPullRequest },
];

function computeNodeStates(status) {
  switch (status) {
    case 'INGESTED':
      return ['active', 'idle', 'idle', 'idle', 'idle'];
    case 'COMPRESSING':
      return ['done', 'active', 'idle', 'idle', 'idle'];
    case 'DIAGNOSING':
      return ['done', 'done', 'active', 'idle', 'idle'];
    case 'AWAITING_APPROVAL':
      return ['done', 'done', 'done', 'waiting', 'idle'];
    case 'EXECUTING':
      return ['done', 'done', 'done', 'done', 'active'];
    case 'RESOLVED':
      return ['done', 'done', 'done', 'done', 'done'];
    case 'REJECTED':
      return ['done', 'done', 'done', 'rejected', 'idle'];
    case 'FAILED':
      return ['done', 'done', 'failed', 'idle', 'idle'];
    default:
      return ['idle', 'idle', 'idle', 'idle', 'idle'];
  }
}

export function AgentPipelineGraph({ status }) {
  const containerRef = useRef(null);
  const states = computeNodeStates(status);

  useGSAP(
    () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      // Animate filled SVG connectors smoothly
      gsap.fromTo(
        '.connector-filled',
        { strokeDashoffset: 100 },
        {
          strokeDashoffset: 0,
          duration: 0.58,
          ease: 'power2.out',
          stagger: 0.06,
        }
      );

      // Subtle pulse ring on active/waiting node
      gsap.to('.node-pulse', {
        scale: 1.18,
        opacity: 0,
        duration: 1.35,
        repeat: -1,
        ease: 'power1.out',
      });
    },
    { dependencies: [status], scope: containerRef, revertOnUpdate: true }
  );

  return (
    <div
      ref={containerRef}
      className="rounded-2xl bg-raised p-5 ring-1 ring-edge"
    >
      <div className="mb-4 flex items-center justify-between">
        <span className="font-mono text-[12px] text-ink-faint">
          LangGraph Execution Pipeline
        </span>
        <span className="font-mono text-[12px] text-ink-muted/80">
          {status || 'IDLE'}
        </span>
      </div>

      <div className="grid grid-cols-5 items-start gap-2">
        {STEPS.map((step, idx) => {
          const st = states[idx];
          const Icon = step.Icon;
          const isConnectedDone = idx < STEPS.length - 1 && states[idx] === 'done' && states[idx + 1] !== 'idle';

          let ringCls = 'border-line bg-surface text-ink-faint';
          if (st === 'done') ringCls = 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400';
          if (st === 'active') ringCls = 'border-brand bg-brand/15 text-brand';
          if (st === 'waiting') ringCls = 'border-amber-400 bg-amber-400/15 text-amber-400';
          if (st === 'rejected' || st === 'failed') ringCls = 'border-red-500 bg-red-500/15 text-red-400';

          return (
            <div key={step.key} className="relative flex flex-col items-center text-center">
              {/* Connector to next step */}
              {idx < STEPS.length - 1 && (
                <svg
                  viewBox="0 0 100 4"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[calc(50%+22px)] top-[19px] hidden h-[3px] w-[calc(100%-44px)] sm:block"
                >
                  <line
                    x1="0"
                    y1="2"
                    x2="100"
                    y2="2"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="4 5"
                    className="text-ink-faint/35"
                  />
                  {isConnectedDone && (
                    <line
                      x1="0"
                      y1="2"
                      x2="100"
                      y2="2"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      pathLength="100"
                      strokeDasharray="100"
                      className="connector-filled text-emerald-400"
                    />
                  )}
                </svg>
              )}

              <div className="relative flex items-center justify-center">
                {(st === 'active' || st === 'waiting') && (
                  <span
                    className={`node-pulse pointer-events-none absolute inset-0 rounded-xl border ${
                      st === 'waiting' ? 'border-amber-400' : 'border-brand'
                    }`}
                  />
                )}
                <div
                  className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-xl border transition-colors duration-300 ${ringCls}`}
                >
                  {st === 'done' ? (
                    <Check className="h-4 w-4" />
                  ) : st === 'rejected' || st === 'failed' ? (
                    <X className="h-4 w-4" />
                  ) : (
                    <Icon className="h-4 w-4" />
                  )}
                </div>
              </div>

              <span className="mt-2.5 text-[12.5px] font-medium leading-tight tracking-[-0.01em] text-ink">
                {step.label}
              </span>
              <span className="mt-0.5 hidden font-mono text-[10.5px] text-ink-faint sm:inline">
                {step.sub}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
