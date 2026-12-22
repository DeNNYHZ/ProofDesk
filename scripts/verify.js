import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { compareFiles, normalizeManifest } from '../public/audit.js';
import { MAX_IMPORT_BYTES } from '../public/provenance.js';

async function fingerprint(path, name) {
  const hash = createHash('sha256');
  let size = 0;
  for await (const chunk of createReadStream(path)) {
    size += chunk.length;
    if (size > MAX_IMPORT_BYTES) throw new Error('A proof file exceeds the 25 MiB check limit: ' + JSON.stringify(name));
    hash.update(chunk);
  }
  return { name, size, sha256: hash.digest('hex') };
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 2) throw new Error('Usage: npm run verify -- <manifest.json> <proof-directory>');
  const [manifestPath, directory] = args;
  const manifest = normalizeManifest(JSON.parse(await readFile(manifestPath, 'utf8')));
  if (!manifest.files.length) throw new Error('The manifest has no pinned proof files.');
  const needed = new Set(manifest.files.map(file => file.name));
  const candidates = [];
  // Inspect directory entries rather than opening paths supplied by the manifest.
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isFile() && needed.has(entry.name)) {
      candidates.push(await fingerprint(join(directory, entry.name), entry.name));
    }
  }
  const results = compareFiles(manifest, candidates);
  const report = results.map(({ file, state }) => ({ id: file.id, stage: file.stage, file: file.name, result: state }));
  console.log(JSON.stringify({ project: manifest.project, files: report }, null, 2));
  process.exitCode = results.some(result => result.state !== 'matched') ? 1 : 0;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
