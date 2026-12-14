import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
 projectLegacyCoreInvocationProof,
} from '../controller/legacy-core-invocation-readonly.mjs';

const source='72e78ff9fa311840b573973198db2a48fdda76ad';
const cycle='12345678-1234-4234-8234-123456789abc';
const hashes={
 'core-cycle-id.mjs':'1'.repeat(64),
 'core-origin-runtime.mjs':'2'.repeat(64),
 'core-origin-wmi.mjs':'3'.repeat(64),
};
const verified={
 status:'VERIFIED',code:'LEGACY_CORE_INVOCATION_PROOF_VERIFIED',
 independentProofVerified:true,sourceSha:source,coreCycleId:cycle,
 receiptSha256:'4'.repeat(64),completionSha256:'5'.repeat(64),
 configSha256:'6'.repeat(64),coreEntrypointSha256:'7'.repeat(64),
 coreProofFileSha256:hashes,
 // The projector must not leak any nested raw receipt/host identity fields.
 receipt:{parentPid:48100,childPid:48120,parentCommandLine:'SECRET',privateConfig:'SECRET'},
 checkpoint:{localPath:'E:/ZGmini/data/pc-writer/local-core-release-last-run.json'},
};

test('live receipt operation projects verified evidence without raw receipt or process identity',()=>{
 const out=projectLegacyCoreInvocationProof(verified);
 assert.equal(out.status,'PASS');
 assert.equal(out.code,'LEGACY_CORE_INVOCATION_PROOF_VERIFIED');
 assert.equal(out.independentProofVerified,true);
 assert.equal(out.sourceSha,source);
 assert.equal(out.coreCycleId,cycle);
 assert.equal(out.receiptSha256,verified.receiptSha256);
 assert.equal(out.completionSha256,verified.completionSha256);
 assert.equal(out.configSha256,verified.configSha256);
 assert.equal(out.operationalWrites,0);
 assert.equal(out.providerCalls,0);
 assert.equal(out.d1Writes,0);
 assert.equal(out.sqliteOpened,false);
 assert.equal(Object.hasOwn(out,'receipt'),false);
 assert.equal(Object.hasOwn(out,'checkpoint'),false);
 assert.equal(Object.hasOwn(out,'parentPid'),false);
 assert.equal(JSON.stringify(out).includes('SECRET'),false);
 assert.equal(JSON.stringify(out).includes('local-core-release-last-run.json'),false);
});

test('missing or unverified live receipt remains STATE_UNKNOWN',()=>{
 for(const value of [null,{},{
  status:'UNVERIFIED',code:'LEGACY_RECEIPT_JSON_INVALID',
  independentProofVerified:false,
 }]){
  const out=projectLegacyCoreInvocationProof(value);
  assert.equal(out.status,'STATE_UNKNOWN');
  assert.equal(out.independentProofVerified,false);
  assert.equal(out.operationalWrites,0);
  assert.equal(out.providerCalls,0);
  assert.equal(out.d1Writes,0);
 }
});

test('malformed verified proof cannot be projected as PASS',()=>{
 for(const mutate of [
  x=>x.sourceSha='bad',
  x=>x.coreCycleId='bad',
  x=>x.receiptSha256='bad',
  x=>x.completionSha256='bad',
  x=>x.configSha256='bad',
  x=>x.coreEntrypointSha256='bad',
  x=>delete x.coreProofFileSha256['core-origin-wmi.mjs'],
 ]){
  const x=structuredClone(verified);mutate(x);
  assert.equal(projectLegacyCoreInvocationProof(x).status,'STATE_UNKNOWN');
 }
});

test('new A operation is fixed, light, bounded and dispatched by the installed Controller',()=>{
 const operations=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 assert.deepEqual(operations.operations['legacy-core-invocation-proof-readonly'],
  {grade:'A',timeoutSeconds:60,resource:'light'});
 const source=fs.readFileSync(new URL('../controller/operations.mjs',import.meta.url),'utf8');
 assert.match(source,/import \{readLegacyCoreInvocationProof,projectLegacyCoreInvocationProof\} from '\.\/legacy-core-invocation-readonly\.mjs'/);
 assert.match(source,/request\.operation==='legacy-core-invocation-proof-readonly'/);
 assert.match(source,/projectLegacyCoreInvocationProof\(readLegacyCoreInvocationProof\(\)\)/);
});
