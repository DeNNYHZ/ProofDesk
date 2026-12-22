import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { exportMarkdown, normalizeEntry, normalizeWorkspace, summarize } from '../public/model.js';
import { checkArtifact, fingerprintFile, readCodexRuns } from '../public/provenance.js';

const fixture = readFileSync(new URL('../examples/codex-session.jsonl', import.meta.url), 'utf8');
const base = { id: 'proof', title: 'Verify the restored observation', stage: 'Test', kind: 'Test', date: '2026-12-01' };

test('imports isolated Codex turns, counts only observed usage, and omits private message fields', () => {
  const runs = readCodexRuns(fixture);
  assert.deepEqual(runs, [
    { state: 'interrupted', startedAt: '2026-12-01T09:10:00.000Z', model: 'example-model', effort: 'low',
      tokens: 130, cached: 110, elapsedMs: 12000 },
    { state: 'completed', startedAt: '2026-12-01T09:00:01.000Z', model: 'example-model', effort: 'medium',
      tokens: 200, cached: 140, elapsedMs: 4800 }
  ]);
  const exported = exportMarkdown(normalizeWorkspace({ version: 3, title: 'Demo', entries: [
    { ...base, status: 'draft', run: { ...runs[1], prompt: 'SECRET PROMPT' } }
  ] }));
  assert.match(exported, /Observed tokens: 200 · Cached input tokens: 140 · Elapsed: 4.8 s/);
  assert.doesNotMatch(exported, /FICTIONAL PROMPT|FICTIONAL REPLY|SECRET PROMPT|demo-turn/);
});

test('retains unknown usage in incomplete logs and uses per-call counts after a reset', () => {
  const log = (type, payload) => JSON.stringify({ type, payload });
  const ctx = turn_id => log('turn_context', { turn_id, model: 'example-model' });
  const usage = (total, last) => log('event_msg', { type: 'token_count', info: {
    total_token_usage: { total_tokens: total },
    last_token_usage: last === undefined ? undefined : { total_tokens: last }
  } });
  const runs = readCodexRuns([ctx('a'), usage(3000), ctx('b'), usage(20, 8)].join('\n'));
  assert.equal(runs[1].tokens, null);
  assert.equal(runs[0].tokens, 8);
  assert.equal(runs[0].state, 'partial');
  assert.throws(() => readCodexRuns(ctx('a') + '\ninvalid'), /line 2/);
  assert.deepEqual(readCodexRuns('{"type":"response_item","payload":{"text":"ignore"}}'), []);
});

test('fingerprints a local file using SHA-256 and preserves only file metadata', async () => {
  const original = await fingerprintFile(new File(['abc'], 'test.txt'));
  assert.deepEqual(original, { name: 'test.txt', size: 3,
    sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', state: 'pinned', checkedAt: '' });
  const workspace = normalizeWorkspace({ version: 3, title: 'Proof', entries: [
    { ...base, status: 'verified', artifact: { ...original, contents: 'DO NOT STORE ME' } }
  ] });
  assert.deepEqual(workspace.entries[0].artifact, original);
  assert.doesNotMatch(exportMarkdown(workspace), /DO NOT STORE ME/);
});

test('mismatching bytes revoke review while retaining the baseline fingerprint', async () => {
  const file = await fingerprintFile(new File(['original'], 'result.txt'));
  const sameBytes = await fingerprintFile(new File(['original'], 'renamed.txt'));
  const changedBytes = await fingerprintFile(new File(['changed'], 'result.txt'));
  const reviewed = normalizeEntry({ ...base, status: 'verified', artifact: file });
  const date = '2026-12-01T09:00:01Z';
  const same = checkArtifact(reviewed, sameBytes, date);
  assert.equal(same.status, 'verified');
  assert.equal(same.artifact.state, 'matched');
  const mismatch = checkArtifact(same, changedBytes, date);
  assert.equal(mismatch.status, 'draft');
  assert.equal(mismatch.artifact.state, 'changed');
  assert.equal(mismatch.artifact.sha256, file.sha256);
  assert.deepEqual(summarize([mismatch]).covered, []);
  assert.throws(() => normalizeEntry({ ...mismatch, status: 'verified' }), /Recheck the original/);
  const restored = checkArtifact(mismatch, sameBytes, date);
  assert.equal(restored.status, 'draft');
  assert.equal(restored.artifact.state, 'matched');
  assert.equal(normalizeEntry({ ...restored, status: 'verified' }).status, 'verified');
});
