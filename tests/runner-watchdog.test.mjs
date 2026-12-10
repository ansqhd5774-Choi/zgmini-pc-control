import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {createHash} from 'node:crypto';
import {handoffPollEmptyStatus,handoffPollReceiptStatus,handoffGhRead,selectHandoffIntent,decide,archiveDeadLease,validateHandoffIntent,verifyHandoffPass,validateHandoffStaging,validateExistingHandoffReceipt,verifyHandoffIsolatedSource,verifyIndependentCasBundleBeforeImport,independentCasBundleFiles} from '../tools/runner-watchdog.mjs';
test('fresh heartbeat is required for healthy status',()=>{
 const now=Date.now(),owner={pid:123};
 assert.equal(decide({owner,live:true,heartbeat:new Date(now).toISOString(),now}),'HEALTHY');
 assert.equal(decide({owner,live:true,heartbeat:new Date(now-60000).toISOString(),now}),'BLOCKED_LIVE_OR_UNKNOWN');
});
test('maintenance and intentional pause suppress recovery',()=>{
 assert.equal(decide({paused:true,owner:{pid:123},live:false}),'PAUSED');
});
test('only a proven dead owner permits recovery',()=>{
 assert.equal(decide({owner:{pid:123},live:null}),'BLOCKED_LIVE_OR_UNKNOWN');
 assert.equal(decide({owner:{pid:123},live:false}),'RECOVER');
});
test('dead lease is archived intact; live or reused PID is never removed',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-watchdog-'));
 const lease=path.join(root,'supervisor');fs.mkdirSync(lease);
 const bytes=JSON.stringify({pid:123,nonce:'proof'});fs.writeFileSync(path.join(lease,'owner.json'),bytes);
 assert.throws(()=>archiveDeadLease(lease,()=>true),/NOT_PROVEN_DEAD/);
 assert.throws(()=>archiveDeadLease(lease,()=>null),/NOT_PROVEN_DEAD/);
 const archived=archiveDeadLease(lease,()=>false);
 assert.equal(fs.readFileSync(path.join(archived,'owner.json'),'utf8'),bytes);
 assert.equal(fs.existsSync(lease),false);
});

const fixedSha='c2e6744b2765eb13bd50d8ca3a21a0b31b448dc7';
const oldSha='16064e29fea0e53e7769a24d93d75b6f5292cfc0';
const manifestDigest='458bd775e2f50fef4212713f859bc601205159fe503d4cdb697786256663c4cb';
const requestId='pc-handoff-810bc8a5-abca-473c-b375-63abb56c24d6';
function validIntent(){
 return {
  issue:{title:'pc-maintenance-handoff',state:'OPEN',
   author:{login:'ansqhd5774-Choi'},labels:[{name:'pc-maintenance'}]},
  body:{schema:'ZGMINI_MAINTENANCE_HANDOFF_REQUEST_V1',requestId,
   operation:'maintenance-handoff',targetSha:fixedSha,approvalManifestSha256:manifestDigest},
  approval:{schema:'ZGMINI_MAINTENANCE_HANDOFF_V2',transition:'SEVEN_TO_SEVEN',
   approved:true,scope:'COOPERATIVE_OR_STOPPED_RECEIVER_IN_PLACE',
   installedSha:oldSha,targetSha:fixedSha},
  installed:{sourceSha:oldSha},rawDigest:manifestDigest,
 };
}
const admit=o=>validateHandoffIntent(o.issue,o.body,o.approval,o.installed,o.rawDigest);
test('bounded existing 7-to-7 source manifest admits only trusted owner issue',()=>{
 const expected=admit(validIntent());
 assert.deepEqual({...expected},{requestId,targetSha:fixedSha});
});
test('a false GitHub author or label never turns a request into authority',()=>{
 for(const field of ['author','labels','state','title']){
  const value=validIntent();
  if(field==='author')value.issue.author.login='untrusted';
  if(field==='labels')value.issue.labels=[];
  if(field==='state')value.issue.state='CLOSED';
  if(field==='title')value.issue.title='pc-maintenance';
  assert.throws(()=>admit(value),/HANDOFF_REQUEST_ACTOR_OR_LABEL_DENIED/);
 }
});
test('strict operation/schema/request ID/fields reject arbitrary remote commands',()=>{
 for(const mutation of [
  a=>{a.body.command='powershell';},
  a=>{a.body.operation='controller-update';},
  a=>{a.body.schema='ZGMINI_PC_JOB_V1';},
  a=>{a.body.requestId='../escape';},
  a=>{a.body.targetSha='not-a-commit';},
 ]){
  const value=validIntent();mutation(value);
  assert.throws(()=>admit(value),/HANDOFF_REQUEST_CONTRACT_INVALID/);
 }
});
test('a merged source without exact B scope or raw file bytes does not authorize handoff',()=>{
 for(const mutation of [
    a=>{a.approval.schema='ZGMINI_MAINTENANCE_HANDOFF_V1';},
  a=>{a.approval.transition='SIX_TO_SEVEN';},
  a=>{a.approval.scope='STOPPED_RECEIVER_IN_PLACE_ONLY';},
  a=>{a.approval.targetSha='a'.repeat(40);},
  a=>{a.installed.sourceSha='b'.repeat(40);},
  a=>{a.rawDigest='f'.repeat(64);},
  a=>{a.body.approvalManifestSha256='d'.repeat(64);},
 ]){
  const value=validIntent();mutation(value);
  assert.throws(()=>admit(value),/HANDOFF_SPEC_BYTES_OR_SOURCE_MISMATCH/);
 }
});

