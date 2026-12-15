import test from 'node:test';
import assert from 'node:assert/strict';
import {projectIndependentCas,projectTechnicalEvidence} from '../tools/independent-cas-projection.mjs';
const request={schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)};
const identity={ownerVerified:true,repositoryVerified:true,readerVerified:true};
const evidence={observedAtMs:99000,manifestSha256:'a'.repeat(64),maintenanceFilesVerified:true,startupHashVerified:true,receiverIdentityVerified:true,receiverFresh:true,receiverListening:true,installLock:{held:false,recoveryRequired:false},unfinishedRecoveryMarkersAbsent:true};
const run=e=>projectIndependentCas(request,identity,e,100000);
test('complete evidence passes without authority',()=>assert.deepEqual(run(evidence),{status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false}));
test('public source-only receiver accepted as observation only',()=>assert.equal(run({...evidence,receiverListening:false,receiverSourceOnly:true}).executionAuthorized,false));
for(const [name,patch] of Object.entries({manifest:{manifestSha256:'b'.repeat(64)},runtime:{maintenanceFilesVerified:false},startup:{startupHashVerified:false},receiver:{receiverIdentityVerified:false},freshness:{receiverFresh:false},mode:{receiverListening:false},lease:{installLock:{held:true,recoveryRequired:false}},recovery:{installLock:{held:false,recoveryRequired:true}},missingRecovery:{installLock:{held:false}},marker:{unfinishedRecoveryMarkersAbsent:false},stale:{observedAtMs:1}})){
 test('reject '+name,()=>assert.equal(run({...evidence,...patch}).status,'UNKNOWN'));
}

test('safe runner memory metrics survive the public technical evidence projection',()=>{const projected=projectTechnicalEvidence({status:'PASS',resource:{totalMiB:32768,freeMiB:16384,unknownMetric:123,secret:'private'},unregisteredMetric:456});assert.deepEqual(projected.value,{status:'PASS',resource:{totalMiB:32768,freeMiB:16384}});assert.equal(projected.returnContract.status,'COMPLETE');assert.ok(projected.returnContract.protectedFieldCount>=3)});
test('runner memory metrics require finite numbers and exact allowlisted keys',()=>{const projected=projectTechnicalEvidence({resource:{totalMiB:NaN,freeMiB:'16384',totalMB:32768,freeMB:16384}});assert.deepEqual(projected.value,{resource:{}});assert.equal(projected.returnContract.status,'COMPLETE')});


test('bounded lowercase Writer stage identifiers survive the shared technical evidence return',()=>{
 const projected=projectTechnicalEvidence({failures:[
  {stage:'market',reason:'MARKET_REQUIRED_SCORE_MISSING'},
  {stage:'w05-saved-sidecar:qfr',reason:'QFR_D1_SOURCE_STALE'},
  {stage:'projection-publication:assetBubble',reason:'PROJECTION_NOT_READY'},
 ]});
 assert.deepEqual(projected.value.failures,[
  {stage:'market',reason:'MARKET_REQUIRED_SCORE_MISSING'},
  {stage:'w05-saved-sidecar:qfr',reason:'QFR_D1_SOURCE_STALE'},
  {stage:'projection-publication:assetBubble',reason:'PROJECTION_NOT_READY'},
 ]);
 assert.equal(projected.returnContract.status,'COMPLETE');
});

test('unbounded or message-like stage strings are withheld and mark evidence incomplete',()=>{
 const secret='private response body with credentials';
 const projected=projectTechnicalEvidence({failures:[
  {stage:'../../private/path'},
  {stage:secret},
  {stage:'UPPER CASE NOT A STAGE'},
 ]});
 assert.deepEqual(projected.value.failures,[{},{},{}]);
 assert.equal(projected.returnContract.status,'INCOMPLETE');
 assert.deepEqual(projected.returnContract.missingFields,[
  '/failures/0/stage','/failures/1/stage','/failures/2/stage'
 ]);
 assert.equal(JSON.stringify(projected).includes(secret),false);
});
