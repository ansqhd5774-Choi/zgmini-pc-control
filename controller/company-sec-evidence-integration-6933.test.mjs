import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {inspectWriterPublicationEvidence} from './writer-publication-evidence-readonly.mjs';

const source='a'.repeat(40);
function withReceipt(receipt,run){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-6933-int-'));
 try{
  const dir=path.join(root,'pc-writer');
  fs.mkdirSync(dir);
  if(receipt!==null)fs.writeFileSync(path.join(dir,'local-writer-last-run.json'),JSON.stringify(receipt));
  return run(root);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}
const noOutput=()=>({state:'NOT_FOUND',key:null,sqliteOpened:false});
test('READY Writer receipt is projected without claiming independent D1 verification',()=>{
 withReceipt({source,at:'2026-12-12T10:00:00Z',mode:'PUBLISH',status:'VERIFIED',
  companySecRetained:{status:'PARTIAL',eligible:3,blocked:[{private:'do-not-leak'}],
   rotation:{nextGroup:'normal',cursors:{normal:'secret-cursor'}}},
  companyDirectory:{status:'VERIFIED',confirmedWrites:1,d1Writes:1}},root=>{
  const result=inspectWriterPublicationEvidence(root,{readOutput:noOutput});
  assert.equal(result.status,'PASS');
  assert.equal(result.companySecEvidence.state,'RECORDED_NOT_FRESHNESS_VERIFIED');
  assert.equal(result.companySecEvidence.blockedCount,1);
  assert.equal(result.companySecEvidence.directory.confirmedWrites,1);
  assert.equal(result.companySecEvidence.freshD1Verified,false);
  assert.equal(result.d1.productionVerified,false);
  assert.equal(result.providerCalls,0);
  assert.equal(result.d1Writes,0);
  assert.ok(!JSON.stringify(result).includes('do-not-leak'));
  assert.ok(!JSON.stringify(result).includes('secret-cursor'));
 });
});
test('missing Writer receipt must not be misreported as a successful SEC publication',()=>{
 withReceipt(null,root=>{
  const result=inspectWriterPublicationEvidence(root,{readOutput:noOutput});
  assert.notEqual(result.status,'PASS');
  assert.equal(result.companySecEvidence.state,'NOT_RECORDED');
  assert.equal(result.companySecEvidence.freshD1Verified,false);
  assert.equal(result.providerCalls,0);
  assert.equal(result.d1Writes,0);
 });
});

test('malformed Writer receipt cannot become a verified SEC record',()=>{
 withReceipt({source,at:'2026-12-12T10:00:00Z',mode:'PUBLISH',status:'VERIFIED',companySecRetained:[]},root=>{
  const result=inspectWriterPublicationEvidence(root,{readOutput:noOutput});
  assert.equal(result.companySecEvidence.state,'INVALID');
  assert.equal(result.companySecEvidence.freshD1Verified,false);
  assert.equal(result.providerCalls,0);
  assert.equal(result.d1Writes,0);
 });
});
test('stale Writer receipt remains explicitly unverified',()=>{
 withReceipt({source,at:'2026-12-10T10:00:00Z',observedAt:'2026-12-12T12:00:00Z',
  mode:'PUBLISH',status:'VERIFIED',companySecRetained:{status:'PARTIAL'}},root=>{
  const result=inspectWriterPublicationEvidence(root,{readOutput:noOutput});
  assert.equal(result.companySecEvidence.state,'UNVERIFIED');
  assert.equal(result.companySecEvidence.stale,true);
  assert.equal(result.companySecEvidence.freshD1Verified,false);
  assert.equal(result.d1Writes,0);
 });
});
