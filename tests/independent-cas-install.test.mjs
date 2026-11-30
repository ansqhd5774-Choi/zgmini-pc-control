import test from 'node:test';
import assert from 'node:assert/strict';
import {validateInstallApproval,installSourceFiles,main,validateRefreshApplyEvent} from '../tools/independent-cas-install.mjs';
const good=()=>({schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',approved:true,scope:'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION',sourceSha:'a'.repeat(40),preimageManifestSha256:'b'.repeat(64),preimageSourceSha256:'c'.repeat(64),receiptPathAclSha256:'d'.repeat(64),requestId:'12345678-1234-4234-8234-123456789abc',files:Object.fromEntries(installSourceFiles.map(p=>[p,'e'.repeat(64)]))});
test('operator installation binds all transitive source and exact preimage',()=>assert.equal(validateInstallApproval(good()).approved,true));
test('unapproved, missing trust pin, alias path and omitted dependency are rejected',()=>{
 for(const mutate of [a=>a.approved=false,a=>delete a.receiptPathAclSha256,a=>a.files['../escape.mjs']='f'.repeat(64),a=>delete a.files['tools/independent-cas-bundle-verifier.mjs'],a=>delete a.files['watchdog-b/upgrade.mjs'],a=>a.requestId='reused']){
  const a=good();mutate(a);assert.throws(()=>validateInstallApproval(a));
 }
});
test('Actions cannot invoke operator prepare or installation',async()=>{
 const prior=process.env.GITHUB_ACTIONS;try{process.env.GITHUB_ACTIONS='true';await assert.rejects(main(['--prepare']),/INSTALL_OPERATOR_ONLY/);}finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}
});

import {createHash} from 'node:crypto';
import {legacyIndependentCasFiles,priorWriterCasFiles,currentWriterCasFiles,validateTenModuleUpgradePreimage,validateSixteenModuleRefreshPreimage} from '../tools/independent-cas-install.mjs';
const digest=x=>createHash('sha256').update(x).digest('hex');
function legacyPreimage(){
 const files=Object.fromEntries(legacyIndependentCasFiles.map((p,i)=>[p,String(i+1).repeat(64).slice(0,64)]));
 const bundle={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:legacyIndependentCasFiles.map(path=>({path,sha256:files[path]}))};
 const manifest={independentCasPolicy:{schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',
  scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',
  repositoryId:1442936296,ownerId:327938088,bundleManifest:bundle,
  bundleManifestSha256:digest(Buffer.from(JSON.stringify(bundle))),receiptPathAclSha256:'f'.repeat(64)}};
 return {manifest,files};
}
test('ten-module to eleven-module upgrade requires the exact ordered installed bundle preimage',()=>{
 const {manifest,files}=legacyPreimage();
 assert.equal(validateTenModuleUpgradePreimage(manifest,files,false),true);
 assert.equal(validateTenModuleUpgradePreimage(manifest,Object.fromEntries(Object.entries(files).reverse()),false),true);
 assert.equal(validateTenModuleUpgradePreimage(manifest,files,true),false);
});
test('upgrade preimage fails closed on a missing, reordered, extra, or drifted module',()=>{
 const {manifest,files}=legacyPreimage();
 const missing={...files};delete missing[legacyIndependentCasFiles[0]];
 assert.equal(validateTenModuleUpgradePreimage(manifest,missing,false),false);
 const reordered={...manifest,independentCasPolicy:{...manifest.independentCasPolicy,
  bundleManifest:{...manifest.independentCasPolicy.bundleManifest,
   files:[...manifest.independentCasPolicy.bundleManifest.files].reverse()}}};
 reordered.independentCasPolicy.bundleManifestSha256=digest(Buffer.from(JSON.stringify(reordered.independentCasPolicy.bundleManifest)));
 assert.equal(validateTenModuleUpgradePreimage(reordered,files,false),false);
 const drifted={...files,[legacyIndependentCasFiles[1]]:'0'.repeat(64)};
 assert.equal(validateTenModuleUpgradePreimage(manifest,drifted,false),false);
 assert.equal(validateTenModuleUpgradePreimage({...manifest,independentCasPolicy:{
  ...manifest.independentCasPolicy,bundleManifest:{...manifest.independentCasPolicy.bundleManifest,
   files:[...manifest.independentCasPolicy.bundleManifest.files,{path:'extra.mjs',sha256:'a'.repeat(64)}]}}},
  files,false),false);
});
test('upgrade approval requires ten-file preimage pins; initial approval remains compatible',()=>{
 const {manifest,files}=legacyPreimage();
 const a={...good(),mode:'UPGRADE_10_TO_11',
  preimageBundleManifestSha256:manifest.independentCasPolicy.bundleManifestSha256,
  preimageBundleFiles:files,preflightIssueNumber:4857,
  preflightRequestId:'9d3c69a7-6f16-40cb-82e7-b7d8a8c5f61c',
  preflightSourceSha:'a'.repeat(40),
  approvalBasis:'Owner approved one exact 16-module refresh for #4773 using the verified read-only preflight.'};
 assert.equal(validateInstallApproval(a).mode,'UPGRADE_10_TO_11');
 for(const mutate of [x=>delete x.preimageBundleFiles[legacyIndependentCasFiles[0]],
  x=>x.preimageBundleManifestSha256='z'.repeat(64),x=>x.mode='UNKNOWN']){
  const bad={...a,preimageBundleFiles:{...a.preimageBundleFiles}};mutate(bad);
  assert.throws(()=>validateInstallApproval(bad));
 }
 assert.equal(validateInstallApproval(good()).approved,true);
});
test('upgrade prepare is operator-only and performs no Actions-host preparation',async()=>{
 const prior=process.env.GITHUB_ACTIONS;
 try{process.env.GITHUB_ACTIONS='true';await assert.rejects(main(['--prepare-upgrade']),/INSTALL_OPERATOR_ONLY/);}
 finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}
});

