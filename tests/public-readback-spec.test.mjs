import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { validatePublicReadbackSpec as validate } from '../controller/public-readback-spec.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const spec = () => ({ schema: 'ZGMINI_PUBLIC_READBACK_SPEC_V1', version: 1,
  target: 'consumption', fields: [{ id: 'score', operator: 'equal', required: true }] });
const encode = value => Buffer.from(JSON.stringify(value));
const check = value => { const bytes = encode(value); return validate(bytes, hash(bytes)); };
for (const target of ['consumption', 'employment']) {
  test('valid ' + target, () => {
    const value = { ...spec(), target };
    const result = check(value);
    assert.deepEqual(result, { ok: true, spec: value, sha256: hash(encode(value)) });
    assert.ok(Object.isFrozen(result.spec.fields[0]));
  });
}
test('hash mismatch before parsing', () => {
  assert.deepEqual(validate(Buffer.from('{'), '0'.repeat(64)), { ok: false, code: 'SHA256_MISMATCH' });
});
test('malformed JSON and UTF-8', () => {
  for (const bytes of [Buffer.from('{'), Buffer.from([255])])
    assert.equal(validate(bytes, hash(bytes)).code, 'INVALID_JSON');
});
test('input limits', () => {
  assert.equal(validate('{}', '0'.repeat(64)).code, 'INVALID_INPUT_TYPE');
  assert.equal(validate(Buffer.alloc(16385), '0'.repeat(64)).code, 'SPEC_TOO_LARGE');
  assert.equal(validate(encode(spec()), null).code, 'INVALID_SHA256');
});
const cases = [
  ['duplicate', s => s.fields.push({ ...s.fields[0] }), 'DUPLICATE_FIELD_ID'],
  ['unknown root key', s => { s.url = 'https://example.invalid'; }, 'INVALID_SPEC_STRUCTURE'],
  ['unknown field key', s => { s.fields[0].path = 'private'; }, 'INVALID_FIELD_STRUCTURE'],
  ['null field', s => { s.fields[0] = null; }, 'INVALID_FIELD_STRUCTURE'],
  ['wrong version', s => { s.version = '1'; }, 'INVALID_SPEC_VERSION'],
  ['unknown target', s => { s.target = 'other'; }, 'INVALID_TARGET'],
  ['empty fields', s => { s.fields = []; }, 'INVALID_FIELD_COUNT'],
  ['too many fields', s => { s.fields = Array(33).fill(s.fields[0]); }, 'INVALID_FIELD_COUNT'],
  ['numeric ID', s => { s.fields[0].id = 123; }, 'INVALID_FIELD_ID'],
  ['path ID', s => { s.fields[0].id = 'a.b'; }, 'INVALID_FIELD_ID'],
  ['unknown operator', s => { s.fields[0].operator = 'eval'; }, 'INVALID_OPERATOR'],
  ['wrong required type', s => { s.fields[0].required = 'true'; }, 'INVALID_REQUIRED'],
];
for (const [name, mutate, code] of cases) test(name, () => {
  const value = spec(); mutate(value);
  assert.deepEqual(check(value), { ok: false, code });
});
test('optional ordered series', () => {
  const value = spec();
  value.fields = [{ id: 'trend', operator: 'ordered-series-digest', required: false }];
  assert.equal(check(value).ok, true);
});
