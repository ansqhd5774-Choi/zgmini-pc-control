import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {planIntakeRecovery,commitIntakeRecovery,REQUEST,REQUEST1745,plan1745IntakeRecovery} from '../tools/controller-intake-recovery.mjs';
const body={operation:'theme-platform-shadow-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',
 sourceBranch:'main',sourceSha:'a'.repeat(40),requestId:'pc-original'};
function fixture(){
 const receipt=b=>({schema:'ZGMINI_PC_RESULT_V1',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
  requestId:b.requestId,operation:b.operation,sourceRepository:b.sourceRepository,sourceBranch:b.sourceBranch,
  requestedSourceSha:b.sourceSha,protectedStateUnchanged:true,providerCalls:0,operationalWrites:0,d1Writes:0,
  status:'PASS',startedAt:'2026-11-16T01:32:44.000Z',finishedAt:'2026-11-16T01:33:00.000Z'});
 const replacement={...body,requestId:'pc-replacement'};
 return {ledger:{requestId:REQUEST,issueNumber:1501,status:'RECOVERY_REQUIRED',firstFail:'RECONNECTED',
  failureOperation:'resumeIntake',targetSha:'b'.repeat(40)},identityVerified:true,ownerAlive:false,
  status:{runtimeState:'HEALTHY',maintenanceState:'HEALTHY',workflowState:'active',actualControllerSha:'b'.repeat(40),
   installLock:{held:true,recoveryRequired:true},observedAt:'2026-11-16T13:00:00Z'},
  backlog:{schema:'ZGMINI_PC_BACKLOG_V1',requestId:REQUEST,pausedAt:'2026-11-16T00:46:38Z',resumedAt:null,
   windows:[{pausedAt:'2026-11-16T00:46:38Z',resumedAt:null}],replays:{}},
  protectedTasksSame:true,searchComplete:true,candidates:[1508,1503],original1503:{...body},replacement1517:replacement,
  original1508:{...body},receipt1508:receipt(body),receipt1517:{...receipt(replacement),status:'BLOCKED'},
  botReceipt1508:true,botReceipt1517:true,resultPairsVerified:true};
}
test('reconciles equivalent BLOCKED execution without converting it into functional PASS or replay',()=>{
 const f=fixture(),before=structuredClone(f),r=planIntakeRecovery(f);
 assert.deepEqual(f,before);assert.equal(r.summary.replacementFunctionalStatus,'BLOCKED');
 assert.equal(r.summary.replayedRequests,0);assert.equal(r.summary.controllerChanged,false);
 assert.equal(r.summary.workflowChanged,false);assert.equal(r.backlog.resumeEvidence.exactEnableTimeKnown,false);
 assert.equal(r.backlog.replays['1503'].status,'SKIPPED_EQUIVALENT_EXECUTION');
});
const rejected={
 wrongRequest:f=>f.ledger.requestId='pc-other',wrongIssue:f=>f.ledger.issueNumber=1499,
 wrongPhase:f=>f.ledger.firstFail='SWITCHED',postcheckPending:f=>f.ledger.postIssueNumber=1700,
 liveOwner:f=>f.ownerAlive=true,unknownOwner:f=>f.ownerAlive=null,identity:f=>f.identityVerified=false,
 runtime:f=>f.status.runtimeState='UNVERIFIED',maintainer:f=>f.status.maintenanceState='UNVERIFIED',
 inactiveWorkflow:f=>f.status.workflowState='disabled_manually',wrongTarget:f=>f.status.actualControllerSha='c'.repeat(40),
 noLock:f=>f.status.installLock.held=false,closedWindow:f=>f.backlog.windows[0].resumedAt='2026-11-16T01:00:00Z',
 priorReplay:f=>f.backlog.replays['1503']={status:'POSTING'},taskDrift:f=>f.protectedTasksSame=false,
 incompleteSearch:f=>f.searchComplete=false,extraCandidate:f=>f.candidates.push(1504),missingCandidate:f=>f.candidates=[1508],
 replacementSource:f=>f.replacement1517.sourceSha='c'.repeat(40),replacementOperation:f=>f.replacement1517.operation='other',
 receiptRequest:f=>f.receipt1517.requestId='pc-other',receiptSource:f=>f.receipt1517.requestedSourceSha='c'.repeat(40),
 receiptUnfinished:f=>f.receipt1517.finishedAt=null,receiptRunning:f=>f.receipt1517.status='RUNNING',
 providerCall:f=>f.receipt1517.providerCalls=1,operationalWrite:f=>f.receipt1517.operationalWrites=1,
 d1Write:f=>f.receipt1517.d1Writes=1,protection:f=>f.receipt1517.protectedStateUnchanged=false,
 botReceipt:f=>f.botReceipt1517=false,missingPair:f=>f.resultPairsVerified=false,
 resumeEvidenceFailed:f=>f.receipt1508.status='BLOCKED',badTime:f=>f.receipt1508.startedAt='bad',
 beforePause:f=>f.receipt1508.startedAt='2026-11-15T00:00:00Z',
};
for(const [name,mutate] of Object.entries(rejected))test('refuses '+name,()=>{
 const f=fixture();mutate(f);assert.throws(()=>planIntakeRecovery(f));
});
function transaction(){
 const rootDir=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-intake-test-'));
 fs.mkdirSync(path.join(rootDir,'leases/controller-install'),{recursive:true});
 const files={ledger:path.join(rootDir,'ledger.json'),owner:path.join(rootDir,'leases/controller-install/owner.json'),
  marker:path.join(rootDir,'leases/controller-install/RECOVERY_REQUIRED.json'),
  host:path.join(rootDir,'host.json'),baseline:path.join(rootDir,'baseline.json'),backlog:path.join(rootDir,'backlog.json')};
 const bytes=Object.fromEntries(Object.entries(files).map(([k,p])=>{
  const b=Buffer.from(JSON.stringify({kind:k}));fs.writeFileSync(p,b);return [k,b];
 }));
 const e={files,bytes,hashes:{fixture:'unchanged'},ownerPid:123,
  backlog:{reconciled:true},summary:{originalLedgerPreserved:true,replayedRequests:0}};
 return {rootDir,e,proposal:{},sourceSha:'a'.repeat(40),freshEvidence:()=>e,verifyFinal:()=>{},isAlive:()=>false};
}
test('transaction preserves original journal and backlog bytes and archives the complete lease',()=>{
 const f=transaction();try{
  const r=commitIntakeRecovery(f);
  assert.equal(r.status,'INTAKE_RECOVERED_EXISTING_CONTROLLER_PRESERVED');
  assert.equal(fs.existsSync(path.join(f.rootDir,'leases/controller-install')),false);
  assert.equal(fs.existsSync(path.join(f.rootDir,'leases/controller-recovery')),false);
  assert.deepEqual(fs.readFileSync(f.e.files.ledger),f.e.bytes.ledger);
  assert.deepEqual(fs.readFileSync(path.join(f.rootDir,'recovery',r.archiveName,'owner.json')),f.e.bytes.owner);
  const backup=fs.readdirSync(path.join(f.rootDir,'recovery')).find(x=>x.endsWith('.original-backlog.json'));
  assert.deepEqual(fs.readFileSync(path.join(f.rootDir,'recovery',backup)),f.e.bytes.backlog);
 }finally{fs.rmSync(f.rootDir,{recursive:true,force:true});}
});
test('fresh evidence change refuses all bookkeeping changes and releases only own claim',()=>{
 const f=transaction();try{
  f.freshEvidence=()=>({hashes:{changed:true}});
  assert.throws(()=>commitIntakeRecovery(f),{code:'INTAKE_EVIDENCE_CHANGED'});
  assert.deepEqual(fs.readFileSync(f.e.files.backlog),f.e.bytes.backlog);
  assert.ok(fs.existsSync(path.join(f.rootDir,'leases/controller-install')));
  assert.equal(fs.existsSync(path.join(f.rootDir,'leases/controller-recovery')),false);
 }finally{fs.rmSync(f.rootDir,{recursive:true,force:true});}
});
test('uncertain final check retains original lease, reservation and PREPARED evidence without rollback',()=>{
 const f=transaction();try{
  f.verifyFinal=()=>{throw Object.assign(Error(),{code:'FIXTURE_RUNTIME_DRIFT'});};
  assert.throws(()=>commitIntakeRecovery(f),{code:'FIXTURE_RUNTIME_DRIFT'});
  assert.ok(fs.existsSync(path.join(f.rootDir,'leases/controller-install')));
  assert.ok(fs.existsSync(path.join(f.rootDir,'leases/controller-recovery')));
  assert.deepEqual(fs.readFileSync(f.e.files.ledger),f.e.bytes.ledger);
  assert.throws(()=>commitIntakeRecovery(f),{code:'EEXIST'});
 }finally{fs.rmSync(f.rootDir,{recursive:true,force:true});}
});
test('identity drift after backlog write cannot archive a different owner',()=>{
 const f=transaction();try{
  f.verifyFinal=()=>fs.writeFileSync(f.e.files.owner,'{}');
  assert.throws(()=>commitIntakeRecovery(f),{code:'INTAKE_FINAL_IDENTITY_DRIFT'});
  assert.ok(fs.existsSync(path.join(f.rootDir,'leases/controller-install')));
 }finally{fs.rmSync(f.rootDir,{recursive:true,force:true});}
});

