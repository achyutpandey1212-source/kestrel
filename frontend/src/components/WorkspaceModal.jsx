import React, { useState, useEffect } from 'react';
import { X, Save, Check } from 'lucide-react';

export function WorkspaceModal({ open, onClose, workspace, onSave }) {
  const [form, setForm] = useState({
    name: 'Kestrel Workspace',
    githubRepo: '',
    discordWebhookUrl: '',
    notificationEmail: '',
    n8nAlertWebhookUrl: '',
    n8nExecuteWebhookUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (workspace) {
      setForm({
        name: workspace.name || 'Kestrel Workspace',
        githubRepo: workspace.githubRepo || '',
        discordWebhookUrl: workspace.discordWebhookUrl || '',
        notificationEmail: workspace.notificationEmail || '',
        n8nAlertWebhookUrl: workspace.n8nAlertWebhookUrl || '',
        n8nExecuteWebhookUrl: workspace.n8nExecuteWebhookUrl || '',
      });
    }
  }, [workspace, open]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(form);
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onClose();
      }, 650);
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-3xl bg-surface p-6 ring-1 ring-line card-elevated">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close integrations modal"
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-lg text-ink-faint hover:bg-raised hover:text-ink cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="font-serif text-[26px] font-light leading-[1.15] tracking-[-0.05em] text-ink">
          Workspace Integrations
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-[1.5] text-ink-muted/65">
          Connect Discord, GitHub, and optional n8n webhook overrides. Leave blank to test locally in dashboard-only mode.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-[12.5px] font-medium text-ink-muted">
              GitHub Repository (owner/repo)
            </label>
            <input
              type="text"
              value={form.githubRepo}
              onChange={(e) => setForm({ ...form, githubRepo: e.target.value })}
              placeholder="e.g. achyut/payments-api"
              className="mt-1 w-full rounded-xl border border-line bg-raised px-3.5 py-2.5 font-mono text-[13px] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-ink-muted">
              Discord Incoming Webhook URL
            </label>
            <input
              type="url"
              value={form.discordWebhookUrl}
              onChange={(e) => setForm({ ...form, discordWebhookUrl: e.target.value })}
              placeholder="https://discord.com/api/webhooks/..."
              className="mt-1 w-full rounded-xl border border-line bg-raised px-3.5 py-2.5 font-mono text-[13px] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-ink-muted">
              On-Call Notification Email (Optional)
            </label>
            <input
              type="email"
              value={form.notificationEmail}
              onChange={(e) => setForm({ ...form, notificationEmail: e.target.value })}
              placeholder="oncall@team.dev"
              className="mt-1 w-full rounded-xl border border-line bg-raised px-3.5 py-2.5 font-mono text-[13px] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] text-ink-faint">
                n8n Stage 1 Alert Webhook
              </label>
              <input
                type="url"
                value={form.n8nAlertWebhookUrl}
                onChange={(e) => setForm({ ...form, n8nAlertWebhookUrl: e.target.value })}
                placeholder="https://.../webhook/kestrel-alert"
                className="mt-1 w-full rounded-xl border border-line bg-raised px-3 py-2 font-mono text-[12px] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] text-ink-faint">
                n8n Stage 2 Execute Webhook
              </label>
              <input
                type="url"
                value={form.n8nExecuteWebhookUrl}
                onChange={(e) => setForm({ ...form, n8nExecuteWebhookUrl: e.target.value })}
                placeholder="https://.../webhook/kestrel-execute"
                className="mt-1 w-full rounded-xl border border-line bg-raised px-3 py-2 font-mono text-[12px] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-400">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line bg-raised px-4 py-2.5 text-[13.5px] text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-kestrel inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13.5px] font-medium cursor-pointer"
            >
              {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {saved ? 'Saved' : saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
