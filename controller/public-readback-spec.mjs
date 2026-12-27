import { createHash } from 'node:crypto';
import { TextDecoder } from 'node:util';

const fail = code => ({ ok: false, code });
const exactKeys = (value, keys) => value !== null &&
  typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

// Structural validation only; callers must establish trusted spec provenance
// and authorize each field against the target registry separately.
export function validatePublicReadbackSpec(bytes, expectedSha256) {
  if (!Buffer.isBuffer(bytes)) return fail('INVALID_INPUT_TYPE');
  if (bytes.length > 16384) return fail('SPEC_TOO_LARGE');
  if (typeof expectedSha256 !== 'string' ||
      !/^[0-9a-f]{64}$/.test(expectedSha256)) return fail('INVALID_SHA256');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (sha256 !== expectedSha256) return fail('SHA256_MISMATCH');
  let spec;
  try {
    spec = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return fail('INVALID_JSON');
  }
  if (!exactKeys(spec, ['schema', 'version', 'target', 'fields']))
    return fail('INVALID_SPEC_STRUCTURE');
  if (spec.schema !== 'ZGMINI_PUBLIC_READBACK_SPEC_V1' || spec.version !== 1)
    return fail('INVALID_SPEC_VERSION');
  if (!['consumption', 'employment', 'marketRegime', 'rates'].includes(spec.target))
    return fail('INVALID_TARGET');
  if (!Array.isArray(spec.fields) || spec.fields.length < 1 || spec.fields.length > 32)
    return fail('INVALID_FIELD_COUNT');
  const seen = new Set();
  for (const field of spec.fields) {
    if (!exactKeys(field, ['id', 'operator', 'required']))
      return fail('INVALID_FIELD_STRUCTURE');
    if (typeof field.id !== 'string' || !/^[A-Za-z][A-Za-z0-9]{0,63}$/.test(field.id))
      return fail('INVALID_FIELD_ID');
    if (seen.has(field.id)) return fail('DUPLICATE_FIELD_ID');
    seen.add(field.id);
    if (!['equal', 'ordered-series-digest'].includes(field.operator))
      return fail('INVALID_OPERATOR');
    if (typeof field.required !== 'boolean') return fail('INVALID_REQUIRED');
    Object.freeze(field);
  }
  Object.freeze(spec.fields);
  return { ok: true, spec: Object.freeze(spec), sha256 };
}