test('upgrade source pin set includes the new Controller B observation module',()=>{
 assert.ok(installSourceFiles.includes('tools/independent-controller-b-observation.mjs'));
});

function writerBundle16(){
 const files=Object.fromEntries(currentWriterCasFiles.map((p,i)=>[p,(i+1).toString(16).padStart(2,'0').repeat(32)]));
 const bundle={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',
  files:currentWriterCasFiles.map(path=>({path,sha256:files[path]}))};
 const manifest={independentCasPolicy:{schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',
  scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',
  repositoryId:1442936296,ownerId:327938088,bundleManifest:bundle,
  bundleManifestSha256:digest(Buffer.from(JSON.stringify(bundle))),receiptPathAclSha256:'f'.repeat(64)}};
 return {manifest,files};
}
test('sixteen-module in-place refresh requires the exact ordered current bundle preimage',()=>{
 const {manifest,files}=writerBundle16();
 assert.equal(currentWriterCasFiles.length,16);
 assert.equal(priorWriterCasFiles.length,11);
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,files,false),true);
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,Object.fromEntries(Object.entries(files).reverse()),false),true);
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,files,true),false);
});
test('sixteen-module refresh rejects missing, reordered, extra or drifted installed files',()=>{
 const {manifest,files}=writerBundle16();
 const missing={...files};delete missing[currentWriterCasFiles[0]];
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,missing,false),false);
 const drifted={...files,[currentWriterCasFiles[1]]:'0'.repeat(64)};
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,drifted,false),false);
 const reordered={...manifest,independentCasPolicy:{...manifest.independentCasPolicy,
  bundleManifest:{...manifest.independentCasPolicy.bundleManifest,
   files:[...manifest.independentCasPolicy.bundleManifest.files].reverse()}}};
 reordered.independentCasPolicy.bundleManifestSha256=digest(Buffer.from(JSON.stringify(reordered.independentCasPolicy.bundleManifest)));
 assert.equal(validateSixteenModuleRefreshPreimage(reordered,files,false),false);
 const extra={...files,'unexpected.mjs':'a'.repeat(64)};
 assert.equal(validateSixteenModuleRefreshPreimage(manifest,extra,false),false);
});
test('sixteen-module refresh approval binds all 16 preimage hashes and fixed source set',()=>{
 const {manifest,files}=writerBundle16();
 const approval={...good(),mode:'UPGRADE_16_TO_16_WRITER_A',
  preimageBundleManifestSha256:manifest.independentCasPolicy.bundleManifestSha256,
  preimageBundleFiles:files,preflightIssueNumber:4857,
  preflightRequestId:'9d3c69a7-6f16-40cb-82e7-b7d8a8c5f61c',
  preflightSourceSha:'a'.repeat(40),
  approvalBasis:'Owner approved one exact 16-module refresh for #4773 using the verified read-only preflight.'};
 assert.equal(validateInstallApproval(approval).mode,'UPGRADE_16_TO_16_WRITER_A');
 const missing={...approval,preimageBundleFiles:{...files}};
 delete missing.preimageBundleFiles[currentWriterCasFiles[5]];
 assert.throws(()=>validateInstallApproval(missing));
 assert.throws(()=>validateInstallApproval({...approval,mode:'UPGRADE_16_TO_11_WRITER_A'}));
});
test('Actions cannot invoke sixteen-module refresh preparation',async()=>{
 const prior=process.env.GITHUB_ACTIONS;
 try{process.env.GITHUB_ACTIONS='true';await assert.rejects(main(['--prepare-writer-refresh']),/INSTALL_OPERATOR_ONLY/);}
 finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}
});

