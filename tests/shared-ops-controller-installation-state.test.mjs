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
