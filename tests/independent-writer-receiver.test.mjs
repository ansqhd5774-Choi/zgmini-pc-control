import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {createMaintenanceAgent,normalizedResult,verifyIndependentWriterCheckout,
 independentWriterExecutionFiles,decodeIndependentWriterApprovalBlob} from '../tools/maintenance-agent.mjs';
import {validateIndependentWriterIssueEnvelope,INDEPENDENT_WRITER_REQUEST_SCHEMA,INDEPENDENT_WRITER_REPLAN_SCHEMA,validateRestoredWriterReplan} from '../tools/maintenance-contract.mjs';
import {independentExecutionRoute} from '../tools/independent-cas-watchdog-runtime.mjs';
import {writerImportDiagnosticProjection} from '../tools/maintenance-contract.mjs';
import {readIndependentWriterApprovals,assertIndependentOpenAUnchanged} from '../writer-b/independent-receiver-entry.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control',OWNER='ansqhd5774-Choi';
const A='a'.repeat(40),B='b'.repeat(40),H='c'.repeat(64);
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const request={schema:INDEPENDENT_WRITER_REQUEST_SCHEMA,
 requestId:'12345678-1234-4123-8123-123456789abc',chatId:'12345678-1234-4123-8123-123456789abd',
 operation:'pc-writer-source-install',controlRepository:REPO,preimageIssueNumber:5437,effectSha256:H};
