import test from 'node:test';
import assert from 'node:assert/strict';
import {createSharedOpsComparisonCollector as create} from '../tools/shared-ops-comparison-collector.mjs';
const repo='owner/repo',a='a'.repeat(40),b='b'.repeat(40);
const installation={component:'Controller',repository:repo,installed:a,authenticated:true,comparable:true};
function fixture({privateRepo=false,fail=false,files=[{filename:'x'}],head=b,evidenceStore}={}){
 const calls=[];
 const fetchImpl=async(url,opts)=>{calls.push({url,method:opts.method});const p=new URL(url).pathname;
 if(p.endsWith('/git/ref/heads/main'))return new Response(JSON.stringify({ref:'refs/heads/main',object:{type:'commit',sha:b}}));
 if(p.includes('/compare/'))return new Response(JSON.stringify({base_commit:{sha:a},merge_base_commit:{sha:a},status:'ahead',ahead_by:1,behind_by:0,total_commits:1,commits:[{sha:head}],files}),{status:fail?403:200});
 return new Response(JSON.stringify({id:1,full_name:repo,private:privateRepo}));};
 return {calls,collector:create({token:'fixture',repositories:[{name:repo,private:privateRepo,publishComparison:true}],fetchImpl,evidenceStore})};
}
test('pinned comparison and deduplication',async()=>{const {calls,collector}=fixture();const x=await collector.collect({installations:[installation,{...installation,component:'Writer'}]});assert.equal(x.results.Controller.pendingCommits,1);assert.deepEqual(x.results.Writer.changedFiles,['x']);assert.equal(calls.filter(c=>c.url.includes('/compare/')).length,1);assert.ok(calls.every(c=>c.method==='GET'));assert.ok(calls.at(-1).url.includes(a+'...'+b));});
test('identical skips compare',async()=>{const {calls,collector}=fixture();const x=await collector.collect({installations:[{...installation,installed:b}]});assert.equal(x.results.Controller.pendingCommits,0);assert.equal(calls.length,2);});
test('private metadata not returned',async()=>{const {calls,collector}=fixture({privateRepo:true});const x=await collector.collect({installations:[installation]});assert.deepEqual(x.main,{});assert.equal(x.results.Controller.identity,'UNKNOWN');assert.equal(calls.length,2);});
test('unverified install skipped',async()=>{const {calls,collector}=fixture();const x=await collector.collect({installations:[{...installation,authenticated:false}]});assert.equal(x.results.Controller.identity,'UNKNOWN');assert.equal(calls.length,2);});
test('failed compare unknown',async()=>{const {collector}=fixture({fail:true});assert.equal((await collector.collect({installations:[installation]})).results.Controller.lineage,'UNKNOWN');});
test('wrong head unknown',async()=>{const {collector}=fixture({head:a});assert.equal((await collector.collect({installations:[installation]})).results.Controller.lineage,'UNKNOWN');});
test('file cap not treated as complete',async()=>{const {collector}=fixture({files:Array.from({length:300},(_,i)=>({filename:String(i)}))});const x=await collector.collect({installations:[installation]});assert.equal(x.results.Controller.pendingCommits,1);assert.equal(x.results.Controller.changedFiles,null);});

function largeFixture({duplicate=false,missingNext=false,drift=false,treeTruncated=false,treeFallback=false}={}){
 const calls=[],commits=Array.from({length:101},(_,i)=>({sha:(i+1).toString(16).padStart(40,'0')}));commits[100]={sha:b};
 const treeA='c'.repeat(40),treeB='d'.repeat(40);
 const fetchImpl=async(url,opts)=>{
  calls.push(url);const u=new URL(url),p=u.pathname,page=Number(u.searchParams.get('page'));
  const json=(data,headers={})=>new Response(JSON.stringify(data),{headers});
  if(p.endsWith('/git/ref/heads/main'))return json({ref:'refs/heads/main',object:{type:'commit',sha:b}});
  if(p.includes('/compare/'))return json({base_commit:{sha:a},merge_base_commit:{sha:a},status:'ahead',ahead_by:101,behind_by:0,total_commits:page===2&&drift?102:101,commits:page===1?commits.slice(0,100):[duplicate?commits[0]:commits[100]],files:page===1?(treeFallback?Array.from({length:300},(_,i)=>({filename:String(i)})):[{filename:'x'}]):undefined},page===1&&!missingNext?{link:'<https://api.github.com/example?page=2>; rel="next"'}:{});
  if(p.includes('/git/commits/')){const rev=p.split('/').at(-1);return json({sha:rev,tree:{sha:rev===a?treeA:treeB}});}
  if(p.includes('/git/trees/')){const rev=p.split('/').at(-1);return json({sha:rev,truncated:treeTruncated,tree:Array.from({length:301},(_,i)=>({path:'file'+i,type:'blob',mode:'100644',sha:rev===treeA?a:b}))});}
  return json({id:1,full_name:repo,private:false});
 };
 return {calls,collector:create({token:'fixture',repositories:[{name:repo,private:false,publishComparison:true}],fetchImpl})};
}
test('101 commits complete across two pages',async()=>{const {collector,calls}=largeFixture();const x=await collector.collect({installations:[installation]});assert.equal(x.results.Controller.pendingCommits,101);assert.equal(calls.filter(c=>c.includes('/compare/')).length,2);});
test('duplicate across pages rejected',async()=>{const {collector}=largeFixture({duplicate:true});assert.equal((await collector.collect({installations:[installation]})).results.Controller.lineage,'UNKNOWN');});
test('missing next rejected',async()=>{const {collector}=largeFixture({missingNext:true});assert.equal((await collector.collect({installations:[installation]})).results.Controller.lineage,'UNKNOWN');});
test('page metadata drift rejected',async()=>{const {collector}=largeFixture({drift:true});assert.equal((await collector.collect({installations:[installation]})).results.Controller.lineage,'UNKNOWN');});
test('complete trees recover 301 changed paths',async()=>{const {collector}=largeFixture({treeFallback:true});assert.equal((await collector.collect({installations:[installation]})).results.Controller.changedFiles.length,301);});
test('truncated trees retain count but no file list',async()=>{const {collector}=largeFixture({treeFallback:true,treeTruncated:true});const x=await collector.collect({installations:[installation]});assert.equal(x.results.Controller.pendingCommits,101);assert.equal(x.results.Controller.changedFiles,null);});

