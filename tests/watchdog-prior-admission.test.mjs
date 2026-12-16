import test from 'node:test';
import assert from 'node:assert/strict';
import {canArchivePriorAdmission,canonicalAdmissionSpecBytes} from '../tools/independent-cas-install.mjs';
const id='71380000-0000-4000-8000-202612130001',source='a'.repeat(40),digest='b'.repeat(64);
test('Windows checkout EOL conversion never changes the authoritative approval digest',()=>{
 const main=Buffer.from('{\n "scope": "PINNED"\n}\n');
 const local=Buffer.from(main.toString().replace(/\n/g,'\r\n'));
 assert.equal(canonicalAdmissionSpecBytes(local,main),main);
 assert.throws(()=>canonicalAdmissionSpecBytes(Buffer.from(local.toString().replace('PINNED','OTHER')),main),
  /INSTALL_ADMISSION_CHECKOUT_SPEC_DRIFT/);
});
function proof(){return {
 owner:{schema:'ZGMINI_WATCHDOG_CAS_TRANSITION_V1',requestId:id,targetSourceSha:source,approvalSha256:digest},
 prior:{mode:'REFRESH_19_TO_19_CAS',requestId:id,sourceSha:source},
 successor:{mode:'REFRESH_19_TO_19_CAS',requestId:'8bbcad64-adcb-4203-b8a4-39979946bb58',preimageManifestSha256:digest,
  admissionPredecessor:{scope:'ARCHIVE_COMPLETED_PRIOR_ADMISSION_ONLY',requestId:id,approvalSha256:digest,ownerSha256:digest}},
 journal:{schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:id,sourceSha:source,status:'STATE_UNKNOWN',
  stage:'READY2_AND_POSTCHECK_VERIFIED',code:'INSTALL_POSTRELEASE_HEALTH_UNVERIFIED'},
 checkpoint:{schema:'ZGMINI_WATCHDOG_CAS_POSTCHECK_V1',requestId:id,sourceSha:source,transitionOwnerSha256:digest,
  snapshotSha256:digest,manifestSha256:digest},ownerSha256:digest,snapshotSha256:digest,
 oldOwnerDead:true,mainApprovalVerified:true,currentPreimageVerified:true,originalSnapshotVerified:true,
 bundleVerified:true,guardianVerified:true,protectedStateVerified:true,leaseAbsent:true
};}
test('explicit successor may archive completed postrelease admission without rewriting historical result',()=>{
 const p=proof(),before=JSON.stringify(p);assert.equal(canArchivePriorAdmission(p),true);assert.equal(JSON.stringify(p),before);
});
test('every missing, unknown or negative live fence rejects admission release',()=>{
 for(const key of ['oldOwnerDead','mainApprovalVerified','currentPreimageVerified','originalSnapshotVerified',
  'bundleVerified','guardianVerified','protectedStateVerified','leaseAbsent'])
  for(const value of [false,null,undefined])assert.equal(canArchivePriorAdmission({...proof(),[key]:value}),false,key);
});
test('earlier failure, missing postcheck and unrelated approval never release a global fence',()=>{
 for(const [group,key,value]of [['owner','requestId','other'],['prior','sourceSha','c'.repeat(40)],
  ['successor','requestId',id],['journal','stage','NEW_ORIGIN_VERIFIED'],['journal','status','RUNNING'],
  ['checkpoint','manifestSha256','d'.repeat(64)],['checkpoint','transitionOwnerSha256','e'.repeat(64)]]){
  const p=proof();p[group][key]=value;assert.equal(canArchivePriorAdmission(p),false,group+'.'+key);
 }
 const p=proof();delete p.successor.admissionPredecessor;assert.equal(canArchivePriorAdmission(p),false);
});
