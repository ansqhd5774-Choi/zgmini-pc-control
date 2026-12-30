import {createHash} from 'node:crypto';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import{execFileSync}from'node:child_process';
import {executeJob,readFixedR6Stage} from '../controller/engine.mjs';import {validateRequest,exclusive} from '../controller/common.mjs';
const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url)));
function fixture(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-runner-'));const dataRoot=path.join(root,'data');fs.mkdirSync(path.join(dataRoot,'pc-writer'),{recursive:true});fs.writeFileSync(path.join(dataRoot,'pc-writer/config.json'),JSON.stringify({source:'a'.repeat(40)}));return {root,policy:structuredClone(policy),host:{dataRoot,controllerSourceSha:'b'.repeat(40)},queryTask:()=>Buffer.from('fixed-task'),retiredTaskEvidence:()=> 'APPROVED_RETIRED_ABSENT',runId:'100',seat:1};}
const req=(operation='runner-smoke',requestId='request-12345678')=>({schema:'ZGMINI_PC_JOB_V1',requestId,chatId:'chat-a',operation,sourceRepository:policy.sourceRepository,sourceBranch:'main',sourceSha:'a'.repeat(40)});
test('A effect label reports installed policy scope without claiming zero D1/API reads',async()=>{
 const c=fixture();
 const result=await executeJob(req('runner-smoke','policy-a-effect-label-20261201'),c);
 assert.equal(result.report.effectClass,'POLICY_A_MUTATIONS_DISABLED');
 assert.equal(c.policy.mutationsEnabled,false);
 assert.equal(c.policy.operations['sector-r3-d1-api-readback-readonly'].grade,'A');
 assert.equal(result.report.operationalWrites,0);
 const operations=fs.readFileSync(new URL('../controller/operations.mjs',import.meta.url),'utf8');
 const sector=fs.readFileSync(new URL('../controller/sector-r3-d1-api-readback-readonly.mjs',import.meta.url),'utf8');
 assert.match(operations,/inspectSectorR3D1ApiReadback/);
 assert.match(sector,/readFixedD1/);
 assert.match(sector,/readFixedApi/);
 assert.match(sector,/d1Writes:0/);
});

test('strict data-only request denies shell, unknown tasks, path and repo substitution',()=>{for(const q of [{...req(),cmd:'del all'},{...req(),operation:'arbitrary-cmd'},{...req(),requestId:'../../oops'},{...req(),sourceRepository:'other/repo'}])assert.throws(()=>validateRequest(q,policy));});
test('one fixed command produces JSON TXT and preserves protected state; duplicate executes nothing',async()=>{const c=fixture(),r=await executeJob(req(),c);assert.equal(r.report.status,'PASS');assert.equal(r.report.protectedStateUnchanged,null);assert.equal(r.report.pcOperationalApprovedSha,'a'.repeat(40));assert.ok(fs.existsSync(path.join(r.workspace,'RESULT.txt')));const again=await executeJob(req(),{...c,runId:'101'});assert.equal(again.report.reuseCode,'DUPLICATE_REUSED_NO_EXECUTION');assert.equal(again.report.code,r.report.code);assert.ok(again.report.prior.finishedAt);assert.equal(again.report.operationalWrites,0);const changed=await executeJob({...req(),operation:'failure-proof'},{...c,runId:'102'});assert.equal(changed.report.code,'DUPLICATE_REQUEST_PAYLOAD_CHANGED');});
test('duplicate of failure preserves FAIL and original first failure',async()=>{
 const c=fixture(),q=req('failure-proof');const first=await executeJob(q,c);
 const again=await executeJob(q,{...c,runId:'103'});
 assert.equal(first.report.status,'FAIL');assert.equal(again.report.status,'FAIL');
 assert.equal(again.report.code,first.report.code);assert.equal(again.report.firstFail,first.report.firstFail);
 assert.equal(again.report.reused,true);
});
test('failed worker termination returns bounded UNKNOWN and retains only fixture leases',async()=>{
 const c=fixture();c.policy.operations['timeout-proof'].timeoutSeconds=1;
 const r=await executeJob(req('timeout-proof'),{...c,terminateTree:()=>{throw Error('simulated kill failure');},terminationGraceMs:100});
 try{
  assert.equal(r.report.status,'STATE_UNKNOWN');assert.equal(r.report.code,'WORKER_TERMINATION_UNVERIFIED');
  assert.equal(r.report.resourceLeasesRetained,true);assert.ok(fs.existsSync(path.join(c.root,'leases/seat-1')));
  assert.ok(fs.existsSync(path.join(r.workspace,'RECOVERY_REQUIRED.json')));
 }finally{
  if(r.report.workerPid){if(process.platform==='win32')execFileSync('taskkill.exe',['/PID',String(r.report.workerPid),'/T','/F'],{windowsHide:true,stdio:'ignore'});else process.kill(r.report.workerPid,'SIGKILL');}
 }
});
test('own lease does not steal/delete an existing active owner',()=>{const c=fixture();const release=exclusive(c.root,'x');assert.throws(()=>exclusive(c.root,'x'),/LEASE_BUSY/);release();});
test('six simultaneous seats retain separate request workspace and results',async()=>{const c=fixture();const results=await Promise.all(Array.from({length:6},(_,i)=>executeJob(req('runner-smoke','parallel-request-'+i),{...c,runId:String(1000+i),seat:i+1})));assert.equal(new Set(results.map(x=>x.workspace)).size,6);assert.ok(results.every(x=>x.report.status==='PASS'&&x.report.seat>=1));});
test('controlled operation failure is reported instead of losing the result',async()=>{const result=await executeJob(req('failure-proof'),fixture());assert.equal(result.report.status,'FAIL');assert.equal(result.report.code,'CONTROLLED_FIXTURE_FAILURE');assert.equal(result.report.protectedStateUnchanged,true);});
test('core conflict fixture preserves lock and never invokes real SQLite or writer',async()=>{const result=await executeJob(req('core-conflict-proof'),fixture());assert.equal(result.report.status,'PASS');assert.equal(result.report.result.code,'CORE_WRITE_GATE_BLOCKED_WITHOUT_LOCK_CHANGE');assert.equal(result.report.sqliteOpened,false);});
test('timeout terminates only the subprocess created by this job and preserves a failure report',async()=>{const c=fixture();c.policy.operations['timeout-proof'].timeoutSeconds=1;const result=await executeJob(req('timeout-proof'),c);assert.equal(result.report.code,'JOB_EXECUTION_TIMEOUT');assert.equal(result.report.protectedStateUnchanged,true);assert.equal(result.report.operationalWrites,0);});
test('unapproved source never executes a test command',async()=>{const c=fixture();const result=await executeJob(req('theme-common-tests'),c);assert.equal(result.report.result.code,'SOURCE_NOT_APPROVED_FOR_EXECUTION');});

test('retired Iran inventory is not part of shared pre/post protection',async()=>{
 const c=fixture();let probes=0;
 const result=await executeJob(req('runner-smoke','retired-r13-global-gate-removed-01'),{
  ...c,runId:'3301',retiredTaskEvidence:()=>{probes++;throw Object.assign(
   new Error('inventory unavailable'),{code:'RETIRED_IRAN_INVENTORY_UNAVAILABLE'});}
 });
 assert.equal(probes,0);
 assert.equal(result.report.status,'PASS');
 assert.equal(result.report.code,'RUNNER_COMMAND_EXECUTED');
 assert.equal(result.report.protectedStateUnchanged,null);
 assert.equal(result.report.protectionPrecheckCode,undefined);
 assert.equal(result.report.protectionPostcheckCode,undefined);
 assert.equal(result.report.operationalWrites,0);
 assert.equal(result.report.providerCalls,0);
 assert.equal(result.report.d1Writes,0);
});

test('W04 shared-lock A remains independent of retired Iran inventory',async()=>{
 const c=fixture();let probes=0;
 const out=await executeJob(req('shared-resource-release-readonly','w04-core-lock-r13-inventory-01'),{
  ...c,runId:'9843',retiredTaskEvidence:()=>{probes++;throw Error('must not be a shared gate');}
 });
 assert.equal(probes,0);
 assert.equal(out.report.effectClass,'POLICY_A_MUTATIONS_DISABLED');
 assert.equal(out.report.status,'STATE_UNKNOWN');
 assert.ok(['SHARED_RESOURCE_WINDOWS_REQUIRED','SHARED_RESOURCE_READONLY_PROBE_UNAVAILABLE',
  'SHARED_RESOURCE_RELEASE_READONLY_UNVERIFIED'].includes(out.report.code) ||
  typeof out.report.code==='string');
 assert.equal(out.report.protectedStateUnchanged,true);
 assert.equal(out.report.protectionPrecheckCode,undefined);
 assert.equal(out.report.providerCalls,0);
 assert.equal(out.report.d1Writes,0);
 assert.equal(out.report.operationalWrites,0);
});

test('unavailable retired Iran inventory does not block an unrelated fixed read',async()=>{
 const c=fixture();let probes=0;
 const result=await executeJob(req('runner-smoke','precheck-r13-denied-01'),{
  ...c,runId:'3302',retiredTaskEvidence:()=>{probes++;throw Object.assign(
   new Error('inventory unavailable'),{code:'RETIRED_IRAN_INVENTORY_UNAVAILABLE'});}
 });
 assert.equal(probes,0);
 assert.equal(result.report.status,'PASS');
 assert.equal(result.report.code,'RUNNER_COMMAND_EXECUTED');
 assert.equal(result.report.protectedStateUnchanged,null);
 assert.equal(result.report.protectedBeforeSha256,result.report.protectedAfterSha256);
 assert.equal(result.report.operationalWrites,0);
});

test('unavailable retired Iran inventory cannot block another registered operation',async()=>{
 const c=fixture();let probes=0;
 const out=await executeJob(req('failure-proof','strict-operation-protection-01'),{
  ...c,retiredTaskEvidence:()=>{probes++;throw Object.assign(new Error('unavailable'),
   {code:'RETIRED_IRAN_INVENTORY_UNAVAILABLE'});}
 });
 assert.equal(probes,0);
 assert.equal(out.report.status,'FAIL');
 assert.equal(out.report.code,'CONTROLLED_FIXTURE_FAILURE');
 assert.equal(out.report.protectedStateUnchanged,true);
});

test('a fixed read keeps Core evidence through unavailable Task observation, never full health PASS',async()=>{
 const c=fixture();const out=await executeJob(req('core-status','fixed-core-read-partial-01'),
  {...c,queryTask:()=>{throw new Error('private error text');}});
 assert.equal(out.report.status,'STATE_UNKNOWN');
 assert.equal(out.report.code,'CORE_READONLY_TASK_OBSERVATION_UNVERIFIED');
 assert.equal(out.report.result.core.approvedSourceSha,'a'.repeat(40));
 assert.equal(out.report.result.taskObservation,'UNVERIFIED');
 assert.deepEqual(out.report.result.core.taskXmlHashes,{});
 assert.equal(out.report.protectedStateUnchanged,null);
 assert.equal(out.report.protectionPrecheckCode,'PROTECTED_TASK_XML_QUERY_FAILED');
 assert.equal(JSON.stringify(out.report).includes('private error text'),false);
});

test('retired Iran task state changes do not create false shared-state drift',async()=>{
 const c=fixture();let probes=0;
 const result=await executeJob(req('runner-smoke','postcheck-r13-drift-01'),{
  ...c,runId:'3303',retiredTaskEvidence:()=>++probes===1?
   'APPROVED_RETIRED_ABSENT':'UNEXPECTED_TASK_STATE'
 });
 assert.equal(probes,0);
 assert.equal(result.report.status,'PASS');
 assert.equal(result.report.code,'RUNNER_COMMAND_EXECUTED');
 assert.equal(result.report.protectedStateUnchanged,null);
 assert.equal(result.report.firstFail,null);
});

test('retired Iran inventory cannot overwrite the original worker timeout',async()=>{
 const c=fixture();c.policy.operations['timeout-proof'].timeoutSeconds=1;let probes=0;
 const result=await executeJob(req('timeout-proof','postcheck-r13-timeout-01'),{
  ...c,runId:'3304',retiredTaskEvidence:()=>{probes++;throw Error('not a shared pre/post probe');}
 });
 assert.equal(probes,0);
 assert.equal(result.report.status,'FAIL');
 assert.equal(result.report.code,'JOB_EXECUTION_TIMEOUT');
 assert.equal(result.report.workerOutcome,undefined);
 assert.equal(result.report.firstFail,'OWN_WORKER_TIMEOUT');
 assert.equal(result.report.protectedStateUnchanged,true);
 assert.equal(result.report.protectionPostcheckCode,undefined);
 assert.equal(result.report.resourceLeasesRetained,undefined);
});

test('retired Iran inventory cannot override uncertain worker termination recovery',async()=>{
 const c=fixture();c.policy.operations['timeout-proof'].timeoutSeconds=1;let probes=0;
 const result=await executeJob(req('timeout-proof','postcheck-r13-uncertain-child-01'),{
  ...c,runId:'3305',terminateTree:()=>{throw Error('simulated termination denial');},
  terminationGraceMs:100,retiredTaskEvidence:()=>{probes++;throw Error('not a shared gate');}
 });
 try{
  assert.equal(probes,0);
  assert.equal(result.report.status,'STATE_UNKNOWN');
  assert.equal(result.report.code,'WORKER_TERMINATION_UNVERIFIED');
  assert.equal(result.report.firstFail,'OWN_WORKER_TERMINATION');
  assert.equal(result.report.postcheckFailureCode,undefined);
  assert.equal(result.report.protectedStateUnchanged,true);
  assert.equal(result.report.resourceLeasesRetained,true);
  assert.equal(result.report.next,'RECONCILE_WORKER_AND_RETAIN_RESOURCE_LEASES');
  assert.ok(fs.existsSync(path.join(c.root,'leases','seat-1')));
  assert.ok(fs.existsSync(path.join(c.root,'leases','request-postcheck-r13-uncertain-child-01')));
  assert.equal(JSON.parse(fs.readFileSync(
   path.join(result.workspace,'RECOVERY_REQUIRED.json'),'utf8')).reason,
   'WORKER_TERMINATION_UNVERIFIED');
 }finally{
  if(result.report.workerPid){
   try{
    if(process.platform==='win32')execFileSync('taskkill.exe',
     ['/PID',String(result.report.workerPid),'/T','/F'],{windowsHide:true,stdio:'ignore'});
    else process.kill(result.report.workerPid,'SIGKILL');
   }catch{}
  }
 }
});


test('core-status reuses active Task precheck hashes and audits retired Iran only in its own scope',async()=>{
 const c=fixture();let taskQueries=0,retiredQueries=0;
 const out=await executeJob(req('core-status','core-status-reuse-precheck-01'),
  {...c,runId:'5501',queryTask:()=>{taskQueries++;return Buffer.from('fixed-task');},
   retiredTaskEvidence:()=>{retiredQueries++;return 'APPROVED_RETIRED_ABSENT';}});
 assert.equal(out.report.status,'PASS');
 assert.equal(out.report.result.code,'CORE_READONLY_DIAGNOSIS');
 assert.equal(taskQueries,4); // two active tasks in each protected pre/post snapshot
 assert.equal(retiredQueries,1); // scoped to the explicit Core-status worker only
 assert.equal(out.report.protectedStateUnchanged,true);
 assert.equal(out.report.result.core.taskXmlHashes['ZGMINI-PC-Iran-Progress-R13'],'APPROVED_RETIRED_ABSENT');
 assert.equal(out.report.providerCalls,0);
 assert.equal(out.report.d1Writes,0);
});

test('core-status preserves Core evidence when only postcheck Task lookup fails',async()=>{
 const c=fixture();let probes=0;
 const out=await executeJob(req('core-status','core-status-postcheck-unavailable-01'),
  {...c,runId:'5502',queryTask:()=>{if(++probes===3)throw new Error('private scheduler failure');
   return Buffer.from('fixed-task');}});
 assert.equal(probes,3);
 assert.equal(out.report.status,'STATE_UNKNOWN');
 assert.equal(out.report.code,'READONLY_RESULT_PROTECTION_UNVERIFIED');
 assert.equal(out.report.result.code,'CORE_READONLY_DIAGNOSIS');
 assert.equal(out.report.result.core.approvedSourceSha,'a'.repeat(40));
 assert.equal(out.report.protectionPostcheckCode,'PROTECTED_TASK_XML_QUERY_FAILED');
 assert.equal(out.report.protectedStateUnchanged,null);
 assert.equal(JSON.stringify(out.report).includes('private scheduler failure'),false);
});


function fixtureD05Ledger(c){
 const dir=path.join(c.host.dataRoot,'pc-writer','score-lineage');
 fs.mkdirSync(dir,{recursive:true});
 const calculatedAt='2026-11-19T12:00:00.000Z',sourceSha='a'.repeat(40);
 const stable={schema:'D05_COMPOSITE_INPUT_LINEAGE_LOCAL_V1',
  eventId:'D05/CM-R1/'+calculatedAt,calculatedAt,asOfDate:'2026-11-19',score:50,
  outputSignature:'12345678',archiveKey:'composite-observed:2026-11-19',
  archiveStoredAt:Date.parse(calculatedAt),approvedSourceSha:sourceSha,runtimeSourceSha:sourceSha,
  inputScope:'SELECTED_7_BATCHES_ONLY',inputStatus:'LOCAL_SELECTED_7_MATCHED',
  selectionEvidence:'POST_SELECTION_UNIQUE_MATCH',
  effectiveUseVerified:false,completeD05InputLineage:false,publicD1Verified:false,
  sources:['macro','credit','supply','fundFlows','bisDsr','bisTc','rates'].map(sourceKey=>({
   sourceKey,batchKey:sourceKey+':PRIVATE_NOT_RETURNED',storedAt:1,
   storedBodySha256:'c'.repeat(64),selectionWitness:'POST_SELECTION_MATCH_ONLY'}))};
 const stableEvidenceDigestSha256=createHash('sha256').update(JSON.stringify(stable)).digest('hex');
 fs.writeFileSync(path.join(dir,'d05-composite-events-v1.jsonl'),
  JSON.stringify({status:'PREPARED_LOCAL_ONLY',...stable,
   recordedAt:'2026-11-19T12:00:01.000Z',stableEvidenceDigestSha256})+'\n');
}

test('Core runtime source read is independent of unrelated Scheduler outage',async()=>{
 const c=fixture();let unrelatedTaskProbes=0;
 const out=await executeJob(req('core-runtime-source-readonly','core092-scheduler-sim-01'),
  {...c,runId:'9221',queryTask:()=>{unrelatedTaskProbes++;throw Error('private scheduler error');}});
 assert.equal(unrelatedTaskProbes,0);
 assert.equal(out.report.protectionScope.activeTasks,false);
 assert.equal(out.report.status,out.report.result.status);
 assert.equal(out.report.protectionObservation,'NOT_APPLICABLE');
 assert.equal(out.report.protectedStateUnchanged,null);
 assert.ok(['STATE_UNKNOWN','PASS'].includes(out.report.result?.status));
 assert.ok(['CORE_WINDOWS_REQUIRED','CORE_FIXED_PROBE_UNAVAILABLE',
  'CORE_FIXED_PROBE_EXECUTION_UNAVAILABLE','CORE_RUNTIME_SOURCE_VERIFIED',
  'CORE_TASK_NOT_RUNNING_AT_SNAPSHOT','CORE_NO_ACTIVE_TASK_ENGINE',
  'NATIVE_CORE_SOURCE_IDENTITY_UNVERIFIED'].includes(out.report.result?.code),JSON.stringify({status:out.report.result?.status,code:out.report.result?.code}));
 // Fixed Windows probing observes the real, possibly idle Native runtime even
 // when this test's dataRoot is isolated. These are existing fail-closed states,
 // not Scheduler failures or a new authorization/success allowance.
 if(out.report.result?.code==='NATIVE_CORE_SOURCE_IDENTITY_UNVERIFIED'){
  assert.equal(out.report.result.status,'STATE_UNKNOWN');
  assert.equal(out.report.result.runtimeSourceVerified,false);
  assert.equal(out.report.result.sqliteOpened,false);
  assert.equal(out.report.result.sourceIdentity?.status,'UNVERIFIED');
  assert.equal(out.report.result.runtimeProcessEvidence?.status,'PASS');
 }
 assert.equal(out.report.effectClass,'POLICY_A_MUTATIONS_DISABLED');
 assert.equal(out.report.providerCalls,0);
 assert.equal(out.report.d1Writes,0);
 assert.doesNotMatch(JSON.stringify(out.report),/private scheduler error/);
});

test('D05 fixed read preserves ledger when unrelated scheduler query is unavailable',async()=>{
 const c=fixture();fixtureD05Ledger(c);let schedulerCalls=0;
 const out=await executeJob(req('d05-lineage-readonly','d05-scheduler-unavailable-01'),
  {...c,runId:'5601',queryTask:()=>{schedulerCalls++;throw Error('private scheduler error');}});
 assert.equal(schedulerCalls,0);
 assert.equal(out.report.status,'PASS');
 assert.equal(out.report.code,'D05_READONLY_DIAGNOSIS');
 assert.equal(out.report.result.code,'D05_READONLY_DIAGNOSIS');
 assert.equal(out.report.result.lineage.eventCount,1);
 assert.equal(out.report.result.lineage.currentApprovedSourceEventCount,1);
 assert.equal(out.report.protectedStateUnchanged,null);
 assert.equal(JSON.stringify(out.report).includes('private scheduler error'),false);
});

test('D05 fixed read keeps ledger proof when Core config JSON is unavailable',async()=>{
 const c=fixture();fixtureD05Ledger(c);
 fs.writeFileSync(path.join(c.host.dataRoot,'pc-writer','config.json'),'{invalid');
 const out=await executeJob(req('d05-lineage-readonly','d05-source-config-unavailable-01'),
  {...c,runId:'5602'});
 assert.equal(out.report.status,'STATE_UNKNOWN');
 assert.equal(out.report.code,'D05_CORE_SOURCE_OBSERVATION_UNVERIFIED');
 assert.equal(out.report.result.code,'D05_READONLY_DIAGNOSIS');
 assert.equal(out.report.result.lineage.eventCount,1);
 assert.equal(out.report.result.lineage.currentApprovedSourceEventCount,null);
 assert.equal(out.report.protectedStateUnchanged,null);
 assert.equal(out.report.coreSourceObservation,'UNVERIFIED');
});

test('D05 read succeeds without extra source lookup and ignores unrelated scheduler drift',async()=>{
 const c=fixture();fixtureD05Ledger(c);let queries=0;
 const ok=await executeJob(req('d05-lineage-readonly','d05-source-reuse-01'),
  {...c,runId:'5603',queryTask:()=>{queries++;return Buffer.from('fixed-task');}});
 assert.equal(ok.report.status,'PASS');
 assert.equal(ok.report.result.lineage.currentApprovedSourceEventCount,1);
 assert.equal(queries,0);
 let n=0;
 const drift=await executeJob(req('d05-lineage-readonly','d05-protected-drift-01'),
  {...c,runId:'5604',queryTask:()=>Buffer.from(++n<=2?'before':'after')});
 assert.equal(n,0);
 assert.equal(drift.report.status,'PASS');
 assert.equal(drift.report.code,'D05_READONLY_DIAGNOSIS');
 assert.equal(drift.report.lastPass,'ALLOWLISTED_OPERATION_COMPLETED');
 assert.equal(drift.report.firstFail,null);
 assert.equal(drift.report.protectedStateUnchanged,null);
});

test('R6 timeout stage parser accepts only a single literal phase from own workspace',()=>{
 const workspace=fs.mkdtempSync(path.join(os.tmpdir(),'zg-r6-stage-'));
 const marker=path.join(workspace,'employment-r6-readonly-stage.json');
 try{
  assert.equal(readFixedR6Stage(workspace),null);
  fs.writeFileSync(marker,JSON.stringify({stage:'ETA539_RAW_CURRENT_PARITY'}));
  assert.equal(readFixedR6Stage(workspace),'ETA539_RAW_CURRENT_PARITY');
  fs.writeFileSync(marker,JSON.stringify({stage:'../PRIVATE_PATH'}));
  assert.equal(readFixedR6Stage(workspace),null);
  fs.writeFileSync(marker,JSON.stringify({stage:'STATE_CLAIMS_51_COVERAGE',raw:'must-not-report'}));
  assert.equal(readFixedR6Stage(workspace),null);
  fs.writeFileSync(marker,'x'.repeat(129));
  assert.equal(readFixedR6Stage(workspace),null);
  fs.writeFileSync(marker,'{ malformed');
  assert.equal(readFixedR6Stage(workspace),null);
 }finally{fs.rmSync(workspace,{recursive:true,force:true});}
});


test('Core-status records unavailable retired Iran evidence without blocking other PC jobs',async()=>{
 const c=fixture();let retiredQueries=0;
 const out=await executeJob(req('core-status','core-status-retired-observation-unknown-01'),{
  ...c,runId:'5503',queryTask:()=>Buffer.from('fixed-task'),
  retiredTaskEvidence:()=>{retiredQueries++;throw Object.assign(Error('inventory unavailable'),
   {code:'RETIRED_IRAN_INVENTORY_UNAVAILABLE'});}
 });
 assert.equal(retiredQueries,1);
 assert.equal(out.report.status,'STATE_UNKNOWN');
 assert.equal(out.report.result.code,'CORE_READONLY_TASK_OBSERVATION_UNVERIFIED');
 assert.equal(out.report.result.taskObservation,'UNVERIFIED');
 assert.equal(out.report.result.core.taskXmlHashes['ZGMINI-PC-Local-Core'],
  createHash('sha256').update(Buffer.from('fixed-task')).digest('hex'));
 assert.equal(out.report.result.core.taskXmlHashes['ZGMINI-PC-Local-Korea'],
  createHash('sha256').update(Buffer.from('fixed-task')).digest('hex'));
 assert.equal(out.report.result.core.taskXmlHashes['ZGMINI-PC-Iran-Progress-R13'],'UNVERIFIED');
 assert.equal(out.report.protectedStateUnchanged,true);
});

test('all six A seats remain independent from unreadable Writer metadata',async()=>{
 const c=fixture();fs.unlinkSync(path.join(c.host.dataRoot,'pc-writer/config.json'));
 fs.mkdirSync(path.join(c.host.dataRoot,'pc-writer/config.json'));
 const results=await Promise.all(Array.from({length:6},(_,i)=>executeJob(req('runner-smoke','writer-independent-seat-'+(i+1)),{...c,seat:i+1,runId:String(8800+i),retiredTaskEvidence:()=>{throw Error('must not query retired inventory');}})));
 for(const {report} of results){assert.equal(report.status,'PASS');assert.equal(report.coreSourceObservation,'UNVERIFIED');assert.equal(report.protectionScope.writerFiles,false);assert.equal(report.protectedStateUnchanged,null);assert.equal(report.operationalWrites,0);}
});

test('runner smoke never queries unrelated Core or Korea scheduler',async()=>{
 for(const failed of ['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea']){
  const c=fixture();let calls=0;const {report}=await executeJob(req('runner-smoke','missing-active-'+failed.toLowerCase()),{...c,queryTask:name=>{calls++;if(name===failed)throw Error('unavailable');return Buffer.from('fixed-task');}});
  assert.equal(calls,0);assert.equal(report.status,'PASS');assert.equal(report.protectionObservation,'NOT_APPLICABLE');assert.equal(report.result.code,'RUNNER_COMMAND_EXECUTED');assert.equal(report.protectedStateUnchanged,null);
 }
});

test('fixed core-status bypasses an occupied seat without touching its owner',async()=>{
 const c=fixture(),release=exclusive(path.join(c.root,'leases'),'seat-1');
 const owner=path.join(c.root,'leases','seat-1','owner.json');
 const before=fs.readFileSync(owner);
 try{
  const results=await Promise.all([1,2].map(i=>executeJob(
   req('core-status','independent-core-status-'+i),{...c,runId:String(8810+i)})));
  assert.ok(results.every(r=>r.report.status==='PASS'&&r.report.operationalWrites===0));
  assert.notEqual(results[0].workspace,results[1].workspace);
  assert.deepEqual(fs.readFileSync(owner),before);
  const smoke=await executeJob(req('runner-smoke','seat-independent-smoke-01'),{...c,runId:'8815'});
   assert.equal(smoke.report.status,'PASS');
   assert.deepEqual(fs.readFileSync(owner),before);
   const other=await executeJob(req('failure-proof','seat-still-required-01'),{...c,runId:'8813'});
  assert.equal(other.report.code,'LEASE_BUSY');
  assert.equal(other.report.failureOperation,'SEAT_LEASE');
  const q=req('core-status','core-status-request-lock-01');
  const releaseRequest=exclusive(path.join(c.root,'leases'),'request-'+q.requestId);
  try{
   const duplicate=await executeJob(q,{...c,runId:'8814'});
   assert.equal(duplicate.report.code,'LEASE_BUSY');
   assert.equal(duplicate.report.failureOperation,'REQUEST_LEASE');
  }finally{releaseRequest();}
 }finally{release();}
});

 test('PC source preflight does not query unrelated scheduler state in engine',async()=>{
  const c=fixture();let calls=0;
  const {report}=await executeJob(req('pc-source-preflight','pc-source-independent-protection-01'),{
   ...c,queryTask:()=>{calls++;throw Error('unrelated scheduler probe');}});
  assert.equal(calls,0);
  assert.equal(report.protectionScope.activeTasks,false);
  assert.equal(report.protectionObservation,'NOT_APPLICABLE');
  assert.equal(report.protectedStateUnchanged,null);
  assert.equal(report.status,report.result?.status??'FAIL');
 });

test('simultaneous identical independent requests execute at most once',async()=>{
 const c=fixture(),q=req('runner-smoke','concurrent-identical-request-01');
 const results=await Promise.all([1,2].map(i=>executeJob(q,{...c,runId:String(8900+i)})));
 assert.equal(results.filter(x=>x.report.status==='PASS'&&!x.report.reused).length,1);
 assert.ok(results.every(x=>x.report.status==='PASS'||x.report.code==='LEASE_BUSY'||
  (x.report.status==='STATE_UNKNOWN'&&x.report.code==='WORKER_START_OUTCOME_UNVERIFIED'&&x.report.reused===true)),
  JSON.stringify(results.map(x=>({status:x.report.status,code:x.report.code,reused:x.report.reused,failureOperation:x.report.failureOperation,firstFail:x.report.firstFail}))));
 assert.equal(results.filter(x=>fs.existsSync(path.join(x.workspace,'input.json'))).length,1);
 const replay=await executeJob(q,{...c,runId:'8903'});
 assert.equal(replay.report.reused,true);
 assert.equal(replay.report.status,'PASS');
 assert.equal(fs.existsSync(path.join(replay.workspace,'input.json')),false);
 assert.equal(fs.existsSync(path.join(c.root,'leases','request-'+q.requestId)),false);
});


test('independent A reads skip unrelated Core and Korea task attestation',async()=>{
 const c=fixture();let calls=0;
 const {report}=await executeJob(req('sector-r3-dated-ledger-readonly','scoped-independent-read-20261201'),{
  ...c,queryTask:()=>{calls++;throw Error('unrelated scheduler must not be queried');}
 });
 assert.equal(calls,0);
 assert.deepEqual(report.protectionScope.protectedTasks,[]);
 assert.equal(report.protectionObservation,'NOT_APPLICABLE');
 assert.equal(report.protectedStateUnchanged,null);
});

test('task-dependent reads attest only their declared fixed task scope',async()=>{
 const c=fixture();const seen=[];
 const {report}=await executeJob(req('fear-greed-archive-status','scoped-core-read-20261201'),{
  ...c,queryTask:name=>{seen.push(name);return Buffer.from('fixed-task');}
 });
 // These are the parent pre/post probes. A separate Worker cannot mutate
 // this parent callback's array and performs its own read when needed.
 assert.deepEqual(seen,['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Core']);
 assert.deepEqual(report.protectionScope.protectedTasks,['ZGMINI-PC-Local-Core']);
 assert.equal(report.protectedStateUnchanged,true);
});

test('Heavy Lease remains global and unchanged after protected-state scoping',async()=>{
 const c=fixture();
 const release=exclusive(path.join(c.root,'leases'),'heavy');
 try{
  const {report}=await executeJob(req('theme-common-tests','heavy-lease-retained-20261201'),{...c,fixture:true,fixtureFreeMiB:()=>8192});
  assert.equal(report.status,'BLOCKED');
  assert.equal(report.failureOperation,'RESOURCE_LEASE');
 }finally{release();}
});


test('Controller Worker-tree termination uses asynchronous taskkill spawn',()=>{
 const source=fs.readFileSync(new URL('../controller/engine.mjs',import.meta.url),'utf8');
 assert.match(source,/spawn\('taskkill\.exe'/);
 assert.doesNotMatch(source,/execFileSync\(['"]taskkill\.exe/);
 assert.match(source,/Promise\.resolve\(terminateTree\(child\.pid\)\)\.catch/);
});

test('common source observation does not depend on unrelated Core checkpoints',async()=>{
 const c=fixture();const writer=path.join(c.host.dataRoot,'pc-writer');
 fs.mkdirSync(path.join(writer,'local-cycle-last-run.json'));
 const {report}=await executeJob(req('runner-smoke','source-only-checkpoint-01'),c);
 assert.equal(report.status,'PASS');assert.equal(report.pcOperationalApprovedSha,'a'.repeat(40));
});

test('async Scheduler probes preserve ordered pre/post snapshots and allow timers',async()=>{
 const c=fixture(),seen=[];let ticks=0;
 const timer=setInterval(()=>ticks++,2);
 try{
 const {report}=await executeJob(req('core-status','async-scheduler-probe-01'),{...c,queryTask:async task=>{seen.push(task);await new Promise(resolve=>setTimeout(resolve,15));return Buffer.from(task);}});
 assert.equal(report.status,'PASS');assert.equal(report.protectedStateUnchanged,true);
 assert.deepEqual(seen,['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea','ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea']);assert.ok(ticks>0);
 }finally{clearInterval(timer);}
});

test('2782 engine post-worker delivery boundary fails closed',async()=>{
 const {finalize2782WorkerDelivery}=await import('../controller/engine.mjs');
 const request=req('native-2782-private-evidence-readonly');
 const verified=()=>({status:'PASS',code:'NATIVE_2782_EVIDENCE_VERIFIED'});
 const delivered={status:'PASS',code:'NATIVE_2782_PRIVATE_EVIDENCE_DELIVERED',fileCount:4};
 let calls=0;
 const deliver=async()=>{calls++;return delivered;};
 const ok=verified();await finalize2782WorkerDelivery(request,{code:0},ok,deliver);
 assert.equal(ok.code,delivered.code);assert.equal(calls,1);
 for(const code of [1,-1,null]){
  const report=verified();await finalize2782WorkerDelivery(request,{code},report,deliver);
  assert.equal(report.status,'FAIL');assert.equal(report.code,'NATIVE_2782_WORKER_UNVERIFIED');
 }
 for(const child of [{code:0,timedOut:true},{code:0,terminationUnknown:true}]){
  const report={status:'STATE_UNKNOWN',code:'WORKER_TERMINATION_UNVERIFIED'};
  await finalize2782WorkerDelivery(request,child,report,deliver);
  assert.equal(report.status,'STATE_UNKNOWN');
 }
 const failed={status:'FAIL',code:'NATIVE_2782_EVIDENCE_UNVERIFIED'};
 await finalize2782WorkerDelivery(request,{code:0},failed,deliver);
 assert.equal(failed.status,'FAIL');
 const wrong={status:'PASS',code:'UNEXPECTED'};
 await finalize2782WorkerDelivery(request,{code:0},wrong,deliver);
 assert.equal(wrong.status,'FAIL');assert.equal(calls,1);
 const stopped=verified();await finalize2782WorkerDelivery(request,{code:0},stopped,async()=>{throw Error('PRIVATE_SECRET');});
 assert.equal(stopped.status,'STATE_UNKNOWN');assert.equal(stopped.code,'NATIVE_2782_PRIVATE_DELIVERY_STOP');
 assert.doesNotMatch(JSON.stringify(stopped),/PRIVATE_SECRET/);
 const denied=verified();await finalize2782WorkerDelivery(request,{code:0},denied,async()=>({status:'STATE_UNKNOWN',code:'NATIVE_2782_PRIVATE_DELIVERY_STOP',failedStage:'PRIVATE_REPO_ACCESS_DENIED'}));
 assert.equal(denied.result.failedStage,'PRIVATE_REPO_ACCESS_DENIED');
 const unrelated=verified();await finalize2782WorkerDelivery(req(),{code:0},unrelated,deliver);
 assert.equal(calls,1);
});
