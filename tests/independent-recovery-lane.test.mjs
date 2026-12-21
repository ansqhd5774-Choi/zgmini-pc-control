import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {parseRecoveryLaneIssue,parseRecoveryLaneUpdate,validateRecoveryLaneSpec,verifyRecoveryMaintenanceSpec,sameRecoveryCas,decideSupervisorReconnect,processRecoveryLaneIssue,runRecoveryLoop} from '../tools/independent-recovery-lane.mjs';
import {verifyBootstrapLease,acquireRecoveryLaneUpdate,verifyStagedRecoveryActivation} from '../tools/install-recovery-lane.mjs';
import {startRecoveryInstaller} from '../tools/independent-recovery-lane.mjs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {parseWriterPreparationIssue,projectWriterPreparation,projectWriterPreparationDiagnostics,processWriterPreparationIssue} from '../tools/independent-recovery-lane.mjs';
import {projectWriterPreparationImportDiagnostics} from '../tools/independent-recovery-lane.mjs';

const prepareIssue=()=>({number:9000,state:'open',title:'pc-writer-prepare-readonly',
 user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-maintenance'}],body:JSON.stringify({
 schema:'ZGMINI_WRITER_PREPARATION_REQUEST_V1',operation:'writer-prepare-readonly',
 requestId:'pc-11111111-2222-4333-8444-555555555555',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',preimageIssueNumber:5437})});
const prepared=()=>({schema:'ZGMINI_SINGLE_PC_WRITER_PREPARATION_RESULT_V1',status:'PREPARED_NOT_AUTHORIZED',
 issueNumber:5437,requestId:'pc-w01-1832-preimage-20261203-01',controlSha:'a'.repeat(40),fileCount:10,
 effectSha256:'b'.repeat(64),manifestSha256:'c'.repeat(64),operationalWrites:0,executionAuthorized:false});
function preparationFixture(){
 let record=null,executions=0,posts=0;
 return {get record(){return record;},get executions(){return executions;},get posts(){return posts;},ports:{
 load:()=>record,save:(_r,value,exclusive)=>{assert.ok(!exclusive||!record);record={...value};},
 prepare:()=>{executions++;return prepared();},publish:()=>{posts++;}
 }};
}
test('explicit safe preparation import paths reach delivery, private-only evidence never does',async()=>{
 const diagnostics={code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',diagnostic:{sourceKind:'APPROVED_AFTER',
  sourcePath:'scripts/pc-writer/local-cycle.mjs',dependencyPath:'lib/missing.mjs',reason:'NOT_FOUND'}};
 const x=preparationFixture();let delivered;
 x.ports.prepare=()=>{throw Object.assign(Error(),{code:diagnostics.code,importDiagnostics:diagnostics,privateImportDiagnostics:{...diagnostics,raw:'secret'}});};
 x.ports.publish=(_r,v)=>{delivered=v;};
 assert.equal((await processWriterPreparationIssue(prepareIssue(),x.ports)).status,'BLOCKED');
 assert.deepEqual(delivered.importDiagnostics,diagnostics);assert.equal(delivered.privateImportDiagnostics,undefined);
 assert.equal(JSON.stringify(delivered).includes('secret'),false);
 await processWriterPreparationIssue(prepareIssue(),x.ports);assert.deepEqual(delivered.importDiagnostics,diagnostics);
 assert.deepEqual(projectWriterPreparationImportDiagnostics({code:diagnostics.code,privateImportDiagnostics:diagnostics}),{});
 assert.deepEqual(projectWriterPreparationImportDiagnostics({code:diagnostics.code,importDiagnostics:{...diagnostics,
  diagnostic:{...diagnostics.diagnostic,dependencyPath:'C:/private/file.mjs'}}}),{});
});
test('fixed Writer preparation accepts only existing A reference, never arbitrary command/path or B mode',()=>{
 assert.equal(parseWriterPreparationIssue(prepareIssue()).preimageIssueNumber,5437);
 for(const mutate of [x=>x.user.id++,x=>x.labels=[],x=>x.state='closed',x=>x.pull_request={},
  x=>{const r=JSON.parse(x.body);r.command='--execute';x.body=JSON.stringify(r);},
  x=>{const r=JSON.parse(x.body);r.operation='writer-install';x.body=JSON.stringify(r);},
  x=>{const r=JSON.parse(x.body);r.preimageIssueNumber='../ledger';x.body=JSON.stringify(r);}]){
  const i=prepareIssue();mutate(i);assert.equal(parseWriterPreparationIssue(i),null);
 }
});
test('Writer preparation projects only validated digest summary and never grants install permission',()=>{
 const r=parseWriterPreparationIssue(prepareIssue());assert.deepEqual(projectWriterPreparation(prepared(),r),prepared());
 for(const bad of [{...prepared(),manifest:{}},{...prepared(),operationalWrites:1},{...prepared(),executionAuthorized:true},
  {...prepared(),issueNumber:1},{...prepared(),manifestSha256:'path-secret'}])assert.throws(()=>projectWriterPreparation(bad,r));
});
test('Writer preparation reuses receipt and retries only publication after network failure',async()=>{
 const x=preparationFixture();x.ports.publish=()=>{throw Error('GitHub unavailable');};
 assert.equal((await processWriterPreparationIssue(prepareIssue(),x.ports)).status,'PASS');
 x.ports.publish=()=>{};
 assert.equal((await processWriterPreparationIssue(prepareIssue(),x.ports)).reused,true);assert.equal(x.executions,1);
 const changed=prepareIssue();changed.body+=' ';
 await assert.rejects(processWriterPreparationIssue(changed,x.ports),/REQUEST_CHANGED/);
});
test('Writer preparation preserves real STOP and interrupted observations without automatic rerun',async()=>{
 const x=preparationFixture();x.ports.prepare=()=>{throw Object.assign(Error(),{code:'WRITER_B_PREPARATION_TASK_TRACE_STOP'});};
 const result=await processWriterPreparationIssue(prepareIssue(),x.ports);
 assert.equal(result.status,'BLOCKED');assert.equal(result.code,'WRITER_B_PREPARATION_TASK_TRACE_STOP');
 const y=preparationFixture(),r=parseWriterPreparationIssue(prepareIssue());
 y.ports.save(r,{status:'RUNNING',bodyDigest:r.bodyDigest,issueNumber:r.issueNumber,requestId:r.requestId});
 assert.equal((await processWriterPreparationIssue(prepareIssue(),y.ports)).status,'UNKNOWN');assert.equal(y.executions,0);
});
test('Writer preparation output injection is not persisted or published; timeout remains unknown',async()=>{
 const x=preparationFixture();x.ports.prepare=()=>({...prepared(),manifest:{secret:'not-for-publication'}});
 let published;x.ports.publish=(_r,v)=>{published=v;};
 assert.equal((await processWriterPreparationIssue(prepareIssue(),x.ports)).status,'BLOCKED');
 assert.equal(JSON.stringify(published).includes('not-for-publication'),false);assert.equal(x.record.result,undefined);
 const y=preparationFixture();y.ports.prepare=()=>{throw Object.assign(Error(),{code:'WRITER_PREPARATION_EXECUTION_TIMEOUT'});};
 assert.equal((await processWriterPreparationIssue(prepareIssue(),y.ports)).status,'UNKNOWN');
});
test('recovery installer is detached from the worker and uses only the fixed installer argument',()=>{
 let observed,unreferenced=false;
 startRecoveryInstaller('/trusted','a'.repeat(40),(binary,args,options)=>{
  observed={binary,args,options};return {on:()=>{},unref:()=>{unreferenced=true;}};
 });
 assert.equal(observed.options.detached,true);assert.equal(observed.options.windowsHide,true);
 assert.equal(observed.options.stdio,'ignore');assert.equal(observed.args[1],'a'.repeat(40));assert.equal(unreferenced,true);
});
test('detached recovery installer actually survives source worker exit',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'recovery-worker-lifetime-'));
 fs.mkdirSync(path.join(directory,'tools'));
 fs.writeFileSync(path.join(directory,'tools/install-recovery-lane.mjs'),
  `import fs from 'node:fs';import os from 'node:os';setTimeout(()=>{process.chdir(os.tmpdir());fs.writeFileSync(${JSON.stringify(path.join(directory,'complete'))},'done');},250);`);
 const moduleUrl=pathToFileURL(path.resolve('tools/independent-recovery-lane.mjs')).href;
 const launcher=`import {spawn} from 'node:child_process';import {startRecoveryInstaller} from ${JSON.stringify(moduleUrl)};`+
  `startRecoveryInstaller(${JSON.stringify(directory)},'${'a'.repeat(40)}',(_binary,args,options)=>spawn(process.execPath,args,options));process.exit(0);`;
 execFileSync(process.execPath,['--input-type=module','-e',launcher],{windowsHide:true,timeout:10000});
 for(let i=0;i<100&&!fs.existsSync(path.join(directory,'complete'));i++)await new Promise(resolve=>setTimeout(resolve,50));
 assert.equal(fs.readFileSync(path.join(directory,'complete'),'utf8'),'done');
 // The detached child can still hold its cwd for a short time after the
 // completion marker. Retry only removal of this test-owned TEMP directory.
 fs.rmSync(directory,{recursive:true,maxRetries:5,retryDelay:100});
});
test('activation resume requires exact staged source, protection, original owner and dead updater',()=>{
 const state={result:{status:'STAGED',sourceSha:'source',sourceMainSpecSha256:'spec',maintenanceManifestSha256:'maintenance',protectionSha256:'protected',oldPid:1},
  source:'source',specDigest:'spec',installed:{sha256:'watch',recoveryLane:{sourceSha:'source',sha256:'worker',runtimeVerifierSha256:'verifier'}},
  watchDigest:'watch',workerDigest:'worker',verifierDigest:'verifier',maintenanceDigest:'maintenance',protectionDigest:'protected',
  active:{sourceSha:'source'},activeAlive:false,owner:{pid:1}};
 assert.equal(verifyStagedRecoveryActivation(state),true);
 for(const patch of [{activeAlive:true},{owner:{pid:2}},{workerDigest:'changed'},{specDigest:'changed'},
  {protectionDigest:'changed'},{maintenanceDigest:'changed'},{result:{...state.result,status:'PASS'}}])
  assert.equal(verifyStagedRecoveryActivation({...state,...patch}),false);
});
const hash=b=>createHash('sha256').update(b).digest('hex');
const spec=JSON.parse(fs.readFileSync(new URL('../approvals/maintenance-recoveries/pc-update-53610000-9e6c-4d9f-a0cf-202612020001.installed.json',import.meta.url)));
const raw=Buffer.from(JSON.stringify(spec));
const body={schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId:'pc-11111111-2222-4333-8444-555555555555',
 chatId:'chat-recovery-lane-test',operation:'controller-installed-recovery',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
 targetControllerSha:spec.targetControllerSha,approvalManifestSha256:hash(raw),originalRequestId:spec.requestId};
