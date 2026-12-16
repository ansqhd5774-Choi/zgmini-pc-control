import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attestLiveSource} from '../tools/w05-live-source-attestation.mjs';
const sha='a'.repeat(40),version='cf451527-4fdd-4f84-ad23-2decfb052cff';
const active=()=>({status:'PASS',code:'CF_ACTIVE_DEPLOYMENT_READONLY_VERIFIED',
 deploymentIdentityVerified:true,domainVerified:true,activeDeploymentId:'stable',
 activeVersions:[{versionId:version,percentage:100}]});
const checks=()=>({total_count:1,check_runs:[{name:'Workers Builds: zgmini-migration-candidate-r5',
 head_sha:sha,status:'completed',conclusion:'success',app:{id:85455,slug:'cloudflare-workers-and-pages'},
 output:{summary:'Version ID: '+version}}]});
test('trusted official check and stable active readback attest source without Builds',async()=>{
 const r=await attestLiveSource(sha,{readActive:active,readChecks:checks});
 assert.equal(r.status,'PASS');assert.equal(r.sourceShaAttested,true);
 assert.equal(JSON.stringify(r).includes(version),false);assert.equal(r.operationalWrites,0);
});
test('untrusted app, partial checks, split traffic, read failure, version mismatch never pass',async()=>{
 for(const mutate of [x=>x.check_runs[0].app.id=1,x=>x.total_count=2]){
  const c=checks();mutate(c);assert.equal((await attestLiveSource(sha,{readActive:active,readChecks:()=>c})).status,'UNKNOWN');
 }
 const split=active();split.activeVersions[0].percentage=50;
 assert.equal((await attestLiveSource(sha,{readActive:()=>split,readChecks:checks})).status,'UNKNOWN');
 assert.equal((await attestLiveSource(sha,{readActive:active,readChecks:()=>{throw Error('private')}})).reason,'GITHUB_CHECK_READ_FAILED');
 const wrong=active();wrong.activeVersions[0].versionId='af451527-4fdd-4f84-ad23-2decfb052cff';
 assert.equal((await attestLiveSource(sha,{readActive:()=>wrong,readChecks:checks})).status,'MISMATCH');
});
test('deployment switch during check lookup invalidates proof',async()=>{
 let n=0;const readActive=()=>{const a=active();if(n++)a.activeDeploymentId='changed';return a;};
 assert.equal((await attestLiveSource(sha,{readActive,readChecks:checks})).reason,'ACTIVE_DEPLOYMENT_CHANGED');
});
test('invalid source performs no reads',async()=>{
 const r=await attestLiveSource('invalid',{readActive:()=>{throw Error('must not call')}});
 assert.equal(r.reason,'SOURCE_SHA_INVALID');
});
