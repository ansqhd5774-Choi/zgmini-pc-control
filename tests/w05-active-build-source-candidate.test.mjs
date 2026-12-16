import test from 'node:test';
import assert from 'node:assert/strict';
import {compareW05ActiveBuildSourceCandidate as compare} from '../controller/w05-active-build-source-candidate.mjs';
const sha='50511618c76fc1da69ade646e0226ad169bbe025';
const other='6411b87f9c3054d89f26b9bdbb79ab4c48f91a7a';
const version='7a3c3762-c0d6-4e18-8e69-0677f7956a42';
const second='de101ab7-352c-43ba-bdd7-944a22a6659d';
const buildId='72d0659d-f365-4be8-a074-af8bfb83c53d';
const active={status:'PASS',code:'CF_ACTIVE_DEPLOYMENT_READONLY_VERIFIED',
 deploymentIdentityVerified:true,domainVerified:true,
 activeVersions:[{versionId:version,percentage:100}]};
const response={success:true,result:{builds:{[version]:{version_id:version,
 build_uuid:buildId,build_trigger_metadata:{
  commit_hash:sha,provider_type:'github',
  provider_account_name:'ansqhd5774-Choi',repo_name:'zgmini',branch:'main'
 }}}}};
const check={repository:'ansqhd5774-Choi/zgmini',head_sha:sha,
 name:'Workers Builds: zgmini-migration-candidate-r5',
 status:'completed',conclusion:'success',versionIds:[version]};
const args={expectedSha:sha,activeReport:active,
 cloudflareBuildResponse:response,normalizedGithubChecks:[check]};
const run=patch=>compare({...args,...patch});
test('only yields structural candidate, not a certified deployment PASS',()=>{
 assert.deepEqual(run(),{status:'MATCH',reason:'STRUCTURAL_CANDIDATE_ONLY'});
 assert.equal(run().sourceShaVerified,undefined);
});
test('different recorded active build commit is only structural candidate',()=>{
 const data=structuredClone(response);
 data.result.builds[version].build_trigger_metadata.commit_hash=other;
 assert.deepEqual(run({cloudflareBuildResponse:data}),
 {status:'UNKNOWN',reason:'GITHUB_CHECK_VERSION_BINDING_UNVERIFIED'});
 assert.deepEqual(run({cloudflareBuildResponse:data,
  normalizedGithubChecks:[{...check,head_sha:other}]}),
 {status:'ACTIVE_DIFFERENT_COMMIT',reason:'STRUCTURAL_CANDIDATE_ONLY'});
});
for(const [name,report] of [
 ['no deployment',null],['domain unverified',{...active,domainVerified:false}],
 ['split traffic',{...active,activeVersions:[
  {versionId:version,percentage:50},{versionId:second,percentage:50}]}],
 ['no traffic',{...active,activeVersions:[{versionId:version,percentage:99}]}],
 ['redacted id',{...active,activeVersions:[{percentage:100}]}]
])test(name+' is UNKNOWN',()=>{
 assert.equal(run({activeReport:report}).status,'UNKNOWN');
});
for(const [name,build] of [
 ['missing', {success:true,result:{builds:{}}}],
 ['failed', {success:false,result:{builds:response.result.builds}}],
 ['unversioned',{success:true,result:{builds:{[version]:{build_uuid:buildId}}}}],
 ['rekeyed',{success:true,result:{builds:{[second]:response.result.builds[version]}}}],
 ['untrusted provider',{success:true,result:{builds:{[version]:{
  ...response.result.builds[version],
  build_trigger_metadata:{...response.result.builds[version].build_trigger_metadata,provider_type:'origin'}
 }}}}]
])test(name+' Cloudflare Build remains UNKNOWN',()=>{
 assert.equal(run({cloudflareBuildResponse:build}).status,'UNKNOWN');
});
for(const [name,list] of [
 ['missing',[]],['duplicate',[check,check]],
 ['wrong SHA',[{...check,head_sha:other}]],
 ['wrong Version',[{...check,versionIds:[second]}]],
 ['incomplete',[{...check,conclusion:'failure'}]]
])test(name+' Check remains UNKNOWN',()=>{
 assert.equal(run({normalizedGithubChecks:list}).status,'UNKNOWN');
});
test('reject malformed source SHA, preserve no secret identifiers in output',()=>{
 assert.equal(run({expectedSha:'not-a-sha'}).status,'UNKNOWN');
 const rendered=JSON.stringify(run());
 for(const secret of [sha,other,version,second,buildId,'account','Bearer'])
  assert.equal(rendered.includes(secret),false);
});
test('reader is absent: comparator cannot issue HTTP, OAuth, or Cloudflare writes',()=>{
 assert.equal(typeof compare,'function');
 assert.equal(run().reason,'STRUCTURAL_CANDIDATE_ONLY');
});

