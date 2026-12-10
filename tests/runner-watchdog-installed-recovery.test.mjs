// Include the separate recovery I/O cases in the existing fixed CI entrypoint.
import './runner-watchdog-installed-recovery-io.test.mjs';
import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
 validateInstalledRecoveryIntent,validateInstalledRecoveryManifest,validateInstalledRecoveryCompletion,
 classifyInstalledRecoveryClaim,validateInstalledRecoveryReport
} from '../tools/runner-watchdog.mjs';
const title='pc-independent-installed-recovery';
const request={schema:'ZGMINI_INDEPENDENT_INSTALLED_RECOVERY_REQUEST_V1',
 operation:'controller-installed-recovery',requestId:'12345678-1234-4234-8234-123456789abc',
 recoveryRequestId:'pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6',
 approvalManifestSha256:'7cb6fbfec29f80c805cbe1b617820e0a0324f6ed60f94cc1f92f091263dfc9fd'};
const issue={title,state:'open',number:5024,user:{id:327938088,login:'ansqhd5774-Choi'},
 labels:[{name:'pc-maintenance'}]};
test('accepts only fixed Owner-authenticated #4938 recovery intent',()=>{
 assert.equal(validateInstalledRecoveryIntent(issue,request)?.recoveryRequestId,request.recoveryRequestId);
});
for(const [name,patch] of Object.entries({
 wrongOwner:{user:{id:1,login:'other'}},wrongState:{state:'closed'},
 wrongTitle:{title:'pc-job'},wrongOperation:{operation:'shell'},
 wrongRecovery:{recoveryRequestId:'pc-update-other'},wrongHash:{approvalManifestSha256:'0'.repeat(64)},
 extraField:{shell:'cmd.exe'},wrongIssueLabel:{labels:[]}
}))test('rejects intent '+name,()=>{
 const changed={...issue,...patch};assert.equal(validateInstalledRecoveryIntent(changed,{...request,...(patch.operation?{operation:patch.operation}:{}),...(patch.recoveryRequestId?{recoveryRequestId:patch.recoveryRequestId}:{}),...(patch.approvalManifestSha256?{approvalManifestSha256:patch.approvalManifestSha256}:{}),...(patch.shell?{shell:patch.shell}:{})}),null);
});
test('validates exact approved recovery manifest and proof',()=>{
 const approval={schema:'ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V1',approved:true,operation:'RECONCILE_INSTALLED',
 requestId:request.recoveryRequestId,issueNumber:4938,sourceSha:'e8e11fcc8c3a22d24eb5972e0b5246533c8c733f',
 targetControllerSha:'0323d47515b6be1687f3b93084461bd095554320',
 approvedCurrentWriterConfigSha256:'a'.repeat(64),
 files:['tools/maintenance-recovery.mjs','tools/update.mjs','tools/maintenance-contract.mjs','controller/fixed-readonly-bytes.mjs'].map(path=>({path,sha256:'b'.repeat(64)})),
 casDigests:{ledgerSha256:'a'.repeat(64),ownerSha256:'a'.repeat(64),markerSha256:'a'.repeat(64),backlogSha256:'a'.repeat(64),snapshotSha256:'a'.repeat(64),protectionSha256:'a'.repeat(64),writerSha256:'a'.repeat(64)},
 proof:{issueNumber:4997,runId:46531761749,jobId:142247229981,runnerName:'zgmini-pc-06',resultSha256:'dddc18894360624c325609de89ef0e5079a9896aba3867d62f523f9ed4ae51db'}};
 assert.equal(validateInstalledRecoveryManifest(approval,request.approvalManifestSha256),true);
 assert.equal(validateInstalledRecoveryManifest({...approval,approved:false},request.approvalManifestSha256),false);
});
test('one-shot claim never re-executes a running or terminal request',()=>{
 assert.equal(classifyInstalledRecoveryClaim(null,request.requestId,5024).action,'CLAIM_NEW');
 const running={schema:'ZGMINI_WATCHDOG_INSTALLED_RECOVERY_V1',requestId:request.requestId,issueNumber:5024,recoveryRequestId:request.recoveryRequestId,status:'RUNNING'};
 assert.equal(classifyInstalledRecoveryClaim(running,request.requestId,5024).action,'RECONCILE_ONLY');
 assert.equal(classifyInstalledRecoveryClaim({...running,status:'RECOVERED_INSTALLED_STATE'},request.requestId,5024).action,'REUSE_TERMINAL');
 assert.equal(classifyInstalledRecoveryClaim({...running,issueNumber:1},request.requestId,5024).action,'BLOCKED');
});
test('only full archive/readback report is terminal success',()=>{
 const success=['STATUS=RECOVERED_INSTALLED_STATE','CODE=INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN','ORIGINAL_LEASE_ARCHIVED=true','ARCHIVE_BYTES_READBACK=PASS','RECOVERY_RESULT_RECORD_VERIFIED=true','DB_D1_WRITES=0'].join('\n');
 assert.equal(validateInstalledRecoveryReport(success).status,'RECOVERED_INSTALLED_STATE');
 assert.equal(validateInstalledRecoveryReport('STATUS=BLOCKED_OR_OUTCOME_UNKNOWN').status,'BLOCKED_OR_OUTCOME_UNKNOWN');
 assert.equal(validateInstalledRecoveryReport('STATUS=RECOVERED_INSTALLED_STATE').status,'UNKNOWN');
});

test('archive completion requires the exact request, target, immutable history and both original bytes',()=>{
 const ownerBytes=Buffer.from('exact owner bytes'),markerBytes=Buffer.from('exact recovery marker bytes');
 const approval={casDigests:{
  ownerSha256:createHash('sha256').update(ownerBytes).digest('hex'),
  markerSha256:createHash('sha256').update(markerBytes).digest('hex')
 }};
 const record={status:'RECOVERED_INSTALLED_STATE',code:'INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN',
  requestId:request.recoveryRequestId,sourceSha:'e8e11fcc8c3a22d24eb5972e0b5246533c8c733f',
  installedSha:'0323d47515b6be1687f3b93084461bd095554320',leaseArchived:true,
  historicalPostcheck:'OUTCOME_UNKNOWN',historicalLedgerPreserved:true,
  originalRequestRetried:false,controllerChanged:false,writerChanged:false,workflowChanged:false,dbD1Writes:0};
 assert.equal(validateInstalledRecoveryCompletion({record,ownerBytes,markerBytes,approval,originalLeaseExists:false}),true);
 assert.equal(validateInstalledRecoveryCompletion({record,ownerBytes,markerBytes:Buffer.from('changed'),approval,originalLeaseExists:false}),false);
 assert.equal(validateInstalledRecoveryCompletion({record,ownerBytes,markerBytes,approval,originalLeaseExists:true}),false);
});
