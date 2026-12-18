import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createOfficialResultReader as create} from '../tools/shared-ops-official-result-reader.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',revision='a'.repeat(40),issueNumber=123,requestId='12345678-1234-4234-8234-123456789abc';
const digest=(b,a='sha256')=>createHash(a).update(b).digest('hex');
function fixture({route='INDEPENDENT_A',size=10,status='COMPLETE',missing=false,origin=true,corrupt=false,completeness}={}){
 const grade=route==='INDEPENDENT_B'?'B':'A',body=JSON.stringify({requestId}),evidence={value:'x'.repeat(size),returnContract:{schema:'ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1',status}},eb=Buffer.from(JSON.stringify(evidence)),ref={sha256:digest(eb),bytes:eb.length};
 const receipt=Buffer.from(JSON.stringify({schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber,grade,bodyDigest:digest(body),status:grade==='B'?'SUCCEEDED':'PASS',actualExecutionSha:revision,maintenanceRequestId:requestId,operationEvidence:missing||size>6000?null:evidence,operationEvidenceRef:missing?null:ref}));
 const issue={number:issueNumber,title:grade==='B'?'pc-controller-update':'pc-independent-job',body,user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-independent'}]};
 const report={requestId:'pc-test-123',jobId:'run-123-1-seat-1',operation:'core-status',actualExecutionSha:revision,status:'PASS',returnContract:{status:'COMPLETE'}};
 const file=Buffer.from(JSON.stringify(route==='GENERAL_RETAINED'?{schema:'ZGMINI_RETAINED_PC_EVIDENCE_V1',issueNumber,originalRequestId:report.requestId,originalJobId:report.jobId,executionReplayed:false,report}:{schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,status:'SUCCEEDED',code:'OK'}));
 const count=Math.ceil(eb.length/4500),comments=Array.from({length:count},(_,i)=>{const chunk=eb.subarray(i*4500,(i+1)*4500);return {id:i+1,user:{id:327938088},body:'<!-- zgmini-operation-evidence:123:'+ref.sha256+':'+(i+1)+' -->\n```json\n'+JSON.stringify({schema:'ZGMINI_OPERATION_EVIDENCE_PART_V1',issueNumber,index:i+1,count,fullSha256:ref.sha256,chunkSha256:digest(chunk),encoding:'base64',data:chunk.toString('base64')})+'\n```'};});
 const calls=[];let reads=0;
 const reader=create({token:'fixture',repositories:[{name:repository,private:false}],authorities:{readProtectedReceipt:async()=>{reads++;return receipt;},verifyReceiptOrigin:async()=>origin,verifyRetainedOrigin:async()=>origin,verifyEvidenceOrigin:async()=>origin,verifyMaintenanceOrigin:async()=>origin,verifyMaintenanceEvidenceCompleteness:completeness,readPostcheck:async b=>({...b,authenticated:true,status:'FAIL',evidenceSha256:'e'.repeat(64)})},fetchImpl:async(url,opts)=>{assert.equal(opts.method,'GET');calls.push(url);const p=new URL(url).pathname;let data;if(p.endsWith('/comments'))data=comments;else if(p.endsWith('/issues/123'))data=issue;else if(p.includes('/contents/'))data={type:'file',path:p.split('/contents/')[1],encoding:'base64',content:file.toString('base64'),size:file.length,sha:corrupt?'d'.repeat(40):digest(Buffer.concat([Buffer.from('blob '+file.length+'\0'),file]),'sha1')};else data={id:1442936296,full_name:repository,private:false};return new Response(JSON.stringify(data));}});
 const input={route,issueNumber,receiptSha256:digest(receipt),revision,resultSha256:digest(file),repository,expectedSha256:digest(file),requestId:report.requestId,jobId:report.jobId,operation:report.operation};return {reader,input,calls,reads:()=>reads};
}
test('general retained',async()=>{const f=fixture({route:'GENERAL_RETAINED'});assert.equal((await f.reader.read(f.input)).evidenceStatus,'COMPLETE');});
test('A inline',async()=>{const f=fixture();assert.equal((await f.reader.read(f.input)).evidenceStatus,'COMPLETE');});
test('A paged incomplete',async()=>{const f=fixture({size:9000,status:'INCOMPLETE'});const x=await f.reader.read(f.input);assert.equal(x.executionStatus,'PASS');assert.equal(x.evidenceStatus,'INCOMPLETE');});
test('A missing evidence',async()=>{const f=fixture({missing:true});assert.equal((await f.reader.read(f.input)).evidenceStatus,'UNKNOWN');});
test('B postcheck separate',async()=>{const f=fixture({route:'INDEPENDENT_B'});const x=await f.reader.read(f.input);assert.equal(x.installationStatus,'SUCCEEDED');assert.equal(x.postcheckStatus,'FAIL');});
test('concurrent dedup and later refresh',async()=>{const f=fixture();const a=f.reader.read(f.input),b=f.reader.read({...f.input});assert.equal(a,b);await Promise.all([a,b]);assert.equal(f.reads(),1);await f.reader.read(f.input);assert.equal(f.reads(),2);});
test('rejected request not cached',async()=>{const f=fixture({origin:false});await assert.rejects(f.reader.read(f.input),/RECEIPT_ORIGIN/);await assert.rejects(f.reader.read(f.input),/RECEIPT_ORIGIN/);assert.equal(f.reads(),2);});
test('corrupt B file rejected',async()=>{const f=fixture({route:'INDEPENDENT_B',corrupt:true});await assert.rejects(f.reader.read(f.input),/MAINTENANCE_INTEGRITY/);});
test('unknown route rejected',()=>{const f=fixture();assert.throws(()=>f.reader.read({...f.input,route:'OTHER'}),/OFFICIAL_ROUTE/);});
test('missing authorities rejected',()=>assert.throws(()=>create(),/ORIGIN_VERIFIER_REQUIRED/));

test('B integrated authenticated completeness',async()=>{const f=fixture({route:'INDEPENDENT_B',completeness:async b=>({...b,authenticated:true,status:'COMPLETE'})});const x=await f.reader.read(f.input);assert.equal(x.evidenceStatus,'COMPLETE');assert.equal(x.executionStatus,'SUCCEEDED');assert.equal(x.postcheckStatus,'FAIL');});
test('B integrated missing completeness',async()=>{const f=fixture({route:'INDEPENDENT_B'});assert.equal((await f.reader.read(f.input)).evidenceStatus,'UNKNOWN');});
