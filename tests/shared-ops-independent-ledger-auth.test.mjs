import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyIndependentLedger} from '../tools/shared-ops-independent-ledger-auth.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const bytes=v=>Buffer.from(JSON.stringify(v));
const old='3c7d4cfefacf072fd35cb19706b352c64c5e4fd2',target='555f95708984580cd7d5a0fd05a80b718e867710',id='pc-update-3f1c0413-37dd-4b44-900e-75c709d492ff';
function fixture(recovery=false){
 const manifestBytes=Buffer.from("{\n  \"schema\": \"ZGMINI_PC_UPDATE_V1\",\n  \"installedSha\": \"3c7d4cfefacf072fd35cb19706b352c64c5e4fd2\",\n  \"targetSha\": \"555f95708984580cd7d5a0fd05a80b718e867710\",\n  \"allowFiles\": [\n    {\n      \"path\": \"controller/common.mjs\",\n      \"sha256\": \"9e940a92c0f3ac332ba4d8a5d52b4bac0d647340bdb30863e2628b5b70d27083\"\n    },\n    {\n      \"path\": \"controller/entry.mjs\",\n      \"sha256\": \"1874aa1b0b9c6ce109a15737a608a711b81aecb7e3bdcc475032be8b54c1dca7\"\n    },\n    {\n      \"path\": \"controller/preimage-manifest-stager.mjs\",\n      \"sha256\": \"806950791803cfc9a1fb387dfdbc4b74757304c48df20e90a2d9b76d52c8cf10\"\n    },\n    {\n      \"path\": \"controller/upload.mjs\",\n      \"sha256\": \"a0a6065c7f2fd8f816e6b0a9efd9e7aba14e990bd0336aadc6b0be74baaefe8e\"\n    }\n  ],\n  \"purpose\": \"pc-controller-maintenance\",\n  \"approval\": {\n    \"grade\": \"B\",\n    \"scope\": \"PC_CONTROL_CONTROLLER_UPDATE\",\n    \"ref\": \"https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4260\"\n  },\n  \"checks\": {\n    \"targetSha\": \"555f95708984580cd7d5a0fd05a80b718e867710\",\n    \"status\": \"PASS\",\n    \"manifestSha256\": \"006d8d2c3ed9c78581e34e0713c97d74dff6b1bb09a278fde5f25fa9c1db68b8\"\n  },\n  \"backup\": {\n    \"strategy\": \"VERSIONED_SNAPSHOT\",\n    \"rollback\": {\n      \"kind\": \"RESTORE_INSTALLED_SHA\",\n      \"sha\": \"3c7d4cfefacf072fd35cb19706b352c64c5e4fd2\"\n    }\n  },\n  \"postOperation\": \"core-status\",\n  \"postSourceBranch\": \"main\",\n  \"postSourceSha\": \"0d7b5bbc82d50b3d9097318d0b016981ac29b006\",\n  \"controllerOnlyInstall\": true,\n  \"selectiveSource\": {\n    \"schema\": \"ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1\",\n    \"branch\": \"codex/public-a-controller-postcheck-selective-20261128\",\n    \"mainSha\": \"9b12c27a341fe3f982e93a631497bdf23547d371\",\n    \"customPaths\": []\n  }\n}\n");
 const issue={number:4263,user:{id:327938088,login:'ansqhd5774-Choi'},body:JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId:id,chatId:'chat-test-independent',operation:'controller-update',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',targetControllerSha:target,approvalManifestSha256:digest(manifestBytes)})};
 const e={schema:'ZGMINI_PC_UPDATE_RESULT_V1',requestId:id,issueNumber:4263,targetSha:target,installedShaBefore:old,actualInstalledSha:target,status:'PASS',phase:'PASS',postIssueNumber:4266};
 const executionBytes=bytes(e),recoveryBeforeBytes=bytes({...e,status:'RUNNING',phase:'SWITCHED'});
 const o=recovery?{schema:'ZGMINI_B4263_RESUME_V1',phase:'DONE',status:'PASS',requestId:id,controllerSha:target,leaseArchived:true,postIssueNumber:4266,originalLedgerSha256:digest(recoveryBeforeBytes)}:{schema:'ZGMINI_PUBLIC_B_OPERATOR_ONCE_V1',phase:'FINAL_RESULT',status:'PASS',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',requestId:id,issueNumber:4263,targetSha:target,actualInstalledSha:target};
 const operatorBytes=bytes(o);
 return {issue,manifestBytes,executionBytes,executionSha256:digest(executionBytes),operatorBytes,operatorSha256:digest(operatorBytes),recoveryBeforeBytes,recoveryBeforeSha256:digest(recoveryBeforeBytes),source:{authenticated:true,revision:'9a6a892e94d4362de7cd27761c567d708752a728',sha256:'c'.repeat(64),requestId:id,targetSha:target,route:recovery?'RECOVER_4263':'INDEPENDENT_B'},postcheck:{authenticated:true,status:'PASS',operation:'core-status',requestId:id+'-postcheck',actualExecutionSha:target,issueNumber:4266}};
}
test('independent evidence is historical only',()=>{const r=verifyIndependentLedger(fixture());assert.equal(r?.route,'INDEPENDENT_B');assert.equal(r.publicationAllowed,false);});
test('recovery evidence requires archived original',()=>{const r=verifyIndependentLedger(fixture(true));assert.equal(r?.route,'RECOVER_4263');});
test('reject missing, forged and mismatched evidence',()=>{for(const patch of [{source:null},{postcheck:null},{operatorBytes:null},{executionSha256:'0'.repeat(64)},{operatorSha256:'0'.repeat(64)},{issue:{...fixture().issue,user:{id:1,login:'fake'}}},{source:{...fixture().source,route:'RECOVER_4263'}},{postcheck:{...fixture().postcheck,actualExecutionSha:old}}])assert.equal(verifyIndependentLedger({...fixture(),...patch}),null);assert.equal(verifyIndependentLedger({...fixture(true),recoveryBeforeBytes:null}),null);});

import {collectHistoricalIndependentLedger,HISTORICAL_4330_PIN} from '../tools/shared-ops-independent-ledger-adapter.mjs';
const gitBlob=b=>createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length),Buffer.from([0])])).update(b).digest('hex');
function historicalAdapterFixture(){
 const evidence=fixture();
 const sourceBytes=Buffer.from('immutable reviewed operator source fixture');
 const journalPath='E:/ZGmini/automation/pc-maintenance/operator-public-b-'+target+'.json';
 const pin={issueNumber:evidence.issue.number,requestId:id,targetSha:target,
  sourceRevision:evidence.source.revision,sourceBlobSha:gitBlob(sourceBytes),
  sourcePath:'tools/controller-public-b-operator-once.mjs',journalPath};
 const stat={isFile:()=>true,isSymbolicLink:()=>false,nlink:1,size:evidence.operatorBytes.length,mtimeMs:123,ino:1,dev:1};
 const io={lstatSync:p=>{if(p!==journalPath)throw Error('WRONG_PATH');return stat;},
  realpathSync:p=>p,readFileSync:p=>{if(p!==journalPath)throw Error('WRONG_PATH');return evidence.operatorBytes;}};
 const operatorReceipt={authenticated:true,source:'AUTHENTICATED_LOCAL_LEDGER',
  path:journalPath,issueNumber:pin.issueNumber,requestId:id,sourceRevision:pin.sourceRevision,
  sha256:evidence.operatorSha256,observedAt:'2026-11-28T01:20:33.243Z'};
 return {...evidence,pin,io,sourceBytes,sourceRevision:pin.sourceRevision,operatorReceipt};
}
test('historical adapter verifies pinned bytes and delegates to independent verifier',()=>{
 const result=collectHistoricalIndependentLedger(historicalAdapterFixture());
 assert.equal(result?.route,'INDEPENDENT_B');
 assert.equal(result?.historicalOnly,true);
 assert.equal(result?.publicationAllowed,false);
});
test('historical adapter rejects forged bytes, SHA, request identity and source',()=>{
 const good=historicalAdapterFixture();
 for(const patch of [
  {operatorReceipt:{...good.operatorReceipt,sha256:'0'.repeat(64)}},
  {operatorReceipt:{...good.operatorReceipt,authenticated:false}},
  {operatorReceipt:{...good.operatorReceipt,requestId:'forged'}},
  {sourceBytes:Buffer.from('forged operator source')},
  {sourceRevision:'0'.repeat(40)},
  {issue:{...good.issue,number:999}},
  {executionSha256:'0'.repeat(64)},
  {postcheck:{...good.postcheck,authenticated:false}}
 ])assert.equal(collectHistoricalIndependentLedger({...good,...patch}),null);
});
test('historical adapter rejects path substitution, missing or symlink journal',()=>{
 const good=historicalAdapterFixture();
 assert.equal(collectHistoricalIndependentLedger({...good,operatorReceipt:{...good.operatorReceipt,path:'E:/other/journal.json'}}),null);
 assert.equal(collectHistoricalIndependentLedger({...good,pin:{...good.pin,journalPath:'../traversal'}}),null);
 assert.equal(collectHistoricalIndependentLedger({...good,io:{...good.io,lstatSync:()=>{throw Error('ENOENT');}}}),null);
 assert.equal(collectHistoricalIndependentLedger({...good,io:{...good.io,lstatSync:()=>({...good.io.lstatSync(good.pin.journalPath),isSymbolicLink:()=>true})}}),null);
});
test('historical 4330 adapter pins approved source and immutable local journal location',()=>{
 assert.equal(HISTORICAL_4330_PIN.issueNumber,4330);
 assert.equal(HISTORICAL_4330_PIN.sourceRevision,'991884dc12f96ed6e6bbf737539608d9ed0f87e4');
 assert.equal(HISTORICAL_4330_PIN.sourceBlobSha,'02ed11d820aa22f700250df529ecb19348d4e6dc');
 assert.equal(HISTORICAL_4330_PIN.journalPath,'E:/ZGmini/automation/pc-maintenance/operator-public-b-66b8a66c6112441576917e0ac9fbe4d39cbd5eea.json');
});