test('independent Writer failures preserve only safe candidate import diagnostics through repeated normalization',()=>{
 const importDiagnostics={code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',diagnostic:{sourceKind:'APPROVED_AFTER',
  sourcePath:'scripts/pc-writer/local-cycle.mjs',dependencyPath:'lib/missing.mjs',reason:'NOT_FOUND'}};
 const raw={status:'BLOCKED',importDiagnostics,privateImportDiagnostics:{secret:'never publish'},message:'private-root'};
 const r={...request,writerEffectSha256:H,targetControllerSha:null};
 const normalized=normalizedResult(r,raw,importDiagnostics.code);
 assert.deepEqual(normalized.importDiagnostics,importDiagnostics);
 assert.deepEqual(normalizedResult(r,normalized,normalized.code),normalized);
 assert.equal(JSON.stringify(normalized).includes('never publish'),false);
 assert.deepEqual(writerImportDiagnosticProjection({privateImportDiagnostics:importDiagnostics}),{});
 for(const patch of [{dependencyPath:'E:\\private\\source.mjs'},{sourcePath:'lib/../secret.mjs'},{reason:'secret-details'}])
  assert.deepEqual(writerImportDiagnosticProjection({importDiagnostics:{...importDiagnostics,diagnostic:{...importDiagnostics.diagnostic,...patch}}}),{});
 const bad={...importDiagnostics,diagnostics:[importDiagnostics.diagnostic,{...importDiagnostics.diagnostic,dependencyPath:'../private'}],diagnosticsOmitted:0};
 assert.deepEqual(writerImportDiagnosticProjection({importDiagnostics:bad}),{});
});
test('Core resume failure preserves only bounded actual observations across repeated normalization',()=>{
 const code='WRITER_B_CORE_REENABLE_NOT_QUIET_STOP';
 const lastBlocker={enabled:false,state:1,instances:0,relatedProcesses:0,unknownProcessLines:0,cycleLockPresent:true};
 const idleObservation={windowMs:3000,samples:2,readySamples:0,activeSamples:2,otherSamples:0,maxReadyStreak:0,lastBlocker};
 const r={...request,writerEffectSha256:H,targetControllerSha:null};
 const raw={status:'WRITER_B_INSTALL_STOP_RESTORED',code,idleObservation:{...idleObservation,secret:'PRIVATE'}};
 const normalized=normalizedResult(r,raw,code);
 assert.equal(normalized.status,'FAILED');
 assert.deepEqual(normalized.idleObservation,idleObservation);
 assert.deepEqual(normalizedResult(r,normalized,code),normalized);
 assert.equal(JSON.stringify(normalized).includes('PRIVATE'),false);
 for(const invalid of [
  {...idleObservation,samples:4},
  {...idleObservation,activeSamples:0},
  {...idleObservation,lastBlocker:{...lastBlocker,cycleLockPresent:false}},
  {...idleObservation,lastBlocker:{...lastBlocker,enabled:true}},
  {...idleObservation,lastBlocker:{...lastBlocker,state:9}},
  {...idleObservation,lastBlocker:{...lastBlocker,relatedProcesses:'private'}}]){
  assert.equal(normalizedResult(r,{...raw,idleObservation:invalid},code).idleObservation,undefined);
 }
 assert.equal(normalizedResult(r,{...raw,code:'WRITER_B_CONFIG_CAS_STOP'},'WRITER_B_CONFIG_CAS_STOP').idleObservation,undefined);
});
test('maximum bounded Writer import diagnostics fit the existing result budget',()=>{
 const diagnostics=Array.from({length:8},(_,i)=>({sourceKind:'APPROVED_AFTER',sourcePath:'scripts/pc-writer/'+('a'.repeat(150))+'.mjs',
  dependencyPath:'lib/'+('b'.repeat(160))+i+'.mjs',reason:'NOT_FOUND'}));
 const raw={status:'BLOCKED',importDiagnostics:{code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',diagnostic:diagnostics[0],diagnostics,diagnosticsOmitted:9}};
 const r={...request,writerEffectSha256:H,targetControllerSha:null};const result=normalizedResult(r,raw,raw.importDiagnostics.code);
 assert.equal(result.importDiagnostics.diagnostics.length,8);assert.ok(Buffer.byteLength(JSON.stringify(result))<8192);
 assert.equal(result.importDiagnostics.diagnosticsOmitted,9);
});
test('independent route accepts only exact Owner-scoped envelope, not arbitrary execution input',()=>{
 assert.equal(independentExecutionRoute({title:request.operation}),'B');
 assert.deepEqual(validateIndependentWriterIssueEnvelope(request,{actor:OWNER}),request);
 for(const invalid of [{...request,command:'any'},{...request,controlRepository:'other/repo'},
  {...request,effectSha256:'wrong'},{...request,requestId:'unsafe'},{...request,preimageIssueNumber:0}]){
  assert.throws(()=>validateIndependentWriterIssueEnvelope(invalid,{actor:OWNER}));
 }
 assert.throws(()=>validateIndependentWriterIssueEnvelope(request,{actor:'github-actions[bot]'}));
});
test('independent Writer result proves exact request, file count and source; no generic PASS or raw output',()=>{
 const r={...request,targetControllerSha:null,writerEffectSha256:H};
 const raw={status:'WRITER_B_INSTALLED_VERIFIED',requestId:r.requestId,effectSha256:H,
  manifestSha256:'d'.repeat(64),sourceSha:A,candidateSourceSha:B,fileCount:10,raw:'never expose'};
 const result=normalizedResult(r,raw,'WRITER_B_INSTALLED_VERIFIED');
 assert.equal(result.status,'SUCCEEDED');assert.equal(result.writerFileCount,10);
 assert.equal(result.writerSourceSha,A);assert.equal(result.writerCandidateSourceSha,B);
 assert.equal(result.actualControllerSha,null);assert.ok(!JSON.stringify(result).includes('never expose'));
 assert.deepEqual(normalizedResult(r,result,result.code),result);
 for(const changed of [{...raw,effectSha256:'a'.repeat(64)},{...raw,requestId:'wrong'},
  {...raw,fileCount:0},{...raw,sourceSha:null},{status:'PASS'}])
  assert.equal(normalizedResult(r,changed,'PASS').status,'UNKNOWN');
});
test('fixed approval Blob bytes must match immutable Git identity and exact approved path',()=>{
 const p='approvals/writer-effects/fixture.json',b=Buffer.from('{"example":true}');
 const f={path:p,type:'file',encoding:'base64',content:b.toString('base64'),
  sha:crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex')};
 assert.deepEqual(decodeIndependentWriterApprovalBlob(f,p),b);
 assert.throws(()=>decodeIndependentWriterApprovalBlob({...f,sha:A},p));
 assert.throws(()=>decodeIndependentWriterApprovalBlob(f,'../fixture.json'));
});
test('fixed independent Writer source closure covers each relative static module dependency',()=>{
 for(const rel of independentWriterExecutionFiles.filter(p=>p.endsWith('.mjs'))){
  const source=fs.readFileSync(new URL('../'+rel,import.meta.url),'utf8');
  for(const [,dependency] of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"](\.[^'"]+)['"]/g)){
   assert.ok(independentWriterExecutionFiles.includes(path.posix.normalize(path.posix.join(path.posix.dirname(rel),dependency))),rel+' -> '+dependency);
  }
 }
 assert.ok(independentWriterExecutionFiles.includes('r17-writer-b/r17-b-windows-probe.js'));
});
test('independent source checkout verifies installed seven-file pin and every staged executable byte',t=>{
 const checkout=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-stage-test-')));
 t.after(()=>fs.rmSync(checkout,{recursive:true,force:true}));
 fs.mkdirSync(path.join(checkout,'.git'));
 const installedFiles=['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
  'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs','tools/update.mjs',
  'tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs'];
 const bytes={};for(const rel of [...installedFiles,...independentWriterExecutionFiles]){
  const filename=path.join(checkout,...rel.split('/'));fs.mkdirSync(path.dirname(filename),{recursive:true});
  fs.writeFileSync(filename,bytes[rel]=Buffer.from('fixture '+rel));
 }
 const installed={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:A,
  files:Object.fromEntries(installedFiles.map(rel=>[rel,digest(bytes[rel])]))};
 const gitRun=args=>args[0]==='remote'?Buffer.from('https://github.com/'+REPO+'.git'):
  args[0]==='rev-parse'?Buffer.from(A):args[0]==='status'?Buffer.from(''):
  args[0]==='merge-base'?Buffer.from(''):bytes[args[2].slice(41)];
 assert.equal(verifyIndependentWriterCheckout(checkout,installed,{gitRun}).sourceSha,A);
 fs.writeFileSync(path.join(checkout,'writer-b','installer.mjs'),'changed');
 assert.throws(()=>verifyIndependentWriterCheckout(checkout,installed,{gitRun}),/WRITER_B_STAGE_CONTROL_BYTES_STOP/);
});
test('Writer request cannot invoke the ordinary maintenance observer without installed Receiver origin',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-origin-test-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,independentExecution:true,
  independentReceiverDispatch:()=>true,execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'&&args[1]==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
   throw Error('unexpected effect');
  }});
 const issue={number:5555,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:['pc-independent','pc-maintenance','pc-writer-b-install'].map(name=>({name})),
  body:JSON.stringify(request)};
 const result=await agent.processIssue(issue);
 assert.equal(result.code,'WRITER_B_INDEPENDENT_ORIGIN_STOP');
 assert.equal(agent.loadLedger(request.requestId),null);
});

