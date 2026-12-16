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
  commit_hash:sha,provider_type:'github',repo_name:'zgmini',branch:'main'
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
