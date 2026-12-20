import test from 'node:test';
import assert from 'node:assert/strict';
import {projectControllerInstallationInventory as project} from '../tools/shared-ops-controller-installation-state.mjs';
const now='2026-12-20T17:20:00.000Z',opts={now,maxAgeMs:300000},h='a'.repeat(64),s='b'.repeat(40);
const q={requestId:'pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6',issueNumber:4938,bodyDigest:h,targetSha:s,approvalVerified:true};
const a={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',requestId:q.requestId,issueNumber:q.issueNumber,bodyDigest:h,targetControllerSha:s,fingerprint:h,status:'RUNNING'};
const b={schema:'ZGMINI_PC_UPDATE_RESULT_V1',requestId:q.requestId,targetSha:s,fingerprint:h,status:'RUNNING'};
const entry={request:q,receiver:a,execution:b,executionOwnerVerified:true};
const envelope=entries=>({scope:'controller-installation',authenticated:true,publicationAllowed:true,complete:true,evidenceSha256:h,observedAt:now,entries});
test('Controller active inventory projects only authenticated correlated execution',()=>{const p=project(envelope([entry]),opts);assert.equal(p.coverage,'CONTROLLER_ONLY');assert.deepEqual(p.rows,[{key:q.requestId,state:'RUNNING'}]);});
test('Controller waiting requires verified approval and absence of both ledgers',()=>{assert.equal(project(envelope([{request:q,receiver:null,execution:null,waitingVerified:true}]),opts).rows[0].state,'WAITING');assert.equal(project(envelope([{request:q,receiver:null,execution:null}]),opts),null);});
test('Controller recovery is blocked; verified terminal excluded',()=>{assert.equal(project(envelope([{...entry,execution:{...b,status:'RECOVERY_REQUIRED'},unsettledVerified:true}]),opts).rows[0].state,'BLOCKED');assert.deepEqual(project(envelope([{...entry,execution:{...b,status:'PASS'},terminalVerified:true}]),opts).rows,[]);});
test('Controller rejects duplicate, incomplete, stale and mismatched evidence',()=>{for(const e of [envelope([entry,entry]),{...envelope([]),complete:false},{...envelope([]),authenticated:false},{...envelope([]),observedAt:'2026-12-20T17:00:00.000Z'},envelope([{...entry,execution:{...b,fingerprint:'c'.repeat(64)}}]),envelope([{...entry,executionOwnerVerified:false}])])assert.equal(project(e,opts),null);});

import {createProtectionLockEvidenceCollector} from '../tools/shared-ops-protection-lock-evidence.mjs';
import {buildSnapshot} from '../tools/shared-ops-snapshot.mjs';
test('Controller-only inventory remains PARTIAL even when empty',async()=>{
 for(const entries of [[],[entry]]){
  const c=createProtectionLockEvidenceCollector({readControllerInstallation:async()=>envelope(entries)});
  const observations=await c.collect(opts);
  const s=buildSnapshot({...opts,observations});
  assert.equal(s.fields[20].status,'PARTIAL');
  assert.equal(s.fields[20].value.coverage,'CONTROLLER_ONLY');
 }
 const c=createProtectionLockEvidenceCollector({});
 assert.equal((await c.collect(opts))[20],undefined);
});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {collectControllerLedgerEvidence} from '../tools/shared-ops-controller-installation-state.mjs';
test('local ledger observation verifies bytes and detects orphan and changing records',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'controller-ledger-'));
 try{
  for(const d of ['requests','ledger'])fs.mkdirSync(path.join(root,d));
  const receiver=path.join(root,'requests',createHash('sha256').update(q.requestId).digest('hex')+'.json');
  const execution=path.join(root,'ledger',q.requestId+'.json');
  fs.writeFileSync(receiver,JSON.stringify(a));fs.writeFileSync(execution,JSON.stringify(b));
  const input={io:fs,root,join:path.join,readStatus:()=>({status:'STATUS',ledger:b})};
  const result=collectControllerLedgerEvidence(input);
  assert.equal(result.complete,true);assert.equal(result.scope,'LOCAL_LEDGER_ONLY');assert.equal(result.entries.length,1);
  assert.equal(collectControllerLedgerEvidence({...input,readStatus:()=>({status:'STATUS',ledger:{...b,status:'PASS'}})}).complete,false);
  assert.equal(collectControllerLedgerEvidence({...input,readStatus:()=>{fs.writeFileSync(receiver,JSON.stringify({...a,status:'UNKNOWN'}));return {status:'STATUS',ledger:b};}}).complete,false);
  fs.unlinkSync(receiver);assert.equal(collectControllerLedgerEvidence(input).complete,false);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

import {verifyControllerLedgerApproval,createControllerLedgerApprovalReader} from '../tools/shared-ops-controller-installation-state.mjs';
test('approval reader rejects forged owner, body and manifest evidence',async()=>{
 const request={requestId:q.requestId,targetControllerSha:q.targetSha};
 const body=JSON.stringify(request),digest=v=>createHash('sha256').update(v).digest('hex');
 const receiver={...a,bodyDigest:digest(body),fingerprint:digest(body)};
 const execution={...b,installedShaBefore:'c'.repeat(40)};
 const issue={number:q.issueNumber,user:{id:327938088,login:'ansqhd5774-Choi'},body};
 const input={issue,manifestBytes:Buffer.from('{}'),receiver,execution};
 assert.equal(verifyControllerLedgerApproval(input),null);
 assert.equal(verifyControllerLedgerApproval({...input,issue:{...issue,user:{id:1,login:issue.user.login}}}),null);
 assert.equal(verifyControllerLedgerApproval({...input,receiver:{...receiver,bodyDigest:h}}),null);
 const repo='ansqhd5774-Choi/zgmini-pc-control';
 const reader=createControllerLedgerApprovalReader({reader:{get:async()=>({data:issue}),snapshotFile:async()=>({revision:'d'.repeat(40),bytes:Buffer.from('{}')})}});
 assert.equal(await reader({snapshot:{[repo]:s},entry:{...q,approvalEvidence:{receiver,execution}}}),null);
});

import {CONTROL_ACTOR,CONTROL_REPOSITORY,MAINTENANCE_ISSUE_SCHEMA,UPDATE_SCHEMA,manifestFingerprint} from '../tools/maintenance-contract.mjs';
import {createObservedControllerInstallationReader} from '../tools/shared-ops-controller-installation-state.mjs';
const OLD="c491d95fdb594a729f08deff68d86e04c18a9544",NEXT="b".repeat(40),POST="6f70c04ced91aebbe8ec543f33a4d95c052d73e6";
const HASH_A="a".repeat(64),HASH_B="b".repeat(64);
const digest=v=>createHash('sha256').update(v).digest('hex');
function fixture(){
  const allowFiles=[
    {path:"controller/fear-greed-archive-readonly.mjs",sha256:HASH_B},
    {path:"controller/operations.mjs",sha256:HASH_A},
  ];
  const manifest={
    schema:UPDATE_SCHEMA,installedSha:OLD,targetSha:NEXT,allowFiles,
    purpose:"employment-r6-readonly-adapter",
    approval:{grade:"B",ref:"https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/28",scope:"EMPLOYMENT_R6_READONLY_RUNNER"},
    checks:{targetSha:NEXT,status:"PASS",manifestSha256:manifestFingerprint(allowFiles).sha256},
    backup:{strategy:"VERSIONED_SNAPSHOT",rollback:{kind:"RESTORE_INSTALLED_SHA",sha:OLD}},
    postOperation:"core-status",
    postSourceBranch:"codex/employment-1y-reader-r1",postSourceSha:POST,
  };
  const bytes=Buffer.from(JSON.stringify(manifest)+"\n");
  const issue={
    schema:MAINTENANCE_ISSUE_SCHEMA,
    requestId:"pc-update-12345678-1234-4234-9234-1234567890ab",
    chatId:"chat-12345678-1234-4234-9234-1234567890ab",
    operation:"controller-update",controlRepository:CONTROL_REPOSITORY,
    targetControllerSha:NEXT,approvalManifestSha256:digest(bytes),
  };
  const context={actor:CONTROL_ACTOR,allowedActors:[CONTROL_ACTOR],
    controlRepository:CONTROL_REPOSITORY,installedSha:OLD,approvedTargets:[NEXT]};
  return {manifest,bytes,issue,context};
}

test('valid approval manifest and authenticated receipt reach field 20 as partial',async()=>{
 const f=fixture(),body=JSON.stringify(f.issue),repo=CONTROL_REPOSITORY;
 const issue={number:4938,user:{id:327938088,login:CONTROL_ACTOR},body};
 const receiver={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',requestId:f.issue.requestId,issueNumber:4938,targetControllerSha:NEXT,bodyDigest:digest(body),fingerprint:digest(body)};
 const execution={schema:'ZGMINI_PC_UPDATE_RESULT_V1',requestId:f.issue.requestId,targetSha:NEXT,installedShaBefore:OLD};
 assert.equal(verifyControllerLedgerApproval({issue,manifestBytes:f.bytes,receiver,execution})?.manifestSha256,digest(f.bytes));
 const entry={requestId:f.issue.requestId,issueNumber:4938,targetSha:NEXT,receiverStatus:'RUNNING',executionStatus:'RUNNING',receiverSha256:h,executionSha256:h,approvalEvidence:{receiver,execution}};
 const reader={get:async()=>({data:issue}),snapshotFile:async()=>({revision:s,bytes:f.bytes})};
 const inventoryReader=async()=>({authenticated:true,publicationAllowed:true,evidenceSha256:h,record:{maintenance:{observedAtUtc:now},controllerLedgerObservation:{schema:'ZGMINI_CONTROLLER_LEDGER_OBSERVATION_V1',scope:'LOCAL_LEDGER_ONLY',complete:true,entries:[entry]}}});
 const collect=createProtectionLockEvidenceCollector({readControllerInstallation:createObservedControllerInstallationReader({inventoryReader,reader})});
 const observations=await collect.collect({...opts,snapshot:{[repo]:s}});
 const result=buildSnapshot({...opts,observations});
 assert.equal(result.fields[20].status,'PARTIAL');
 assert.equal(result.fields[20].value.coverage,'CONTROLLER_LEDGER_ONLY');
 assert.equal(result.fields[20].value.rows[0].state,'UNKNOWN');
});

test('ledger diagnostics preserve fail closed output for each failure',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ledger-diag-'));
 try{
 const req=path.join(root,'requests'),led=path.join(root,'ledger');
 const receiver=path.join(req,digest(q.requestId)+'.json'),execution=path.join(led,q.requestId+'.json');
 const input={io:fs,root,join:path.join,readStatus:()=>({status:'STATUS',ledger:b})};
 const check=(code,over={})=>{const x=collectControllerLedgerEvidence({...input,...over});assert.equal(x.diagnosticCode,code);assert.equal(x.complete,false);assert.deepEqual(x.entries,[]);};
 check('LEDGER_PATH_MISSING');
 fs.mkdirSync(req);fs.mkdirSync(led);
 for(const code of ['EACCES','EPERM','EIO'])check(code==='EIO'?'LEDGER_READ_FAILED':'LEDGER_ACCESS_DENIED',{io:{...fs,lstatSync:()=>{throw Object.assign(Error('io'),{code});}}});
 check('UNSAFE_DIRECTORY',{io:{...fs,lstatSync:()=>({isDirectory:()=>false})}});
 check('LEDGER_LIMIT',{io:{...fs,readdirSync:()=>Array(4097).fill('x')}});
 fs.writeFileSync(receiver,'{');check('LEDGER_JSON_INVALID');
 fs.writeFileSync(receiver,JSON.stringify({...a,requestId:'pc-update-12345678-1234-4234-9234-1234567890ab'}));check('REQUEST_IDENTITY_MISMATCH');
 fs.writeFileSync(receiver,JSON.stringify(a));fs.writeFileSync(execution,JSON.stringify(b));
 check('UNSAFE_LEDGER',{io:{...fs,lstatSync:p=>p===receiver?{isFile:()=>false}:fs.lstatSync(p)}});
 check('STATUS_READBACK_MISMATCH',{readStatus:()=>({status:'STATUS',ledger:null})});
 check('LEDGER_CHANGED',{readStatus:()=>{fs.writeFileSync(receiver,JSON.stringify({...a,status:'PASS'}));return {status:'STATUS',ledger:b};}});
 fs.unlinkSync(receiver);check('ORPHAN_EXECUTION_LEDGER');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('orphan diagnostics pin exact bytes without writes or publication authority',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'orphan-evidence-'));
 try{
 const req=path.join(root,'requests'),led=path.join(root,'ledger');
 fs.mkdirSync(req);fs.mkdirSync(led);
 const filename=q.requestId+'.json',expectedReceiverFilename=digest(q.requestId)+'.json',p=path.join(led,filename);
 const bytes=Buffer.from(JSON.stringify(b));fs.writeFileSync(p,bytes);
 const input={io:{lstatSync:fs.lstatSync,readdirSync:fs.readdirSync,readFileSync:fs.readFileSync},root,join:path.join,readStatus:()=>{throw Error('unexpected status');}};
 const observation=collectControllerLedgerEvidence(input);
 assert.deepEqual(observation,{schema:'ZGMINI_CONTROLLER_LEDGER_OBSERVATION_V1',complete:false,entries:[],diagnosticCode:'ORPHAN_EXECUTION_LEDGER',orphanCount:1,orphanDiagnostics:[{filename,sha256:digest(bytes),expectedReceiverFilename,receiverFilePresent:false}],truncated:false});
 assert.deepEqual(fs.readFileSync(p),bytes);assert.deepEqual(fs.readdirSync(req),[]);
 const reader=createObservedControllerInstallationReader({inventoryReader:async()=>({authenticated:true,publicationAllowed:true,evidenceSha256:h,record:{controllerLedgerObservation:observation}}),reader:{get:async()=>{throw Error('unexpected');},snapshotFile:async()=>{throw Error('unexpected');}}});
 assert.equal(await reader({}),null);
 let reads=0;
 const changed=collectControllerLedgerEvidence({...input,io:{...input.io,readFileSync:file=>{if(++reads===2)return Buffer.from(bytes.toString().replace(/"([a-f0-9])/,'"z'));return fs.readFileSync(file);}}});
 assert.equal(changed.diagnosticCode,'LEDGER_CHANGED');assert.equal(changed.orphanDiagnostics,undefined);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
