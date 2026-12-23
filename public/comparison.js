import { STAGES, summarize } from './model.js';

const reviewLabel = status => status === 'verified' ? 'Reviewed' : 'Pending review';

// Both workspaces have been normalized by the same model as backup restore.
function changedFields(before, after) {
  const fields = [];
  if (before.title !== after.title) fields.push('Claim title');
  if (before.stage !== after.stage) fields.push('Stage (' + before.stage + ' → ' + after.stage + ')');
  if (before.kind !== after.kind) fields.push('Evidence type');
  if (before.date !== after.date) fields.push('Entry date');
  if (before.status !== after.status) {
    fields.push('Review (' + reviewLabel(before.status) + ' → ' + reviewLabel(after.status) + ')');
  }
  if (before.proof !== after.proof || before.source !== after.source) fields.push('Proof note or link');

  const file = artifact => artifact ? [artifact.name, artifact.size, artifact.sha256] : [];
  if (JSON.stringify(file(before.artifact)) !== JSON.stringify(file(after.artifact))) fields.push('Pinned proof file');
  if (before.artifact?.state !== after.artifact?.state) fields.push('File check status');

  const usage = entry => entry.run ?? [entry.model, entry.effort, entry.tokens, entry.duration];
  if (JSON.stringify(usage(before)) !== JSON.stringify(usage(after))) fields.push('Codex run details');
  return fields;
}

export function compareWorkspaces(baseline, current) {
  const before = new Map(baseline.entries.map(entry => [entry.id, entry]));
  const after = new Map(current.entries.map(entry => [entry.id, entry]));
  const counts = { added: 0, changed: 0, removed: 0, unchanged: 0 };
  const changes = [];

  for (const entry of current.entries) {
    const old = before.get(entry.id);
    if (!old) {
      counts.added++;
      changes.push({ type: 'added', title: entry.title, stage: entry.stage, fields: [] });
      continue;
    }
    const fields = changedFields(old, entry);
    if (!fields.length) {
      counts.unchanged++;
      continue;
    }
    counts.changed++;
    changes.push({ type: 'changed', title: entry.title, stage: entry.stage, fields });
  }
  for (const entry of baseline.entries) {
    if (after.has(entry.id)) continue;
    counts.removed++;
    changes.push({ type: 'removed', title: entry.title, stage: entry.stage, fields: [] });
  }

  const beforeCovered = summarize(baseline.entries).covered;
  const afterCovered = summarize(current.entries).covered;
  return {
    format: 'proofdesk-comparison', version: 1,
    baselineTitle: baseline.title, currentTitle: current.title,
    goalChanged: baseline.goal !== current.goal,
    noSharedEntries: before.size > 0 && after.size > 0 && counts.changed === 0 && counts.unchanged === 0,
    counts,
    gainedStages: STAGES.filter(stage => !beforeCovered.includes(stage) && afterCovered.includes(stage)),
    lostStages: STAGES.filter(stage => beforeCovered.includes(stage) && !afterCovered.includes(stage)),
    changes
  };
}