test('restored replan binds the closed original V1 Issue, exact effect and protected terminal ledger',()=>{
 const old={...request,requestId:'22345678-1234-4123-8123-123456789abc'};
 const next={...request,schema:INDEPENDENT_WRITER_REPLAN_SCHEMA,replanFromIssueNumber:5716,replanFromRequestId:old.requestId};
 const originalIssue={number:5716,state:'closed',title:old.operation,user:{id:327938088,login:OWNER},
  labels:['pc-maintenance','pc-independent','pc-writer-b-install'].map(name=>({name})),body:JSON.stringify(old)};
 const originalLedger={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',issueNumber:5716,actor:OWNER,requestId:old.requestId,
  bodyDigest:digest(originalIssue.body),fingerprint:digest(JSON.stringify({...old,targetControllerSha:null,writerEffectSha256:H})),
  writerEffectSha256:H,status:'FAILED',result:{schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId:old.requestId,
   status:'FAILED',writerStatus:'WRITER_B_INSTALL_STOP_RESTORED',writerEffectSha256:H,writerManifestSha256:'d'.repeat(64),automaticRetryAllowed:false}};
 const args={request:next,originalIssue,originalLedger};
 assert.deepEqual(validateRestoredWriterReplan(args),{requestId:old.requestId,issueNumber:5716,effectSha256:H,manifestSha256:'d'.repeat(64)});
 for(const change of [
  x=>x.originalIssue.state='open',x=>x.originalIssue.user.id=1,x=>x.originalIssue.body+=' ',
  x=>x.originalLedger.status='UNKNOWN',x=>x.originalLedger.result.writerStatus='WRITER_B_RECOVERY_REQUIRED',
  x=>x.originalLedger.result.writerStatus='WRITER_B_INSTALLED_VERIFIED',x=>x.originalLedger.result.writerEffectSha256='b'.repeat(64),
  x=>x.originalLedger.result.writerManifestSha256='wrong',x=>x.originalLedger.fingerprint='b'.repeat(64),
  x=>x.request.preimageIssueNumber++,x=>x.request.replanFromRequestId=x.request.requestId,
  x=>x.request.schema=INDEPENDENT_WRITER_REQUEST_SCHEMA,x=>x.request.command='arbitrary']){
  const x=structuredClone(args);change(x);assert.throws(()=>validateRestoredWriterReplan(x));
 }
});

test('natural-idle failure keeps bounded aggregate through existing independent B result normalization',()=>{
 const r={...request,writerEffectSha256:H,targetControllerSha:null};
 const idleObservation={windowMs:360000,samples:90,readySamples:0,activeSamples:89,otherSamples:1,maxReadyStreak:0,
  lastBlocker:{enabled:true,state:2,instances:0,relatedProcesses:0,unknownProcessLines:0,cycleLockPresent:false}};
 const code='WRITER_B_CORE_WINDOW_UNVERIFIED_DEFERRED';
 const raw={status:'WRITER_B_PREFLIGHT_STOP',code,idleObservation:{...idleObservation,secret:'PRIVATE'}};
 const normalized=normalizedResult(r,raw,code);
 assert.equal(normalized.status,'BLOCKED');
 assert.deepEqual(normalized.idleObservation,idleObservation);
 assert.deepEqual(normalizedResult(r,normalized,code),normalized);
 assert.equal(JSON.stringify(normalized).includes('PRIVATE'),false);
 for(const invalid of [
  {...idleObservation,windowMs:360001},{...idleObservation,samples:243},
  {...idleObservation,otherSamples:0},{...idleObservation,maxReadyStreak:2},
  {...idleObservation,lastBlocker:{...idleObservation.lastBlocker,state:5}},
  {...idleObservation,lastBlocker:{...idleObservation.lastBlocker,unknownProcessLines:'PRIVATE'}},
  {...idleObservation,lastBlocker:{...idleObservation.lastBlocker,cycleLockPresent:true}}]){
  assert.equal(normalizedResult(r,{...raw,idleObservation:invalid},code).idleObservation,undefined);
 }
 const active={...idleObservation,lastBlocker:{...idleObservation.lastBlocker,state:4}};
 const activeCode='WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED';
 assert.deepEqual(normalizedResult(r,{...raw,code:activeCode,idleObservation:active},activeCode).idleObservation,active);
 assert.equal(normalizedResult(r,{...raw,code:activeCode},activeCode).idleObservation,undefined);
 const ready={...idleObservation,readySamples:1,activeSamples:89,otherSamples:0,maxReadyStreak:1,
  lastBlocker:{...idleObservation.lastBlocker,state:3}};
 assert.deepEqual(normalizedResult(r,{...raw,idleObservation:ready},code).idleObservation,ready);
});

test('#5871 fixed guard diagnostics survive receipt normalization without private values',()=>{
 const r={...request,writerEffectSha256:H,targetControllerSha:null};
 for(const [code,guardCheck] of [['WRITER_B_PREIMAGE_BASE_STOP','BASE_HEAD_DRIFT'],['WRITER_B_PREPARATION_OWNER_STOP','OWNER_ISSUE_NOT_CLOSED'],['WRITER_B_PC_PREIMAGE_STOP','HEAD']]){
  const raw={status:'BLOCKED',guardCheck,privateValue:'SECRET'},result=normalizedResult(r,raw,code);
  assert.equal(result.code,code);assert.equal(result.guardCheck,guardCheck);assert.equal(result.firstFail,guardCheck);
  assert.equal(JSON.stringify(result).includes('SECRET'),false);assert.deepEqual(normalizedResult(r,result,code),result);
  const invalid=normalizedResult(r,{...raw,guardCheck:'SECRET'},code);assert.equal(invalid.guardCheck,undefined);assert.equal(invalid.firstFail,code);
 }
});

test('#5871 pinned scope and effect reads overlap, but scope validation retains precedence',async()=>{
 const scopePath='approvals/writer-preimage/fixture-writer.json';
 const effectPath='approvals/writer-effects/fixture-writer.json';
 const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',status:'APPROVED_A_READONLY',scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',sourceRoot:'projects/zgmini-earnings-history-pc-release',files:[{path:'lib/fixture.mjs',change:'M'}],allowOtherPaths:false}));
 const aRequest={preimageManifestPath:scopePath,preimageManifestSha256:digest(bytes)};
 const pending=new Map();const effectBytes=Buffer.from('effect');
 const result=readIndependentWriterApprovals(aRequest,p=>new Promise(resolve=>pending.set(p,resolve)));
 await Promise.resolve();
 assert.deepEqual([...pending.keys()],[scopePath,effectPath]);
 pending.get(effectPath)(effectBytes);pending.get(scopePath)(bytes);
 const out=await result;assert.equal(out.scope.manifestSha256,digest(bytes));assert.equal(out.effectBytes,effectBytes);
 await assert.rejects(readIndependentWriterApprovals({...aRequest,preimageManifestSha256:H},p=>{
  if(p===effectPath)throw Error('effect unavailable');return bytes;
 }),{code:'PREIMAGE_STAGE_MANIFEST_HASH_STOP'});
 await assert.rejects(readIndependentWriterApprovals(aRequest,p=>{
  if(p===effectPath)throw Error('effect unavailable');return bytes;
 }),/effect unavailable/);
});

