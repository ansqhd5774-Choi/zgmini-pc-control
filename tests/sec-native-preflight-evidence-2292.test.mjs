import test from 'node:test';
import assert from 'node:assert/strict';
import {assessSecNativePreflight} from '../controller/sec-native-preflight-evidence-2292.mjs';
const files=[
 'lib/ionq-submissions-public.mjs','lib/company-public-directory.mjs',
 'lib/company-security-identity.mjs','lib/company-detail-route.mjs',
 'lib/ionq-filing-public.mjs','lib/ionq-financial-history-public.mjs',
 'lib/ionq-supplemental-public.mjs','scripts/pc-writer/d1.mjs',
 'scripts/pc-writer/d1-transient.mjs','scripts/pc-writer/d1-diagnostics.mjs'
].map(path=>({path,state:'PIN_VERIFIED',manifestEntries:1,sha256Matches:true}));
const report=()=>({schema:'ZGMINI_SEC_NATIVE_PREFLIGHT_2292_V1',status:'PASS',
 code:'SEC_NATIVE_TEN_FILES_PIN_VERIFIED',manifestSha256Matches:true,manifestIdentityMatches:true,
 providerCalls:0,d1Writes:0,operationalWrites:0,files:structuredClone(files)});
const verified={operatorPcVerified:true,executionProvenanceVerified:true};
test('valid metadata is accepted only with independently verified PC provenance',()=>{
 assert.equal(assessSecNativePreflight(report()).accepted,false);
 assert.equal(assessSecNativePreflight(report(),{operatorPcVerified:true}).accepted,false);
 assert.equal(assessSecNativePreflight(report(),verified).accepted,true);
});
test('failure code or changed effects reject evidence',()=>{
 for(const [field,value] of [['status','STATE_UNKNOWN'],['code','FAILED'],['manifestSha256Matches',false],['manifestIdentityMatches',false],['providerCalls',1],['d1Writes',1],['operationalWrites',1]]){
  const r=report();r[field]=value;
  assert.equal(assessSecNativePreflight(r,verified).accepted,false,field);
 }
});
test('missing, duplicate, unexpected and unverified file rows are rejected',()=>{
 for(const mutate of [
  r=>r.files.pop(),r=>r.files[1]=r.files[0],
  r=>r.files[0].path='lib/other.mjs',r=>r.files[0].state='UNVERIFIED',
  r=>r.files[0].sha256Matches=false,r=>r.files[0].manifestEntries=2
 ]){
  const r=report();mutate(r);
  assert.equal(assessSecNativePreflight(r,verified).accepted,false);
 }
});
test('malformed and missing evidence is rejected',()=>{
 for(const r of [null,[],{},'PASS'])assert.equal(assessSecNativePreflight(r,verified).accepted,false);
});

test('truthy nonboolean provenance flags never authorize Native evidence',()=>{
 for(const bad of ['true','false',1,[],{},'yes']){
  assert.equal(assessSecNativePreflight(report(),{operatorPcVerified:bad,executionProvenanceVerified:true}).accepted,false);
  assert.equal(assessSecNativePreflight(report(),{operatorPcVerified:true,executionProvenanceVerified:bad}).accepted,false);
 }
});
