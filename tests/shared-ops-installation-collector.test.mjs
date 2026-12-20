import test from 'node:test';
import assert from 'node:assert/strict';
import {createInstallationCollector as create} from '../tools/shared-ops-installation-collector.mjs';
const now='2026-12-19T00:00:00.000Z',repository='owner/repo',a='a'.repeat(40),b='b'.repeat(40),h='c'.repeat(64);
const evidence=component=>({authenticated:true,publicationAllowed:true,component,repository,observedAt:now,evidenceSha256:h,installedSha:a,installationVerified:true,scope:'LANE_EXECUTION',lane:component,executionSha:a,executionVerified:true,mode:'NATIVE',selectedVerified:true,selectedSha:a,selectedManifestSha256:h,activeVerified:true,activeSha:b,previousVerified:true,previousSha:b,previousEvidenceSha256:h,comparable:true});
const run=async(overrides={})=>create({publicRepositories:[repository],providers:Object.fromEntries(['Controller','WriterA','WriterB','Core'].map(c=>[c,async()=>({...evidence(c),...overrides[c]})]))}).collect({now,maxAgeMs:1000});
test('two installed units and separate execution lanes',async()=>{const x=await run();assert.equal(x.installations.length,2);assert.equal(x.observations[6].value.executionSha,a);assert.equal(x.observations[7].value.executionSha,a);assert.deepEqual(Object.keys(x.observations[9].value),['Controller','Core']);assert.equal(x.observations[9].value.Core.sha,b);});
test('core selected and active distinct',async()=>{const x=await run();assert.equal(x.observations[8].value.installedSha,a);assert.equal(x.observations[8].value.activeSha,b);});
test('writer observation is not installation',async()=>{const x=await run({WriterA:{scope:'PREIMAGE'}});assert.equal(x.observations[6],undefined);assert.ok(x.observations[9]);});
test('overlay comparison disabled',async()=>{const x=await run({Core:{overlay:true}});assert.equal(x.installations.find(i=>i.component==='Core').comparable,false);});
test('stale and private evidence excluded',async()=>{const x=await run({Controller:{observedAt:'2026-12-18T00:00:00.000Z'},WriterB:{repository:'private/repo'}});assert.equal(x.installations.length,1);});
test('untrusted or private official evidence excluded',async()=>{const x=await run({Controller:{authenticated:false},WriterA:{publicationAllowed:false}});assert.equal(x.installations.length,1);});
test('core unverified selection excluded',async()=>{const x=await run({Core:{selectedVerified:false}});assert.equal(x.observations[8],undefined);});