test('unchanged authenticated pins reuse comparison across collection cycles',async()=>{
 const {collector,calls}=fixture();
 for(let i=0;i<12;i++)await collector.collect({installations:[installation,{...installation,component:'Core'}]});
 assert.equal(calls.filter(c=>c.url.includes('/compare/')).length,1);
});
test('partial pin change preserves unchanged component cache',async()=>{
 const {collector,calls}=fixture();
 await collector.collect({installations:[installation,{...installation,component:'Core'}]});
 const x=await collector.collect({installations:[installation,{...installation,component:'Core',installed:b}]});
 assert.equal(x.results.Controller.pendingCommits,1);
 assert.equal(x.results.Core.pendingCommits,0);
 assert.equal(calls.filter(c=>c.url.includes('/compare/')).length,1);
});
test('cached result cannot bypass current installation authentication',async()=>{
 const {collector}=fixture();
 await collector.collect({installations:[installation]});
 const x=await collector.collect({installations:[{...installation,authenticated:false}]});
 assert.equal(x.results.Controller.identity,'UNKNOWN');
});
test('incomplete comparison is retried rather than retained',async()=>{
 const {collector,calls}=fixture({files:Array.from({length:300},(_,i)=>({filename:String(i)}))});
 for(let i=0;i<2;i++)await collector.collect({installations:[installation]});
 assert.equal(calls.filter(c=>c.url.includes('/compare/')).length,2);
});
test('caller mutation cannot corrupt retained comparison',async()=>{
 const {collector}=fixture();
 const x=await collector.collect({installations:[installation]});
 x.results.Controller.changedFiles.push('forged');
 const y=await collector.collect({installations:[installation]});
 assert.deepEqual(y.results.Controller.changedFiles,['x']);
});

test('comparison metrics count requests and retained hits without bypassing authentication',async()=>{
 const {collector,calls}=fixture();
 await collector.collect({installations:[installation,{...installation,component:'Core'}]});
 await collector.collect({installations:[installation]});
 await collector.collect({installations:[{...installation,authenticated:false}]});
 assert.deepEqual(collector.metrics(),{compareRequests:1,treeRequests:0,retainedHits:2,cycleHits:0,artifactHits:0});
 assert.equal(calls.filter(c=>c.url.includes('/compare/')).length,1);
});
test('comparison metrics count pagination and tree fallback',async()=>{
 const {collector}=largeFixture({treeFallback:true});
 await collector.collect({installations:[installation]});
 assert.deepEqual(collector.metrics(),{compareRequests:2,treeRequests:4,retainedHits:0,cycleHits:0,artifactHits:0});
});
test('failed comparison counts attempts and same cycle deduplication',async()=>{
 const {collector}=fixture({fail:true});
 await collector.collect({installations:[installation,{...installation,component:'Core'}]});
 assert.deepEqual(collector.metrics(),{compareRequests:1,treeRequests:0,retainedHits:0,cycleHits:1,artifactHits:0});
});

test('simple comparison bypasses artifact initialization entirely',async()=>{
 let loads=0,saves=0;
 const evidenceStore={async load(){loads++;},async save(){saves++;}};
 const x=fixture({evidenceStore});await x.collector.collect({installations:[installation]});
 assert.equal(x.calls.length,3);assert.equal(x.collector.metrics().artifactHits,0);assert.equal(loads+saves,0);
});
test('large comparison saves total requests with bounded artifact overhead',async()=>{
 const calls=[];const total=901;
 const result={identity:'DIFFERENT',lineage:'MAIN_AHEAD',pendingCommits:total,changedFiles:['x']};
 const fetchImpl=async(url)=>{calls.push(url);return new Response(JSON.stringify({base_commit:{sha:a},merge_base_commit:{sha:a},status:'ahead',ahead_by:total,behind_by:0,total_commits:total,commits:[],files:[]}));};
 const evidenceStore={async load(){for(let i=0;i<6;i++)calls.push('artifact-request');return result;},async save(){}};
 const collector=create({token:'fixture',repositories:[{name:repo,private:false,publishComparison:true}],fetchImpl,evidenceStore});
 const x=await collector.collect({installations:[installation],snapshot:{[repo]:b}});
 assert.deepEqual(x.results.Controller,result);assert.equal(calls.length,7);assert.ok(calls.length<Math.ceil(total/100));assert.equal(collector.metrics().artifactHits,1);
});