import {observeHistorical4330} from '../tools/shared-ops-independent-ledger-adapter.mjs';
function observation4330Fixture(){
 const p=HISTORICAL_4330_PIN;
 const common={requestId:p.requestId,issueNumber:p.issueNumber,targetSha:p.targetSha,actualInstalledSha:p.targetSha,status:'PASS'};
 const journal=bytes({...common,schema:'ZGMINI_PUBLIC_B_OPERATOR_ONCE_V1',phase:'FINAL_RESULT'});
 const execution=bytes({...common,schema:'ZGMINI_PC_UPDATE_RESULT_V1',phase:'PASS'});
 const files=new Map([[p.journalPath,journal],['E:/ZGmini/automation/pc-maintenance/ledger/'+p.requestId+'.json',execution]]);
 const io={lstatSync(p){if(!files.has(p))throw Error('ENOENT');return {isFile:()=>true,isSymbolicLink:()=>false,nlink:1,size:files.get(p).length,mtimeMs:1,ino:1,dev:1};},realpathSync:p=>p,readFileSync:p=>files.get(p)};
 return {files,io,journal,execution};
}
test('4330 observation returns bounded hashes without authorization',()=>{
 const f=observation4330Fixture(),r=observeHistorical4330({io:f.io});
 assert.equal(r?.operatorSha256,digest(f.journal));assert.equal(r?.executionSha256,digest(f.execution));
 assert.equal(r?.publicationAllowed,false);assert.equal(r?.installationAuthorized,false);
});
test('4330 observation rejects missing and mismatched ledger',()=>{
 const f=observation4330Fixture(),p=HISTORICAL_4330_PIN;
 f.files.set(p.journalPath,bytes({...JSON.parse(f.journal),requestId:'forged'}));
 assert.equal(observeHistorical4330({io:f.io}),null);
 f.files.delete(p.journalPath);assert.equal(observeHistorical4330({io:f.io}),null);
});
test('4330 observation rejects redirected path and malformed bytes',()=>{
 const f=observation4330Fixture();
 assert.equal(observeHistorical4330({io:{...f.io,realpathSync:()=> 'E:/other.json'}}),null);
 f.files.set(HISTORICAL_4330_PIN.journalPath,Buffer.from('invalid'));
 assert.equal(observeHistorical4330({io:f.io}),null);
});

