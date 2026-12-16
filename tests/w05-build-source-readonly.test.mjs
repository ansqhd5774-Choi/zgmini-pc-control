import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateW05LiveBuildSource} from '../controller/w05-build-source-readonly.mjs';
const sha='50511618c76fc1da69ade646e0226ad169bbe025';
const newer='6411b87f9c3054d89f26b9bdbb79ab4c48f91a7a';
const account='a'.repeat(32),token='TEST-NOT-A-REAL-OAUTH-TOKEN';
const version='7a3c3762-c0d6-4e18-8e69-0677f7956a42';
const deployment='ed4b323c-f134-43cd-9450-79b7d91aabf9';
const buildId='72d0659d-f365-4be8-a074-af8bfb83c53d';
const row={id:deployment,strategy:'percentage',
 versions:[{version_id:version,percentage:100}]};
function mocks({commit=sha,buildStatus=200,wrongOwner=false,drift=false,checkStatus=200,
 checkVersion=version}={}){
 const calls=[];let activeCalls=0;
 const fetchImpl=async(url,options)=>{
  calls.push({url,method:options.method,redirect:options.redirect});
  let result;
  if(url.endsWith('/deployments?per_page=5')){
   activeCalls++;
   const next=drift&&activeCalls===2;
   result={deployments:[next?{...row,id:'e3f3a167-fb9f-488d-80be-a186d77cc5b3'}:row]};
  }else if(url.endsWith('/deployments/'+deployment))result=row;
  else if(url.includes('/versions/'+version))result={id:version,number:10,
   metadata:{created_on:'2026-12-16T13:30:00Z'}};
  else if(url.endsWith('/domains'))result=[{hostname:'zgmini.kr',
   service:'zgmini-migration-candidate-r5',enabled:true}];
  else if(url.includes('/builds/builds?version_ids=')){
   if(buildStatus!==200)return {status:buildStatus};
   return {status:200,json:async()=>({success:true,result:{builds:{
    [version]:{version_id:version,build_uuid:buildId,build_trigger_metadata:{
     commit_hash:commit,provider_type:'github',
     provider_account_name:wrongOwner?'foreign':'ansqhd5774-Choi',
     repo_name:'zgmini',branch:'main'}}}}})};
  }else throw Error('unexpected endpoint');
  return {status:200,json:async()=>({success:true,result})};
 };
 const githubFetch=async(url,options)=>{
  calls.push({url,method:options.method,redirect:options.redirect});
  if(checkStatus!==200)return {status:checkStatus};
  return {status:200,json:async()=>({total_count:1,check_runs:[{
   name:'Workers Builds: zgmini-migration-candidate-r5',head_sha:commit,
   app:{id:85455,slug:'cloudflare-workers-and-pages'},
   status:'completed',conclusion:'success',
   output:{summary:'Build ID: '+buildId+'\nVersion ID: '+checkVersion+'\n'}
  }]})};
 };
 return {calls,fetchImpl,githubFetch};
}
const run=(setup,expectedSha=sha)=>evaluateW05LiveBuildSource({
 account,token,expectedSha,fetchImpl:setup.fetchImpl,githubFetch:setup.githubFetch
});
test('same live GitHub commit is structural MATCH only, double reads live',async()=>{
 const m=mocks();const r=await run(m);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.deepEqual([r.comparisonOutcome,r.verificationReason],['MATCH','STRUCTURAL_CANDIDATE_ONLY']);
 assert.equal(r.sourceShaVerified,false);
 assert.equal(r.operationalWrites,0);
 assert.equal(m.calls.filter(x=>x.url.endsWith('/deployments?per_page=5')).length,2);
 assert.equal(m.calls.filter(x=>x.url.includes('/builds/builds?version_ids=')).length,1);
 assert.equal(m.calls.filter(x=>x.url.includes('/check-runs?')).length,1);
 assert.ok(m.calls.every(x=>x.method==='GET'&&x.redirect==='error'));
 for(const id of [account,token,version,deployment,sha,buildId])
  assert.equal(JSON.stringify(r).includes(id),false);
});
test('later live source commit is classified MISMATCH to historical target, not a deployed outage',async()=>{
 const m=mocks({commit:newer});
 const r=await run(m);
 assert.deepEqual([r.status,r.comparisonOutcome,r.verificationReason],[
  'STATE_UNKNOWN','MISMATCH','STRUCTURAL_CANDIDATE_ONLY']);
 assert.ok(m.calls.some(x=>x.url.includes('/commits/'+newer+'/check-runs?')));
 assert.equal(m.calls.some(x=>x.url.includes('/commits/'+sha+'/check-runs?')),false);
});
test('unauthorized Cloudflare Builds API returns UNKNOWN with no GitHub query',async()=>{
 const m=mocks({buildStatus:403});const r=await run(m);
 assert.equal(r.comparisonOutcome,'UNKNOWN');
 assert.equal(m.calls.some(x=>x.url.includes('/check-runs?')),false);
});
test('wrong owner and version Check mismatch never produce confident comparison',async()=>{
 for(const patch of [{wrongOwner:true},{checkVersion:'f115f82d-e0e5-4f31-9000-fbb9bbc467ae'}]){
  const r=await run(mocks(patch));
  assert.equal(r.comparisonOutcome,'UNKNOWN');
 }
});
test('deployment changed between initial and final GET is UNKNOWN',async()=>{
 const r=await run(mocks({drift:true}));assert.equal(r.comparisonOutcome,'UNKNOWN');
});
test('missing official GitHub Check is UNKNOWN',async()=>{
 const m=mocks({checkStatus:403});const r=await run(m);
 assert.equal(r.comparisonOutcome,'UNKNOWN');
});
test('wrong SHA does not initiate network',async()=>{
 const m=mocks();const r=await run(m,'bad');
 assert.equal(r.comparisonOutcome,'UNKNOWN');assert.equal(m.calls.length,0);
});

test('Builds 401/403 distinguish credential permission without leaking status or token',async()=>{
 for(const status of [401,403]){
  const r=await run(mocks({buildStatus:status}));
  assert.deepEqual([r.status,r.comparisonOutcome,r.verificationReason],[
   'STATE_UNKNOWN','UNKNOWN','BUILDS_OAUTH_PERMISSION_UNVERIFIED']);
  assert.equal(JSON.stringify(r).includes(token),false);
 }
});
test('other Builds HTTP failures keep a bounded separate enum',async()=>{
 const r=await run(mocks({buildStatus:503}));
 assert.equal(r.verificationReason,'BUILDS_HTTP_UNVERIFIED');
});
test('Builds transport and JSON decode failures are separate bounded enums',async()=>{
 for(const [type,expected] of [
  ['transport','BUILDS_TRANSPORT_UNVERIFIED'],
  ['json','BUILDS_JSON_UNVERIFIED']
 ]){
  const m=mocks();
  const fetchImpl=async(url,options)=>{
   if(url.includes('/builds/builds?version_ids=')){
    if(type==='transport')throw Error('Bearer sensitive-secret');
    return {status:200,json:async()=>{throw Error('Bearer sensitive-secret');}};
   }
   return m.fetchImpl(url,options);
  };
  const r=await evaluateW05LiveBuildSource({account,token,expectedSha:sha,
   fetchImpl,githubFetch:m.githubFetch});
  assert.equal(r.verificationReason,expected);
  assert.equal(r.status,'STATE_UNKNOWN');
  assert.equal(JSON.stringify(r).includes('sensitive-secret'),false);
 }
});
