import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { loadPublicReadbackSpec as load } from '../controller/public-readback-spec-loader.mjs';

function fixture() {
  const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PUBLIC_READBACK_SPEC_V1',version:1,target:'consumption',fields:[{id:'score',operator:'equal',required:true}]}));
  const request={target:'consumption',sourceSha:'a'.repeat(40),path:'controller/specs/public-readback/consumption-v1.json',specSha256:createHash('sha256').update(bytes).digest('hex')};
  let calls=0;
  return {request,approvedSource:{...request},readApprovedBlob:async args=>{
    calls++;assert.deepEqual(args,{sourceSha:request.sourceSha,path:request.path,maxBytes:16384});return bytes;
  },calls:()=>calls};
}
test('approved immutable source',async()=>{const x=fixture();const r=await load(x);assert.equal(r.ok,true);assert.equal(r.sha256,x.request.specSha256);assert.equal(x.calls(),1);});
for(const [name,mutate,code] of [
  ['path traversal',x=>x.request.path='../private.json','SPEC_PATH_NOT_ALLOWED'],
  ['absolute path',x=>x.request.path='/private.json','SPEC_PATH_NOT_ALLOWED'],
  ['unknown target',x=>x.request.target='constructor','INVALID_SPEC_REQUEST'],
  ['invalid source',x=>x.request.sourceSha='HEAD','INVALID_SPEC_REQUEST'],
  ['unapproved source',x=>x.approvedSource.sourceSha='b'.repeat(40),'SPEC_SOURCE_NOT_APPROVED'],
  ['unapproved digest',x=>x.approvedSource.specSha256='b'.repeat(64),'SPEC_SOURCE_NOT_APPROVED'],
  ['missing approval',x=>delete x.approvedSource,'SPEC_SOURCE_NOT_APPROVED'],
  ['missing reader',x=>delete x.readApprovedBlob,'SPEC_READER_UNAVAILABLE'],
]) test(name,async()=>{const x=fixture();mutate(x);assert.equal((await load(x)).code,code);assert.equal(x.calls(),0);});
test('reader failure is sanitized',async()=>{const x=fixture();x.readApprovedBlob=async()=>{throw new Error('private detail')};assert.deepEqual(await load(x),{ok:false,code:'SPEC_READ_FAILED'});});
test('tampered bytes',async()=>{const x=fixture();x.readApprovedBlob=async()=>Buffer.from('{}');assert.equal((await load(x)).code,'SHA256_MISMATCH');});
test('oversized bytes',async()=>{const x=fixture();x.readApprovedBlob=async()=>Buffer.alloc(16385);assert.equal((await load(x)).code,'SPEC_TOO_LARGE');});
test('wrong target in approved bytes',async()=>{const x=fixture();const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PUBLIC_READBACK_SPEC_V1',version:1,target:'employment',fields:[{id:'score',operator:'equal',required:true}]}));x.request.specSha256=x.approvedSource.specSha256=createHash('sha256').update(bytes).digest('hex');x.readApprovedBlob=async()=>bytes;assert.equal((await load(x)).code,'SPEC_TARGET_MISMATCH');});
