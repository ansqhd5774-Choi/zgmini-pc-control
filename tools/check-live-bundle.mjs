import { createHash } from 'node:crypto';

const digest = text => createHash('sha256').update(text).digest('hex');

// Heuristic HTML text candidates only; not proof of active script references.
export async function inspectLiveBundle({ route, pattern, fetchImpl = fetch }) {
  const target = new URL(route);
  if (target.protocol !== 'https:' || target.username || target.password) throw new Error('HTTPS route required');
  if (typeof pattern !== 'string' || !pattern.length) throw new Error('literal pattern required');
  const observedAt = new Date().toISOString();
  const signal = AbortSignal.timeout(15000);
  const errorCode = error => error?.code === 'BODY_LIMIT' ? 'BODY_LIMIT' : signal.aborted ? 'TIMEOUT' : 'FETCH_FAILED';
  const read = async url => {
    signal.throwIfAborted();
    const response = await fetchImpl(url, { redirect: 'error', signal });
    let body = null;
    if (response.ok) {
      const reader = response.body?.getReader();
      const chunks = []; let size = 0;
      if (reader) try {
        while (true) {
          const {done, value} = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > 8 * 1024 * 1024) throw Object.assign(new Error('BODY_LIMIT'), { code: 'BODY_LIMIT' });
          chunks.push(Buffer.from(value));
        }
      } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
      body = Buffer.concat(chunks);
    } else { await response.body?.cancel().catch(() => {}); }
    return { url, status: response.status, body, cacheControl: response.headers.get('cache-control'), age: response.headers.get('age'), etag: response.headers.get('etag') };
  };
  let page;
  try { page = await read(target.href); }
  catch (error) { page = { url: target.href, status: null, body: null, cacheControl: null, age: null, etag: null, error: errorCode(error) }; }
  const assets = [];
  const skipped = [];
  if (page.body !== null) {
    const sources = new Set();
    for (const match of page.body.toString('utf8').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*?\s+src\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]*>/gi)) {
      let url;
      try { url = new URL(match[1] ?? match[2], target); }
      catch { skipped.push('INVALID_SCRIPT_URL'); continue; }
      if (url.protocol !== 'https:' || url.origin !== target.origin || url.username || url.password) { skipped.push(url.origin); continue; }
      url.hash = '';
      sources.add(url.href);
    }
    if (sources.size > 16) skipped.push('ASSET_LIMIT');
    for (const url of [...sources].slice(0, 16)) {
      try {
        const { body, ...metadata } = await read(url);
        assets.push({ ...metadata, sha256: body === null ? null : digest(body), matched: body === null ? null : body.toString('utf8').includes(pattern) });
      } catch (error) {
        assets.push({ url, matched: null, error: errorCode(error) });
      }
    }
  }
  const { body, ...routeEvidence } = page;
  return { observedAt, pattern, route: routeEvidence, assets, skipped, observation: assets.some(a => a.matched === true) ? 'PRESENT_IN_HEURISTIC_SCRIPT_CANDIDATE' : 'UNKNOWN', coverage: 'HEURISTIC_SAME_ORIGIN_SCRIPT_TAG_TEXT_ONLY', deploymentParity: 'UNKNOWN', domBehavior: 'UNKNOWN' };
}
