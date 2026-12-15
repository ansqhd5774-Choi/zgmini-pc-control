import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectConsumptionR5D1Api} from '../controller/consumption-r5-d1-api-readback-readonly.mjs';
const body=()=>({status:'SUCCESS',asOfDate:'2026-12-08',domains:[
 {id:'consumption',status:'PARTIAL',missingFactors:[
  'R5_COLLECTION_STALE','R5_OFFICIAL_2025_10_YOY_GAP'],
  consumptionDisplay:{observationDate:'2026-10-01'}}]});
test('fixed readback uses only injected D1/API and never mutates',async()=>{
 const x=body(),calls=[];
 const result=await inspectConsumptionR5D1Api('/fixed/data',{
  queryFixed:async()=>{calls.push('D1');return {body:JSON.stringify(x),stored_at:1796700000000};},
  fetchFixed:async()=>{calls.push('GET');return {httpStatus:200,body:x};}
 });
 assert.deepEqual(calls,['D1','GET']);
 assert.equal(result.status,'PASS');
 assert.equal(result.consumptionStatus,'PARTIAL');
 assert.equal(result.observationDate,'2026-10-01');
 assert.equal(result.d1Writes,0);
 assert.equal(result.operationalWrites,0);
});
test('D1 read exception fails closed without API call',async()=>{
 let apiCalls=0;
 const result=await inspectConsumptionR5D1Api('/fixed/data',{
  queryFixed:async()=>{throw Error('D1 unavailable');},
  fetchFixed:async()=>{apiCalls++;return {httpStatus:200,body:body()};}
 });
 assert.equal(apiCalls,0);
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'CONSUMPTION_D1_READ_UNVERIFIED');
});
test('API fetch exception fails closed',async()=>{
 const x=body();
 const result=await inspectConsumptionR5D1Api('/fixed/data',{
  queryFixed:async()=>({body:JSON.stringify(x),stored_at:1796700000000}),
  fetchFixed:async()=>{throw Error('network');}
 });
 assert.equal(result.status,'STATE_UNKNOWN');
});
test('invalid root does not access readers',async()=>{
 const result=await inspectConsumptionR5D1Api('relative',{
  queryFixed:async()=>{throw Error('should not call');}
 });
 assert.equal(result.code,'CONSUMPTION_DATA_ROOT_INVALID');
});

test('canonical Writer UUID passes real config gate; malformed UUID fails closed',async t=>{
 const fs=await import('node:fs');
 const os=await import('node:os');
 const path=await import('node:path');
 const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'consumption-config-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'pc-writer'));
 const file=path.join(root,'pc-writer','config.json');
 const config={source:'a'.repeat(40),account:'b'.repeat(32),core:'12345678-1234-1234-1234-123456789abc'};
 // Deliberately deny the checkout lookup after the real file/config checks.
 // No Git, credential, network or database access is possible.
 const fileSystem={...fs,realpathSync:Object.assign(p=>{
  if(p===file||p===root)return fs.realpathSync(p);
  throw Error('fixture checkout denied');
 },{native:p=>{
  if(p===file||p===root)return fs.realpathSync.native(p);
  throw Error('fixture checkout denied');
 }})};
 let apiCalls=0;
 const options={fileSystem,fetchFixed:async()=>{apiCalls++;throw Error('unexpected API');}};
 fs.writeFileSync(file,JSON.stringify(config));
 assert.equal((await inspectConsumptionR5D1Api(root,options)).code,'CONSUMPTION_SOURCE_UNVERIFIED');
 for(const core of ['12345678-1234-1234-123456789abc','12345678-1234-1234-1234-123456789abz','']){
  fs.writeFileSync(file,JSON.stringify({...config,core}));
  const result=await inspectConsumptionR5D1Api(root,options);
  assert.equal(result.code,'CONSUMPTION_WRITER_CONFIG_UNAPPROVED');
  assert.equal(result.d1Writes,0);
  assert.equal(result.operationalWrites,0);
 }
 assert.equal(apiCalls,0);
});
