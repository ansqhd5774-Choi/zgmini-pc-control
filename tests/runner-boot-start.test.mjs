import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {provenPriorBootRunnerExit,verifyRunnerStartController,acquireRunnerStartAdmission,
 readWindowsBootStartedAt} from '../tools/runner-watchdog.mjs';
import {runnerStartCommand} from '../tools/runner-start-preflight.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const old=Date.parse('2026-12-15T18:00:00Z'),boot=old+86400000;
const prior=()=>({owner:{pid:33060,nonce:'55d2e1d2-baaa-44c1-a730-ec12a63cd3c9',
 at:new Date(old).toISOString(),bootAt:old-100000},
 heartbeat:{pid:33060,at:new Date(old+1000).toISOString(),children:[{seat:1,pid:32208},{seat:2,pid:49544}]},
 bootStartedAt:boot,now:boot+100000,pidAlive:()=>false});
test('partial two-child prior-boot record qualifies only with known exited identities',()=>{
 assert.equal(provenPriorBootRunnerExit(prior()),true);
 for(const change of [{bootStartedAt:null},{bootStartedAt:old},{bootStartedAt:boot+200000},
  {pidAlive:()=>true},{pidAlive:()=>null},{owner:null}])
  assert.equal(provenPriorBootRunnerExit({...prior(),...change}),false);
 const wrong=prior();wrong.heartbeat.pid++;assert.equal(provenPriorBootRunnerExit(wrong),false);
 const duplicate=prior();duplicate.heartbeat.children[1].seat=1;
 assert.equal(provenPriorBootRunnerExit(duplicate),false);
 const liveChild=prior();liveChild.pidAlive=pid=>pid===49544?true:false;
 assert.equal(provenPriorBootRunnerExit(liveChild),false);
 const sameBoot=prior();sameBoot.heartbeat.at=new Date(boot+1000).toISOString();
 assert.equal(provenPriorBootRunnerExit(sameBoot),false);
});
test('boot timestamp observation is fixed/read-only and uncertainty never becomes proof',()=>{
 assert.equal(readWindowsBootStartedAt({platform:'win32',run:(exe,args,opts)=>{
  assert.match(args.at(-1),/Win32_OperatingSystem/);assert.equal(opts.windowsHide,true);
  assert.equal(opts.timeout,15000);return new Date(boot).toISOString();
 }}),boot);
 assert.equal(readWindowsBootStartedAt({platform:'win32',run:()=>{throw Error('no WMI');}}),null);
 assert.equal(readWindowsBootStartedAt({platform:'linux'}),null);
});
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-runner-start-'));
 t.after(()=>{assert.equal(path.dirname(path.resolve(root)),path.resolve(os.tmpdir()));fs.rmSync(root,{recursive:true,force:true});});
 return root;
}
function hostFixture(t){
 const root=fixture(t);fs.mkdirSync(path.join(root,'controller'));
 const body=Buffer.from('export const version=1;');fs.writeFileSync(path.join(root,'controller/entry.mjs'),body);
 const host={schema:'ZGMINI_PC_HOST_V1',controllerSourceSha:'a'.repeat(40),controllerFiles:{'controller/entry.mjs':hash(body)}};
 const bytes=Buffer.from(JSON.stringify(host));fs.writeFileSync(path.join(root,'host.json'),bytes);
 const helper=path.join(root,'verifier.mjs');fs.writeFileSync(helper,'VERIFIED_HELPER');
 const installed={externalRuntimeManifestPins:{controller:{schema:host.schema,sourceSha:host.controllerSourceSha,sha256:hash(bytes)}},
  recoveryLane:{runtimeVerifierSha256:hash(fs.readFileSync(helper))}};
 return {root,host,installed,helper};
}
test('unchanged pin verifies current bytes; approved new source reuses registered-tree verifier',async t=>{
 const x=hostFixture(t),before=JSON.stringify(x.installed);
 assert.equal((await verifyRunnerStartController({...x,loadHelper:()=>{throw Error('not required');}})).code,'EXISTING_PIN_VERIFIED');
 x.installed.externalRuntimeManifestPins.controller.sha256='b'.repeat(64);
 const unchanged=JSON.stringify(x.installed);let called=0;
 const result=await verifyRunnerStartController({...x,loadHelper:async()=>({verifyRegisteredPublicAController:async({host,readLocal})=>{
  called++;assert.equal(host.controllerSourceSha,x.host.controllerSourceSha);
  assert.equal(hash(readLocal('controller/entry.mjs')),host.controllerFiles['controller/entry.mjs']);
  return {status:'PASS',controllerSourceSha:host.controllerSourceSha};
 }})});
 assert.equal(result.code,'REGISTERED_SOURCE_VERIFIED');assert.equal(called,1);
 assert.equal(JSON.stringify(x.installed),unchanged);assert.notEqual(before,unchanged);
});
test('changed installed source, helper drift and unregistered source fail closed',async t=>{
 const x=hostFixture(t);fs.writeFileSync(path.join(x.root,'controller/entry.mjs'),'changed');
 await assert.rejects(verifyRunnerStartController(x),/CONTROLLER_HASH_MISMATCH/);
 const y=hostFixture(t);y.installed.externalRuntimeManifestPins.controller.sha256='0'.repeat(64);
 fs.writeFileSync(y.helper,'tampered');await assert.rejects(verifyRunnerStartController(y),/RUNNER_START_VERIFIER_DRIFT/);
 const z=hostFixture(t);z.installed.externalRuntimeManifestPins.controller.sha256='0'.repeat(64);
 await assert.rejects(verifyRunnerStartController({...z,loadHelper:async()=>({verifyRegisteredPublicAController:async()=>({status:'UNKNOWN'})})}),/RUNNER_START_CONTROLLER_NOT_REGISTERED/);
});
test('automatic/manual admission excludes a competing start and preserves dead claim bytes',t=>{
 const root=fixture(t),release=acquireRunnerStartAdmission({root});
 assert.throws(()=>acquireRunnerStartAdmission({root,pidAlive:()=>true}),/RUNNER_START_IN_PROGRESS/);
 release();const directory=path.join(root,'runner-start-admission');fs.mkdirSync(directory);
 const bytes=Buffer.from(JSON.stringify({pid:99999,nonce:'55d2e1d2-baaa-44c1-a730-ec12a63cd3c9',at:new Date(old).toISOString()}));
 fs.writeFileSync(path.join(directory,'owner.json'),bytes);
 const next=acquireRunnerStartAdmission({root,pidAlive:()=>false});
 const archive=fs.readdirSync(root).find(p=>p.startsWith('runner-start-admission.dead-'));
 assert.ok(archive);assert.deepEqual(fs.readFileSync(path.join(root,archive,'owner.json')),bytes);next();
});
test('manual check imports only pinned runtime, never starts and returns no private owner',async t=>{
 const root=fixture(t),script=path.join(root,'runner-watchdog.mjs');fs.writeFileSync(script,'PINNED');
 fs.writeFileSync(path.join(root,'INSTALL.json'),JSON.stringify({sha256:hash(fs.readFileSync(script))}));
 let starts=0;const load=async()=>({prepareRunnerSupervisorStart:async()=>({status:'PASS',code:'READY',startNeeded:true,owner:{nonce:'PRIVATE'}}),
  startVerifiedRunnerSupervisor:async()=>{starts++;return {status:'STARTING',code:'STARTED'};}});
 const result=await runnerStartCommand('--check',{root,load});
 assert.equal(starts,0);assert.equal(result.startNeeded,true);assert.doesNotMatch(JSON.stringify(result),/PRIVATE|owner/);
 fs.writeFileSync(script,'DRIFT');await assert.rejects(runnerStartCommand('--start',{root,load}),/WATCHDOG_SOURCE_DRIFT/);
 assert.equal(starts,0);
});