const issue=()=>({number:8000,state:'open',title:'pc-independent-controller-recovery',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-maintenance'}],body:JSON.stringify(body)});
const checked=()=>({status:'ORIGINAL_LINEAGE_VERIFIED_READONLY',requestId:spec.requestId,targetControllerSha:spec.targetControllerSha,
 changed:false,recoveryAuthorized:false,casDigests:{...spec.casDigests}});
function fixture(){
 const records=new Map(),calls=[],effects=new Set();
 return {records,calls,effects,ports:{
  load:r=>records.get(r.requestId)??null,save:(r,v,exclusive)=>{if(exclusive&&records.has(r.requestId))throw Object.assign(Error(),{code:'EEXIST'});records.set(r.requestId,{...v});},
  spec:()=>raw,stage:()=>{calls.push('stage');return '/trusted-source';},
  execute:(_d,_s,mode)=>{calls.push(mode);return mode==='inspect-installed'?checked():{status:'RECOVERED_INSTALLED_STATE',requestId:spec.requestId,installedSha:spec.targetControllerSha,leaseArchived:true,originalRequestRetried:false,code:'INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN'};},
  claim:r=>{calls.push('claim');if(effects.has(r.originalRequestId))throw Object.assign(Error(),{code:'EEXIST'});effects.add(r.originalRequestId);},
  reconnect:()=>calls.push('reconnect'),publish:()=>calls.push('publish'),reconcile:()=>null
 }};
}
test('independent transport accepts generic V2 without adding original issue to a code table',()=>{
 const r=parseRecoveryLaneIssue(issue());assert.equal(r.originalRequestId,spec.requestId);
 assert.equal(validateRecoveryLaneSpec(raw,r).sourceSha,spec.sourceSha);assert.equal(sameRecoveryCas(checked(),spec),true);
 const another=structuredClone(spec);another.requestId='pc-update-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
 const bytes=Buffer.from(JSON.stringify(another));assert.equal(validateRecoveryLaneSpec(bytes,{...r,originalRequestId:another.requestId,approvalManifestSha256:hash(bytes)}).requestId,another.requestId);
});
for(const [name,mutate] of Object.entries({actor:x=>x.user.id++,label:x=>x.labels=[],closed:x=>x.state='closed',arbitraryCommand:x=>{const b=JSON.parse(x.body);b.command='whoami';x.body=JSON.stringify(b);},path:x=>{const b=JSON.parse(x.body);b.originalRequestId='../owner';x.body=JSON.stringify(b);}}))
 test('denies '+name,()=>{const x=issue();mutate(x);assert.equal(parseRecoveryLaneIssue(x),null);});
test('manifest hash, paths and live seven-file CAS are binding',()=>{
 const r=parseRecoveryLaneIssue(issue());assert.throws(()=>validateRecoveryLaneSpec(Buffer.from('{}'),r));
 const bad=structuredClone(spec);bad.files[0].path='../other';const bytes=Buffer.from(JSON.stringify(bad));
 assert.throws(()=>validateRecoveryLaneSpec(bytes,{...r,approvalManifestSha256:hash(bytes)}));
 const c=checked();c.casDigests.ownerSha256='a'.repeat(64);assert.equal(sameRecoveryCas(c,spec),false);
});
test('read-only request works with held install lease and never claims or restarts anything',async()=>{
 const x=fixture(),i=issue(),b=JSON.parse(i.body);i.title='pc-controller-recovery-inspect';b.operation='controller-recovery-inspect';i.body=JSON.stringify(b);
 const result=await processRecoveryLaneIssue(i,x.ports);assert.equal(result.status,'PASS');
 assert.deepEqual(x.calls,['stage','inspect-installed','publish']);assert.equal(x.effects.size,0);
});
test('Receiver stopped or older admission code is not a dependency of recovery',async()=>{
 const x=fixture();const result=await processRecoveryLaneIssue(issue(),x.ports);
 assert.equal(result.status,'PASS');assert.deepEqual(x.calls,['stage','inspect-installed','claim','reconnect','reconcile-installed','publish']);
 const source=fs.readFileSync(new URL('../tools/independent-recovery-lane.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/from ['"].*(maintenance-agent|independent-cas|controller\/)/);
});
test('Controller stopped can reconnect only byte-verified target after owner and all children are dead',()=>{
 const state={host:{controllerSourceSha:'a'.repeat(40)},status:{pid:4,sourceSha:'a'.repeat(40)},owner:{pid:4},ownerAlive:false,childrenAlive:false,sourceVerified:true,targetSha:'a'.repeat(40)};
 assert.equal(decideSupervisorReconnect(state),'RECONNECT_VERIFIED_INSTALLED');
 assert.equal(decideSupervisorReconnect({...state,childrenAlive:true}),'OWNER_UNVERIFIED');
 assert.equal(decideSupervisorReconnect({...state,ownerAlive:true}),'ALREADY_RUNNING');
 assert.equal(decideSupervisorReconnect({...state,sourceVerified:false}),'SOURCE_UNVERIFIED');
 assert.equal(decideSupervisorReconnect({...state,ownerAlive:null}),'OWNER_UNVERIFIED');
});
test('CAS drift cannot claim or execute recovery',async()=>{
 const x=fixture();x.ports.execute=()=>({...checked(),casDigests:{}});
 await assert.rejects(processRecoveryLaneIssue(issue(),x.ports),/PREFLIGHT_OR_CAS/);assert.equal(x.effects.size,0);
});
test('same request never executes twice and a second UUID cannot duplicate original effect',async()=>{
 const x=fixture();await processRecoveryLaneIssue(issue(),x.ports);await processRecoveryLaneIssue(issue(),x.ports);
 assert.equal(x.calls.filter(v=>v==='reconcile-installed').length,1);
 const other=issue(),b=JSON.parse(other.body);b.requestId='pc-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';other.number++;other.body=JSON.stringify(b);
 assert.equal((await processRecoveryLaneIssue(other,x.ports)).status,'BLOCKED');
 assert.equal(x.calls.filter(v=>v==='reconcile-installed').length,1);
});
test('changed request body cannot reuse a durable claim',async()=>{
 const x=fixture();await processRecoveryLaneIssue(issue(),x.ports);const other=issue();other.body+=' ';
 await assert.rejects(processRecoveryLaneIssue(other,x.ports),/REQUEST_CHANGED/);
});
test('interrupted archive reconciles existing receipt without running the effect again',async()=>{
 const x=fixture();x.ports.execute=(_d,_s,mode)=>{x.calls.push(mode);if(mode==='inspect-installed')return checked();throw Error('timeout');};
 assert.equal((await processRecoveryLaneIssue(issue(),x.ports)).status,'UNKNOWN');
 x.ports.reconcile=()=>({status:'PASS',code:'RECOVERY_LANE_EXISTING_ARCHIVE_RECONCILED',leaseArchived:true});
 assert.equal((await processRecoveryLaneIssue(issue(),x.ports)).status,'PASS');
 assert.equal(x.calls.filter(v=>v==='reconcile-installed').length,1);
});
test('GitHub delivery outage preserves result and later transfers it without replay',async()=>{
 const x=fixture();let posts=0;x.ports.publish=()=>{posts++;if(posts===1)throw Error('offline');};
 assert.equal((await processRecoveryLaneIssue(issue(),x.ports)).status,'PASS');
 assert.equal((await processRecoveryLaneIssue(issue(),x.ports)).reused,true);
 assert.equal(posts,2);assert.equal(x.calls.filter(v=>v==='reconcile-installed').length,1);
});
test('post-recovery inspection reuses the verified archive rather than claiming another effect',async()=>{
 const x=fixture();x.ports.execute=()=>({status:'RECOVERED_INSTALLED_STATE',requestId:spec.requestId,leaseArchived:true});
 x.ports.reconcile=()=>({status:'PASS',code:'RECOVERY_LANE_EXISTING_ARCHIVE_RECONCILED',leaseArchived:true});
 const result=await processRecoveryLaneIssue(issue(),x.ports);assert.equal(result.status,'PASS');assert.equal(result.changed,false);
 assert.equal(x.effects.size,0);assert.equal(x.calls.includes('reconnect'),false);
});
test('bootstrap uses its own lane and accepts only exact dead interrupted installation',()=>{
 const expected={requestId:spec.requestId,ownerSha256:'o',markerSha256:'m',ledgerSha256:'l'};
 const state={lease:{pid:5,nonce:'same'},marker:{requestOwnerPid:5,nonce:'same'},ledger:{requestId:spec.requestId,status:'RECOVERY_REQUIRED'},ownerAlive:false,expected,digests:{ownerSha256:'o',markerSha256:'m',ledgerSha256:'l'}};
 assert.equal(verifyBootstrapLease(state),true);assert.equal(verifyBootstrapLease({...state,ownerAlive:true}),false);
 assert.equal(verifyBootstrapLease({...state,marker:{requestOwnerPid:5,nonce:'other'}}),false);
 assert.equal(verifyBootstrapLease({...state,digests:{...state.digests,ownerSha256:'changed'}}),false);
 const watchdog=fs.readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');
 const lane=watchdog.split('function ensureRecoveryLane(){')[1].split('function rotateRecoveryWatchdog(){')[0];
 assert.doesNotMatch(lane,/controller-install|verifyController|independent-cas/);
 assert.match(lane,/path.join\(home,'independent-recovery-lane.mjs'\)/);
 assert.match(lane,/spawn\(node,\[file,'--poll'\]/);
 assert.match(lane,/'ipc'/);
});
test('different source revisions cannot concurrently update the recovery runtime',()=>{
 const area=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-recovery-update-'));
 const release=acquireRecoveryLaneUpdate(area,'a'.repeat(40));
 assert.throws(()=>acquireRecoveryLaneUpdate(area,'b'.repeat(40)),{code:'EEXIST'});
 release();const next=acquireRecoveryLaneUpdate(area,'b'.repeat(40));next();
 fs.rmSync(area,{recursive:true});
});
test('a changed update owner cannot be released by another transaction',()=>{
 const area=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-recovery-update-'));
 const release=acquireRecoveryLaneUpdate(area,'a'.repeat(40)),owner=path.join(area,'active','owner.json');
 const previous=fs.readFileSync(owner);fs.writeFileSync(owner,JSON.stringify({nonce:'other'}));
 assert.throws(release,/CLAIM_CHANGED/);assert.equal(fs.existsSync(owner),true);
 fs.writeFileSync(owner,previous);release();fs.rmSync(area,{recursive:true});
});
test('fixed recovery self-update authenticates source/spec without arbitrary commands or refs',()=>{
 const i=issue();i.title='pc-recovery-lane-update';i.body=JSON.stringify({schema:'ZGMINI_RECOVERY_LANE_UPDATE_REQUEST_V1',operation:'recovery-lane-update',
  requestId:body.requestId,controlRepository:body.controlRepository,sourceSha:'a'.repeat(40),manifestSha256:'b'.repeat(64)});
 assert.equal(parseRecoveryLaneUpdate(i).sourceSha,'a'.repeat(40));
 const bad=JSON.parse(i.body);bad.command='node evil';i.body=JSON.stringify(bad);assert.equal(parseRecoveryLaneUpdate(i),null);
 const source=fs.readFileSync(new URL('../tools/independent-recovery-lane.mjs',import.meta.url),'utf8');
 assert.match(source,/tools\/install-recovery-lane.mjs/);assert.match(source,/RECOVERY_LANE_UPDATE_ARCHIVE_VERIFIED/);
});
test('request revoked before effect claim does not start runtime or archive',async()=>{
 const x=fixture();x.ports.claim=()=>{throw Object.assign(Error(),{code:'RECOVERY_LANE_REQUEST_REVOKED'});};
 assert.equal((await processRecoveryLaneIssue(issue(),x.ports)).status,'BLOCKED');
 assert.equal(x.calls.includes('reconnect'),false);assert.equal(x.calls.includes('reconcile-installed'),false);
});
test('a new Receiver version is authorized by its own Main handoff spec instead of stale peer pins',()=>{
 const approval=JSON.parse(fs.readFileSync(new URL('../approvals/maintenance-handoffs/5bffa8a43cd1cf94fce506521ca3288119f518a8.json',import.meta.url)));
 const keys=['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs','tools/maintenance-agent.mjs','tools/maintenance-lock.mjs','tools/update.mjs','tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs'];
 const manifest={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:approval.targetSha,files:Object.fromEntries(keys.map(p=>[p,approval.files[p]]))};
 assert.equal(verifyRecoveryMaintenanceSpec(manifest,approval),true);
 assert.equal(verifyRecoveryMaintenanceSpec({...manifest,sourceSha:'a'.repeat(40)},approval),false);
 assert.equal(verifyRecoveryMaintenanceSpec({...manifest,files:{...manifest.files,'tools/evil.mjs':'a'.repeat(64)}},approval),false);
 const changed=structuredClone(manifest);changed.files[keys[0]]='b'.repeat(64);assert.equal(verifyRecoveryMaintenanceSpec(changed,approval),false);
});
test('independent heartbeat continues while a long recovery operation awaits completion',async()=>{
 let finish;const pending=new Promise(resolve=>{finish=resolve;}),beats=[];
 const stop=runRecoveryLoop({poll:()=>pending,assertBound:()=>{},report:s=>beats.push(s),intervalMs:500,heartbeatMs:10});
 await new Promise(resolve=>setTimeout(resolve,55));
 assert.ok(beats.length>=3);assert.ok(beats.some(s=>s.phase==='POLLING'));
 finish({status:'LISTENING',results:[]});await new Promise(resolve=>setTimeout(resolve,15));stop();
 assert.ok(beats.some(s=>s.status==='LISTENING'));
});
test('invalid parent identity stops only recovery heartbeat and does not dispatch a new effect',async()=>{
 let checks=0,fatals=0,polls=0;
 const stop=runRecoveryLoop({poll:async()=>{polls++;return {status:'LISTENING'};},assertBound:()=>{if(++checks>2)throw Error('lost');},
  onFatal:()=>fatals++,report:()=>{},intervalMs:20,heartbeatMs:10});
 await new Promise(resolve=>setTimeout(resolve,55));stop();assert.equal(fatals,1);assert.equal(polls,1);
});

test('#5513 preparation failure summary is sanitized and reused without executing again',async()=>{
 const x=preparationFixture();let calls=0;
 const diagnostics=['ORIGINAL','TASK','CANDIDATE','IMPORT'].map((group,i)=>({group,state:i===0?'BLOCKED':i===3?'UNVERIFIED':'PASS',failed:i===0?1:0,unverified:i===3?1:0,codes:i===0?['WRITER_B_SINGLE_PC_REQUIRED_FILE_ABSENT_STOP']:[],rawPath:'private path'}));
 x.ports.prepare=()=>{calls++;throw Object.assign(Error('private message'),{code:'WRITER_B_SINGLE_PC_REQUIRED_FILE_ABSENT_STOP',preparationDiagnostics:diagnostics});};
 let published;x.ports.publish=(_r,v)=>{published=v;};
 const first=await processWriterPreparationIssue(prepareIssue(),x.ports);
 assert.equal(first.status,'BLOCKED');assert.equal(first.preparationDiagnostics[3].state,'UNVERIFIED');
 assert.doesNotMatch(JSON.stringify(published),/private/);
 assert.deepEqual(projectWriterPreparationDiagnostics(published),{preparationDiagnostics:first.preparationDiagnostics});
 assert.equal((await processWriterPreparationIssue(prepareIssue(),x.ports)).reused,true);assert.equal(calls,1);
 const bad=structuredClone(diagnostics);bad[0].codes=['not-safe/path'];assert.deepEqual(projectWriterPreparationDiagnostics({preparationDiagnostics:bad}),{});
 const contradictory=structuredClone(diagnostics);contradictory[0].state='PASS';assert.deepEqual(projectWriterPreparationDiagnostics({preparationDiagnostics:contradictory}),{});
});


test('#5513 private import evidence survives receipt reuse but never reaches publication',async()=>{
 const x=preparationFixture(),code='WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP';
 const first={sourceKind:'APPROVED_AFTER',sourcePath:'lib/a.mjs',dependencyPath:'lib/missing.mjs',reason:'NOT_FOUND',raw:'private'};
 const second={...first,dependencyPath:'worker/other.mjs'};
 const groups=['ORIGINAL','TASK','CANDIDATE','IMPORT'].map((group,i)=>({group,state:i===0||i===3?'BLOCKED':'PASS',failed:i===0||i===3?1:0,unverified:0,codes:i===0?['WRITER_B_PREIMAGE_FILE_STATE_STOP']:i===3?[code]:[]}));
 let calls=0;const published=[];
 x.ports.prepare=()=>{calls++;throw Object.assign(Error(),{code:groups[0].codes[0],preparationDiagnostics:groups,privateImportDiagnostics:{code,diagnostic:first,diagnostics:[first,second],diagnosticsOmitted:0}});};
 x.ports.publish=(_r,v)=>published.push(v);
 const receipt=await processWriterPreparationIssue(prepareIssue(),x.ports);
 assert.equal(receipt.code,groups[0].codes[0]);assert.equal(x.record.privateImportDiagnostics.diagnostics.length,2);
 assert.equal(x.record.privateImportDiagnostics.diagnostic.raw,undefined);
 assert.equal((await processWriterPreparationIssue(prepareIssue(),x.ports)).reused,true);assert.equal(calls,1);
 assert.equal(published.length,2);assert.doesNotMatch(JSON.stringify(published),/missing\\.mjs|other\\.mjs|privateImportDiagnostics/);
});
test('#5513 malformed private diagnostic is excluded from the receipt',async()=>{
 const x=preparationFixture(),code='WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP';
 x.ports.prepare=()=>{throw Object.assign(Error(),{code,privateImportDiagnostics:{code,diagnostic:{sourceKind:'APPROVED_AFTER',sourcePath:'lib/a.mjs',dependencyPath:'lib/../private.mjs',reason:'NOT_FOUND'}}});};
 await processWriterPreparationIssue(prepareIssue(),x.ports);assert.equal(x.record.privateImportDiagnostics,undefined);
});


test('pre-switch recovery uses existing independent claim and never reconnects rejected target',async()=>{
 const a={schema:'ZGMINI_PC_PRE_SWITCH_INTAKE_APPROVAL_V1',operation:'RECONCILE_PRE_SWITCH_INTAKE',approved:true,
  requestId:'pc-update-18830000-5665-4cf1-9a31-202612040001',issueNumber:5667,
  targetControllerSha:'c98646d1cf7c26993058a386d9ce7a7d69136ac2',actualControllerSha:'f26d3c07ee4db79270659e4b048592904bbf6537',
  sourceSha:'a'.repeat(40),proofIssueNumber:5692,proofCommitment:'b'.repeat(64),
  files:['tools/controller-intake-recovery.mjs','tools/automation-status.mjs','tools/update.mjs','tools/maintenance-apply.mjs','tools/maintenance-contract.mjs','tools/maintenance-lock.mjs','tools/source-bundle-register.mjs','controller/fixed-readonly-bytes.mjs','r17-writer-b/r17-b-claim.mjs'].map(path=>({path,sha256:'c'.repeat(64)}))};
 const bytes=Buffer.from(JSON.stringify(a)),i=issue(),v=JSON.parse(i.body);
 i.body=JSON.stringify({...v,originalRequestId:a.requestId,targetControllerSha:a.targetControllerSha,approvalManifestSha256:hash(bytes)});
 const r=parseRecoveryLaneIssue(i);
 assert.equal(validateRecoveryLaneSpec(bytes,r).actualControllerSha,a.actualControllerSha);
 const proof={status:'PRE_SWITCH_CURRENT_STATE_PROOF_VERIFIED',requestId:a.requestId,actualControllerSha:a.actualControllerSha,
  targetControllerSha:a.targetControllerSha,proofCommitment:a.proofCommitment,changed:false,recoveryAuthorized:false};
 assert.equal(sameRecoveryCas(proof,a),true);
 assert.equal(sameRecoveryCas({...proof,proofCommitment:'f'.repeat(64)},a),false);
 const x=fixture();x.ports.spec=()=>bytes;x.ports.execute=(_d,_s,mode)=>{
  x.calls.push(mode);
  return mode==='inspect-preswitch'?proof:{status:'PRE_SWITCH_INTAKE_RECOVERED',code:'PRE_SWITCH_INTAKE_RECOVERED',
   requestId:a.requestId,actualControllerSha:a.actualControllerSha,proofCommitment:a.proofCommitment,
   workflowEnabled:true,backlogReconciled:true,originalLedgerPreserved:true,leaseArchived:true,originalRequestRetried:false};
 };
 assert.equal((await processRecoveryLaneIssue(i,x.ports)).status,'PASS');
 assert.deepEqual(x.calls,['stage','inspect-preswitch','claim','reconcile-preswitch','publish']);
 assert.equal((await processRecoveryLaneIssue(i,x.ports)).reused,true);
 assert.equal(x.calls.filter(c=>c==='reconcile-preswitch').length,1);
 const changed=fixture();changed.ports.spec=()=>bytes;changed.ports.execute=()=>({...proof,actualControllerSha:a.targetControllerSha});
 await assert.rejects(processRecoveryLaneIssue(i,changed.ports),/PREFLIGHT_OR_CAS_MISMATCH/);
 assert.equal(changed.calls.includes('claim'),false);
});

test('scoped recovery polling rejects invalid targets before touching any runtime',async()=>{
 const {pollIndependentRecoveryLane}=await import('../tools/independent-recovery-lane.mjs');
 for(const issueNumber of [0,-1,1.5,'5667'])await assert.rejects(()=>pollIndependentRecoveryLane({issueNumber}),/RECOVERY_LANE_ISSUE_SCOPE_INVALID/);
});

import {parseWatchdogLateRecoveryIssue,processWatchdogLateRecoveryIssue,verifiedWatchdogLateReceipt} from '../tools/independent-recovery-lane.mjs';
const lateIssue=()=>({number:9001,title:'pc-watchdog-current-refresh',state:'open',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-maintenance'},{name:'pc-independent'}],body:JSON.stringify({schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',operation:'current-bundle-refresh',requestId:'11111111-2222-4333-8444-555555555555',sourceSha:'a'.repeat(40),runnerName:'zgmini-pc-05',manifestSha256:'b'.repeat(64)})});
const lateReceipt=()=>({schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RECONCILIATION_V1',requestId:parseWatchdogLateRecoveryIssue(lateIssue()).requestId,sourceSha:'a'.repeat(40),status:'PASS',code:'INDEPENDENT_CAS_LATE_HEALTH_VERIFIED',stage:'HEALTHY_AFTER_RELEASE',originalStatus:'STATE_UNKNOWN',installReexecuted:false,rotationReexecuted:false,originalJournalPreserved:true,leaseArchived:true,at:'2026-12-04T08:00:00Z'});
test('late recovery uses only original authenticated refresh contract',()=>{
 assert.ok(parseWatchdogLateRecoveryIssue(lateIssue()));
 for(const mutate of [i=>i.state='closed',i=>i.user.id++,i=>i.labels.pop(),i=>i.pull_request={},i=>i.title='pc-independent-research',i=>{const r=JSON.parse(i.body);r.command='--apply';i.body=JSON.stringify(r)},i=>{const r=JSON.parse(i.body);r.requestId='../bad';i.body=JSON.stringify(r)}]){
  const i=lateIssue();mutate(i);assert.equal(parseWatchdogLateRecoveryIssue(i),null);
 }
});
test('no health proof and cooldown never stage or execute',async()=>{
 let staged=0,executed=0;
 const p={observe:async()=>({ready:false}),stage:()=>{staged++;},execute:()=>{executed++;}};
 assert.equal((await processWatchdogLateRecoveryIssue(lateIssue(),p)).code,'WATCHDOG_LATE_RECOVERY_WAIT');
 p.observe=async()=>({ready:true});p.canAttempt=()=>false;
 assert.equal((await processWatchdogLateRecoveryIssue(lateIssue(),p)).code,'WATCHDOG_LATE_RECOVERY_BACKOFF');
 assert.equal(staged,0);assert.equal(executed,0);
});
test('original request revocation or readiness change cannot invoke finalizer',async()=>{
 let executed=0,observed=0;
 const p={observe:async()=>({ready:true}),stage:()=>'/fixed',readIssue:()=>({...lateIssue(),state:'closed'}),execute:()=>{executed++;}};
 await assert.rejects(processWatchdogLateRecoveryIssue(lateIssue(),p),/REQUEST_CHANGED/);
 p.readIssue=lateIssue;p.observe=async()=>({ready:++observed===1});
 assert.equal((await processWatchdogLateRecoveryIssue(lateIssue(),p)).code,'WATCHDOG_LATE_RECOVERY_WAIT');assert.equal(executed,0);
});
test('late finalizer success is accepted only from saved receipt; repeated delivery never executes again',async()=>{
 let saved=null,executions=0,stages=0,posts=0;
 const p={observe:async()=>saved?{receipt:saved}:{ready:true},stage:()=>{stages++;return '/fixed'},readIssue:lateIssue,execute:()=>{executions++;saved=lateReceipt();return {status:'UNKNOWN'}},publish:()=>{posts++;}};
 assert.equal((await processWatchdogLateRecoveryIssue(lateIssue(),p)).status,'PASS');
 assert.equal((await processWatchdogLateRecoveryIssue(lateIssue(),p)).reused,true);
 assert.equal(executions,1);assert.equal(stages,1);assert.equal(posts,2);
});
test('stdout PASS without persisted receipt is not success; recovery result can be delivered after publication outage',async()=>{
 let saved=null,executions=0;
 const p={observe:async()=>saved?{receipt:saved}:{ready:true},stage:()=>'/fixed',readIssue:lateIssue,execute:()=>{executions++;return {status:'PASS',code:'INDEPENDENT_CAS_LATE_HEALTH_VERIFIED'}},publish:()=>{throw Error('network unavailable')}};
 assert.equal((await processWatchdogLateRecoveryIssue(lateIssue(),p)).status,'BLOCKED');
 saved=lateReceipt();await assert.rejects(processWatchdogLateRecoveryIssue(lateIssue(),p),/network unavailable/);
 p.publish=()=>{};assert.equal((await processWatchdogLateRecoveryIssue(lateIssue(),p)).reused,true);assert.equal(executions,1);
 for(const bad of [{requestId:'different'},{sourceSha:'c'.repeat(40)},{installReexecuted:true},{rotationReexecuted:true},{leaseArchived:false},{originalJournalPreserved:false},{stage:'NEW_ORIGIN_VERIFIED'}])assert.equal(verifiedWatchdogLateReceipt(parseWatchdogLateRecoveryIssue(lateIssue()),{...saved,...bad}),false);
});

import {validatePreReconcileBinding,finalizeBeforeRecoveryLaneUpdate} from '../tools/install-recovery-lane.mjs';
function bootstrapLateFixture(){
 const issue=lateIssue(),body=JSON.parse(issue.body);
 const spec={interruptedInstall:null,preReconcile:{issueNumber:issue.number,requestId:body.requestId,sourceSha:body.sourceSha,manifestSha256:body.manifestSha256}};
 const approval={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',mode:'REFRESH_19_TO_19_CAS',requestId:body.requestId,sourceSha:body.sourceSha,expectedRunnerName:body.runnerName};
 return {issue,spec,approval,manifestDigest:body.manifestSha256};
}
test('existing recovery bootstrap binds pre-finalization to exact original issue and approval',()=>{
 const f=bootstrapLateFixture();assert.ok(validatePreReconcileBinding(f.spec,f.issue,f.approval,f.manifestDigest));
 for(const mutate of [x=>x.spec.interruptedInstall={},x=>x.spec.preReconcile.command='--apply',x=>x.spec.preReconcile.requestId='../wrong',x=>x.issue.state='closed',x=>x.issue.user.id++,x=>x.issue.labels.pop(),x=>x.approval.mode='OTHER',x=>x.approval.expectedRunnerName='zgmini-pc-01',x=>x.manifestDigest='f'.repeat(64)]){
  const x=bootstrapLateFixture();mutate(x);assert.equal(validatePreReconcileBinding(x.spec,x.issue,x.approval,x.manifestDigest),null);
 }
});
test('legacy bootstrap unchanged; original receipt gates update and lost publication never replays finalization',async()=>{
 assert.equal(await finalizeBeforeRecoveryLaneUpdate({interruptedInstall:null},{}),null);
 const f=bootstrapLateFixture();let saved=null,lease=false,staged=0,executions=0,published=0;
 const p={issue:()=>f.issue,approval:()=>f.approval,manifestDigest:()=>f.manifestDigest,receipt:()=>saved,leaseAbsent:()=>lease,stage:()=>{staged++},execute:()=>{executions++;saved=lateReceipt();lease=true},publish:()=>{published++;throw Error('offline')}};
 assert.equal((await finalizeBeforeRecoveryLaneUpdate(f.spec,p)).status,'PASS');
 assert.equal((await finalizeBeforeRecoveryLaneUpdate(f.spec,p)).status,'PASS');
 assert.equal(staged,1);assert.equal(executions,1);assert.equal(published,2);
 lease=false;await assert.rejects(finalizeBeforeRecoveryLaneUpdate(f.spec,p),/RECEIPT_UNVERIFIED/);assert.equal(executions,1);
});
test('bootstrap never proceeds after revoked original request, unknown finalizer or retained live lease',async()=>{
 const f=bootstrapLateFixture();let calls=0,execs=0,saved=null,absent=false;
 const p={issue:()=>++calls===1?f.issue:{...f.issue,state:'closed'},approval:()=>f.approval,manifestDigest:()=>f.manifestDigest,receipt:()=>saved,leaseAbsent:()=>absent,stage:()=>{},execute:()=>{execs++},publish:()=>{}};
 await assert.rejects(finalizeBeforeRecoveryLaneUpdate(f.spec,p),/REQUEST_CHANGED/);assert.equal(execs,0);
 p.issue=()=>f.issue;
 await assert.rejects(finalizeBeforeRecoveryLaneUpdate(f.spec,p),/OUTCOME_UNVERIFIED/);assert.equal(execs,1);
 p.execute=()=>{execs++;saved=lateReceipt()};
 await assert.rejects(finalizeBeforeRecoveryLaneUpdate(f.spec,p),/OUTCOME_UNVERIFIED/);assert.equal(execs,2);
 absent=true;assert.equal((await finalizeBeforeRecoveryLaneUpdate(f.spec,p)).status,'PASS');assert.equal(execs,2);
});

import {observerRecoveryInstallFields} from '../tools/install-recovery-lane.mjs';
test('Observer install setting is optional and preserves unrelated manifest fields',()=>{
 const before={sha256:'old',standby:{approved:true},observerRecovery:{enabled:true,workflowId:420165650}};
 assert.deepEqual(observerRecoveryInstallFields(before,{}),{});
 const enabled=observerRecoveryInstallFields(before,{observerRecovery:{enabled:true,workflowId:420165650}});
 assert.deepEqual(enabled,{observerRecovery:{enabled:true,workflowId:420165650}});
 assert.deepEqual({...before,...observerRecoveryInstallFields(before,{})},before);
 assert.deepEqual(observerRecoveryInstallFields(before,{observerRecovery:{enabled:false,workflowId:420165650}}),{observerRecovery:{enabled:false,workflowId:420165650}});
 for(const observerRecovery of [null,{}, {enabled:true,workflowId:1},{enabled:'true',workflowId:420165650},{enabled:true,workflowId:420165650,token:'unexpected'}])
  assert.throws(()=>observerRecoveryInstallFields(before,{observerRecovery}),/RECOVERY_INSTALL_OBSERVER_SCOPE_INVALID/);
 const source=fs.readFileSync(new URL('../tools/install-recovery-lane.mjs',import.meta.url),'utf8');
 assert.ok(source.indexOf('const observerFields=observerRecoveryInstallFields(before,spec)')<source.indexOf("const claim=area+'/claim-'"));
 assert.match(source,/const next=\{\.\.\.before,\.\.\.observerFields,/);
});

import {projectRecoveryInstallerExit,install as installRecoveryLane} from '../tools/install-recovery-lane.mjs';
test('recovery installer preserves stage and bounded error classification without leaking exception text',async()=>{
 const source='a'.repeat(40);
 const r=projectRecoveryInstallerExit({source,stage:'OPERATOR_ANCESTRY',error:Object.assign(Error('private command output'),{code:'RECOVERY_INSTALL_OPERATOR_UNVERIFIED'})});
 assert.equal(r.code,'RECOVERY_INSTALL_OPERATOR_UNVERIFIED');assert.equal(r.stage,'OPERATOR_ANCESTRY');assert.equal(r.exitCode,2);
 assert.ok(!JSON.stringify(r).includes('private command output'));
 const child=projectRecoveryInstallerExit({source,stage:'PROTECTION_AND_ACL',error:Object.assign(Error('private'),{status:7,stderr:'private'})});
 assert.equal(child.code,'RECOVERY_INSTALL_CHILD_EXIT_NONZERO');assert.equal(child.childExitCode,7);
 assert.ok(!JSON.stringify(child).includes('private'));
 assert.equal(projectRecoveryInstallerExit({source,stage:'START',error:{code:'ENOENT'}}).code,'RECOVERY_INSTALL_SYSTEM_ENOENT');
 if(process.platform!=='win32'){
  const stages=[];await assert.rejects(installRecoveryLane(source,{onStage:s=>stages.push(s)}),/RECOVERY_INSTALL_OPERATOR_REQUIRED/);
  assert.deepEqual(stages,['OPERATOR_ENVIRONMENT']);
 }
});

import {readRecoveryInstallerDiagnostic} from '../tools/independent-recovery-lane.mjs';
test('detached installer spawn and process exit failures retain scoped diagnostics',()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'recovery-launch-proof-'));
 const source='a'.repeat(40);
 try{
  const handlers={};
  startRecoveryInstaller(directory,source,()=>({on:(name,fn)=>{handlers[name]=fn;},unref:()=>{}}));
  handlers.error(Object.assign(Error('private launch details'),{code:'ENOENT'}));
  assert.deepEqual(readRecoveryInstallerDiagnostic(directory,source),{stage:'SPAWN_ERROR',code:'RECOVERY_INSTALL_SPAWN_ENOENT',exitCode:null});
  assert.equal(readRecoveryInstallerDiagnostic(directory,'b'.repeat(40)),null);
  assert.ok(!fs.readFileSync(path.join(directory,'recovery-installer-spawn-error.json'),'utf8').includes('private launch details'));
  fs.rmSync(path.join(directory,'recovery-installer-spawn-error.json'));
  handlers.exit(2);
  assert.deepEqual(readRecoveryInstallerDiagnostic(directory,source),{stage:'PROCESS_EXIT',code:'RECOVERY_INSTALL_PROCESS_EXIT',exitCode:2});
  fs.writeFileSync(path.join(directory,'recovery-installer-exit.json'),JSON.stringify({schema:'ZGMINI_RECOVERY_INSTALL_EXIT_V1',sourceSha:source,stage:'OPERATOR_ANCESTRY',status:'AUTOMATION_BLOCKED',exitCode:2,code:'RECOVERY_INSTALL_OPERATOR_UNVERIFIED',at:new Date().toISOString()}));
  assert.equal(readRecoveryInstallerDiagnostic(directory,source).stage,'OPERATOR_ANCESTRY');
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});

import {recoveryInstallerOriginMode,verifyAutomaticRecoveryRequest} from '../tools/install-recovery-lane.mjs';
test('automatic installer origin is bound to exact staged owner request; manual path retains operator mode',()=>{
 const root=path.resolve('fixture-watchdog'),requestId='pc-63900000-6637-4cde-8fab-202612100005',source='a'.repeat(40),manifestSha256='b'.repeat(64);
 const dir=path.join(root,'recovery-lane','sources',requestId);
 assert.deepEqual(recoveryInstallerOriginMode(dir,root),{mode:'WATCHDOG',requestId});
 assert.deepEqual(recoveryInstallerOriginMode(path.join(root,'other',requestId),root),{mode:'OPERATOR'});
 const body=JSON.stringify({schema:'ZGMINI_RECOVERY_LANE_UPDATE_REQUEST_V1',operation:'recovery-lane-update',requestId,controlRepository:'ansqhd5774-Choi/zgmini-pc-control',sourceSha:source,manifestSha256});
 const issue={number:6639,title:'pc-recovery-lane-update',state:'open',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-maintenance'}],body};
 const record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',operation:'recovery-lane-update',requestId,sourceSha:source,issueNumber:6639,bodyDigest:createHash('sha256').update(body).digest('hex'),status:'RUNNING',code:'RECOVERY_LANE_UPDATE_CLAIMED'};
 const args={requestId,source,manifestSha256,issue,record};
 assert.equal(verifyAutomaticRecoveryRequest(args),true);
 for(const patch of [{source:'c'.repeat(40)},{manifestSha256:'d'.repeat(64)},{issue:{...issue,state:'closed'}},{issue:{...issue,user:{id:1}}},{issue:{...issue,labels:[]}},{record:{...record,status:'UNKNOWN'}},{record:{...record,bodyDigest:'wrong'}}])
  assert.equal(verifyAutomaticRecoveryRequest({...args,...patch}),false);
});
test('guardian installer attestation is read-only and preserves the existing rotation branch',()=>{
 const helper=fs.readFileSync(new URL('../watchdog-b/guardian-rotate.vbs',import.meta.url),'utf8');
 const start=helper.indexOf('If installerMode Then'),end=helper.indexOf('If UCase(CStr(WScript.Arguments(0)))="PROBE" Then',start);
 assert.ok(start>=0&&end>start);
 const block=helper.slice(start,end);
 assert.match(block,/ChildOf\(installer,worker\).*ChildOf\(worker,watch\).*ChildOf\(watch,guardian\)/);
 assert.match(block,/ExactChildArgs\(nodePath,installerPath,target,installer.CommandLine\)/);
 assert.match(block,/ExactChildArgs\(nodePath,workerPath,"--poll",worker.CommandLine\)/);
 assert.match(block,/WATCHDOG_INSTALLER_ATTESTED/);
 assert.doesNotMatch(block,/\.Terminate\(/);
 assert.match(helper.slice(end),/watch\.Terminate\(0\)/);
});

import {recoveryInstallerAuthenticatedRead,recoveryInstallerWmiRead} from '../tools/install-recovery-lane.mjs';
test('automatic installer reuses exact recovery CLI and isolates API failures without leaking child output',()=>{
 for(const [kind,route] of [['ISSUE','repos/fixture/issues/1'],['USER','user'],['REPO','repos/fixture']]){
  assert.deepEqual(recoveryInstallerAuthenticatedRead(kind,[route],(binary,args,opts)=>{
   assert.equal(binary,'C:/Program Files/GitHub CLI/gh.exe');assert.deepEqual(args,['api',route]);
   assert.equal(opts.timeout,60000);assert.equal(opts.maxBuffer,6000000);assert.equal(opts.env.GIT_TERMINAL_PROMPT,'0');
   return '{"id":1}';
  }),{id:1});
  assert.throws(()=>recoveryInstallerAuthenticatedRead(kind,[route],()=>{throw Object.assign(Error('PRIVATE_OUTPUT'),{status:1,stderr:'PRIVATE_OUTPUT'})}),e=>{
   const r=projectRecoveryInstallerExit({source:'a'.repeat(40),stage:'OPERATOR_ANCESTRY',error:e});
   assert.equal(r.code,'RECOVERY_INSTALL_GH_'+kind+'_FAILED');assert.equal(r.childExitCode,1);
   assert.ok(!JSON.stringify(r).includes('PRIVATE_OUTPUT'));return true;
  });
 }
 assert.throws(()=>recoveryInstallerWmiRead(['//NoLogo'],()=>{throw Object.assign(Error('PRIVATE_OUTPUT'),{status:5})}),e=>e.code==='RECOVERY_INSTALL_WMI_FAILED'&&e.status===5);
 assert.equal(recoveryInstallerWmiRead(['//NoLogo'],()=> 'WATCHDOG_INSTALLER_ATTESTED\n'),'WATCHDOG_INSTALLER_ATTESTED');
});

import {verifyRecoveryWorkerBinding} from '../tools/install-recovery-lane.mjs';
test('worker binding permits first authenticated poll without relaxing identity or freshness',()=>{
 const now=Date.parse('2026-12-10T12:00:00Z'),sourceSha='a'.repeat(40);
 const heartbeat={status:'LISTENING',phase:'IDLE',pid:100,watchdogPid:200,sourceSha,at:new Date(now-1000).toISOString()};
 const args={heartbeat,workerPid:100,watchdogPid:200,sourceSha,now};
 for(const state of [{status:'LISTENING',phase:'IDLE'},{status:'LISTENING',phase:'POLLING'},{status:'STARTING',phase:'POLLING'}])
  assert.doesNotThrow(()=>verifyRecoveryWorkerBinding({...args,heartbeat:{...heartbeat,...state}}));
 for(const [patch,code] of [
  [{heartbeat:null},'HEARTBEAT_INVALID'],
  [{workerPid:101},'PID_MISMATCH'],
  [{workerPid:0,heartbeat:{...heartbeat,pid:0}},'PID_MISMATCH'],
  [{watchdogPid:201},'WATCHDOG_PID_MISMATCH'],
  [{sourceSha:'b'.repeat(40)},'SOURCE_MISMATCH'],
  [{heartbeat:{...heartbeat,at:new Date(now-60000).toISOString()}},'HEARTBEAT_STALE'],
  [{heartbeat:{...heartbeat,at:new Date(now+1).toISOString()}},'HEARTBEAT_STALE'],
  [{heartbeat:{...heartbeat,at:'invalid'}},'HEARTBEAT_STALE'],
  [{heartbeat:{...heartbeat,status:'UNKNOWN',phase:'POLLING'}},'STATE_UNVERIFIED'],
  [{heartbeat:{...heartbeat,status:'STARTING',phase:'IDLE'}},'STATE_UNVERIFIED']
 ]){
  const expected='RECOVERY_INSTALL_'+(code==='WATCHDOG_PID_MISMATCH'?code:'WORKER_'+code);
  assert.throws(()=>verifyRecoveryWorkerBinding({...args,...patch}),e=>{
   assert.equal(e.code,expected);
   assert.equal(projectRecoveryInstallerExit({source:sourceSha,stage:'OPERATOR_ANCESTRY',error:e}).code,expected);
   return true;
  });
 }
});
test('automatic worker binding still requires exact live WMI attestation before any install claim',()=>{
 const source=fs.readFileSync(new URL('../tools/install-recovery-lane.mjs',import.meta.url),'utf8');
 const start=source.indexOf('function attestAutomaticRecoveryInstaller('),end=source.indexOf('export async function install(',start);
 const block=source.slice(start,end);
 assert.ok(block.indexOf('verifyAutomaticRecoveryRequest(')>=0);
 assert.ok(block.indexOf('RECOVERY_INSTALL_MODULE_PREIMAGE_DRIFT')<block.indexOf('verifyRecoveryWorkerBinding('));
 assert.ok(block.indexOf('verifyRecoveryWorkerBinding(')<block.indexOf("recoveryInstallerWmiRead(['//NoLogo',helper,'ATTEST_INSTALLER'"));
 assert.match(block,/WATCHDOG_INSTALLER_ATTESTED/);
});

test('verified binding heartbeat separates prior poll outcome from active origin while preserving Main legacy contract',async()=>{
 const now=Date.now(),base={workerPid:123,watchdogPid:456,sourceSha:'a'.repeat(40),now};
 const h={pid:123,watchdogPid:456,sourceSha:base.sourceSha,at:new Date(now-1).toISOString(),phase:'POLLING'};
 for(const status of ['STARTING','UNKNOWN','LISTENING']){
  const heartbeat={...h,status,bindingStatus:'BOUND'};
  assert.doesNotThrow(()=>verifyRecoveryWorkerBinding({...base,heartbeat}));
  for(const patch of [{bindingStatus:'UNKNOWN'},{phase:'IDLE'},{status:'unexpected'},{pid:999},{watchdogPid:999},{sourceSha:'b'.repeat(40)},{at:new Date(now-60000).toISOString()}])
   assert.throws(()=>verifyRecoveryWorkerBinding({...base,heartbeat:{...heartbeat,...patch}}),/RECOVERY_INSTALL_/);
 }
 assert.doesNotThrow(()=>verifyRecoveryWorkerBinding({...base,heartbeat:{...h,status:'STARTING'}}));
 assert.throws(()=>verifyRecoveryWorkerBinding({...base,heartbeat:{...h,status:'UNKNOWN'}}),/RECOVERY_INSTALL_WORKER_STATE_UNVERIFIED/);
 const beats=[];let finish,polls=0;
 const pending=new Promise(resolve=>{finish=resolve;});
 const stop=runRecoveryLoop({poll:()=>{polls++;if(polls===1)return Promise.reject(Error('FIRST_POLL_FAILURE'));return pending;},assertBound:()=>{},report:s=>beats.push(s),intervalMs:20,heartbeatMs:10});
 try{
  for(let i=0;i<100&&!beats.some(s=>s.phase==='POLLING'&&s.status==='UNKNOWN');i++)await new Promise(resolve=>setTimeout(resolve,10));
  const first=beats.find(s=>s.phase==='POLLING'&&s.status==='STARTING');
  const next=beats.find(s=>s.phase==='POLLING'&&s.status==='UNKNOWN');
  assert.ok(first);assert.ok(next);assert.equal(first.bindingStatus,'BOUND');assert.equal(next.bindingStatus,'BOUND');
  assert.doesNotThrow(()=>verifyRecoveryWorkerBinding({...base,now:Date.now(),heartbeat:{...h,...next}}));
 }finally{stop();finish({status:'LISTENING',results:[]});}
});
test('binding loss at poll entry prevents dispatch and polling heartbeat',async()=>{
 let checks=0,polls=0,fatals=0;const beats=[];
 const stop=runRecoveryLoop({poll:async()=>{polls++;return {status:'LISTENING'};},assertBound:()=>{if(++checks>1)throw Error('lost');},onFatal:()=>fatals++,report:s=>beats.push(s),intervalMs:20,heartbeatMs:10});
 await new Promise(resolve=>setTimeout(resolve,35));stop();
 assert.equal(polls,0);assert.equal(fatals,1);assert.equal(beats.length,1);assert.equal(beats[0].phase,'IDLE');
});

import {createRecoveryReportDelivery} from '../tools/independent-recovery-lane.mjs';
const reportMarker='<!-- independent-recovery-lane:pc-11111111-2222-4333-8444-555555555555:PASS -->';
const reportBody=()=>reportMarker+'\\nresult';
const reportComment=(body=reportBody(),id=42,owner=327938088)=>({id,user:{id:owner},body});
test('confirmed report observations reduce 120 unchanged polls to 12 comment reads without new writes',async()=>{
 let now=0,reads=0,posts=0;
 const deliver=createRecoveryReportDelivery({now:()=>now,readComments:async()=>{reads++;return [reportComment()];},postComment:async()=>{posts++;}});
 for(let i=0;i<120;i++){now=i*30000;await deliver(11,reportMarker,reportBody);}
 assert.equal(reads,12);assert.equal(posts,0);
});
test('positive POST ack is exact, issue and state markers isolated; TTL does not renew on hits',async()=>{
 let now=0,reads=0,posts=0;
 const saved=new Map();
 const deliver=createRecoveryReportDelivery({now:()=>now,readComments:async n=>{reads++;return saved.get(n)??[];},postComment:async(n,body)=>{
  posts++;const c=reportComment(body,posts);saved.set(n,[...(saved.get(n)??[]),c]);return c;
 }});
 assert.equal(await deliver(11,reportMarker,reportBody),'POSTED_CONFIRMED');
 now=299999;assert.equal(await deliver(11,reportMarker,reportBody),'CONFIRMED_RECENTLY');
 assert.equal(await deliver(12,reportMarker,reportBody),'POSTED_CONFIRMED');
 const next=reportMarker.replace(':PASS',':UNKNOWN');
 assert.equal(await deliver(11,next,()=>next+'\\nresult'),'POSTED_CONFIRMED');
 now=300000;saved.set(11,saved.get(11).filter(c=>!c.body.startsWith(reportMarker)));
 assert.equal(await deliver(11,reportMarker,reportBody),'POSTED_CONFIRMED');
 assert.equal(reads,4);assert.equal(posts,4);
});
test('ambiguous POST reconciles by original marker; failed reads, foreign ack and invalid ack never cache',async()=>{
 let reads=0,posts=0,stored=[],failRead=true;
 const deliver=createRecoveryReportDelivery({now:()=>0,readComments:async()=>{reads++;if(failRead)throw Error('READ_DOWN');return stored;},postComment:async(_n,body)=>{
  posts++;stored=[reportComment(body)];throw Error('POST_ACK_LOST');
 }});
 await assert.rejects(deliver(11,reportMarker,reportBody),/READ_DOWN/);assert.equal(posts,0);failRead=false;
 await assert.rejects(deliver(11,reportMarker,reportBody),/POST_ACK_LOST/);
 assert.equal(await deliver(11,reportMarker,reportBody),'OBSERVED');
 assert.equal(await deliver(11,reportMarker,reportBody),'CONFIRMED_RECENTLY');
 assert.equal(reads,3);assert.equal(posts,1);
 for(const ack of [null,reportComment(reportBody(),42,999),reportComment('wrong body'),reportComment(reportBody(),0)]){
  let calls=0;const invalid=createRecoveryReportDelivery({readComments:async()=>{calls++;return [reportComment(reportBody(),1,999)];},postComment:async()=>ack});
  assert.equal(await invalid(11,reportMarker,reportBody),'POSTED_UNVERIFIED');
  await invalid(11,reportMarker,reportBody);assert.equal(calls,2);
 }
});
test('report cache has bounded entries, restart and clock rollback require fresh observation',async()=>{
 let now=10,reads=0;
 const ports={now:()=>now,capacity:1,readComments:async()=>{reads++;return [reportComment()];},postComment:async()=>{throw Error('unexpected')}};
 const deliver=createRecoveryReportDelivery(ports);
 await deliver(11,reportMarker,reportBody);await deliver(12,reportMarker,reportBody);await deliver(11,reportMarker,reportBody);
 now=9;await deliver(11,reportMarker,reportBody);
 await createRecoveryReportDelivery(ports)(11,reportMarker,reportBody);
 assert.equal(reads,5);
});

import {readGraphqlRecoveryDiscovery,compareRecoveryDiscovery,RECOVERY_DISCOVERY_QUERY} from '../tools/independent-recovery-lane.mjs';
const discoveryNode=(issue=prepareIssue())=>({number:issue.number,state:'OPEN',title:issue.title,body:issue.body,
 author:{__typename:'User',login:issue.user.login,databaseId:issue.user.id},
 labels:{totalCount:issue.labels.length,pageInfo:{hasNextPage:false},nodes:issue.labels}});
const discoveryPage=(nodes,total=nodes.length,next=false,cursor=null)=>({data:{
 viewer:{login:'ansqhd5774-Choi',databaseId:327938088},
 repository:{nameWithOwner:'ansqhd5774-Choi/zgmini-pc-control',databaseId:1442936296,owner:{__typename:'User',login:'ansqhd5774-Choi',databaseId:327938088},
 issues:{nodes,totalCount:total,pageInfo:{hasNextPage:next,endCursor:cursor}}},
 rateLimit:{cost:2,remaining:4900,resetAt:'2026-12-10T14:00:00Z'}}});
test('GraphQL discovery normalizes exact authenticated owner issue fields and accounts for every page cost',async()=>{
 const issue=prepareIssue(),second={...issue,number:8999};
 const calls=[];
 const actual=await readGraphqlRecoveryDiscovery(async cursor=>{
  calls.push(cursor);return cursor===null?discoveryPage([discoveryNode(issue)],2,true,'cursor1'):discoveryPage([discoveryNode(second)],2);
 });
 assert.deepEqual(calls,[null,'cursor1']);assert.equal(actual.pages,2);assert.equal(actual.cost,4);
 assert.equal(compareRecoveryDiscovery([issue,second],actual.issues).parity,true);
 assert.match(RECOVERY_DISCOVERY_QUERY,/states: \[OPEN\]/);
 assert.match(RECOVERY_DISCOVERY_QUERY,/labels: \["pc-maintenance"\]/);
 assert.doesNotMatch(RECOVERY_DISCOVERY_QUERY,/\bmutation\b/);
});
test('GraphQL discovery rejects partial errors, identity drift, missing pages or labels, and cursor cycles',async()=>{
 const cases=[
  [p=>({...p,errors:[{message:'partial'}]}),'RESPONSE_ERROR'],
  [p=>{p.data.viewer.databaseId=0;return p;},'IDENTITY_UNVERIFIED'],
  [p=>{p.data.repository.databaseId=0;return p;},'IDENTITY_UNVERIFIED'],
  [p=>{p.data.repository.owner.databaseId=0;return p;},'IDENTITY_UNVERIFIED'],
  [p=>{p.data.repository.issues.nodes[0].author.databaseId=0;return p;},'AUTHOR_UNVERIFIED'],
  [p=>{p.data.repository.issues.nodes[0].labels.pageInfo.hasNextPage=true;return p;},'ISSUE_INCOMPLETE'],
  [p=>{p.data.repository.issues.nodes[0].labels.totalCount=2;return p;},'ISSUE_INCOMPLETE'],
  [p=>{p.data.repository.issues.totalCount=2;return p;},'INVENTORY_INCOMPLETE'],
  [p=>{p.data.rateLimit.cost=null;return p;},'RATE_EVIDENCE_INVALID'],
  [p=>{p.data.repository.issues.pageInfo={hasNextPage:true,endCursor:null};p.data.repository.issues.totalCount=2;return p;},'CURSOR_INVALID']
 ];
 for(const [alter,code] of cases)await assert.rejects(()=>readGraphqlRecoveryDiscovery(()=>alter(discoveryPage([discoveryNode()]))),new RegExp(code));
 await assert.rejects(()=>readGraphqlRecoveryDiscovery(()=>discoveryPage([discoveryNode()],2,true,'same')),/ISSUE_INCOMPLETE|CURSOR_INVALID/);
});
test('GraphQL parity compares admitted requests including body bytes, owner, labels and order; ignores unrelated PRs',async()=>{
 const i=prepareIssue(),second={...i,number:8999};
 const normalized=(await readGraphqlRecoveryDiscovery(()=>discoveryPage([discoveryNode(i),discoveryNode(second)]))).issues;
 assert.equal(compareRecoveryDiscovery([i,second],normalized).parity,true);
 assert.equal(compareRecoveryDiscovery([i,second,{...i,number:8998,title:'unrelated PR',pull_request:{}}],normalized).parity,true);
 // All four parsers bind exact owner and request shape. Changed body bytes
 // remain valid JSON but must fail parity before any transport switch.
 const changed=normalized.map((x,n)=>n?x:{...x,body:x.body+' '});
 assert.deepEqual(compareRecoveryDiscovery([i,second],changed).changed,[i.number]);
 assert.equal(compareRecoveryDiscovery([i,second],normalized.slice().reverse()).orderEqual,false);
 assert.deepEqual(compareRecoveryDiscovery([i,second],normalized.slice(1)).missing,[i.number]);
 assert.equal(compareRecoveryDiscovery([i,second],normalized.map((x,n)=>n?x:{...x,labels:[...x.labels,{name:'other'}]})).parity,false);
});
test('live GraphQL discovery retains exact existing per-effect request and approval guards',()=>{
 const source=fs.readFileSync(new URL('../tools/independent-recovery-lane.mjs',import.meta.url),'utf8');
 const start=source.indexOf('export async function pollIndependentRecoveryLane('),end=source.indexOf('export function runRecoveryLoop(',start);
 const live=source.slice(start,end);
 assert.match(live,/await discoverRecoveryIssues\(\)/);
 assert.match(live,/parseRecoveryLaneIssue\(await api\('issues\/'\+r.issueNumber\)\)/);
 assert.match(live,/RECOVERY_LANE_SPEC_CHANGED_BEFORE_CLAIM/);
 assert.match(source,/const discoverRecoveryIssues=createRecoveryDiscovery/);
 assert.doesNotMatch(live,/probeRecoveryDiscoveryParity/);
});

import {createRecoveryDiscovery,classifyRecoveryDiscoveryFailure} from '../tools/independent-recovery-lane.mjs';
const transportFailure=code=>Object.assign(Error(code),{code});
const gqlDiscovery=()=>({issues:[prepareIssue()],pages:1,cost:1,remaining:100,resetAt:'2026-12-10T14:00:00Z'});
test('normal 30-second discovery uses GraphQL only, 120 actual points in simulated hour',async()=>{
 let now=0,g=0,r=0,points=0;
 const discover=createRecoveryDiscovery({now:()=>now,readGraphql:async()=>{g++;return gqlDiscovery();},readRest:async()=>{r++;throw Error('unexpected REST');}});
 for(let i=0;i<120;i++){now=i*30000;const x=await discover();points+=x.graphqlCost;assert.equal(x.transport,'GRAPHQL');}
 assert.deepEqual({g,r,points},{g:120,r:0,points:120});
});
test('known transport outage falls back to fresh REST only; retry GraphQL at bounded interval',async()=>{
 let now=0,g=0,r=0;
 const discover=createRecoveryDiscovery({now:()=>now,readGraphql:async()=>{if(++g===1)throw transportFailure('RECOVERY_DISCOVERY_TRANSPORT_UNAVAILABLE');return gqlDiscovery();},
  readRest:async()=>{r++;return {issues:[prepareIssue()],requests:3};}});
 assert.equal((await discover()).transport,'REST_FALLBACK');now=30000;assert.equal((await discover()).transport,'REST_FALLBACK');
 now=60000;assert.equal((await discover()).transport,'GRAPHQL');assert.deepEqual({g,r},{g:2,r:2});
});
test('identity, malformed inventory and partial errors never permit fallback',async()=>{
 for(const code of ['RECOVERY_LANE_IDENTITY_UNVERIFIED','RECOVERY_GRAPHQL_RESPONSE_ERROR','RECOVERY_GRAPHQL_INVENTORY_INCOMPLETE','RECOVERY_DISCOVERY_CLI_FAILED']){
  let r=0;const discover=createRecoveryDiscovery({readGraphql:async()=>{throw transportFailure(code);},readRest:async()=>{r++;}});
  await assert.rejects(discover,new RegExp(code));assert.equal(r,0);
 }
});
test('rate limit defers only discovery, no REST fallback, bounded exponential retry and reset evidence',async()=>{
 let now=0,g=0,r=0;
 const discover=createRecoveryDiscovery({now:()=>now,readGraphql:async()=>{g++;throw transportFailure('RECOVERY_DISCOVERY_RATE_LIMIT');},readRest:async()=>{r++;}});
 for(const at of [0,30000,60000,90000,179999,180000]){now=at;await assert.rejects(discover,/RATE_LIMIT/);}
 assert.deepEqual({g,r},{g:3,r:0});
 let t=0,reads=0;const exhausted=createRecoveryDiscovery({now:()=>t,readGraphql:async()=>{reads++;return {...gqlDiscovery(),remaining:0,resetAt:new Date(120000).toISOString()};},readRest:async()=>{throw Error('unexpected');}});
 assert.equal((await exhausted()).transport,'GRAPHQL');t=120000;await assert.rejects(exhausted,/RATE_LIMIT/);
 t=121000;await exhausted();assert.equal(reads,2);
});
test('CLI rate and transport classification is narrow and sanitized',()=>{
 assert.equal(classifyRecoveryDiscoveryFailure({stderr:'gh: API rate limit exceeded for user (HTTP 403)'}),'RECOVERY_DISCOVERY_RATE_LIMIT');
 assert.equal(classifyRecoveryDiscoveryFailure({stderr:'gh: secondary rate limit (HTTP 403)'}),'RECOVERY_DISCOVERY_SECONDARY_LIMIT');
 assert.equal(classifyRecoveryDiscoveryFailure({stderr:'gh: Bad Gateway (HTTP 502)'}),'RECOVERY_DISCOVERY_TRANSPORT_UNAVAILABLE');
 assert.equal(classifyRecoveryDiscoveryFailure({stderr:'gh: forbidden (HTTP 403)'}),'RECOVERY_DISCOVERY_CLI_FAILED');
});

test('guardian recovery attestation binds the exact live recovery chain and exits before rotation',()=>{
 const helper=fs.readFileSync(new URL('../watchdog-b/guardian-rotate.vbs',import.meta.url),'utf8');
 const start=helper.indexOf('If recoveryMode Then'),end=helper.indexOf('If installerMode Then',start);
 assert.ok(start>=0&&end>start);
 const block=helper.slice(start,end);
 assert.match(block,/ChildOf\(recoveryChild,recoveryWorker\).*ChildOf\(recoveryWorker,watch\).*ChildOf\(watch,guardian\)/);
 assert.match(block,/recoveryChild\.ExecutablePath/);
 assert.match(block,/recoveryWorker\.ExecutablePath/);
 assert.match(block,/recovery-lane\\sources\\.*stageId.*\\tools\\maintenance-recovery\.mjs/);
 assert.match(block,/ExactRecoveryArgs\(nodePath,recoveryPath,mode,originalId,sourceSha,recoveryChild\.CommandLine\)/);
 assert.match(block,/ExactChildArgs\(nodePath,recoveryWorkerPath,"--poll",recoveryWorker\.CommandLine\)/);
 assert.match(block,/WATCHDOG_RECOVERY_CHILD_ATTESTED"\s+WScript\.Quit 0/);
 assert.doesNotMatch(block,/\.Terminate\(/);
 assert.match(helper.slice(end),/watch\.Terminate\(0\)/);
});

test('guardian recovery attestation accepts only fixed argument grammar and preserves legacy mode selection',()=>{
 const helper=fs.readFileSync(new URL('../watchdog-b/guardian-rotate.vbs',import.meta.url),'utf8');
 const matcher=helper.slice(helper.indexOf('Function ExactRecoveryArgs('),helper.indexOf('Function ChildOf('));
 assert.match(matcher,/expected=Array\(LCase\(binary\),LCase\(script\),LCase\(mode\),"--request-id",LCase\(originalId\),"--source-sha",LCase\(sourceSha\)\)/);
 assert.match(matcher,/UBound\(tokens\)<>UBound\(expected\) Then Exit Function/);
 assert.match(matcher,/tokens\(i\)<>expected\(i\) And tokens\(i\)<>q & expected\(i\) & q Then Exit Function/);
 assert.match(helper,/Arguments\.Count=8 Then\s+If UCase\(CStr\(WScript\.Arguments\(0\)\)\)<>"ATTEST_RECOVERY" Then Deny/);
 assert.match(helper,/If mode<>"inspect-installed-final" And mode<>"reconcile-installed" Then Deny/);
 assert.match(helper,/Arguments\.Count=6 Then\s+If UCase\(CStr\(WScript\.Arguments\(0\)\)\)<>"ATTEST_INSTALLER" Then Deny/);
 assert.match(helper,/If Not installerMode And Not recoveryMode And UCase\(CStr\(WScript\.Arguments\(0\)\)\)<>"ATTEST" And elapsed<600 Then Deny/);
});

import {verifyContinuationArchive,reconcileCompletedContinuation} from '../tools/independent-recovery-lane.mjs';

function completedContinuationFixture(){
 const bytes=o=>Buffer.from(JSON.stringify(o)+'\n');
 const ownerBytes=bytes({pid:23,nonce:'owner'}),markerBytes=bytes({requestId:spec.requestId}),
  ledgerBytes=bytes({requestId:spec.requestId,status:'RECOVERY_REQUIRED'});
 const old={...structuredClone(spec),originalPostcheckVerified:false,sevenFileCasVerified:true,
  casDigests:{...spec.casDigests,ownerSha256:hash(ownerBytes),markerSha256:hash(markerBytes),ledgerSha256:hash(ledgerBytes)}};
 const originalBytes=bytes(old),i=issue();
 i.body=JSON.stringify({...JSON.parse(i.body),approvalManifestSha256:hash(originalBytes)});
 const r=parseRecoveryLaneIssue(i);
 const receiptBytes=bytes({schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',requestId:r.requestId,
  issueNumber:r.issueNumber,originalRequestId:r.originalRequestId,bodyDigest:r.bodyDigest,
  status:'UNKNOWN',code:'RECOVERY_LANE_RESULT_NOT_VERIFIED',at:'2026-12-10T12:00:00Z'});
 const claimBytes=bytes({requestId:r.requestId,issueNumber:r.issueNumber,originalRequestId:r.originalRequestId});
 const next={...old,sourceSha:'e'.repeat(40),files:old.files.map(f=>({...f})),
  continuation:{schema:'ZGMINI_INSTALLED_RECOVERY_CONTINUATION_V1',requestId:r.requestId,issueNumber:r.issueNumber,
   originalApprovalSha256:hash(originalBytes),receiptSha256:hash(receiptBytes),claimSha256:hash(claimBytes)}};
 const continuationBytes=bytes(next);
 const journalBytes=bytes({schema:'ZGMINI_INSTALLED_RECOVERY_CONTINUATION_JOURNAL_V1',requestId:r.originalRequestId,
  originalRecoveryRequestId:r.requestId,originalReceiptSha256:hash(receiptBytes),originalClaimSha256:hash(claimBytes),
  approvalSha256:hash(continuationBytes),status:'CONTINUATION_STARTED',originalRequestRetried:false,pid:42,at:'2026-12-10T13:00:00Z'});
 const archiveBytes=bytes({schema:'ZGMINI_PC_INSTALLED_RECOVERY_RESULT_V1',requestId:r.originalRequestId,
  status:'RECOVERED_INSTALLED_STATE',code:'INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN',
  installedSha:r.targetControllerSha,sourceSha:next.sourceSha,leaseArchived:true,historicalLedgerPreserved:true,
  historicalPostcheck:'OUTCOME_UNKNOWN',originalPostcheckVerified:false,originalRequestRetried:false,
  controllerChanged:false,workflowChanged:false,writerChanged:false,dbD1Writes:0,failedChecks:[],
  casDigests:old.casDigests,archivedAt:'2026-12-10T13:01:00Z'});
 const stageBytes=bytes({mainSha:'a'.repeat(40),sourceSha:old.sourceSha,specSha256:hash(originalBytes)});
 return {r,i,originalBytes,continuationBytes,evidence:{receiptBytes,claimBytes,journalBytes,archiveBytes,
  ownerBytes,markerBytes,ledgerBytes,stageBytes,installLeaseAbsent:true,recoveryLeaseAbsent:true}};
}
const changeContinuationJSON=(bytes,change)=>{
 const value=JSON.parse(bytes);change(value);return Buffer.from(JSON.stringify(value)+'\n');
};
test('approved continuation with a distinct source proves the historical archive without changing original receipt',()=>{
 const f=completedContinuationFixture(),before=Buffer.from(f.evidence.receiptBytes);
 const result=verifyContinuationArchive(f);
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'RECOVERY_LANE_CONTINUATION_ARCHIVE_RECONCILED');
 assert.equal(result.originalReceiptPreserved,true);
 assert.equal(result.originalRequestRetried,false);
 assert.equal(result.historicalPostcheck,'OUTCOME_UNKNOWN');
 assert.deepEqual(f.evidence.receiptBytes,before);
 assert.equal(result.originalReceiptSha256,hash(before));
});
for(const key of ['receiptBytes','claimBytes','journalBytes','archiveBytes','ownerBytes','markerBytes','ledgerBytes','stageBytes']){
 test('continuation rejects drift in '+key,()=>{
  const f=completedContinuationFixture();
  f.evidence[key]=Buffer.from('{}');
  assert.equal(verifyContinuationArchive(f),null);
 });
}

for(const [name,key,change] of [
 ['source','archiveBytes',v=>v.sourceSha='b'.repeat(40)],
 ['retry','archiveBytes',v=>v.originalRequestRetried=true],
 ['lease','archiveBytes',v=>v.leaseArchived=false],
 ['ledger','archiveBytes',v=>v.historicalLedgerPreserved=false],
 ['CAS','archiveBytes',v=>v.casDigests.writerSha256='b'.repeat(64)],
 ['chronology','archiveBytes',v=>v.archivedAt='2026-12-10T12:30:00Z'],
 ['database write','archiveBytes',v=>v.dbD1Writes=1],
 ['controller change','archiveBytes',v=>v.controllerChanged=true],
 ['historical postcheck','archiveBytes',v=>v.originalPostcheckVerified=true],
 ['approval hash','journalBytes',v=>v.approvalSha256='b'.repeat(64)],
 ['request binding','journalBytes',v=>v.originalRecoveryRequestId='pc-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'],
 ['stage binding','stageBytes',v=>v.specSha256='b'.repeat(64)]
]){
 test('continuation rejects '+name,()=>{
  const f=completedContinuationFixture();
  f.evidence[key]=changeContinuationJSON(f.evidence[key],change);
  assert.equal(verifyContinuationArchive(f),null);
 });
}
test('continuation rejects changed approved scope even when journal hash follows changed manifest',()=>{
 for(const change of [v=>v.proof={kind:'CORE_STATUS_READONLY'},v=>v.casDigests.writerSha256='b'.repeat(64),
  v=>v.postcheck={sourceSha:'b'.repeat(40)},v=>v.watchdogOrigin='ATTEST_RECOVERY_V1',v=>v.continuation.issueNumber++]){
  const f=completedContinuationFixture();
  f.continuationBytes=changeContinuationJSON(f.continuationBytes,change);
  f.evidence.journalBytes=changeContinuationJSON(f.evidence.journalBytes,j=>j.approvalSha256=hash(f.continuationBytes));
  assert.equal(verifyContinuationArchive(f),null);
 }
});
test('continuation requires absent install and recovery reservations and exact original approval',()=>{
 const f=completedContinuationFixture();
 for(const key of ['installLeaseAbsent','recoveryLeaseAbsent']){
  assert.equal(verifyContinuationArchive({...f,evidence:{...f.evidence,[key]:false}}),null);
 }
 assert.equal(verifyContinuationArchive({...f,originalBytes:Buffer.from('{}')}),null);
 assert.equal(verifyContinuationArchive({...f,r:{...f.r,inspect:true}}),null);
});
test('verified sidecar is saved once, reused without remote approval reads, and rejects later local drift',async()=>{
 const f=completedContinuationFixture();let saved=null,reads=0,writes=0;
 const ports={readEvidence:()=>f.evidence,readApproval:kind=>{reads++;return kind==='installed'?f.originalBytes:f.continuationBytes;},
  loadSaved:()=>saved,saveVerified:v=>{writes++;saved=structuredClone(v);}};
 const first=await reconcileCompletedContinuation(f.r,ports);
 assert.equal(first.status,'PASS');assert.equal(reads,2);assert.equal(writes,1);
 assert.deepEqual(await reconcileCompletedContinuation(f.r,ports),first);
 assert.equal(reads,2);assert.equal(writes,1);
 f.evidence.archiveBytes=changeContinuationJSON(f.evidence.archiveBytes,v=>v.leaseArchived=false);
 assert.equal(await reconcileCompletedContinuation(f.r,ports),null);
 assert.equal(reads,2);assert.equal(writes,1);
});
test('absent or incomplete continuation does not fetch approvals or persist a receipt',async()=>{
 const f=completedContinuationFixture();
 for(const evidence of [undefined,null]){
  const result=await reconcileCompletedContinuation(f.r,{readEvidence:()=>evidence,
   readApproval:()=>assert.fail('remote read'),loadSaved:()=>assert.fail('sidecar read'),saveVerified:()=>assert.fail('write')});
  assert.equal(result,evidence);
 }
});
test('continuation receipt publication never overwrites original UNKNOWN or calls effect ports',async()=>{
 const f=completedContinuationFixture(),x=fixture(),originalRecord=JSON.parse(f.evidence.receiptBytes);
 x.records.set(f.r.requestId,originalRecord);
 x.ports.reconcileContinuation=()=>verifyContinuationArchive(f);
 x.ports.reconcile=()=>assert.fail('legacy reconciliation');
 x.ports.publish=()=>{throw Error('offline');};
 assert.equal((await processRecoveryLaneIssue(f.i,x.ports)).status,'PASS');
 assert.deepEqual(x.records.get(f.r.requestId),originalRecord);
 let delivered;
 x.ports.publish=(_r,v)=>{delivered=v;};
 assert.equal((await processRecoveryLaneIssue(f.i,x.ports)).status,'PASS');
 assert.equal(delivered.originalReceiptPreserved,true);
 assert.deepEqual(x.records.get(f.r.requestId),originalRecord);
 assert.deepEqual(x.calls,[]);
 assert.equal(x.effects.size,0);
});
test('incomplete continuation remains UNKNOWN without retrying original effect',async()=>{
 const f=completedContinuationFixture(),x=fixture();
 x.records.set(f.r.requestId,JSON.parse(f.evidence.receiptBytes));
 x.ports.reconcileContinuation=()=>null;
 x.ports.reconcile=()=>assert.fail('legacy reconciliation');
 assert.equal((await processRecoveryLaneIssue(f.i,x.ports)).status,'UNKNOWN');
 assert.deepEqual(x.calls,['publish']);assert.equal(x.effects.size,0);
});

import {createRecoveryFileTransaction} from '../tools/install-recovery-lane.mjs';

function fileTransactionFixture(t,{absentWorker=false,guard=()=>true}={}){
 const dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'zgmini-recovery-rollback-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:50}));
 const names=['worker','verifier','watchdog','INSTALL.json'];
 const entries=names.map(name=>{
  const file=path.join(dir,name),staged=file+'.stage';
  const before=name==='worker'&&absentWorker?null:Buffer.from('before:'+name);
  const after=name==='watchdog'?before:Buffer.from('after:'+name);
  if(before!==null)fs.writeFileSync(file,before);
  fs.writeFileSync(staged,after);
  return {file,staged,before,after};
 });
 const tx=createRecoveryFileTransaction(entries,{guard,archiveDir:dir});
 const read=e=>fs.existsSync(e.file)?fs.readFileSync(e.file):null;
 return {dir,entries,tx,read};
}
test('#6705 prewrite manifest drift with identical Watchdog does not restore foreign manifest',t=>{
 const {entries,tx,read}=fileTransactionFixture(t);
 const foreign=Buffer.from('new CAS policy');
 fs.writeFileSync(entries[3].file,foreign);
 assert.throws(()=>tx.replace(entries[0].file,entries[0].staged),/TRANSACTION_FILE_DRIFT/);
 assert.equal(tx.attempted,false);assert.equal(tx.writtenCount,0);
 assert.equal(tx.rollback(),false);
 assert.deepEqual(read(entries[3]),foreign);
 for(const e of entries.slice(0,3))assert.deepEqual(read(e),e.before);
});
test('#6705 verified partial replacement restores only files actually changed by this installer',t=>{
 const {entries,tx,read}=fileTransactionFixture(t);
 const unchangedWatch=fs.statSync(entries[2].file).ino;
 for(const e of entries.slice(0,3))tx.replace(e.file,e.staged);
 assert.equal(tx.attempted,true);assert.equal(tx.writtenCount,2);
 assert.equal(fs.statSync(entries[2].file).ino,unchangedWatch);
 assert.equal(tx.rollback(),true);assert.equal(tx.writtenCount,0);
 for(const e of entries)assert.deepEqual(read(e),e.before);
});
test('#6705 competing manifest change after own worker replacement prevents all rollback writes',t=>{
 const {entries,tx,read}=fileTransactionFixture(t);
 tx.replace(entries[0].file,entries[0].staged);
 const foreign=Buffer.from('different approved manifest');fs.writeFileSync(entries[3].file,foreign);
 assert.throws(()=>tx.replace(entries[1].file,entries[1].staged),/TRANSACTION_FILE_DRIFT/);
 assert.throws(()=>tx.rollback(),/TRANSACTION_FILE_DRIFT/);
 assert.deepEqual(read(entries[0]),entries[0].after);
 assert.deepEqual(read(entries[3]),foreign);
 assert.equal(tx.writtenCount,1);
});
test('#6705 drift of a written postimage prevents rollback of every owned file',t=>{
 const {entries,tx,read}=fileTransactionFixture(t);
 tx.replace(entries[0].file,entries[0].staged);tx.replace(entries[1].file,entries[1].staged);
 const foreign=Buffer.from('foreign worker');fs.writeFileSync(entries[0].file,foreign);
 assert.throws(()=>tx.rollback(),/TRANSACTION_FILE_DRIFT/);
 assert.deepEqual(read(entries[0]),foreign);assert.deepEqual(read(entries[1]),entries[1].after);
});
test('#6705 new worker is archived only when exact newly created bytes remain',t=>{
 const {dir,entries,tx,read}=fileTransactionFixture(t,{absentWorker:true});
 tx.replace(entries[0].file,entries[0].staged);assert.equal(tx.writtenCount,1);
 assert.equal(tx.rollback(),true);assert.equal(read(entries[0]),null);
 const archives=fs.readdirSync(dir).filter(n=>n.startsWith('unused-'));
 assert.equal(archives.length,1);assert.deepEqual(fs.readFileSync(path.join(dir,archives[0])),entries[0].after);
});
test('#6705 newly appeared foreign worker prevents any mutation and is not archived',t=>{
 const {dir,entries,tx,read}=fileTransactionFixture(t,{absentWorker:true});
 const foreign=Buffer.from('foreign created worker');fs.writeFileSync(entries[0].file,foreign);
 assert.throws(()=>tx.replace(entries[0].file,entries[0].staged),/TRANSACTION_FILE_DRIFT/);
 assert.equal(tx.attempted,false);assert.equal(tx.rollback(),false);
 assert.deepEqual(read(entries[0]),foreign);assert.equal(fs.readdirSync(dir).filter(n=>n.startsWith('unused-')).length,0);
});
test('#6705 stage byte drift before first replacement leaves operating bytes unchanged',t=>{
 const {entries,tx,read}=fileTransactionFixture(t);
 fs.writeFileSync(entries[0].staged,'unapproved');
 assert.throws(()=>tx.replace(entries[0].file,entries[0].staged),/TRANSACTION_STAGE_DRIFT/);
 assert.equal(tx.attempted,false);assert.equal(tx.rollback(),false);
 for(const e of entries)assert.deepEqual(read(e),e.before);
});
test('#6705 revoked transition ownership stops replacement and rollback',t=>{
 let owned=true;
 const {entries,tx,read}=fileTransactionFixture(t,{guard:()=>owned});
 tx.replace(entries[0].file,entries[0].staged);owned=false;
 assert.throws(()=>tx.replace(entries[1].file,entries[1].staged),/TRANSACTION_OWNER_DRIFT/);
 assert.throws(()=>tx.rollback(),/TRANSACTION_OWNER_DRIFT/);
 assert.deepEqual(read(entries[0]),entries[0].after);assert.deepEqual(read(entries[1]),entries[1].before);
});
test('#6705 complete own transaction including manifest restores exact original bytes',t=>{
 const {entries,tx,read}=fileTransactionFixture(t);
 for(const e of entries)tx.replace(e.file,e.staged);
 assert.equal(tx.writtenCount,3);assert.deepEqual(read(entries[3]),entries[3].after);
 assert.equal(tx.rollback(),true);
 for(const e of entries)assert.deepEqual(read(e),e.before);
});
test('#6705 update claim cannot be released when source identity changes but nonce stays the same',t=>{
 const dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'zgmini-recovery-owner-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const release=acquireRecoveryLaneUpdate(dir,'a'.repeat(40)),ownerFile=path.join(dir,'active','owner.json');
 const original=fs.readFileSync(ownerFile),foreign=JSON.parse(original);foreign.sourceSha='b'.repeat(40);
 fs.writeFileSync(ownerFile,JSON.stringify(foreign)+'\n');
 assert.throws(()=>release.assertOwned(),/CLAIM_CHANGED/);assert.throws(release,/CLAIM_CHANGED/);
 assert.equal(fs.existsSync(ownerFile),true);
 fs.writeFileSync(ownerFile,original);assert.equal(release.assertOwned(),true);release();
 assert.equal(fs.existsSync(path.join(dir,'active')),false);
});

import {observeRecoveryUpdateBaseline,classifyRecoveryUpdatePreEffect} from '../tools/independent-recovery-lane.mjs';
const writePreEffectJSON=(p,v)=>fs.writeFileSync(p,JSON.stringify(v)+'\n');
function preEffectFixture(t){
 const watchdogRoot=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'zgmini-6705-'));
 t.after(()=>fs.rmSync(watchdogRoot,{recursive:true,force:true}));
 const r={requestId:'pc-66960000-6701-4cde-8fab-202612100001',sourceSha:'a'.repeat(40),issueNumber:6702,bodyDigest:'b'.repeat(64)};
 const directory=path.join(watchdogRoot,'recovery-lane','sources',r.requestId),area=path.join(watchdogRoot,'recovery-lane-install');
 const installer=path.join(directory,'tools','install-recovery-lane.mjs'),specFile=path.join(directory,'approvals','recovery-lanes',r.sourceSha+'.json');
 fs.mkdirSync(path.dirname(installer),{recursive:true});fs.mkdirSync(path.dirname(specFile),{recursive:true});fs.mkdirSync(area);
 fs.writeFileSync(installer,'pinned installer');
 const manifest=path.join(watchdogRoot,'INSTALL.json'),watch=path.join(watchdogRoot,'runner-watchdog.mjs');
 fs.writeFileSync(watch,'unchanged Watchdog');
 const before={sha256:hash(fs.readFileSync(watch)),recoveryLane:{sourceSha:'c'.repeat(40)},policy:'old'};
 writePreEffectJSON(manifest,before);
 const spec={schema:'ZGMINI_RECOVERY_LANE_INSTALL_V1',operation:'WATCHDOG_RECOVERY_LANE_ONLY',sourceSha:r.sourceSha,
  installedManifestSha256:hash(fs.readFileSync(manifest)),installedWatchdogSha256:before.sha256,interruptedInstall:null,
  files:{'tools/install-recovery-lane.mjs':hash(fs.readFileSync(installer))}};
 writePreEffectJSON(specFile,spec);r.manifestSha256=hash(fs.readFileSync(specFile));
 const record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',operation:'recovery-lane-update',requestId:r.requestId,
  sourceSha:r.sourceSha,issueNumber:r.issueNumber,bodyDigest:r.bodyDigest,status:'RUNNING',code:'RECOVERY_LANE_UPDATE_CLAIMED',at:'2026-12-10T15:11:04Z'};
 const args={r,record,directory,watchdogRoot,now:Date.parse('2026-12-10T15:11:30Z')};
 const baseline=observeRecoveryUpdateBaseline(args);assert.equal(baseline,true);args.baseline=baseline;
 writePreEffectJSON(manifest,{...before,policy:'new CAS policy'});
 const exit=path.join(directory,'recovery-installer-exit.json');
 const receipt={schema:'ZGMINI_RECOVERY_INSTALL_EXIT_V1',sourceSha:r.sourceSha,stage:'INSTALLED_PREIMAGE',
  status:'AUTOMATION_BLOCKED',exitCode:2,code:'RECOVERY_INSTALL_PREIMAGE_DRIFT',at:'2026-12-10T15:11:28Z'};
 writePreEffectJSON(exit,receipt);
 return {args,r,record,receipt,exit,area,manifest,watch,before,spec,specFile,installer};
}
test('#6705 exact #6702-shaped preimage failure is BLOCKED, with all bytes untouched',t=>{
 const f=preEffectFixture(t),before=fs.readFileSync(f.manifest),exit=fs.readFileSync(f.exit);
 assert.deepEqual(classifyRecoveryUpdatePreEffect(f.args),{status:'BLOCKED',code:'RECOVERY_LANE_UPDATE_PREIMAGE_CHANGED_BEFORE_EFFECT',runtimeFileEffectStarted:false,
  installerDiagnostic:{stage:'INSTALLED_PREIMAGE',code:'RECOVERY_INSTALL_PREIMAGE_DRIFT',exitCode:2}});
 assert.deepEqual(fs.readFileSync(f.manifest),before);assert.deepEqual(fs.readFileSync(f.exit),exit);
 assert.equal(fs.readdirSync(f.area).length,0);
});
for(const [name,change] of [
 ['stale receipt',x=>x.at='2026-12-10T15:11:03Z'],['future receipt',x=>x.at='2026-12-10T15:11:31Z'],
 ['wrong source',x=>x.sourceSha='d'.repeat(40)],['generic process exit',x=>{x.schema='ZGMINI_RECOVERY_INSTALL_LAUNCH_V1';x.stage='PROCESS_EXIT';}],
 ['file replacement failure',x=>x.stage='FILE_REPLACEMENT'],['activation failure',x=>x.stage='GUARDIAN_ACTIVATION'],
 ['different error',x=>x.code='RECOVERY_INSTALL_ACTIVATION_OUTCOME_UNKNOWN'],['bad exit code',x=>x.exitCode=0],['wrong status',x=>x.status='RETURNED']
])test('#6705 '+name+' remains UNKNOWN',t=>{const f=preEffectFixture(t);change(f.receipt);writePreEffectJSON(f.exit,f.receipt);assert.equal(classifyRecoveryUpdatePreEffect(f.args),null);});
for(const [name,change] of [
 ['missing baseline',f=>f.args.baseline=false],['old UNKNOWN',f=>f.record.status='UNKNOWN'],['changed issue',f=>f.record.issueNumber++],
 ['changed body',f=>f.record.bodyDigest='e'.repeat(64)],['untrusted path',f=>f.args.directory=f.watchdogRoot],
 ['target claim exists',f=>fs.mkdirSync(path.join(f.area,'claim-'+f.r.sourceSha))],['active transition',f=>fs.mkdirSync(path.join(f.area,'active'))],
 ['missing receipt',f=>fs.unlinkSync(f.exit)],['changed installer',f=>fs.writeFileSync(f.installer,'different')],['changed approval',f=>fs.appendFileSync(f.specFile,' ')],
 ['no actual drift',f=>writePreEffectJSON(f.manifest,f.before)],['inconsistent current runtime',f=>fs.writeFileSync(f.watch,'partial write')],
 ['target already installed',f=>writePreEffectJSON(f.manifest,{...f.before,recoveryLane:{sourceSha:f.r.sourceSha}})],
 ['preReconcile approval',f=>{f.spec.preReconcile={};writePreEffectJSON(f.specFile,f.spec);f.r.manifestSha256=hash(fs.readFileSync(f.specFile));}],
 ['interrupted install approval',f=>{f.spec.interruptedInstall={};writePreEffectJSON(f.specFile,f.spec);f.r.manifestSha256=hash(fs.readFileSync(f.specFile));}]
])test('#6705 '+name+' remains UNKNOWN',t=>{const f=preEffectFixture(t);change(f);assert.equal(classifyRecoveryUpdatePreEffect(f.args),null);});
test('#6705 existing diagnostic cannot be a fresh launch baseline',t=>{const f=preEffectFixture(t);assert.equal(observeRecoveryUpdateBaseline(f.args),false);});

import {acquireWatchdogCasTransition} from '../tools/independent-cas-install.mjs';
const casTransitionSpec={requestId:'63900000-6695-4cde-8fab-202612100014',targetSourceSha:'a'.repeat(40),approvalSha256:'b'.repeat(64)};
function sharedTransitionFixture(t){
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'zgmini-6705-shared-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:50}));
 const area=path.join(root,'recovery-lane-install');fs.mkdirSync(area);
 const active=path.join(area,'active'),owner=path.join(active,'owner.json');
 return {root,area,active,owner};
}
function transitionChild(mode,f){
 const cas=pathToFileURL(path.resolve('tools/independent-cas-install.mjs')).href;
 const recovery=pathToFileURL(path.resolve('tools/install-recovery-lane.mjs')).href;
 const source=mode==='cas'||mode==='cas-crash'?
  `import {acquireWatchdogCasTransition as acquire} from ${JSON.stringify(cas)};const run=()=>acquire(${JSON.stringify(f.root)},${JSON.stringify(casTransitionSpec)});`:
  `import {acquireRecoveryLaneUpdate as acquire} from ${JSON.stringify(recovery)};const run=()=>acquire(${JSON.stringify(f.area)},'a'.repeat(40));`;
 const script=source+`try{const claim=run();if(${JSON.stringify(mode)}!=='cas-crash'){if(typeof claim==='function')claim();else claim.release();}console.log('ACQUIRED');}catch(e){console.log(e.code??'UNKNOWN');}`;
 return execFileSync(process.execPath,['--input-type=module','-e',script],{encoding:'utf8',windowsHide:true,timeout:15000}).trim();
}
test('#6705 legacy recovery holder excludes CAS in a separate process',t=>{
 const f=sharedTransitionFixture(t),release=acquireRecoveryLaneUpdate(f.area,'a'.repeat(40)),raw=fs.readFileSync(f.owner);
 assert.equal(transitionChild('cas',f),'INSTALL_WATCHDOG_TRANSITION_BUSY');assert.deepEqual(fs.readFileSync(f.owner),raw);
 release();assert.equal(transitionChild('cas',f),'ACQUIRED');
});
test('#6705 CAS holder excludes legacy recovery in a separate process even for identical target',t=>{
 const f=sharedTransitionFixture(t),claim=acquireWatchdogCasTransition(f.root,casTransitionSpec),raw=fs.readFileSync(f.owner);
 const owner=JSON.parse(raw);assert.equal(owner.targetSourceSha,casTransitionSpec.targetSourceSha);assert.equal(Object.hasOwn(owner,'sourceSha'),false);
 assert.equal(transitionChild('recovery',f),'EEXIST');assert.deepEqual(fs.readFileSync(f.owner),raw);
 claim.release();assert.equal(transitionChild('recovery',f),'ACQUIRED');
 const archive=path.join(f.area,'cas-released-'+owner.nonce,'owner.json');assert.deepEqual(fs.readFileSync(archive),raw);
});
test('#6705 CAS owner death retains shared claim instead of automatic takeover',t=>{
 const f=sharedTransitionFixture(t);assert.equal(transitionChild('cas-crash',f),'ACQUIRED');
 const raw=fs.readFileSync(f.owner);
 assert.throws(()=>acquireWatchdogCasTransition(f.root,casTransitionSpec),/TRANSITION_BUSY/);
 assert.equal(transitionChild('recovery',f),'EEXIST');assert.deepEqual(fs.readFileSync(f.owner),raw);
});
test('#6705 CAS release rejects changed owner bytes with same nonce',t=>{
 const f=sharedTransitionFixture(t),claim=acquireWatchdogCasTransition(f.root,casTransitionSpec),raw=fs.readFileSync(f.owner);
 const x=JSON.parse(raw);x.approvalSha256='c'.repeat(64);writePreEffectJSON(f.owner,x);
 assert.throws(()=>claim.release(),/TRANSITION_OWNER_CHANGED/);assert.equal(fs.existsSync(f.active),true);
 fs.writeFileSync(f.owner,raw);claim.release();assert.equal(fs.existsSync(f.active),false);
});
test('#6705 existing ownerless active directory is never removed or taken over',t=>{
 const f=sharedTransitionFixture(t);fs.mkdirSync(f.active);
 assert.throws(()=>acquireWatchdogCasTransition(f.root,casTransitionSpec),/TRANSITION_BUSY/);
 assert.equal(fs.readdirSync(f.active).length,0);assert.equal(transitionChild('recovery',f),'EEXIST');
});
test('#6705 unrelated read-only inspection is unaffected by transition ownership',t=>{
 const f=sharedTransitionFixture(t),manifest=path.join(f.root,'INSTALL.json');fs.writeFileSync(manifest,'unchanged');
 const claim=acquireWatchdogCasTransition(f.root,casTransitionSpec);
 assert.equal(fs.readFileSync(manifest,'utf8'),'unchanged');
 assert.equal(fs.existsSync(path.join(f.root,'controller-install')),false);claim.release();
});
test('#6705 invalid transition bindings cannot create an active claim',t=>{
 const f=sharedTransitionFixture(t);
 assert.throws(()=>acquireWatchdogCasTransition(f.root,{...casTransitionSpec,requestId:'../outside'}),/TRANSITION_BINDING_INVALID/);
 assert.equal(fs.existsSync(f.active),false);
});

import {finishWatchdogCasTransition,selectWatchdogCasTransitionRecovery} from '../tools/independent-cas-install.mjs';
test('#6705 terminal PASS and ROLLED_BACK cannot be changed by release failure',()=>{
 for(const status of ['PASS','ROLLED_BACK']){
  const terminal=Object.freeze({status,code:'ORIGINAL',stage:'VERIFIED'});let attempts=0;
  const result=finishWatchdogCasTransition(terminal,{release(){attempts++;throw Error('denied');}});
  assert.deepEqual(result,{...terminal,watchdogTransitionRelease:'UNVERIFIED',watchdogTransitionReleaseCode:'INSTALL_WATCHDOG_TRANSITION_RELEASE_UNVERIFIED'});
  assert.equal(attempts,1);assert.equal(terminal.code,'ORIGINAL');assert.equal(terminal.status,status);
  assert.deepEqual(finishWatchdogCasTransition(terminal,{release(){}}),{...terminal,watchdogTransitionRelease:'VERIFIED'});
 }
});
test('#6705 nonterminal result cannot release shared claim',()=>{
 assert.throws(()=>finishWatchdogCasTransition({status:'STATE_UNKNOWN'},{release(){assert.fail('release');}}),/TERMINAL_REQUIRED/);
});
function casTransitionRecoveryFixture(){
 const approval={requestId:casTransitionSpec.requestId,sourceSha:casTransitionSpec.targetSourceSha};
 const owner={schema:'ZGMINI_WATCHDOG_CAS_TRANSITION_V1',pid:101,nonce:'11111111-2222-4333-8444-555555555555',
  requestId:approval.requestId,targetSourceSha:approval.sourceSha,approvalSha256:casTransitionSpec.approvalSha256,at:'2026-12-10T15:00:00Z'};
 return {owner,approval,approvalSha256:owner.approvalSha256,ownerAlive:false,leaseAbsent:true,journal:null,backupAbsent:true,preimageVerified:true,postimageVerified:false};
}
test('#6705 exact preclaim no-effect proof and terminal results permit only scoped recovery',()=>{
 const f=casTransitionRecoveryFixture();
 assert.equal(selectWatchdogCasTransitionRecovery(f),'PRECLAIM_NO_EFFECT');
 const journal={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:f.approval.requestId,sourceSha:f.approval.sourceSha,
  status:'PASS',stage:'HEALTHY_AFTER_RELEASE',code:'INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED',at:'2026-12-10T15:01:00Z'};
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal,postimageVerified:true,preimageVerified:false}),'TERMINAL_PASS');
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal:{...journal,status:'ROLLED_BACK'}}),'TERMINAL_ROLLBACK');
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal,postimageVerified:false}),null);
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal:{...journal,status:'ROLLED_BACK'},preimageVerified:false}),null);
});
for(const [name,patch] of [
 ['live owner',{ownerAlive:true}],['unknown owner',{ownerAlive:null}],['controller lease',{leaseAbsent:false}],
 ['backup exists',{backupAbsent:false}],['unverified preimage',{preimageVerified:false}],['approval drift',{approvalSha256:'c'.repeat(64)}],
 ['missing journal proof',{journal:{status:'RUNNING'}}],
 ['post-release crash without terminal proof',{journal:{status:'STATE_UNKNOWN',stage:'READY2_AND_POSTCHECK_VERIFIED'}}]
])test('#6705 recovery denies '+name,()=>assert.equal(selectWatchdogCasTransitionRecovery({...casTransitionRecoveryFixture(),...patch}),null));
test('#6705 old recovery owner, foreign request and stale journal are not CAS recovery evidence',()=>{
 const f=casTransitionRecoveryFixture();
 assert.equal(selectWatchdogCasTransitionRecovery({...f,owner:{...f.owner,sourceSha:f.owner.targetSourceSha}}),null);
 assert.equal(selectWatchdogCasTransitionRecovery({...f,owner:{...f.owner,requestId:'foreign'}}),null);
 const journal={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:f.approval.requestId,sourceSha:f.approval.sourceSha,
  status:'ROLLED_BACK',at:'2026-12-10T14:59:59Z'};
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal}),null);
});
test('#6705 exact late recovery receipt is accepted only with verified current postimage',()=>{
 const f=casTransitionRecoveryFixture(),journal={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:f.approval.requestId,sourceSha:f.approval.sourceSha,
  status:'STATE_UNKNOWN',stage:'NEW_ORIGIN_VERIFIED',code:'INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED',at:'2026-12-10T15:01:00Z'};
 const reconciled={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RECONCILIATION_V1',requestId:journal.requestId,sourceSha:journal.sourceSha,
  status:'PASS',code:'INDEPENDENT_CAS_LATE_HEALTH_VERIFIED',stage:'HEALTHY_AFTER_RELEASE',originalStatus:'STATE_UNKNOWN',
  installReexecuted:false,rotationReexecuted:false,originalJournalPreserved:true,leaseArchived:true,at:'2026-12-10T15:02:00Z'};
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal,reconciled,postimageVerified:true}),'RECONCILED_PASS');
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal,reconciled:{...reconciled,rotationReexecuted:true},postimageVerified:true}),null);
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal,reconciled,postimageVerified:false}),null);
});