test('operator stdout PASS requires independent persisted Windows install proof',()=>{
 const good={report:{status:'PASS'},
   ledger:{schema:'ZGMINI_MAINTENANCE_HANDOFF_RESULT_V1',status:'PASS',
    targetSha:fixedSha,code:'STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED',
    receiverPid:4365},
   installed:{sourceSha:fixedSha},targetSha:fixedSha,exitCode:0};
 assert.equal(verifyHandoffPass(good),true);
 for(const mutate of [
   value=>{value.exitCode=1;},
   value=>{value.ledger.targetSha=oldSha;},
   value=>{value.ledger.status='RUNNING';},
   value=>{value.ledger.receiverPid=null;},
   value=>{value.installed.sourceSha=oldSha;},
 ]){
  const x=JSON.parse(JSON.stringify(good));mutate(x);
  assert.throws(()=>verifyHandoffPass(x),/HANDOFF_PASS_RUNTIME_READBACK_MISMATCH/);
 }
});

test('handoff source acquisition rejects untrusted Issue before any clone',()=>{
 const p=validIntent();
 assert.deepEqual(validateHandoffStaging(p.issue,p.body),
  {requestId:p.body.requestId,targetSha:p.body.targetSha});
 for(const change of [
  x=>{x.issue.author.login='outsider';},
  x=>{x.issue.title='unrelated';},
  x=>{x.issue.labels=[];},
  x=>{x.issue.state='CLOSED';},
  x=>{x.body.targetSha='../code';},
  x=>{x.body.shell='cmd.exe';}
 ]){
  const x=validIntent();change(x);
  assert.throws(()=>validateHandoffStaging(x.issue,x.body),
   /HANDOFF_SOURCE_STAGING_REQUEST_DENIED/);
 }
});
test('replay survives advanced installed SHA and rejects forged receipt identities',()=>{
 const make=()=>{const p=validIntent();p.issue.number=1378;p.installed.sourceSha=fixedSha;
 p.receipt={schema:'ZGMINI_WATCHDOG_HANDOFF_RECEIPT_V1',
  requestId,issueNumber:1378,targetSha:fixedSha,status:'PASS',
  code:'STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED'};return p;};
 const p=make();
 assert.deepEqual(validateExistingHandoffReceipt(p.issue,p.body,p.receipt,1378),
  {requestId,targetSha:fixedSha});
 assert.throws(()=>admit(p),/HANDOFF_SPEC_BYTES_OR_SOURCE_MISMATCH/);
 for(const mutate of [
  x=>{x.issue.author.login='untrusted';},
  x=>{x.issue.labels=[];},
  x=>{x.issue.state='CLOSED';},
  x=>{x.issue.number=2000;},
  x=>{x.body.requestId='pc-handoff-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';},
  x=>{x.receipt.schema='WRONG';},
  x=>{x.receipt.requestId='pc-handoff-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';},
  x=>{x.receipt.issueNumber=2000;},
  x=>{x.receipt.targetSha=oldSha;},
  x=>{x.receipt.status='WRONG';},
  x=>{x.receipt.code='UNSAFE CODE';},
  x=>{x.receipt.code='HANDOFF_UNKNOWN';},
  x=>{delete x.receipt.code;},
 ]){const v=make();mutate(v);
  assert.throws(()=>validateExistingHandoffReceipt(v.issue,v.body,v.receipt,1378),
   /HANDOFF_SOURCE_STAGING_REQUEST_DENIED|HANDOFF_LEDGER_REQUEST_DRIFT/);
 }
 const running=make();running.receipt.status='RUNNING';delete running.receipt.code;
 assert.equal(validateExistingHandoffReceipt(running.issue,running.body,running.receipt,1378).requestId,requestId);
});
test('durable replay precedes any potentially failing source preflight',()=>{
 const text=fs.readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');
 const replay=text.indexOf('if(fs.existsSync(receiptFile))');
 const preflight=text.indexOf('plan=await prepareHandoff(issue,body);');
 assert.ok(replay>0&&preflight>replay);
 assert.ok(text.includes('validateExistingHandoffReceipt(issue,body,receipt,issueNumber)'));
});
test('only an exact GitHub private main ancestry and nine hash-pinned files are accepted',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-wdog-isolated-'));
 const target=fixedSha;
 const rels=['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
  'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs','tools/update.mjs',
  'tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs',
  'tools/bootstrap-maintenance.mjs','tools/handoff-maintenance.mjs'];

 const hash=b=>createHash('sha256').update(b).digest('hex');
 const files={};
 for(const rel of rels){
  fs.mkdirSync(path.dirname(path.join(root,rel)),{recursive:true});
  const bytes=Buffer.from('approved:'+rel);
  fs.writeFileSync(path.join(root,rel),bytes);
  files[rel]=hash(bytes);
 }
 const p=validIntent();
 const approvalBytes=Buffer.from('manifest approval stub');
 p.body.approvalManifestSha256=hash(approvalBytes);
 p.rawDigest=hash(approvalBytes);
 p.approval.files=files;
 const origin='https://github.com/ansqhd5774-Choi/zgmini-pc-control.git';
 const gitRun=(cwd,args)=>{
  if(args[0]==='branch')return 'main';
  if(args[0]==='merge-base')return '';
  if(args[0]==='remote')return origin;
  if(args[0]==='status')return '';
  if(args[0]==='show')return fs.readFileSync(path.join(root,args[1].split(':')[1]));
  throw Error('unexpected git command');
 };
 try{
  const got=verifyHandoffIsolatedSource({checkout:root,approval:p.approval,
   approvalBytes,body:p.body,installed:p.installed,gitRun});
  assert.equal(got.cwd,root);
  assert.equal(got.admitted.targetSha,target);
  assert.throws(()=>verifyHandoffIsolatedSource({checkout:root,
   approval:p.approval,approvalBytes,body:p.body,installed:p.installed,
   gitRun:(cwd,args)=>args[0]==='remote'?'https://github.com/outsider/repo.git':gitRun(cwd,args)}),
   /HANDOFF_SOURCE_ISOLATED_ORIGIN_DENIED/);
  assert.throws(()=>verifyHandoffIsolatedSource({checkout:root,
   approval:p.approval,approvalBytes,body:p.body,installed:p.installed,
   gitRun:(cwd,args)=>args[0]==='status'?' M tools/handoff-maintenance.mjs':gitRun(cwd,args)}),
   /HANDOFF_SOURCE_ISOLATED_DIRTY/);
  fs.writeFileSync(path.join(root,'tools/handoff-maintenance.mjs'),'tampered');
  assert.throws(()=>verifyHandoffIsolatedSource({checkout:root,
   approval:p.approval,approvalBytes,body:p.body,installed:p.installed,gitRun}),
   /HANDOFF_SOURCE_ISOLATED_HASH_DENIED/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('future heartbeat cannot certify a live Supervisor as healthy',()=>{
 const now=Date.parse('2026-11-14T00:00:00.000Z'),owner={pid:123};
 assert.equal(decide({owner,live:true,heartbeat:new Date(now+1).toISOString(),now}),'BLOCKED_LIVE_OR_UNKNOWN');
 assert.equal(decide({owner,live:true,heartbeat:new Date(now+60000).toISOString(),now}),'BLOCKED_LIVE_OR_UNKNOWN');
 assert.equal(decide({owner,live:true,heartbeat:'invalid-timestamp',now}),'BLOCKED_LIVE_OR_UNKNOWN');
 assert.equal(decide({owner,live:true,heartbeat:new Date(now-44999).toISOString(),now}),'HEALTHY');
 assert.equal(decide({owner,live:true,heartbeat:new Date(now-45000).toISOString(),now}),'BLOCKED_LIVE_OR_UNKNOWN');
});

test('pre-import CAS verifier accepts only exact ordered nine-file policy and bytes',()=>{
 const root='E:/ZGmini/automation/pc-control',files=new Map(),dirs=new Set([root,path.win32.normalize(root),path.join(root,'tools'),'E:\\','E:\\ZGmini','E:\\ZGmini\\automation']);
 for(const rel of independentCasBundleFiles){files.set(path.join(root,rel),Buffer.from('approved:'+rel));dirs.add(path.dirname(path.join(root,rel)));}
 const io={
  lstatSync(p){if(dirs.has(p))return {isDirectory:()=>true,isFile:()=>false,isSymbolicLink:()=>false};
   const bytes=files.get(p);if(bytes)return {isDirectory:()=>false,isFile:()=>true,isSymbolicLink:()=>false,nlink:1,size:bytes.length,mtimeMs:1,ino:1};
   const e=Error('missing');e.code='ENOENT';throw e;},
  readFileSync(p){if(!files.has(p))throw Error('missing');return files.get(p);}
 };
 const manifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:independentCasBundleFiles.map(rel=>({path:rel,sha256:createHash('sha256').update(files.get(path.join(root,rel))).digest('hex')}))};
 const policy={schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,ownerId:327938088,bundleManifest:manifest,bundleManifestSha256:createHash('sha256').update(Buffer.from(JSON.stringify(manifest))).digest('hex'),receiptPathAclSha256:'c'.repeat(64)};
 assert.equal(verifyIndependentCasBundleBeforeImport(policy,io),true);
 for(const replaced of ['E:\\ZGmini\\automation','E:\\ZGmini\\automation\\pc-control']){
  const reparseIo={...io,lstatSync(p){
   if(p===replaced)return {isDirectory:()=>true,isFile:()=>false,isSymbolicLink:()=>true};
   return io.lstatSync(p);
  }};
  assert.equal(verifyIndependentCasBundleBeforeImport(policy,reparseIo),false);
 }
 for(const mutate of [
  p=>p.extra=true,
  p=>p.bundleManifest.files.reverse(),
  p=>p.bundleManifest.files.pop(),
  p=>p.bundleManifest.files[0].extra=true,
  p=>p.bundleManifest.files[0].path='../escape.mjs',
  p=>p.bundleManifest.files[0].sha256='f'.repeat(64),
  p=>delete p.receiptPathAclSha256,
  p=>p.receiptPathAclSha256='not-a-sha256'
 ]){const changed=structuredClone(policy);mutate(changed);assert.equal(verifyIndependentCasBundleBeforeImport(changed,io),false);}
 const drift=new Map(files);drift.set(path.join(root,independentCasBundleFiles[0]),Buffer.from('tampered'));
 const changedIo={...io,readFileSync(p){return drift.get(p)??io.readFileSync(p);},lstatSync(p){const bytes=drift.get(p);if(bytes)return {isDirectory:()=>false,isFile:()=>true,isSymbolicLink:()=>false,nlink:1,size:bytes.length,mtimeMs:1,ino:1};return io.lstatSync(p);}};
 assert.equal(verifyIndependentCasBundleBeforeImport(policy,changedIo),false);
});

test('B handoff intake accepts exact technical spec without an Owner approval flag',()=>{const v=validIntent();v.approval.approved=false;assert.equal(admit(v).targetSha,fixedSha);delete v.approval.approved;assert.equal(admit(v).requestId,requestId);});

 test('handoff queue ignores only proven terminal attempts',async()=>{
 const items=[{number:1},{number:2},{number:3}];
 assert.equal(await selectHandoffIntent(items,n=>['','PASS','SOURCE_STAGING_FAILED','NEW'][n]),3);
 assert.equal(await selectHandoffIntent(items,()=> 'PASS'),null);
 for(const state of ['RUNNING','STATE_UNKNOWN','RECOVERY_REQUIRED','UNVERIFIED'])
  await assert.rejects(()=>selectHandoffIntent(items,n=>n===1?state:'NEW'),/HANDOFF_QUEUE_UNVERIFIED/);
 await assert.rejects(()=>selectHandoffIntent(items,()=> 'NEW'),/HANDOFF_MULTIPLE_OR_INVALID_INTENTS/);
 await assert.rejects(()=>selectHandoffIntent([{number:1},{number:1}],()=> 'PASS'),/HANDOFF_QUEUE_UNVERIFIED/);
 await assert.rejects(()=>selectHandoffIntent(Array.from({length:17},(_,i)=>({number:i+1})),()=> 'PASS'),/HANDOFF_QUEUE_UNVERIFIED/);
 });

test('handoff GitHub I/O yields to independent timers and retains limits',async()=>{
 let callback,options;
 const pending=handoffGhRead(['issue','list'],(_exe,_args,opts,done)=>{options=opts;callback=done;});
 let tick=false;await new Promise(resolve=>setImmediate(()=>{tick=true;resolve();}));
 assert.equal(tick,true);assert.equal(options.timeout,30000);assert.equal(options.maxBuffer,1000000);
 callback(null,'[]');assert.equal(await pending,'[]');
 await assert.rejects(handoffGhRead([],(_e,_a,_o,done)=>done(Error('offline'))),/offline/);
});

 
import {decideObserverRecovery} from '../tools/runner-watchdog.mjs';
test('Observer gap candidate is scoped, read-only and independent of PC locks',()=>{
 const now=Date.parse('2026-12-10T09:10:00Z');
 const input={now,workflow:{id:420165650,path:'.github/workflows/agent-handoff-proactive-diagnostics.yml',state:'active'},
  inventory:{complete:true,observedAt:now,coveredSince:now-3600000,runs:[]},
  claim:{verified:true,state:'CLEAR'}};
 const decide=overrides=>decideObserverRecovery({...input,...overrides});
 const candidate=decide({});
 assert.deepEqual(candidate,{action:'CANDIDATE_ONLY',reason:'SCHEDULE_GAP',slot:Date.parse('2026-12-10T08:39:00Z')});
 assert.deepEqual(decide({controllerLocked:true,writerLocked:true,runnerBusy:true}),candidate);
 for(const state of ['PENDING','UNKNOWN','COMPLETE'])assert.equal(decide({claim:{verified:true,state}}).reason,'RECOVERY_ALREADY_RECORDED');
 assert.equal(decide({claim:{verified:false,state:'CLEAR'}}).reason,'CLAIM_UNVERIFIED');
 assert.equal(decide({workflow:{...input.workflow,state:'disabled_manually'}}).reason,'WORKFLOW_INACTIVE');
 assert.equal(decide({workflow:{...input.workflow,id:1}}).reason,'WORKFLOW_IDENTITY_UNVERIFIED');
 for(const inventory of [{...input.inventory,complete:false},{...input.inventory,observedAt:now-60001},{...input.inventory,coveredSince:now}])
  assert.equal(decide({inventory}).reason,'INVENTORY_UNVERIFIED');
 const run={id:123,workflow_id:420165650,head_branch:'main',created_at:new Date(now-120000).toISOString(),event:'schedule',status:'completed',conclusion:'failure'};
 assert.equal(decide({inventory:{...input.inventory,runs:[run]}}).reason,'RUN_ALREADY_OBSERVED');
 assert.equal(decide({inventory:{...input.inventory,runs:[{...run,status:'queued'}]}}).reason,'ACTIVE_OR_UNKNOWN_RUN');
 assert.equal(decide({inventory:{...input.inventory,runs:[{...run,workflow_id:1}]}}).reason,'INVENTORY_UNVERIFIED');
 assert.equal(decide({inventory:{...input.inventory,runs:[{...run,event:'issues'}]}}).action,'CANDIDATE_ONLY');
});

import {createObserverRecoveryJournal,recoverObserverOnce} from '../tools/runner-watchdog.mjs';
test('Observer durable intent prevents a replay after ambiguous POST and restart',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-observer-recovery-'));
 try{
  const now=Date.parse('2026-12-10T09:10:00Z');
  const snapshot={now,workflow:{id:420165650,path:'.github/workflows/agent-handoff-proactive-diagnostics.yml',state:'active'},inventory:{complete:true,observedAt:now,coveredSince:now-3600000,runs:[]},claim:{verified:true,state:'CLEAR'}};
  const auth={verified:true,actionsWrite:true,ownerId:327938088,ownerLogin:'ansqhd5774-Choi',repositoryId:1442936296};
  let calls=0;
  const io={authorization:async()=>auth,readSnapshot:async()=>snapshot,dispatch:async()=>{calls++;throw Error('timeout');}};
  assert.equal((await recoverObserverOnce({snapshot,journal:createObserverRecoveryJournal(root),io})).status,'OUTCOME_UNKNOWN');
  const next={...snapshot,now:now+3600000,inventory:{...snapshot.inventory,observedAt:now+3600000}};
  assert.equal((await recoverObserverOnce({snapshot:next,journal:createObserverRecoveryJournal(root),io})).code,'OBSERVER_NO_REPLAY');
  assert.equal(calls,1);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('Observer accepted run is reconciled by exact ID and terminal receipt',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-observer-recovery-'));
 try{
  const now=Date.parse('2026-12-10T09:10:00Z');
  const snapshot={now,workflow:{id:420165650,path:'.github/workflows/agent-handoff-proactive-diagnostics.yml',state:'active'},inventory:{complete:true,observedAt:now,coveredSince:now-3600000,runs:[]},claim:{verified:true,state:'CLEAR'}};
  const auth={verified:true,actionsWrite:true,ownerId:327938088,ownerLogin:'ansqhd5774-Choi',repositoryId:1442936296};
  let calls=0,run={id:123,workflow_id:420165650,head_branch:'main',event:'workflow_dispatch',actor:{id:327938088,login:'ansqhd5774-Choi'},status:'in_progress',created_at:new Date(now).toISOString()};
  const io={authorization:async()=>auth,readSnapshot:async()=>snapshot,dispatch:async v=>{assert.equal(v.workflowId,420165650);assert.equal(v.ref,'main');assert.match(v.requestId,/^[a-f0-9-]{36}$/);calls++;return {workflow_run_id:123};},readRun:async id=>{assert.equal(id,123);return run;}};
  const execute=(override={})=>recoverObserverOnce({snapshot,journal:createObserverRecoveryJournal(root),io:{...io,...override}});
  assert.equal((await execute({authorization:async()=>({...auth,actionsWrite:false})})).code,'OBSERVER_AUTH_UNVERIFIED');
  assert.equal((await execute()).status,'ACCEPTED');
  assert.equal((await execute()).status,'PENDING');
  run={...run,status:'completed',conclusion:'failure',id:124};
  assert.equal((await execute()).status,'PENDING');
  run={...run,id:123};
  assert.deepEqual(await execute(),{status:'TERMINAL',runId:123,conclusion:'failure'});
  assert.equal((await execute()).code,'OBSERVER_ALREADY_CLAIMED');
  assert.equal(calls,1);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

import {matchObserverRecoveryRun} from '../tools/runner-watchdog.mjs';
test('Observer lost ACK is reconciled only by exact unique dispatch correlation',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-observer-recovery-'));
 try{
  const now=Date.parse('2026-12-10T09:10:00Z');
  const journal=createObserverRecoveryJournal(root);
  const intent=journal.claim(now-1800000,now);
  const run={id:432,workflow_id:420165650,head_branch:'main',event:'workflow_dispatch',
    actor:{id:327938088,login:'ansqhd5774-Choi'},created_at:new Date(now).toISOString(),
    display_title:'ZGMINI Observer recovery '+intent.requestId,status:'completed',conclusion:'success'};
  const inventory={complete:true,runs:[run]};
  assert.equal(matchObserverRecoveryRun(intent,inventory).id,432);
  for(const bad of [{complete:false,runs:[run]},{complete:true,runs:[run,{...run,id:433}]},
    {complete:true,runs:[{...run,display_title:'ordinary dispatch'}]},
    {complete:true,runs:[{...run,actor:{id:1,login:'other'}}]}])
   assert.equal(matchObserverRecoveryRun(intent,bad),null);
  let dispatches=0;
  const io={readRecoveryRuns:async()=>inventory,readRun:async id=>{assert.equal(id,432);return run;},dispatch:async()=>{dispatches++;}};
  assert.deepEqual(await recoverObserverOnce({journal,io}),{status:'TERMINAL',runId:432,conclusion:'success'});
  assert.equal(dispatches,0);assert.equal(journal.read(),null);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('Observer workflow correlation input preserves original admission and concurrency',()=>{
 const flow=fs.readFileSync(new URL('../.github/workflows/agent-handoff-proactive-diagnostics.yml',import.meta.url),'utf8');
 assert.match(flow,/recovery_request_id:/);
 assert.match(flow,/ZGMINI Observer recovery \{0\}/);
 assert.match(flow,/group: zgmini-proactive-diagnostics-ledger/);
 assert.match(flow,/github\.actor_id == 327938088/);
 assert.match(flow,/cron: '9,24,39,54 \* \* \* \*'/);
});

import {createObserverGithubIo} from '../tools/runner-watchdog.mjs';
test('Observer GitHub CLI adapter pins repository, owner, workflow and API method',async()=>{
 const now=Date.parse('2026-12-10T09:10:00Z'),calls=[];
 const uuid='12345678-1234-4234-8234-123456789abc';
 const run=async a=>{
  calls.push(a);
  const ep=a[a.indexOf('--method')+2]==='--include'?a[a.indexOf('--method')+3]:a[a.indexOf('--method')+2];
  if(ep==='user')return 'HTTP/2 200 OK\r\nX-OAuth-Scopes: repo, read:org\r\n\r\n'+JSON.stringify({id:327938088,login:'ansqhd5774-Choi'});
  if(ep==='repos/ansqhd5774-Choi/zgmini-pc-control')return JSON.stringify({id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',owner:{id:327938088,login:'ansqhd5774-Choi'},default_branch:'main',permissions:{push:true}});
  if(ep.endsWith('/workflows/420165650'))return JSON.stringify({id:420165650,path:'.github/workflows/agent-handoff-proactive-diagnostics.yml',state:'active'});
  if(ep.includes('/runs?'))return JSON.stringify({total_count:0,workflow_runs:[]});
  if(ep.endsWith('/dispatches'))return JSON.stringify({workflow_run_id:432});
  throw Error('unexpected endpoint');
 };
 const io=createObserverGithubIo({run,clock:()=>now,journal:{read:()=>null}});
 assert.equal((await io.authorization()).actionsWrite,true);
 assert.equal((await io.readSnapshot()).inventory.complete,true);
 await assert.rejects(()=>io.dispatch({workflowId:1,ref:'main',requestId:uuid}),/INPUT_INVALID/);
 assert.deepEqual(await io.prepareDispatch(),{ready:true});
 assert.equal((await io.dispatch({workflowId:420165650,ref:'main',requestId:uuid})).workflow_run_id,432);
 await assert.rejects(()=>io.dispatch({workflowId:420165650,ref:'main',requestId:uuid}),/PREFLIGHT_EXPIRED/);
 const posts=calls.filter(a=>a.includes('POST'));assert.equal(posts.length,1);
 assert.ok(posts[0].includes('repos/ansqhd5774-Choi/zgmini-pc-control/actions/workflows/420165650/dispatches'));
 assert.ok(posts[0].includes('inputs[recovery_request_id]='+uuid));
 assert.ok(calls.every(a=>a.includes('github.com')&&a.includes('X-GitHub-Api-Version: 2026-03-10')));
 const denied=createObserverGithubIo({run:async()=> 'HTTP/2 200 OK\r\nX-OAuth-Scopes: read:org\r\n\r\n'+JSON.stringify({id:327938088,login:'ansqhd5774-Choi'})});
 assert.equal((await denied.authorization()).verified,false);
});

test('Observer preflight failure and changed last snapshot do not create a durable intent',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-observer-recovery-'));
 try{
  const now=Date.parse('2026-12-10T09:10:00Z'),journal=createObserverRecoveryJournal(root);
  const snapshot={now,workflow:{id:420165650,path:'.github/workflows/agent-handoff-proactive-diagnostics.yml',state:'active'},inventory:{complete:true,observedAt:now,coveredSince:now-3600000,runs:[]},claim:{verified:true,state:'CLEAR'}};
  const auth={verified:true,actionsWrite:true,ownerId:327938088,ownerLogin:'ansqhd5774-Choi',repositoryId:1442936296};
  let posts=0,reads=0;
  const io={authorization:async()=>auth,readSnapshot:async()=>snapshot,prepareDispatch:async()=>({ready:false,code:'OBSERVER_ACTIVE_OR_UNKNOWN'}),dispatch:async()=>{posts++;return {workflow_run_id:99};}};
  assert.equal((await recoverObserverOnce({snapshot,journal,io})).code,'OBSERVER_ACTIVE_OR_UNKNOWN');
  assert.equal(journal.read(),null);
  io.prepareDispatch=async()=>({ready:true});
  io.readSnapshot=async()=>++reads===1?snapshot:{...snapshot,inventory:{...snapshot.inventory,complete:false}};
  assert.equal((await recoverObserverOnce({snapshot,journal,io})).code,'OBSERVER_SNAPSHOT_CHANGED');
  assert.equal(journal.read(),null);assert.equal(posts,0);
  io.readSnapshot=async()=>snapshot;
  assert.equal((await recoverObserverOnce({snapshot,journal,io})).status,'ACCEPTED');
  assert.equal(posts,1);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('Observer expired preparation retires only a provably unsent intent',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-observer-recovery-'));
 try{
  const now=Date.parse('2026-12-10T09:10:00Z'),journal=createObserverRecoveryJournal(root);
  const snapshot={now,workflow:{id:420165650,path:'.github/workflows/agent-handoff-proactive-diagnostics.yml',state:'active'},inventory:{complete:true,observedAt:now,coveredSince:now-3600000,runs:[]},claim:{verified:true,state:'CLEAR'}};
  const auth={verified:true,actionsWrite:true,ownerId:327938088,ownerLogin:'ansqhd5774-Choi',repositoryId:1442936296};
  let clock=now,posts=0;
  const cli=createObserverGithubIo({clock:()=>clock,journal,run:async a=>{if(a.includes('POST'))posts++;throw Error('unexpected');}});
  const io={authorization:async()=>auth,readSnapshot:async()=>snapshot,prepareDispatch:async()=>({ready:true}),dispatch:cli.dispatch};
  assert.equal((await recoverObserverOnce({snapshot,journal,io})).code,'OBSERVER_PREFLIGHT_EXPIRED');
  assert.equal(journal.read(),null);assert.equal(posts,0);
  assert.equal(fs.readdirSync(root).filter(f=>f.startsWith('observer-recovery-not-sent-')).length,1);
  io.dispatch=async()=>{throw Error('OBSERVER_PREFLIGHT_EXPIRED');};
  assert.equal((await recoverObserverOnce({snapshot,journal,io})).code,'OBSERVER_NO_REPLAY');
  assert.notEqual(journal.read(),null);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('Observer poll integration is separately scoped and reuses existing timer',()=>{
 const source=fs.readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');
 assert.match(source,/installed\.observerRecovery\?\.enabled!==true/);
 assert.match(source,/observerPolling=true/);
 assert.match(source,/finally\{observerPolling=false;\}/);
 assert.match(source,/void pollIndependentInstalledRecovery\(\);void pollObserver\(\);/);
 const rotation=source.slice(source.indexOf('function rotateRecoveryWatchdog()'),source.indexOf('ensureRecoveryLane();setInterval(ensureRecoveryLane'));
 assert.doesNotMatch(rotation,/observerPolling/);
});

// #6737: observation cannot fabricate an empty queue or successful receipt.
test('handoff current polling: complete empty inventory is idle; malformed or capped is unknown',()=>{
 const idle={status:'IDLE',code:'HANDOFF_NO_REQUEST'};
 assert.deepEqual(handoffPollEmptyStatus([]),idle);
 assert.deepEqual(handoffPollEmptyStatus([{number:1,title:'pc-job'}]),idle);
 for(const items of [null,[null],[{number:0,title:'pc-job'}],[{number:1}],[{number:1,title:'pc-maintenance-handoff'}],
  [{number:1,title:'a'},{number:1,title:'b'}],Array.from({length:1000},(_,i)=>({number:i+1,title:'pc-job'}))])
  assert.equal(handoffPollEmptyStatus(items).status,'UNKNOWN');
});
test('handoff current polling: terminal receipt success, blocked, unknown stay distinct',()=>{
 assert.equal(handoffPollReceiptStatus({status:'PASS',code:'STOPPED_RECEIVER_HANDOFF_AND_WINDOWS_ORIGIN_VERIFIED'}).status,'PROCESSED');
 for(const state of ['BLOCKED','RECOVERY_REQUIRED','AUTOMATION_BLOCKED'])
  assert.equal(handoffPollReceiptStatus({status:state,code:'HANDOFF_TEST_FAILURE'}).status,'BLOCKED');
 for(const state of ['STATE_UNKNOWN','RUNNING',null])
  assert.equal(handoffPollReceiptStatus({status:state,code:'HANDOFF_TEST_UNKNOWN'}).status,'UNKNOWN');
});
