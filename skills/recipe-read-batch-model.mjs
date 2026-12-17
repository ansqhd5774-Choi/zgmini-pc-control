import { createHash } from 'node:crypto';

// Offline model only. No operation dispatch, filesystem writes, or network access.
export async function modelReadBatch({ identity, steps, previous = null, observe }) {
  if (typeof identity !== 'string' || !identity || !Array.isArray(steps) || !steps.length ||
      typeof observe !== 'function') throw new Error('INVALID_MODEL_INPUT');
  const ids = new Set();
  for (const s of steps) {
    if (!s || typeof s.id !== 'string' || !s.id || ids.has(s.id) ||
        s.effectClass !== 'READ_ONLY' || s.independent !== true) throw new Error('UNSAFE_MODEL_STEP');
    ids.add(s.id);
  }
  const pin = createHash('sha256').update(JSON.stringify([identity, steps.map(s => s.id)])).digest('hex');
  if (previous && (previous.pin !== pin || !Array.isArray(previous.results) ||
      previous.results.length !== steps.length || previous.results.some((r,i) =>
        r?.id !== steps[i].id || !['PASS','FAILED'].includes(r.status) ||
        (r.status === 'PASS' && !Object.hasOwn(r,'keyOutput'))))) throw new Error('CHECKPOINT_MISMATCH');
  const results = await Promise.all(steps.map(async (s,i) => {
    const saved = previous?.results[i];
    if (saved?.status === 'PASS') return saved;
    try {
      const keyOutput = await observe(s.id);
      if (keyOutput === undefined) throw new Error('MISSING_OUTPUT');
      return { id:s.id, status:'PASS', keyOutput };
    } catch {
      return { id:s.id, status:'FAILED' };
    }
  }));
  return { pin, results, complete:results.every(r=>r.status==='PASS') };
}
