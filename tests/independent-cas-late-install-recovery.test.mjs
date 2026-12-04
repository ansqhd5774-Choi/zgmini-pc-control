import test from 'node:test';
import assert from 'node:assert/strict';
import {validateLateInstallRecovery} from '../tools/independent-cas-install.mjs';
const fixture=()=>{
 const approval={requestId:'bound-id',sourceSha:'a'.repeat(40)};
 return {approval,journal:{schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:approval.requestId,sourceSha:approval.sourceSha,status:'STATE_UNKNOWN',stage:'NEW_ORIGIN_VERIFIED',code:'INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED'},snapshot:{approval,oldOwner:{pid:10,nonce:'old'}},lease:{pid:20,nonce:'lease'},marker:{requestOwnerPid:20,nonce:'lease'},leaseOwnerAlive:false,owner:{pid:30,nonce:'new'},status:{pid:30,state:'PAUSED',standbyReadyCount:2,standbyRole:'READY',secondStandbyRole:'READY',standbyPid:31,secondStandbyPid:32,at:new Date(100000).toISOString()},isAlive:()=>true,now:100001};
};
test('late verified runtime can finish postchecks without repeating installation',()=>assert.equal(validateLateInstallRecovery(fixture()),true));
for(const change of [f=>f.leaseOwnerAlive=true,f=>f.marker.nonce='wrong',f=>f.journal.requestId='other',f=>f.journal.sourceSha='b'.repeat(40),f=>f.journal.stage='STAGED',f=>f.owner.pid=10,f=>f.owner.nonce='old',f=>f.status.standbyReadyCount=1,f=>f.status.at=new Date(1).toISOString(),f=>f.isAlive=()=>false]){
 test('unverified or active install recovery cannot archive the lease',()=>{const f=fixture();change(f);assert.equal(validateLateInstallRecovery(f),false);});
}
test('an archived-lease recovery resumes only against healthy runtime',()=>{
 const f=fixture();f.underLease=false;assert.equal(validateLateInstallRecovery(f),false);f.status.state='HEALTHY';assert.equal(validateLateInstallRecovery(f),true);
});
