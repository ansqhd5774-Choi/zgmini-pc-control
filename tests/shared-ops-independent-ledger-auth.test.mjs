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

test('fixed historical provider authenticates complete isolated evidence without publication',async()=>{
 const p=HISTORICAL_4330_PIN,repo='ansqhd5774-Choi/zgmini-pc-control',revision='fd70ad7596b7f670f641d105bba7360b8ee3aa63';
 const source=Buffer.from("#!/usr/bin/env node\n// Separate exact, one-shot independent Windows owner entry for approved PR #4321.\n// Reviewed source PR #4322 must be owner-merged into main; draft source cannot execute.\n// Public maintenance Issue polling remains B-denied. This is a C/operator-run\n// source path, not a GitHub Actions/Runner job and not a general B dispatcher.\nimport fs from 'node:fs';\nimport path from 'node:path';\nimport os from 'node:os';\nimport {execFileSync} from 'node:child_process';\nimport {createHash} from 'node:crypto';\nimport {fileURLToPath} from 'node:url';\n// No local static imports: origin/CAS checks MUST precede module evaluation.\n\nconst REPO='ansqhd5774-Choi/zgmini-pc-control';\nconst CHECKOUT='E:/ZGmini/projects/zgmini-pc-control';\nconst CONTROL='E:/ZGmini/automation/pc-control';\nconst MAINT='E:/ZGmini/automation/pc-maintenance';\nconst TARGET='66b8a66c6112441576917e0ac9fbe4d39cbd5eea';\nconst INSTALLED='d3764580fdb08ecddd5f9b1064051eec30f90492';\nconst APPROVAL_MERGE='c36c51428d9d4ff78528187783a5b88d6c45f5f9';\nconst SOURCE_PR=4322; // Reviewed source must merge; unmerged Draft is denied.\nconst GH='C:/Program Files/GitHub CLI/gh.exe';\nconst PATHS=Object.freeze([\n 'config/operations.json','controller/operations.mjs','controller/s6-journal-readonly.mjs'\n]);\nconst SOURCE=Object.freeze([\n 'tools/controller-s6-4069-public-b-operator-once.mjs','tools/update.mjs',\n 'tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',\n 'tools/maintenance-lock.mjs','tools/source-bundle-register.mjs'\n]);\nconst claimPath=path.join(MAINT,'operator-public-b-'+TARGET+'.json');\nconst sha=b=>createHash('sha256').update(b).digest('hex');\nconst need=(v,c)=>{if(!v)throw Object.assign(Error(c),{code:c});};\nconst api=(route,{method='GET',data}={})=>{\n const args=['api',route];\n if(method!=='GET')args.push('--method',method,'--input','-');\n const raw=execFileSync(GH,args,{windowsHide:true,encoding:'utf8',\n  timeout:60000,maxBuffer:3000000,...(data?{input:JSON.stringify(data)}:{})});\n return JSON.parse(raw);\n};\nconst readRevision=(p,revision)=>{\n const f=api('repos/'+REPO+'/contents/'+p+'?ref='+revision);\n need(f?.type==='file'&&f?.encoding==='base64'&&typeof f.content==='string',\n  'PUBLIC_B_MAIN_SOURCE_MISSING');\n return Buffer.from(f.content,'base64');\n};\nconst readMain=p=>readRevision(p,'main');\nconst isRegular=p=>{\n const st=fs.lstatSync(p);\n return st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size>0&&st.size<=3000000;\n};\nconst exactPaths=items=>Array.isArray(items)&&\n JSON.stringify(items.map(x=>x.path).sort())===JSON.stringify([...PATHS].sort());\nexport function classifyPublicBPreflight(input){\n if(input?.owner!==true)return 'PUBLIC_B_OWNER_UNVERIFIED';\n if(input?.operator!==true)return 'PUBLIC_B_INDEPENDENT_OPERATOR_UNVERIFIED';\n if(input?.source!==true)return 'PUBLIC_B_SOURCE_DRIFT';\n if(input?.manifest!==true)return 'PUBLIC_B_APPROVAL_UNVERIFIED';\n if(input?.installed!==true)return 'PUBLIC_B_INSTALLED_CAS_UNVERIFIED';\n if(input?.leaseFree!==true)return 'PUBLIC_B_INSTALL_LEASE_BUSY';\n if(input?.previousAttempt!==false)return 'PUBLIC_B_PREVIOUS_ATTEMPT_RECONCILE';\n return 'PUBLIC_B_OPERATOR_PREFLIGHT_READY_ONLY';\n}\n// Verify every statically imported local module, including transitive imports,\n// before evaluating ANY local module. Tests inject trusted bytes with no PC I/O.\nexport function verifyOperatorSourceClosure(readLocal,readTrusted){\n const sources={};\n for(const rel of SOURCE){\n  const local=readLocal(rel),trusted=readTrusted(rel);\n  need(Buffer.isBuffer(local)&&Buffer.isBuffer(trusted)&&\n   sha(local)===sha(trusted),'PUBLIC_B_OPERATOR_SOURCE_CAS_FAILED');\n  sources[rel]=local.toString('utf8');\n }\n const expected=new Set(SOURCE);\n for(const [rel,code] of Object.entries(sources)){\n  const specifiers=code.matchAll(/\\b(?:from\\s+|import\\s+)(['\"])([^'\"]+)\\1/g);\n  for(const item of specifiers){\n   const spec=item[2];\n   if(spec.startsWith('node:'))continue;\n   need(spec.startsWith('./')||spec.startsWith('../'),\n    'PUBLIC_B_OPERATOR_IMPORT_NOT_PINNED');\n   const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(rel),spec));\n   need(expected.has(resolved),'PUBLIC_B_OPERATOR_IMPORT_NOT_PINNED');\n  }\n }\n return true;\n}\nexport async function withPublicBInstallLease(lock,run){\n let safe=false;\n try{\n  const result=await run();\n  safe=(result?.status==='PASS'&&result.actualInstalledSha===TARGET&&\n    result.postcheck?.protectedStateUnchanged===true&&\n    result.postcheck?.runnerSetVerified===true&&\n    result.postcheck?.postSourceVerified===true)||\n   (result?.status==='BLOCKED'&&result.actualInstalledSha===INSTALLED&&\n    result.workflowEnabled===true)||\n   (result?.status==='ROLLED_BACK'&&result.actualInstalledSha===INSTALLED&&\n    result.workflowEnabled===true&&result.protectedStateUnchanged===true);\n  return result;\n }finally{\n  // Throws in persist(), switch, rollback, postcheck or the final claim\n  // writer may have an unknown effect: hold the owned lease, never release it.\n  if(safe)lock.release();\n  else lock.holdForRecovery();\n }\n}\nasync function sourceAndOwner(){\n need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC'&&\n  !process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME&&!process.env.GITHUB_RUN_ID,\n  'PUBLIC_B_INDEPENDENT_WINDOWS_REQUIRED');\n need(path.resolve(fileURLToPath(import.meta.url)).toLowerCase()===\n  path.resolve(CHECKOUT,SOURCE[0]).toLowerCase(),\n  'PUBLIC_B_OPERATOR_ENTRY_PATH_DRIFT');\n const user=api('user'),repo=api('repos/'+REPO);\n need(user?.login==='ansqhd5774-Choi'&&user?.id===327938088&&\n  repo?.id===1442936296&&repo?.owner?.id===327938088&&\n  repo?.full_name===REPO&&repo?.private===false,\n  'PUBLIC_B_GITHUB_OWNER_OR_REPOSITORY_UNVERIFIED');\n const pr=api('repos/'+REPO+'/pulls/4321');\n need(pr?.merged===true&&pr?.merge_commit_sha===APPROVAL_MERGE,\n  'PUBLIC_B_APPROVAL_NOT_MERGED');\n const chain=api('repos/'+REPO+'/compare/'+APPROVAL_MERGE+'...main');\n need(chain?.behind_by===0&&chain?.merge_base_commit?.sha===APPROVAL_MERGE,\n  'PUBLIC_B_APPROVAL_NOT_ON_MAIN');\n // Never trust a moving main as executable source authority. Bind every\n // runtime dependency to the *merged* reviewed source PR and check main still\n // serves those immutable bytes, even if unrelated main commits advance.\n const sourcePr=api('repos/'+REPO+'/pulls/'+SOURCE_PR);\n need(SOURCE_PR>0&&sourcePr?.number===SOURCE_PR&&sourcePr?.merged===true&&\n  sourcePr?.user?.id===327938088&&\n  sourcePr?.base?.ref==='main'&&sourcePr?.base?.repo?.full_name===REPO&&\n  sourcePr?.head?.repo?.full_name===REPO&&\n  /^[a-f0-9]{40}$/.test(sourcePr?.merge_commit_sha??''),\n  'PUBLIC_B_OPERATOR_SOURCE_PR_NOT_MERGED');\n const sourceMerge=sourcePr.merge_commit_sha;\n const sourceLineage=api('repos/'+REPO+'/compare/'+sourceMerge+'...main');\n need(sourceLineage?.behind_by===0&&\n  sourceLineage?.merge_base_commit?.sha===sourceMerge,\n  'PUBLIC_B_OPERATOR_SOURCE_PR_NOT_ON_MAIN');\n verifyOperatorSourceClosure(rel=>{\n  const local=path.join(CHECKOUT,rel);\n  need(isRegular(local)&&fs.realpathSync(local).toLowerCase()===\n    path.resolve(local).toLowerCase(),'PUBLIC_B_OPERATOR_SOURCE_CAS_FAILED');\n  return fs.readFileSync(local);\n },rel=>{\n  const approved=readRevision(rel,sourceMerge);\n  need(approved.equals(readMain(rel)),'PUBLIC_B_OPERATOR_MAIN_SOURCE_DRIFT');\n  return approved;\n });\n // All local static imports are now verified against authenticated main bytes.\n const [contract,updater,apply,lock]=await Promise.all([\n  import('./maintenance-contract.mjs'),import('./update.mjs'),\n  import('./maintenance-apply.mjs'),import('./maintenance-lock.mjs')]);\n // Preinstalled checker rejects Runner/Worker ancestry and requires an\n // independent same-user Explorer chain before any operational request.\n updater.verifyRecoveryOperator();\n return {...contract,...updater,...apply,...lock};\n}\nfunction approvedManifest(deps){\n const manifestPath='approvals/controller-updates/'+TARGET+'.json';\n const bytes=readMain(manifestPath),manifest=JSON.parse(bytes.toString('utf8'));\n const pin=JSON.parse(readMain('approvals/controller-selective-targets/'+TARGET+'.json').toString('utf8'));\n need(manifest.installedSha===INSTALLED&&manifest.targetSha===TARGET&&\n  manifest.purpose==='pc-controller-maintenance'&&\n  manifest.checks?.status==='PASS'&&\n  manifest.controllerOnlyInstall===true&&exactPaths(manifest.allowFiles)&&\n  manifest.approval?.ref==='https://github.com/'+REPO+'/pull/4321'&&\n  manifest.approval?.grade==='B'&&manifest.postOperation==='core-status'&&\n  pin.targetSha===TARGET&&pin.installedSha===INSTALLED,\n  'PUBLIC_B_APPROVAL_SCOPE_INVALID');\n need(manifest.checks?.manifestSha256===deps.manifestFingerprint(manifest.allowFiles).sha256,\n  'PUBLIC_B_APPROVED_FILE_FINGERPRINT_MISMATCH');\n deps.validateControllerSelectivePin(manifest,pin);\n return {bytes,manifest};\n}\nfunction installedCas(deps){\n const hostPath=path.join(CONTROL,'host.json');\n need(isRegular(hostPath),'PUBLIC_B_HOST_MANIFEST_UNVERIFIED');\n const host=JSON.parse(fs.readFileSync(hostPath,'utf8'));\n need(host.controllerSourceSha===INSTALLED&&deps.prevalidationInventory(host)!==null,\n  'PUBLIC_B_INSTALLED_CONTROLLER_NOT_PINNED');\n for(const [rel,digest] of Object.entries(host.controllerFiles)){\n  need(/^(?:controller\\/[a-z0-9-]+\\.mjs|config\\/operations\\.json)$/.test(rel),\n   'PUBLIC_B_HOST_FILE_PATH_INVALID');\n  const filename=path.join(CONTROL,rel);\n  need(isRegular(filename)&&sha(fs.readFileSync(filename))===digest,\n   'PUBLIC_B_INSTALLED_FILE_CAS_MISMATCH');\n }\n need(deps.INSTALLABLE_FILES.every(rel=>typeof host.controllerFiles[rel]==='string'),\n  'PUBLIC_B_INSTALLED_FILES_INCOMPLETE');\n return true;\n}\nasync function preflight(){\n const deps=await sourceAndOwner();\n const approved=approvedManifest(deps);\n installedCas(deps);\n const lease=deps.maintenanceLockStatus(MAINT,'controller-install');\n need(lease?.held===false,'PUBLIC_B_INSTALL_LEASE_NOT_FREE');\n need(!fs.existsSync(claimPath),'PUBLIC_B_PREVIOUS_ATTEMPT_RECONCILE');\n const data={actor:'ansqhd5774-Choi',manifest:approved.manifest,\n  issue:{operation:'controller-update',controlRepository:REPO,targetControllerSha:TARGET}};\n deps.validatePublicOwnerBExactScope(data);\n return {approved,deps};\n}\nfunction durableClaim(data){\n // The unique claim is never deleted. Failed or unknown execution is reconciled\n // from the existing controller-install ledger, not restarted with a new Issue.\n need(isRegular(path.join(MAINT,'MAINTENANCE_INSTALL.json')),\n  'PUBLIC_B_MAINTAINER_MANIFEST_UNAVAILABLE');\n const before={schema:'ZGMINI_PUBLIC_B_OPERATOR_ONCE_V1',targetSha:TARGET,\n  requestId:data.requestId,phase:'ISSUE_SUBMISSION_ATTEMPTED',\n  createdAt:new Date().toISOString(),issueNumber:null};\n fs.writeFileSync(claimPath,JSON.stringify(before)+'\\n',{flag:'wx',mode:0o600});\n}\nfunction record(data){\n const tmp=claimPath+'.next';\n fs.writeFileSync(tmp,JSON.stringify(data)+'\\n',{flag:'wx',mode:0o600});\n fs.renameSync(tmp,claimPath);\n}\nexport async function main(args=process.argv.slice(2)){\n need(args.length===1&&['inspect','apply'].includes(args[0]),\n  'PUBLIC_B_OPERATOR_ARGS_INVALID');\n const {approved,deps}=await preflight();\n const {prepareControllerUpdateRequest,validateUpdateRequest,\n  validatePublicOwnerBExactScope,makePorts,acquireMaintenanceLock,\n  applyApprovedUpdate}=deps;\n if(args[0]==='inspect')return {status:'PASS',code:'PUBLIC_B_OPERATOR_PREFLIGHT_READY_ONLY',\n  targetSha:TARGET,operationalWrites:0,issueCreated:false,installed:false};\n // Only explicit interactive 'apply', after source, Owner, WMI, approved bytes,\n // installed files and free lease all matched, may create the original Issue.\n const request=prepareControllerUpdateRequest(approved.bytes,{installedSha:INSTALLED});\n const checked=validateUpdateRequest(request,approved.bytes,{actor:'ansqhd5774-Choi',\n  installedSha:INSTALLED});\n const data={actor:'ansqhd5774-Choi',issue:request,manifest:checked.manifest,\n  manifestRawBase64:approved.bytes.toString('base64')};\n validatePublicOwnerBExactScope(data);\n durableClaim(request);\n let number=null;\n try{\n  const issue=api('repos/'+REPO+'/issues',{method:'POST',\n   data:{title:'pc-controller-update',body:JSON.stringify(request),labels:['pc-maintenance']}});\n  number=issue?.number;\n  need(Number.isSafeInteger(number)&&number>0&&issue?.user?.id===327938088,\n   'PUBLIC_B_OWNER_ISSUE_CREATION_UNVERIFIED');\n  record({schema:'ZGMINI_PUBLIC_B_OPERATOR_ONCE_V1',targetSha:TARGET,\n   requestId:request.requestId,phase:'OWNER_ISSUE_CREATED',\n   createdAt:new Date().toISOString(),issueNumber:number});\n  // Revalidate the exact owner Issue and WMI origin inside updater ports,\n  // once under the controller-install lease, and again before Supervisor stop.\n  const {request:job,ports}=makePorts(data,number,{publicOwnerBOperator:true});\n  await ports.capturePrevalidationBaseline();\n  const lock=acquireMaintenanceLock(MAINT,'controller-install');\n  return await withPublicBInstallLease(lock,async()=>{\n   const result=await applyApprovedUpdate(job,ports);\n   record({schema:'ZGMINI_PUBLIC_B_OPERATOR_ONCE_V1',targetSha:TARGET,\n    requestId:job.requestId,issueNumber:number,phase:'FINAL_RESULT',\n    status:result.status,code:result.code,actualInstalledSha:result.actualInstalledSha??null});\n   return {...result,requestId:job.requestId,issueNumber:number};\n  });\n }catch(error){\n  // A GitHub POST or updater outcome may already have taken effect. No retry.\n  return {status:'STATE_UNKNOWN',code:'PUBLIC_B_OPERATOR_RECONCILE_NO_RETRY',\n   requestId:request.requestId,issueNumber:number,\n   errorCode:/^[A-Z][A-Z0-9_]{1,79}$/.test(error?.code??'')?error.code:'UNVERIFIED'};\n }\n}\nif(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){\n try{console.log(JSON.stringify(await main()));}\n catch(e){console.log(JSON.stringify({status:'BLOCKED',\n  code:/^[A-Z][A-Z0-9_]{1,79}$/.test(e?.code??'')?e.code:'PUBLIC_B_PREFLIGHT_FAILED',\n  operationalWrites:0}));process.exitCode=2;}\n}\n"),manifest=Buffer.from("{\n  \"schema\": \"ZGMINI_PC_UPDATE_V1\",\n  \"installedSha\": \"d3764580fdb08ecddd5f9b1064051eec30f90492\",\n  \"targetSha\": \"66b8a66c6112441576917e0ac9fbe4d39cbd5eea\",\n  \"allowFiles\": [\n    {\n      \"path\": \"config/operations.json\",\n      \"sha256\": \"95873e17a8e0d44be78b7353f99c99288500a2566cf7b1708ff51c463abaf32c\"\n    },\n    {\n      \"path\": \"controller/operations.mjs\",\n      \"sha256\": \"d8d26f2ff7e0740676a2be3d25a35bd3799ab8d08b4f82d4d7426b9a89942631\"\n    },\n    {\n      \"path\": \"controller/s6-journal-readonly.mjs\",\n      \"sha256\": \"0801332a91641be02ca62f9237e9b8fc01b052651ac99caa07044b305351b46d\"\n    }\n  ],\n  \"purpose\": \"pc-controller-maintenance\",\n  \"approval\": {\n    \"grade\": \"B\",\n    \"scope\": \"PC_CONTROL_CONTROLLER_UPDATE\",\n    \"ref\": \"https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4321\"\n  },\n  \"checks\": {\n    \"targetSha\": \"66b8a66c6112441576917e0ac9fbe4d39cbd5eea\",\n    \"status\": \"PASS\",\n    \"manifestSha256\": \"be5c8c691a71755c3a2088837988f8eea4bfd23f62fc6a87be9209c2068b04ab\"\n  },\n  \"backup\": {\n    \"strategy\": \"VERSIONED_SNAPSHOT\",\n    \"rollback\": {\n      \"kind\": \"RESTORE_INSTALLED_SHA\",\n      \"sha\": \"d3764580fdb08ecddd5f9b1064051eec30f90492\"\n    }\n  },\n  \"postOperation\": \"core-status\",\n  \"postSourceBranch\": \"main\",\n  \"postSourceSha\": \"0d7b5bbc82d50b3d9097318d0b016981ac29b006\",\n  \"controllerOnlyInstall\": true,\n  \"selectiveSource\": {\n    \"schema\": \"ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1\",\n    \"branch\": \"codex/controller-s6-4069-selective-20261128\",\n    \"mainSha\": \"edf29d1fe748fb542b30f4096c63d81d1c016447\",\n    \"customPaths\": [\n      \"config/operations.json\",\n      \"controller/operations.mjs\"\n    ]\n  }\n}\n");
 const issue={"number":4330,"user":{"id":327938088,"login":"ansqhd5774-Choi"},"body":"{\"schema\":\"ZGMINI_PC_MAINTENANCE_REQUEST_V1\",\"requestId\":\"pc-update-85808c18-7e84-4483-aff8-ad38ff8e5dd3\",\"chatId\":\"chat-61c5a508-22f8-4df6-943c-f4513c8ea0d5\",\"operation\":\"controller-update\",\"controlRepository\":\"ansqhd5774-Choi/zgmini-pc-control\",\"targetControllerSha\":\"66b8a66c6112441576917e0ac9fbe4d39cbd5eea\",\"approvalManifestSha256\":\"5652da3ae1ebed1273f5944a348e781e611db046efbd54cf4b406bcef69647f7\"}"};
 const f=observation4330Fixture(),post=postcheck4331Fixture();
 const executionPath='E:/ZGmini/automation/pc-maintenance/ledger/'+p.requestId+'.json';
 f.files.set(executionPath,bytes({...JSON.parse(f.execution),installedShaBefore:'d3764580fdb08ecddd5f9b1064051eec30f90492',postIssueNumber:4331}));
 f.files.set(p.journalPath,bytes({...JSON.parse(f.journal),code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'}));
 f.files.set('E:/ZGmini/automation/pc-control/ledger/'+p.requestId+'-postcheck.json',post.ledgerBytes);
 const observation=observeHistorical4330({io:f.io});
 const operatorReceipt={authenticated:true,source:'AUTHENTICATED_LOCAL_LEDGER',path:p.journalPath,issueNumber:p.issueNumber,requestId:p.requestId,sourceRevision:p.sourceRevision,sha256:observation.operatorSha256,observedAt:'2026-11-28T01:20:33.243Z'};
 assert.equal(gitBlob(source),p.sourceBlobSha);
 assert.equal(digest(manifest),JSON.parse(issue.body).approvalManifestSha256);
 const repositoryReader={
  get:async(r,key)=>({data:key==='issues/4330'?issue:key==='issues/4331'?post.issue:key.endsWith('/jobs')?{jobs:post.jobs,total_count:post.jobs.length}:post.run}),
  snapshotFile:async(s,r,key)=>{const b=key===p.sourcePath?source:key.startsWith('approvals/')?manifest:post.publicReportBytes;return {revision:s[r],bytes:b,blobSha:gitBlob(b)};}
 };
 const read=createHistorical4330EvidenceProvider({reader:repositoryReader});
 const result=await read({snapshot:{[repo]:revision},io:f.io,observation,operatorReceipt,postcheckLedgerSha256:post.ledgerSha256});
 assert.equal(result?.route,'INDEPENDENT_B');
 assert.equal(result?.historicalOnly,true);
 assert.equal(result?.publicationAllowed,false);
 const inventoryReader=async()=>({authenticated:true,evidenceSha256:'f'.repeat(64),record:{
  controllerLedgerObservation:{schema:'ZGMINI_CONTROLLER_LEDGER_OBSERVATION_V1',
   complete:false,diagnosticCode:'ORPHAN_EXECUTION_LEDGER',orphanCount:4,
   truncated:false,historicalIndependentObservation:{...observation,authenticated:false}}
 }});
 const trusted=async()=>({authenticated:true,source:'PROTECTED_ORIGINAL_LEDGER_READBACK',
  operatorReceipt,postcheckLedgerSha256:post.ledgerSha256});
 const bridge=createHistorical4330ReadOnlyControllerReader({inventoryReader,
  reader:repositoryReader,readProtectedOriginalEvidence:trusted,io:f.io});
 const summary=await bridge({snapshot:{[repo]:revision}});
 assert.equal(summary?.route,'INDEPENDENT_B');
 assert.equal(summary?.controllerLedgerComplete,false);
 assert.equal(summary?.historicalOnly,true);
 assert.equal(summary?.publicationAllowed,false);
 const deny=createHistorical4330ReadOnlyControllerReader({inventoryReader,
  reader:repositoryReader,readProtectedOriginalEvidence:async()=>null,io:f.io});
 assert.equal(await deny({snapshot:{[repo]:revision}}),null);
});

import {createHistorical4330ReadOnlyControllerReader} from '../tools/shared-ops-controller-installation-state.mjs';
