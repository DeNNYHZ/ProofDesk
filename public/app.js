import { EFFORTS, KINDS, STAGES, exportMarkdown, normalizeEntry, normalizeWorkspace, summarize } from './model.js';
import { MAX_IMPORT_BYTES, checkArtifact, fingerprintFile, readCodexRuns, runDetails } from './provenance.js';
import { applyFileAudit, auditOverview, compareFiles, createManifest } from './audit.js';
import { compareWorkspaces } from './comparison.js';

// Keep the existing storage key so saved workspaces can migrate on their next load.
const STORE = 'proofdesk.workspace.v1';
const byId = id => document.getElementById(id);
const entryForm = byId('entry-form');
const projectForm = byId('project-form');
const field = (form, name) => form.elements.namedItem(name);
const dateToday = () => new Date().toISOString().slice(0, 10);
const symbols = { Research: '◇', Decision: '→', Design: '□', Code: '〈〉', Test: '✓', Release: '↑', 'Run note': '≡' };

function sample() {
  const examples = [
    ['Ship', 'Release', 'Prepare the first demo archive', 'The setup guide is written. A clean extraction still needs checking.', '2026-11-09', 'draft'],
    ['Test', 'Test', 'Reload preserves a trail report', 'Browser check: create a report, reload, and confirm the condition and date remain visible.', '2026-11-08', 'verified'],
    ['Build', 'Code', 'Save a trail report offline', 'The sample implementation stores condition, location, and time in the browser.', '2026-11-07', 'verified'],
    ['Review', 'Design', 'Review the mobile trail log', 'Compare the sketch against the implemented mobile layout before review.', '2026-11-06', 'draft'],
    ['Plan', 'Decision', 'Agree what a trail report needs', 'A report needs a place, a trail condition, and the observation date.', '2026-11-05', 'verified'],
    ['Understand', 'Research', 'Record why trail reports get lost', 'Hikers describe muddy sections in group threads. Reports are hard to find on the next trip.', '2026-11-04', 'verified']
  ];
  return normalizeWorkspace({
    version: 3, title: 'TrailNote', goal: 'A trail-condition log for hikers who want recent observations in one place.', example: true,
    entries: examples.map(([stage, kind, title, proof, date, status], index) => ({
      id: 'demo-' + (index + 1), stage, kind, title, proof, date, status
    }))
  });
}

let workspace;
let loadWarning = '';
try {
  const saved = localStorage.getItem(STORE);
  workspace = saved ? normalizeWorkspace(JSON.parse(saved)) : sample();
} catch {
  workspace = sample();
  loadWarning = 'The saved workspace could not be loaded. The sample is open.';
}

let selectedStage = '';
let statusFilter = 'all';
let editingId = null;
let replacingSample = false;
let dialogVersion = 0;
let artifactDraft = null;
let runDraft = null;
let importedRuns = [];
let pinBusy = false;
let importBusy = false;
let fileCheckTarget = null;
let auditVersion = 0;
let comparisonBaseline = null;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function showFeedback(message) {
  const box = byId('feedback');
  box.textContent = message;
  box.hidden = !message;
}

function formError(id, message) {
  const box = byId(id);
  box.textContent = message;
  box.hidden = !message;
}

function saveWorkspace(next) {
  try {
    localStorage.setItem(STORE, JSON.stringify(next));
  } catch {
    throw new Error('The workspace could not be saved on this device. Check available browser storage.');
  }
  workspace = next;
}

function selectStage(stage) {
  selectedStage = stage;
  statusFilter = 'all';
  byId('search').value = '';
  render();
}

