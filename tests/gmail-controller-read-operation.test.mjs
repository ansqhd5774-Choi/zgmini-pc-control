import test from 'node:test';
import assert from 'node:assert/strict';
import {createGmailPrivateDelivery,createGmailProfileOperation} from '../controller/gmail-controller-read-operation.mjs';
import {createHash} from 'node:crypto';
const repo={id:1483026037,private:true,visibility:'private',owner:{id:327938088},full_name:'ansqhd5774-Choi/zgmini-private-results',permissions:{push:true},default_branch:'main'};
const artifact={requestId:'test-1234',operation:'profile.get',result:{private:'fixture'}};
function fixture({identity=repo,conflict=false,failWrite=false,failReadback=false}={}){
 let saved=null;const calls=[];
 const api=async (endpoint,options={})=>{
  calls.push({endpoint,method:options.method??'GET'});
  if(endpoint==='repos/'+repo.full_name)return identity;
  if(options.method==='PUT'){
   if(failWrite)throw Error('fixture');
   const bytes=Buffer.from(options.body.content,'base64');
   saved={type:'file',size:bytes.length,sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};return {};
  }
  if(conflict)return {type:'file',size:1,sha:'bad'};
  if(saved)return failReadback?{...saved,sha:'bad'}:saved;
  throw Object.assign(Error('missing'),{status:404});
 };
 return {api,calls};
}
test('private creation and readback',async()=>{const f=fixture();const r=await createGmailPrivateDelivery(f)(artifact);assert.equal(r.status,'DELIVERED');assert.equal(r.requestId,artifact.requestId);assert.match(r.resultSha256,/^[a-f0-9]{64}$/);assert.equal(f.calls.filter(c=>c.method==='PUT').length,1);});
test('existing identical result not overwritten',async()=>{const f=fixture();const deliver=createGmailPrivateDelivery(f);await deliver(artifact);assert.equal((await deliver(artifact)).status,'DELIVERED');assert.equal(f.calls.filter(c=>c.method==='PUT').length,1);});
for(const [name,options] of [['public',{identity:{...repo,private:false}}],['wrong owner',{identity:{...repo,owner:{id:1}}}],['wrong repo',{identity:{...repo,id:1}}],['no push',{identity:{...repo,permissions:{push:false}}}],['wrong branch',{identity:{...repo,default_branch:'other'}}],['conflict',{conflict:true}],['write failure',{failWrite:true}],['readback failure',{failReadback:true}]]){
 test(name,async()=>{const f=fixture(options);assert.equal((await createGmailPrivateDelivery(f)(artifact)).status,'PENDING');assert.ok(f.calls.filter(c=>c.method==='PUT').length<=1);if(!options.failWrite&&!options.failReadback)assert.equal(f.calls.filter(c=>c.method==='PUT').length,0);});
}
test('invalid path blocked',async()=>{const f=fixture();assert.equal((await createGmailPrivateDelivery(f)({...artifact,requestId:'../bad'})).status,'PENDING');assert.equal(f.calls.length,0);});
test('oversize blocked',async()=>{const f=fixture();assert.equal((await createGmailPrivateDelivery(f)({...artifact,result:{x:'x'.repeat(8*1024*1024)}})).status,'PENDING');assert.equal(f.calls.length,0);});
test('profile operation returns only safe status',async()=>{const f=fixture();const execute=createGmailProfileOperation({...f,executeBridge:async r=>{assert.equal(r.operation,'profile.get');assert.deepEqual(r.args,{});const {args,...envelope}=r;return {...envelope,accounting:{oauthHttpAttempts:1,gmailHttpAttempts:1},outcome:'SUCCEEDED',result:{private:'fixture'}};}});assert.deepEqual(await execute({schema:'ZGMINI_PC_JOB_V1',operation:'gmail-profile-readonly',requestId:'test-1234'}),{status:'PASS',code:'GMAIL_READ_COMPLETED',operationalWrites:0,d1Writes:0});});
test('wrong operation blocked',async()=>{const f=fixture();const execute=createGmailProfileOperation({...f,executeBridge:async()=>assert.fail()});assert.equal((await execute({operation:'message.send'})).status,'BLOCKED');assert.equal(f.calls.length,0);});
