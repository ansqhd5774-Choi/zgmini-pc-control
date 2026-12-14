import test from 'node:test';
import assert from 'node:assert/strict';
import {projectCompanySecEvidence as project} from './company-sec-evidence-projection.mjs';
const writer={source:'a'.repeat(40),at:'2026-12-12T10:00:00Z',mode:'PUBLISH',status:'VERIFIED'};
test('missing and malformed evidence are explicit',()=>{
 assert.equal(project(writer).state,'NOT_RECORDED');
 assert.equal(project({...writer,companySecRetained:[]}).state,'INVALID');
});
test('saved sweep is never global or fresh D1 proof',()=>{
 const p=project({...writer,companySecRetained:{status:'SWEEP_COMPLETE',eligible:20,processed:20,remainingInSweep:0,results:[{publication:{status:'VERIFIED'}}]},companyDirectory:{status:'VERIFIED',d1Writes:1}});
 assert.equal(p.state,'RECORDED_NOT_FRESHNESS_VERIFIED');
 assert.equal(p.globalCoverageVerified,false);
 assert.equal(p.freshD1Verified,false);
 assert.equal(p.histogram.VERIFIED,1);
 assert.equal(p.directory.d1Writes,1);
});
test('partial and unknown writes remain unknown',()=>{
 const p=project({...writer,companySecRetained:{status:'PARTIAL',d1Writes:null,confirmedWrites:2,blocked:[{key:'private'}],results:[{publication:{status:'REMOTE_READ_UNVERIFIED'}}]}});
 assert.equal(p.d1Writes,null);
 assert.equal(p.confirmedWrites,2);
 assert.equal(p.blockedCount,1);
 assert.equal(p.histogram.REMOTE_READ_UNVERIFIED,1);
 assert.ok(!JSON.stringify(p).includes('private'));
});
test('bounded results and cursor redaction',()=>{
 const p=project({...writer,companySecRetained:{eligible:-1,results:Array(21).fill({}),rotation:{nextGroup:'normal',cursors:{normal:'private-cursor',pending:null}}}});
 assert.equal(p.histogram,null);
 assert.equal(p.eligible,null);
 assert.equal(p.rotation.cursorPresent.normal,true);
 assert.ok(!JSON.stringify(p).includes('private-cursor'));
});
test('invalid source or dry run cannot be recorded publish evidence',()=>{
 for(const w of [{...writer,source:'bad'},{...writer,mode:'DRY_RUN'},{...writer,at:'bad'}]){
  assert.equal(project({...w,companySecRetained:{}}).state,'UNVERIFIED');
 }
});

test('expected source mismatch invalidates saved publication evidence',()=>{
 const p=project({...writer,expectedSource:'b'.repeat(40),companySecRetained:{status:'SWEEP_COMPLETE'}});
 assert.equal(p.sourceMatch,false);
 assert.equal(p.state,'UNVERIFIED');
});
test('expected native run mismatch invalidates saved publication evidence',()=>{
 const p=project({...writer,nativeRunId:'native-run-1234',expectedNativeRunId:'native-run-5678',companySecRetained:{status:'SWEEP_COMPLETE'}});
 assert.equal(p.runMatch,false);
 assert.equal(p.state,'UNVERIFIED');
});
test('stale saved evidence cannot be considered current',()=>{
 const p=project({...writer,observedAt:'2026-12-14T10:00:01Z',companySecRetained:{status:'SWEEP_COMPLETE'}});
 assert.equal(p.stale,true);
 assert.equal(p.state,'UNVERIFIED');
});
test('matching run and source remain saved evidence only',()=>{
 const p=project({...writer,expectedSource:writer.source,nativeRunId:'native-run-1234',expectedNativeRunId:'native-run-1234',observedAt:'2026-12-12T10:00:00Z',companySecRetained:{status:'SWEEP_COMPLETE'}});
 assert.equal(p.sourceMatch,true);
 assert.equal(p.runMatch,true);
 assert.equal(p.stale,false);
 assert.equal(p.state,'RECORDED_NOT_FRESHNESS_VERIFIED');
 assert.equal(p.freshD1Verified,false);
});

test('SEC evidence includes safe cycle binding and bounded publication failures',()=>{
 const cycle='6050772a-424a-4f35-90f9-055e18704687';
 const native='695e145a-4fe7-4654-b8bb-aba0cc97200c';
 const secret='raw-error-message-must-not-leak';
 const result=project({...writer,coreCycleId:cycle,nativeRunId:native,
  failures:[{id:'company-sec-retained',reason:'PUBLICATION_FAILED',message:secret}],
  companySecRetained:{status:'BATCH_COMPLETE',results:[
   {securityKey:'NYSE|IONQ',publication:{status:'VERIFIED',d1Writes:1,providerCalls:0}}
  ]}});
 assert.equal(result.coreCycleId,cycle);
 assert.equal(result.nativeRunId,native);
 assert.equal(result.failures[0].stage,'company-sec-retained');
 assert.equal(result.failures[0].reason,'PUBLICATION_FAILED');
 assert.equal(result.resultDetails[0].publicationStatus,'VERIFIED');
 assert.equal(result.resultDetails[0].d1Writes,1);
 assert.ok(!JSON.stringify(result).includes(secret));
});