function renderEntry(entry) {
  const row = element('article', 'entry');
  const icon = element('span', 'entry-symbol', symbols[entry.kind]);
  icon.setAttribute('aria-hidden', 'true');
  const main = element('div');
  const meta = element('div', 'entry-meta');
  const displayDate = new Date(entry.date + 'T00:00:00Z').toLocaleDateString(undefined, {
    dateStyle: 'medium', timeZone: 'UTC'
  });
  meta.append(element('span', '', entry.stage), element('span', '', entry.kind), element('span', '', displayDate));
  main.append(meta, element('h3', '', entry.title));
  if (entry.proof) main.append(element('p', '', entry.proof));
  if (entry.source) {
    const link = element('a', '', 'Open proof ↗');
    link.href = entry.source;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    main.append(link);
  }
  const run = runDetails(entry);
  if (entry.run) run.unshift('Imported Codex run');
  if (run.length) main.append(element('p', 'run-note', run.join(' · ')));
  if (entry.artifact) {
    const file = element('div', 'file-check');
    const check = element('button', '', 'Check file');
    check.setAttribute('aria-label', 'Check proof file for ' + entry.title);
    check.addEventListener('click', () => {
      fileCheckTarget = entry;
      byId('check-file').click();
    });
    file.append(element('p', '', entry.artifact.name + ' · ' + fileState(entry.artifact)), check);
    main.append(file);
  }

  const review = element('div', 'entry-review');
  const verified = entry.status === 'verified';
  const changed = entry.artifact?.state === 'changed';
  const edit = element('button', '', 'Edit');
  edit.setAttribute('aria-label', 'Edit ' + entry.title);
  edit.addEventListener('click', () => openEntry(entry));
  review.append(element('span', 'status-tag' + (changed ? ' changed' : verified ? ' verified' : ''),
    changed ? 'File changed' : verified ? 'Reviewed' : 'Pending'), edit);
  row.append(icon, main, review);
  return row;
}

function render() {
  const counts = summarize(workspace.entries);
  byId('sample-label').hidden = !workspace.example;
  byId('project-title').textContent = workspace.title;
  byId('project-goal').textContent = workspace.goal;
  byId('project-goal').hidden = !workspace.goal;
  byId('covered-count').textContent = counts.covered.length + ' / ' + STAGES.length;
  byId('reviewed-count').textContent = counts.reviewed;
  byId('draft-count').textContent = counts.drafts;
  byId('mismatch-count').textContent = workspace.entries.filter(entry => entry.artifact?.state === 'changed').length;
  byId('all-count').textContent = workspace.entries.length;
  byId('all-stages').setAttribute('aria-pressed', String(!selectedStage));

  const coverage = byId('coverage');
  const nav = byId('stage-nav');
  coverage.replaceChildren();
  nav.replaceChildren();
  for (const stage of STAGES) {
    const covered = counts.covered.includes(stage);
    const count = workspace.entries.filter(entry => entry.stage === stage).length;
    const navItem = element('button', 'nav-item');
    const dot = element('span', 'nav-dot' + (covered ? ' covered' : ''));
    dot.setAttribute('aria-hidden', 'true');
    navItem.append(dot, document.createTextNode(stage), element('span', 'nav-count', count));
    const step = element('button', covered ? 'covered' : '', stage);
    step.setAttribute('aria-label', stage + ': ' + (covered ? 'reviewed evidence' : 'no reviewed evidence'));
    for (const button of [navItem, step]) {
      button.setAttribute('aria-pressed', String(stage === selectedStage));
      button.addEventListener('click', () => selectStage(stage));
    }
    nav.append(navItem);
    coverage.append(step);
  }

  byId('view-title').textContent = selectedStage || 'All evidence';
  for (const button of byId('status-filter').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === statusFilter));
  }
  const query = byId('search').value.trim().toLowerCase();
  const visible = workspace.entries.filter(entry =>
    (!selectedStage || entry.stage === selectedStage) &&
    (statusFilter === 'all' || (statusFilter === 'changed' ? entry.artifact?.state === 'changed' : entry.status === statusFilter)) &&
    [entry.title, entry.proof, entry.kind, entry.stage, entry.run?.model || entry.model, entry.artifact?.name]
      .join(' ').toLowerCase().includes(query)
  ).sort((a, b) => b.date.localeCompare(a.date));
  byId('view-summary').textContent = visible.length + (visible.length === 1 ? ' entry' : ' entries') +
    (visible.length !== workspace.entries.length ? ' shown · ' + workspace.entries.length + ' total' : '');
  const list = byId('entry-list');
  list.replaceChildren(...visible.map(renderEntry));
  if (!visible.length) {
    list.append(element('p', 'empty', statusFilter !== 'all' || query
      ? 'No evidence matches these filters.'
      : 'No evidence here yet. Add a claim and the proof that supports it.'));
  }
}