test('#5871 final exceptional A read allows completion but rejects revoked or changed request',()=>{
 const body=JSON.stringify({schema:'ZGMINI_PC_JOB_V1',requestId:'pc-fixture-preimage-20261203',chatId:'chat-fixture',operation:'writer-install-preimage-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:A,preimageManifestPath:'approvals/writer-preimage/fixture-writer.json',preimageManifestSha256:H});
 const owner={id:327938088,login:OWNER},context={repository:{id:1442936296,full_name:REPO,private:false,owner},identity:owner,number:5437,allowOpenForReceipt:true};
 const original={number:5437,user:owner,title:'pc-job',state:'open',state_reason:null,labels:[{name:'pc-job'}],body};
 assert.doesNotThrow(()=>assertIndependentOpenAUnchanged(context,original,original));
 assert.doesNotThrow(()=>assertIndependentOpenAUnchanged(context,original,{...original,state:'closed',state_reason:'completed'}));
 for(const patch of [{state:'closed',state_reason:'not_planned'},{state_reason:'reopened'},{labels:[]},{body:body+' '}])assert.throws(()=>assertIndependentOpenAUnchanged(context,original,{...original,...patch}),/^Error: WRITER_B_PREPARATION_/);
});

test('#5871 immediate snapshot and timing survive receipt normalization without private data',()=>{
 const r={...request,writerEffectSha256:H,targetControllerSha:null},code='WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED';
 const idleObservation={windowMs:0,samples:1,readySamples:0,activeSamples:1,otherSamples:0,maxReadyStreak:0,
  lastBlocker:{enabled:true,state:4,instances:0,relatedProcesses:2,unknownProcessLines:0,cycleLockPresent:true}};
 const writerTiming={coordinatorMs:1200,naturalIdleWaitMs:700,confirmedLockIntervalMs:200};
 const raw={status:'WRITER_B_PREFLIGHT_STOP',code,idleObservation,writerTiming:{...writerTiming,private:'SECRET'}};
 const out=normalizedResult(r,raw,code);
 assert.deepEqual(out.idleObservation,idleObservation);assert.deepEqual(out.writerTiming,writerTiming);
 assert.deepEqual(normalizedResult(r,out,code),out);assert.equal(JSON.stringify(out).includes('SECRET'),false);
 assert.equal(normalizedResult(r,{...raw,idleObservation:{...idleObservation,samples:2,activeSamples:2}},code).idleObservation,undefined);
 assert.equal(normalizedResult(r,{...raw,writerTiming:{...writerTiming,naturalIdleWaitMs:1201}},code).writerTiming,undefined);
 assert.equal(normalizedResult(r,{...raw,writerTiming:{...writerTiming,confirmedLockIntervalMs:null}},code).writerTiming.confirmedLockIntervalMs,null);
});

test('legacy Writer result cannot assert a reserved versioned activation success',()=>{
 const r={...request,targetControllerSha:null,writerEffectSha256:H};
 const raw={status:'WRITER_B_INSTALLED_VERIFIED',requestId:r.requestId,effectSha256:H,
  manifestSha256:'d'.repeat(64),sourceSha:A,candidateSourceSha:B,fileCount:10};
 for(const [input,code] of [
  [{...raw,status:'WRITER_RELEASE_ACTIVATED_VERIFIED'},'WRITER_RELEASE_ACTIVATED_VERIFIED'],
  [{...raw,code:'WRITER_RELEASE_ACTIVATED_VERIFIED'},'WRITER_B_INSTALLED_VERIFIED'],
  [raw,'WRITER_RELEASE_ACTIVATED_VERIFIED'],
  [{...raw,writerStatus:'WRITER_RELEASE_ACTIVATED_VERIFIED'},'WRITER_B_INSTALLED_VERIFIED'],
  [{...raw,status:'SUCCEEDED',writerStatus:'WRITER_B_INSTALLED_VERIFIED',writerActivationJournalSha256:H},'WRITER_RELEASE_ACTIVATED_VERIFIED']
 ]){
  const result=normalizedResult(r,input,code);
  assert.equal(result.status,'UNKNOWN');assert.equal(result.code,'WRITER_B_RESULT_UNVERIFIED');
  assert.equal(result.writerSourceSha,null);assert.equal(result.writerStatus,null);
  assert.equal(Object.hasOwn(result,'writerActivationJournalSha256'),false);
  assert.deepEqual(normalizedResult(r,result,result.code),result);
 }
 assert.equal(normalizedResult(r,raw,'WRITER_B_INSTALLED_VERIFIED').status,'SUCCEEDED');
});

test('native registration with zero source changes survives delivery without claiming runtime success',()=>{
 const r={...request,targetControllerSha:null,writerEffectSha256:H};
 const raw={status:'WRITER_NATIVE_CORE_REGISTERED',requestId:r.requestId,effectSha256:H,manifestSha256:H,sourceSha:A,candidateSourceSha:B,fileCount:0,coreReleaseMode:'BOOTSTRAP',nativeRegistrationVerified:true,runtimeVerified:false};
 const out=normalizedResult(r,raw,raw.status);
 assert.equal(out.status,'SUCCEEDED');assert.equal(out.writerStatus,raw.status);assert.equal(out.runtimeVerified,false);assert.equal(out.writerFileCount,0);
 assert.deepEqual(normalizedResult(r,out,out.code),out);
 for(const delta of [{runtimeVerified:true},{nativeRegistrationVerified:false},{coreReleaseMode:'ACTIVATE'},{effectSha256:'0'.repeat(64)}])assert.equal(normalizedResult(r,{...raw,...delta},raw.status).status,'UNKNOWN');
});

test('native bootstrap registration can report scoped source files without becoming runtime proof',()=>{const r={...request,targetControllerSha:null,writerEffectSha256:H};const raw={status:'WRITER_NATIVE_CORE_REGISTERED',requestId:r.requestId,effectSha256:H,manifestSha256:H,sourceSha:A,candidateSourceSha:B,fileCount:9,coreReleaseMode:'BOOTSTRAP',nativeRegistrationVerified:true,runtimeVerified:false};const out=normalizedResult(r,raw,raw.status);assert.equal(out.status,'SUCCEEDED');assert.equal(out.writerFileCount,9);assert.equal(out.runtimeVerified,false);assert.deepEqual(normalizedResult(r,out,out.code),out);});


test('Writer B preparation stage codes survive real result normalization without leaking private errors (#6373)',()=>{
 const req={...request,targetControllerSha:null,writerEffectSha256:H};
 const stages=['ACCEPT_REQUEST','INSTALLED_SOURCE','ORIGIN_VERIFY','CONTROL_STAGE',
  'MAIN_SHA','ADAPTER_LOAD','REPLAN_VALIDATION','ADAPTER_EXECUTION'];
 for(const stage of stages){
  const code='WRITER_B_PREP_'+stage+'_STOP';
  const raw={status:'BLOCKED',lastPass:'REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED',
   message:'PRIVATE_RECEIVER_EXCEPTION',privateTrace:'E:\\\\PRIVATE\\\\TOKEN',guardCheck:'SECRET'};
  const result=normalizedResult(req,raw,code);
  assert.equal(result.status,'BLOCKED',stage);
  assert.equal(result.code,code,stage);
  assert.equal(result.firstFail,code,stage);
  assert.equal(result.lastPass,raw.lastPass,stage);
  assert.equal(result.automaticRetryAllowed,false,stage);
  assert.equal(result.writerStatus,null,stage);
  assert.equal(JSON.stringify(result).includes('PRIVATE'),false,stage);
  assert.equal(JSON.stringify(result).includes('SECRET'),false,stage);
  assert.deepEqual(normalizedResult(req,result,result.code),result,stage);
 }
 const explicit=normalizedResult(req,{status:'BLOCKED'},'WRITER_B_STAGE_ADAPTER_STOP');
 assert.equal(explicit.code,'WRITER_B_STAGE_ADAPTER_STOP');
 const unknown=normalizedResult(req,{status:'UNKNOWN'},'WRITER_B_OUTCOME_UNKNOWN_NO_REPLAY');
 assert.equal(unknown.status,'UNKNOWN');
 assert.equal(unknown.code,'WRITER_B_OUTCOME_UNKNOWN_NO_REPLAY');
 assert.equal(unknown.automaticRetryAllowed,false);
});

test('Writer B real Receiver worker captures uncoded CONTROL_STAGE failure without replay (#6373)',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-prep-fault-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const installed={sourceSha:A};
 fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(installed));
 const number=6373001,labels=['pc-maintenance','pc-independent','pc-writer-b-install'];
 const issue={number,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:labels.map(name=>({name})),body:JSON.stringify(request)};
 const actual={number,state:'open',title:issue.title,body:issue.body,
  user:{id:327938088,login:OWNER},labels:labels.map(name=>({name}))};
 let checkoutCalls=0;
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,
  independentExecution:true,independentReceiverDispatch:()=>true,watchdogRefreshOrigin:()=>true,
  writerSourceCheckout:async()=>{checkoutCalls++;throw Error('PRIVATE_CHECKOUT_PATH');},
  execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'){
    const route=args[1];
    if(route==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
    if(route==='user')return {stdout:JSON.stringify({id:327938088,login:OWNER})};
    if(route==='repos/'+REPO+'/issues/'+number)return {stdout:JSON.stringify(actual)};
   }
   if(args[0]==='issue'&&args[1]==='comment')return {stdout:''};
   throw Error('unexpected effect');
  }});
 const admission=await agent.processIssue(issue);
 assert.equal(admission.code,'WRITER_B_RECEIVER_CLAIMED');
 let ledger;
 for(let i=0;i<100;i++){
  ledger=agent.loadLedger(request.requestId);
  if(ledger?.status!=='RUNNING')break;
  await new Promise(resolve=>setImmediate(resolve));
 }
 assert.equal(ledger?.status,'BLOCKED');
 // Wait for the common report path to persist the failed read-only SHA observation.
 for(let i=0;i<100&&!ledger?.result?.controllerShaObservationAttempted;i++){
  await new Promise(resolve=>setImmediate(resolve));
  ledger=agent.loadLedger(request.requestId);
 }
 assert.equal(ledger.result.controllerShaObservationAttempted,true);
 assert.equal(ledger.result.actualControllerSha,null);
 assert.ok(!JSON.stringify(ledger.result).includes('unexpected effect'));
 assert.equal(ledger.result.code,'WRITER_B_PREP_CONTROL_STAGE_STOP');
 assert.equal(ledger.result.firstFail,'WRITER_B_PREP_CONTROL_STAGE_STOP');
 assert.equal(ledger.result.automaticRetryAllowed,false);
 assert.equal(JSON.stringify(ledger.result).includes('PRIVATE_CHECKOUT_PATH'),false);
 assert.equal(checkoutCalls,1);
});