function fixture1745(){
 const e=fixture();e.ledger={...e.ledger,requestId:REQUEST1745,issueNumber:1745,
 targetSha:'e3a495c97d6b40d6d4eea2ff4f586bef46216eb7'};
 e.status.actualControllerSha=e.ledger.targetSha;
 e.backlog={schema:'ZGMINI_PC_BACKLOG_V1',requestId:REQUEST1745,pausedAt:'2026-11-16T13:24:40.774Z',resumedAt:null,
 windows:[{pausedAt:'2026-11-16T13:24:40.774Z',resumedAt:null}],replays:{}};
 e.candidates=[1747];e.original1747={...body,operation:'core-status'};
 e.receipt1747={...e.receipt1508,operation:'core-status',code:'CORE_READONLY_DIAGNOSIS',firstFail:null,
 actualExecutionSha:e.ledger.targetSha,controlSourceSha:e.ledger.targetSha,
 startedAt:'2026-11-16T13:30:32.296Z',finishedAt:'2026-11-16T13:30:37.553Z'};
 e.botReceipt1747=true;return e;
}
test('#1745 reconciles the single already executed request without replay or changing installed Controller',()=>{
 const e=fixture1745(),before=structuredClone(e),r=plan1745IntakeRecovery(e);
 assert.deepEqual(e,before);assert.equal(r.summary.requestId,REQUEST1745);
 assert.equal(r.summary.replayedRequests,0);assert.equal(r.summary.controllerChanged,false);
 assert.deepEqual(Object.keys(r.backlog.replays),['1747']);
 assert.equal(r.backlog.resumeEvidence.exactEnableTimeKnown,false);
});
const rejected1745={
 request:e=>e.ledger.requestId=REQUEST,issue:e=>e.ledger.issueNumber=1501,
 phase:e=>e.ledger.firstFail='SWITCHED',postcheck:e=>e.ledger.postIssueNumber=1788,
 alive:e=>e.ownerAlive=true,unknownOwner:e=>e.ownerAlive=null,identity:e=>e.identityVerified=false,
 runtime:e=>e.status.runtimeState='UNVERIFIED',receiver:e=>e.status.maintenanceState='UNVERIFIED',
 workflow:e=>e.status.workflowState='disabled_manually',target:e=>e.ledger.targetSha='b'.repeat(40),
 unlocked:e=>e.status.installLock.held=false,marker:e=>e.status.installLock.recoveryRequired=false,
 requestBacklog:e=>e.backlog.requestId=REQUEST,window:e=>e.backlog.windows[0].pausedAt='2026-11-16T13:25:00Z',
 topWindow:e=>e.backlog.resumedAt=e.receipt1747.startedAt,priorReplay:e=>e.backlog.replays.x={},
 protection:e=>e.protectedTasksSame=false,truncated:e=>e.searchComplete=false,
 extra:e=>e.candidates.push(1748),missing:e=>e.candidates=[],
 receiptId:e=>e.receipt1747.requestId='other',operation:e=>e.original1747.operation='other',
 source:e=>e.receipt1747.requestedSourceSha='c'.repeat(40),execution:e=>e.receipt1747.actualExecutionSha='c'.repeat(40),
 writes:e=>e.receipt1747.operationalWrites=1,provider:e=>e.receipt1747.providerCalls=1,d1:e=>e.receipt1747.d1Writes=1,
 blocked:e=>e.receipt1747.status='BLOCKED',code:e=>e.receipt1747.code='OTHER',
 unprotected:e=>e.receipt1747.protectedStateUnchanged=false,bot:e=>e.botReceipt1747=false,
 pair:e=>e.resultPairsVerified=false,finished:e=>e.receipt1747.finishedAt='bad',
 time:e=>e.receipt1747.startedAt='2026-11-16T13:00:00Z',reverse:e=>e.receipt1747.finishedAt='2026-11-16T13:29:00Z'
};
for(const [name,mutate] of Object.entries(rejected1745))test('#1745 rejects '+name,()=>{
 const e=fixture1745();mutate(e);assert.throws(()=>plan1745IntakeRecovery(e));
});
test('#1745 transaction archives under its own request and preserves original lease bytes',()=>{
 const f=transaction();try{
 f.e.summary.requestId=REQUEST1745;const r=commitIntakeRecovery(f);
 assert.ok(r.archiveName.startsWith(REQUEST1745+'-intake-'));
 assert.deepEqual(fs.readFileSync(path.join(f.rootDir,'recovery',r.archiveName,'owner.json')),f.e.bytes.owner);
 assert.deepEqual(fs.readFileSync(f.e.files.ledger),f.e.bytes.ledger);
 }finally{fs.rmSync(f.rootDir,{recursive:true,force:true});}
});


