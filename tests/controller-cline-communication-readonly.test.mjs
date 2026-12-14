import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EventEmitter} from 'node:events';
import {inspectClineCommunicationReadonly,sanitizeClineCapability,readLocalOllamaVersion,readLocalOllamaModels} from '../controller/cline-communication-readonly.mjs';
import {runOperation} from '../controller/operations.mjs';
import {publicPcReportProjection} from '../controller/common.mjs';
const fixture={schema:'ZGMINI_CLINE_CAPABILITY_V1',cliDiscovered:true,launcherKind:'CMD_WRAPPER',launcherSha256:'a'.repeat(64),extensionCount:1,npmLauncherFound:true,profileScan:'COMPLETE',helpers:{'zg-issue.ps1':true,'zg-pack.ps1':true,'zg-report.ps1':true},providerTimeoutStatus:'VALID',providerTimeoutMs:30000};
const observed={status:'PASS',stdout:JSON.stringify(fixture)};
test('fixed A operation is registered and returns evidence without claiming Cline executed',async()=>{
 const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 assert.deepEqual(policy.operations['cline-communication-readonly'],{grade:'A',timeoutSeconds:60,resource:'light'});
 const r=await runOperation({operation:'cline-communication-readonly'},{clineCommunicationOptions:{run:async script=>{
  assert.match(script,/Get-Command -Name cline/);assert.match(script,/\.cline\\\\data\\\\settings\\\\providers\.json/);assert.match(script,/ReparsePoint/);assert.doesNotMatch(script,/Invoke-Expression|Start-Process|cline --json/);return observed;
 },ollama:async()=>({status:'REACHABLE',majorVersion:0,minorVersion:9,patchVersion:1}),models:async()=>({status:'REACHABLE',modelCount:1,targetModelInstalled:true})}});
 assert.equal(r.status,'PASS');assert.equal(r.cli.kind,'CMD_WRAPPER');assert.equal(r.clineMessageSent,false);
 assert.equal(r.npm.status,'FOUND');assert.equal(r.ollamaModels.modelCount,1);
 assert.equal(r.modelInferenceCalls,0);assert.equal(r.operationalWrites,0);
 const pub=publicPcReportProjection({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-1-1-seat-1',requestId:'pc-cline-fixture',operation:'cline-communication-readonly',status:r.status,code:r.code,result:r});
 assert.equal(pub.result.cli.launcherSha256,'a'.repeat(64));assert.equal(pub.result.ollama.status,'REACHABLE');
 assert.equal(pub.result.clineMessageSent,false);
 assert.equal(pub.result.helpers['zg-report.ps1'],true);assert.equal(pub.result.ollamaModels.targetModelInstalled,true);
});
test('missing CLI is not a communication success and failed Windows query is unknown',async()=>{
 const absent={...fixture,cliDiscovered:false,launcherKind:'NOT_FOUND',launcherSha256:null};
 assert.equal(sanitizeClineCapability(absent).cli.status,'NOT_FOUND');
 assert.equal(sanitizeClineCapability({...fixture,launcherSha256:'raw private data'}),null);
 const fail=await inspectClineCommunicationReadonly({run:async()=>({status:'STATE_UNKNOWN'}),ollama:async()=>{throw Error('must not run')}});
 assert.equal(fail.status,'STATE_UNKNOWN');assert.equal(fail.clineMessageSent,false);
});
test('Ollama observation uses only fixed loopback GET and bounded version',async()=>{
 const r=await readLocalOllamaVersion({request:(opts,cb)=>{
  assert.equal(opts.hostname,'127.0.0.1');assert.equal(opts.port,11434);assert.equal(opts.path,'/api/version');assert.equal(opts.method,'GET');
  const req=new EventEmitter();req.destroy=()=>{};req.end=()=>{const res=new EventEmitter();res.statusCode=200;res.resume=()=>{};cb(res);res.emit('data',Buffer.from('{"version":"0.9.1"}'));res.emit('end');};return req;
 }});
 assert.deepEqual(r,{status:'REACHABLE',majorVersion:0,minorVersion:9,patchVersion:1});
});

test('npm default paths distinguish missing and incomplete observation',()=>{
 assert.equal(sanitizeClineCapability({...fixture,npmLauncherFound:false,profileScan:'COMPLETE'}).npm.status,'NOT_FOUND_IN_DEFAULT_PATHS');
 assert.equal(sanitizeClineCapability({...fixture,npmLauncherFound:false,profileScan:'PARTIAL'}).npm.status,'UNKNOWN');
});
test('model list exposes only the target-model presence boolean',async()=>{
 const r=await readLocalOllamaModels({request:(opts,cb)=>{
  assert.equal(opts.hostname,'127.0.0.1');assert.equal(opts.port,11434);assert.equal(opts.path,'/api/tags');assert.equal(opts.method,'GET');
  const req=new EventEmitter();req.destroy=()=>{};req.end=()=>{const res=new EventEmitter();res.statusCode=200;res.resume=()=>{};cb(res);res.emit('data',Buffer.from(JSON.stringify({models:[{name:'llama3:8b',digest:'not returned'},{model:'qwen3:8b',digest:'also private'}]})));res.emit('end');};return req;
 }});
 assert.deepEqual(r,{status:'REACHABLE',modelCount:2,targetModelInstalled:true});
 assert.equal(Object.hasOwn(r,'names'),false);
});
test('target-model presence is UNKNOWN when any model entry has no valid identifier',async()=>{
 const r=await readLocalOllamaModels({request:(opts,cb)=>{
  const req=new EventEmitter();req.destroy=()=>{};req.end=()=>{const res=new EventEmitter();res.statusCode=200;res.resume=()=>{};cb(res);res.emit('data',Buffer.from(JSON.stringify({models:[{name:'qwen3:8b'},{}]})));res.emit('end');};return req;
 }});
 assert.deepEqual(r,{status:'REACHABLE',modelCount:2,targetModelInstalled:null});
});

test('provider timeout sanitizer exposes only a bounded numeric value',()=>{
 const result=sanitizeClineCapability({...fixture,
  providerTimeoutStatus:'VALID',providerTimeoutMs:180000});
 assert.deepEqual(result.providerTimeout,{status:'VALID',timeoutMs:180000});
 assert.equal(JSON.stringify(result).includes('baseUrl'),false);
 assert.equal(JSON.stringify(result).includes('apiKey'),false);
});
test('provider timeout distinguishes missing, unavailable, and invalid without a value',()=>{
 for(const status of ['FILE_NOT_FOUND','VALUE_NOT_FOUND','INVALID','READ_FAILED']){
  const result=sanitizeClineCapability({...fixture,providerTimeoutStatus:status,providerTimeoutMs:null});
  assert.deepEqual(result.providerTimeout,{status,timeoutMs:null});
 }
});
test('provider timeout rejects strings, booleans, fractions, and out-of-range values',()=>{
 for(const value of ['30000',true,1.5,0,3600001,Number.MAX_SAFE_INTEGER]){
  assert.equal(sanitizeClineCapability({...fixture,providerTimeoutStatus:'VALID',providerTimeoutMs:value}),null);
 }
});
test('provider timeout requires a recognized status and null for non-valid states',()=>{
 assert.equal(sanitizeClineCapability({...fixture,providerTimeoutStatus:'UNKNOWN',providerTimeoutMs:null}),null);
 assert.equal(sanitizeClineCapability({...fixture,providerTimeoutStatus:'READ_FAILED',providerTimeoutMs:30000}),null);
});