import {collectControllerLedgerEvidence} from '../tools/shared-ops-controller-installation-state.mjs';
function collector4330Fixture(){
 const f=observation4330Fixture(),root='E:/ZGmini/automation/pc-maintenance';
 const dirs=new Map([[root+'/requests',[]],[root+'/ledger',[HISTORICAL_4330_PIN.requestId+'.json']]]);
 const io={...f.io,lstatSync:p=>dirs.has(p)?{isDirectory:()=>true,isSymbolicLink:()=>false}:f.io.lstatSync(p),readdirSync:p=>dirs.get(p)};
 return {...f,io,root,join:(...p)=>p.join('/'),readStatus:()=>{throw Error('unexpected receiver read');}};
}
test('collector preserves orphan block and returns separate unauthenticated 4330 observation',()=>{
 const f=collector4330Fixture(),r=collectControllerLedgerEvidence(f);
 assert.equal(r.complete,false);assert.equal(r.diagnosticCode,'ORPHAN_EXECUTION_LEDGER');assert.deepEqual(r.entries,[]);
 assert.equal(r.historicalIndependentObservation?.issueNumber,4330);
 assert.equal(r.historicalIndependentObservation?.authenticated,false);
 assert.equal(r.historicalIndependentObservation?.publicationAllowed,false);
});
test('collector preserves orphan block on missing or malformed operator evidence',()=>{
 for(const value of [null,Buffer.from('invalid'),bytes({...JSON.parse(observation4330Fixture().journal),requestId:'forged'})]){
  const f=collector4330Fixture();
  if(value===null)f.files.delete(HISTORICAL_4330_PIN.journalPath);else f.files.set(HISTORICAL_4330_PIN.journalPath,value);
  const r=collectControllerLedgerEvidence(f);
  assert.equal(r.diagnosticCode,'ORPHAN_EXECUTION_LEDGER');assert.equal(r.historicalIndependentObservation,undefined);
 }
});
test('collector does not attach historical evidence for alternate root',()=>{
 const f=collector4330Fixture();
 const r=collectControllerLedgerEvidence({...f,root:'E:/other'});
 assert.equal(r.historicalIndependentObservation,undefined);assert.equal(r.complete,false);
});

