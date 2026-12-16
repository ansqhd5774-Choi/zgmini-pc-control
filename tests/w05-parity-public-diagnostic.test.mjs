import test from 'node:test';
import assert from 'node:assert/strict';
import {projectW05BuildActivePublicDiagnostic,publicPcReportProjection}
 from '../controller/common.mjs';
const base={
 schema:'ZGMINI_PC_RESULT_V1',jobId:'run-49805809987-1-seat-5',
 requestId:'pc-7716-build-active-parity-50511618-20261216-01',
 operation:'w05-cloudflare-build-active-parity-readonly',seat:5,
 status:'STATE_UNKNOWN',code:'CF_BUILD_ACTIVE_VERSION_UNVERIFIED',
 result:{status:'STATE_UNKNOWN',code:'CF_BUILD_ACTIVE_VERSION_UNVERIFIED',
  sourceShaVerified:false,operationalWrites:0,
  comparisonOutcome:'UNKNOWN',verificationReason:'CHECK_VERSION_UNVERIFIED',
  checkVersionId:'7a3c3762-c0d6-4e18-8e69-0677f7956a42',
  token:'should-be-redacted',account:'ffffffffffffffffffffffffffffffff'}
};
test('W05 only projects explicit safe enum diagnostic after UNKNOWN A result',()=>{
 const p=publicPcReportProjection(base);
 assert.deepEqual(p.cloudflareBuildActive,{
  status:'UNVERIFIED',comparisonOutcome:'UNKNOWN',
  verificationReason:'CHECK_VERSION_UNVERIFIED',
  sourceShaAttested:false,operationalVersionParityAttested:false
 });
 for(const forbidden of ['7a3c3762-c0d6','should-be-redacted','ffffffffffffffffffffffffffffffff'])
  assert.equal(JSON.stringify(p).includes(forbidden),false);
});
test('only exact known W05 UNKNOWN evidence may reveal diagnostic code',()=>{
 for(const patch of [
  {status:'PASS'}, {operation:'core-status'},
  {result:{...base.result,status:'PASS'}},
  {result:{...base.result,sourceShaVerified:true}},
  {result:{...base.result,operationalWrites:1}},
  {result:{...base.result,verificationReason:'API_TOKEN=secret'}},
  {result:{...base.result,comparisonOutcome:'fake-result'}}
 ]){
  const q={...base,...patch};const out=projectW05BuildActivePublicDiagnostic(q);
  if(q.operation!=='w05-cloudflare-build-active-parity-readonly')
   assert.equal(out,null);
  else assert.deepEqual(out,{status:'UNKNOWN',comparisonOutcome:'UNKNOWN',
   verificationReason:'UNVERIFIED',sourceShaAttested:false,
   operationalVersionParityAttested:false});
 }
});
test('all exact W05 failure codes stay bounded without source/version exposure',()=>{
 for(const reason of ['SOURCE_SHA_INVALID','CHECK_CARDINALITY_UNVERIFIED',
  'CHECK_PROVENANCE_UNVERIFIED','CHECK_NOT_SUCCESS','CHECK_VERSION_UNVERIFIED',
  'ACTIVE_DEPLOYMENT_UNVERIFIED','ACTIVE_VERSION_OR_TRAFFIC_UNVERIFIED',
  'READERS_NOT_CONFIGURED','CHECK_HTTP_UNVERIFIED','CHECK_TRANSPORT_UNVERIFIED',
  'CLOUDFLARE_READ_UNVERIFIED','CF_SOURCE_CONTEXT_UNVERIFIED',
  'CF_EXISTING_OAUTH_UNVERIFIED','BUILDS_TRANSPORT_UNVERIFIED',
  'BUILDS_OAUTH_PERMISSION_UNVERIFIED','BUILDS_HTTP_UNVERIFIED',
  'BUILDS_JSON_UNVERIFIED','STRUCTURAL_CANDIDATE_ONLY']){
  const out=projectW05BuildActivePublicDiagnostic({...base,
   result:{...base.result,verificationReason:reason}});
  assert.equal(out.verificationReason,reason);
  assert.equal(out.operationalVersionParityAttested,false);
 }
});

test('W05 authenticated duplicate reuse preserves prior safe diagnostic without replay',()=>{
 const original={...base,actualExecutionSha:'29e4c7bb418c8e424b5738afb431c0df91f011e9',
  result:{...base.result,comparisonOutcome:'MISMATCH',verificationReason:'STRUCTURAL_CANDIDATE_ONLY'}};
 const reused={...original,jobId:'run-49814587003-1-seat-3',reused:true,
  reuseCode:'DUPLICATE_REUSED_NO_EXECUTION',prior:original,
  result:{status:'STATE_UNKNOWN',code:'CF_BUILD_ACTIVE_VERSION_UNVERIFIED',sourceShaVerified:false,operationalWrites:0}};
 const p=publicPcReportProjection(reused);
 assert.equal(p.cloudflareBuildActive.status,'UNVERIFIED');
 assert.equal(p.cloudflareBuildActive.comparisonOutcome,'MISMATCH');
 assert.equal(p.cloudflareBuildActive.verificationReason,'STRUCTURAL_CANDIDATE_ONLY');
 assert.equal(p.cloudflareBuildActive.operationalVersionParityAttested,false);
 assert.equal(p.reused,true);
 for(const wrong of [{...original,actualExecutionSha:'0'.repeat(40)},
  {...original,requestId:'another-request-id'},{...original,code:'OTHER_CODE'}]){
  const q=publicPcReportProjection({...reused,prior:wrong});
  assert.equal(q.cloudflareBuildActive.status,'UNKNOWN');
  assert.equal(q.cloudflareBuildActive.comparisonOutcome,'UNKNOWN');
 }
});