import {archiveWatchdogCasTransition} from '../tools/independent-cas-install.mjs';
test('#6705 repeated archive reconciliation never moves a later active owner',t=>{
 const f=sharedTransitionFixture(t),first=acquireWatchdogCasTransition(f.root,casTransitionSpec);
 const raw=fs.readFileSync(f.owner);first.release();
 const second=acquireWatchdogCasTransition(f.root,{...casTransitionSpec,targetSourceSha:'e'.repeat(40)});
 const secondRaw=fs.readFileSync(f.owner);
 assert.equal(archiveWatchdogCasTransition(f.root,raw),true);
 assert.deepEqual(fs.readFileSync(f.owner),secondRaw);
 second.release();
});
test('#6705 archive rejects foreign active owner and preserves its bytes',t=>{
 const f=sharedTransitionFixture(t),first=acquireWatchdogCasTransition(f.root,casTransitionSpec);
 const raw=fs.readFileSync(f.owner),foreign=JSON.parse(raw);foreign.nonce='11111111-2222-4333-8444-555555555555';
 if(foreign.nonce===JSON.parse(raw).nonce)foreign.nonce='22222222-3333-4444-8555-666666666666';
 assert.throws(()=>archiveWatchdogCasTransition(f.root,Buffer.from(JSON.stringify(foreign)+'\n')),/TRANSITION_OWNER_CHANGED/);
 assert.deepEqual(fs.readFileSync(f.owner),raw);first.release();
});
test('#6705 corrupt existing archive cannot cause another active owner to be moved',t=>{
 const f=sharedTransitionFixture(t),claim=acquireWatchdogCasTransition(f.root,casTransitionSpec),raw=fs.readFileSync(f.owner),owner=JSON.parse(raw);
 const archive=path.join(f.area,'cas-released-'+owner.nonce);fs.mkdirSync(archive);fs.writeFileSync(path.join(archive,'owner.json'),'foreign');
 assert.throws(()=>archiveWatchdogCasTransition(f.root,raw),/TRANSITION_ARCHIVE_DRIFT/);
 assert.deepEqual(fs.readFileSync(f.owner),raw);
 fs.rmSync(archive,{recursive:true});claim.release();
});

