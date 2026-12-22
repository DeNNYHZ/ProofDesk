export const MAX_IMPORT_BYTES = 25 * 1024 * 1024;

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function timestamp(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value) || !/(?:Z|[+-]\d\d:\d\d)$/.test(value)) return '';
  const date = new Date(value);
  return isNaN(date) ? '' : date.toISOString();
}

function descriptor(value) {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_.:/ -]{0,79}$/i.test(value) ? value : '';
}

export function normalizeRun(run) {
  if (run == null) return null;
  if (typeof run !== 'object' || !['completed', 'interrupted', 'partial'].includes(run.state)) {
    throw new Error('Imported run details are invalid.');
  }
  const tokens = count(run.tokens);
  const cached = count(run.cached);
  return {
    state: run.state,
    startedAt: timestamp(run.startedAt),
    model: descriptor(run.model),
    effort: descriptor(run.effort),
    tokens,
    cached: cached !== null && tokens !== null && cached <= tokens ? cached : null,
    elapsedMs: count(run.elapsedMs)
  };
}

// Only the documented telemetry fields in this rollout format reach the returned records.
export function readCodexRuns(source) {
  const turns = new Map();
  let active = null;
  let previous = null;
  const getTurn = (id, date) => {
    if (typeof id !== 'string' || !id) return null;
    if (!turns.has(id)) turns.set(id, { state: 'partial', startedAt: timestamp(date), model: '', effort: '',
      tokens: null, cached: null, elapsedMs: null });
    return turns.get(id);
  };
  const keys = [['tokens', 'total_tokens'], ['cached', 'cached_input_tokens']];

  for (const [index, line] of source.split('\n').entries()) {
    if (!line.trim()) continue;
    let record;
    try { record = JSON.parse(line); } catch {
      throw new Error('The Codex log contains invalid JSON at line ' + (index + 1) + '.');
    }
    const data = record?.payload;
    if (!data || typeof data !== 'object') continue;

    if (record.type === 'turn_context') {
      active = getTurn(data.turn_id, record.timestamp);
      if (active) {
        active.model = descriptor(data.model) || active.model;
        active.effort = descriptor(data.effort) || active.effort;
      }
    }
    if (record.type !== 'event_msg') continue;
    if (data.type === 'task_started') {
      active = getTurn(data.turn_id, record.timestamp);
    }
    if (data.type === 'task_complete' || data.type === 'turn_aborted') {
      const turn = turns.get(data.turn_id);
      if (turn) {
        turn.state = data.type === 'task_complete' ? 'completed' : 'interrupted';
        turn.elapsedMs = count(data.duration_ms);
        if (active === turn) active = null;
      }
    }
    if (data.type !== 'token_count') continue;
    const cumulative = data.info?.total_token_usage;
    const currentTotal = count(cumulative?.total_tokens);
    if (currentTotal === null || currentTotal === previous?.total_tokens) continue;
    const lastCall = data.info?.last_token_usage;
    if (active) {
      for (const [field, key] of keys) {
        const current = count(cumulative[key]);
        const prior = count(previous?.[key]);
        if (current === null) continue;
        const last = count(lastCall?.[key]);
        const delta = prior !== null && currentTotal > previous.total_tokens && current >= prior
          ? current - prior : (last !== null && last <= current ? last : null);
        if (delta !== null) {
          const total = (active[field] ?? 0) + delta;
          if (!Number.isSafeInteger(total)) throw new Error('The log contains an unsupported token count.');
          active[field] = total;
        }
      }
    }
    previous = { total_tokens: currentTotal, cached_input_tokens: count(cumulative.cached_input_tokens) };
  }

  return [...turns.values()].filter(turn => turn.model || turn.effort || turn.tokens !== null || turn.elapsedMs !== null)
    .map(normalizeRun).reverse();
}

export function normalizeArtifact(value) {
  if (value == null) return null;
  if (typeof value !== 'object') throw new Error('The file fingerprint is invalid.');
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  const size = count(value.size);
  if (!name || name.length > 255 || /[\\/\u0000-\u001f\u007f]/.test(name) || size === null ||
      typeof value.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(value.sha256) ||
      !['pinned', 'matched', 'changed'].includes(value.state)) {
    throw new Error('The file fingerprint is invalid.');
  }
  const checkedAt = timestamp(value.checkedAt);
  if (value.state !== 'pinned' && !checkedAt) throw new Error('The file check timestamp is invalid.');
  return { name, size, sha256: value.sha256, state: value.state, checkedAt };
}

export async function fingerprintFile(file) {
  if (file.size > MAX_IMPORT_BYTES) throw new Error('Choose a file under 25 MiB.');
  if (!globalThis.crypto?.subtle) throw new Error('Open ProofDesk at its localhost address to check files.');
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return normalizeArtifact({ name: file.name, size: file.size, sha256, state: 'pinned' });
}

export function checkArtifact(entry, candidate, date = new Date().toISOString()) {
  if (!entry.artifact) throw new Error('Pin a file before checking it.');
  const matched = entry.artifact.sha256 === candidate.sha256 && entry.artifact.size === candidate.size;
  return {
    ...entry,
    status: matched ? entry.status : 'draft',
    artifact: normalizeArtifact({
      ...entry.artifact, state: matched ? 'matched' : 'changed', checkedAt: date
    })
  };
}

export function runDetails(entry) {
  const run = entry.run;
  if (!run) return [
    entry.model, entry.effort && entry.effort + ' effort',
    entry.tokens !== null && entry.tokens.toLocaleString() + ' tokens',
    entry.duration !== null && entry.duration + ' s'
  ].filter(Boolean);
  return [
    run.model, run.effort && run.effort + ' effort',
    run.tokens !== null && run.tokens.toLocaleString() + ' observed tokens',
    run.elapsedMs !== null && run.elapsedMs / 1000 + ' s',
    run.state
  ].filter(Boolean);
}