test('Writer B real Receiver worker preserves explicit MAIN_SHA REST guard without replay (#6373)',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-prep-fault-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const installed={sourceSha:A};
 fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(installed));
 const number=6373001,labels=['pc-maintenance','pc-independent','pc-writer-b-install'];
 const issue={number,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:labels.map(name=>({name})),body:JSON.stringify(request)};
 const actual={number,state:'open',title:issue.title,body:issue.body,
  user:{id:327938088,login:OWNER},labels:labels.map(name=>({name}))};
 let checkoutCalls=0;
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,
  independentExecution:true,independentReceiverDispatch:()=>true,watchdogRefreshOrigin:()=>true,
  writerSourceCheckout:async()=>{checkoutCalls++;return {sourceSha:A,entry:'mock-adapter.mjs'};},
  execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'){
    const route=args[1];
    if(route==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
    if(route==='user')return {stdout:JSON.stringify({id:327938088,login:OWNER})};
    if(route==='repos/'+REPO+'/branches/main')throw Error('PRIVATE_MAIN_SHA');
    if(route==='repos/'+REPO+'/issues/'+number)return {stdout:JSON.stringify(actual)};
   }
   if(args[0]==='issue'&&args[1]==='comment')return {stdout:''};
   throw Error('unexpected effect');
  }});
 const admission=await agent.processIssue(issue);
 assert.equal(admission.code,'WRITER_B_RECEIVER_CLAIMED');
 let ledger;
 for(let i=0;i<100;i++){
  ledger=agent.loadLedger(request.requestId);
  if(ledger?.status!=='RUNNING')break;
  await new Promise(resolve=>setImmediate(resolve));
 }
 assert.equal(ledger?.status,'BLOCKED');
 assert.equal(ledger.result.code,'WRITER_B_INDEPENDENT_REST_STOP');
 assert.equal(ledger.result.firstFail,'WRITER_B_INDEPENDENT_REST_STOP');
 assert.equal(ledger.result.automaticRetryAllowed,false);
 assert.equal(JSON.stringify(ledger.result).includes('PRIVATE_MAIN_SHA'),false);
 assert.equal(checkoutCalls,1);
});