import {verifyCasPostreleaseCheckpoint} from '../tools/independent-cas-install.mjs';
function postreleaseFixture(){
 const f=casTransitionRecoveryFixture();
 const journal={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:f.approval.requestId,sourceSha:f.approval.sourceSha,
  status:'RUNNING',code:'INSTALL_POSTCHECK_VERIFIED_BEFORE_RELEASE',stage:'READY2_AND_POSTCHECK_VERIFIED',at:'2026-12-10T15:01:01Z'};
 const checkpoint={schema:'ZGMINI_WATCHDOG_CAS_POSTCHECK_V1',requestId:f.approval.requestId,sourceSha:f.approval.sourceSha,
  transitionOwnerSha256:'d'.repeat(64),manifestSha256:'e'.repeat(64),snapshotSha256:'f'.repeat(64),
  newPid:202,newNonce:'new-owner',at:'2026-12-10T15:01:00Z'};
 const evidence={checkpoint,approval:f.approval,journal,ownerSha256:checkpoint.transitionOwnerSha256,manifestSha256:checkpoint.manifestSha256,
  snapshotSha256:checkpoint.snapshotSha256,currentOwner:{pid:202,nonce:'new-owner'}};
 return {f,journal,checkpoint,evidence};
}
test('#6705 exact postrelease checkpoint and fresh verified postimage permit readback after process exit',()=>{
 const {f,journal,evidence}=postreleaseFixture();
 assert.equal(verifyCasPostreleaseCheckpoint(evidence),true);
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal,postimageVerified:true,checkpointVerified:verifyCasPostreleaseCheckpoint(evidence)}),'POSTRELEASE_READBACK');
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal,postimageVerified:true,checkpointVerified:false}),null);
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal,postimageVerified:false,checkpointVerified:true}),null);
 assert.equal(selectWatchdogCasTransitionRecovery({...f,journal,postimageVerified:true,checkpointVerified:true,leaseAbsent:false}),null);
});
test('#6705 postrelease checkpoint accepts matching unknown journal but not earlier phases',()=>{
 const {evidence,journal}=postreleaseFixture();
 assert.equal(verifyCasPostreleaseCheckpoint({...evidence,journal:{...journal,status:'STATE_UNKNOWN',code:'INSTALL_POSTRELEASE_HEALTH_UNVERIFIED'}}),true);
 for(const stage of ['CLAIMED','STAGED','NEW_ORIGIN_VERIFIED','ROTATION_REQUESTED'])
  assert.equal(verifyCasPostreleaseCheckpoint({...evidence,journal:{...journal,stage}}),false);
});
test('#7144 READY2 unknown checkpoint requires exact post-release failure code',()=>{
 const {evidence,journal}=postreleaseFixture();
 const exact={...journal,status:'STATE_UNKNOWN',code:'INSTALL_POSTRELEASE_HEALTH_UNVERIFIED'};
 assert.equal(verifyCasPostreleaseCheckpoint({...evidence,journal:exact}),true);
 for(const code of ['INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED','INSTALL_GUARDIAN_ROTATION_REQUESTED','INTERNAL_UNKNOWN',null])
  assert.equal(verifyCasPostreleaseCheckpoint({...evidence,journal:{...exact,code}}),false);
});
for(const [name,mutate] of [
 ['foreign transition',f=>f.ownerSha256='a'.repeat(64)],
 ['changed manifest',f=>f.manifestSha256='a'.repeat(64)],
 ['changed snapshot',f=>f.snapshotSha256='a'.repeat(64)],
 ['changed PID',f=>f.currentOwner={...f.currentOwner,pid:203}],
 ['changed nonce',f=>f.currentOwner={...f.currentOwner,nonce:'foreign'}],
 ['future checkpoint',f=>f.checkpoint={...f.checkpoint,at:'2026-12-10T15:02:00Z'}],
 ['wrong approval',f=>f.approval={...f.approval,sourceSha:'c'.repeat(40)}],
 ['missing checkpoint',f=>f.checkpoint=null],
 ['wrong journal code',f=>f.journal={...f.journal,code:'INSTALL_GUARDIAN_ROTATION_REQUESTED'}]
])test('#6705 postrelease readback rejects '+name,()=>{
 const {evidence}=postreleaseFixture();mutate(evidence);assert.equal(!!verifyCasPostreleaseCheckpoint(evidence),false);
});