import {REQUEST5667,plan5667PreSwitchIntakeRecovery,coordinate5667PreSwitchIntakeRecovery} from '../tools/controller-intake-recovery.mjs';
function preSwitchFixture(){
 const previous='f26d3c07ee4db79270659e4b048592904bbf6537',target='c98646d1cf7c26993058a386d9ce7a7d69136ac2',pausedAt='2026-12-03T20:11:14.937Z';
 const cas=Object.fromEntries(['ledger','owner','marker','backlog','host','snapshot','historicalProtection','writerProof','currentProtection','originalApproval'].map((k,i)=>[k,i.toString(16).repeat(64)]));
 const evidence={ledger:{requestId:REQUEST5667,issueNumber:5667,status:'RECOVERY_REQUIRED',phase:'RECOVERY_REQUIRED',firstFail:'DRAINED',failureOperation:'backup',code:'PROTECTED_STATE_DRIFT',installedShaBefore:previous,targetSha:target,intakePaused:true,workflowEnabled:false},
  identityVerified:true,ownerMarkerCorrelated:true,ownerAlive:false,originalBaselineMissing:true,originalBaselineReconstructed:false,
  status:{localControllerState:'HEALTHY',runnerRegistryState:'ALL_SIX_ONLINE',maintenanceState:'HEALTHY',workflowState:'disabled_manually',actualControllerSha:previous,installLock:{held:true,recoveryRequired:true}},
  currentControllerBytesVerified:true,backupControllerBytesVerified:true,previousHostBytesEqual:true,noOtherRecoveryClaim:true,
  historicalIssue:5620,historicalProofVerified:true,historicalOtherProtectionEqual:true,writerChainVerified:true,writerIssues:[5635,5651,5654,5666],writerFinalized:true,currentWriterSourcePairVerified:true,currentProtectionVerified:true,
  backlog:{schema:'ZGMINI_PC_BACKLOG_V1',requestId:REQUEST5667,pausedAt,resumedAt:null,windows:[{pausedAt,resumedAt:null}],replays:{}},cas};
 const events=[];
 const approval={schema:'ZGMINI_PC_PRE_SWITCH_INTAKE_APPROVAL_V1',approved:true,requestId:REQUEST5667,actualControllerSha:previous,rejectedTargetSha:target,cas:{...cas}};
 const ports={observe:async()=>structuredClone(evidence),authorize:async()=>approval,acquire:async()=>events.push('acquire'),persistPrepared:async()=>events.push('prepared'),resumeIntake:async()=>events.push('resume'),verifyResumed:async()=>true,reconcileBacklog:async()=>events.push('reconcile'),verifyFinal:async()=>true,archiveLease:async()=>{events.push('archive');return {leaseArchived:true,originalLedgerPreserved:true,ownerMarkerBytesVerified:true};},persistComplete:async()=>events.push('complete'),release:async({retain})=>events.push(retain?'retain':'release')};
 return {evidence,approval,events,ports};
}
test('pre-switch contract preserves rejected target and missing original baseline',()=>{
 const {evidence}=preSwitchFixture(),before=structuredClone(evidence),p=plan5667PreSwitchIntakeRecovery(evidence);
 assert.deepEqual(evidence,before);assert.equal(p.originalBaselineReconstructed,false);assert.equal(p.executionAuthorized,false);
 assert.notEqual(p.actualControllerSha,p.rejectedTargetSha);
});
for(const [name,mutate] of Object.entries({
 wrongPhase:e=>e.ledger.firstFail='SWITCHED',liveOwner:e=>e.ownerAlive=true,wrongController:e=>e.status.actualControllerSha=e.ledger.targetSha,
 changedHost:e=>e.previousHostBytesEqual=false,missingBackup:e=>e.backupControllerBytesVerified=false,
 missingHistorical:e=>e.historicalProofVerified=false,partialWriterChain:e=>e.writerIssues.pop(),writerSourceDrift:e=>e.currentWriterSourcePairVerified=false,
 fabricatedBaseline:e=>e.originalBaselineReconstructed=true,uncertainProtection:e=>e.currentProtectionVerified=false,
 activeWorkflow:e=>e.status.workflowState='active',priorReplay:e=>e.backlog.replays['5668']={status:'POSTING'},missingCas:e=>delete e.cas.host
}))test('pre-switch refuses '+name,()=>{const {evidence}=preSwitchFixture();mutate(evidence);assert.throws(()=>plan5667PreSwitchIntakeRecovery(evidence));});
test('pre-switch coordinator verifies and journals before resume, reconciles before archive',async()=>{
 const {ports,events}=preSwitchFixture(),r=await coordinate5667PreSwitchIntakeRecovery(ports);
 assert.deepEqual(events,['acquire','prepared','resume','reconcile','archive','complete','release']);
 assert.equal(r.originalLedgerPreserved,true);assert.equal(r.originalRequestRetried,false);assert.equal(r.leaseArchived,true);
});
test('pre-switch stale CAS refuses without intake effect',async()=>{
 const {ports,events,evidence}=preSwitchFixture();ports.observe=async opts=>{const x=structuredClone(evidence);if(opts?.claimed)x.cas.host='f'.repeat(64);return x;};
 await assert.rejects(coordinate5667PreSwitchIntakeRecovery(ports),{code:'PRE_SWITCH_EVIDENCE_CHANGED'});
 assert.deepEqual(events,['acquire','release']);
});
test('pre-switch unapproved CAS refuses before claim',async()=>{
 const {ports,events,approval}=preSwitchFixture();approval.cas.host='f'.repeat(64);
 await assert.rejects(coordinate5667PreSwitchIntakeRecovery(ports),{code:'PRE_SWITCH_APPROVAL_MISMATCH'});assert.deepEqual(events,[]);
});
for(const phase of ['resumeIntake','verifyResumed','reconcileBacklog','verifyFinal','archiveLease','persistComplete'])
 test('pre-switch uncertain '+phase+' retains evidence and never retries',async()=>{
  const {ports,events}=preSwitchFixture();ports[phase]=async()=>{events.push('failed-'+phase);throw Error('injected failure');};
  await assert.rejects(coordinate5667PreSwitchIntakeRecovery(ports));assert.equal(events.at(-1),'retain');assert.equal(events.filter(x=>x==='failed-'+phase).length,1);
 });