import {validateRefreshPreflightEvent} from '../tools/independent-cas-install.mjs';
function preflightEvent(){
 const request={schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',
  operation:'writer-bundle-refresh-preimage-readonly',
  requestId:'12345678-1234-4234-8234-123456789abc'};
 return {event:{action:'opened',
  repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control',id:1442936296,
   owner:{id:327938088},private:false},
  sender:{login:'ansqhd5774-Choi',id:327938088},
  issue:{number:99,title:'pc-independent-cas-refresh-preimage',
   user:{login:'ansqhd5774-Choi',id:327938088},
   labels:[{name:'pc-maintenance'}],body:JSON.stringify(request)}},
  env:{GITHUB_ACTIONS:'true',GITHUB_EVENT_NAME:'issues',GITHUB_EVENT_ACTION:'opened',
   GITHUB_RUN_ATTEMPT:'1',GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',
   GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_ACTOR_ID:'327938088',
   GITHUB_WORKFLOW_REF:'ansqhd5774-Choi/zgmini-pc-control/.github/workflows/pc-independent-cas-refresh-preflight.yml@refs/heads/main',
   RUNNER_OS:'Windows',RUNNER_ARCH:'X64',RUNNER_NAME:'zgmini-pc-05'}};
}
test('approved read-only refresh preflight admits only the owner issue on one of six operating seats',()=>{
 const x=preflightEvent();assert.deepEqual(validateRefreshPreflightEvent(x),{
  requestId:'12345678-1234-4234-8234-123456789abc',issueNumber:99,runnerName:'zgmini-pc-05'});
 for(const mutate of [
  x=>x.env.RUNNER_NAME='isolated-runner',
  x=>x.env.GITHUB_RUN_ATTEMPT='2',
  x=>x.env.GITHUB_WORKFLOW_REF='other/workflow',
  x=>x.event.repository.private=true,
  x=>x.event.sender.id=7,
  x=>x.event.issue.title='pc-job',
  x=>x.event.issue.labels=[],
  x=>{const r=JSON.parse(x.event.issue.body);r.command='whoami';x.event.issue.body=JSON.stringify(r);}
 ]){
  const bad=preflightEvent();mutate(bad);assert.equal(validateRefreshPreflightEvent(bad),null);
 }
});

test('16-module refresh approval source contract includes the exact preflight workflow and reporter',()=>{
 assert.ok(installSourceFiles.includes('tools/independent-cas-refresh-preflight-report.mjs'));
 assert.ok(installSourceFiles.includes('.github/workflows/pc-independent-cas-refresh-preflight.yml'));
});

