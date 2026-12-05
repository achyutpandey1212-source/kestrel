import React, { useState, useEffect, useCallback, useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Sun,
  Moon,
  Settings2,
  Zap,
  Check,
  X,
  Copy,
  ExternalLink,
  RefreshCw,
  Plus,
  LogOut,
  ChevronLeft,
  AlertTriangle,
} from 'lucide-react';
import { KestrelLogo } from './KestrelLogo';
import { AgentPipelineGraph } from './AgentPipelineGraph';
import { WorkspaceModal } from './WorkspaceModal';
import { CustomWebhookModal } from './CustomWebhookModal';
import {
  fetchHealth,
  fetchWorkspace,
  updateWorkspace,
  fetchIncidents,
  fetchIncidentById,
  simulateIncident,
  ingestCustomWebhook,
  approveIncident,
  rejectIncident,
  onWakeStateChange,
} from '../api/client';

gsap.registerPlugin(useGSAP);

const PRESETS = [
  { id: 'payment_500', label: 'Payment 500', sub: 'Stripe null deref' },
  { id: 'db_pool_exhausted', label: 'DB Pool Exhausted', sub: 'Mongo socket leak' },
  { id: 'jwt_auth_crash', label: 'JWT Auth Crash', sub: 'Unhandled verify()' },
];

const ACTIVE_POLL_STATES = new Set(['INGESTED', 'COMPRESSING', 'DIAGNOSING', 'EXECUTING']);

function severityBadge(severity) {
  switch (severity) {
    case 'CRITICAL':
      return 'bg-red-500/15 text-red-400 border-red-500/30';
    case 'HIGH':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    case 'MEDIUM':
      return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
    default:
      return 'bg-raised text-ink-faint border-line';
  }
}

function statusDot(status) {
  switch (status) {
    case 'RESOLVED':
      return 'bg-emerald-400';
    case 'AWAITING_APPROVAL':
      return 'bg-amber-400 animate-pulse';
    case 'REJECTED':
      return 'bg-ink-faint';
    case 'FAILED':
      return 'bg-red-500';
    default:
      return 'bg-brand animate-pulse';
  }
}

