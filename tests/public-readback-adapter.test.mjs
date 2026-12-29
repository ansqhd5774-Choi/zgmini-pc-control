import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectPublicReadback as inspect} from '../controller/public-readback-adapter.mjs';
function fixture(id='score') {
 const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PUBLIC_READBACK_SPEC_V1',version:1,target:'consumption',fields:[{id,operator:'equal',required:true}]}));
 const approvedSource={sourceSha:'a'.repeat(40),path:'specs/data/public-readback/consumption-v1.json',specSha256:createHash('sha256').update(bytes).digest('hex')};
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

import {readFileSync} from 'node:fs';
import {projectPublicReadbackResult} from '../controller/public-readback-registry.mjs';
function ratesFixture(){
 const bytes=readFileSync(new URL('../specs/data/public-readback/rates-v1.json',import.meta.url));
 const approvedSource={sourceSha:'a'.repeat(40),path:'specs/data/public-readback/rates-v1.json',specSha256:createHash('sha256').update(bytes).digest('hex')};
 const data={status:'SUCCESS',asOfDate:'2026-12-27',domains:[{id:'rates',status:'READY',modelVersion:'RATE_R3',score:13,trend:[{date:'2026-12-22',value:13}],scoreComparisons:{week:0,month:1,threeMonth:2,sixMonth:3,year:4}}]};
 const body=JSON.stringify(data),row={stored_at:123,body},local={current:row,resultHash:createHash('sha256').update(body).digest('hex')};
 return {data,local,args:{request:{...approvedSource,target:'rates'},approvedSource,readApprovedBlob:async()=>bytes,queryFixedCurrent:async()=>row,fetchFixedPublic:async()=>({httpStatus:200,body}),readLocal:async()=>local}};
}
test('RATE_R3 full approved storage and public readback',async()=>{
 const {args}=ratesFixture();const result=await inspect(args);
 assert.equal(result.status,'PASS');assert.equal(result.fields.length,12);
 assert.equal(result.storageEvidence.status,'PASS');assert.deepEqual(projectPublicReadbackResult(result),result);
 assert.equal(result.operationalWrites,0);assert.equal(result.d1Writes,0);assert.equal(result.providerCalls,0);
});
test('RATE_R3 missing comparison fails',async()=>{
 const {args,data}=ratesFixture();delete data.domains[0].scoreComparisons.year;
 args.fetchFixedPublic=async()=>({httpStatus:200,body:JSON.stringify(data)});
 const result=await inspect(args);assert.equal(result.status,'FAIL');assert.equal(result.fields.find(f=>f.id==='year').status,'MISSING');
});
test('RATE_R3 local JSON hash mismatch fails',async()=>{
 const {args,local}=ratesFixture();local.resultHash='b'.repeat(64);
 const result=await inspect(args);assert.equal(result.code,'MARKET_STORAGE_HASH_MISMATCH');assert.equal(result.status,'FAIL');
});
test('RATE_R3 changed generation fails closed',async()=>{
 const {args,local}=ratesFixture();let n=0;args.readLocal=async()=>++n===1?local:{...local,current:{...local.current,stored_at:124}};
 assert.equal((await inspect(args)).code,'MARKET_STORAGE_GENERATION_CHANGED');
});
