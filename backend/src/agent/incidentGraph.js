import { StateGraph, Annotation, START, END } from '@langchain/langgraph';
import axios from 'axios';
import { Incident } from '../models/Incident.js';
import { Workspace } from '../models/Workspace.js';
import { diagnoseWithFallback } from '../services/llmService.js';
import { dispatchAlert, dispatchExecute } from '../services/remediationService.js';

const IncidentState = Annotation.Root({
  incidentId: Annotation(),
  compressedContext: Annotation({ reducer: (_, next) => next, default: () => '' }),
  diagnosis: Annotation({ reducer: (_, next) => next, default: () => null }),
  error: Annotation({ reducer: (_, next) => next, default: () => '' }),
});

async function appendTrace(incidentId, entry, statusUpdate = null) {
  const update = { $push: { traceLogs: { ...entry, timestamp: new Date() } } };
  if (statusUpdate) update.$set = { status: statusUpdate };
  await Incident.findByIdAndUpdate(incidentId, update);
}

function compressStackTrace(rawStackTrace) {
  const lines = rawStackTrace.split('\n').map((l) => l.trim()).filter(Boolean);
  const header = lines[0] || '';
  const appFrames = lines
    .slice(1)
    .filter((l) => !l.includes('node_modules') && !l.includes('node:internal'))
    .slice(0, 15);

  const selected = appFrames.length > 0 ? [header, ...appFrames] : lines.slice(0, 15);
  return selected.join('\n');
}

async function fetchOptionalCommitDiff(githubRepo, commitSha) {
  if (!githubRepo || !commitSha) return '';
  try {
    const headers = { Accept: 'application/vnd.github+json' };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const { data } = await axios.get(
      `https://api.github.com/repos/${githubRepo}/commits/${commitSha}`,
      { headers, timeout: 3000 }
    );
    const filesSummary = (data?.files || [])
      .slice(0, 3)
      .map((f) => `File: ${f.filename} (+${f.additions}/-${f.deletions})\n${(f.patch || '').slice(0, 400)}`)
      .join('\n---\n');
    return filesSummary ? `\nRecent Commit (${commitSha}):\n${filesSummary}` : '';
  } catch {
    return '';
  }
}

// ==========================================
// NODE 1: compress_context
// ==========================================
async function compressContextNode(state) {
  const start = Date.now();
  const incident = await Incident.findById(state.incidentId);
  if (!incident) return { error: 'Incident not found' };

  await appendTrace(
    state.incidentId,
    { node: 'compress_context', status: 'started', message: 'Stripping framework noise & compressing stack trace...' },
    'COMPRESSING'
  );

  const workspace = await Workspace.findOne();
  const trimmed = compressStackTrace(incident.rawStackTrace);
  const commitDiff = await fetchOptionalCommitDiff(workspace?.githubRepo, incident.commitSha);
  const compressed = `${trimmed}${commitDiff}`;

  const rawLen = incident.rawStackTrace.length;
  const pct = rawLen > 0 ? Math.max(0, Math.round((1 - trimmed.length / rawLen) * 100)) : 0;

  await Incident.findByIdAndUpdate(state.incidentId, {
    $set: { compressedContext: compressed },
    $push: {
      traceLogs: {
        node: 'compress_context',
        status: 'completed',
        durationMs: Date.now() - start,
        message: `Compressed trace from ${rawLen} → ${trimmed.length} chars (${pct}% noise removed)${commitDiff ? ' + attached GitHub commit diff' : ''}.`,
        timestamp: new Date(),
      },
    },
  });

  return { compressedContext: compressed };
}

// ==========================================
// NODE 2: diagnose_root_cause
// ==========================================
async function diagnoseRootCauseNode(state) {
  if (state.error) return state;
  const start = Date.now();
  const incident = await Incident.findById(state.incidentId);

  await appendTrace(
    state.incidentId,
    { node: 'diagnose_root_cause', status: 'started', message: 'Running root-cause analysis & generating fix patch...' },
    'DIAGNOSING'
  );

  try {
    const { diagnosis, warnings } = await diagnoseWithFallback({
      service: incident.service,
      environment: incident.environment,
      errorMessage: incident.errorMessage,
      compressedContext: state.compressedContext || incident.compressedContext,
    });

    for (const w of warnings) {
      await appendTrace(state.incidentId, {
        node: 'diagnose_root_cause',
        status: 'warning',
        message: w,
      });
    }

    await Incident.findByIdAndUpdate(state.incidentId, {
      $set: { diagnosis },
      $push: {
        traceLogs: {
          node: 'diagnose_root_cause',
          status: 'completed',
          provider: diagnosis.llmProvider,
          durationMs: Date.now() - start,
          message: `Identified ${diagnosis.severity} issue in ${diagnosis.affectedFile}:${diagnosis.lineNumber} (${diagnosis.confidenceScore}% confidence).`,
          timestamp: new Date(),
        },
      },
    });

    return { diagnosis };
  } catch (err) {
    await appendTrace(
      state.incidentId,
      {
        node: 'diagnose_root_cause',
        status: 'failed',
        durationMs: Date.now() - start,
        message: err.message,
      },
      'FAILED'
    );
    return { error: err.message };
  }
}

