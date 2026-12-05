import axios from 'axios';

const N8N_TIMEOUT_MS = 6000;

function getDashboardUrl(incidentId) {
  const base = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  return `${base}/?incident=${incidentId}`;
}

export async function dispatchAlert(incident, workspace) {
  const n8nUrl = workspace?.n8nAlertWebhookUrl || process.env.N8N_ALERT_WEBHOOK_URL || '';
  const discordUrl = workspace?.discordWebhookUrl || '';
  const dashboardUrl = getDashboardUrl(incident._id);

  const payload = {
    incidentId: String(incident._id),
    service: incident.service,
    severity: incident.diagnosis?.severity || 'HIGH',
    title: incident.diagnosis?.title || incident.errorMessage,
    rootCauseSummary: incident.diagnosis?.rootCauseSummary || '',
    affectedFile: incident.diagnosis?.affectedFile || 'unknown',
    lineNumber: incident.diagnosis?.lineNumber || 0,
    confidenceScore: incident.diagnosis?.confidenceScore || 0,
    dashboardUrl,
    discordWebhookUrl: discordUrl,
    notificationEmail: workspace?.notificationEmail || '',
  };

  // 1. Primary path: n8n Stage 1 Alert Workflow
  if (n8nUrl) {
    try {
      await axios.post(n8nUrl, payload, { timeout: N8N_TIMEOUT_MS });
      return { sent: true, channel: 'n8n-alert', warning: '' };
    } catch (err) {
      // Fall through to direct Discord fallback
      if (!discordUrl) {
        return {
          sent: false,
          channel: 'none',
          warning: `n8n alert webhook failed (${err.message}) and no Discord webhook configured.`,
        };
      }
      await sendDirectDiscordAlert(discordUrl, payload);
      return {
        sent: true,
        channel: 'discord-direct-fallback',
        warning: `n8n alert unreachable (${err.message}) — delivered via direct Discord fallback.`,
      };
    }
  }

  // 2. Direct fallback if n8n URL not configured
  if (discordUrl) {
    await sendDirectDiscordAlert(discordUrl, payload);
    return { sent: true, channel: 'discord-direct', warning: '' };
  }

  return {
    sent: false,
    channel: 'dashboard-only',
    warning: 'No n8n or Discord webhook configured; alert visible on Mission Control dashboard.',
  };
}

async function sendDirectDiscordAlert(discordUrl, payload) {
  await axios.post(
    discordUrl,
    {
      username: 'Kestrel SRE',
      embeds: [
        {
          title: `🚨 [${payload.severity}] ${payload.title}`,
          description: [
            `**Service:** \`${payload.service}\``,
            `**File:** \`${payload.affectedFile}:${payload.lineNumber}\``,
            `**Confidence:** ${payload.confidenceScore}%`,
            '',
            `**Root Cause:**\n${payload.rootCauseSummary}`,
            '',
            `👉 **[Review Patch & Approve/Reject on Kestrel](${payload.dashboardUrl})**`,
          ].join('\n'),
          color: 15548997,
        },
      ],
    },
    { timeout: N8N_TIMEOUT_MS }
  );
}

export async function dispatchExecute(incident, workspace) {
  const n8nUrl = workspace?.n8nExecuteWebhookUrl || process.env.N8N_EXECUTE_WEBHOOK_URL || '';
  const discordUrl = workspace?.discordWebhookUrl || '';
  const githubRepo = workspace?.githubRepo || '';
  const githubToken = process.env.GITHUB_TOKEN || '';
  const dashboardUrl = getDashboardUrl(incident._id);

  const payload = {
    incidentId: String(incident._id),
    service: incident.service,
    severity: incident.diagnosis?.severity || 'HIGH',
    title: incident.diagnosis?.title || incident.errorMessage,
    rootCauseSummary: incident.diagnosis?.rootCauseSummary || '',
    affectedFile: incident.diagnosis?.affectedFile || 'unknown',
    lineNumber: incident.diagnosis?.lineNumber || 0,
    proposedFixCode: incident.diagnosis?.proposedFixCode || '',
    githubRepo,
    discordWebhookUrl: discordUrl,
    dashboardUrl,
  };

  // 1. Primary path: n8n Stage 2 Execute Workflow
  if (n8nUrl) {
    try {
      const { data } = await axios.post(n8nUrl, payload, { timeout: 10000 });
      return {
        channel: 'n8n-execute',
        githubIssueUrl: data?.githubIssueUrl || '',
        githubIssueNumber: data?.githubIssueNumber || null,
        warning: '',
      };
    } catch (err) {
      const fallback = await executeDirectFallback(payload, githubToken, discordUrl);
      return {
        ...fallback,
        warning: `n8n execute unreachable (${err.message}) — completed via direct fallback.`,
      };
    }
  }

  // 2. Direct fallback if n8n URL not configured
  return executeDirectFallback(payload, githubToken, discordUrl);
}

async function executeDirectFallback(payload, githubToken, discordUrl) {
  let githubIssueUrl = '';
  let githubIssueNumber = null;
  const notes = [];

  if (payload.githubRepo && githubToken) {
    try {
      const { data } = await axios.post(
        `https://api.github.com/repos/${payload.githubRepo}/issues`,
        {
          title: `[Kestrel] ${payload.title}`,
          body: [
            `### Root Cause`,
            payload.rootCauseSummary,
            '',
            `**Service:** \`${payload.service}\`  `,
            `**File:** \`${payload.affectedFile}:${payload.lineNumber}\`  `,
            `**Severity:** \`${payload.severity}\``,
            '',
            `### Proposed Fix Patch`,
            '```js',
            payload.proposedFixCode,
            '```',
            '',
            `[View Full Agent Trace on Kestrel](${payload.dashboardUrl})`,
          ].join('\n'),
        },
        {
          headers: {
            Authorization: `Bearer ${githubToken}`,
            Accept: 'application/vnd.github+json',
          },
          timeout: 8000,
        }
      );
      githubIssueUrl = data?.html_url || '';
      githubIssueNumber = data?.number || null;
    } catch (err) {
      notes.push(`GitHub Issue API failed: ${err.message}`);
    }
  } else {
    notes.push('GitHub repo or GITHUB_TOKEN not set — skipped GitHub Issue creation.');
  }

  if (discordUrl) {
    try {
      await axios.post(
        discordUrl,
        {
          username: 'Kestrel SRE',
          embeds: [
            {
              title: `✅ Fix Approved & Executed — ${payload.title}`,
              description: githubIssueUrl
                ? `GitHub Issue Created: ${githubIssueUrl}`
                : `Remediation approved and logged on [Kestrel Mission Control](${payload.dashboardUrl}).`,
              color: 5763719,
            },
          ],
        },
        { timeout: N8N_TIMEOUT_MS }
      );
    } catch (err) {
      notes.push(`Discord resolved notification failed: ${err.message}`);
    }
  }

  return {
    channel: 'direct-fallback',
    githubIssueUrl,
    githubIssueNumber,
    warning: notes.join(' '),
  };
}
