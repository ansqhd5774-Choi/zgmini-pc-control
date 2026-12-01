import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectWp065259Evidence} from '../tools/wp06-recovery-evidence-precheck.mjs';

const keys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256','snapshotSha256','protectionSha256','writerSha256'];
function fixture(){
 const expected={issueNumber:1,runId:2,jobId:3,sourceSha:'a'.repeat(40),requestId:'fixture-readonly',runnerName:'zgmini-pc-06',snapshotFileCount:84};
 const liveCas=Object.fromEntries(keys.map(k=>[k,'b'.repeat(64)]));
 const ledger={updatedAt:'2026-12-01T19:00:00Z'};
 const issue={number:1,title:'pc-process-inventory-readonly',user:{login:'ansqhd5774-Choi',id:327938088},body:JSON.stringify({schema:'ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1',operation:'process-inventory-readonly',role:'operating',probe:'wp06-5259-maintenance-status-readonly',requestId:expected.requestId})};
 const run={id:2,event:'issues',head_sha:expected.sourceSha,run_attempt:1,status:'completed',conclusion:'success'};
 const job={id:3,run_id:2,name:'operating-process-snapshot',runner_name:expected.runnerName,status:'completed',conclusion:'success',steps:[{name:'Collect read-only runtime process snapshot on existing operating PC',conclusion:'success'}]};
 const receipt={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',requestId:expected.requestId,issueNumber:1,runId:'2',attempt:'1',host:'PC',role:'operating',runnerName:expected.runnerName,runnerLabel:'zgmini-pc-control',status:'PASS',code:'WP06_5259_STATUS_OBSERVED',operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0,observedAtUtc:'2026-12-01T19:01:00Z',wp065259MaintenanceStatus:{
 schema:'ZGMINI_WP06_5259_MAINTENANCE_READONLY_V1',requestId:'pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f',actualControllerSha:'86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d',status:'READ_ONLY_OBSERVED',historicalRequest:{status:'RECOVERY_REQUIRED',code:'POSTCHECK_OUTCOME_UNKNOWN',postIssueNumber:5262,updatedAt:ledger.updatedAt},recoveryEvidence:{leaseHeld:true,recoveryRequired:true,backlog:{openWindows:0}},recoveryCas:{status:'LINEAGE_CORRELATED',leaseLineageCorrelated:true,ownerAlive:false,originalLedgerMatches:true,ownerMarkerMatches:true,recoveryTimelineMatches:true,casDigests:{...liveCas}},backup:{status:'READ_ONLY_OBSERVED',snapshotHostMatchesLedger:true,snapshotFilesVerified:true,previousHostMatchesSnapshot:true,snapshotSourceSha:'d3cdc35afaf0d741b51ff29e7890b2a2372372a6',snapshotFileCount:84},protectedStateUnchanged:true,protectedDifferenceClass:'UNCHANGED',backlogReconciled:true,workflowState:'active',runtime:{state:'HEALTHY',maintenanceFilesVerified:true,controllerFilesVerified:true}}};
 return {expected,issue,run,job,liveCas,ledger,receipt};
}
function inspect(f,repin=true){const raw=Buffer.from(JSON.stringify(f.receipt));if(repin)f.expected.resultSha256=createHash('sha256').update(raw).digest('hex');return inspectWp065259Evidence({...f,raw});}
test('matching diagnostic remains non-authorizing',()=>{assert.deepEqual(inspect(fixture()),{status:'EVIDENCE_PRECHECK_MATCHED',failures:[],recoveryEligible:false});});
for(const [name,mutate,code] of [
 ['wrong actor',f=>f.issue.user.id=9,'ISSUE_IDENTITY'],
 ['wrong source',f=>f.run.head_sha='c'.repeat(40),'RUN_IDENTITY'],
 ['wrong job',f=>f.job.id=9,'JOB_IDENTITY'],
 ['collection not started',f=>f.job.steps[0].conclusion=null,'JOB_IDENTITY'],
 ['missing backup',f=>delete f.receipt.wp065259MaintenanceStatus.backup,'BACKUP_EVIDENCE'],
 ['wrong backup count',f=>f.expected.snapshotFileCount=85,'BACKUP_EVIDENCE'],
 ['CAS drift',f=>f.liveCas.ownerSha256='c'.repeat(64),'CAS_LINEAGE'],
 ['wrong original',f=>f.receipt.wp065259MaintenanceStatus.requestId='other','ORIGINAL_LINEAGE'],
 ['changed protection',f=>f.receipt.wp065259MaintenanceStatus.protectedStateUnchanged=false,'RUNTIME_PROTECTION'],
 ['stale observation',f=>f.receipt.observedAtUtc=f.ledger.updatedAt,'OBSERVATION_TIME'],
 ['write occurred',f=>f.receipt.operationalWrites=1,'RECEIPT_SCOPE']
])test(name,()=>{const f=fixture();mutate(f);const result=inspect(f);assert.equal(result.status,'INCOMPLETE');assert.ok(result.failures.includes(code));assert.equal(result.recoveryEligible,false);});
test('tampered raw bytes fail even if JSON is valid',()=>{const f=fixture();inspect(f);f.receipt.extra=true;assert.ok(inspect(f,false).failures.includes('RESULT_HASH'));});
test('invalid input fails closed',()=>{assert.equal(inspectWp065259Evidence().status,'INCOMPLETE');});
