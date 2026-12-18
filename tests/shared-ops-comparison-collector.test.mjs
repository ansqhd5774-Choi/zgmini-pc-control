import test from 'node:test';
import assert from 'node:assert/strict';
import {createSharedOpsComparisonCollector as create} from '../tools/shared-ops-comparison-collector.mjs';
const repo='owner/repo',a='a'.repeat(40),b='b'.repeat(40);
const installation={component:'Controller',repository:repo,installed:a,authenticated:true,comparable:true};
function fixture({privateRepo=false,fail=false,files=[{filename:'x'}],head=b}={}){
 const calls=[];
 const fetchImpl=async(url,opts)=>{calls.push({url,method:opts.method});const p=new URL(url).pathname;
 if(p.endsWith('/git/ref/heads/main'))return new Response(JSON.stringify({ref:'refs/heads/main',object:{type:'commit',sha:b}}));
 if(p.includes('/compare/'))return new Response(JSON.stringify({base_commit:{sha:a},merge_base_commit:{sha:a},status:'ahead',ahead_by:1,behind_by:0,total_commits:1,commits:[{sha:head}],files}),{status:fail?403:200});
 return new Response(JSON.stringify({id:1,full_name:repo,private:privateRepo}));};
 return {calls,collector:create({token:'fixture',repositories:[{name:repo,private:privateRepo,publishComparison:true}],fetchImpl})};
}
test('pinned comparison and deduplication',async()=>{const {calls,collector}=fixture();const x=await collector.collect({installations:[installation,{...installation,component:'Writer'}]});assert.equal(x.results.Controller.pendingCommits,1);assert.deepEqual(x.results.Writer.changedFiles,['x']);assert.equal(calls.filter(c=>c.url.includes('/compare/')).length,1);assert.ok(calls.every(c=>c.method==='GET'));assert.ok(calls.at(-1).url.includes(a+'...'+b));});
test('identical skips compare',async()=>{const {calls,collector}=fixture();const x=await collector.collect({installations:[{...installation,installed:b}]});assert.equal(x.results.Controller.pendingCommits,0);assert.equal(calls.length,2);});
test('private metadata not returned',async()=>{const {calls,collector}=fixture({privateRepo:true});const x=await collector.collect({installations:[installation]});assert.deepEqual(x.main,{});assert.equal(x.results.Controller.identity,'UNKNOWN');assert.equal(calls.length,2);});
test('unverified install skipped',async()=>{const {calls,collector}=fixture();const x=await collector.collect({installations:[{...installation,authenticated:false}]});assert.equal(x.results.Controller.identity,'UNKNOWN');assert.equal(calls.length,2);});
test('failed compare unknown',async()=>{const {collector}=fixture({fail:true});assert.equal((await collector.collect({installations:[installation]})).results.Controller.lineage,'UNKNOWN');});
test('wrong head unknown',async()=>{const {collector}=fixture({head:a});assert.equal((await collector.collect({installations:[installation]})).results.Controller.lineage,'UNKNOWN');});
test('file cap not treated as complete',async()=>{const {collector}=fixture({files:Array.from({length:300},(_,i)=>({filename:String(i)}))});const x=await collector.collect({installations:[installation]});assert.equal(x.results.Controller.pendingCommits,1);assert.equal(x.results.Controller.changedFiles,null);});