// ==========================================
// NODE 3: hitl_gate (Stage 1 Alert + Pause)
// ==========================================
async function hitlGateNode(state) {
  if (state.error) return state;
  const start = Date.now();
  const incident = await Incident.findById(state.incidentId);
  const workspace = await Workspace.findOne();

  const alertResult = await dispatchAlert(incident, workspace);

  if (alertResult.warning) {
    await appendTrace(state.incidentId, {
      node: 'hitl_gate',
      status: 'warning',
      message: alertResult.warning,
    });
  }

  await Incident.findByIdAndUpdate(state.incidentId, {
    $set: {
      status: 'AWAITING_APPROVAL',
      'remediation.alertSent': alertResult.sent,
      'remediation.alertChannel': alertResult.channel,
    },
    $push: {
      traceLogs: {
        node: 'hitl_gate',
        status: 'completed',
        durationMs: Date.now() - start,
        message: `Paused for Human-in-the-Loop approval. Alert channel: ${alertResult.channel}.`,
        timestamp: new Date(),
      },
    },
  });

  return {};
}

// ==========================================
// NODE 4: execute_remediation (Stage 2)
// ==========================================
async function executeRemediationNode(state) {
  const start = Date.now();
  const incident = await Incident.findById(state.incidentId);
  if (!incident) return { error: 'Incident not found' };
  const workspace = await Workspace.findOne();

  await appendTrace(
    state.incidentId,
    { node: 'execute_remediation', status: 'started', message: 'Human approved — dispatching n8n remediation workflow...' },
    'EXECUTING'
  );

  try {
    const execResult = await dispatchExecute(incident, workspace);

    if (execResult.warning) {
      await appendTrace(state.incidentId, {
        node: 'execute_remediation',
        status: 'warning',
        message: execResult.warning,
      });
    }

    await Incident.findByIdAndUpdate(state.incidentId, {
      $set: {
        status: 'RESOLVED',
        'remediation.githubIssueUrl': execResult.githubIssueUrl,
        'remediation.githubIssueNumber': execResult.githubIssueNumber,
        'remediation.resolvedAt': new Date(),
      },
      $push: {
        traceLogs: {
          node: 'execute_remediation',
          status: 'completed',
          durationMs: Date.now() - start,
          message: execResult.githubIssueUrl
            ? `Executed via ${execResult.channel}. GitHub Issue #${execResult.githubIssueNumber} created.`
            : `Executed via ${execResult.channel}. Incident marked RESOLVED.`,
          timestamp: new Date(),
        },
      },
    });

    return {};
  } catch (err) {
    await appendTrace(
      state.incidentId,
      {
        node: 'execute_remediation',
        status: 'failed',
        durationMs: Date.now() - start,
        message: err.message,
      },
      'FAILED'
    );
    return { error: err.message };
  }
}

const diagnosisGraph = new StateGraph(IncidentState)
  .addNode('compress_context', compressContextNode)
  .addNode('diagnose_root_cause', diagnoseRootCauseNode)
  .addNode('hitl_gate', hitlGateNode)
  .addEdge(START, 'compress_context')
  .addEdge('compress_context', 'diagnose_root_cause')
  .addEdge('diagnose_root_cause', 'hitl_gate')
  .addEdge('hitl_gate', END)
  .compile();

const executionGraph = new StateGraph(IncidentState)
  .addNode('execute_remediation', executeRemediationNode)
  .addEdge(START, 'execute_remediation')
  .addEdge('execute_remediation', END)
  .compile();

export async function runDiagnosisGraph(incidentId) {
  return diagnosisGraph.invoke({ incidentId: String(incidentId) });
}

export async function runExecutionGraph(incidentId) {
  return executionGraph.invoke({ incidentId: String(incidentId) });
}