test('Writer B real Receiver worker captures uncoded ADAPTER_LOAD failure without replay (#6373)',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-prep-fault-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const installed={sourceSha:A};
 fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(installed));
 const number=6373001,labels=['pc-maintenance','pc-independent','pc-writer-b-install'];
 const issue={number,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:labels.map(name=>({name})),body:JSON.stringify(request)};
 const actual={number,state:'open',title:issue.title,body:issue.body,
  user:{id:327938088,login:OWNER},labels:labels.map(name=>({name}))};
 let checkoutCalls=0;
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,
  independentExecution:true,independentReceiverDispatch:()=>true,watchdogRefreshOrigin:()=>true,
  writerSourceCheckout:async()=>{checkoutCalls++;return {sourceSha:A,entry:'mock-adapter.mjs'};},
  writerAdapterLoad:async()=>{throw Error('PRIVATE_ADAPTER_LOAD');},
  execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'){
    const route=args[1];
    if(route==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
    if(route==='user')return {stdout:JSON.stringify({id:327938088,login:OWNER})};
    if(route==='repos/'+REPO+'/branches/main')return {stdout:JSON.stringify({commit:{sha:A}})};
    if(route==='repos/'+REPO+'/issues/'+number)return {stdout:JSON.stringify(actual)};
   }
   if(args[0]==='issue'&&args[1]==='comment')return {stdout:''};
   throw Error('unexpected effect');
  }});
 const admission=await agent.processIssue(issue);
 assert.equal(admission.code,'WRITER_B_RECEIVER_CLAIMED');
 let ledger;
 for(let i=0;i<100;i++){
  ledger=agent.loadLedger(request.requestId);
  if(ledger?.status!=='RUNNING')break;
  await new Promise(resolve=>setImmediate(resolve));
 }
 assert.equal(ledger?.status,'BLOCKED');
 assert.equal(ledger.result.code,'WRITER_B_PREP_ADAPTER_LOAD_STOP');
 assert.equal(ledger.result.firstFail,'WRITER_B_PREP_ADAPTER_LOAD_STOP');
 assert.equal(ledger.result.automaticRetryAllowed,false);
 assert.equal(JSON.stringify(ledger.result).includes('PRIVATE_ADAPTER_LOAD'),false);
 assert.equal(checkoutCalls,1);
});

test('Writer B real Receiver worker captures uncoded ADAPTER_EXECUTION pre-install failure without replay (#6373)',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-prep-fault-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const installed={sourceSha:A};
 fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(installed));
 const number=6373001,labels=['pc-maintenance','pc-independent','pc-writer-b-install'];
 const issue={number,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:labels.map(name=>({name})),body:JSON.stringify(request)};
 const actual={number,state:'open',title:issue.title,body:issue.body,
  user:{id:327938088,login:OWNER},labels:labels.map(name=>({name}))};
 let checkoutCalls=0;
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,
  independentExecution:true,independentReceiverDispatch:()=>true,watchdogRefreshOrigin:()=>true,
  writerSourceCheckout:async()=>{checkoutCalls++;return {sourceSha:A,entry:'mock-adapter.mjs'};},
  writerAdapterLoad:async()=>({executeIndependentWriterB:async()=>{throw Error('PRIVATE_ADAPTER_EXECUTION');}}),
  execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'){
    const route=args[1];
    if(route==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
    if(route==='user')return {stdout:JSON.stringify({id:327938088,login:OWNER})};
    if(route==='repos/'+REPO+'/branches/main')return {stdout:JSON.stringify({commit:{sha:A}})};
    if(route==='repos/'+REPO+'/issues/'+number)return {stdout:JSON.stringify(actual)};
   }
   if(args[0]==='issue'&&args[1]==='comment')return {stdout:''};
   throw Error('unexpected effect');
  }});
 const admission=await agent.processIssue(issue);
 assert.equal(admission.code,'WRITER_B_RECEIVER_CLAIMED');
 let ledger;
 for(let i=0;i<100;i++){
  ledger=agent.loadLedger(request.requestId);
  if(ledger?.status!=='RUNNING')break;
  await new Promise(resolve=>setImmediate(resolve));
 }
 assert.equal(ledger?.status,'BLOCKED');
 assert.equal(ledger.result.code,'WRITER_B_PREP_ADAPTER_EXECUTION_STOP');
 assert.equal(ledger.result.firstFail,'WRITER_B_PREP_ADAPTER_EXECUTION_STOP');
 assert.equal(ledger.result.automaticRetryAllowed,false);
 assert.equal(JSON.stringify(ledger.result).includes('PRIVATE_ADAPTER_EXECUTION'),false);
 assert.equal(checkoutCalls,1);
});

