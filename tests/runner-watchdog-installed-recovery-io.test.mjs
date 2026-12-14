import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Execute the production function bodies without starting the watchdog or invoking gh.
const source=fs.readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');
function section(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a+1);
 assert.ok(a>=0&&b>a,'production function boundaries missing');
 return source.slice(a,b);
}
const discovery=section('async function installedRecoveryGhJson(','function safeInstalledRecoveryDirectory(');
const receipt=section('async function postInstalledRecoveryReceipt(','async function pollIndependentInstalledRecovery(');
const title='pc-independent-installed-recovery';
const owner='ansqhd5774-Choi';
const repo=owner+'/zgmini-pc-control';
const viewer={id:327938088,login:owner};
const repository={id:1442936296,full_name:repo,owner:{id:viewer.id},private:false};
function fixture(responses){
 const queue=[...responses],calls=[];
 const context={
  OWNER:owner,OWNER_ID:viewer.id,REPO_ID:repository.id,repo,
  installedRecoveryTitle:title,installedRecoveryId:'fixed-historical-request',
  safeCode:x=>String(x),code:x=>{throw Object.assign(Error(x),{code:x});},
  handoffGhRead:async args=>{
   calls.push(Array.from(args));
   assert.ok(queue.length,'unexpected network invocation');
   const next=queue.shift();
   if(next instanceof Error)throw next;
   return typeof next==='string'?next:JSON.stringify(next);
  }
 };
 vm.createContext(context);
 vm.runInContext(discovery+'\n'+receipt,context);
 return {calls,queue,discover:()=>context.readInstalledRecoveryRestIssues(),
  primary:(read,now,wait)=>context.readInstalledRecoveryIssues(read,now,wait),
  post:()=>context.postInstalledRecoveryReceipt(5024,'test-request',{status:'RECOVERED_INSTALLED_STATE',code:'TEST_OK'})};
}
const full=Array.from({length:100},(_,i)=>({number:i+1,title:'unrelated'}));
const request={number:501,title};
test('idle inventory uses only one page call and no identity calls',async()=>{
 const f=fixture([[]]);assert.equal((await f.discover()).length,0);
 assert.deepEqual(f.calls,[['api','repos/'+repo+'/issues?state=open&per_page=100&page=1']]);
});
test('second page completes inventory before identity validation',async()=>{
 const f=fixture([full,[request],viewer,repository]);
 const rows=await f.discover();assert.equal(rows[0].number,501);
 assert.equal(f.calls.length,4);assert.ok(f.calls[1][1].endsWith('&page=2'));
 assert.deepEqual(f.calls.slice(2),[['api','user'],['api','repos/'+repo]]);
});
test('full tenth page stops without eleventh request',async()=>{
 const f=fixture(Array.from({length:10},()=>full));
 await assert.rejects(f.discover(),{code:'INSTALLED_RECOVERY_PAGE_LIMIT_REACHED'});
 assert.equal(f.calls.length,10);
});
test('duplicate recovery requests never reach authorization',async()=>{
 const f=fixture([[request,{...request,number:502}]]);
 await assert.rejects(f.discover(),{code:'INSTALLED_RECOVERY_MULTIPLE_REQUESTS'});
 assert.equal(f.calls.length,1);
});
test('pull request is not a recovery request',async()=>{
 const f=fixture([[{...request,pull_request:{}}]]);
 assert.equal((await f.discover()).length,0);assert.equal(f.calls.length,1);
});
test('wrong owner or repository remains blocked',async()=>{
 for(const [v,r] of [[{...viewer,id:1},repository],[viewer,{...repository,id:1}]]){
  const f=fixture([[request],v,r]);
  await assert.rejects(f.discover(),{code:'INSTALLED_RECOVERY_GITHUB_IDENTITY_MISMATCH'});
 }
});
test('invalid page, invalid JSON and transport failures are classified',async()=>{
 for(const [response,code] of [[{},'INSTALLED_RECOVERY_ISSUE_INVENTORY_INVALID'],['not JSON','INSTALLED_RECOVERY_GITHUB_JSON_INVALID'],[Error('timeout'),'INSTALLED_RECOVERY_GITHUB_READ_FAILED']]){
  const f=fixture([response]);await assert.rejects(f.discover(),{code});
  assert.equal(f.calls.length,1);
 }
});
test('existing receipt marker suppresses posting',async()=>{
 const f=fixture([{comments:[{body:'<!-- zgmini-independent-installed-recovery:test-request -->'}]}]);
 assert.equal(await f.post(),'EXISTING');assert.equal(f.calls.length,1);
});
test('new receipt is awaited and contains immutable history marker',async()=>{
 const f=fixture([{comments:[]},'posted']);
 assert.equal(await f.post(),'POSTED');assert.equal(f.calls.length,2);
 assert.deepEqual(f.calls[1].slice(0,6),['issue','comment','5024','--repo',repo,'--body']);
 assert.match(f.calls[1][6],/historicalPostcheck=OUTCOME_UNKNOWN/);
 assert.match(f.calls[1][6],/automaticRetry=false/);
});
test('failed receipt read never posts; failed post is not reported successful',async()=>{
 const a=fixture([Error('read failed')]);await assert.rejects(a.post(),/read failed/);
 assert.equal(a.calls.length,1);
 const b=fixture([{comments:[]},Error('post failed')]);await assert.rejects(b.post(),/post failed/);
 assert.equal(b.calls.length,2);
});

