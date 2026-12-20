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
