import { createHash } from 'node:crypto';
import { validatePublicReadbackSpec } from './public-readback-spec.mjs';
import { getPublicReadbackField, selectPublicReadbackDomain } from './public-readback-registry.mjs';

const MAX_BODY = 2_000_000;
const MAX_RESULT = 16384;
const fail = code => ({ status: 'STATE_UNKNOWN', code });
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function parseBody(value) {
  // Only serialized JSON is accepted at this boundary.
  if (typeof value !== 'string' || Buffer.byteLength(value, 'utf8') > MAX_BODY) return null;
  try { return JSON.parse(value); } catch { return null; }
}
function project(field, body, domain) {
  const value = field.read(body, domain);
  if (value == null) return { status: 'MISSING' };
  if (!field.valid(value, body)) return { status: 'INVALID' };
  if (field.operator === 'ordered-series-digest') {
    return { status: 'VALID', value: {
      count: value.length, firstDate: value[0].date,
      lastDate: value.at(-1).date, sha256: digest(value)
    }};
  }
  return { status: 'VALID', value };
}
// expectedSha256 must come from a separately verified approved source.
// This pure engine does not establish authorization or perform I/O.
export function comparePublicReadback({ specBytes, expectedSha256, d1Row, apiResponse } = {}) {
  const validated = validatePublicReadbackSpec(specBytes, expectedSha256);
  if (!validated.ok) return fail(validated.code);
  const { spec, sha256 } = validated;
  const fields = spec.fields.map(item => ({ item, field: getPublicReadbackField(spec.target, item.id) }));
  if (fields.some(({item,field}) => !field || field.operator !== item.operator))
    return fail('FIELD_NOT_APPROVED');
  const rawStoredAt = d1Row?.stored_at;
  const storedAt = typeof rawStoredAt === 'number' ? rawStoredAt :
    typeof rawStoredAt === 'string' && /^[1-9][0-9]{0,15}$/.test(rawStoredAt) ? Number(rawStoredAt) : NaN;
  if (!Number.isSafeInteger(storedAt) || storedAt <= 0) return fail('D1_CURRENT_MISSING');
  if (apiResponse?.httpStatus !== 200) return fail('API_UNAVAILABLE');
  const a = parseBody(d1Row?.body), b = parseBody(apiResponse?.body);
  const da = selectPublicReadbackDomain(a, spec.target), db = selectPublicReadbackDomain(b, spec.target);
  if (!da || !db) return fail('PUBLIC_BODY_INVALID');
  const results = fields.map(({item,field}) => {
    const d1 = project(field,a,da), api = project(field,b,db);
    const status = d1.status === 'INVALID' || api.status === 'INVALID' ? 'INVALID' :
      d1.status === 'MISSING' || api.status === 'MISSING' ? 'MISSING' :
      JSON.stringify(d1.value) === JSON.stringify(api.value) ? 'MATCH' : 'MISMATCH';
    return { id: item.id, required: item.required, status, d1, api };
  });
  const failed = results.some(r => r.status === 'INVALID' || r.status === 'MISMATCH' ||
    (r.required && r.status === 'MISSING'));
  const partial = results.some(r => r.status === 'MISSING');
  const out = {
    schema: 'ZGMINI_PUBLIC_READBACK_RESULT_V1',
    status: failed ? 'FAIL' : partial ? 'PARTIAL' : 'PASS',
    code: failed ? 'PUBLIC_FIELDS_NOT_MATCHED' : partial ? 'PUBLIC_FIELDS_INCOMPLETE' : 'PUBLIC_FIELDS_MATCHED',
    target: spec.target, specSha256: sha256, d1StoredAt: storedAt,
    apiHttpStatus: 200, fields: results,
    providerCalls: 0, d1Writes: 0, operationalWrites: 0
  };
  return Buffer.byteLength(JSON.stringify(out), 'utf8') <= MAX_RESULT ? out : fail('RESULT_TOO_LARGE');
}