function applyRequest(){
 return {schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_APPLY_V1',
  operation:'writer-bundle-refresh-apply',
  requestId:'12345678-1234-4234-8234-123456789abc',
  approvalManifestSha256:'a'.repeat(64),
  preflightIssueNumber:4857,
  preflightRequestId:'9d3c69a7-6f16-40cb-82e7-b7d8a8c5f61c',
  preflightSourceSha:'dace3cf8ad2181ddf9746f3c1a98bbfcdf58ca3a'};
}
function applyEvent(){
 const request=applyRequest();
 return {event:{action:'opened',repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control',
  id:1442936296,owner:{id:327938088},private:false},
  sender:{login:'ansqhd5774-Choi',id:327938088},
  issue:{number:5001,title:'pc-independent-cas-refresh-apply-once',
   user:{login:'ansqhd5774-Choi',id:327938088},labels:[{name:'pc-maintenance'}],
   body:JSON.stringify(request)}},
 env:{GITHUB_ACTIONS:'true',GITHUB_EVENT_NAME:'issues',GITHUB_EVENT_ACTION:'opened',
  GITHUB_RUN_ATTEMPT:'1',GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',
  GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_ACTOR_ID:'327938088',
  GITHUB_WORKFLOW_REF:'ansqhd5774-Choi/zgmini-pc-control/.github/workflows/pc-independent-cas-refresh-apply-once.yml@refs/heads/main',
  RUNNER_OS:'Windows',RUNNER_ARCH:'X64',RUNNER_NAME:'zgmini-pc-04'}};
}
test('16-module apply admission requires one exact Owner issue, workflow, attempt and operational seat',()=>{
 const x=applyEvent();
 assert.deepEqual(validateRefreshApplyEvent(x),{...applyRequest(),issueNumber:5001,runnerName:'zgmini-pc-04'});
 for(const mutate of [
  x=>x.env.RUNNER_NAME='isolated-runner',
  x=>x.env.GITHUB_RUN_ATTEMPT='2',
  x=>x.env.GITHUB_WORKFLOW_REF='other/workflow',
  x=>x.event.repository.private=true,
  x=>x.event.sender.id=1,
  x=>x.event.issue.title='pc-job',
  x=>x.event.issue.labels=[],
  x=>{const b=JSON.parse(x.event.issue.body);b.command='whoami';x.event.issue.body=JSON.stringify(b);},
  x=>{const b=JSON.parse(x.event.issue.body);b.approvalManifestSha256='0'.repeat(63);x.event.issue.body=JSON.stringify(b);}
 ]){
  const bad=applyEvent();mutate(bad);assert.equal(validateRefreshApplyEvent(bad),null);
 }
});
test('16-module apply authorization requires the exact matching preflight in the signed approval',()=>{
 const {manifest,files}=writerBundle16();
 const a={...good(),mode:'UPGRADE_16_TO_16_WRITER_A',
  preimageBundleManifestSha256:manifest.independentCasPolicy.bundleManifestSha256,
  preimageBundleFiles:files,preflightIssueNumber:4857,
  preflightRequestId:'9d3c69a7-6f16-40cb-82e7-b7d8a8c5f61c',
  preflightSourceSha:'a'.repeat(40),
  approvalBasis:'Owner authorized the exact 16-module independent Watchdog refresh for #4773.'};
 assert.equal(validateInstallApproval(a).mode,'UPGRADE_16_TO_16_WRITER_A');
 for(const mutate of [
  x=>delete x.preflightIssueNumber,
  x=>x.preflightRequestId='reused',
  x=>x.preflightSourceSha='b'.repeat(40),
  x=>delete x.approvalBasis
 ]){
  const bad={...a,preimageBundleFiles:{...files}};mutate(bad);
  assert.throws(()=>validateInstallApproval(bad));
 }
});
test('Actions cannot invoke 16-module apply without the exact approved Owner event',async()=>{
 const prior=process.env.GITHUB_ACTIONS;
 try{process.env.GITHUB_ACTIONS='true';await assert.rejects(main(['--apply','12345678-1234-4234-8234-123456789abc']),/INSTALL_OPERATOR_ONLY/);}
 finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}
});
test('refresh apply workflow and reporter are both included in the immutable install source set',()=>{
 assert.ok(installSourceFiles.includes('tools/independent-cas-refresh-apply-report.mjs'));
 assert.ok(installSourceFiles.includes('tools/independent-cas-refresh-apply-runner.mjs'));
 assert.ok(installSourceFiles.includes('.github/workflows/pc-independent-cas-refresh-apply-once.yml'));
});
