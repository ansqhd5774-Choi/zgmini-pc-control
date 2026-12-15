import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {inspectCorePublicationFailureReadonly} from '../controller/core-publication-failure-readonly.mjs';
import {validateRequest} from '../controller/common.mjs';

const source='993ec5723db37d51be8ad40b7688401fda2c707f';
const manifest='bc16f1dafcc7e3266359f7baf0448cd99e3089b2063049deea8f8badc858140c';
const cycleId='6050772a-424a-4f35-90f9-055e18704687';
const runId='695e145a-4fe7-4654-b8bb-aba0cc97200c';
const start='2026-12-14T09:20:07.591Z';
const writerAt='2026-12-14T09:35:57.464Z';
const end='2026-12-14T09:39:33.449Z';
const request={coreCycleId:cycleId,expectedNativeSourceSha:source};
const native={mode:'NATIVE',selectedDiffersFromActive:false,active:{status:'IDLE',verified:false},selected:{status:'VERIFIED',sourceSha:source,manifestSha256:manifest},
 completed:{status:'VERIFIED',lineageVerified:true,sourceSha:source,manifestSha256:manifest,
  coreCycleId:cycleId,nativeRunId:runId}};

function cycleRecord(){
 return {lane:'core',at:end,status:'PUBLICATION_NOT_VERIFIED',coreCycleId:cycleId,
  coreCycleStartedAt:start,coreCheckoutSourceSha:source,collectionStatus:'COMPLETE',
  collectionExit:0,publicationExit:1,
  coreReleaseExecution:{schema:'ZGMINI_CORE_RELEASE_EXECUTION_V1',nativeOriginVerified:true,
   runId,coreRelease:{source}},
  coreResultLineage:{status:'VERIFIED',coreCycleId:cycleId,
   collection:{coreCycleId:cycleId},
   writer:{coreCycleId:cycleId,source,at:writerAt,status:'VERIFIED_WITH_GAPS',mode:'PUBLISH'}},
  progressive:{enabled:true,earlyExit:1,auxiliaryStatus:'COMPLETE',
   finalSkipped:false,reason:'AUXILIARY_INPUTS_CHANGED',
   earlyWriterOutcome:{schema:'CORE_WRITER_CHILD_OUTCOME_V1',receiptState:'READY',
    processExitCode:1,processSignal:null,processError:null,receiptStatus:'VERIFIED_WITH_GAPS',
    receiptError:{reason:'LOCAL_PUBLICATION_FAILED'},coreCycleMatches:true,sourceMatches:true,
    failureCount:1,failures:[{id:'market-publication',reason:'D1_READBACK_FAILED'}],
    failuresTruncated:false,stdoutSha256:'c'.repeat(64)},
   finalWriterOutcome:{schema:'CORE_WRITER_CHILD_OUTCOME_V1',receiptState:'READY',
    processExitCode:1,processSignal:null,processError:null,receiptStatus:'VERIFIED_WITH_GAPS',
    receiptError:null,coreCycleMatches:true,sourceMatches:true,failureCount:1,
    failures:[{id:'market-publication',reason:'D1_READBACK_FAILED'}],
    failuresTruncated:false,stdoutSha256:'d'.repeat(64)},
   stageTiming:{totalMs:60000,earlyPublicationMs:20000,auxiliaryMs:10000,
    checkpointMs:1000,finalPublicationMs:29000}},
  stdout:'MUST_NOT_ESCAPE',stderr:'SECRET_TOKEN_DO_NOT_ESCAPE'};
}
function writerRecord(){
 return {coreCycleId:cycleId,at:writerAt,source,mode:'PUBLISH',status:'VERIFIED_WITH_GAPS',
  failures:[{id:'market-publication',reason:'D1_READBACK_FAILED',
   message:'SECRET_TOKEN_DO_NOT_ESCAPE'}],
  stdout:'SECRET_TOKEN_DO_NOT_ESCAPE'};
}
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'core-publication-'));
 const writerRoot=path.join(root,'pc-writer');fs.mkdirSync(writerRoot);
 const cycle=cycleRecord(),writer=writerRecord();
 const completed=JSON.parse(JSON.stringify(cycle));
 for(const [name,value] of [['local-cycle-last-run.json',cycle],
  ['local-core-completed-last-run.json',completed],['local-writer-last-run.json',writer]]){
  fs.writeFileSync(path.join(writerRoot,name),JSON.stringify(value));
 }
 return {root,writerRoot,cleanup:()=>fs.rmSync(root,{recursive:true,force:true})};
}
const policy={sourceRepository:'ansqhd5774-Choi/zgmini',
 operations:{'core-publication-failure-readonly':{grade:'A',resource:'light'}}};
