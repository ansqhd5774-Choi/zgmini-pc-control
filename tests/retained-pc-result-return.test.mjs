import test from 'node:test';import assert from 'node:assert/strict';import{createHash}from'node:crypto';
import{prepareRetainedPcEvidence,deliverRetainedPcEvidence,retainedPcApiRoute}from'../tools/return-retained-pc-result.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
test('repository identity GET has no trailing slash while child resources retain one separator',()=>{
 assert.equal(retainedPcApiRoute(''),'repos/ansqhd5774-Choi/zgmini-pc-control');
 assert.equal(retainedPcApiRoute('issues/6549'),'repos/ansqhd5774-Choi/zgmini-pc-control/issues/6549');
});
function fixture(){
 const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-retained-fixture-20261210',operation:'writer-install-preimage-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40)};
 const issue={number:6549,title:'pc-job',body:JSON.stringify(request),user:{id:327938088,login:'ansqhd5774-Choi'}};
 const report={schema:'ZGMINI_PC_RESULT_V1',requestId:request.requestId,operation:request.operation,sourceRepository:request.sourceRepository,sourceBranch:'main',requestedSourceSha:request.sourceSha,jobId:'run-12345-1-seat-2',actualExecutionSha:'b'.repeat(40),status:'PASS',code:'WRITER_APPROVED_PREIMAGE_READONLY',operationalWrites:0,providerCalls:0,d1Writes:0,result:{files:[{path:'worker/a.mjs',state:'PRESENT',sha256:'c'.repeat(64)}],token:'DO_NOT_PUBLISH'}};
 return {issue,ledger:{payloadSha:hash(JSON.stringify(request)),report}};
}
test('retained delivery binds original request and preserves evidence without raw secret or replay',()=>{
 const f=fixture(),prepared=prepareRetainedPcEvidence(f);
 assert.equal(prepared.artifact.originalJobId,f.ledger.report.jobId);assert.equal(prepared.artifact.executionReplayed,false);
 assert.equal(prepared.artifact.report.result.files[0].sha256,'c'.repeat(64));assert.doesNotMatch(prepared.bytes.toString(),/DO_NOT_PUBLISH/);
 for(const mutate of [x=>x.ledger.payloadSha='0'.repeat(64),x=>x.issue.user.id=1,x=>x.ledger.report.requestedSourceSha='d'.repeat(40),x=>x.ledger.report.providerCalls=1]){
  const bad=structuredClone(f);mutate(bad);assert.throws(()=>prepareRetainedPcEvidence(bad));
 }
});
test('immutable result and exact comment are read back; repeated delivery never duplicates writes',async()=>{
 const p=prepareRetainedPcEvidence(fixture()),comments=[];let file=null,puts=0,posts=0;
 const api=async(route,method='GET',body)=>{
  if(route.startsWith('contents/')){
   if(method==='PUT'){puts++;const b=Buffer.from(body.content,'base64');file={type:'file',sha:createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex'),size:b.length};return file;}
   if(!file)throw Object.assign(Error('not found'),{status:404});return file;
  }
  if(route.includes('/comments?'))return comments;
  if(method==='POST'){posts++;const c={id:1,user:{id:327938088},body:body.body};comments.push(c);return c;}
  if(route==='issues/comments/1')return comments[0];throw Error('unexpected route');
 };
 assert.equal((await deliverRetainedPcEvidence(p,{api})).status,'DELIVERED');
 await deliverRetainedPcEvidence(p,{api});assert.equal(puts,1);assert.equal(posts,1);
 file.sha='0'.repeat(40);await assert.rejects(deliverRetainedPcEvidence(p,{api}),/RETAINED_RESULT_CONFLICT/);
});
