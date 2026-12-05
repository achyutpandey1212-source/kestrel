import React, { useState } from 'react';
import { X, Send } from 'lucide-react';

export function CustomWebhookModal({ open, onClose, onSubmitWebhook }) {
  const [payload, setPayload] = useState({
    source: 'custom',
    service: 'billing-worker',
    environment: 'production',
    commitSha: '9d21fa4',
    errorMessage: "ReferenceError: stripeCustomerId is not defined in processRenewal()",
    stackTrace: `ReferenceError: stripeCustomerId is not defined
    at processRenewal (/app/src/workers/renewal.js:64:19)
    at async Job.handle (/app/src/queue/runner.js:29:11)
    at processTicksAndRejections (node:internal/process/task_queues:95:5)`,
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await onSubmitWebhook(payload);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.error?.message || err.message || 'Failed to ingest webhook');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-[540px] rounded-3xl bg-surface p-6 ring-1 ring-line card-elevated">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close custom webhook dialog"
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-lg text-ink-faint hover:bg-raised hover:text-ink cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="font-serif text-[25px] font-light leading-[1.15] tracking-[-0.05em] text-ink">
          Send Custom Crash Payload
        </h3>
        <p className="mt-1 text-[13.5px] text-ink-muted/65">
          Posts directly to <code className="font-mono text-[12px] text-ink">/api/webhooks/ingest</code> with SHA-256 deduplication.
        </p>

        <form onSubmit={handleSend} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] text-ink-muted">Service Name</label>
              <input
                type="text"
                required
                value={payload.service}
                onChange={(e) => setPayload({ ...payload, service: e.target.value })}
                className="mt-1 w-full rounded-xl border border-line bg-raised px-3 py-2 font-mono text-[12.5px] text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] text-ink-muted">Commit SHA (Optional)</label>
              <input
                type="text"
                value={payload.commitSha}
                onChange={(e) => setPayload({ ...payload, commitSha: e.target.value })}
                className="mt-1 w-full rounded-xl border border-line bg-raised px-3 py-2 font-mono text-[12.5px] text-ink focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] text-ink-muted">Error Message</label>
            <input
              type="text"
              required
              value={payload.errorMessage}
              onChange={(e) => setPayload({ ...payload, errorMessage: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-raised px-3 py-2 font-mono text-[12.5px] text-ink focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[12px] text-ink-muted">Raw Stack Trace</label>
            <textarea
              rows={5}
              required
              value={payload.stackTrace}
              onChange={(e) => setPayload({ ...payload, stackTrace: e.target.value })}
              className="mt-1 w-full rounded-xl border border-line bg-raised p-3 font-mono text-[12px] leading-[1.5] text-ink focus:border-brand focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-400">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line bg-raised px-4 py-2 text-[13.5px] text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="btn-kestrel inline-flex items-center gap-2 rounded-xl px-5 py-2 text-[13.5px] font-medium cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {sending ? 'Dispatching...' : 'Dispatch Webhook'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