test('Writer B real Receiver worker captures uncoded INSTALLED_SOURCE JSON parse failure without replay (#6373)',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-prep-fault-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const installed={sourceSha:A};
 fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),'{PRIVATE_INVALID_JSON');
 const number=6373001,labels=['pc-maintenance','pc-independent','pc-writer-b-install'];
 const issue={number,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:labels.map(name=>({name})),body:JSON.stringify(request)};
 const actual={number,state:'open',title:issue.title,body:issue.body,
  user:{id:327938088,login:OWNER},labels:labels.map(name=>({name}))};
 let checkoutCalls=0;
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,
  independentExecution:true,independentReceiverDispatch:()=>true,watchdogRefreshOrigin:()=>true,
  writerSourceCheckout:async()=>{checkoutCalls++;throw Error('PRIVATE_CHECKOUT_PATH');},
  execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'){
    const route=args[1];
    if(route==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
    if(route==='user')return {stdout:JSON.stringify({id:327938088,login:OWNER})};
    if(route==='repos/'+REPO+'/issues/'+number)return {stdout:JSON.stringify(actual)};
   }
   if(args[0]==='issue'&&args[1]==='comment')return {stdout:''};
   throw Error('unexpected effect');
  }});
 const admission=await agent.processIssue(issue);
 assert.equal(admission.code,'WRITER_B_RECEIVER_CLAIMED');
 let ledger;
 for(let i=0;i<100;i++){
  ledger=agent.loadLedger(request.requestId);
  if(ledger?.status!=='RUNNING')break;
  await new Promise(resolve=>setImmediate(resolve));
 }
 assert.equal(ledger?.status,'BLOCKED');
 assert.equal(ledger.result.code,'WRITER_B_PREP_INSTALLED_SOURCE_STOP');
 assert.equal(ledger.result.firstFail,'WRITER_B_PREP_INSTALLED_SOURCE_STOP');
 assert.equal(ledger.result.automaticRetryAllowed,false);
 assert.equal(JSON.stringify(ledger.result).includes('PRIVATE_INVALID_JSON'),false);
 assert.equal(checkoutCalls,0);
});

test('Writer B real Receiver worker captures ORIGIN_VERIFY explicit guard failure without replay (#6373)',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-prep-fault-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const installed={sourceSha:A};
 fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(installed));
 const number=6373001,labels=['pc-maintenance','pc-independent','pc-writer-b-install'];
 const issue={number,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:labels.map(name=>({name})),body:JSON.stringify(request)};
 const actual={number,state:'open',title:issue.title,body:issue.body,
  user:{id:327938088,login:OWNER},labels:labels.map(name=>({name}))};
 let checkoutCalls=0;
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,
  independentExecution:true,independentReceiverDispatch:()=>true,watchdogRefreshOrigin:()=>false,
  writerSourceCheckout:async()=>{checkoutCalls++;throw Error('PRIVATE_CHECKOUT_PATH');},
  execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'){
    const route=args[1];
    if(route==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
    if(route==='user')return {stdout:JSON.stringify({id:327938088,login:OWNER})};
    if(route==='repos/'+REPO+'/issues/'+number)return {stdout:JSON.stringify(actual)};
   }
   if(args[0]==='issue'&&args[1]==='comment')return {stdout:''};
   throw Error('unexpected effect');
  }});
 const admission=await agent.processIssue(issue);
 assert.equal(admission.code,'WRITER_B_INDEPENDENT_ORIGIN_STOP');
 assert.equal(admission.status,'BLOCKED');
 assert.equal(admission.executionStarted,false);
 assert.equal(agent.loadLedger(request.requestId),null);
 assert.equal(JSON.stringify(admission).includes('PRIVATE_CHECKOUT_PATH'),false);
 assert.equal(checkoutCalls,0);
});

test('Writer B real Receiver worker captures uncoded REPLAN_VALIDATION missing original ledger without replay (#6373)',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-prep-fault-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const installed={sourceSha:A};
 fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(installed));
 const replan={...request,schema:INDEPENDENT_WRITER_REPLAN_SCHEMA,replanFromIssueNumber:5716,replanFromRequestId:'22345678-1234-4123-8123-123456789abc'};
 const number=6373001,labels=['pc-maintenance','pc-independent','pc-writer-b-install'];
 const issue={number,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:labels.map(name=>({name})),body:JSON.stringify(replan)};
 const actual={number,state:'open',title:issue.title,body:issue.body,
  user:{id:327938088,login:OWNER},labels:labels.map(name=>({name}))};
 let checkoutCalls=0;
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,
  independentExecution:true,independentReceiverDispatch:()=>true,watchdogRefreshOrigin:()=>true,
  writerSourceCheckout:async()=>{checkoutCalls++;return {sourceSha:A,entry:'mock-adapter.mjs'};},
  writerAdapterLoad:async()=>({executeIndependentWriterB:async()=>{throw Error('PRIVATE_EXECUTION_MUST_NOT_RUN');}}),
  execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'){
    const route=args[1];
    if(route==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
    if(route==='user')return {stdout:JSON.stringify({id:327938088,login:OWNER})};
    if(route==='repos/'+REPO+'/branches/main')return {stdout:JSON.stringify({commit:{sha:A}})};
    if(route==='repos/'+REPO+'/issues/'+number)return {stdout:JSON.stringify(actual)};
   }
   if(args[0]==='issue'&&args[1]==='comment')return {stdout:''};
   throw Error('unexpected effect');
  }});
 const admission=await agent.processIssue(issue);
 assert.equal(admission.code,'WRITER_B_RECEIVER_CLAIMED');
 let ledger;
 for(let i=0;i<100;i++){
  ledger=agent.loadLedger(replan.requestId);
  if(ledger?.status!=='RUNNING')break;
  await new Promise(resolve=>setImmediate(resolve));
 }
 assert.equal(ledger?.status,'BLOCKED');
 assert.equal(ledger.result.code,'WRITER_B_PREP_REPLAN_VALIDATION_STOP');
 assert.equal(ledger.result.firstFail,'WRITER_B_PREP_REPLAN_VALIDATION_STOP');
 assert.equal(ledger.result.automaticRetryAllowed,false);
 assert.equal(JSON.stringify(ledger.result).includes('PRIVATE_EXECUTION_MUST_NOT_RUN'),false);
 assert.equal(checkoutCalls,1);
});

