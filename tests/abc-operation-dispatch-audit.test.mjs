import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = relative => fs.readFileSync(new URL(relative, root), 'utf8');
const policy = JSON.parse(read('config/operations.json'));
const operationsSource = read('controller/operations.mjs');
const engineSource = read('controller/engine.mjs');

const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const dispatchCount = (source, id) =>
  [...source.matchAll(new RegExp(`request\\.operation\\s*===\\s*['"]${escapeRegExp(id)}['"]`, 'g'))].length;

test('every registered operation has exactly one explicit runtime dispatch', () => {
  const ids = Object.keys(policy.operations);
  assert.ok(ids.length > 0, 'operation registry must not be empty');
  // JSON.parse collapses duplicate keys; count declarations in the raw registry.
  const raw = read('config/operations.json');
  for (const id of ids) {
    const declarations = [...raw.matchAll(new RegExp(`"${escapeRegExp(id)}"\\s*:\\s*\\{`, 'g'))];
    assert.equal(declarations.length, 1, `duplicate or missing registry declaration: ${id}`);
  }
  const missing = [];
  const duplicated = [];
  for (const id of ids) {
    const count = dispatchCount(operationsSource, id);
    if (count === 0) missing.push(id);
    if (count > 1) duplicated.push({ id, count });
  }
  assert.deepEqual(missing, [], 'registered operations without an explicit dispatch');
  assert.deepEqual(duplicated, [], 'operation IDs with ambiguous duplicate dispatch branches');
});

test('registered operations retain bounded A-grade resource contracts', () => {
  for (const [id, operation] of Object.entries(policy.operations)) {
    assert.match(id, /^[a-z0-9-]{3,80}$/);
    assert.equal(operation.grade, 'A', id);
    assert.ok(Number.isSafeInteger(operation.timeoutSeconds) &&
      operation.timeoutSeconds >= 1 && operation.timeoutSeconds <= 300, id);
    assert.ok(['light', 'heavy'].includes(operation.resource), id);
    if (operation.resource === 'heavy') {
      assert.ok(Number.isSafeInteger(operation.minimumFreeMiB) &&
        operation.minimumFreeMiB >= 384, id);
    }
  }
});

test('Public admission remains A-only, mutation-disabled and non-retrying', () => {
  assert.equal(policy.mutationsEnabled, false);
  assert.equal(policy.maxAutomaticRetries, 0);
  assert.match(
    fs.readFileSync(new URL('../controller/entry.mjs', import.meta.url), 'utf8'),
    /admitted\.visibility==='PUBLIC'[\s\S]*?policy\.operations\[raw\.operation\]\?\.grade==='A'[\s\S]*?policy\.mutationsEnabled===false[\s\S]*?policy\.maxAutomaticRetries===0/
  );
});

test('request validation rejects operation IDs outside the installed registry', () => {
  const common = read('controller/common.mjs');
  assert.match(common, /Object\.hasOwn\(policy\.operations,request\.operation\)/);
  assert.match(engineSource, /DUPLICATE_REUSED_NO_EXECUTION/);
  assert.match(engineSource, /if\(reusePrior\(\)\)return finalize\(\);[\s\S]*?releaseRequest=exclusive\([\s\S]*?if\(reusePrior\(\)\)return finalize\(\);/);
  assert.match(common, /OPERATION_NOT_ALLOWED/);
});

test('policy CAS observation remains a bounded A-grade read-only dispatch',()=>{
 assert.deepEqual(policy.operations['ci-controller-b-policy-cas-readonly'],{grade:'A',timeoutSeconds:60,resource:'light'});
 assert.equal(dispatchCount(operationsSource,'ci-controller-b-policy-cas-readonly'),1);
});