test('GraphQL primary preserves async transport and selects only recovery title',async()=>{
 const f=fixture([]);let finished=false;
 const rows=await f.primary(async()=>{await Promise.resolve();finished=true;return {issues:[request,{number:3,title:'ordinary'}],remaining:10};});
 assert.equal(finished,true);assert.equal(rows[0].number,501);assert.equal(f.calls.length,0);
});
test('GraphQL rate limit is recovery-local and avoids fallback and immediate retry',async()=>{
 const f=fixture([]);let calls=0;
 const read=async()=>{calls++;throw Object.assign(Error('rate'),{code:'CONTROLLER_DISCOVERY_RATE_LIMIT'});};
 await assert.rejects(f.primary(read,()=>0),{code:'INSTALLED_RECOVERY_GITHUB_RATE_LIMIT'});
 await assert.rejects(f.primary(read,()=>1),{code:'INSTALLED_RECOVERY_GITHUB_RATE_LIMIT'});
 assert.equal(calls,1);assert.equal(f.calls.length,0);
});
test('GraphQL identity failure never triggers REST fallback',async()=>{
 const f=fixture([]);
 await assert.rejects(f.primary(async()=>{throw Object.assign(Error('identity'),{code:'GITHUB_READER_IDENTITY_MISMATCH'});}),{code:'INSTALLED_RECOVERY_GITHUB_IDENTITY_MISMATCH'});
 assert.equal(f.calls.length,0);
});
test('GraphQL transport outage preserves bounded asynchronous REST fallback',async()=>{
 const f=fixture([[]]);
 assert.equal((await f.primary(async()=>{throw Object.assign(Error('transport'),{code:'CONTROLLER_DISCOVERY_TRANSPORT_UNAVAILABLE'});})).length,0);
 assert.equal(f.calls.length,1);
});
test('GraphQL transient inventory drift retries with bounded wait and succeeds without REST fallback',async()=>{
 const f=fixture([]);let calls=0;const waits=[];
 const read=async()=>{
  calls++;
  if(calls<3)throw Object.assign(Error('incomplete'),{code:'GITHUB_ISSUE_INVENTORY_INCOMPLETE'});
  return {issues:[request,{number:3,title:'ordinary'}],remaining:10,resetAt:'2026-12-15T00:00:00Z'};
 };
 const rows=await f.primary(read,()=>0,async ms=>{waits.push(ms);});
 assert.equal(rows.length,1);assert.equal(rows[0].number,501);
 assert.equal(calls,3);assert.deepEqual(waits,[1500,1500]);assert.equal(f.calls.length,0);
});
test('GraphQL persistent inventory drift fails closed after bounded retries without REST fallback',async()=>{
 const f=fixture([]);let calls=0;const waits=[];
 const read=async()=>{calls++;throw Object.assign(Error('incomplete'),{code:'GITHUB_ISSUE_INVENTORY_INCOMPLETE'});};
 await assert.rejects(f.primary(read,()=>0,async ms=>{waits.push(ms);}),{code:'INSTALLED_RECOVERY_ISSUE_INVENTORY_INVALID'});
 assert.equal(calls,3);assert.deepEqual(waits,[1500,1500]);assert.equal(f.calls.length,0);
});
test('GraphQL retry stops immediately if a subsequent attempt hits rate limit or identity mismatch',async()=>{
 for(const [secondCode,expectedCode] of [
  ['CONTROLLER_DISCOVERY_RATE_LIMIT','INSTALLED_RECOVERY_GITHUB_RATE_LIMIT'],
  ['GITHUB_READER_IDENTITY_MISMATCH','INSTALLED_RECOVERY_GITHUB_IDENTITY_MISMATCH']
 ]){
  const f=fixture([]);let calls=0;const waits=[];
  const read=async()=>{
   calls++;
   if(calls===1)throw Object.assign(Error('incomplete'),{code:'GITHUB_ISSUE_INVENTORY_INCOMPLETE'});
   throw Object.assign(Error(secondCode),{code:secondCode});
  };
  await assert.rejects(f.primary(read,()=>1000,async ms=>{waits.push(ms);}),{code:expectedCode});
  assert.equal(calls,2);assert.deepEqual(waits,[1500]);assert.equal(f.calls.length,0);
 }
});
