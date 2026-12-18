import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGeneralPagedResultReader as create} from '../tools/shared-ops-general-paged-result-reader.mjs';
import {createOfficialResultReader} from '../tools/shared-ops-official-result-reader.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',revision='a'.repeat(40),jobId='run-123-1-seat-1',requestId='pc-test-123',operation='core-status',base='results/123-1-seat-1';
const digest=(b,a='sha256')=>createHash(a).update(b).digest('hex');
function fixture({mutate=()=>{},reportPatch={},origin=true,maxBytes,missing=false,badBlob=false,badEnvelope=false,integrated=false,noAuthority=false}={}){
 const report={schema:'ZGMINI_PC_RESULT_V1',jobId,requestId,operation,actualExecutionSha:revision,status:'PASS',returnContract:{status:'COMPLETE'},result:'x'.repeat(5000),...reportPatch};
 const bytes=Buffer.from(JSON.stringify(report)),expectedSha256=digest(bytes),count=Math.ceil(bytes.length/1000);
 const envelope={...report,result:undefined,reportTransfer:{status:'PAGED',fullSha256:expectedSha256,fullBytes:bytes.length,partCount:count,pathPattern:base+'.part-<0001..'+String(count).padStart(4,'0')+'>.json'}};
 const parts=Array.from({length:count},(_,i)=>{const chunk=bytes.subarray(i*1000,(i+1)*1000);return {schema:'ZGMINI_REPORT_PART_V1',jobId,index:i+1,count,fullSha256:expectedSha256,chunkSha256:digest(chunk),encoding:'base64',data:chunk.toString('base64')};});
 mutate(envelope,parts);const files=new Map([[base+'.json',Buffer.from(JSON.stringify(envelope))],...parts.map((p,i)=>[base+'.part-'+String(i+1).padStart(4,'0')+'.json',Buffer.from(JSON.stringify(p))])]);if(missing)files.delete(base+'.part-0002.json');
 const calls=[],reader=(integrated?createOfficialResultReader:create)({authorities:{verifyRetainedOrigin:async()=>false,readProtectedReceipt:async()=>{throw Error('UNEXPECTED_FALLBACK');},verifyReceiptOrigin:async()=>false,verifyEvidenceOrigin:async()=>false,verifyMaintenanceOrigin:async()=>false,...(noAuthority?{}:{verifyGeneralPagedOrigin:async()=>origin})},token:'fixture',repositories:[{name:repository,private:false}],verifyOrigin:async()=>origin,maxBytes,fetchImpl:async(url,opts)=>{assert.equal(opts.method,'GET');const u=new URL(url);assert.equal(u.searchParams.get('ref'),revision);const path=u.pathname.split('/contents/')[1];calls.push(path);const b=files.get(path);if(!b)return new Response('{}',{status:404});return new Response(JSON.stringify({type:'file',path,encoding:'base64',content:b.toString('base64'),size:b.length,sha:badBlob?'b'.repeat(40):digest(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1')}));}});
 return {reader,calls,report,input:{route:'GENERAL_PAGED',repository,revision,issueNumber:123,requestId,jobId,operation,expectedSha256,envelopeSha256:badEnvelope?'c'.repeat(64):digest(files.get(base+'.json'))}};
}
test('complete pinned assembly',async()=>{const f=fixture();const x=await f.reader.read(f.input);assert.deepEqual(x.report,f.report);assert.equal(x.evidenceStatus,'COMPLETE');assert.equal(f.calls.length,7);});
test('failed execution preserved',async()=>{const f=fixture({reportPatch:{status:'FAIL',returnContract:{status:'INCOMPLETE'}}});const x=await f.reader.read(f.input);assert.equal(x.report.status,'FAIL');assert.equal(x.evidenceStatus,'INCOMPLETE');});
for(const [name,opts,code] of [
 ['missing part',{missing:true},'GITHUB_HTTP_404'],
 ['blob mismatch',{badBlob:true},'GENERAL_PAGED_BLOB'],
 ['envelope hash mismatch',{badEnvelope:true},'GENERAL_PAGED_ENVELOPE_HASH'],
 ['wrong path',{mutate:e=>e.reportTransfer.pathPattern='other'},'GENERAL_PAGED_PATH'],
 ['wrong index',{mutate:(e,p)=>p[0].index=2},'REPORT_PART_INVALID'],
 ['chunk hash mismatch',{mutate:(e,p)=>p[0].chunkSha256='0'.repeat(64)},'REPORT_PART_HASH'],
 ['full hash mismatch',{mutate:(e,p)=>{const b=Buffer.from(p[0].data,'base64');b[100]^=1;p[0].data=b.toString('base64');p[0].chunkSha256=digest(b);}},'REPORT_PARTS_HASH'],
 ['status mismatch',{mutate:e=>e.status='FAIL'},'GENERAL_PAGED_BINDING'],
 ['part count limit',{mutate:e=>e.reportTransfer.partCount=1025},'GENERAL_PAGED_ENVELOPE'],
 ['size limit',{maxBytes:100},'GENERAL_PAGED_ENVELOPE'],
 ['origin denied',{origin:false},'GENERAL_PAGED_ORIGIN']
])test(name,async()=>{const f=fixture(opts);await assert.rejects(f.reader.read(f.input),new RegExp(code));if(!opts.origin&&opts.origin===false)assert.equal(f.calls.length,0);});
test('authority required',()=>assert.throws(()=>create(),/GENERAL_PAGED_AUTHORITY_REQUIRED/));

test('integrated GENERAL_PAGED complete',async()=>{const f=fixture({integrated:true});const x=await f.reader.read(f.input);assert.equal(x.route,'GENERAL_PAGED');assert.equal(x.transferStatus,'VERIFIED');assert.equal(x.executionStatus,'PASS');assert.equal(x.evidenceStatus,'COMPLETE');assert.deepEqual(x.details,f.report);});
test('integrated GENERAL_PAGED incomplete failure',async()=>{const f=fixture({integrated:true,reportPatch:{status:'FAIL',returnContract:{status:'INCOMPLETE'}}});const x=await f.reader.read(f.input);assert.equal(x.executionStatus,'FAIL');assert.equal(x.evidenceStatus,'INCOMPLETE');});
test('integrated GENERAL_PAGED no fallback',async()=>{const f=fixture({integrated:true,missing:true});await assert.rejects(f.reader.read(f.input),/GITHUB_HTTP_404/);});
test('integrated GENERAL_PAGED missing authority',async()=>{const f=fixture({integrated:true,noAuthority:true});await assert.rejects(f.reader.read(f.input),/GENERAL_PAGED_AUTHORITY_REQUIRED/);assert.equal(f.calls.length,0);});
