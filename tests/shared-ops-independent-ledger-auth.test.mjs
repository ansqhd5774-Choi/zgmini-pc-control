import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyIndependentLedger} from '../tools/shared-ops-independent-ledger-auth.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const bytes=v=>Buffer.from(JSON.stringify(v));
const old='3c7d4cfefacf072fd35cb19706b352c64c5e4fd2',target='555f95708984580cd7d5a0fd05a80b718e867710',id='pc-update-3f1c0413-37dd-4b44-900e-75c709d492ff';
function fixture(recovery=false){
 const manifestBytes=bytes({schema:'ZGMINI_PC_UPDATE_V1',installedSha:old,targetSha:target,allowFiles:[{path:'controller/common.mjs',sha256:'a'.repeat(64)}],purpose:'pc-controller-maintenance',approval:{grade:'B',scope:'PC_CONTROL_CONTROLLER_UPDATE',ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/4260'},checks:{targetSha:target,status:'PASS',manifestSha256:'b'.repeat(64)},backup:{strategy:'VERSIONED_SNAPSHOT',rollback:{kind:'RESTORE_INSTALLED_SHA',sha:old}},postOperation:'core-status',postSourceBranch:'main',postSourceSha:'0d7b5bbc82d50b3d9097318d0b016981ac29b006',controllerOnlyInstall:true});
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
