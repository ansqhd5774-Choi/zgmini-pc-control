import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGithubReceiptPublisher} from '../tools/7057-monitor-github-publisher.mjs';
const repo='ansqhd5774-Choi/zgmini-private-results',revision='a'.repeat(40),bytes=Buffer.from('fixture'),evidenceSha256=createHash('sha256').update(bytes).digest('hex'),locator={revision,evidenceSha256},path='monitor/7057/receipts/'+evidenceSha256+'.json';
const record={key:'req/'+'b'.repeat(40)+'/'+'c'.repeat(64),issueNumber:1,runId:2,receiptId:'gmail:abc',notificationStatus:'DELIVERED',deliveredAt:'2026-12-18T00:00:00Z'};
function fixture({author=2,verified=true,provider=()=>record}={}){
 const calls=[];const fetchImpl=async(url,opts)=>{calls.push(opts.method);const p=new URL(url).pathname;const data=p.includes('/commits/')?{sha:revision,author:{id:author},committer:{id:2},commit:{verification:{verified,reason:'valid',signature:'fixture',payload:'fixture'}}}:p.includes('/contents/')?{type:'file',path,encoding:'base64',content:bytes.toString('base64'),size:bytes.length,sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}:{id:1,full_name:repo,private:true};return {ok:true,json:async()=>data,headers:{get:()=>null}};};
 return {calls,v:createGithubReceiptPublisher({token:'fixture',policy:{namespace:'7057',repositoryId:1,publisherId:2,publisherSourceSha:revision},verifyOriginalProviders:provider,fetchImpl})};
}
test('no default publisher grant',()=>assert.throws(()=>createGithubReceiptPublisher({})));
test('exact pinned commit and original provider required',async()=>{const f=fixture(),r=await f.v.authenticate(locator);assert.equal(r.status,'VERIFIED_IN_PROCESS');assert.deepEqual(f.v.consume(r.capability,locator),record);assert.ok(f.calls.every(x=>x==='GET'));});
test('unpinned revision rejected before network',async()=>{const f=fixture();assert.equal((await f.v.authenticate({...locator,revision:'d'.repeat(40)})).status,'BLOCKED');assert.equal(f.calls.length,0);});
test('wrong author or unverified commit rejected',async()=>{for(const opts of [{author:3},{verified:false}])assert.equal((await fixture(opts).v.authenticate(locator)).status,'BLOCKED');});
test('transport identity never substitutes provider verification',async()=>assert.equal((await fixture({provider:()=>null}).v.authenticate(locator)).code,'ORIGINAL_PROVIDER_UNVERIFIED'));
