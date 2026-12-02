import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = relative => fs.readFileSync(new URL('../' + relative, import.meta.url), 'utf8');
const operations = read('controller/operations.mjs');
const common = read('controller/common.mjs');
const w05 = read('controller/w05-wpsfd42-service-readonly.mjs');
const entry = read('controller/entry.mjs');

const block = id => {
  const start = operations.indexOf(`if(request.operation==='${id}')`);
  assert.ok(start >= 0, `missing dispatch: ${id}`);
  const candidates = [
    operations.indexOf('if(request.operation===', start + 10),
    operations.indexOf('throw Object.assign(new Error(\'OPERATION_NOT_ALLOWED\')', start + 10),
  ].filter(x => x >= 0);
  const end = candidates.length ? Math.min(...candidates) : operations.length;
  return operations.slice(start, end);
};

test('A-grade local writes are limited to per-request workspace diagnostics and fixtures', () => {
  const coreStatus = block('core-status');
  assert.match(coreStatus, /path\.join\(workspace,'core-status-readonly-stage\.json'\)/);
  assert.doesNotMatch(coreStatus, /writeJson\(path\.join\(dataRoot/);

  const collection = block('employment-r6-collection-evidence-readonly');
  assert.match(collection, /path\.join\(workspace,'employment-r6-readonly-stage\.json'\)/);
  assert.doesNotMatch(collection, /writeJson\(path\.join\(dataRoot/);

  const conflict = block('core-conflict-proof');
  assert.match(conflict, /path\.join\(workspace,'core-fixture'\)/);
  assert.match(conflict, /scope:'ISOLATED_FIXTURE'/);

  const isolation = block('isolation-proof');
  assert.match(isolation, /path\.join\(workspace,'isolation\.json'\)/);
  assert.match(isolation, /ISOLATED_WORKSPACE_VERIFIED/);
});

test('approved-source execution remains hash-gated and workspace-scoped', () => {
  const commonTests = block('theme-common-tests');
  assert.match(commonTests, /host\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.match(commonTests, /host\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.match(commonTests, /host\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.match(commonTests, /host\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.match(commonTests, /host\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.doesNotMatch(commonTests, /CLOUDFLARE_API_TOKEN/);
  assert.match(commonTests, /ZGMINI_DATA_ROOT:path\.join\(tmp,'fixture-data'\)/);

  const shadow = block('theme-platform-shadow-readonly');
  assert.match(shadow, /runApprovedShadowReadOnly\(\{request,host,dataRoot\}\)/);
  assert.match(operations, /request\.sourceBranch===SHADOW_BRANCH/);
  assert.match(operations, /request\?\.sourceRepository==='ansqhd5774-Choi\/zgmini'/);
  assert.match(operations, /'--platform-shadow'/);
  assert.match(operations, /checkpointPersistence==='TRANSIENT_MEMORY_ONLY'/);
  assert.match(operations, /d1Writes===0&&result\.schedulerWrites===0/);
  assert.match(operations, /d1Reads:Number\.isSafeInteger\(result\.d1Reads\)/);
  assert.match(operations, /publicApiReads:Number\.isSafeInteger\(result\.publicApiReads\)/);
});

test('W05 service reader is approved-source-only and confines generated files to workspace', () => {
  const service = block('w05-wpsfd42-service-readonly');
  assert.match(service, /runW05ServiceStoredReadonly\(\{request,host,dataRoot,workspace\}\)/);
  assert.match(w05, /host\?\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.match(w05, /host\?\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.match(w05, /host\?\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.match(w05, /host\?\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.match(w05, /host\?\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.match(w05, /host\?\.approvedSources\?\.\[request\.sourceSha\]/);
  assert.doesNotMatch(w05, /CLOUDFLARE_API_TOKEN/);
});

test('source-audit is a fixed-host read-only lookup for the policy-pinned repository', () => {
  assert.match(common, /need\(request\.sourceRepository===policy\.sourceRepository,'SOURCE_REPOSITORY'\)/);
  const audit = block('source-audit');
  assert.match(audit, /https:\/\/api\.github\.com\/repos\//);
  assert.equal([...audit.matchAll(/await fetch\(/g)].length, 2);
  assert.match(audit, /SOURCE_COMMIT_READONLY_VERIFIED/);
  assert.doesNotMatch(audit, /spawn\(|writeFileSync|appendFileSync|\.run\(/);
});

test('persistent R6 evidence options are rejected before Worker dispatch', () => {
  const denial = entry.indexOf("need(false,'A_READONLY_EFFECT_NOT_ALLOWED')");
  const worker = entry.indexOf("await import('./engine.mjs')");
  assert.ok(denial >= 0 && worker > denial);
  assert.match(entry, /raw\.pit0605Raw===true\|\|raw\.pit0408Private===true/);
});
