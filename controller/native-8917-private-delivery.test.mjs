import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deliver8917EvidenceInternal,create8917DeliveryApi} from './native-8917-private-delivery.mjs';
const repo='ansqhd5774-Choi/zgmini-private-results';
const destination={id:1483026037,owner:{id:327938088},full_name:repo,private:true,visibility:'private',permissions:{push:true}};
const evidence={files:Array.from({length:6},(_,i)=>({path:'fixture-'+i,base64:'PRIVATE_FIXTURE'})),journal:{base64:'PRIVATE_JOURNAL'}};
function fixture({dest=destination,prior=null,readback=true}={}){
 let writes=0,stored=prior;
 const api=async(endpoint,options={})=>{
  if(endpoint==='repos/'+repo)return dest;
  if(options.method==='PUT'){
   writes++;assert.equal(Object.hasOwn(options.body,'sha'),false);
   const bytes=Buffer.from(options.body.content,'base64');
   assert.deepEqual(JSON.parse(bytes),evidence);
   stored={type:'file',size:bytes.length,sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};
   return {};
  }
  if(!stored)throw Object.assign(Error('missing'),{status:404});
  return readback?stored:{...stored,sha:'wrong'};
 };
 return {api,collect:()=>evidence,writes:()=>writes};
}
test('private delivery returns metadata only',async()=>{
 const f=fixture(),r=await deliver8917EvidenceInternal(f);
 assert.equal(r.status,'PASS');assert.equal(f.writes(),1);
 assert.equal(r.fileCount,6);assert.equal(r.releaseAuthorized,false);
 assert.doesNotMatch(JSON.stringify(r),/PRIVATE_FIXTURE|PRIVATE_JOURNAL|base64/);
});
test('public destination blocks before upload',async()=>{
 const f=fixture({dest:{...destination,private:false}});
 assert.equal((await deliver8917EvidenceInternal(f)).status,'STATE_UNKNOWN');assert.equal(f.writes(),0);
});
test('existing conflict never overwritten',async()=>{
 const f=fixture({prior:{type:'file',sha:'wrong',size:1}});
 assert.equal((await deliver8917EvidenceInternal(f)).status,'STATE_UNKNOWN');assert.equal(f.writes(),0);
});
test('readback mismatch fails closed without retry',async()=>{
 const f=fixture({readback:false});
 assert.equal((await deliver8917EvidenceInternal(f)).status,'STATE_UNKNOWN');assert.equal(f.writes(),1);
});
test('collector failure returns no private exception text',async()=>{
 const r=await deliver8917EvidenceInternal({api:()=>assert.fail(),collect:()=>{throw Error('PRIVATE_JOURNAL');}});
 assert.equal(r.status,'STATE_UNKNOWN');assert.doesNotMatch(JSON.stringify(r),/PRIVATE_JOURNAL/);
});
test('API rejects arbitrary endpoints before process execution',async()=>{
 const api=create8917DeliveryApi(()=>assert.fail());
 await assert.rejects(api('repos/other/public'),/STOP/);
});
