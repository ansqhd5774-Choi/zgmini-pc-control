import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = relative => fs.readFileSync(new URL('../' + relative, import.meta.url), 'utf8');
const entry = read('controller/entry.mjs');
const candidate = read('controller/employment-r6-candidate-readonly.mjs');
const operations = read('controller/operations.mjs');

test('A-grade R6 read operation rejects modes that persist private evidence on the PC', () => {
  const requestValidation = entry.indexOf('const raw=validateRequest(JSON.parse(event.issue.body),policy)');
  const publicGate = entry.indexOf("if(admitted.visibility==='PUBLIC')");
  const effectGuard = entry.indexOf("need(false,'A_READONLY_EFFECT_NOT_ALLOWED')");
  const engineImport = entry.indexOf("await import('./engine.mjs')");
  assert.ok(requestValidation >= 0 && publicGate > requestValidation);
  assert.ok(effectGuard > publicGate && engineImport > effectGuard,
    'persistent evidence modes must be denied before loading or dispatching the Worker');
  assert.match(entry, /raw\.operation==='employment-r6-candidate-stage-readonly'/);
  assert.match(entry, /raw\.pit0605Raw===true\|\|raw\.pit0408Private===true/);
});

test('the denied R6 modes are genuinely persistent PC filesystem effects', () => {
  assert.match(candidate, /path\.join\(writer,'pit-evidence'\)/);
  assert.match(candidate, /fs\.writeFileSync\(target,bytes,\{flag:'wx',mode:0o600\}\)/);
  assert.match(candidate, /retainPit0605PrivateEvidence\(/);
  assert.match(candidate, /retainPit0408PrivateEvidence\(/);
  assert.match(candidate, /if\(request\.pit0605Raw===true\)/);
  assert.match(candidate, /if\(request\.pit0408Private===true/);
});

test('the R6 read-only operation remains available without persistent-evidence flags', () => {
  const guard = entry.slice(entry.indexOf("if(raw.operation==='employment-r6-candidate-stage-readonly'"),
    entry.indexOf("if(Object.hasOwn(raw,'preimageManifestPath'))"));
  assert.match(guard, /raw\.pit0605Raw===true\|\|raw\.pit0408Private===true/);
  assert.doesNotMatch(guard, /pit04Offset/);
  assert.match(operations, /if\(request\.operation==='employment-r6-candidate-stage-readonly'\)/);
});
