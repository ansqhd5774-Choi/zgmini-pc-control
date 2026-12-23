import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {randomUUID,createHash} from 'node:crypto';
import {executeJob,independentExecutionVersion} from '../controller/engine.mjs';
import {assertIndependentWatchdogOwner} from '../controller/common.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
function fixture(t){
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'independent-engine-'));t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
 const root=path.join(home,'pc-control'),watchdog=path.join(home,'pc-watchdog'),dataRoot=path.join(home,'data');fs.mkdirSync(root);fs.mkdirSync(path.join(watchdog,'receiver'),{recursive:true});fs.mkdirSync(path.join(dataRoot,'pc-writer'),{recursive:true});fs.writeFileSync(path.join(dataRoot,'pc-writer/config.json'),JSON.stringify({source:'a'.repeat(40)}));
 const script=Buffer.from('reviewed Watchdog fixture'),authority={pid:process.pid,nonce:randomUUID()};fs.writeFileSync(path.join(watchdog,'runner-watchdog.mjs'),script);fs.writeFileSync(path.join(watchdog,'receiver/owner.json'),JSON.stringify(authority));fs.writeFileSync(path.join(watchdog,'INSTALL.json'),JSON.stringify({scope:'RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1',sha256:hash(script),independentControllerPolicy:{schema:'ZGMINI_INDEPENDENT_CONTROLLER_POLICY_V1',enabled:true,read:true,grades:['A','B','C']}}));
 const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url)));
 return {root,watchdog,authority,options:{root,policy,host:{dataRoot,controllerSourceSha:'b'.repeat(40),controllerFiles:{'controller/standby.mjs':'c'.repeat(64)}},seat:1,runId:'909001',independentAuthority:authority,queryTask:()=>Buffer.from('fixed task'),retiredTaskEvidence:()=> 'APPROVED_RETIRED_ABSENT'},request:{schema:'ZGMINI_PC_JOB_V1',requestId:'pc-independent-engine-'+randomUUID(),chatId:'independent-engine-fixture',operation:'runner-smoke',sourceRepository:policy.sourceRepository,sourceBranch:'main',sourceSha:'a'.repeat(40)}};
}
test('actual independent Watchdog ownership runs the real Engine without a Supervisor nonce',async t=>{
 const f=fixture(t);assert.equal(independentExecutionVersion,1);const r=await executeJob(f.request,f.options);
 assert.equal(r.report.status,'PASS');assert.equal(r.report.executionRoute,'INDEPENDENT_WATCHDOG');assert.equal(r.report.operationalWrites,0);
 const again=await executeJob(f.request,{...f.options,runId:'909002'});assert.equal(again.report.reused,true);
});
for(const [name,mutate]of [['wrong nonce',f=>f.authority.nonce=randomUUID()],['foreign process',f=>f.authority.pid=process.pid+10000],['changed Watchdog source',f=>fs.writeFileSync(path.join(f.watchdog,'runner-watchdog.mjs'),'drift')],['disabled policy',f=>{const p=path.join(f.watchdog,'INSTALL.json'),m=JSON.parse(fs.readFileSync(p));m.independentControllerPolicy.enabled=false;fs.writeFileSync(p,JSON.stringify(m));}]])test('independent Engine rejects '+name+' before Worker spawn',async t=>{
 const f=fixture(t);mutate(f);const r=await executeJob(f.request,f.options);assert.equal(r.report.status,'BLOCKED');assert.equal(r.report.code,'INDEPENDENT_OWNERSHIP_UNVERIFIED');assert.equal(r.report.workerPid,undefined);
});
test('normal Controller still needs its original Supervisor authority',async t=>{
 const f=fixture(t);const r=await executeJob(f.request,{...f.options,independentAuthority:null});assert.equal(r.report.code,'SUPERVISOR_OWNERSHIP_UNVERIFIED');
});
test('an Issue cannot supply independent authority as a request field',async t=>{
 const f=fixture(t);const r=await executeJob({...f.request,independentAuthority:f.authority},f.options);assert.equal(r.report.code,'REQUEST_FIELDS');assert.equal(r.report.workerPid,undefined);assert.deepEqual(r.report.rejectedFields,['independentAuthority']);assert.deepEqual(r.report.missingFields,[]);
});
