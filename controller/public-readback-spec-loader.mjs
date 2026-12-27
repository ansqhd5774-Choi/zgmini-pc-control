import { validatePublicReadbackSpec } from './public-readback-spec.mjs';

const paths = Object.freeze({
  consumption: 'specs/data/public-readback/consumption-v1.json',
  employment: 'specs/data/public-readback/employment-v1.json',
  marketRegime: 'specs/data/public-readback/market-regime-v1.json',
  rates: 'specs/data/public-readback/rates-v1.json',
});
const fail = code => ({ ok: false, code });
const sha = v => typeof v === 'string' && /^[0-9a-f]{40}$/.test(v);
const digest = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);

// Internal boundary only. The caller must obtain approvedSource from the
// existing authenticated approval mechanism, never from request JSON.
// readApprovedBlob must read the exact immutable Git blob at sourceSha,
// reject symlink/non-regular entries, and enforce maxBytes before returning.
export async function loadPublicReadbackSpec({ request, approvedSource, readApprovedBlob } = {}) {
  if (!request || !Object.hasOwn(paths, request.target) ||
      !digest(request.specSha256) || !sha(request.sourceSha))
    return fail('INVALID_SPEC_REQUEST');
  const path = paths[request.target];
  if (request.path !== path) return fail('SPEC_PATH_NOT_ALLOWED');
  if (!approvedSource || approvedSource.sourceSha !== request.sourceSha ||
      approvedSource.path !== path || approvedSource.specSha256 !== request.specSha256)
    return fail('SPEC_SOURCE_NOT_APPROVED');
  if (typeof readApprovedBlob !== 'function') return fail('SPEC_READER_UNAVAILABLE');
  let bytes;
  try {
    bytes = await readApprovedBlob({ sourceSha: approvedSource.sourceSha, path, maxBytes: 16384 });
  } catch {
    return fail('SPEC_READ_FAILED');
  }
  const result = validatePublicReadbackSpec(bytes, approvedSource.specSha256);
  if (!result.ok) return result;
  if (result.spec.target !== request.target) return fail('SPEC_TARGET_MISMATCH');
  return { ok: true, bytes: Buffer.from(bytes), sha256: result.sha256, sourceSha: approvedSource.sourceSha };
}