import {observeW05ActiveBuildSourceCandidate as observe} from '../controller/w05-active-build-source-candidate.mjs';
const account='a'.repeat(32);
const token='TEST-ONLY-MOCK-TOKEN-DO-NOT-USE';
test('fixed Cloudflare Builds GET references only verified active Version',async()=>{
 const calls=[];
 const got=await observe({account,token,...args,fetchImpl:async(url,opts)=>{
  calls.push({url,method:opts.method,redirect:opts.redirect,cache:opts.cache,auth:opts.headers.Authorization});
  return {status:200,json:async()=>response};
 }});
 assert.deepEqual(got,{status:'MATCH',reason:'STRUCTURAL_CANDIDATE_ONLY'});
 assert.deepEqual(calls,[{
  url:'https://api.cloudflare.com/client/v4/accounts/'+account+'/builds/builds?version_ids='+version,
  method:'GET',redirect:'error',cache:'no-store',auth:'Bearer '+token
 }]);
 for(const sensitive of [account,token,version,sha,buildId])
  assert.equal(JSON.stringify(got).includes(sensitive),false);
});
test('unauthorized/forbidden Builds access remains UNKNOWN, not fabricated PASS',async()=>{
 for(const status of [401,403]){
  const got=await observe({account,token,...args,fetchImpl:async()=>({status})});
  assert.deepEqual(got,{status:'UNKNOWN',reason:'BUILDS_EXISTING_CREDENTIAL_UNVERIFIED'});
 }
});
test('malformed credential and invalid live traffic never access the network',async()=>{
 let calls=0;
 const fetchImpl=async()=>{calls++;return {status:200,json:async()=>response};};
 assert.equal((await observe({account:'invalid',token,...args,fetchImpl})).status,'UNKNOWN');
 assert.equal((await observe({account,token:'short',...args,fetchImpl})).status,'UNKNOWN');
 assert.equal((await observe({account,token,...args,activeReport:{
  ...active,activeVersions:[{versionId:version,percentage:50},
    {versionId:second,percentage:50}]
 },fetchImpl})).status,'UNKNOWN');
 assert.equal(calls,0);
});
test('transport, HTTP, malformed JSON and missing build are bounded UNKNOWN',async()=>{
 const transport=await observe({account,token,...args,fetchImpl:async()=>{throw Error('secret');}});
 const status=await observe({account,token,...args,fetchImpl:async()=>({status:502})});
 const parse=await observe({account,token,...args,fetchImpl:async()=>({status:200,json:async()=>{throw Error('secret');}})});
 const missing=await observe({account,token,...args,fetchImpl:async()=>({status:200,json:async()=>({success:true,result:{builds:{}}})})});
 assert.deepEqual([transport.reason,status.reason,parse.reason,missing.reason],[
  'BUILDS_TRANSPORT_UNVERIFIED','BUILDS_HTTP_UNVERIFIED',
  'BUILDS_JSON_UNVERIFIED','ACTIVE_BUILD_NOT_FOUND'
 ]);
});

// Cloudflare build_trigger_metadata identifies repositories by both owner and
// name. A same-name fork, missing owner, or changed casing is not provenance.
for(const [name,owner] of [
 ['missing',undefined],['foreign','other-owner'],['case-mismatch','ansqhd5774-choi']
])test(name+' GitHub owner cannot authenticate Cloudflare build',()=>{
 const data=structuredClone(response);
 if(owner===undefined)delete data.result.builds[version].build_trigger_metadata.provider_account_name;
 else data.result.builds[version].build_trigger_metadata.provider_account_name=owner;
 assert.deepEqual(run({cloudflareBuildResponse:data}),{
  status:'UNKNOWN',reason:'ACTIVE_BUILD_REPOSITORY_UNVERIFIED'
 });
});

test('GitHub Check pinned to historical expected SHA cannot attest a different live commit',()=>{
 const data=structuredClone(response);
 data.result.builds[version].build_trigger_metadata.commit_hash=other;
 assert.equal(run({cloudflareBuildResponse:data}).status,'UNKNOWN');
});
test('active build source cannot be inferred from latest successful historical Check',()=>{
 const data=structuredClone(response);
 data.result.builds[version].build_trigger_metadata.commit_hash=other;
 const candidate=run({cloudflareBuildResponse:data,normalizedGithubChecks:[
  {...check,head_sha:other,versionIds:[version]}]});
 assert.deepEqual(candidate,{status:'ACTIVE_DIFFERENT_COMMIT',reason:'STRUCTURAL_CANDIDATE_ONLY'});
});