import {publishPreparedCasClaim} from '../tools/independent-cas-install.mjs';
test('#6705 prepared directory left by an interrupted process does not occupy the active name',t=>{
 const f=sharedTransitionFixture(t);
 const orphan=path.join(f.area,'.active-prepared-11111111-2222-4333-8444-555555555555');
 const child=`import fs from 'node:fs';fs.mkdirSync(${JSON.stringify(orphan)});fs.writeFileSync(${JSON.stringify(path.join(orphan,'owner.json'))},'partial');process.exit(7);`;
 assert.throws(()=>execFileSync(process.execPath,['--input-type=module','-e',child],{windowsHide:true,timeout:10000}),e=>e.status===7);
 assert.equal(fs.existsSync(f.active),false);
 const claim=acquireWatchdogCasTransition(f.root,casTransitionSpec);
 assert.equal(JSON.parse(fs.readFileSync(f.owner)).schema,'ZGMINI_WATCHDOG_CAS_TRANSITION_V1');
 assert.equal(fs.readFileSync(path.join(orphan,'owner.json'),'utf8'),'partial');
 claim.release();
});
test('#6705 populated publication never removes existing empty legacy claim',t=>{
 const f=sharedTransitionFixture(t);fs.mkdirSync(f.active);
 assert.throws(()=>publishPreparedCasClaim(f.area,'active',Buffer.from('owned'),'11111111-2222-4333-8444-555555555555'),/TRANSITION_BUSY/);
 assert.deepEqual(fs.readdirSync(f.active),[]);
});
test('#6705 interrupted preparation with same nonce is never overwritten',t=>{
 const f=sharedTransitionFixture(t),nonce='11111111-2222-4333-8444-555555555555',stage=path.join(f.area,'.active-prepared-'+nonce);
 fs.mkdirSync(stage);fs.writeFileSync(path.join(stage,'owner.json'),'original');
 assert.throws(()=>publishPreparedCasClaim(f.area,'active',Buffer.from('new'),nonce),{code:'EEXIST'});
 assert.equal(fs.readFileSync(path.join(stage,'owner.json'),'utf8'),'original');assert.equal(fs.existsSync(f.active),false);
});
test('#6705 published claim contains complete original owner bytes',t=>{
 const f=sharedTransitionFixture(t),nonce='11111111-2222-4333-8444-555555555555',raw=Buffer.from('exact owner bytes');
 assert.equal(publishPreparedCasClaim(f.area,'active',raw,nonce),f.active);
 assert.deepEqual(fs.readFileSync(f.owner),raw);
 assert.equal(fs.existsSync(path.join(f.area,'.active-prepared-'+nonce)),false);
});
test('#6705 Windows native directory rename does not replace a competing empty directory',{skip:process.platform!=='win32'},t=>{
 const f=sharedTransitionFixture(t),stage=path.join(f.area,'.prepared-windows');
 fs.mkdirSync(stage);fs.writeFileSync(path.join(stage,'owner.json'),'source');
 fs.mkdirSync(f.active);
 assert.throws(()=>fs.renameSync(stage,f.active));
 assert.deepEqual(fs.readdirSync(f.active),[]);
 assert.equal(fs.readFileSync(path.join(stage,'owner.json'),'utf8'),'source');
});