import {authenticateHistorical4331} from '../tools/shared-ops-independent-ledger-adapter.mjs';
test('4331 provider rejects missing or altered original ledger and unpinned receipt',()=>{
 const ledgerBytes=bytes({report:{actualExecutionSha:HISTORICAL_4330_PIN.targetSha}});
 for(const input of [{},{ledgerBytes},{ledgerBytes,ledgerSha256:'0'.repeat(64)},
  {ledgerBytes,ledgerSha256:digest(ledgerBytes),publicReportBytes:bytes({status:'PASS'})}])
  assert.equal(authenticateHistorical4331(input),null);
});

function postcheck4331Fixture(){
 const p=HISTORICAL_4330_PIN,request={schema:'ZGMINI_PC_JOB_V1',requestId:p.requestId+'-postcheck',chatId:'fixture',operation:'core-status',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'0d7b5bbc82d50b3d9097318d0b016981ac29b006'};
 const owner={id:327938088,login:'ansqhd5774-Choi'},repo={id:1442936296},title='PC Update '+p.requestId+' postcheck',time='2026-11-28T01:20:00Z';
 const issue={number:4331,title,user:owner,body:JSON.stringify(request),created_at:time,labels:[{name:'pc-job'}]};
 const run={id:46092550651,run_attempt:1,path:'.github/workflows/pc-job.yml',head_branch:'main',repository:repo,head_repository:repo,actor:owner,event:'issues',display_title:title,created_at:time,status:'completed',conclusion:'success'};
 const jobs=[{id:1,run_id:run.id,name:'public-approved-a',runner_name:'zgmini-pc-02',status:'completed',conclusion:'success',steps:['Verify pinned installed Public A Controller before all host actions','Execute fixed host allowlist entry'].map(name=>({name,status:'completed',conclusion:'success'}))}];
 const ledger={payloadSha:digest(bytes(request)),report:{schema:'ZGMINI_PC_RESULT_V1',jobId:'run-46092550651-1-seat-2',requestId:request.requestId,operation:request.operation,sourceRepository:request.sourceRepository,sourceBranch:request.sourceBranch,requestedSourceSha:request.sourceSha,controlSourceSha:p.targetSha,actualExecutionSha:p.targetSha,seat:2,status:'PASS',firstFail:null,protectedStateUnchanged:true}};
 const ledgerBytes=bytes(ledger);
 return {ledgerBytes,ledgerSha256:digest(ledgerBytes),publicReportBytes:Buffer.from("{\n  \"schema\": \"ZGMINI_PC_RESULT_V1\",\n  \"jobId\": \"run-46092550651-1-seat-2\",\n  \"requestId\": \"pc-update-85808c18-7e84-4483-aff8-ad38ff8e5dd3-postcheck\",\n  \"operation\": \"core-status\",\n  \"seat\": 2,\n  \"status\": \"PASS\",\n  \"code\": \"PUBLIC_RESULT_CODE_REDACTED\",\n  \"actualExecutionSha\": \"66b8a66c6112441576917e0ac9fbe4d39cbd5eea\",\n  \"reportTransfer\": {\n    \"status\": \"SUMMARY_ONLY\",\n    \"code\": \"PUBLIC_REPOSITORY_REDACTED\"\n  }\n}\n"),issue,run,jobs};
}
test('4331 provider authenticates matching original and pinned public receipt',()=>{
 const f=postcheck4331Fixture(),p=HISTORICAL_4330_PIN;
 assert.equal(gitBlob(f.publicReportBytes),'127b2187500cbdeb5b286ac9c5c5e0ddbb776f80');
 const input={ledger:JSON.parse(f.ledgerBytes),issue:f.issue,run:f.run,jobs:f.jobs,requestId:p.requestId,issueNumber:4331,operation:'core-status',sourceBranch:'main',sourceSha:'0d7b5bbc82d50b3d9097318d0b016981ac29b006',controllerSha:p.targetSha};
 const proof=verifyMaintenanceOriginalPostcheck(input);
 assert.equal(proof.status,'LOCAL_RESULT_MATCHED',proof.code);
 const receipt=summarizeMaintenancePublicPostcheckLedger({...input,issueBody:f.issue.body,publicReport:JSON.parse(f.publicReportBytes),runId:proof.runId,attempt:proof.attempt,seat:proof.seat});
 assert.equal(receipt.status,'LOCAL_RESULT_MATCHED',receipt.code);
 const result=authenticateHistorical4331(f);
 assert.equal(result?.authenticated,true);assert.equal(result?.actualExecutionSha,HISTORICAL_4330_PIN.targetSha);
});
test('4331 provider rejects execution SHA mismatch even with recomputed ledger digest',()=>{
 const f=postcheck4331Fixture(),ledger=JSON.parse(f.ledgerBytes);
 ledger.report.actualExecutionSha='0'.repeat(40);
 const ledgerBytes=bytes(ledger);
 assert.equal(authenticateHistorical4331({...f,ledgerBytes,ledgerSha256:digest(ledgerBytes)}),null);
});

