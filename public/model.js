import { normalizeArtifact, normalizeRun } from './provenance.js';

export const STAGES = [
  'Understand', 'Plan', 'Build', 'Test', 'Review', 'Document', 'Ship', 'Automate'
];
export const KINDS = ['Research', 'Decision', 'Design', 'Code', 'Test', 'Release', 'Run note'];
export const EFFORTS = ['Low', 'Medium', 'High', 'Extra high'];

const PREVIOUS_STAGES = new Map([
  ['Explore', 'Understand'],
  ['Define', 'Plan'],
  ['Design', 'Plan'],
  ['Verify', 'Test'],
  ['Deliver', 'Ship']
]);

function text(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new Error('Text fields must contain text.');
  return value.trim();
}

function optionalInteger(value, label) {
  if (value === undefined || value === null || value === '') return null;
  if (!['number', 'string'].includes(typeof value) || !/^\d+$/.test(String(value))) {
    throw new Error(label + ' must be a whole number of zero or more.');
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number)) throw new Error(label + ' is too large.');
  return number;
}

function validDate(value) {
  const day = text(value);
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(day) : null;
  return parsed && !isNaN(parsed) && parsed.toISOString().slice(0, 10) === day;
}

function evidenceUrl(value) {
  const url = text(value);
  if (!url) return '';
  let parsed;
  try { parsed = new URL(url); } catch {
    throw new Error('Use a complete https:// or http:// evidence link.');
  }
  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error('Use an HTTP or HTTPS evidence link without embedded credentials.');
  }
  return parsed.href;
}

export function normalizeEntry(value) {
  if (!value || typeof value !== 'object') throw new Error('Evidence entry is invalid.');
  const id = text(value.id);
  const title = text(value.title);
  const proof = text(value.proof);
  const source = evidenceUrl(value.source);
  const model = text(value.model);
  const effort = text(value.effort);
  const date = text(value.date);
  const artifact = normalizeArtifact(value.artifact);
  const run = normalizeRun(value.run);

  if (!id || !title) throw new Error('Enter a title for the claim.');
  if (!STAGES.includes(value.stage) || !KINDS.includes(value.kind)) {
    throw new Error('Choose a lifecycle stage and evidence type.');
  }
  if (!validDate(date)) throw new Error('Enter a valid calendar date.');
  if (!['draft', 'verified'].includes(value.status)) throw new Error('Choose a valid review status.');
  if (value.status === 'verified' && !proof && !source && !artifact) {
    throw new Error('Add a proof note, link, or pinned file before marking this claim reviewed.');
  }
  if (value.status === 'verified' && artifact?.state === 'changed') {
    throw new Error('Recheck the original file or pin the replacement before reviewing.');
  }
  if (effort && !EFFORTS.includes(effort)) throw new Error('Choose a reasoning effort.');
  return {
    id, title, stage: value.stage, kind: value.kind, date, status: value.status,
    proof, source, model, effort, artifact, run,
    tokens: optionalInteger(value.tokens, 'Token count'),
    duration: optionalInteger(value.duration, 'Elapsed time')
  };
}

export function normalizeWorkspace(value) {
  if (!value || ![1, 2, 3].includes(value.version) || !Array.isArray(value.entries)) {
    throw new Error('Select a ProofDesk JSON backup.');
  }
  const title = text(value.title);
  if (!title) throw new Error('Enter a project title.');
  const entries = value.entries.map(entry => {
    const stage = value.version === 1 ? PREVIOUS_STAGES.get(entry?.stage) : undefined;
    return normalizeEntry(stage ? { ...entry, stage } : entry);
  });
  if (new Set(entries.map(entry => entry.id)).size !== entries.length) {
    throw new Error('The backup contains duplicate evidence entries.');
  }
  return { version: 3, title, goal: text(value.goal), example: value.example === true, entries };
}

export function summarize(entries) {
  const reviewed = entries.filter(entry => entry.status === 'verified');
  const covered = STAGES.filter(stage => reviewed.some(entry => entry.stage === stage));
  return { reviewed: reviewed.length, drafts: entries.length - reviewed.length, covered };
}

function markdown(text) {
  return text.replace(/[\\\x60*_{}\[\]()<>#+.!|]/g, '\\$&');
}

export function exportMarkdown(workspace) {
  const { covered, reviewed, drafts } = summarize(workspace.entries);
  const changed = workspace.entries.filter(entry => entry.artifact?.state === 'changed').length;
  const lines = [
    '# ' + markdown(workspace.title) + ' — Evidence Pack', '',
    ...(workspace.example ? ['**Sample workspace.** Entries below are fictional demo data.', ''] : []),
    ...(workspace.goal ? [markdown(workspace.goal), ''] : []),
    '## Review summary', '',
    '- ' + covered.length + ' of ' + STAGES.length + ' stages have reviewed evidence.',
    '- ' + reviewed + ' reviewed entries. ' + drafts + ' entries pending review.',
    ...(changed ? ['- ' + changed + ' pinned files did not match their recorded fingerprints.'] : []),
    '- Stages without reviewed evidence: ' + (STAGES.filter(stage => !covered.includes(stage)).join(', ') || 'None') + '.',
    '', 'Review status reflects the project owner’s assessment.', ''
  ];

  for (const stage of STAGES) {
    lines.push('## ' + stage, '');
    const entries = workspace.entries.filter(entry => entry.stage === stage);
    if (!entries.length) lines.push('No evidence recorded.', '');
    for (const entry of entries) {
      lines.push('### ' + markdown(entry.title), '',
        entry.date + ' · ' + entry.kind + ' · **' + (entry.status === 'verified' ? 'Reviewed' : 'Pending review') + '**', '');
      if (entry.proof) lines.push(markdown(entry.proof), '');
      if (entry.source) lines.push('[Evidence link](<' + entry.source + '>)', '');
      if (entry.artifact) {
        const file = entry.artifact;
        lines.push('**Proof file:** ' + markdown(file.name) + ' · ' + file.size + ' bytes',
          'SHA-256: ' + file.sha256,
          'File check: ' + file.state + (file.checkedAt ? ' · ' + file.checkedAt : ' · not checked again'), '');
      }
      if (entry.run) {
        const run = entry.run;
        const details = [
          'Imported Codex telemetry',
          run.model && 'Model: ' + markdown(run.model),
          run.effort && 'Effort: ' + markdown(run.effort),
          run.startedAt && 'Started: ' + run.startedAt,
          'Run state: ' + run.state,
          run.tokens !== null && 'Observed tokens: ' + run.tokens,
          run.cached !== null && 'Cached input tokens: ' + run.cached,
          run.elapsedMs !== null && 'Elapsed: ' + run.elapsedMs / 1000 + ' s'
        ].filter(Boolean);
        lines.push(details.join(' · '), '');
        continue;
      }
      const metadata = [
        entry.model && 'Model: ' + markdown(entry.model),
        entry.effort && 'Effort: ' + entry.effort,
        entry.tokens !== null && 'Tokens: ' + entry.tokens,
        entry.duration !== null && 'Elapsed: ' + entry.duration + ' s'
      ].filter(Boolean);
      if (metadata.length) lines.push(metadata.join(' · '), '');
    }
  }
  return lines.join('\n');
}
