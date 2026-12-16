import { createHash } from 'node:crypto';

const digest = text => createHash('sha256').update(text).digest('hex');

// Only explicitly referenced, same-origin scripts are inspected. No deployment inference.
export async function inspectLiveBundle({ route, pattern, fetchImpl = fetch }) {
  const target = new URL(route);
  if (target.protocol !== 'https:' || target.username || target.password) throw new Error('HTTPS route required');
  if (typeof pattern !== 'string' || !pattern.length) throw new Error('literal pattern required');
  const observedAt = new Date().toISOString();
  const read = async url => {
    const response = await fetchImpl(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
    let body = null;
    if (response.ok) {
      const reader = response.body?.getReader();
      const chunks = []; let size = 0;
      if (reader) try {
        while (true) {
          const {done, value} = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > 8 * 1024 * 1024) throw new Error('BODY_LIMIT');
          chunks.push(Buffer.from(value));
        }
      } finally { await reader.cancel(); }
      body = Buffer.concat(chunks);
    }
    return { url, status: response.status, body, cacheControl: response.headers.get('cache-control'), age: response.headers.get('age'), etag: response.headers.get('etag') };
  };
  const page = await read(target.href);
  const assets = [];
  const skipped = [];
  if (page.body !== null) {
    const sources = new Set();
    for (const match of page.body.toString('utf8').matchAll(/<script\b[^>]*?\s+src\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]*>/gi)) {
      const url = new URL(match[1] ?? match[2], target);
      if (url.origin !== target.origin || url.username || url.password) { skipped.push(url.origin); continue; }
      sources.add(url.href);
    }
    if (sources.size > 16) skipped.push('ASSET_LIMIT');
    for (const url of [...sources].slice(0, 16)) {
      try {
        const { body, ...metadata } = await read(url);
        assets.push({ ...metadata, sha256: body === null ? null : digest(body), matched: body === null ? null : body.toString('utf8').includes(pattern) });
      } catch (error) {
        assets.push({ url, matched: null, error: error.name });
      }
    }
  }
  const { body, ...routeEvidence } = page;
  return { observedAt, route: routeEvidence, assets, skipped, observation: assets.some(a => a.matched === true) ? 'PRESENT_IN_REFERENCED_SCRIPT' : 'UNKNOWN', coverage: 'DIRECT_SAME_ORIGIN_SCRIPT_TAGS_ONLY', deploymentParity: 'UNKNOWN', domBehavior: 'UNKNOWN' };
}