import {acquireBoundCasMaintenanceLease,archiveBoundCasMaintenanceLease,verifyCasPreclaimLease} from '../tools/independent-cas-install.mjs';
import {acquireMaintenanceLock as acquireLegacyMaintenanceLock} from '../tools/maintenance-lock.mjs';
function boundLeaseFixture(t){
 const f=sharedTransitionFixture(t),transition=acquireWatchdogCasTransition(f.root,casTransitionSpec);
 const transitionOwner=JSON.parse(fs.readFileSync(f.owner)),maintRoot=path.join(f.root,'maint');
 fs.mkdirSync(maintRoot);
 const bind={requestId:casTransitionSpec.requestId,sourceSha:casTransitionSpec.targetSourceSha,
  approvalSha256:casTransitionSpec.approvalSha256,transitionOwnerSha256:transition.ownerSha256};
 const leasePath=path.join(maintRoot,'leases','controller-install'),ownerFile=path.join(leasePath,'owner.json');
 return {...f,transition,transitionOwner,maintRoot,bind,leasePath,ownerFile};
}
test('#6705 CAS bound maintenance lease retains legacy path and excludes existing Controller installer',t=>{
 const f=boundLeaseFixture(t),lock=acquireBoundCasMaintenanceLease(f.maintRoot,f.bind),raw=fs.readFileSync(f.ownerFile);
 const owner=JSON.parse(raw);
 assert.equal(owner.pid,process.pid);assert.equal(owner.requestId,f.bind.requestId);assert.equal(owner.transitionOwnerSha256,f.transition.ownerSha256);
 assert.throws(()=>acquireLegacyMaintenanceLock(f.maintRoot,'controller-install'),/MAINTENANCE_LOCK_BUSY_OR_RECOVERY_REQUIRED/);
 lock.release();assert.equal(fs.existsSync(f.leasePath),false);
 assert.deepEqual(fs.readFileSync(path.join(f.maintRoot,'leases','controller-install.cas-released-'+owner.nonce,'owner.json')),raw);
 const legacy=acquireLegacyMaintenanceLock(f.maintRoot,'controller-install');legacy.release();f.transition.release();
});
test('#6705 legacy maintenance lease cannot be replaced by bound CAS lease',t=>{
 const f=boundLeaseFixture(t),lock=acquireLegacyMaintenanceLock(f.maintRoot,'controller-install'),raw=fs.readFileSync(f.ownerFile);
 assert.throws(()=>acquireBoundCasMaintenanceLease(f.maintRoot,f.bind),/MAINTENANCE_LOCK_BUSY_OR_RECOVERY_REQUIRED/);
 assert.deepEqual(fs.readFileSync(f.ownerFile),raw);lock.release();f.transition.release();
});
test('#6705 bound CAS maintenance lease keeps recovery marker compatible and refuses release',t=>{
 const f=boundLeaseFixture(t),lock=acquireBoundCasMaintenanceLease(f.maintRoot,f.bind),raw=fs.readFileSync(f.ownerFile);
 lock.holdForRecovery();const marker=JSON.parse(fs.readFileSync(path.join(f.leasePath,'RECOVERY_REQUIRED.json')));
 assert.equal(marker.nonce,lock.owner.nonce);assert.equal(marker.requestOwnerPid,process.pid);
 assert.throws(()=>lock.release(),/INSTALL_CAS_LEASE_OWNER_OR_MARKER_CHANGED/);assert.deepEqual(fs.readFileSync(f.ownerFile),raw);
});
test('#6705 bound CAS lease archive never moves a later legacy lease',t=>{
 const f=boundLeaseFixture(t),lock=acquireBoundCasMaintenanceLease(f.maintRoot,f.bind),raw=fs.readFileSync(f.ownerFile);
 lock.release();
 const later=acquireLegacyMaintenanceLock(f.maintRoot,'controller-install'),laterRaw=fs.readFileSync(f.ownerFile);
 assert.equal(archiveBoundCasMaintenanceLease(f.maintRoot,raw),true);
 assert.deepEqual(fs.readFileSync(f.ownerFile),laterRaw);later.release();f.transition.release();
});
function preclaimLeaseProof(){
 const f=casTransitionRecoveryFixture(),transitionOwner=f.owner;
 const lease={schema:'ZGMINI_CAS_BOUND_MAINTENANCE_LEASE_V1',pid:transitionOwner.pid,nonce:'22222222-3333-4444-8555-666666666666',
  at:'2026-12-10T15:00:01Z',requestId:f.approval.requestId,sourceSha:f.approval.sourceSha,
  transitionOwnerSha256:'d'.repeat(64),approvalSha256:f.approvalSha256};
 return {lease,transitionOwner,transitionOwnerSha256:lease.transitionOwnerSha256,approval:f.approval,approvalSha256:f.approvalSha256,
  ownerAlive:false,journalAbsent:true,backupAbsent:true,markerAbsent:true,preimageVerified:true};
}
test('#6705 only exact bound dead preclaim lease with full preimage may be archived',()=>assert.equal(verifyCasPreclaimLease(preclaimLeaseProof()),true));
for(const [name,mutate] of [
 ['live owner',f=>f.ownerAlive=true],['unknown owner',f=>f.ownerAlive=null],['journal exists',f=>f.journalAbsent=false],
 ['backup exists',f=>f.backupAbsent=false],['marker exists',f=>f.markerAbsent=false],['preimage changed',f=>f.preimageVerified=false],
 ['foreign PID',f=>f.lease={...f.lease,pid:f.lease.pid+1}],['foreign request',f=>f.lease={...f.lease,requestId:'foreign'}],
 ['foreign source',f=>f.lease={...f.lease,sourceSha:'e'.repeat(40)}],['wrong approval',f=>f.approvalSha256='f'.repeat(64)],
 ['wrong transition digest',f=>f.transitionOwnerSha256='f'.repeat(64)],['legacy lease',f=>f.lease={pid:f.lease.pid,nonce:f.lease.nonce}],
 ['older lease',f=>f.lease={...f.lease,at:'2026-12-10T14:59:59Z'}]
])test('#6705 preclaim recovery denies '+name,()=>{const f=preclaimLeaseProof();mutate(f);assert.equal(!!verifyCasPreclaimLease(f),false);});

