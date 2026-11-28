import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyNativeWriterBFailureEvidence,prepareNativeWriterBFailureHandoff} from '../agent-handoff/native-writer-b-failure-evidence.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',bot='github-actions[bot]',owner='ansqhd5774-Choi';
const hash=x=>createHash('sha256').update(x).digest('hex'),requestId='a1b2c3d4-e5f6-4789-8123-abcdef012345';
const manifest={schema:'ZGMINI_PC_WRITER_SOURCE_B_APPROVAL_V1',status:'APPROVED_B',scope:'PC_WRITER_APPROVED_FILE_OVERLAY_ONLY',
 runCount:1,candidateSourceSha:'b'.repeat(40)},manifestBytes=Buffer.from(JSON.stringify(manifest));
const request={schema:'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',requestId,chatId:'chat-abc123',
 operation:'pc-writer-source-install',controlRepository:repo,approvalManifestPath:'approvals/writer-updates/native-fixture.json',
 approvalManifestSha256:hash(manifestBytes)};
const approvalSha=hash(manifestBytes),requestSha=hash(Buffer.from(JSON.stringify(request)));
const effectKey=hash(Buffer.from(JSON.stringify(['B_WRITER_SOURCE',approvalSha,requestSha])));
const controlSha='c'.repeat(40),sourceRunId='12345678901';
const event={action:'completed',repository:{id:1442936296,full_name:repo,private:false},
 workflow_run:{name:'ZGMINI CI Native Writer B Receiver Admission',event:'workflow_dispatch',actor:{login:bot},
 head_repository:{id:1442936296,full_name:repo},head_branch:'main',head_sha:controlSha,id:9001,
 run_attempt:1,status:'completed',conclusion:'failure'}};
function pair(stage='preflight'){
 const r={schema:'ZGMINI_CI_NATIVE_WRITER_B_FAILURE_V1',runId:'9001',attempt:1,stage,
 status:stage==='preflight'?'WRITER_B_SETUP_STOP':'WRITER_B_STATE_UNKNOWN',
 code:'WRITER_B_NATIVE_CHECKOUT_APPROVAL_DRIFT_STOP',installEffect:stage==='preflight'?'NOT_STARTED':'UNVERIFIED',
 retry:'READ_ONLY_RECONCILE_NO_REEXECUTE',requestId,requestSha256:requestSha,approvalSha256:approvalSha,effectKey,
 sourceRunId,sourceAttempt:'1',approvalManifestPath:request.approvalManifestPath,approvalManifestSha256:request.approvalManifestSha256,
 candidateSourceSha:manifest.candidateSourceSha,controlSourceSha:controlSha};
 const txt=[['RUN_ID','9001'],['STAGE',stage],['STATUS',r.status],['CODE',r.code],['REQUEST_ID',requestId],
 ['REQUEST_SHA256',requestSha],['APPROVAL_SHA256',approvalSha],['EFFECT_KEY',effectKey],['SOURCE_RUN_ID',sourceRunId],
 ['SOURCE_ATTEMPT','1'],['MANIFEST_PATH',request.approvalManifestPath],['MANIFEST_SHA256',request.approvalManifestSha256],
 ['CANDIDATE_SOURCE_SHA',manifest.candidateSourceSha],['CONTROL_SOURCE_SHA',controlSha],['INSTALL_EFFECT',r.installEffect],
 ['RETRY','READ_ONLY_RECONCILE_NO_REEXECUTE']].map(x=>x.join('=')).join('\n')+'\n';
 return {json:JSON.stringify(r),txt};
}
test('failure JSON/TXT binds exact Receiver Run and immutable request hashes',()=>{
 const p=pair(),v=verifyNativeWriterBFailureEvidence({event,reportJson:p.json,reportTxt:p.txt});
 assert.equal(v.requestId,requestId);assert.equal(v.installEffect,'NOT_STARTED');
 assert.throws(()=>verifyNativeWriterBFailureEvidence({event,reportJson:p.json,reportTxt:p.txt.replace(requestId,'f'.repeat(36))}),/TXT_PAIR_MISMATCH/);
 const a=JSON.parse(p.json);a.effectKey='0'.repeat(64);
 assert.throws(()=>verifyNativeWriterBFailureEvidence({event,reportJson:a,reportTxt:p.txt}),/EFFECT_KEY_MISMATCH/);
});
test('preflight no-effect and execute unknown effect remain distinct',()=>{
 for(const stage of ['preflight','execute']){const p=pair(stage),v=verifyNativeWriterBFailureEvidence({event,reportJson:p.json,reportTxt:p.txt});
  assert.equal(v.installEffect,stage==='preflight'?'NOT_STARTED':'UNVERIFIED');}
 assert.throws(()=>verifyNativeWriterBFailureEvidence({event:{...event,workflow_run:{...event.workflow_run,conclusion:'success'}},
  reportJson:pair().json,reportTxt:pair().txt}),/EVENT_NOT_ALLOWED/);
});
test('handoff requires exact owner Issue and pinned manifest',()=>{
 const p=pair(),e=verifyNativeWriterBFailureEvidence({event,reportJson:p.json,reportTxt:p.txt});
 const originIssue={repository:repo,number:4135,user:{login:owner},title:'pc-writer-source-install',
  labels:[{name:'pc-writer-b-install'}],body:JSON.stringify(request)};
 const prepared=prepareNativeWriterBFailureHandoff({evidence:e,originIssue,manifestBytes});
 assert.equal(prepared.state,'READY_TO_ENQUEUE');assert.equal(prepared.automaticPcRetries,0);
 assert.throws(()=>prepareNativeWriterBFailureHandoff({evidence:e,originIssue:{...originIssue,
  body:JSON.stringify({...request,requestId:'f'.repeat(36)})},manifestBytes}),/ORIGIN_REQUEST_MISMATCH/);
 assert.throws(()=>prepareNativeWriterBFailureHandoff({evidence:e,originIssue,manifestBytes:Buffer.from('{}')}),/MANIFEST_BYTES_MISMATCH/);
});