function requestEnvelope(extra={}){
 return {schema:'ZGMINI_PC_JOB_V1',requestId:'pc-2258-publication-readonly-01',
  chatId:'chat-2258-publication-readonly',operation:'core-publication-failure-readonly',
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceBranch:'main',sourceSha:'2b65ad82bbbca82aea490c7844f91ab747e3c186',
  ...request,...extra};
}

test('registers an exact-cycle A/light operation and binds only the two approved fields',()=>{
 assert.equal(policy.operations['core-publication-failure-readonly'].grade,'A');
 assert.equal(policy.operations['core-publication-failure-readonly'].resource,'light');
 assert.equal(validateRequest(requestEnvelope(),policy).coreCycleId,cycleId);
 assert.throws(()=>validateRequest(requestEnvelope({arbitraryPath:'E:/secret'}),policy),
  error=>error.code==='REQUEST_FIELDS');
 assert.throws(()=>validateRequest(requestEnvelope({coreCycleId:'latest'}),policy),
  error=>error.code==='CORE_PUBLICATION_CYCLE_ID');
});

test('projects same-cycle publication stage and sanitized writer failure only',()=>{
 const f=fixture();
 try{
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.status,'PARTIAL');
  assert.equal(result.code,'CORE_PUBLICATION_FAILURE_STAGE_OBSERVED');
  assert.equal(result.sourceSha,source);
  assert.equal(result.manifestSha256,manifest);
  assert.equal(result.coreCycleId,cycleId);
  assert.equal(result.nativeRunId,runId);
  assert.equal(result.cycle.collectionExit,0);
  assert.equal(result.cycle.publicationExit,1);
  assert.equal(result.progressive.reason,'AUXILIARY_INPUTS_CHANGED');
  assert.equal(result.progressive.earlyWriterOutcome.bound,true);
  assert.equal(result.progressive.earlyWriterOutcome.processExitCode,1);
  assert.equal(result.progressive.earlyWriterOutcome.receiptStatus,'VERIFIED_WITH_GAPS');
  assert.equal(result.progressive.earlyWriterOutcome.failures[0].code,'D1_READBACK_FAILED');
  assert.equal(result.progressive.finalWriterOutcome.bound,true);
  assert.equal(result.progressive.finalWriterOutcome.stdoutSha256,'d'.repeat(64));
  assert.equal(result.writer.failures[0].id,'market-publication');
  assert.equal(result.writer.failures[0].code,'D1_READBACK_FAILED');
  assert.equal(result.providerCalls,0);
  assert.equal(result.d1Writes,0);
  assert.equal(result.operationalWrites,0);
  assert.equal(result.sqliteOpened,false);
  assert.equal(JSON.stringify(result).includes('SECRET_TOKEN_DO_NOT_ESCAPE'),false);
  assert.equal(JSON.stringify(result).includes('MUST_NOT_ESCAPE'),false);
 }finally{f.cleanup();}
});

