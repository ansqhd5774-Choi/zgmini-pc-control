import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {REPO,WORKFLOWS,triage,markerFor,caseKeyFor,recurrenceCandidates} from '../scripts/ci-failure-issue.mjs';

const event=(overrides={})=>({
 action:'completed',repository:{full_name:REPO,private:true},
 workflow_run:{id:123456,run_attempt:1,name:WORKFLOWS[0],
  status:'completed',conclusion:'failure',event:'pull_request',
  head_sha:'a'.repeat(40),head_repository:{full_name:REPO},...overrides}
});
const failureJob={id:87,name:'source-check',conclusion:'failure',steps:[
 {name:'checkout',conclusion:'success'},{name:'Regression tests',conclusion:'failure'}]};
function fixture({existing=false,comments=[],commentPage2=[]}={}){
 const calls=[];
 let lastPostedComment=null;
 const hash=caseKeyFor(WORKFLOWS[0],'source-check','Regression tests',123456,1,87,2);
 const marker=markerFor(hash);
 const issue={number:6200,body:marker+'\nold failure',
  user:{login:'github-actions[bot]'}};
 const request=async(resource,{method='GET',body}={})=>{
  calls.push({resource,method,body});
  if(resource==='actions/runs/123456/attempts/1/jobs?per_page=100')
   return {total_count:1,jobs:[failureJob]};
  if(resource==='issues?state=open&per_page=100&page=1')
   return existing?[issue]:[];
  if(resource==='issues/6200/comments?per_page=100')return comments;
  if(resource==='issues/6200/comments?per_page=100&page=2')return commentPage2;
  if(resource==='issues/6200/comments'&&method==='POST'){
   lastPostedComment=body.body;return {id:1};
  }
  if(resource==='issues/comments/1')return {id:1,body:lastPostedComment};
  if(resource==='issues'&&method==='POST')return {...issue,body:body.body};
  if(resource==='issues/6200')return {...issue,body:marker+'\ncreated'};
  throw Error('unexpected route '+method+' '+resource);
 };
 return {request,calls,hash,marker};
}

// A closed exact receipt is durable evidence, unlike a similar historical step.
test('closed authenticated exact CI receipt is reused without reopening or writing',async()=>{
 const f=fixture();
 const receipt='<!-- zgmini-ci-run:123456:1:job:87:step:2 -->';
 const calls=[];
 const request=async(resource,options={})=>{
  calls.push({resource,method:options.method??'GET'});
  if(resource==='issues?state=closed&per_page=100&page=1')return [{number:5000,user:{login:'github-actions[bot]'},body:f.marker+'\\n'+receipt}];
  return f.request(resource,options);
 };
 assert.deepEqual(await triage({event:event(),request}),{state:'REUSED',issue:5000});
 assert.ok(calls.every(c=>c.method==='GET'));
});

test('closed lookalikes do not suppress new CI failure receipts',async()=>{
 for(const kind of ['wrong-run','missing-marker','owner','pr']){
  const f=fixture(),receipt='<!-- zgmini-ci-run:123456:1:job:87:step:2 -->';
  const old={number:5000,user:{login:'github-actions[bot]'},body:f.marker+'\\n'+receipt};
  if(kind==='wrong-run')old.body=old.body.replace('123456:1','123456:2');
  if(kind==='missing-marker')old.body=receipt;
  if(kind==='owner')old.user.login='ansqhd5774-Choi';
  if(kind==='pr')old.pull_request={url:'pr'};
  const request=async(resource,options)=>resource==='issues?state=closed&per_page=100&page=1'?[old]:f.request(resource,options);
  assert.deepEqual(await triage({event:event(),request}),{state:'CREATED',issue:6200},kind);
  assert.equal(f.calls.filter(x=>x.method==='POST').length,1,kind);
 }
});

test('open bot Issue with exact original receipt needs no comment inventory',async()=>{
 const f=fixture(),receipt='<!-- zgmini-ci-run:123456:1:job:87:step:2 -->';
 const calls=[];
 const request=async(resource,options={})=>{
  calls.push({resource,method:options.method??'GET'});
  if(resource==='issues?state=open&per_page=100&page=1')return [{number:6200,user:{login:'github-actions[bot]'},body:f.marker+'\\n'+receipt}];
  if(resource.includes('/comments'))throw Error('unnecessary comment read');
  return f.request(resource,options);
 };
 assert.deepEqual(await triage({event:event(),request}),{state:'REUSED',issue:6200});
 assert.equal(calls.length,2);
 assert.ok(calls.every(c=>c.method==='GET'));
});
