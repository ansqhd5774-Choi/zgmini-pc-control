import test from 'node:test';
import assert from 'node:assert/strict';
import {createProtectionLockEvidenceCollector,createControllerInstallLockProvider,createIndividualEvidenceReader,createControllerIntegrityReader} from '../tools/shared-ops-protection-lock-evidence.mjs';
const now='2026-12-20T12:00:00.000Z',a='a'.repeat(64),b='b'.repeat(64);
const p=()=>({authenticated:true,publicationAllowed:true,latestVerified:true,evidenceSha256:a,observedAt:now,records:Object.fromEntries(['config-json','quota-runner','run-local','core-task','korea-task','retired-iran-task'].map(k=>[k,k==='retired-iran-task'?{approvalVerified:true,approvedState:'APPROVED_RETIRED_ABSENT',actualState:'APPROVED_RETIRED_ABSENT',absenceVerified:true}:{approvalVerified:true,approvedSha256:a,actualSha256:a}]))});
const l=()=>({authenticated:true,publicationAllowed:true,latestVerified:true,evidenceSha256:b,observedAt:now,records:Object.fromEntries(['controller-install','pc-job-heavy-memory','result-upload','writer-source'].map(k=>[k,{ownershipVerified:true,readbackVerified:true,state:'RELEASED'}]))});
const collect=(x,y)=>createProtectionLockEvidenceCollector({readProtection:async()=>x,readLocks:async()=>y}).collect({now,maxAgeMs:300000});
test('complete authenticated scopes',async()=>assert.deepEqual(Object.keys(await collect(p(),l())),['17','22']));
test('approved hash drift is reported, never protected',async()=>{const x=p();x.records['core-task'].actualSha256=b;assert.equal((await collect(x,l()))[17].value.rows.find(r=>r.key==='core-task').state,'UNPROTECTED');});
for(const [name,mutate] of [['missing',x=>delete x.records['core-task']],['unapproved',x=>x.records['core-task'].approvalVerified=false],['expired',x=>x.observedAt='2026-12-20T11:54:00.000Z'],['unauthenticated',x=>x.authenticated=false],['superseded',x=>x.latestVerified=false],['invalid digest',x=>x.evidenceSha256='bad']]){
 test(name+' protection isolated',async()=>{const x=p();mutate(x);assert.deepEqual(Object.keys(await collect(x,l())),['22']);});
}
test('partial lock evidence rejected',async()=>{const y=l();delete y.records['result-upload'];assert.deepEqual(Object.keys(await collect(p(),y)),['17']);});
test('candidate clear is not release',async()=>{const y=l();y.records['writer-source'].state='CANDIDATE_CLEAR_NOT_AUTHORIZED';assert.deepEqual(Object.keys(await collect(p(),y)),['17']);});
test('unverified owner rejected',async()=>{const y=l();y.records['controller-install'].ownershipVerified=false;assert.deepEqual(Object.keys(await collect(p(),y)),['17']);});

test('retired Iran absence must be independently verified',async()=>{const x=p();x.records['retired-iran-task'].absenceVerified=false;assert.deepEqual(Object.keys(await collect(x,l())),['22']);});
test('retired Iran hash cannot substitute for absence',async()=>{const x=p();x.records['retired-iran-task']={approvalVerified:true,approvedSha256:a,actualSha256:a};assert.deepEqual(Object.keys(await collect(x,l())),['22']);});

const context={now,maxAgeMs:300000};
const inventory=()=>({repository:'ansqhd5774-Choi/zgmini-pc-control',authenticated:true,publicationAllowed:true,evidenceSha256:a,record:{schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',status:'PASS',code:'PROCESS_INVENTORY_COLLECTED',role:'operating',operationalWrites:0,providerCalls:0,d1Writes:0,maintenance:{status:'PASS',code:'MAINTENANCE_SOURCE_READONLY',localRuntimeObservation:'OBSERVED',integrityState:'VERIFIED',runtimeSignals:{controllerFilesVerified:true},actualControllerSha:'a'.repeat(40),observedAtUtc:now,installLockReadbackVerified:true,installLockHeld:false,installLockRecoveryRequired:false}}});
test('official controller inventory provides only controller lock',async()=>{const e=await createControllerInstallLockProvider(async()=>inventory())(context);assert.equal(e.key,'controller-install');assert.equal(e.record.state,'RELEASED');});
test('controller lock without integrity fails closed',async()=>{const e=inventory();e.record.maintenance.integrityState='NOT_CHECKED';assert.equal(await createControllerInstallLockProvider(async()=>e)(context),null);});
test('controller lock alone cannot certify all locks',async()=>assert.equal(await createIndividualEvidenceReader('locks',{'controller-install':createControllerInstallLockProvider(async()=>inventory())})(context),null));
test('individual lock aggregation preserves oldest timestamp',async()=>{const providers=Object.fromEntries(Object.entries(l().records).map(([key,record])=>[key,async()=>({key,record,authenticated:true,publicationAllowed:true,latestVerified:true,evidenceSha256:b,observedAt:key==='writer-source'?'2026-12-20T11:59:00.000Z':now})]));const e=await createIndividualEvidenceReader('locks',providers)(context);assert.equal(e.observedAt,'2026-12-20T11:59:00.000Z');assert.equal(Object.keys(e.records).length,4);providers['result-upload']=async()=>null;assert.equal(await createIndividualEvidenceReader('locks',providers)(context),null);});

const integrityInventory=()=>{const e=inventory();e.record.maintenance.maintenanceFilesVerified=true;return e;};
const collectIntegrity=e=>createProtectionLockEvidenceCollector({readIntegrity:createControllerIntegrityReader(async()=>e)}).collect(context);
test('authenticated inventory publishes only controller and maintenance integrity',async()=>{const out=await collectIntegrity(integrityInventory());assert.deepEqual(out[18].value.rows,[{key:'controller',state:'VERIFIED'},{key:'maintenance',state:'VERIFIED'}]);});
for(const [name,mutate] of [['missing maintenance',e=>delete e.record.maintenance.maintenanceFilesVerified],['unverified controller',e=>e.record.maintenance.runtimeSignals.controllerFilesVerified=false],['unauthenticated',e=>e.authenticated=false],['stale',e=>e.record.maintenance.observedAtUtc='2026-12-20T11:54:00.000Z']])test('integrity rejects '+name,async()=>{const e=integrityInventory();mutate(e);assert.equal((await collectIntegrity(e))[18],undefined);});