import {projectControllerInventory} from '../tools/shared-ops-installation-collector.mjs';
const inventoryRepository='ansqhd5774-Choi/zgmini-pc-control';
const inventory={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',role:'operating',status:'PASS',code:'PROCESS_INVENTORY_COLLECTED',operationalWrites:0,providerCalls:0,d1Writes:0,maintenance:{status:'PASS',code:'MAINTENANCE_SOURCE_READONLY',localRuntimeObservation:'OBSERVED',integrityState:'VERIFIED',runtimeSignals:{controllerFilesVerified:true},controllerFilesVerified:null,actualControllerSha:a,observedAtUtc:now,installLockReadbackVerified:true,installLockHeld:false,installLockRecoveryRequired:false}};
const envelope={record:inventory,repository:inventoryRepository,evidenceSha256:h,authenticated:true,publicationAllowed:true};
const inventoryRun=async e=>create({publicRepositories:[inventoryRepository],providers:{Controller:async()=>projectControllerInventory(e)}}).collect({now,maxAgeMs:1000});
test('controller inventory projects verified installed SHA without comparison assumption',async()=>{const x=await inventoryRun(envelope);assert.equal(x.observations[5].value.installedSha,a);assert.equal(x.installations[0].comparable,false);assert.equal(x.observations[9],undefined);});
test('controller inventory rejects stale observation',async()=>{const x=await inventoryRun({...envelope,record:{...inventory,maintenance:{...inventory.maintenance,observedAtUtc:'2026-12-18T00:00:00.000Z'}}});assert.deepEqual(x.installations,[]);});
test('controller inventory rejects unverified or locked evidence',async()=>{for(const patch of [{integrityState:'UNVERIFIED'},{controllerFilesVerified:false},{installLockHeld:true},{runtimeSignals:{}},{actualControllerSha:null}])assert.equal(projectControllerInventory({...envelope,record:{...inventory,maintenance:{...inventory.maintenance,...patch}}}),null);});
test('controller inventory rejects unauthenticated and non-operating evidence',()=>{assert.equal(projectControllerInventory({...envelope,authenticated:false}),null);assert.equal(projectControllerInventory({...envelope,publicationAllowed:false}),null);assert.equal(projectControllerInventory({...envelope,record:{...inventory,role:'handoff'}}),null);});

import {projectCoreInventory} from '../tools/shared-ops-installation-collector.mjs';
const coreRepo='ansqhd5774-Choi/zgmini';
const native={status:'PASS',code:'NATIVE_CORE_OBSERVED',mode:'NATIVE',operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,selected:{status:'VERIFIED',sourceSha:a,manifestSha256:h},active:{status:'VERIFIED',verified:true,taskOriginVerified:true,sourceSha:b,manifestSha256:h}};
const coreEnvelope={repository:coreRepo,authenticated:true,publicationAllowed:true,evidenceSha256:h,observedAt:now,record:{schema:'ZGMINI_PC_RESULT_V1',operation:'core-status',status:'PASS',result:{core:{nativeCore:native}}}};
const corePatch=patch=>({...coreEnvelope,record:{...coreEnvelope.record,result:{core:{nativeCore:{...native,...patch}}}}});
const coreRun=e=>create({publicRepositories:[coreRepo],providers:{Core:async()=>projectCoreInventory(e)}}).collect({now,maxAgeMs:1000});
test('native core selected and active pins remain distinct',async()=>{const x=await coreRun(coreEnvelope);assert.equal(x.observations[8].value.installedSha,a);assert.equal(x.observations[8].value.activeSha,b);assert.equal(x.observations[8].value.entryInstallSha,null);assert.equal(x.installations[0].comparable,false);});
test('native core rejects unverified selection and non-native mode',()=>{for(const patch of [{mode:'LEGACY'},{selected:{...native.selected,status:'UNVERIFIED'}},{selected:{...native.selected,manifestSha256:null}},{operationalWrites:1}])assert.equal(projectCoreInventory(corePatch(patch)),null);});
test('native core does not infer active pin from selected or completed',async()=>{const x=await coreRun(corePatch({active:{...native.active,taskOriginVerified:false},completed:{sourceSha:b}}));assert.equal(x.observations[8].value.activeSha,null);});
test('native core rejects unauthenticated and public summary inputs',()=>{for(const patch of [{authenticated:false},{publicationAllowed:false},{observedAt:null},{record:{nativeCore:native}}])assert.equal(projectCoreInventory({...coreEnvelope,...patch}),null);});
test('native core stale observation is excluded by collector',async()=>{const x=await coreRun({...coreEnvelope,observedAt:'2026-12-18T00:00:00.000Z'});assert.equal(x.observations[8],undefined);});

test('lane installation claims cannot substitute for execution evidence',async()=>{const x=await run({WriterA:{scope:'LANE_INSTALLATION'},WriterB:{executionVerified:false}});assert.equal(x.observations[6],undefined);assert.equal(x.observations[7],undefined);assert.ok(x.observations[9]);});
test('missing real installation history remains unknown',async()=>{for(const c of ['Controller','Core'])assert.equal((await run({[c]:{previousVerified:false}})).observations[9],undefined);});

import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
test('Writer A original receipt byte integrity and execution identity',()=>{
  const bytes=readFileSync(new URL('../results/50101590920-1-seat-4.json',import.meta.url));
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(blob,'c741ff9f111a1cdec78cb7740d324f06c74e25c8');
  const receipt=JSON.parse(bytes.toString('utf8'));
  assert.equal(receipt.requestId,'pc-realtime-e1-r4-alpaca-preimage-20261218-01');
  assert.equal(receipt.actualExecutionSha,'2db20a174df2aa6afdd7c23e599be91f00d0c56a');
  assert.equal(receipt.controlSourceSha,receipt.actualExecutionSha);
  assert.notEqual(receipt.reused,true);
  assert.equal(receipt.result.observedAt,'2026-12-17T16:30:11.329Z');
  console.log('WRITER_A_ORIGINAL_RECEIPT '+JSON.stringify({blobSha:blob,bytes:bytes.length,evidenceSha256:createHash('sha256').update(bytes).digest('hex'),executionSha:receipt.actualExecutionSha,observedAt:receipt.result.observedAt}));
});

import {normalizedResult} from '../tools/maintenance-agent.mjs';
const writerRequest={operation:'pc-writer-source-install',requestId:'00000000-0000-4000-8000-000000000001',targetControllerSha:null,writerEffectSha256:h};
const writerResult={status:'SUCCEEDED',writerStatus:'WRITER_B_INSTALLED_VERIFIED',requestId:writerRequest.requestId,writerEffectSha256:h,manifestSha256:h,sourceSha:b,candidateSourceSha:b,fileCount:1,code:'WRITER_B_INSTALLED_VERIFIED'};
const identityProof={schema:'ZGMINI_WRITER_EXECUTION_IDENTITY_V1',requestId:writerRequest.requestId,effectSha256:h,lane:'WriterB',executionRepository:inventoryRepository,executionRoute:'INDEPENDENT_MAINTENANCE_RECEIVER',executionVerified:true,executionSha:a,observedAt:now,installedManifestSha256:h};
const sealIdentity=proof=>({...proof,evidenceSha256:createHash('sha256').update(JSON.stringify(proof)).digest('hex')});
const writerIdentity=sealIdentity(identityProof);
const normalizeWriter=(identity,patch={})=>normalizedResult(writerRequest,{...writerResult,...patch,writerExecutionIdentity:identity},writerResult.code);
test('Writer B identity preserves distinct execution and installed target SHA',()=>{
 const result=normalizeWriter(writerIdentity);
 assert.equal(result.status,'SUCCEEDED');
 assert.deepEqual(result.writerExecutionIdentity,writerIdentity);
 assert.equal(result.writerSourceSha,b);
});
test('Writer B identity rejects foreign request, effect, lane, repository and route even with recomputed digest',()=>{
 for(const patch of [{requestId:'foreign'},{effectSha256:'d'.repeat(64)},{lane:'WriterA'},{executionRepository:'foreign/repo'},{executionRoute:'OTHER'},{executionVerified:false},{observedAt:'invalid'}]){
  const result=normalizeWriter(sealIdentity({...identityProof,...patch}));
  assert.equal(result.writerExecutionIdentity,undefined);
  assert.equal(result.status,'SUCCEEDED');
 }
});
test('Writer B identity rejects changed SHA and manifest without matching digest',()=>{
 for(const patch of [{executionSha:b},{installedManifestSha256:'d'.repeat(64)},{evidenceSha256:'e'.repeat(64)}])
  assert.equal(normalizeWriter({...writerIdentity,...patch}).writerExecutionIdentity,undefined);
});
test('Writer B identity survives ledger serialization and delivery normalization',()=>{
 const first=normalizeWriter(writerIdentity);
 const restored=JSON.parse(JSON.stringify(first));
 const delivered=normalizedResult(writerRequest,restored,restored.code);
 assert.deepEqual(delivered.writerExecutionIdentity,first.writerExecutionIdentity);
 assert.equal(delivered.status,first.status);
});
test('Writer B legacy receipt remains unchanged without identity',()=>{
 const old=normalizeWriter(undefined);
 assert.equal(old.status,'SUCCEEDED');
 assert.equal(old.writerExecutionIdentity,undefined);
 assert.deepEqual(normalizedResult(writerRequest,JSON.parse(JSON.stringify(old)),old.code),old);
});
test('Writer B unsuccessful effect cannot publish execution identity',()=>{
 assert.equal(normalizeWriter(writerIdentity,{status:'BLOCKED',writerStatus:'WRITER_B_PREFLIGHT_STOP'}).writerExecutionIdentity,undefined);
});
