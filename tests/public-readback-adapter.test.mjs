import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectPublicReadback as inspect} from '../controller/public-readback-adapter.mjs';
function fixture(id='score') {
 const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PUBLIC_READBACK_SPEC_V1',version:1,target:'consumption',fields:[{id,operator:'equal',required:true}]}));
 const approvedSource={sourceSha:'a'.repeat(40),path:'controller/specs/public-readback/consumption-v1.json',specSha256:createHash('sha256').update(bytes).digest('hex')};
 const body=JSON.stringify({status:'SUCCESS',asOfDate:'2026-12-17',domains:[{id:'consumption',score:42,secret:'PRIVATE_SECRET'}]});
 const calls=[];
 return {calls,args:{request:{...approvedSource,target:'consumption'},approvedSource,
 readApprovedBlob:async()=>{calls.push('blob');return bytes;},
 queryFixedCurrent:async(...args)=>{assert.equal(args.length,0);calls.push('d1');return {stored_at:123,body};},
 fetchFixedPublic:async(...args)=>{assert.equal(args.length,0);calls.push('api');return {httpStatus:200,body};}}};
}
test('adapter approved read order and safe output',async()=>{
 const {args,calls}=fixture();const r=await inspect(args);
 assert.equal(r.status,'PASS');assert.deepEqual(calls,['blob','d1','api']);
 assert.ok(!JSON.stringify(r).includes('PRIVATE_SECRET'));
});
test('adapter missing approval blocks all reads',async()=>{
 const {args,calls}=fixture();delete args.approvedSource;
 assert.equal((await inspect(args)).code,'SPEC_SOURCE_NOT_APPROVED');assert.deepEqual(calls,[]);
});
test('adapter unapproved field blocks data reads',async()=>{
 const {args,calls}=fixture('secret');
 assert.equal((await inspect(args)).code,'FIELD_NOT_APPROVED');assert.deepEqual(calls,['blob']);
});
test('adapter missing dependency blocks data reads',async()=>{
 const {args,calls}=fixture();delete args.fetchFixedPublic;
 assert.equal((await inspect(args)).code,'FIXED_READBACK_UNAVAILABLE');assert.deepEqual(calls,['blob']);
});
test('adapter D1 failure sanitized and stops',async()=>{
 const {args,calls}=fixture();args.queryFixedCurrent=async()=>{throw Error('PRIVATE_SECRET');};
 const r=await inspect(args);assert.equal(r.code,'D1_READ_UNVERIFIED');
 assert.deepEqual(calls,['blob']);assert.ok(!JSON.stringify(r).includes('PRIVATE_SECRET'));
});
test('adapter missing row stops API',async()=>{
 const {args,calls}=fixture();args.queryFixedCurrent=async()=>null;
 assert.equal((await inspect(args)).code,'D1_CURRENT_MISSING');assert.deepEqual(calls,['blob']);
});
test('adapter API failure sanitized',async()=>{
 const {args,calls}=fixture();args.fetchFixedPublic=async()=>{throw Error('PRIVATE_SECRET');};
 const r=await inspect(args);assert.equal(r.code,'API_UNAVAILABLE');
 assert.deepEqual(calls,['blob','d1']);assert.ok(!JSON.stringify(r).includes('PRIVATE_SECRET'));
});
test('adapter tampered spec blocks data reads',async()=>{
 const {args,calls}=fixture();args.readApprovedBlob=async()=>Buffer.from('{}');
 assert.equal((await inspect(args)).code,'SHA256_MISMATCH');assert.deepEqual(calls,[]);
});