test('rejects stale cycle and selected Native source or manifest mismatch',()=>{
 const f=fixture();
 try{
  assert.equal(inspectCorePublicationFailureReadonly(f.root,{
   request:{...request,coreCycleId:'6050772a-424a-4f35-90f9-055e18704688'},nativeCore:native
  }).status,'STATE_UNKNOWN');
  const sourceMismatch=inspectCorePublicationFailureReadonly(f.root,{
   request:{...request,expectedNativeSourceSha:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'},nativeCore:native
  });
  assert.equal(sourceMismatch.code,'CORE_PUBLICATION_NATIVE_IDENTITY_MISMATCH');
  assert.equal(sourceMismatch.bindingEvidence.native.selectedSourceMatchesExpected,false);
  assert.deepEqual(Object.values(sourceMismatch.bindingEvidence.native).filter(v=>typeof v!=='boolean'),[]);
  assert.equal(JSON.stringify(sourceMismatch).includes(source),false);
  assert.equal(JSON.stringify(sourceMismatch).includes(runId),false);
  const manifestMismatch=inspectCorePublicationFailureReadonly(f.root,{
   request,nativeCore:{...native,selected:{...native.selected,manifestSha256:'a'.repeat(64)}}
  });
  assert.equal(manifestMismatch.code,'CORE_PUBLICATION_NATIVE_IDENTITY_MISMATCH');
  assert.equal(manifestMismatch.bindingEvidence.native.selectedManifestShaValid,true);
  assert.equal(manifestMismatch.bindingEvidence.native.completedManifestMatchesSelected,false);
 }finally{f.cleanup();}
});

test('cycle binding mismatch exposes only per-field booleans and no receipt values',()=>{
 const f=fixture();
 try{
  const c=JSON.parse(fs.readFileSync(path.join(f.writerRoot,'local-cycle-last-run.json'),'utf8'));
  c.coreReleaseExecution.coreRelease.source='a'.repeat(40);
  fs.writeFileSync(path.join(f.writerRoot,'local-cycle-last-run.json'),JSON.stringify(c));
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.code,'CORE_PUBLICATION_CYCLE_BINDING_MISMATCH');
  assert.equal(result.bindingEvidence.cycle.releaseSourceMatches,false);
  assert.equal(result.bindingEvidence.completed.releaseSourceMatches,true);
  assert.equal(result.bindingEvidence.cycle.cycleIdMatches,true);
  assert.deepEqual(Object.values(result.bindingEvidence.cycle).filter(v=>typeof v!=='boolean'),[]);
  assert.equal(JSON.stringify(result).includes(source),false);
  assert.equal(JSON.stringify(result).includes(runId),false);
 }finally{f.cleanup();}
});
test('missing, corrupt and oversized completed-Core receipts fail closed',()=>{
 const f=fixture();
 try{
  fs.unlinkSync(path.join(f.writerRoot,'local-core-completed-last-run.json'));
  assert.equal(inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native}).status,'STATE_UNKNOWN');
 }finally{f.cleanup();}
 const g=fixture();
 try{
  fs.writeFileSync(path.join(g.writerRoot,'local-cycle-last-run.json'),'{bad');
  assert.equal(inspectCorePublicationFailureReadonly(g.root,{request,nativeCore:native}).code,
   'CORE_PUBLICATION_INVALID_JSON');
 }finally{g.cleanup();}
 const h=fixture();
 try{
  fs.writeFileSync(path.join(h.writerRoot,'local-core-completed-last-run.json'),' '.repeat(8*1024*1024+1));
  assert.equal(inspectCorePublicationFailureReadonly(h.root,{request,nativeCore:native}).code,
   'CORE_PUBLICATION_SIZE_INVALID');
 }finally{h.cleanup();}
});

test('missing, corrupt and oversized latest Writer files fall back only to a bound Core child outcome',()=>{
 for(const write of [
  (root)=>fs.unlinkSync(path.join(root,'local-writer-last-run.json')),
  (root)=>fs.writeFileSync(path.join(root,'local-writer-last-run.json'),'{bad'),
  (root)=>fs.writeFileSync(path.join(root,'local-writer-last-run.json'),' '.repeat(8*1024*1024+1)),
 ]){
  const f=fixture();
  try{
   write(f.writerRoot);
   const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
   assert.equal(result.status,'PARTIAL');
   assert.equal(result.writer.receipt.source,'COMPLETED_CORE_CHILD_OUTCOME');
   assert.equal(result.writer.failures[0].code,'D1_READBACK_FAILED');
  }finally{f.cleanup();}
 }
});

test('rejects symlinked fixed receipt and malformed progressive receipt',()=>{
 const f=fixture();
 try{
  const writer=path.join(f.writerRoot,'local-writer-last-run.json');
  const target=path.join(f.writerRoot,'writer-target.json');
  fs.renameSync(writer,target);
  try{fs.symlinkSync(target,writer);}
  catch(error){if(['EPERM','EACCES','ENOTSUP'].includes(error.code))return;throw error;}
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.status,'PARTIAL');
  assert.equal(result.writer.receipt.source,'COMPLETED_CORE_CHILD_OUTCOME');
 }finally{f.cleanup();}
 const g=fixture();
 try{
  const p=path.join(g.writerRoot,'local-cycle-last-run.json');
  const value=cycleRecord();value.progressive.reason='DO_NOT_TRUST_RAW';
  fs.writeFileSync(p,JSON.stringify(value));
  assert.equal(inspectCorePublicationFailureReadonly(g.root,{request,nativeCore:native}).code,
   'CORE_PUBLICATION_PROGRESSIVE_RECEIPT_INCOMPLETE');
 }finally{g.cleanup();}
});