function fileState(artifact) {
  if (artifact.state === 'matched') return 'Matches pinned file';
  if (artifact.state === 'changed') return 'Fingerprint mismatch';
  return 'Pinned · not rechecked';
}

function renderProvenance() {
  byId('artifact-summary').textContent = artifactDraft
    ? artifactDraft.name + ' · ' + fileState(artifactDraft) + ' · SHA-256 ' + artifactDraft.sha256
    : 'Only the filename, size, and fingerprint are saved. File contents stay on this device.';
  byId('choose-proof-file').textContent = artifactDraft ? 'Replace pinned file' : 'Pin proof file';
  byId('remove-artifact').hidden = !artifactDraft;
  byId('run-summary').textContent = runDraft
    ? runDetails({ run: runDraft }).join(' · ')
    : 'Import model, effort, and usage counters from a turn. Prompts and replies are omitted.';
  byId('remove-run').hidden = !runDraft;
  byId('manual-run-fields').hidden = Boolean(runDraft);
  for (const input of byId('manual-run-fields').querySelectorAll('input, select')) input.disabled = Boolean(runDraft);
}

function openEntry(entry) {
  dialogVersion++;
  editingId = entry?.id || null;
  entryForm.reset();
  pinBusy = false;
  importBusy = false;
  artifactDraft = entry?.artifact || null;
  runDraft = entry?.run || null;
  importedRuns = [];
  byId('run-choice').replaceChildren();
  byId('run-picker').hidden = true;
  const values = entry || { stage: selectedStage || STAGES[0], kind: 'Test', status: 'draft', date: dateToday() };
  for (const [name, value] of Object.entries(values)) {
    const input = field(entryForm, name);
    if (input) input.value = value ?? '';
  }
  byId('artifact-details').open = Boolean(artifactDraft);
  byId('run-details').open = Boolean(runDraft || (entry && (entry.model || entry.effort || entry.tokens !== null || entry.duration !== null)));
  renderProvenance();
  byId('entry-heading').textContent = entry ? 'Edit evidence' : 'Add evidence';
  byId('delete-entry').hidden = !entry;
  formError('entry-error', '');
  byId('entry-dialog').showModal();
}

