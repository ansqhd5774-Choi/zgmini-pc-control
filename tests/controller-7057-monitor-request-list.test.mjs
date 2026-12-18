import test from 'node:test';
import assert from 'node:assert/strict';
import {collectDirectRequestInventory} from '../tools/7057-monitor-request-list.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',base='https://api.github.com/repos/'+repository;
const from='2026-12-18T00:00:00Z',to='2026-12-19T00:00:00Z';
const issue={number:8048,repository_url:base,created_at:from,title:'pc-job',state:'closed',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-job'}],body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',operation:'cline-development-proposal',requestId:'pc-test-8048',sourceSha:'a'.repeat(40)})};
const authoritative={repository,from,to,revision:'b'.repeat(40),complete:true,authenticated:true,ids:['8048']};
function run({rows=[issue],link=null,authority=authoritative,status=200,repoId=1442936296,maxPages=100}={}){
 return collectDirectRequestInventory({token:'fixture',from,to,authoritative:authority,maxPages,fetchImpl:async(url,opts)=>{
  assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');
  if(url===base)return new Response(JSON.stringify({id:repoId,full_name:repository,owner:{id:327938088},private:false}));
  assert.equal(new URL(url).searchParams.get('state'),'all');
  return new Response(JSON.stringify(rows),{status,headers:link?{link}:{}});
 }});
}
test('closed request reconciles with independently supplied fixture',async()=>{const r=await run();assert.equal(r.complete,true);assert.deepEqual(r.ids,['8048']);assert.equal(r.identities[0].requestId,'pc-test-8048');});
test('missing independent authentication fails closed',async()=>assert.equal((await run({authority:{...authoritative,authenticated:false}})).complete,false));
test('missing request fails closed',async()=>assert.equal((await run({rows:[]})).complete,false));
test('duplicate issue fails closed',async()=>assert.equal((await run({rows:[issue,issue]})).complete,false));
test('wrong owner login fails closed',async()=>assert.equal((await run({rows:[{...issue,user:{id:327938088,login:'other'}}]})).complete,false));
test('wrong repository fails closed',async()=>assert.equal((await run({repoId:1})).complete,false));
test('query failure fails closed',async()=>assert.equal((await run({status:503})).complete,false));
test('foreign next link fails closed',async()=>assert.equal((await run({link:'<https://example.com/issues?page=2>; rel="next"'})).complete,false));
test('snapshot window mismatch fails closed',async()=>assert.equal((await run({authority:{...authoritative,to:from}})).complete,false));
test('invalid source SHA fails closed',async()=>assert.equal((await run({rows:[{...issue,body:issue.body.replace('a'.repeat(40),'bad')}]})).complete,false));
