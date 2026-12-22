import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { applyFileAudit, auditOverview, compareFiles, createManifest, normalizeManifest } from '../public/audit.js';
import { normalizeWorkspace } from '../public/model.js';
import { fingerprintFile } from '../public/provenance.js';

const day = '2026-12-01';
const iso = day + 'T09:00:00.000Z';
const pin = (name, data) => fingerprintFile(new File([data], name));
const evidence = (id, artifact, stage = 'Test') => ({
  id, title: 'Claim ' + id, stage, kind: 'Test', date: day, status: 'verified', artifact, proof: 'Unshared proof note'
});
const workspace = entries => normalizeWorkspace({ version: 3, title: 'Demo', entries });

test('manifest includes only baseline file metadata and rejects invalid paths and duplicate IDs', async () => {
  const pinned = await pin('report.txt', 'abc');
  const value = workspace([evidence('one', pinned), evidence('unlinked', null)]);
  const manifest = createManifest(value, iso);
  assert.deepEqual(manifest.files, [{
    id: 'one', title: 'Claim one', stage: 'Test', name: 'report.txt', size: 3, sha256: pinned.sha256
  }]);
  assert.doesNotMatch(JSON.stringify(manifest), /Unshared proof note|unlinked/);
  assert.throws(() => normalizeManifest({ ...manifest, files: [{ ...manifest.files[0], name: '../report.txt' }] }), /fingerprint/);
  assert.throws(() => normalizeManifest({ ...manifest, files: [...manifest.files, ...manifest.files] }), /duplicate/);
  assert.throws(() => normalizeManifest({ ...manifest, generatedAt: 'yesterday' }), /timestamp/);
});

test('one batch reports matches, changed files, omissions, and ambiguous filenames', async () => {
  const match = await pin('match.txt', 'same');
  const changed = await pin('changed.txt', 'before');
  const notSelected = await pin('not-selected.txt', 'other');
  const ambiguous = await pin('ambiguous.txt', 'first');
  const original = workspace([
    evidence('same', match, 'Understand'), evidence('diff', changed, 'Build'),
    evidence('not-selected', notSelected, 'Test'), evidence('ambiguous', ambiguous, 'Ship')
  ]);
  const results = compareFiles(createManifest(original, iso), [
    match, match, await pin('changed.txt', 'after'), ambiguous, await pin('ambiguous.txt', 'second')
  ]);
  assert.deepEqual(results.map(result => result.state), ['matched', 'changed', 'missing', 'ambiguous']);
  const updated = applyFileAudit(original, results, iso);
  assert.equal(updated.entries[0].artifact.state, 'matched');
  assert.equal(updated.entries[0].status, 'verified');
  assert.equal(updated.entries[1].status, 'draft');
  assert.equal(updated.entries[1].artifact.sha256, changed.sha256);
  assert.equal(updated.entries[2], original.entries[2]);
  assert.equal(updated.entries[3], original.entries[3]);
  assert.equal(auditOverview(updated.entries).changed, 1);
  assert.equal(auditOverview(updated.entries).unchecked, 2);
  assert.ok(auditOverview(updated.entries).uncovered.includes('Build'));
  assert.ok(!auditOverview(updated.entries).uncovered.includes('Ship'));
});

test('matching bytes later do not resume a withdrawn review', async () => {
  const old = await pin('proof.txt', 'first');
  const replacement = await pin('proof.txt', 'second');
  const original = workspace([evidence('one', old)]);
  const manifest = createManifest(original, iso);
  const withdrawn = applyFileAudit(original, compareFiles(manifest, [replacement]), iso);
  const restored = applyFileAudit(withdrawn, compareFiles(manifest, [old]), iso);
  assert.equal(restored.entries[0].artifact.state, 'matched');
  assert.equal(restored.entries[0].status, 'draft');
});

test('CLI verifies a local manifest independently and returns useful exit codes', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'proofdesk-audit-test-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const manifestPath = join(temp, 'manifest.json');
  const file = join(temp, 'proof.txt');
  const script = fileURLToPath(new URL('../scripts/verify.js', import.meta.url));
  const pinData = await pin('proof.txt', 'reference');
  const run = () => spawnSync(process.execPath, [script, manifestPath, temp], { encoding: 'utf8' });
  await writeFile(manifestPath, JSON.stringify(createManifest(workspace([evidence('one', pinData)]), iso)));

  const missing = run();
  assert.equal(missing.status, 1, missing.stderr);
  assert.equal(JSON.parse(missing.stdout).files[0].result, 'missing');
  await writeFile(file, 'reference');
  const matching = run();
  assert.equal(matching.status, 0, matching.stderr);
  assert.equal(JSON.parse(matching.stdout).files[0].result, 'matched');
  await writeFile(file, 'shifted');
  const changed = run();
  assert.equal(changed.status, 1, changed.stderr);
  assert.equal(JSON.parse(changed.stdout).files[0].result, 'changed');
  await writeFile(manifestPath, '{}');
  assert.equal(run().status, 2);
});

test('CLI skips linked proof files', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'proofdesk-link-test-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const source = join(temp, 'source.txt');
  const manifestPath = join(temp, 'manifest.json');
  await writeFile(source, 'proof');
  try {
    await symlink(source, join(temp, 'proof.txt'), 'file');
  } catch (error) {
    if (error.code !== 'EPERM') throw error;
    t.skip('This environment disallows creation of file symlinks.');
    return;
  }
  const data = await pin('proof.txt', 'proof');
  await writeFile(manifestPath, JSON.stringify(createManifest(workspace([evidence('one', data)]), iso)));
  const command = spawnSync(process.execPath, [
    fileURLToPath(new URL('../scripts/verify.js', import.meta.url)), manifestPath, temp
  ], { encoding: 'utf8' });
  assert.equal(command.status, 1, command.stderr);
  assert.equal(JSON.parse(command.stdout).files[0].result, 'missing');
});