import {verifyMaintenanceOriginalPostcheck,summarizeMaintenancePublicPostcheckLedger} from '../tools/maintenance-contract.mjs';

import {collectAuthenticatedHistorical4330} from '../tools/shared-ops-independent-ledger-adapter.mjs';
test('4330 integrated reader fails closed when original postcheck is absent or altered',()=>{
 const f=observation4330Fixture(),observation=observeHistorical4330({io:f.io});
 const post=postcheck4331Fixture();
 const localPath='E:/ZGmini/automation/pc-control/ledger/'+HISTORICAL_4330_PIN.requestId+'-postcheck.json';
 assert.equal(collectAuthenticatedHistorical4330({io:f.io,observation,postcheckEvidence:post}),null);
 f.files.set(localPath,Buffer.from('altered'));
 assert.equal(collectAuthenticatedHistorical4330({io:f.io,observation,postcheckEvidence:post}),null);
 f.files.set(localPath,post.ledgerBytes);
 assert.equal(collectAuthenticatedHistorical4330({io:f.io,observation:{...observation,executionSha256:'0'.repeat(64)},postcheckEvidence:post}),null);
});


import {createHistorical4330EvidenceProvider} from '../tools/shared-ops-independent-ledger-adapter.mjs';
test('fixed historical provider rejects missing authenticated digest before repository reads',async()=>{
 let calls=0;
 const read=createHistorical4330EvidenceProvider({reader:{get:async()=>{calls++;},snapshotFile:async()=>{calls++;}}});
 assert.equal(await read({snapshot:{'ansqhd5774-Choi/zgmini-pc-control':'a'.repeat(40)}}),null);
 assert.equal(calls,0);
});
test('fixed historical provider fails closed on repository permission denial',async()=>{
 const deny=async()=>{throw Object.assign(Error('Forbidden'),{status:403});};
 const read=createHistorical4330EvidenceProvider({reader:{get:deny,snapshotFile:deny}});
 assert.equal(await read({snapshot:{'ansqhd5774-Choi/zgmini-pc-control':'a'.repeat(40)},postcheckLedgerSha256:'b'.repeat(64)}),null);
});
test('fixed historical provider rejects altered source and incomplete job inventory',async()=>{
 const repo='ansqhd5774-Choi/zgmini-pc-control',p=HISTORICAL_4330_PIN,post=postcheck4331Fixture();
 for(const total_count of [post.jobs.length,post.jobs.length+1]){
  const read=createHistorical4330EvidenceProvider({reader:{
   get:async(r,key)=>({data:key==='issues/4330'?{number:4330}:key==='issues/4331'?post.issue:key.endsWith('/jobs')?{jobs:post.jobs,total_count}:post.run}),
   snapshotFile:async(s,r,key)=>{const b=key===p.sourcePath?Buffer.from('altered source'):post.publicReportBytes;return {revision:s[r],bytes:b,blobSha:gitBlob(b)};}
  }});
  assert.equal(await read({snapshot:{[repo]:'a'.repeat(40)},postcheckLedgerSha256:post.ledgerSha256}),null);
 }
});
