import { STAGES, summarize } from './model.js';
import { checkArtifact, normalizeArtifact } from './provenance.js';

export const MANIFEST_FORMAT = 'proofdesk-artifacts';

export function createManifest(workspace, generatedAt = new Date().toISOString()) {
  return normalizeManifest({
    format: MANIFEST_FORMAT,
    version: 1,
    project: workspace.title,
    generatedAt,
    files: workspace.entries.filter(entry => entry.artifact).map(entry => ({
      id: entry.id, title: entry.title, stage: entry.stage,
      name: entry.artifact.name, size: entry.artifact.size, sha256: entry.artifact.sha256
    }))
  });
}

export function normalizeManifest(manifest) {
  if (manifest?.format !== MANIFEST_FORMAT || manifest.version !== 1 || !Array.isArray(manifest.files) ||
      typeof manifest.project !== 'string' || !manifest.project.trim()) {
    throw new Error('Choose a ProofDesk artifact manifest.');
  }
  const date = new Date(manifest.generatedAt);
  if (isNaN(date) || date.toISOString() !== manifest.generatedAt) {
    throw new Error('The manifest generation timestamp is invalid.');
  }
  const files = manifest.files.map(file => {
    if (!file || typeof file.id !== 'string' || !file.id.trim() ||
        typeof file.title !== 'string' || !file.title.trim() || !STAGES.includes(file.stage)) {
      throw new Error('The manifest contains an invalid evidence entry.');
    }
    const artifact = normalizeArtifact({ ...file, state: 'pinned' });
    if (['.', '..'].includes(artifact.name)) throw new Error('A manifest file must have a regular filename.');
    return {
      id: file.id, title: file.title, stage: file.stage, name: artifact.name, size: artifact.size, sha256: artifact.sha256
    };
  });
  if (new Set(files.map(file => file.id)).size !== files.length) {
    throw new Error('The manifest contains duplicate evidence IDs.');
  }
  return { format: MANIFEST_FORMAT, version: 1, project: manifest.project, generatedAt: manifest.generatedAt, files };
}

export function compareFiles(manifest, candidates) {
  const byName = new Map();
  for (const candidate of candidates) {
    const variants = byName.get(candidate.name) || new Map();
    variants.set(candidate.sha256 + ':' + candidate.size, candidate);
    byName.set(candidate.name, variants);
  }
  return manifest.files.map(file => {
    const variants = byName.get(file.name);
    if (!variants) return { file, state: 'missing' };
    if (variants.size > 1) return { file, state: 'ambiguous' };
    const candidate = variants.values().next().value;
    const same = candidate.sha256 === file.sha256 && candidate.size === file.size;
    return { file, state: same ? 'matched' : 'changed', candidate };
  });
}

export function applyFileAudit(workspace, results, checkedAt = new Date().toISOString()) {
  const checked = new Map(results.filter(result => result.candidate).map(result => [result.file.id, result]));
  return {
    ...workspace,
    entries: workspace.entries.map(entry => {
      const result = checked.get(entry.id);
      return result ? checkArtifact(entry, result.candidate, checkedAt) : entry;
    })
  };
}

export function auditOverview(entries) {
  const summary = summarize(entries);
  const files = entries.filter(entry => entry.artifact);
  return {
    uncovered: STAGES.filter(stage => !summary.covered.includes(stage)),
    drafts: summary.drafts,
    pinned: files.length,
    changed: files.filter(entry => entry.artifact.state === 'changed').length,
    unchecked: files.filter(entry => entry.artifact.state === 'pinned').length
  };
}
