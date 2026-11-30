import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {collectControllerBOperatorDiagnostics} from '../tools/independent-cas-controller-b-operator-diagnostics.mjs';
import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const workflowBlob='d56e7feeeadeb96b5229c324fb6cdb2cbd92e052';
const approved={installedSha:'66b8a66c6112441576917e0ac9fbe4d39cbd5eea',
 targetSha:'15c109dcc2e64a9d2d443f50efc7fe4ce06ff807',
 manifestSha256:'8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a'};
function put(file,bytes){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);}
function fixture(){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-4773-'));
 const roots={control:path.join(temp,'pc-control'),watchdog:path.join(temp,'pc-watchdog'),maintenance:path.join(temp,'pc-maintenance')};
 const appData=path.join(temp,'appdata');
 const watchdogScript=Buffer.from('watchdog-source');
 const controlStartup=Buffer.from('control-startup');
 const maintStartup=Buffer.from('maintenance-startup');
 const bundle={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:[]};
 for(const relative of independentCasFiles){
  const bytes=Buffer.from('bundle:'+relative);
  put(path.join(roots.control,...relative.split('/')),bytes);
  bundle.files.push({path:relative,sha256:sha(bytes)});
 }
 const bundleDigest=sha(Buffer.from(JSON.stringify(bundle)));
 const watchdogPolicy={schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',
  scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,
  repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,
  ownerId:327938088,bundleManifest:bundle,bundleManifestSha256:bundleDigest,
  receiptPathAclSha256:'a'.repeat(64)};
 put(path.join(roots.watchdog,'runner-watchdog.mjs'),watchdogScript);
 put(path.join(roots.watchdog,'INSTALL.json'),Buffer.from(JSON.stringify({
  schema:'ZGMINI_WATCHDOG_INSTALL_V1',sha256:sha(watchdogScript),
  startupSha256:sha(controlStartup),independentCasPolicy:watchdogPolicy
 })));
 put(path.join(appData,'Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_CONTROL.vbs'),controlStartup);
 put(path.join(roots.watchdog,'STATUS.json'),Buffer.from(JSON.stringify({
  state:'HEALTHY',pid:1234,at:new Date().toISOString(),standbyReadyCount:2
 })));
 put(path.join(roots.watchdog,'receiver','owner.json'),Buffer.from(JSON.stringify({pid:1234,nonce:'12345678-1234-4123-8123-123456789abc'})));
 const maintenanceFiles={};
 for(const relative of ['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
  'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs','tools/update.mjs',
  'tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs']){
  const bytes=Buffer.from('maintenance:'+relative);
  put(path.join(roots.maintenance,...relative.split('/')),bytes);
  maintenanceFiles[relative]=sha(bytes);
 }
 put(path.join(appData,'Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),maintStartup);
 const policy={schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',enabled:true,
  workflowId:430972394,workflowBlobSha:workflowBlob,
  workflowPath:'.github/workflows/ci-approval-controller-b.yml',
  repositoryVisibility:'public',...approved};
 const manifest={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',
  sourceSha:'1'.repeat(40),startupSha256:sha(maintStartup),
  files:maintenanceFiles,ciControllerBPolicy:policy};
 put(path.join(roots.maintenance,'MAINTENANCE_INSTALL.json'),Buffer.from(JSON.stringify(manifest)));
 put(path.join(roots.maintenance,'leases','receiver','owner.json'),Buffer.from(JSON.stringify({
  pid:321,nonce:'12345678-1234-4123-8123-123456789abc',bootAt:1000
 })));
 put(path.join(roots.maintenance,'RECEIVER_STATUS.json'),Buffer.from(JSON.stringify({
  pid:321,status:'LISTENING',at:new Date().toISOString()
 })));
 put(path.join(roots.maintenance,'receivers','12345678-1234-4123-8123-123456789abc.json'),Buffer.from(JSON.stringify({
  schema:'ZGMINI_PC_RECEIVER_ORIGIN_V1',pid:321,nonce:'12345678-1234-4123-8123-123456789abc',
  bootAt:1000,sourceSha:manifest.sourceSha,startupSha256:manifest.startupSha256
 })));
 return {temp,roots,appData};
}
const call=f=>collectControllerBOperatorDiagnostics({
 platform:'win32',env:{APPDATA:f.appData},hostname:'OPERATOR-PC',
 layout:f.roots,now:Date.now()
});
test('known isolated PC and CI/Runner contexts are rejected before filesystem inspection',()=>{
 const isolated=collectControllerBOperatorDiagnostics({platform:'win32',hostname:'DESKTOP-N62L0NG',env:{},io:{}});
 assert.equal(isolated.status,'BLOCKED');assert.equal(isolated.code,'KNOWN_ISOLATED_HOST_DENIED');
 const runner=collectControllerBOperatorDiagnostics({platform:'win32',hostname:'OPERATOR-PC',
  env:{RUNNER_NAME:'zgmini-handoff-ci-isolated'},io:{}});
 assert.equal(runner.status,'BLOCKED');assert.equal(runner.code,'CI_OR_RUNNER_HOST_DENIED');
 const actions=collectControllerBOperatorDiagnostics({platform:'win32',hostname:'OPERATOR-PC',
  env:{GITHUB_ACTIONS:'true'},io:{}});
 assert.equal(actions.status,'BLOCKED');assert.equal(actions.code,'CI_OR_RUNNER_HOST_DENIED');
});
test('diagnostics report the installed 11-module bundle and exact current workflow pin without writes',()=>{
 const f=fixture();
 try{
  const r=call(f);
  assert.equal(r.status,'OBSERVED');
  assert.equal(r.watchdog.expectedBundleModules,11);
  assert.equal(r.watchdog.pinnedBundleModules,11);
  assert.equal(r.watchdog.bundleFilesMatching,11);
  assert.equal(r.watchdog.bundleFileSetMatches,true);
  assert.equal(r.watchdog.watchdogSourceMatchesManifest,true);
  assert.equal(r.watchdog.startupState,'MATCH');
  assert.equal(r.watchdog.statusState,'HEALTHY');
  assert.equal(r.watchdog.heartbeatFresh,true);
  assert.equal(r.watchdog.ownerStatusMatch,true);
  assert.equal(r.watchdog.standbyReadyCount,2);
  assert.equal(r.maintenance.runtimeMatching,7);
  assert.equal(r.maintenance.runtimeAllMatch,true);
  assert.equal(r.maintenance.startupState,'MATCH');
  assert.equal(r.maintenance.policyState,'VALID_FORMAT_ONLY');
  assert.equal(r.maintenance.workflowPinMatchesCurrentMain,true);
  assert.equal(r.maintenance.matchesApproved4764Effect.installedSha,true);
  assert.equal(r.maintenance.matchesApproved4764Effect.targetSha,true);
  assert.equal(r.maintenance.matchesApproved4764Effect.manifestSha256,true);
  assert.equal(r.maintenance.receiverOwnerState,'OWNER_STATUS_MATCH');
  assert.equal(r.maintenance.receiverProofState,'MATCHES_OWNER_AND_MANIFEST');
  assert.equal(r.maintenance.receiverWmiIdentityVerified,false);
  assert.deepEqual(r.limits,{executionAuthorized:false,operationalWrites:0,networkCalls:0,
   processExecutions:0,aclWrites:0,taskWrites:0,requestReplays:0});
 }finally{fs.rmSync(f.temp,{recursive:true,force:true});}
});
test('ten-module historical installation is explicitly mismatched, not called healthy',()=>{
 const f=fixture();
 try{
  const file=path.join(f.roots.watchdog,'INSTALL.json');
  const install=JSON.parse(fs.readFileSync(file,'utf8'));
  install.independentCasPolicy.bundleManifest.files.pop();
  install.independentCasPolicy.bundleManifestSha256=sha(Buffer.from(JSON.stringify(install.independentCasPolicy.bundleManifest)));
  fs.writeFileSync(file,JSON.stringify(install));
  const r=call(f);
  assert.equal(r.watchdog.pinnedBundleModules,10);
  assert.equal(r.watchdog.bundleFileSetMatches,false);
  assert.equal(r.watchdog.bundleFilesMatching,0);
 }finally{fs.rmSync(f.temp,{recursive:true,force:true});}
});
test('stale workflow blob and changed runtime bytes are reported without being repaired',()=>{
 const f=fixture();
 try{
  const manifestPath=path.join(f.roots.maintenance,'MAINTENANCE_INSTALL.json');
  const m=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  m.ciControllerBPolicy.workflowBlobSha='e'.repeat(40);
  fs.writeFileSync(manifestPath,JSON.stringify(m));
  const changed=path.join(f.roots.maintenance,'tools','maintenance-agent.mjs');
  fs.writeFileSync(changed,'tampered');
  const r=call(f);
  assert.equal(r.maintenance.workflowPinMatchesCurrentMain,false);
  assert.equal(r.maintenance.runtimeMatching,6);
  assert.equal(r.maintenance.runtimeAllMatch,false);
 }finally{fs.rmSync(f.temp,{recursive:true,force:true});}
});
test('missing installation evidence stays UNKNOWN and no source data is emitted',()=>{
 const f=fixture();
 try{
  fs.rmSync(path.join(f.roots.maintenance,'MAINTENANCE_INSTALL.json'));
  const r=call(f);
  assert.equal(r.maintenance.manifestState,'ABSENT');
  const serialized=JSON.stringify(r);
  assert.doesNotMatch(serialized,/OPERATOR-PC|1234|321|12345678-1234|maintenance-startup|privateNote/i);
 }finally{fs.rmSync(f.temp,{recursive:true,force:true});}
});