import {verify5667WriterChain} from '../tools/controller-intake-recovery.mjs';
import {createHash} from 'node:crypto';
const sha256=b=>createHash('sha256').update(b).digest('hex');
function writerChainFixture(){
 const pins=[
 [5635,'18320000-5631-4db6-9c31-202612040001','48027dcaab10c9a27f3f57412acb6aaa40e1ac13cef774bf1b022d47ed623fa7','757deb8299ca6ed367ca4e567896530146c66b79032b19989034635ede422303','e424aa5bedf307ae51904a017cb81f2d51bf5952','d1c838515f5204deb1ead27a8a095468e21e48ae',3],
 [5651,'b5644000-1884-4e1f-9a60-202612040002','14e55309aea16409ba74a6dc6eab41f3d732cc4e91b0297899e5712d16883b4a','310c4a2e92fd02863eb0e09702ffc3c0971f87043967ef9c6a061e6e1e5acd47','791472fbc942d420fb5d6ed4c6015e2b5703ab61','67434c62b48a8a2acccf135b3508489c713109ad',6],
 [5654,'18320000-5652-4db6-9c31-202612040001','f42e1e7383fcfbadfc71e672bccb0d53eff9223a2c990b51ff58202ca969cf25','6c015d0067795933e42e9c5090b7bc7702e546dfc2ec419f2ec91a3b90f8db25','f79b187d07d5a7c4ed7bf9d74a168c0cf189eaae','80160b8b44a3f175bc1786554d4c1ee6f443b1d8',1],
 [5666,'b5663000-1903-4e1f-9a60-202612040002','e52167986f1f724110b8808b2583ad6b6aa01cfa974f3920c7e45aad6c313812','310384cd0cb99d5b511486d6201fd6356f94688f9e978da162f1288ca5e757c8','067bb3b9e080b71e3790f2da807cc03bed5d59fc','34d507594c93385efb9409b474b5fddb038b23fb',5]];
 const files=new Map(),issues=new Map(),receipts=new Map(),repo='ansqhd5774-Choi/zgmini-pc-control';
 let head='a'.repeat(40),bytes=Buffer.from(JSON.stringify({source:head,keep:'fixture-only'},null,2)+'\n');
 const baselineDigest=sha256(bytes);
 for(let i=0;i<pins.length;i++){
  const [number,requestId,effect,manifest,target,candidate,count]=pins[i];
  issues.set(number,{number,state:'closed',user:{id:327938088,login:'ansqhd5774-Choi'},title:'pc-writer-source-install',
   body:JSON.stringify({schema:'ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1',operation:'pc-writer-source-install',controlRepository:repo,requestId,effectSha256:effect})});
  receipts.set(requestId,{schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,status:'SUCCEEDED',code:'WRITER_B_INSTALLED_VERIFIED',writerStatus:'WRITER_B_INSTALLED_VERIFIED',
   writerEffectSha256:effect,writerManifestSha256:manifest,writerSourceSha:target,writerCandidateSourceSha:candidate,writerFileCount:count});
  const put=(name,obj)=>files.set(name,Buffer.isBuffer(obj)?obj:Buffer.from(JSON.stringify(obj)));
  put('effect-'+effect+'.json',{schema:'ZGMINI_WRITER_SCOPED_EFFECT_CLAIM_V1',requestId,effectSha256:effect});
  put(requestId+'/preimage.json',{requestId,manifestSha256:manifest,head,originalConfigSha256:sha256(bytes)});
  put(requestId+'/provenance.json',{schema:'ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1',mode:'LOCAL_OVERLAY',localOnly:true,
   requestId,manifestSha:manifest,baseHead:head,preparedLocalSha:target,candidateSourceSha:candidate,localRef:'refs/heads/writer-b/'+requestId,changedPaths:Array.from({length:count},(_,j)=>'lib/'+j)});
  put(requestId+'/config.original.bin',bytes);
  const phases=['CLAIMED','BACKED_UP','STAGED','TASK_PAUSED','SOURCE_SWITCHED','CONFIG_SWITCHED','CORE_RESUMED','FINALIZED'];
  const at=j=>new Date(Date.UTC(2026,11,3,17+i,0,j)).toISOString();
  put(requestId+'/journal.jsonl',Buffer.from(phases.map((phase,j)=>JSON.stringify(j?{phase,at:at(j)}:{status:phase,at:at(j)})).join('\n')+'\n'));
  bytes=Buffer.from(bytes.toString().replace(head,target));head=target;
 }
 const readBytes=file=>{const key=file.replaceAll('\\','/').split('/writer-b-install-once/')[1];const value=files.get(key);if(!value)throw Error('missing');return value;};
 return {pins,files,issues,receipts,args:{baselineDigest,currentBytes:bytes,writerHead:head,readBytes,
  readIssue:n=>issues.get(n),readReceipt:id=>receipts.get(id),historicalAt:'2026-12-03T16:50:19.000Z',failureAt:'2026-12-03T20:12:00.153Z'}};
}
test('all four approved Writer effects bridge historical config digest to live source bytes',()=>{
 const f=writerChainFixture(),r=verify5667WriterChain(f.args);
 assert.equal(r.verified,true);assert.deepEqual(r.issues,[5635,5651,5654,5666]);assert.match(r.proofDigest,/^[a-f0-9]{64}$/);
 assert.ok(!JSON.stringify(r).includes('fixture-only'));
});
for(const [name,mutate] of Object.entries({
 historicalDigest:f=>f.args.baselineDigest='f'.repeat(64),
 liveHead:f=>f.args.writerHead='f'.repeat(40),
 currentBytes:f=>f.args.currentBytes=Buffer.from(f.args.currentBytes.toString().replace('fixture-only','changed')),
 missingReceipt:f=>f.receipts.delete(f.pins[1][1]),
 wrongOwner:f=>f.issues.get(5651).user.id=1,
 badManifest:f=>f.receipts.get(f.pins[2][1]).writerManifestSha256='f'.repeat(64),
 missingBefore:f=>f.files.delete(f.pins[1][1]+'/config.original.bin'),
 rollback:f=>{const k=f.pins[3][1]+'/journal.jsonl';f.files.set(k,Buffer.from(f.files.get(k).toString().replace('CORE_RESUMED','CONFIG_ROLLED_BACK')));}
}))test('Writer chain refuses '+name,()=>{const f=writerChainFixture();mutate(f);assert.throws(()=>verify5667WriterChain(f.args));});