test('Writer B real Receiver worker captures uncoded ACCEPT_REQUEST progress receipt failure without replay (#6373)',async t=>{
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'writer-prep-fault-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const installed={sourceSha:A};
 fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(installed));
 const number=6373001,labels=['pc-maintenance','pc-independent','pc-writer-b-install'];
 const issue={number,state:'OPEN',title:request.operation,author:{login:OWNER},
  labels:labels.map(name=>({name})),body:JSON.stringify(request)};
 const actual={number,state:'open',title:issue.title,body:issue.body,
  user:{id:327938088,login:OWNER},labels:labels.map(name=>({name}))};
 let checkoutCalls=0,nowCalls=0;
 const agent=createMaintenanceAgent({stateDir:root,leaseRoot:root,
  now:()=>{nowCalls++;if(nowCalls===2)throw Error('PRIVATE_ACCEPT_REQUEST');return new Date('2026-12-08T00:00:00Z').toISOString();},
  independentExecution:true,independentReceiverDispatch:()=>true,watchdogRefreshOrigin:()=>true,
  writerSourceCheckout:async()=>{checkoutCalls++;throw Error('PRIVATE_CHECKOUT_PATH');},
  execFileImpl:async(_file,args)=>{
   if(args[0]==='repo')return {stdout:JSON.stringify({isPrivate:false,nameWithOwner:REPO})};
   if(args[0]==='api'){
    const route=args[1];
    if(route==='repos/'+REPO)return {stdout:JSON.stringify({id:1442936296,full_name:REPO,private:false,owner:{id:327938088,login:OWNER}})};
    if(route==='user')return {stdout:JSON.stringify({id:327938088,login:OWNER})};
    if(route==='repos/'+REPO+'/issues/'+number)return {stdout:JSON.stringify(actual)};
   }
   if(args[0]==='issue'&&args[1]==='comment')return {stdout:''};
   throw Error('unexpected effect');
  }});
 const admission=await agent.processIssue(issue);
 assert.equal(admission.code,'WRITER_B_RECEIVER_CLAIMED');
 let ledger;
 for(let i=0;i<100;i++){
  ledger=agent.loadLedger(request.requestId);
  if(ledger?.status!=='RUNNING')break;
  await new Promise(resolve=>setImmediate(resolve));
 }
 assert.equal(ledger?.status,'BLOCKED');
 assert.equal(ledger.result.code,'WRITER_B_PREP_ACCEPT_REQUEST_STOP');
 assert.equal(ledger.result.firstFail,'WRITER_B_PREP_ACCEPT_REQUEST_STOP');
 assert.equal(ledger.result.automaticRetryAllowed,false);
 assert.equal(JSON.stringify(ledger.result).includes('PRIVATE_ACCEPT_REQUEST'),false);
 assert.equal(checkoutCalls,0);
});

test('#8503 verified existing diagnostic is bounded and redacted',()=>{
 const diagnostics=Array.from({length:8},(_,i)=>({
  sourceKind:'VERIFIED_EXISTING',sourcePath:'lib/'+ 'a'.repeat(160)+i+'.mjs',
  dependencyPath:'lib/'+ 'b'.repeat(160)+i+'.mjs',reason:'NOT_FOUND',
  secret:'NEVER_FORWARD_8503',absolutePath:'E:/PRIVATE/key.json'
 }));
 const projected=writerImportDiagnosticProjection({importDiagnostics:{
  code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',diagnostic:diagnostics[0],diagnostics,diagnosticsOmitted:3
 }});
 assert.equal(projected.importDiagnostics.diagnostics.length,8);
 assert.equal(projected.importDiagnostics.diagnosticsOmitted,3);
 const json=JSON.stringify(projected);
 assert.ok(Buffer.byteLength(json)<8192);
 const result=normalizedResult({...request,writerEffectSha256:H,targetControllerSha:null},{status:'BLOCKED',...projected},projected.importDiagnostics.code);
 assert.equal(result.importDiagnostics.diagnostics.length,8);
 assert.ok(Buffer.byteLength(JSON.stringify(result))<8192);
 assert.ok(!json.includes('NEVER_FORWARD_8503')&&!json.includes('E:/PRIVATE'));
 const bad={...diagnostics[0],dependencyPath:'E:/PRIVATE/key.json'};
 assert.deepEqual(writerImportDiagnosticProjection({importDiagnostics:{
  code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',diagnostic:bad
 }}),{});
});

test('#8503 blocked SHA comparison exposes only verified SHA values',()=>{
 const r={...request,writerEffectSha256:H,targetControllerSha:null};
 const code='UPDATE_INSTALLED_SOURCE_DRIFT';
 const actual='a'.repeat(40),manifest='b'.repeat(40);
 const result=normalizedResult(r,{status:'BLOCKED',actualControllerSha:actual,manifestInstalledSha:manifest},code);
 assert.equal(result.actualControllerSha,actual);
 assert.equal(result.manifestInstalledSha,manifest);
 const unavailable=normalizedResult(r,{status:'BLOCKED',actualControllerSha:'SECRET',manifestInstalledSha:'E:/PRIVATE'},code);
 assert.equal(unavailable.actualControllerSha,null);
 assert.equal(unavailable.manifestInstalledSha,null);
 assert.ok(!JSON.stringify(unavailable).includes('SECRET'));
});