test('unknown failure tokens are hashed and never returned verbatim',()=>{
 const f=fixture();
 try{
  const p=path.join(f.writerRoot,'local-writer-last-run.json');
  const w=writerRecord();w.failures=[{id:'publication-early-writer:earnings-r5',reason:'private response body with token SECRET_PRIVATE_VALUE'}];
  fs.writeFileSync(p,JSON.stringify(w));
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.writer.failures[0].id,'publication-early-writer:earnings-r5');
  assert.equal(result.writer.failures[0].code,'UNCLASSIFIED_FAILURE');
  assert.match(result.writer.failures[0].failureReasonSha256,/^[a-f0-9]{64}$/);
  assert.equal(JSON.stringify(result).includes('private response body'),false);
  assert.equal(JSON.stringify(result).includes('SECRET_PRIVATE_VALUE'),false);
 }finally{f.cleanup();}
});

test('accepts the exact #7488 nine-key request body under the scoped request contract',()=>{
 const exactRequest={
  schema:'ZGMINI_PC_JOB_V1',
  requestId:'pc-7367-request-shape-20261215-01',
  chatId:'chat-1883-7367-request-shape-regression-20261215',
  operation:'core-publication-failure-readonly',
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceBranch:'main',
  sourceSha:'1dad228a01dffbf7a6596641e6737ef2e56c68cf',
  coreCycleId:'79873962-86d9-4be1-8902-60454bbe70ec',
  expectedNativeSourceSha:'9a6552ce38157fdbf55ef7b893b33f05df23e9ec',
 };
 assert.equal(Object.keys(exactRequest).length,9);
 assert.equal(validateRequest(exactRequest,policy),exactRequest);
});


test('unbound early Writer outcomes expose no failure detail',()=>{
 const f=fixture();
 try{
  const p=path.join(f.writerRoot,'local-cycle-last-run.json');
  const c=cycleRecord();
  c.progressive.earlyWriterOutcome.sourceMatches=false;
  fs.writeFileSync(p,JSON.stringify(c));
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.progressive.earlyWriterOutcome.bound,false);
  assert.deepEqual(result.progressive.earlyWriterOutcome.failures,[]);
  assert.equal(result.progressive.earlyWriterOutcome.failureCount,null);
  assert.equal(result.progressive.finalWriterOutcome.bound,true);
 }finally{f.cleanup();}
});

test('malformed Writer child outcomes remain incomplete and cannot leak untrusted fields',()=>{
 const f=fixture();
 try{
  const p=path.join(f.writerRoot,'local-cycle-last-run.json');
  const c=cycleRecord();
  c.progressive.earlyWriterOutcome={schema:'CORE_WRITER_CHILD_OUTCOME_V1',
   receiptState:'READY',coreCycleMatches:true,sourceMatches:true,
   failures:[{id:'market-publication',reason:'PRIVATE_SECRET_TEXT',message:'DO_NOT_RETURN'}],
   message:'DO_NOT_RETURN'};
  fs.writeFileSync(p,JSON.stringify(c));
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.progressive.earlyWriterOutcome.bound,true);
  assert.equal(result.progressive.earlyWriterOutcome.failures[0].code,'UNCLASSIFIED_FAILURE');
  assert.equal(JSON.stringify(result).includes('DO_NOT_RETURN'),false);
  assert.equal(JSON.stringify(result).includes('PRIVATE_SECRET_TEXT'),false);
 }finally{f.cleanup();}
});