function formatRelativeTime(iso) {
  if (!iso) return '';
  const diffSec = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

export function MissionControl({
  theme,
  onToggleTheme,
  onBackToLanding,
  user,
  onLogout,
  initialIncidentId,
}) {
  const [health, setHealth] = useState({ ok: null, db: 'checking' });
  const [workspace, setWorkspace] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [selectedId, setSelectedId] = useState(initialIncidentId || null);
  const [simulatingPreset, setSimulatingPreset] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [copiedPatch, setCopiedPatch] = useState(false);
  const [codeTab, setCodeTab] = useState('patch'); // 'patch' | 'trace'
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [customWebhookOpen, setCustomWebhookOpen] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [wakingUp, setWakingUp] = useState(false);

  useEffect(() => onWakeStateChange(setWakingUp), []);

  const hitlRef = useRef(null);

  const selectedIncident =
    incidents.find((inc) => inc._id === selectedId) || incidents[0] || null;

  const loadInitial = useCallback(async () => {
    try {
      const [h, ws, list] = await Promise.all([
        fetchHealth(),
        fetchWorkspace(),
        fetchIncidents(),
      ]);
      setHealth({ ok: h.ok, db: h.db });
      setWorkspace(ws);
      setIncidents(list);
      setBannerError('');
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0]._id);
      }
    } catch {
      setHealth({ ok: false, db: 'disconnected' });
      setBannerError(
        'Unable to reach Kestrel telemetry service. Please retry in a moment.'
      );
    }
  }, [selectedId]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial, user?.uid]);

  // 2-second polling ONLY while selected incident is actively processing
  useEffect(() => {
    if (!selectedIncident || !ACTIVE_POLL_STATES.has(selectedIncident.status)) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const updated = await fetchIncidentById(selectedIncident._id);
        setIncidents((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item))
        );
      } catch {
        // Ignore transient poll errors
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [selectedIncident?._id, selectedIncident?.status]);

  // Animate HITL Approval bar when status enters AWAITING_APPROVAL
  useGSAP(
    () => {
      if (selectedIncident?.status !== 'AWAITING_APPROVAL' || !hitlRef.current) return;
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      gsap.fromTo(
        hitlRef.current,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }
      );
    },
    { dependencies: [selectedIncident?._id, selectedIncident?.status] }
  );

  const handleSimulate = async (presetId) => {
    setSimulatingPreset(presetId);
    setBannerError('');
    try {
      const created = await simulateIncident(presetId);
      setIncidents((prev) => [created, ...prev]);
      setSelectedId(created._id);
      setShowRejectInput(false);
      setCodeTab('patch');
    } catch (err) {
      setBannerError(
        err?.response?.data?.error ||
          'Could not trigger simulation. Confirm backend is running and MongoDB is connected.'
      );
    } finally {
      setSimulatingPreset('');
    }
  };

  const handleCustomWebhook = async (payload) => {
    const res = await ingestCustomWebhook(payload);
    const created = res.incident;
    setIncidents((prev) => {
      const exists = prev.some((i) => i._id === created._id);
      return exists ? prev.map((i) => (i._id === created._id ? created : i)) : [created, ...prev];
    });
    setSelectedId(created._id);
  };

  const handleApprove = async () => {
    if (!selectedIncident) return;
    setActionLoading(true);
    setBannerError('');
    try {
      const updated = await approveIncident(selectedIncident._id);
      setIncidents((prev) =>
        prev.map((i) => (i._id === updated._id ? updated : i))
      );
    } catch (err) {
      setBannerError(err?.response?.data?.error || 'Failed to approve remediation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedIncident) return;
    setActionLoading(true);
    setBannerError('');
    try {
      const updated = await rejectIncident(
        selectedIncident._id,
        rejectReason.trim() || 'Rejected by on-call engineer'
      );
      setIncidents((prev) =>
        prev.map((i) => (i._id === updated._id ? updated : i))
      );
      setShowRejectInput(false);
      setRejectReason('');
    } catch (err) {
      setBannerError(err?.response?.data?.error || 'Failed to reject remediation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyPatch = () => {
    const code = selectedIncident?.diagnosis?.proposedFixCode;
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedPatch(true);
    setTimeout(() => setCopiedPatch(false), 1600);
  };

  const handleSaveWorkspace = async (form) => {
    const updated = await updateWorkspace(form);
    setWorkspace(updated);
  };

  return (
    <div className="min-h-screen bg-page p-2">
      <div className="flex min-h-[calc(100vh-16px)] flex-col overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
        {/* TOP BAR */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5 sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToLanding}
              title="Back to overview"
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-raised text-ink-muted transition-colors hover:text-ink cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <KestrelLogo size="md" showWordmark subtitle="Mission Control" />

            <span className="ml-2 hidden items-center gap-1.5 rounded-full border border-line bg-raised px-2.5 py-1 font-mono text-[11px] text-ink-muted/80 sm:inline-flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health.ok && health.db === 'connected'
                    ? 'bg-emerald-400'
                    : health.ok
                    ? 'bg-amber-400'
                    : 'bg-red-500'
                }`}
              />
              {health.ok
                ? `API Online · DB ${health.db}`
                : 'API Offline'}
            </span>
          </div>

          {/* Crash Simulator Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 hidden font-mono text-[11px] text-ink-faint xl:inline">
              Simulate crash:
            </span>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={Boolean(simulatingPreset)}
                onClick={() => handleSimulate(p.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-dashed border-edge bg-raised px-3 font-mono text-[11.5px] text-ink transition-all duration-200 hover:-translate-y-px hover:border-brand/60 hover:bg-pill disabled:opacity-50 cursor-pointer"
              >
                <Zap className="h-3 w-3 text-brand" />
                {simulatingPreset === p.id ? 'Firing...' : p.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCustomWebhookOpen(true)}
              title="Send custom webhook payload"
              className="inline-flex h-9 items-center gap-1 rounded-[10px] border border-line bg-raised px-2.5 font-mono text-[11.5px] text-ink-muted hover:text-ink cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Custom
            </button>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWorkspaceOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line bg-raised px-3 text-[13px] font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Integrations</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-raised text-ink-muted hover:text-ink cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user && (
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-raised text-ink-muted hover:text-red-400 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </header>

        {wakingUp && (
          <div className="flex items-center gap-3 border-b border-amber-400/30 bg-amber-500/10 px-6 py-2.5 text-[13px] text-amber-300">
            <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-amber-400" />
            <span>
              Backend runs on Render and is spinning up (takes ~20–40s). Your request is on hold and will run automatically once ready.
            </span>
          </div>
        )}

        {bannerError && !wakingUp && (
          <div className="flex items-center justify-between gap-3 border-b border-red-500/25 bg-red-500/10 px-6 py-2.5 text-[13px] text-red-300">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
              {bannerError}
            </span>
            <button
              type="button"
              onClick={() => setBannerError('')}
              className="font-mono text-[11px] text-red-300 underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* MAIN 2-COLUMN WORKSPACE */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* LEFT SIDEBAR: Incident Feed */}
          <aside className="border-b border-line p-4 lg:border-b-0 lg:border-r lg:p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[12px] text-ink-faint">
                Incidents ({incidents.length})
              </span>
              {workspace?.githubRepo && (
                <span className="truncate font-mono text-[11px] text-ink-muted/60">
                  {workspace.githubRepo}
                </span>
              )}
            </div>

            {incidents.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-edge p-5 text-center">
                <p className="text-[14px] font-medium text-ink">No incidents yet</p>
                <p className="mt-1.5 text-[12.5px] leading-[1.5] text-ink-muted/65">
                  Click any crash preset in the top bar (like Payment 500) to watch Kestrel diagnose and patch it live.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[calc(100vh-170px)] overflow-y-auto pr-1">
                {incidents.map((inc) => {
                  const isSelected = selectedIncident?._id === inc._id;
                  return (
                    <button
                      key={inc._id}
                      type="button"
                      onClick={() => {
                        setSelectedId(inc._id);
                        setShowRejectInput(false);
                      }}
                      className={`w-full rounded-2xl p-3.5 text-left transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-raised ring-1 ring-brand/50'
                          : 'hover:bg-raised/60 ring-1 ring-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 font-mono text-[11.5px] text-ink-muted">
                          <span className={`h-2 w-2 rounded-full ${statusDot(inc.status)}`} />
                          {inc.service}
                        </span>
                        <span className="font-mono text-[11px] text-ink-faint">
                          {formatRelativeTime(inc.createdAt)}
                        </span>
                      </div>

                      <p className="mt-1.5 line-clamp-2 text-[13.5px] font-medium leading-[1.35] tracking-[-0.015em] text-ink">
                        {inc.diagnosis?.title || inc.errorMessage}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span
                          className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] ${severityBadge(
                            inc.diagnosis?.severity
                          )}`}
                        >
                          {inc.diagnosis?.severity || 'ANALYZING'}
                        </span>
                        <span className="font-mono text-[10.5px] text-ink-faint">
                          {inc.status}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* RIGHT MAIN INSPECTOR */}
          <section className="flex flex-col gap-5 p-5 sm:p-7 overflow-y-auto max-h-[calc(100vh-92px)]">
            {!selectedIncident ? (
              <div className="my-auto mx-auto max-w-[440px] py-16 text-center">
                <h2 className="font-serif text-[32px] font-light leading-[1.12] tracking-[-0.06em] text-ink">
                  Ready for live telemetry.
                </h2>
                <p className="mt-3 text-[14.5px] leading-[1.55] text-ink-muted/65">
                  Trigger one of the three production crash presets above—or point any webhook to{' '}
                  <code className="font-mono text-[12.5px] text-ink">/api/webhooks/ingest</code>.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSimulate(p.id)}
                      className="btn-kestrel inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13.5px] font-medium cursor-pointer"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      Trigger {p.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* 5-Node GSAP Pipeline */}
                <AgentPipelineGraph status={selectedIncident.status} />

                {/* HITL Approval Gate Banner */}
                {selectedIncident.status === 'AWAITING_APPROVAL' && (
                  <div
                    ref={hitlRef}
                    className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="font-mono text-[11.5px] text-amber-300">
                          Human-in-the-Loop Approval Required
                        </div>
                        <p className="mt-1 text-[14px] text-ink">
                          Approve to execute n8n Stage 2 (creates GitHub Issue with patch &amp; notifies Discord).
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => setShowRejectInput((v) => !v)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-2.5 text-[13.5px] font-medium text-ink-muted hover:text-red-400 disabled:opacity-50 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={handleApprove}
                          className="btn-kestrel inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-[13.5px] font-medium disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="h-4 w-4" />
                          {actionLoading ? 'Executing...' : 'Approve & Open GitHub Issue'}
                        </button>
                      </div>
                    </div>

                    {showRejectInput && (
                      <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-amber-400/20 pt-3.5">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Optional reason (saved for memory learning)..."
                          className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2 text-[13px] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={handleReject}
                          className="rounded-xl bg-red-500 px-4 py-2 text-[13px] font-medium text-white hover:bg-red-600 cursor-pointer"
                        >
                          Confirm Reject
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Resolved Banner with GitHub Issue Link */}
                {selectedIncident.status === 'RESOLVED' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5">
                    <span className="text-[14px] text-emerald-300">
                      Remediation approved and executed cleanly.
                    </span>
                    {selectedIncident.remediation?.githubIssueUrl && (
                      <a
                        href={selectedIncident.remediation.githubIssueUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3.5 py-1.5 font-mono text-[12px] text-emerald-300 hover:bg-emerald-500/30"
                      >
                        GitHub Issue #{selectedIncident.remediation.githubIssueNumber || ''}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                )}

                {/* Incident Diagnosis Summary Card */}
                <div className="rounded-2xl bg-raised p-5 sm:p-6 ring-1 ring-edge">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[12px] text-ink-faint">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 ${severityBadge(
                          selectedIncident.diagnosis?.severity
                        )}`}
                      >
                        {selectedIncident.diagnosis?.severity || 'DIAGNOSING'}
                      </span>
                      <span>{selectedIncident.service}</span>
                      {selectedIncident.diagnosis?.affectedFile && (
                        <span className="text-ink">
                          · {selectedIncident.diagnosis.affectedFile}:
                          {selectedIncident.diagnosis.lineNumber}
                        </span>
                      )}
                    </div>

                    {selectedIncident.diagnosis?.confidenceScore != null && (
                      <span className="text-brand">
                        {selectedIncident.diagnosis.confidenceScore}% confidence ·{' '}
                        {selectedIncident.diagnosis.llmProvider}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3.5 font-serif text-[clamp(1.45rem,2.6vw,2.1rem)] font-light leading-[1.15] tracking-[-0.05em] text-ink">
                    {selectedIncident.diagnosis?.title || selectedIncident.errorMessage}
                  </h2>

                  <p className="mt-3 max-w-[72ch] text-[14.5px] leading-[1.6] text-ink-muted/75">
                    {selectedIncident.diagnosis?.rootCauseSummary ||
                      'LangGraph is compressing stack frames and running root-cause analysis...'}
                  </p>

                  {/* Code Patch & Compressed Stack Trace Viewer */}
                  <div className="mt-6">
                    <div className="flex items-center justify-between border-b border-line pb-2.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCodeTab('patch')}
                          className={`rounded-lg px-3 py-1.5 font-mono text-[12px] transition-colors cursor-pointer ${
                            codeTab === 'patch'
                              ? 'bg-surface text-ink ring-1 ring-line'
                              : 'text-ink-faint hover:text-ink'
                          }`}
                        >
                          Proposed Fix Patch
                        </button>
                        <button
                          type="button"
                          onClick={() => setCodeTab('trace')}
                          className={`rounded-lg px-3 py-1.5 font-mono text-[12px] transition-colors cursor-pointer ${
                            codeTab === 'trace'
                              ? 'bg-surface text-ink ring-1 ring-line'
                              : 'text-ink-faint hover:text-ink'
                          }`}
                        >
                          Compressed Context
                        </button>
                      </div>

                      {codeTab === 'patch' && selectedIncident.diagnosis?.proposedFixCode && (
                        <button
                          type="button"
                          onClick={handleCopyPatch}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 font-mono text-[11.5px] text-ink-muted hover:text-ink cursor-pointer"
                        >
                          {copiedPatch ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedPatch ? 'Copied' : 'Copy Patch'}
                        </button>
                      )}
                    </div>

                    <pre className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface p-4 font-mono text-[12.5px] leading-[1.6] text-ink">
                      <code>
                        {codeTab === 'patch'
                          ? selectedIncident.diagnosis?.proposedFixCode ||
                            '// Generating production-safe patch...'
                          : selectedIncident.compressedContext || selectedIncident.rawStackTrace}
                      </code>
                    </pre>
                  </div>
                </div>

                {/* Live Agent Audit Trace Console */}
                <div className="rounded-2xl bg-raised p-5 ring-1 ring-edge">
                  <div className="mb-3 flex items-center justify-between font-mono text-[12px] text-ink-faint">
                    <span>Agent Execution Audit Log</span>
                    <span>{selectedIncident.traceLogs?.length || 0} events</span>
                  </div>

                  <div className="space-y-2 font-mono text-[12px]">
                    {(selectedIncident.traceLogs || []).map((log, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2"
                      >
                        <div className="flex items-baseline gap-2.5">
                          <span
                            className={`text-[11px] ${
                              log.status === 'failed'
                                ? 'text-red-400'
                                : log.status === 'warning'
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                            }`}
                          >
                            [{log.node}]
                          </span>
                          <span className="text-ink-muted/85">{log.message}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-ink-faint">
                          {log.provider && <span>{log.provider}</span>}
                          {log.durationMs > 0 && <span>{log.durationMs}ms</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </div>

      <WorkspaceModal
        open={workspaceOpen}
        onClose={() => setWorkspaceOpen(false)}
        workspace={workspace}
        onSave={handleSaveWorkspace}
      />

      <CustomWebhookModal
        open={customWebhookOpen}
        onClose={() => setCustomWebhookOpen(false)}
        onSubmitWebhook={handleCustomWebhook}
      />
    </div>
  );
}