test('#6705 recovery release archives exact owner without an ownerless active window',t=>{
 const f=sharedTransitionFixture(t),release=acquireRecoveryLaneUpdate(f.area,'a'.repeat(40));
 const raw=fs.readFileSync(f.owner),owner=JSON.parse(raw);
 release();
 assert.equal(fs.existsSync(f.active),false);
 assert.deepEqual(fs.readFileSync(path.join(f.area,'recovery-released-'+owner.nonce,'owner.json')),raw);
 const next=acquireWatchdogCasTransition(f.root,casTransitionSpec),nextRaw=fs.readFileSync(f.owner);
 assert.throws(release,/CLAIM_CHANGED/);
 assert.deepEqual(fs.readFileSync(f.owner),nextRaw);next.release();
});
test('#6705 recovery holder does not discard foreign active evidence',t=>{
 const f=sharedTransitionFixture(t),release=acquireRecoveryLaneUpdate(f.area,'a'.repeat(40));
 const extra=path.join(f.active,'foreign-evidence.json');fs.writeFileSync(extra,'preserve');
 assert.throws(release,/CLAIM_CHANGED/);
 assert.equal(fs.readFileSync(extra,'utf8'),'preserve');assert.equal(fs.existsSync(f.owner),true);
});
test('#6705 inert prepared recovery directory does not block a later shared claim',t=>{
 const f=sharedTransitionFixture(t),prepared=path.join(f.area,'.active-prepared-00000000-0000-4000-8000-000000000001');
 fs.mkdirSync(prepared);fs.writeFileSync(path.join(prepared,'owner.json'),'partial');
 const cas=acquireWatchdogCasTransition(f.root,casTransitionSpec);cas.release();
 const release=acquireRecoveryLaneUpdate(f.area,'a'.repeat(40));release();
 assert.equal(fs.readFileSync(path.join(prepared,'owner.json'),'utf8'),'partial');
});

import {archiveRecoveryLaneUpdate,finishRecoveryInstall,preserveResumedRecoveryResult} from '../tools/install-recovery-lane.mjs';
import {archiveCompletedRecoveryUpdate} from '../tools/independent-recovery-lane.mjs';
test('#6705 activation PASS is preserved if scoped owner release fails',()=>{
 const result={status:'PASS',code:'RECOVERY_INSTALL_STAGED_ACTIVATION_RESUMED'};
 const actual=finishRecoveryInstall(result,()=>{throw Error('release failure');});
 assert.deepEqual(actual,{...result,watchdogTransitionRelease:'UNVERIFIED',watchdogTransitionReleaseCode:'RECOVERY_INSTALL_CLAIM_RELEASE_UNVERIFIED'});
 assert.deepEqual(finishRecoveryInstall(result,()=>{}),{...result,watchdogTransitionRelease:'VERIFIED'});
 assert.throws(()=>finishRecoveryInstall({status:'UNKNOWN'},()=>{}),/TERMINAL_REQUIRED/);
});
for(const first of ['operator','automatic'])test('#6705 '+first+' finalizer cannot move a successor claim',t=>{
 const f=sharedTransitionFixture(t),release=acquireRecoveryLaneUpdate(f.area,'a'.repeat(40)),raw=fs.readFileSync(f.owner);
 const owner=JSON.parse(raw),archive=path.join(f.area,'recovery-released-'+owner.nonce,'owner.json');
 const operator=()=>archiveRecoveryLaneUpdate(f.area,raw);
 const automatic=()=>archiveCompletedRecoveryUpdate(f.area,raw,{pidAlive:()=>false});
 (first==='operator'?operator:automatic)();
 const next=acquireWatchdogCasTransition(f.root,casTransitionSpec),newRaw=fs.readFileSync(f.owner);
 (first==='operator'?automatic:operator)();
 assert.deepEqual(fs.readFileSync(f.owner),newRaw);assert.deepEqual(fs.readFileSync(archive),raw);
 assert.throws(release,/CLAIM_CHANGED/);next.release();
});
test('#6705 automatic finalizer rejects live owner and foreign evidence',t=>{
 const f=sharedTransitionFixture(t),release=acquireRecoveryLaneUpdate(f.area,'a'.repeat(40)),raw=fs.readFileSync(f.owner);
 assert.throws(()=>archiveCompletedRecoveryUpdate(f.area,raw,{pidAlive:()=>true}),/CLAIM_CHANGED/);
 const extra=path.join(f.active,'extra');fs.writeFileSync(extra,'keep');
 assert.throws(()=>archiveCompletedRecoveryUpdate(f.area,raw,{pidAlive:()=>false}),/CLAIM_CHANGED/);
 assert.deepEqual(fs.readFileSync(f.owner),raw);assert.equal(fs.readFileSync(extra,'utf8'),'keep');
 fs.unlinkSync(extra);release();
});
test('#6705 resume receipt preserves STAGED original and refuses conflicting receipt',t=>{
 const f=sharedTransitionFixture(t),file=path.join(f.area,'result.complete.json'),original=path.join(f.area,'result.json');
 const staged={schema:'ZGMINI_RECOVERY_LANE_INSTALL_RESULT_V1',sourceSha:'a'.repeat(40),sourceMainSpecSha256:'b'.repeat(64),
  maintenanceManifestSha256:'c'.repeat(64),protectionSha256:'d'.repeat(64),oldPid:101,status:'STAGED'};
 const terminal={...staged,status:'PASS',code:'RECOVERY_INSTALL_STAGED_ACTIVATION_RESUMED',newPid:102,reinstalled:false};
 fs.writeFileSync(original,JSON.stringify(staged));
 assert.deepEqual(preserveResumedRecoveryResult(file,terminal),terminal);
 const published=path.join(file.replace(/\.json$/,''),'receipt.json');
 const saved=fs.readFileSync(published);assert.deepEqual(preserveResumedRecoveryResult(file,terminal),terminal);
 assert.throws(()=>preserveResumedRecoveryResult(file,{...terminal,newPid:103}),/RECEIPT_DRIFT/);
 assert.deepEqual(fs.readFileSync(published),saved);assert.equal(fs.existsSync(file),false);assert.deepEqual(JSON.parse(fs.readFileSync(original)),staged);
});
test('#6705 resume preserves matching automatic completion receipt without rewriting',t=>{
 const f=sharedTransitionFixture(t),file=path.join(f.area,'result.complete.json');
 const identity={schema:'ZGMINI_RECOVERY_LANE_INSTALL_RESULT_V1',sourceSha:'a'.repeat(40),sourceMainSpecSha256:'b'.repeat(64),
  maintenanceManifestSha256:'c'.repeat(64),protectionSha256:'d'.repeat(64),oldPid:101,status:'PASS'};
 const auto={...identity,code:'RECOVERY_INSTALL_COMPLETED_STATE_VERIFIED_AFTER_INTERRUPTION',reconciledAt:'2026-12-10T16:00:00Z'};
 fs.writeFileSync(file,JSON.stringify(auto));const raw=fs.readFileSync(file);
 const resume={...identity,code:'RECOVERY_INSTALL_STAGED_ACTIVATION_RESUMED',newPid:102,reinstalled:false};
 assert.deepEqual(preserveResumedRecoveryResult(file,resume),auto);assert.deepEqual(fs.readFileSync(file),raw);
 assert.throws(()=>preserveResumedRecoveryResult(file,{...resume,sourceMainSpecSha256:'e'.repeat(64)}),/RECEIPT_DRIFT/);
});

import {acquireRecoveryInstallAdmission} from '../tools/install-recovery-lane.mjs';
import {observeRecoveryBusyBaseline,classifyRecoveryUpdateBusy} from '../tools/independent-recovery-lane.mjs';
test('#6705 shared CAS contention does not consume recovery target claim',t=>{
 const f=sharedTransitionFixture(t),held=acquireWatchdogCasTransition(f.root,casTransitionSpec),raw=fs.readFileSync(f.owner);
 const source='b'.repeat(40),claim=path.join(f.area,'claim-'+source);
 assert.throws(()=>acquireRecoveryInstallAdmission(f.area,source),{code:'RECOVERY_INSTALL_TRANSITION_BUSY'});
 assert.equal(fs.existsSync(claim),false);assert.deepEqual(fs.readFileSync(f.owner),raw);
 held.release();const release=acquireRecoveryInstallAdmission(f.area,source);release();
});
test('#6705 unrelated staging EEXIST is not promoted to transition BUSY',()=>{
 const error=Object.assign(Error('staging collision'),{code:'EEXIST'});
 assert.throws(()=>acquireRecoveryInstallAdmission('unused','a'.repeat(40),()=>{throw error;}),e=>e===error);
});
test('#6705 ordinary recovery admission precedes effect claim and staging',()=>{
 const src=fs.readFileSync(new URL('../tools/install-recovery-lane.mjs',import.meta.url),'utf8').split('export async function install(')[1];
 const order=["onStage('TRANSITION_ADMISSION')","acquireRecoveryInstallAdmission(area,source,acquireRecoveryLaneUpdate,","onStage('INSTALL_CLAIM')","fs.mkdirSync(claim)","onStage('STAGE_FILES')","onStage('FILE_REPLACEMENT')"];
 assert.ok(order.every(x=>src.includes(x)));
 assert.deepEqual(order.map(x=>src.indexOf(x)),order.map(x=>src.indexOf(x)).sort((a,b)=>a-b));
 assert.match(src,/if\(!effectHandlerEntered\)release\(\)/);
});
function busyEffectFixture(t){
 const f=preEffectFixture(t);fs.unlinkSync(f.exit);
 fs.mkdirSync(path.join(f.area,'active'));
 f.args.busyBaseline=observeRecoveryBusyBaseline(f.args);
 assert.equal(f.args.busyBaseline,true);assert.equal(observeRecoveryUpdateBaseline(f.args),false);
 f.receipt={...f.receipt,stage:'TRANSITION_ADMISSION',code:'RECOVERY_INSTALL_TRANSITION_BUSY'};
 writePreEffectJSON(f.exit,f.receipt);return f;
}
test('#6705 authenticated admission busy is BLOCKED without modifying foreign active',t=>{
 const f=busyEffectFixture(t);
 const owner=path.join(f.area,'active','owner.json');fs.writeFileSync(owner,'foreign');
 assert.deepEqual(classifyRecoveryUpdateBusy(f.args),{status:'BLOCKED',code:'RECOVERY_LANE_UPDATE_TRANSITION_BUSY_BEFORE_EFFECT',runtimeFileEffectStarted:false,
  installerDiagnostic:{stage:'TRANSITION_ADMISSION',code:'RECOVERY_INSTALL_TRANSITION_BUSY',exitCode:2}});
 assert.equal(fs.readFileSync(owner,'utf8'),'foreign');assert.equal(fs.existsSync(path.join(f.area,'claim-'+f.r.sourceSha)),false);
 fs.rmSync(path.join(f.area,'active'),{recursive:true});
 assert.equal(classifyRecoveryUpdateBusy(f.args).status,'BLOCKED');
});
for(const [name,change] of [
 ['missing fresh baseline',f=>f.args.busyBaseline=false],
 ['historical UNKNOWN',f=>f.record.status='UNKNOWN'],
 ['target claim created',f=>fs.mkdirSync(path.join(f.area,'claim-'+f.r.sourceSha))],
 ['wrong stage',f=>{f.receipt.stage='FILE_REPLACEMENT';writePreEffectJSON(f.exit,f.receipt);}],
 ['generic EEXIST',f=>{f.receipt.code='RECOVERY_INSTALL_SYSTEM_EEXIST';writePreEffectJSON(f.exit,f.receipt);}],
 ['wrong source',f=>{f.receipt.sourceSha='d'.repeat(40);writePreEffectJSON(f.exit,f.receipt);}],
 ['stale receipt',f=>{f.receipt.at='2026-12-10T15:11:03Z';writePreEffectJSON(f.exit,f.receipt);}],
 ['future receipt',f=>{f.receipt.at='2026-12-10T15:11:31Z';writePreEffectJSON(f.exit,f.receipt);}],
 ['changed installer',f=>fs.appendFileSync(f.installer,'drift')],
 ['changed approval',f=>fs.appendFileSync(f.specFile,' ')],
 ['preReconcile effect allowed',f=>{f.spec.preReconcile={};writePreEffectJSON(f.specFile,f.spec);f.r.manifestSha256=hash(fs.readFileSync(f.specFile));}],
 ['interrupted lease effect allowed',f=>{f.spec.interruptedInstall={};writePreEffectJSON(f.specFile,f.spec);f.r.manifestSha256=hash(fs.readFileSync(f.specFile));}]
])test('#6705 busy '+name+' remains UNKNOWN',t=>{const f=busyEffectFixture(t);change(f);assert.equal(classifyRecoveryUpdateBusy(f.args),null);});
test('#6705 preexisting diagnostic or target claim cannot establish busy baseline',t=>{
 const f=busyEffectFixture(t);assert.equal(observeRecoveryBusyBaseline(f.args),false);
 fs.unlinkSync(f.exit);fs.mkdirSync(path.join(f.area,'claim-'+f.r.sourceSha));
 assert.equal(observeRecoveryBusyBaseline(f.args),false);
});

import {verifyRecoveryPreclaim,preserveRecoveryPreclaimConsumption,recoveryPreclaimConsumed} from '../tools/install-recovery-lane.mjs';
const preclaimBinding={approvalSha256:'b'.repeat(64),watchdogPid:101,watchdogNonce:'watchdog-nonce',maintenanceManifestSha256:'c'.repeat(64)};
function recoveryPreclaimFixture(t){
 const f=sharedTransitionFixture(t),source='a'.repeat(40);
 acquireRecoveryInstallAdmission(f.area,source,acquireRecoveryLaneUpdate,preclaimBinding);
 const raw=fs.readFileSync(f.owner),owner=JSON.parse(raw);
 const spec={schema:'ZGMINI_RECOVERY_LANE_INSTALL_V1',operation:'WATCHDOG_RECOVERY_LANE_ONLY',sourceSha:source,interruptedInstall:null};
 const proof={owner,spec,approvalSha256:preclaimBinding.approvalSha256,ownerAlive:false,claimAbsent:true,leaseAbsent:true,rotationAbsent:true,preimageVerified:true};
 return {...f,source,raw,proof};
}
test('#6705 exact bound recovery preclaim proof precedes scoped archival',t=>{
 const f=recoveryPreclaimFixture(t);
 assert.equal(verifyRecoveryPreclaim(f.proof),true);
 assert.equal(recoveryPreclaimConsumed(f.area,f.source),false);
 const verify=()=>verifyRecoveryPreclaim(f.proof)&&fs.readFileSync(f.owner).equals(f.raw);
 const result=preserveRecoveryPreclaimConsumption(f.area,f.raw,verify);
 assert.equal(result.ownerSha256,hash(f.raw));assert.equal(recoveryPreclaimConsumed(f.area,f.source),true);
 assert.deepEqual(preserveRecoveryPreclaimConsumption(f.area,f.raw,verify),result);
 archiveRecoveryLaneUpdate(f.area,f.raw);
 const next=acquireWatchdogCasTransition(f.root,casTransitionSpec),nextRaw=fs.readFileSync(f.owner);
 archiveRecoveryLaneUpdate(f.area,f.raw);
 assert.deepEqual(fs.readFileSync(f.owner),nextRaw);next.release();
});
for(const [name,change] of [
 ['legacy owner',p=>delete p.owner.schema],['foreign CAS owner',p=>p.owner.schema='ZGMINI_WATCHDOG_CAS_TRANSITION_V1'],
 ['live owner',p=>p.ownerAlive=true],['owner liveness unknown',p=>p.ownerAlive=null],
 ['target claim present',p=>p.claimAbsent=false],['maintenance lease present',p=>p.leaseAbsent=false],
 ['rotation present',p=>p.rotationAbsent=false],['preimage changed',p=>p.preimageVerified=false],
 ['approval mismatch',p=>p.approvalSha256='d'.repeat(64)],['source mismatch',p=>p.spec.sourceSha='d'.repeat(40)],
 ['historical reconciliation',p=>p.spec.preReconcile={}],['interrupted install',p=>p.spec.interruptedInstall={}]
])test('#6705 preclaim '+name+' cannot authorize retirement',t=>{
 const f=recoveryPreclaimFixture(t);change(f.proof);
 assert.equal(verifyRecoveryPreclaim(f.proof),false);
 assert.throws(()=>preserveRecoveryPreclaimConsumption(f.area,f.raw,()=>verifyRecoveryPreclaim(f.proof)),/PRECLAIM_UNVERIFIED/);
 assert.equal(recoveryPreclaimConsumed(f.area,f.source),false);assert.deepEqual(fs.readFileSync(f.owner),f.raw);
});
test('#6705 preclaim consumption conflict retains original owner and evidence',t=>{
 const f=recoveryPreclaimFixture(t),dir=path.join(f.area,'no-effect-'+f.source);
 fs.mkdirSync(dir);const file=path.join(dir,'receipt.json');fs.writeFileSync(file,'foreign');
 assert.throws(()=>preserveRecoveryPreclaimConsumption(f.area,f.raw,()=>true),/RECEIPT_DRIFT/);
 assert.equal(fs.readFileSync(file,'utf8'),'foreign');assert.deepEqual(fs.readFileSync(f.owner),f.raw);
});
test('#6705 preparation crash leaves inert directory without consuming source',t=>{
 const f=recoveryPreclaimFixture(t);const stage=path.join(f.area,'.no-effect-prepared-inert');fs.mkdirSync(stage);
 fs.writeFileSync(path.join(stage,'receipt.json'),'partial');
 assert.equal(recoveryPreclaimConsumed(f.area,f.source),false);
 assert.equal(preserveRecoveryPreclaimConsumption(f.area,f.raw,()=>true).ownerSha256,hash(f.raw));
 assert.equal(fs.readFileSync(path.join(stage,'receipt.json'),'utf8'),'partial');
});
test('#6705 consumed preclaim is checked before and after ordinary admission',()=>{
 const src=fs.readFileSync(new URL('../tools/install-recovery-lane.mjs',import.meta.url),'utf8').split('export async function install(')[1];
 const admission=src.indexOf('acquireRecoveryInstallAdmission(area,source,acquireRecoveryLaneUpdate,');
 const checks=[...src.matchAll(/!recoveryPreclaimConsumed\(area,source\)/g)].map(x=>x.index);
 assert.equal(checks.length,2);assert.ok(checks[0]<admission&&admission<checks[1]&&checks[1]<src.indexOf('fs.mkdirSync(claim)'));
});