function download(filename, type, data) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = element('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const filename = suffix => (workspace.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'proofdesk') + suffix;

function renderSummary(id, pairs) {
  const overview = byId(id);
  overview.replaceChildren();
  for (const [label, value] of pairs) {
    const row = element('div');
    row.append(element('dt', '', label), element('dd', '', value));
    overview.append(row);
  }
}

function renderAuditOverview() {
  const details = auditOverview(workspace.entries);
  renderSummary('audit-overview', [
    ['Stages without reviewed evidence', details.uncovered.join(', ') || 'None'],
    ['Claims pending review', details.drafts],
    ['Pinned files', details.pinned],
    ['Pinned files awaiting a check', details.unchecked],
    ['Recorded mismatches', details.changed]
  ]);
  byId('choose-audit-files').disabled = !details.pinned;
  byId('download-manifest').disabled = !details.pinned;
  renderComparison();
}

function auditMessage(message) {
  const status = byId('audit-feedback');
  status.textContent = message;
  status.hidden = !message;
}

byId('open-audit').addEventListener('click', () => {
  auditVersion++;
  comparisonBaseline = null;
  byId('comparison-panel').open = false;
  byId('choose-comparison-file').disabled = false;
  comparisonMessage('');
  renderAuditOverview();
  auditMessage('');
  byId('audit-results').replaceChildren();
  byId('audit-results').hidden = true;
  byId('audit-dialog').showModal();
});

function comparisonMessage(message) {
  const status = byId('comparison-feedback');
  status.textContent = message;
  status.hidden = !message;
}

function renderComparison() {
  byId('comparison-results').hidden = !comparisonBaseline;
  byId('download-comparison').hidden = !comparisonBaseline;
  if (!comparisonBaseline) return;

  const report = compareWorkspaces(comparisonBaseline, workspace);
  const projects = byId('comparison-projects');
  projects.textContent = 'Backup: ' + report.baselineTitle + ' · Current: ' + report.currentTitle +
    (report.goalChanged ? ' · Project goal changed' : '') +
    (report.noSharedEntries ? ' · No shared entries. Check that you picked the intended backup.' : '');
  renderSummary('comparison-overview', [
    ['Reviewed stage coverage lost', report.lostStages.join(', ') || 'None'],
    ['Reviewed stage coverage gained', report.gainedStages.join(', ') || 'None'],
    ['Claims added', report.counts.added],
    ['Claims changed', report.counts.changed],
    ['Claims removed', report.counts.removed],
    ['Claims unchanged', report.counts.unchanged]
  ]);

  const list = byId('comparison-items');
  list.replaceChildren();
  for (const change of report.changes) {
    const row = element('li');
    const description = element('div');
    description.append(element('strong', '', change.title),
      element('span', '', [change.reference, change.stage, change.date, ...change.fields].join(' · ')));
    const label = change.type[0].toUpperCase() + change.type.slice(1);
    row.append(description, element('span', 'status-tag ' + (change.type === 'removed' ? 'changed' : ''), label));
    list.append(row);
  }
  list.hidden = !report.changes.length;
}

byId('choose-comparison-file').addEventListener('click', () => byId('comparison-file').click());
byId('comparison-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const version = auditVersion;
  const choose = byId('choose-comparison-file');
  choose.disabled = true;
  comparisonBaseline = null;
  renderComparison();
  comparisonMessage('Reading backup…');
  try {
    if (file.size > MAX_IMPORT_BYTES) throw new Error('Choose a backup under 25 MiB.');
    const baseline = normalizeWorkspace(JSON.parse(await file.text()));
    if (version !== auditVersion || !byId('audit-dialog').open) return;
    comparisonBaseline = baseline;
    renderComparison();
    comparisonMessage('Comparison ready.');
  } catch (error) {
    if (version === auditVersion) comparisonMessage(error instanceof SyntaxError
      ? 'This file is not a valid JSON backup.' : error.message);
  } finally {
    if (version === auditVersion) choose.disabled = false;
  }
});

byId('download-comparison').addEventListener('click', () => {
  if (!comparisonBaseline) return;
  const report = compareWorkspaces(comparisonBaseline, workspace);
  download(filename('-review-comparison.json'), 'application/json', JSON.stringify(report, null, 2));
  comparisonMessage('Change report downloaded.');
});

byId('choose-audit-files').addEventListener('click', () => byId('audit-files').click());
byId('download-manifest').addEventListener('click', () => {
  const manifest = createManifest(workspace);
  download(filename('-artifact-manifest.json'), 'application/json', JSON.stringify(manifest, null, 2));
  auditMessage('Manifest downloaded. The verifier can use it without your workspace backup.');
});

byId('audit-files').addEventListener('change', async event => {
  const selected = Array.from(event.target.files);
  event.target.value = '';
  if (!selected.length) return;
  const version = auditVersion;
  const snapshot = workspace;
  const resultsList = byId('audit-results');
  try {
    const manifest = createManifest(snapshot);
    const names = new Set(manifest.files.map(file => file.name));
    const relevant = selected.filter(file => names.has(file.name));
    resultsList.replaceChildren();
    resultsList.hidden = true;
    byId('choose-audit-files').disabled = true;
    if (relevant.length > 100 || relevant.reduce((bytes, file) => bytes + file.size, 0) > 4 * MAX_IMPORT_BYTES) {
      throw new Error('Check up to 100 matching files or 100 MiB at a time.');
    }
    auditMessage('Checking selected files…');
    const candidates = [];
    for (const file of relevant) candidates.push(await fingerprintFile(file));
    if (auditVersion !== version || !byId('audit-dialog').open) return;
    if (workspace !== snapshot) throw new Error('The workspace changed during the audit. Run the check again.');
    const results = compareFiles(manifest, candidates);
    if (candidates.length) saveWorkspace(applyFileAudit(snapshot, results));
    render();
    renderAuditOverview();
    const labels = { matched: 'Matched', changed: 'File changed', missing: 'Not selected', ambiguous: 'Duplicate name' };
    for (const { file, state } of results) {
      const item = element('li');
      const description = element('div');
      description.append(element('strong', '', file.name), element('span', '', file.stage + ' · ' + file.title));
      item.append(description, element('span', 'status-tag ' +
        (state === 'matched' ? 'verified' : state === 'changed' ? 'changed' : ''), labels[state]));
      resultsList.append(item);
    }
    resultsList.hidden = false;
    const changed = results.filter(result => result.state === 'changed').length;
    const ignored = selected.length - relevant.length;
    auditMessage([
      changed + (changed === 1 ? ' mismatch.' : ' mismatches.'),
      changed && 'Mismatched claims are pending review.',
      ignored && ignored + (ignored === 1 ? ' unrelated file ignored.' : ' unrelated files ignored.')
    ].filter(Boolean).join(' '));
  } catch (error) {
    if (auditVersion === version) auditMessage(error.message);
  } finally {
    if (auditVersion === version) renderAuditOverview();
  }
});

