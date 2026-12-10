import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EventEmitter} from 'node:events';
import {inspectClineCommunicationReadonly,sanitizeClineCapability,readLocalOllamaVersion,readLocalOllamaModels} from '../controller/cline-communication-readonly.mjs';
import {runOperation} from '../controller/operations.mjs';
import {publicPcReportProjection} from '../controller/common.mjs';
const fixture={schema:'ZGMINI_CLINE_CAPABILITY_V1',cliDiscovered:true,launcherKind:'CMD_WRAPPER',launcherSha256:'a'.repeat(64),extensionCount:1,npmLauncherFound:true,profileScan:'COMPLETE',helpers:{'zg-issue.ps1':true,'zg-pack.ps1':true,'zg-report.ps1':true}};
const observed={status:'PASS',stdout:JSON.stringify(fixture)};
test('fixed A operation is registered and returns evidence without claiming Cline executed',async()=>{
 const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 assert.deepEqual(policy.operations['cline-communication-readonly'],{grade:'A',timeoutSeconds:60,resource:'light'});
 const r=await runOperation({operation:'cline-communication-readonly'},{clineCommunicationOptions:{run:async script=>{
  assert.match(script,/Get-Command -Name cline/);assert.doesNotMatch(script,/Invoke-Expression|Start-Process|cline --json/);return observed;
 },ollama:async()=>({status:'REACHABLE',majorVersion:0,minorVersion:9,patchVersion:1}),models:async()=>({status:'REACHABLE',modelCount:1,names:['qwen3:8b'],namesComplete:true})}});
 assert.equal(r.status,'PASS');assert.equal(r.cli.kind,'CMD_WRAPPER');assert.equal(r.clineMessageSent,false);
 assert.equal(r.npm.status,'FOUND');assert.equal(r.ollamaModels.modelCount,1);
 assert.equal(r.modelInferenceCalls,0);assert.equal(r.operationalWrites,0);
 const pub=publicPcReportProjection({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-1-1-seat-1',requestId:'pc-cline-fixture',operation:'cline-communication-readonly',status:r.status,code:r.code,result:r});
 assert.equal(pub.result.cli.launcherSha256,'a'.repeat(64));assert.equal(pub.result.ollama.status,'REACHABLE');
 assert.equal(pub.result.clineMessageSent,false);
 assert.equal(pub.result.helpers['zg-report.ps1'],true);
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
test('model list is fixed loopback GET and strips unrelated metadata',async()=>{
 const r=await readLocalOllamaModels({request:(opts,cb)=>{
  assert.equal(opts.hostname,'127.0.0.1');assert.equal(opts.port,11434);assert.equal(opts.path,'/api/tags');assert.equal(opts.method,'GET');
  const req=new EventEmitter();req.destroy=()=>{};req.end=()=>{const res=new EventEmitter();res.statusCode=200;res.resume=()=>{};cb(res);res.emit('data',Buffer.from(JSON.stringify({models:[{name:'qwen3:8b',digest:'not returned'},{name:'invalid name'}]})));res.emit('end');};return req;
 }});
 assert.deepEqual(r,{status:'REACHABLE',modelCount:2,names:['qwen3:8b'],namesComplete:false});
});