test('post-resume reconciliation archives only an unchanged completed phase',async()=>{
 const {plan5667PostResumeReconciliation}=await import('../tools/controller-intake-recovery.mjs');
 const requestId='pc-update-18830000-5665-4cf1-9a31-202612040001',actualControllerSha='f26d3c07ee4db79270659e4b048592904bbf6537';
 const keys=['ledger','owner','marker','backlog','host','snapshot','historicalProtection','writerProof','currentProtection','originalApproval'];
 const prepared={schema:'ZGMINI_PC_PRE_SWITCH_INTAKE_PLAN_V1',requestId,actualControllerSha,originalBaselineMissing:true,originalBaselineReconstructed:false,cas:Object.fromEntries(keys.map(k=>[k,'a'.repeat(64)]))};
 const e={prepared,current:{cas:{...prepared.cas,backlog:'b'.repeat(64)},ownerAlive:false,status:{runtimeState:'HEALTHY',localControllerState:'HEALTHY',runnerRegistryState:'ALL_SIX_ONLINE',maintenanceState:'HEALTHY',workflowState:'active',actualControllerSha,installLock:{held:true,recoveryRequired:true}},backlog:{requestId,resumedAt:'2026-12-04T00:00:00Z',windows:[{resumedAt:'2026-12-04T00:00:00Z'}],replays:{one:{status:'DONE'}}}},reservationOwnerDead:true,writerLockMatches:true,effectMatches:true};
 const result=plan5667PostResumeReconciliation(e);assert.equal(result.workflowChanged,false);assert.equal(result.backlogReplayed,false);assert.equal(result.originalRequestRetried,false);
 for(const mutate of [x=>x.current.cas.host='c'.repeat(64),x=>x.current.status.workflowState='disabled_manually',x=>x.current.ownerAlive=true,x=>x.current.backlog.replays.one.status='POSTING',x=>x.reservationOwnerDead=false,x=>x.writerLockMatches=false,x=>x.effectMatches=false,x=>x.prepared.originalBaselineReconstructed=true]){
  const bad=structuredClone(e);mutate(bad);assert.throws(()=>plan5667PostResumeReconciliation(bad));
 }
});
