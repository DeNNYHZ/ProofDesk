import assert from 'node:assert/strict';
import test from 'node:test';
import { compareWorkspaces } from '../public/comparison.js';
import { normalizeWorkspace } from '../public/model.js';

const claim = (id, overrides = {}) => ({
  id, title: 'Evidence ' + id, stage: 'Test', kind: 'Test', date: '2026-12-01',
  status: 'verified', proof: 'Private proof note', ...overrides
});
const workspace = (entries, overrides = {}) =>
  normalizeWorkspace({ version: 3, title: 'Trail log', entries, ...overrides });

test('compares claims by ID and reports only changes to reviewed stage coverage', () => {
  const baseline = workspace([
    claim('withdrawn'), claim('removed', { title: 'Same claim title', stage: 'Plan' }),
    claim('retained', { stage: 'Plan' }), claim('moved', { stage: 'Build' })
  ], { goal: 'Original goal' });
  const current = workspace([
    claim('retained', { stage: 'Plan' }), claim('withdrawn', { status: 'draft' }),
    claim('added', { title: 'Same claim title', stage: 'Test', status: 'draft' }),
    claim('moved', { stage: 'Automate' })
  ], { title: 'New trail log', goal: 'Revised goal' });

  const report = compareWorkspaces(baseline, current);
  assert.deepEqual(report.counts, { added: 1, changed: 2, removed: 1, unchanged: 1 });
  assert.equal(report.baselineTitle, 'Trail log');
  assert.equal(report.currentTitle, 'New trail log');
  assert.equal(report.goalChanged, true);
  assert.equal(report.noSharedEntries, false);
  assert.deepEqual(report.gainedStages, ['Automate']);
  assert.deepEqual(report.lostStages, ['Build', 'Test']);
  assert.deepEqual(report.changes, [
    { type: 'changed', title: 'Evidence withdrawn', stage: 'Test', date: '2026-12-01',
      reference: 'B1', fields: ['Review (Reviewed → Pending review)'] },
    { type: 'added', title: 'Same claim title', stage: 'Test', date: '2026-12-01', reference: 'N1', fields: [] },
    { type: 'changed', title: 'Evidence moved', stage: 'Automate', date: '2026-12-01',
      reference: 'B4', fields: ['Stage (Build → Automate)'] },
    { type: 'removed', title: 'Same claim title', stage: 'Plan', date: '2026-12-01', reference: 'B2', fields: [] }
  ]);
});

test('ignores file recheck timestamps, detects provenance changes, and omits underlying proof', () => {
  const artifact = { name: 'private-results.txt', size: 12, sha256: 'a'.repeat(64),
    state: 'matched', checkedAt: '2026-12-01T10:00:00Z' };
  const before = claim('entry-private-id', {
    title: 'Baseline result', artifact, source: 'https://example.com/private-path', model: 'private-model', tokens: 20
  });
  const baseline = workspace([before], { goal: 'Private goal text' });
  const recheck = workspace([{
    ...before, artifact: { ...artifact, checkedAt: '2026-12-02T10:00:00Z' }
  }], { goal: 'Private goal text' });
  assert.equal(compareWorkspaces(baseline, recheck).counts.unchanged, 1);

  const current = workspace([{
    ...before, title: 'Updated result', kind: 'Code', date: '2026-12-02',
    proof: 'Another private note', status: 'draft', tokens: 50,
    artifact: { ...artifact, state: 'changed' }
  }]);
  const report = compareWorkspaces(baseline, current);
  assert.deepEqual(report.changes[0].fields, [
    'Claim title', 'Evidence type', 'Entry date', 'Review (Reviewed → Pending review)',
    'Proof note or link', 'File check status', 'Codex run details'
  ]);
  assert.doesNotMatch(JSON.stringify(report),
    /private proof note|another private note|private-path|private-model|private-results|entry-private-id|private goal text|a{64}/i);
  const rePinned = workspace([{ ...before, artifact: { ...artifact, sha256: 'b'.repeat(64) } }]);
  assert.deepEqual(compareWorkspaces(baseline, rePinned).changes[0].fields, ['Pinned proof file']);
});

test('uses normalized legacy stages and flags unrelated nonempty backups', () => {
  const baseline = workspace([claim('legacy', { stage: 'Verify' })], { version: 1 });
  const current = workspace([claim('legacy')]);
  assert.deepEqual(compareWorkspaces(baseline, current).counts,
    { added: 0, changed: 0, removed: 0, unchanged: 1 });
  assert.equal(compareWorkspaces(baseline, workspace([claim('other')])).noSharedEntries, true);
  assert.equal(compareWorkspaces(workspace([]), current).noSharedEntries, false);
});

test('distinguishes same-title claims without exposing saved IDs', () => {
  const first = claim('private-first-id', { title: 'Verify release', date: '2026-12-01' });
  const second = claim('private-second-id', { title: 'Verify release', date: '2026-12-02' });
  const baseline = workspace([first, second]);
  const [removedFirst] = compareWorkspaces(baseline, workspace([second])).changes;
  const [removedSecond] = compareWorkspaces(baseline, workspace([first])).changes;
  assert.deepEqual([removedFirst.reference, removedSecond.reference], ['B1', 'B2']);
  assert.deepEqual([removedFirst.date, removedSecond.date], ['2026-12-01', '2026-12-02']);

  const current = workspace([
    { ...second, date: '2026-12-01' }, first,
    claim('private-new-id', { title: 'Verify release' })
  ]);
  const report = compareWorkspaces(baseline, current);
  assert.deepEqual(report.changes.map(change => change.reference), ['B2', 'N1']);
  assert.doesNotMatch(JSON.stringify(report), /private-(first|second|new)-id/);
});
