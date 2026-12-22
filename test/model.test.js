import assert from 'node:assert/strict';
import test from 'node:test';
import { STAGES, exportMarkdown, normalizeEntry, normalizeWorkspace, summarize } from '../public/model.js';

const base = {
  id: 'sample', title: 'Run baseline checks', stage: 'Test', kind: 'Test',
  date: '2024-02-29', status: 'draft'
};

test('a claim without proof can stay pending but cannot be reviewed', () => {
  const pending = normalizeEntry(base);
  assert.deepEqual(summarize([pending]), { reviewed: 0, drafts: 1, covered: [] });
  assert.throws(() => normalizeEntry({ ...base, status: 'verified', proof: '  ' }), /before marking/);
  const withProof = normalizeEntry({ ...base, proof: 'Six tests passed' });
  assert.deepEqual(summarize([withProof]).covered, []);
});

test('two reviewed claims in the same stage cover it once', () => {
  const a = normalizeEntry({ ...base, status: 'verified', proof: 'Six tests passed' });
  const b = normalizeEntry({ ...base, id: 'b', status: 'verified', source: 'https://example.org/results' });
  assert.deepEqual(summarize([a, b]), { reviewed: 2, drafts: 0, covered: ['Test'] });
  assert.deepEqual(summarize([{ ...a, status: 'draft' }]).covered, []);
});

test('evidence links admit HTTP and HTTPS and reject credentials and script URLs', () => {
  assert.equal(normalizeEntry({ ...base, source: 'https://example.org' }).source, 'https://example.org/');
  for (const source of ['javascript:alert(1)', 'file:///documents/checks', 'https://user:pw@example.org']) {
    assert.throws(() => normalizeEntry({ ...base, source }), /HTTP or HTTPS/);
  }
});

test('calendar and optional run fields preserve valid zero and reject invalid values', () => {
  const entry = normalizeEntry({ ...base, date: ' 2024-02-29 ', tokens: '0', duration: 0, effort: 'Medium' });
  assert.equal(entry.date, '2024-02-29');
  assert.equal(entry.tokens, 0);
  assert.equal(entry.duration, 0);
  assert.equal(normalizeEntry(base).tokens, null);
  assert.throws(() => normalizeEntry({ ...base, date: '2023-02-29' }), /calendar date/);
  assert.throws(() => normalizeEntry({ ...base, tokens: '-1' }), /whole number/);
  assert.throws(() => normalizeEntry({ ...base, duration: '1.2' }), /whole number/);
  assert.throws(() => normalizeEntry({ ...base, effort: 'Ultra' }), /reasoning effort/);
});

test('backups round-trip a workspace and reject invalid or duplicate records', () => {
  const workspace = normalizeWorkspace({ version: 2, title: 'Test project', entries: [base] });
  assert.deepEqual(normalizeWorkspace(JSON.parse(JSON.stringify(workspace))), workspace);
  assert.throws(() => normalizeWorkspace({ ...workspace, version: 4 }), /ProofDesk JSON/);
  assert.throws(() => normalizeWorkspace({ ...workspace, entries: [base, base] }), /duplicate/);
  assert.throws(() => normalizeWorkspace({ ...workspace, entries: [{ ...base, stage: 'Other' }] }), /lifecycle stage/);
});

test('old workspaces migrate without dropping proof or combining records', () => {
  const entries = ['Explore', 'Define', 'Design', 'Verify', 'Deliver'].map((stage, id) => ({
    ...base, id: String(id), stage, status: 'verified', proof: 'Result ' + id, tokens: id
  }));
  const migrated = normalizeWorkspace({ version: 1, title: 'Earlier backup', entries });
  assert.equal(migrated.version, 3);
  assert.deepEqual(migrated.entries.map(entry => entry.stage), ['Understand', 'Plan', 'Plan', 'Test', 'Ship']);
  assert.deepEqual(migrated.entries.map(({ stage, ...entry }) => entry),
    entries.map(({ stage, ...entry }) => ({ ...entry, source: '', model: '', effort: '', duration: null, artifact: null, run: null })));
  assert.deepEqual(summarize(migrated.entries).covered, ['Understand', 'Plan', 'Test', 'Ship']);
  assert.deepEqual(normalizeWorkspace(migrated), migrated);
  assert.throws(() => normalizeWorkspace({ ...migrated, entries }), /lifecycle stage/);
});

test('prior v2 workspaces carry manual evidence forward without inventing provenance', () => {
  const workspace = normalizeWorkspace({ version: 2, title: 'Manual project', entries: [{
    ...base, proof: 'Original result', model: 'recorded-model', effort: 'Medium', tokens: 0, duration: 7, status: 'verified'
  }] });
  assert.equal(workspace.version, 3);
  assert.equal(workspace.entries[0].artifact, null);
  assert.equal(workspace.entries[0].run, null);
  assert.deepEqual(summarize(workspace.entries).covered, ['Test']);
  assert.match(exportMarkdown(workspace), /Model: recorded-model · Effort: Medium · Tokens: 0 · Elapsed: 7 s/);
});

test('Markdown includes every stage, pending statuses, and recorded model usage', () => {
  const entry = { ...base, model: 'test-model', tokens: 0, duration: 4, proof: 'Pending log' };
  const workspace = normalizeWorkspace({ version: 2, title: 'Test project', entries: [entry] });
  const report = exportMarkdown(workspace);
  assert.deepEqual(STAGES, ['Understand', 'Plan', 'Build', 'Test', 'Review', 'Document', 'Ship', 'Automate']);
  assert.deepEqual([...report.matchAll(/^## (.+)$/gm)].map(match => match[1]), ['Review summary', ...STAGES]);
  assert.match(report, /0 of 8 stages have reviewed evidence/);
  assert.match(report, /Pending review/);
  assert.match(report, /Model: test-model · Tokens: 0 · Elapsed: 4 s/);
  assert.match(report, /No evidence recorded/);
});