test('a later Korea lane does not invalidate the matching completed Core receipt',()=>{
 const f=fixture();
 try{
  const korea={lane:'korea',at:'2026-12-15T05:40:00.000Z',status:'COMPLETE',
   collectionExit:0,publicationExit:0,stdout:'KOREA_LANE_PRIVATE'};
  fs.writeFileSync(path.join(f.writerRoot,'local-cycle-last-run.json'),JSON.stringify(korea));
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.status,'PARTIAL');
  assert.equal(result.code,'CORE_PUBLICATION_FAILURE_STAGE_OBSERVED');
  assert.equal(result.latestLane,'korea');
  assert.equal(result.coreCycleId,cycleId);
  assert.equal(result.cycle.publicationExit,1);
  assert.equal(result.writer.receipt.source,'LATEST_WRITER_RECEIPT');
  assert.equal(result.operationalWrites,0);
  assert.equal(JSON.stringify(result).includes('KOREA_LANE_PRIVATE'),false);
 }finally{f.cleanup();}
});

test('a Korea lane with a non-Core latest Writer uses the completed Core child outcome',()=>{
 const f=fixture();
 try{
  fs.writeFileSync(path.join(f.writerRoot,'local-cycle-last-run.json'),
   JSON.stringify({lane:'korea',at:'2026-12-15T05:40:00.000Z',status:'COMPLETE'}));
  fs.writeFileSync(path.join(f.writerRoot,'local-writer-last-run.json'),
   JSON.stringify({lane:'korea',at:'2026-12-15T05:40:01.000Z',source:'b'.repeat(40),
    mode:'PUBLISH',status:'VERIFIED',failures:[]}));
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.status,'PARTIAL');
  assert.equal(result.latestLane,'korea');
  assert.equal(result.writer.status,'VERIFIED_WITH_GAPS');
  assert.equal(result.writer.receipt.source,'COMPLETED_CORE_CHILD_OUTCOME');
  assert.equal(result.writer.failures[0].code,'D1_READBACK_FAILED');
 }finally{f.cleanup();}
});

test('a mismatched completed Core receipt still fails closed after a non-Core latest lane',()=>{
 const f=fixture();
 try{
  fs.writeFileSync(path.join(f.writerRoot,'local-cycle-last-run.json'),
   JSON.stringify({lane:'korea',at:'2026-12-15T05:40:00.000Z',status:'COMPLETE'}));
  const done=cycleRecord();done.coreCycleId='6050772a-424a-4f35-90f9-055e18704688';
  fs.writeFileSync(path.join(f.writerRoot,'local-core-completed-last-run.json'),JSON.stringify(done));
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.code,'CORE_PUBLICATION_CYCLE_BINDING_MISMATCH');
  assert.equal(result.bindingEvidence.completed.cycleIdMatches,false);
 }finally{f.cleanup();}
});

test('missing or unsupported latest lane remains STATE_UNKNOWN',()=>{
 for(const mutate of [record=>{delete record.lane;},record=>{record.lane='unknown';}]){
  const f=fixture();
  try{
   const c=cycleRecord();mutate(c);
   fs.writeFileSync(path.join(f.writerRoot,'local-cycle-last-run.json'),JSON.stringify(c));
   const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
   assert.equal(result.status,'STATE_UNKNOWN');
   assert.equal(result.code,'CORE_PUBLICATION_LATEST_LANE_UNKNOWN');
  }finally{f.cleanup();}
 }
});

test('a non-Core latest lane without a bound completed Writer child outcome fails closed',()=>{
 const f=fixture();
 try{
  fs.writeFileSync(path.join(f.writerRoot,'local-cycle-last-run.json'),
   JSON.stringify({lane:'korea',at:'2026-12-15T05:40:00.000Z',status:'COMPLETE'}));
  const done=cycleRecord();done.progressive.finalWriterOutcome.sourceMatches=false;
  done.progressive.earlyWriterOutcome.sourceMatches=false;
  fs.writeFileSync(path.join(f.writerRoot,'local-core-completed-last-run.json'),JSON.stringify(done));
  fs.writeFileSync(path.join(f.writerRoot,'local-writer-last-run.json'),
   JSON.stringify({lane:'korea',source:'b'.repeat(40),at:'2026-12-15T05:40:01.000Z',
    status:'VERIFIED',mode:'PUBLISH'}));
  const result=inspectCorePublicationFailureReadonly(f.root,{request,nativeCore:native});
  assert.equal(result.status,'STATE_UNKNOWN');
  assert.equal(result.code,'WRITER_RECEIPT_NOT_CORE_BOUND');
 }finally{f.cleanup();}
});