for (const [name, items] of [['stage', STAGES], ['kind', KINDS], ['effort', EFFORTS]]) {
  for (const item of items) field(entryForm, name).append(new Option(item, item));
}

byId('all-stages').addEventListener('click', () => selectStage(''));
byId('search').addEventListener('input', render);
byId('status-filter').addEventListener('click', event => {
  if (!event.target.dataset.filter) return;
  statusFilter = event.target.dataset.filter;
  render();
});
byId('add-entry').addEventListener('click', () => openEntry());

byId('choose-proof-file').addEventListener('click', () => byId('pin-file').click());
byId('pin-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file || pinBusy) return;
  const version = dialogVersion;
  pinBusy = true;
  formError('entry-error', '');
  try {
    const fingerprint = await fingerprintFile(file);
    if (version !== dialogVersion || !byId('entry-dialog').open) return;
    artifactDraft = fingerprint;
    field(entryForm, 'status').value = 'draft';
    renderProvenance();
  } catch (error) {
    if (version === dialogVersion) formError('entry-error', error.message);
  } finally {
    if (version === dialogVersion) pinBusy = false;
  }
});

byId('remove-artifact').addEventListener('click', () => {
  artifactDraft = null;
  field(entryForm, 'status').value = 'draft';
  renderProvenance();
});

byId('check-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  const entry = fileCheckTarget;
  fileCheckTarget = null;
  event.target.value = '';
  if (!file || !entry) return;
  try {
    const candidate = await fingerprintFile(file);
    if (!workspace.entries.includes(entry)) throw new Error('The entry changed during the file check. Try again.');
    const checked = checkArtifact(entry, candidate);
    saveWorkspace({ ...workspace, entries: workspace.entries.map(item => item === entry ? checked : item) });
    render();
    if (byId('audit-dialog').open) renderAuditOverview();
    showFeedback(checked.artifact.state === 'matched'
      ? 'The selected file matches the pinned fingerprint.'
      : 'The selected file differs from the pinned fingerprint. The claim is pending review.');
  } catch (error) {
    showFeedback(error.message);
  }
});

function setRun(run) {
  runDraft = run;
  field(entryForm, 'status').value = 'draft';
  renderProvenance();
}

byId('choose-run-file').addEventListener('click', () => byId('run-file').click());
byId('run-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file || importBusy) return;
  const version = dialogVersion;
  importBusy = true;
  formError('entry-error', '');
  try {
    if (file.size > MAX_IMPORT_BYTES) throw new Error('Choose a Codex log under 25 MiB.');
    const runs = readCodexRuns(await file.text());
    if (version !== dialogVersion || !byId('entry-dialog').open) return;
    if (!runs.length) throw new Error('No supported Codex turn telemetry was found in this log.');
    importedRuns = runs;
    const choice = byId('run-choice');
    choice.replaceChildren(new Option('Select a turn…', ''), ...runs.map((run, index) =>
      new Option([run.startedAt || 'Date unrecorded', ...runDetails({ run })].join(' · '), String(index))
    ));
    byId('run-picker').hidden = runs.length < 2;
    if (runs.length === 1) setRun(runs[0]);
  } catch (error) {
    if (version === dialogVersion) formError('entry-error', error.message);
  } finally {
    if (version === dialogVersion) importBusy = false;
  }
});

