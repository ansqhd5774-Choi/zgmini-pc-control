import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createMaintenanceResultReader as create} from '../tools/shared-ops-maintenance-result-reader.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',requestId='12345678-1234-4234-8234-123456789abc',revision='a'.repeat(40),receiptSha256='b'.repeat(64);
const digest=(b,a='sha256')=>createHash(a).update(b).digest('hex');
function fixture({receiptPatch={},resultPatch={},origin=true,badHash=false,badBlob=false,continuation=false,postcheck,completeness}={}){
 const receipt={grade:'B',issueNumber:123,evidenceSha256:receiptSha256,maintenanceRequestId:requestId,status:'SUCCEEDED',...receiptPatch};
 const result={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,status:'SUCCEEDED',code:'OK',actualControllerSha:revision,...resultPatch};
 const bytes=Buffer.from(JSON.stringify(result)),resultSha256=badHash?'c'.repeat(64):digest(bytes),calls=[];
 const reader=create({token:'fixture',repositories:[{name:repository,private:false}],receiptReader:{read:async()=>receipt},verifyResultOrigin:async()=>origin,verifyEvidenceCompleteness:completeness,readPostcheck:postcheck?async()=>({...postcheck,requestId,resultSha256}):undefined,fetchImpl:async(url,opts)=>{calls.push(url);assert.equal(opts.method,'GET');return new Response(JSON.stringify({type:'file',path:'results/maintenance-'+requestId+(continuation?'-continuation-1':'')+'.json',encoding:'base64',content:bytes.toString('base64'),size:bytes.length,sha:badBlob?'d'.repeat(40):digest(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1')}));}});
 return {reader,calls,input:{issueNumber:123,receiptSha256,revision,resultSha256,continuation}};
}
test('success without postcheck',async()=>{const f=fixture();const x=await f.reader.read(f.input);assert.equal(x.installationStatus,'SUCCEEDED');assert.equal(x.postcheckStatus,'UNKNOWN');assert.equal(new URL(f.calls[0]).searchParams.get('ref'),revision);});
test('continuation path',async()=>{const f=fixture({continuation:true});await f.reader.read(f.input);assert.match(f.calls[0],/continuation-1\.json/);});
test('authenticated postcheck failure stays separate',async()=>{const f=fixture({postcheck:{authenticated:true,status:'FAIL',evidenceSha256:'e'.repeat(64)}});const x=await f.reader.read(f.input);assert.equal(x.installationStatus,'SUCCEEDED');assert.equal(x.postcheckStatus,'FAIL');});
test('unauthenticated postcheck ignored',async()=>{const f=fixture({postcheck:{authenticated:false,status:'PASS',evidenceSha256:'e'.repeat(64)}});assert.equal((await f.reader.read(f.input)).postcheckStatus,'UNKNOWN');});
test('status disagreement',async()=>{const f=fixture({resultPatch:{status:'FAILED'}});assert.equal((await f.reader.read(f.input)).installationStatus,'UNKNOWN');});
for(const [name,opts,code] of [['wrong receipt',{receiptPatch:{grade:'A'}},'MAINTENANCE_RECEIPT'],['wrong request',{resultPatch:{requestId:'other'}},'MAINTENANCE_BINDING'],['wrong schema',{resultPatch:{schema:'other'}},'MAINTENANCE_BINDING'],['digest mismatch',{badHash:true},'MAINTENANCE_INTEGRITY'],['blob mismatch',{badBlob:true},'MAINTENANCE_INTEGRITY'],['origin rejected',{origin:false},'MAINTENANCE_ORIGIN']])test(name,async()=>{const f=fixture(opts);await assert.rejects(f.reader.read(f.input),new RegExp(code));});
test('authority required',()=>assert.throws(()=>create(),/MAINTENANCE_AUTHORITY_REQUIRED/));

test('B absent completeness stays unknown',async()=>{const f=fixture();assert.equal((await f.reader.read(f.input)).evidenceStatus,'UNKNOWN');});
for(const status of ['COMPLETE','INCOMPLETE'])test('B authenticated completeness '+status,async()=>{const f=fixture({completeness:async b=>({...b,authenticated:true,status})});assert.equal((await f.reader.read(f.input)).evidenceStatus,status);});
test('B wrong digest cannot prove completeness',async()=>{const f=fixture({completeness:async b=>({...b,resultSha256:'0'.repeat(64),authenticated:true,status:'COMPLETE'})});assert.equal((await f.reader.read(f.input)).evidenceStatus,'UNKNOWN');});
test('B completeness error preserves original',async()=>{const f=fixture({completeness:async()=>{throw Error('unavailable');}});const x=await f.reader.read(f.input);assert.equal(x.evidenceStatus,'UNKNOWN');assert.equal(x.resultStatus,'SUCCEEDED');});
test('B conflicting status is incomplete',async()=>{const f=fixture({resultPatch:{status:'FAILED'},completeness:async b=>({...b,authenticated:true,status:'COMPLETE'})});assert.equal((await f.reader.read(f.input)).evidenceStatus,'INCOMPLETE');});