import {writeRecoveryInstallJournal,reserveRecoveryResumeAttempt} from '../tools/install-recovery-lane.mjs';
import {readRecoveryCompletion,publishRecoveryCompletion} from '../tools/independent-recovery-lane.mjs';
function completionReceiptFixture(t){
 const f=sharedTransitionFixture(t),claim=path.join(f.area,'claim-'+'a'.repeat(40));fs.mkdirSync(claim);
 const file=path.join(claim,'result.complete.json'),dir=file.replace(/\.json$/,'');
 const original={schema:'ZGMINI_RECOVERY_LANE_INSTALL_RESULT_V1',sourceSha:'a'.repeat(40),sourceMainSpecSha256:'b'.repeat(64),
  maintenanceManifestSha256:'c'.repeat(64),protectionSha256:'d'.repeat(64),oldPid:101,status:'STAGED'};
 const auto={...original,status:'PASS',code:'RECOVERY_INSTALL_COMPLETED_STATE_VERIFIED_AFTER_INTERRUPTION',newPid:102};
 const resume={...original,status:'PASS',code:'RECOVERY_INSTALL_STAGED_ACTIVATION_RESUMED',newPid:102,reinstalled:false};
 return {...f,claim,file,dir,original,auto,resume};
}
for(const first of ['operator','worker'])test('#6705 '+first+' completion publication is shared without overwrite',t=>{
 const f=completionReceiptFixture(t);
 const operator=()=>preserveResumedRecoveryResult(f.file,f.resume);
 const worker=()=>publishRecoveryCompletion(f.file,f.original,f.auto);
 const expected=first==='operator'?f.resume:f.auto;
 assert.deepEqual((first==='operator'?operator:worker)(),expected);
 const published=path.join(f.dir,'receipt.json'),raw=fs.readFileSync(published);
 assert.deepEqual((first==='operator'?worker:operator)(),expected);
 assert.deepEqual(readRecoveryCompletion(f.file,f.original),expected);
 assert.deepEqual(fs.readFileSync(published),raw);assert.equal(fs.existsSync(f.file),false);
});
test('#6705 incomplete prepared completion receipt cannot block verified publication',t=>{
 const f=completionReceiptFixture(t),prepared=f.dir+'.prepared-interrupted';
 fs.mkdirSync(prepared);fs.writeFileSync(path.join(prepared,'receipt.json'),'{"status":');
 assert.equal(readRecoveryCompletion(f.file,f.original),null);
 assert.deepEqual(publishRecoveryCompletion(f.file,f.original,f.auto),f.auto);
 assert.equal(fs.readFileSync(path.join(prepared,'receipt.json'),'utf8'),'{"status":');
});
test('#6705 historical partial completion receipt is not overwritten or classified PASS',t=>{
 const f=completionReceiptFixture(t);fs.writeFileSync(f.file,'{"status":');
 assert.throws(()=>readRecoveryCompletion(f.file,f.original));
 assert.throws(()=>preserveResumedRecoveryResult(f.file,f.resume));
 assert.equal(fs.readFileSync(f.file,'utf8'),'{"status":');assert.equal(fs.existsSync(f.dir),false);
});
test('#6705 foreign completion source cannot be treated as original result',t=>{
 const f=completionReceiptFixture(t);
 fs.mkdirSync(f.dir);fs.writeFileSync(path.join(f.dir,'receipt.json'),JSON.stringify({...f.auto,sourceSha:'e'.repeat(40)}));
 assert.throws(()=>readRecoveryCompletion(f.file,f.original),/COMPLETION_DRIFT/);
 assert.throws(()=>preserveResumedRecoveryResult(f.file,f.resume),/RECEIPT_DRIFT/);
});
test('#6705 interrupted stage journal preparation leaves prior durable STAGED journal',t=>{
 const f=completionReceiptFixture(t),file=path.join(f.claim,'result.json');
 writeRecoveryInstallJournal(file,f.original);
 fs.writeFileSync(file+'.prepared-interrupted','{"status":');
 assert.deepEqual(JSON.parse(fs.readFileSync(file)),f.original);
 writeRecoveryInstallJournal(file,f.auto);
 assert.deepEqual(JSON.parse(fs.readFileSync(file)),f.auto);
 assert.equal(fs.readFileSync(file+'.prepared-interrupted','utf8'),'{"status":');
});
test('#6705 one resume signal attempt stays consumed even after interruption',t=>{
 const f=completionReceiptFixture(t),owner=Buffer.from('exact original retained owner');
 const proof=reserveRecoveryResumeAttempt(f.claim,owner),file=path.join(f.claim,'resume-attempt','receipt.json'),raw=fs.readFileSync(file);
 assert.equal(proof.ownerSha256,hash(owner));
 assert.throws(()=>reserveRecoveryResumeAttempt(f.claim,owner),/RESUME_ATTEMPT_CONSUMED/);
 assert.throws(()=>reserveRecoveryResumeAttempt(f.claim,Buffer.from('other')),/RESUME_ATTEMPT_CONSUMED/);
 assert.deepEqual(fs.readFileSync(file),raw);
});
test('#6705 legacy and new completion receipts with conflicting activation PID remain unverified',t=>{
 const f=completionReceiptFixture(t);
 publishRecoveryCompletion(f.file,f.original,f.auto);
 fs.writeFileSync(f.file,JSON.stringify({...f.resume,newPid:103}));
 assert.throws(()=>readRecoveryCompletion(f.file,f.original),/COMPLETION_DRIFT/);
});


import {spawnSync as ready2Spawn} from 'node:child_process';
import {matchesReady2RecoveryObservation as ready2Matches,readReady2RecoveryReceipt as ready2Read,processWatchdogLateRecoveryIssue as ready2Process} from '../tools/independent-recovery-lane.mjs';
function ready2CrashFixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ready2-crash-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const r={requestId:'11111111-2222-4333-8444-555555555555',sourceSha:'a'.repeat(40),manifestSha256:'b'.repeat(64)};
 const at='2026-12-19T00:00:00Z',original={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:r.requestId,sourceSha:r.sourceSha,status:'STATE_UNKNOWN',stage:'READY2_AND_POSTCHECK_VERIFIED',code:'INSTALL_POSTRELEASE_HEALTH_UNVERIFIED',at};
 const owner={schema:'ZGMINI_WATCHDOG_CAS_TRANSITION_V1',requestId:r.requestId,targetSourceSha:r.sourceSha,approvalSha256:r.manifestSha256,nonce:r.requestId};
 const backup=path.join(root,'backups','independent-cas-'+r.requestId),active=path.join(root,'recovery-lane-install','active'),journal=path.join(root,'independent-cas-install-'+r.requestId+'.json');
 fs.mkdirSync(backup,{recursive:true});fs.mkdirSync(active,{recursive:true});
 const raw=Buffer.from(JSON.stringify(owner)),jr=Buffer.from(JSON.stringify(original)),cp=Buffer.from(JSON.stringify({at}));
 fs.writeFileSync(path.join(active,'owner.json'),raw);fs.writeFileSync(journal,jr);fs.writeFileSync(path.join(backup,'POSTCHECK.json'),cp);
 const proof={schema:'ZGMINI_READY2_RECOVERY_PROOF_V1',requestId:r.requestId,sourceSha:r.sourceSha,approvalSha256:r.manifestSha256,ownerSha256:hash(raw),ownerNonce:owner.nonce,journalSha256:hash(jr),checkpointSha256:hash(cp),mode:'POSTRELEASE_READBACK',at};
 const run=phase=>{
  const url=new URL('../tools/independent-cas-install.mjs',import.meta.url).href;
  const marker=path.join(root,'crash-boundary.json');fs.rmSync(marker,{force:true});
  const code='import fs from "node:fs";import {publishReady2RecoveryProof as publish,archiveWatchdogCasTransition as archive} from '+JSON.stringify(url)+';const [root,backup,proof,raw,phase,marker]=JSON.parse(process.argv[1]);function stop(point){if(phase!==point)return;const fd=fs.openSync(marker,"wx");try{fs.writeFileSync(fd,JSON.stringify({point,pid:process.pid}));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}process.kill(process.pid,"SIGKILL");throw Error("SIGKILL returned");}stop("before");publish(backup,proof);stop("proof");archive(root,Buffer.from(raw,"base64"));stop("archive");';
  const result=ready2Spawn(process.execPath,['--input-type=module','-e',code,JSON.stringify([root,backup,proof,raw.toString('base64'),phase,marker])],{encoding:'utf8',timeout:30000});
  assert.ifError(result.error);
  if(phase==='finish'){assert.equal(result.status,0,result.stderr);assert.equal(fs.existsSync(marker),false);}
  else{
   assert.deepEqual(JSON.parse(fs.readFileSync(marker,'utf8')),{point:phase,pid:result.pid});
   if(process.platform==='win32'){assert.equal(result.signal,null);assert.equal(result.status,1,result.stderr);}
   else{assert.equal(result.signal,'SIGKILL',result.stderr);assert.equal(result.status,null);}
   assert.equal(result.stderr,'','unexpected child exception');
   assert.throws(()=>process.kill(result.pid,0),{code:'ESRCH'});
   const archive=path.join(root,'recovery-lane-install','cas-released-'+proof.ownerNonce);
   assert.equal(fs.existsSync(active),phase!=='archive');
   assert.equal(fs.existsSync(archive),phase==='archive');
   assert.deepEqual(fs.readFileSync(path.join(phase==='archive'?archive:active,'owner.json')),raw);
   const proofFile=path.join(backup,'READY2-RECOVERY','proof.json');
   assert.equal(fs.existsSync(proofFile),phase!=='before');
   if(phase!=='before')assert.deepEqual(JSON.parse(fs.readFileSync(proofFile,'utf8')),proof);
   assert.deepEqual(fs.readFileSync(path.join(backup,'POSTCHECK.json')),cp);
  }
  assert.deepEqual(fs.readFileSync(journal),jr);
 };
 return {root,r,original,active,backup,run,read:()=>ready2Read(r,root,original)};
}
for(const phase of ['before','proof','archive'])test('#7144 process interruption '+phase,t=>{
 const f=ready2CrashFixture(t);f.run(phase);
 assert.equal(fs.existsSync(f.active),phase!=='archive');
 assert.equal(fs.existsSync(path.join(f.backup,'READY2-RECOVERY','proof.json')),phase!=='before');
 if(phase!=='archive'){assert.equal(f.read(),null);f.run('finish');}
 assert.equal(f.read().status,'PASS');assert.equal(fs.existsSync(f.active),false);
 f.run('finish');assert.equal(f.read().status,'PASS');
});
test('#7144 delivery failure reuses archived receipt without execution',async t=>{
 const f=ready2CrashFixture(t);f.run('archive');
 const issue={number:7144,state:'open',title:'pc-watchdog-current-refresh',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-maintenance'},{name:'pc-independent'}],body:JSON.stringify({...f.r,schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',operation:'current-bundle-refresh',runnerName:'zgmini-pc-04'})};
 let posts=0;const ports={observe:()=>({receipt:f.read()}),publish:()=>{if(++posts===1)throw Error('delivery failed');},execute:()=>assert.fail('unexpected execution'),stage:()=>assert.fail('unexpected staging')};
 await assert.rejects(ready2Process(issue,ports),/delivery failed/);
 assert.equal((await ready2Process(issue,ports)).reused,true);assert.equal(posts,2);
});
test('#7144 archived receipt and replay preserve successor owner',t=>{
 const f=ready2CrashFixture(t);f.run('archive');fs.mkdirSync(f.active);
 const successor=Buffer.from('successor owner bytes');fs.writeFileSync(path.join(f.active,'owner.json'),successor);
 assert.equal(f.read().status,'PASS');f.run('finish');
 assert.deepEqual(fs.readFileSync(path.join(f.active,'owner.json')),successor);
});
test('#7144 matchesReady2RecoveryObservation accepts exact READY2 state and rejects drift',()=>{
 const r={requestId:'11111111-2222-4333-8444-555555555555',sourceSha:'a'.repeat(40),manifestSha256:'b'.repeat(64)};
 const ownerSha256='1'.repeat(64),snapshotSha256='2'.repeat(64),installedManifestSha256='3'.repeat(64);
 const now=Date.parse('2026-12-19T00:01:00Z');
 const base=()=>({
  original:{schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:r.requestId,sourceSha:r.sourceSha,status:'STATE_UNKNOWN',stage:'READY2_AND_POSTCHECK_VERIFIED',code:'INSTALL_POSTRELEASE_HEALTH_UNVERIFIED',at:'2026-12-19T00:00:30Z'},
  owner:{schema:'ZGMINI_WATCHDOG_CAS_TRANSITION_V1',requestId:r.requestId,targetSourceSha:r.sourceSha,approvalSha256:r.manifestSha256,pid:1234,nonce:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',at:'2026-12-19T00:00:10Z'},
  ownerSha256,
  checkpoint:{schema:'ZGMINI_WATCHDOG_CAS_POSTCHECK_V1',requestId:r.requestId,sourceSha:r.sourceSha,transitionOwnerSha256:ownerSha256,snapshotSha256,manifestSha256:installedManifestSha256,newPid:2001,newNonce:'nonce-1',at:'2026-12-19T00:00:20Z'},
  snapshotSha256,
  installedManifestSha256,
  installed:{approvedTargetSourceSha:r.sourceSha},
  status:{pid:2001,state:'HEALTHY',standbyReadyCount:2,standbyRole:'READY',secondStandbyRole:'READY',standbyPid:2002,secondStandbyPid:2003,at:'2026-12-19T00:00:50Z'},
  current:{pid:2001,nonce:'nonce-1'},
  ownerAlive:false,
  leasesAbsent:true,
  stopped:false,
  pidsAlive:true,
  now,
 });
 assert.equal(ready2Matches(r,base()),true);
 const mutations=[
  o=>{o.ownerAlive=true;},
  o=>{o.leasesAbsent=false;},
  o=>{o.stopped=true;},
  o=>{o.pidsAlive=false;},
  o=>{o.status.at='2026-12-19T00:00:20Z';},
  o=>{o.original.stage='NEW_ORIGIN_VERIFIED';},
  o=>{o.original.code='OTHER';},
  o=>{o.owner.approvalSha256='0'.repeat(64);},
  o=>{o.checkpoint.transitionOwnerSha256='0'.repeat(64);},
  o=>{o.checkpoint.snapshotSha256='0'.repeat(64);},
  o=>{o.checkpoint.manifestSha256='0'.repeat(64);},
  o=>{o.installed.approvedTargetSourceSha='c'.repeat(40);},
  o=>{o.status.state='PAUSED';},
 ];
 for(const mutate of mutations){
  const o=base();mutate(o);
  assert.equal(ready2Matches(r,o),false);
 }
});
test('#7144 processWatchdogLateRecoveryIssue executes READY2 POSTRELEASE_READBACK and fails closed on drift',async()=>{
 const r={requestId:'11111111-2222-4333-8444-555555555555',sourceSha:'a'.repeat(40),manifestSha256:'b'.repeat(64)};
 const issue={number:7144,state:'open',title:'pc-watchdog-current-refresh',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-maintenance'},{name:'pc-independent'}],body:JSON.stringify({...r,schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',operation:'current-bundle-refresh',runnerName:'zgmini-pc-04'})};
 const validReceipt={schema:'ZGMINI_READY2_RECOVERY_RECEIPT_V1',requestId:r.requestId,sourceSha:r.sourceSha,approvalSha256:r.manifestSha256,status:'PASS',code:'INSTALL_WATCHDOG_TRANSITION_ARCHIVED',mode:'POSTRELEASE_READBACK',originalStatus:'STATE_UNKNOWN',originalJournalPreserved:true,installReexecuted:false,rotationReexecuted:false,transitionArchived:true,at:'2026-12-19T00:00:30Z'};
 let obsCount=0,executedMode=null,published=null;
 const res=await ready2Process(issue,{
  observe:()=>{obsCount++;return obsCount<=2?{ready:true,mode:'POSTRELEASE_READBACK'}:{receipt:validReceipt};},
  stage:async()=>'/tmp/stage',
  readIssue:async()=>issue,
  execute:async(_dir,_req,mode)=>{executedMode=mode;return {status:'PASS'};},
  publish:async(_req,receipt)=>{published=receipt;},
 });
 assert.equal(executedMode,'POSTRELEASE_READBACK');
 assert.deepEqual(published,validReceipt);
 assert.deepEqual(res,{issueNumber:7144,status:'PASS',code:'INSTALL_WATCHDOG_TRANSITION_ARCHIVED'});

 let modeObs=0;
 await assert.rejects(ready2Process(issue,{
  observe:()=>{modeObs++;return modeObs===1?{ready:true,mode:'POSTRELEASE_READBACK'}:{ready:true,mode:undefined};},
  stage:async()=>'/tmp/stage',
  readIssue:async()=>issue,
  execute:()=>assert.fail('unexpected execute on mode change'),
  publish:()=>assert.fail('unexpected publish on mode change'),
 }),/WATCHDOG_LATE_RECOVERY_MODE_CHANGED/);

 const changedIssue={...issue,body:JSON.stringify({...r,runnerName:'zgmini-pc-05',schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',operation:'current-bundle-refresh'})};
 await assert.rejects(ready2Process(issue,{
  observe:()=>({ready:true,mode:'POSTRELEASE_READBACK'}),
  stage:async()=>'/tmp/stage',
  readIssue:async()=>changedIssue,
  execute:()=>assert.fail('unexpected execute on request change'),
  publish:()=>assert.fail('unexpected publish on request change'),
 }),/WATCHDOG_LATE_RECOVERY_REQUEST_CHANGED/);

 const parsed=parseWatchdogLateRecoveryIssue(issue);
 for(const bad of [{installReexecuted:true},{rotationReexecuted:true},{originalJournalPreserved:false},{transitionArchived:false},{approvalSha256:'0'.repeat(64)}]){
  assert.equal(verifiedWatchdogLateReceipt(parsed,{...validReceipt,...bad}),false);
 }
});