byId('run-choice').addEventListener('change', event => {
  if (event.target.value !== '') setRun(importedRuns[Number(event.target.value)]);
});
byId('remove-run').addEventListener('click', () => {
  byId('run-choice').value = '';
  setRun(null);
});

for (const name of ['proof', 'source', 'model', 'effort', 'tokens', 'duration', 'stage']) {
  field(entryForm, name).addEventListener('input', () => {
    if (editingId) field(entryForm, 'status').value = 'draft';
  });
}

entryForm.addEventListener('submit', event => {
  event.preventDefault();
  try {
    if (pinBusy || importBusy) throw new Error('Wait for the selected file to finish processing.');
    const entry = normalizeEntry({
      ...Object.fromEntries(new FormData(entryForm)), id: editingId || crypto.randomUUID(), artifact: artifactDraft, run: runDraft
    });
    const entries = editingId ? workspace.entries.map(item => item.id === editingId ? entry : item) : [entry, ...workspace.entries];
    saveWorkspace({ ...workspace, entries });
    byId('entry-dialog').close();
    selectStage(selectedStage && entry.stage !== selectedStage ? entry.stage : selectedStage);
    showFeedback('Evidence saved.');
  } catch (error) {
    formError('entry-error', error.message);
  }
});

byId('delete-entry').addEventListener('click', () => {
  if (!editingId || !confirm('Delete this evidence entry?')) return;
  try {
    saveWorkspace({ ...workspace, entries: workspace.entries.filter(entry => entry.id !== editingId) });
    byId('entry-dialog').close();
    render();
    showFeedback('Evidence deleted.');
  } catch (error) {
    formError('entry-error', error.message);
  }
});

byId('edit-project').addEventListener('click', () => {
  replacingSample = false;
  field(projectForm, 'title').value = workspace.title;
  field(projectForm, 'goal').value = workspace.goal;
  byId('clear-sample').hidden = !workspace.example;
  byId('project-heading').textContent = 'Project settings';
  formError('project-error', '');
  byId('project-dialog').showModal();
});

byId('clear-sample').addEventListener('click', () => {
  replacingSample = true;
  field(projectForm, 'title').value = '';
  field(projectForm, 'goal').value = '';
  byId('project-heading').textContent = 'Start a project';
  byId('clear-sample').hidden = true;
  field(projectForm, 'title').focus();
});

projectForm.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const project = Object.fromEntries(new FormData(projectForm));
    const next = normalizeWorkspace({ ...workspace, ...project,
      entries: replacingSample ? [] : workspace.entries, example: !replacingSample && workspace.example });
    if (replacingSample && !confirm('Replace the current sample workspace and all its entries?')) return;
    saveWorkspace(next);
    byId('project-dialog').close();
    selectStage('');
    showFeedback(replacingSample ? 'New workspace created.' : 'Project settings saved.');
  } catch (error) {
    formError('project-error', error.message);
  }
});

for (const close of document.querySelectorAll('[data-close]')) {
  close.addEventListener('click', () => byId(close.dataset.close).close());
}

byId('export-pack').addEventListener('click', () => {
  download(filename('-evidence-pack.md'), 'text/markdown;charset=utf-8', exportMarkdown(workspace));
  showFeedback('Evidence Pack exported.');
});
byId('download-backup').addEventListener('click', () => {
  byId('backup-menu').open = false;
  download(filename('-backup.json'), 'application/json', JSON.stringify(workspace, null, 2));
  showFeedback('Workspace backup exported.');
});
byId('import-backup').addEventListener('click', () => {
  byId('backup-menu').open = false;
  byId('backup-file').click();
});
byId('backup-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    const next = normalizeWorkspace(JSON.parse(await file.text()));
    if (!confirm('Restore "' + next.title + '"? This replaces the workspace currently on this device.')) return;
    saveWorkspace(next);
    selectStage('');
    if (byId('audit-dialog').open) renderAuditOverview();
    showFeedback('Workspace restored.');
  } catch (error) {
    showFeedback(error instanceof SyntaxError ? 'This file is not a valid JSON backup.' : error.message);
  }
});

render();
if (loadWarning) showFeedback(loadWarning);
