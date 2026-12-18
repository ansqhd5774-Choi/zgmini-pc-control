import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createIndependentReceiptReader as create} from '../tools/shared-ops-independent-receipt-reader.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',sha='a'.repeat(40),digest=x=>createHash('sha256').update(x).digest('hex');
function fixture({grade='A',issuePatch={},receiptPatch={},origin=true,badHash=false,repoId=1442936296}={}){
 const body=JSON.stringify({requestId:'pc-test-123'});
 const issue={number:123,title:grade==='A'?'pc-independent-job':'pc-controller-update',body,user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-independent'}],...issuePatch};
 const receipt={schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:123,grade,bodyDigest:digest(body),status:grade==='A'?'PASS':'SUCCEEDED',actualExecutionSha:sha,maintenanceRequestId:'pc-test-123',...receiptPatch};
 const bytes=Buffer.from(JSON.stringify(receipt)),calls=[];
 const reader=create({token:'fixture',repositories:[{name:repository,private:false}],fetchImpl:async(url,opts)=>{calls.push(opts.method);return new Response(JSON.stringify(url.includes('/issues/')?issue:{id:repoId,full_name:repository,private:false}));},readProtectedReceipt:async x=>{assert.equal(x.filename,'independent-job-123.json');return bytes;},verifyOrigin:async()=>origin});
 return {reader,calls,input:{issueNumber:123,grade,expectedSha256:badHash?'b'.repeat(64):digest(bytes)}};
}
test('A verified receipt',async()=>{const f=fixture();assert.equal((await f.reader.read(f.input)).actualExecutionSha,sha);assert.deepEqual(f.calls,['GET','GET']);});
test('B verified receipt',async()=>{const f=fixture({grade:'B'});assert.equal((await f.reader.read(f.input)).maintenanceRequestId,'pc-test-123');});
for(const [name,opts,code] of [
 ['repository identity',{repoId:1},'RECEIPT_REPOSITORY'],
 ['owner mismatch',{issuePatch:{user:{id:1}}},'RECEIPT_ISSUE'],
 ['route mismatch',{issuePatch:{title:'pc-controller-update'}},'RECEIPT_ISSUE'],
 ['digest mismatch',{badHash:true},'RECEIPT_INTEGRITY'],
 ['body mismatch',{receiptPatch:{bodyDigest:'x'}},'RECEIPT_BINDING'],
 ['running receipt',{receiptPatch:{status:'RUNNING'}},'RECEIPT_BINDING'],
 ['resumable receipt',{receiptPatch:{resumeAllowed:true}},'RECEIPT_BINDING'],
 ['missing execution SHA',{receiptPatch:{actualExecutionSha:null}},'RECEIPT_EXECUTION_SHA'],
 ['maintenance mismatch',{grade:'B',receiptPatch:{maintenanceRequestId:'other'}},'RECEIPT_MAINTENANCE_ID'],
 ['origin rejected',{origin:false},'RECEIPT_ORIGIN']
])test(name,async()=>{const f=fixture(opts);await assert.rejects(f.reader.read(f.input),new RegExp(code));});
test('authority required',()=>assert.throws(()=>create(),/RECEIPT_AUTHORITY_REQUIRED/));
