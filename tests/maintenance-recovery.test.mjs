import './maintenance-completed-recovery-observation.test.mjs';
import {installedRecoveryProofScopeMatches,inspectInstalledRecoveryArchive,classifyInactiveInstalledRecovery,verifyInstalledRecoveryCasSnapshot,verifiedInstalledRecoveryCasDigests,exerciseInstalledStateArchiveFixture,verifyInstalledRecoveryBackupFiles} from '../tools/maintenance-recovery.mjs';
import {classifyInstalledRecoveryLineage} from '../tools/maintenance-recovery.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {createHash} from 'node:crypto';
import {classifyRecovery,archiveUntouched,verifyObservedSupervisor,inspectWorkflowState,
 verifyMaintenanceManifest as recoveryInventory,verifyOperatingRunners,inspectOperatingRunners,inspectEvidenceFile,fixedInstalledRecoveryCase,permittedInstalledRecoveryProtection,verify3516IndependentOperatingA,verify4938IndependentOperatingA} from '../tools/maintenance-recovery.mjs';
import {verifyMaintenanceManifest as statusInventory} from '../tools/automation-status.mjs';
test('installed recovery proof identity handles an already-pinned result hash without adding a fictitious field',()=>{
 const base={issueNumber:1,runId:2,jobId:3,runnerName:'zgmini-pc-01',resultPath:'results/2-1-seat-1.json'},h='a'.repeat(64);
 const approved={...base,resultSha256:h};assert.equal(installedRecoveryProofScopeMatches(base,approved),true);
 assert.equal(installedRecoveryProofScopeMatches({...base,resultSha256:h},approved),true);
 for(const changed of [{...approved,resultSha256:'b'.repeat(64)},{...approved,runId:4},{...approved,extra:true},{...base},{...approved,resultSha256:'bad'}])assert.equal(installedRecoveryProofScopeMatches({...base,resultSha256:h},changed),false);
 const fixed=fixedInstalledRecoveryCase('pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6');assert.equal(installedRecoveryProofScopeMatches(fixed.proof,{...fixed.proof}),true);
});

test('fixed installed reconciliation admits #2960, #3409 and exact W04 #3516 identities',()=>{
 const a=fixedInstalledRecoveryCase('pc-update-e8767e20-6bad-4418-97c6-561cf79a8213');
 assert.equal(a.issueNumber,2960);assert.equal(a.postIssueNumber,2965);
 assert.equal(a.targetSha,'b9a423cf38d0967d6ed336912a66433f79502d3d');
 assert.equal(a.postSourceBranch,'main');assert.equal(a.allowUnchangedBaseline,false);
 assert.equal(a.proofSourceBranch,'main');
 assert.equal(a.proofSourceSha,'2b69dcbc7ade75815e0c152fd0e2112ddaa5b333');
 assert.equal(a.proof.issueNumber,2982);assert.equal(a.proof.runId,45186420113);
 const w=fixedInstalledRecoveryCase('pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0');
 assert.equal(w.issueNumber,3409);assert.equal(w.postIssueNumber,3410);
 assert.equal(w.targetSha,'6b3c9c0ce77354d81babe4c9ea7785663c6c2cb4');
 assert.equal(w.postSourceBranch,'codex/employment-1y-reader-r1');
 assert.equal(w.postSourceSha,'50769db23ac6a5f55203855f5231d12dc0595bb4');
 assert.equal(w.proofSourceBranch,'main');
 assert.equal(w.proofSourceSha,'8410a857d2d8cd47beae811152a676c6eee07a75');
 assert.notEqual(w.postSourceSha,w.proofSourceSha);
 assert.deepEqual(w.proof,{issueNumber:3438,runId:45457196689,jobId:138669741465,
  runnerName:'zgmini-pc-03',resultPath:'results/45457196689-1-seat-3.json'});
 assert.equal(w.allowUnchangedBaseline,true);assert.equal(Object.isFrozen(w),true);
 const n=fixedInstalledRecoveryCase('pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1');
 assert.equal(n.issueNumber,3516);
 assert.equal(n.postIssueNumber,3519);
 assert.equal(n.targetSha,'83679b013ac9a9820331d93311ec97e572b18e13');
 assert.equal(n.postSourceSha,'b6049aac81b3442a58b08050ee138921f87a09e6');
 assert.equal(n.proofMode,'EXACT_W04_3516_OPERATING_INVENTORY');
 assert.equal(n.proofSourceSha,'8bd11c9a396e19e7881ce7d21cd52c3cb520f6e2');
 assert.deepEqual(n.proof,{issueNumber:3528,runId:45579963186,jobId:139087219551,
  runnerName:'zgmini-pc-03',
  resultPath:'results/pc-process-inventory-45579963186-1-operating.json'});
 assert.equal(n.allowUnchangedBaseline,true);
 assert.equal(Object.isFrozen(n),true);
 assert.notEqual(n.proofSourceSha,n.postSourceSha);
 for(const id of [null,undefined,'','pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec1',
  'pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0-postcheck',
  'pc-update-e8767e20-6bad-4418-97c6-561cf79a8214'])
  assert.equal(fixedInstalledRecoveryCase(id),null);
});
test('#4938 fixed installed recovery is bound to exact original request and independent operating A proof',()=>{
 const id='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6';
 const target='0323d47515b6be1687f3b93084461bd095554320';
 const fixed=fixedInstalledRecoveryCase(id);
 assert.equal(fixed.issueNumber,4938);
 assert.equal(fixed.postIssueNumber,4942);
 assert.equal(fixed.targetSha,target);
 assert.equal(fixed.postSourceBranch,'main');
 assert.equal(fixed.postSourceSha,'728ec29988eb9da58ee232b8d800fc37bf075809');
 assert.equal(fixed.proofMode,'EXACT_W04_4938_OPERATING_INVENTORY');
 assert.equal(fixed.proofSourceSha,'24ca81484d621a8b0be17d91418c9668b4cae977');
 assert.deepEqual(fixed.proof,{
  issueNumber:4997,runId:46531761749,jobId:142247229981,
  runnerName:'zgmini-pc-06',
  resultPath:'results/pc-process-inventory-46531761749-1-operating.json',
  resultSha256:'dddc18894360624c325609de89ef0e5079a9896aba3867d62f523f9ed4ae51db'
 });
 assert.equal(fixed.allowUnchangedBaseline,true);
 assert.equal(Object.isFrozen(fixed),true);
 assert.equal(fixedInstalledRecoveryCase(id+'-postcheck'),null);

 const cas={
  ledgerSha256:'03c9a1084f46fc0edb898b6349c96a789b728733264560af825bf750116661f4',
  ownerSha256:'01a7cf6532d925e4efdea1aff7af3e60c2cfab9e546fd343f56e6f5fdaec9bf2',
  markerSha256:'3057a84585236b9459c6573cd8eecbf70d221a3100eb771b3f297316fd1c3da5',
  backlogSha256:'523e07946bde3558af6eacb12c42dfd18d0b7f1c1beed120ec7cb860a41807f9',
  snapshotSha256:'eff8221e3e75013a7445a954ad5bc47f832a53d7d6591f0e310edd075170a80f',
  protectionSha256:'dc6f66796e807cac59891c550b5be2969089e2f01e275470a48ee78768000d1c',
  writerSha256:'03be0363bb6fff23a249e0c54016c730182c4d970f90cd20adfabd40c809973f'
 };
 const runners=Array.from({length:6},(_,i)=>({
  name:'zgmini-pc-0'+(i+1),registration:'SINGLE',status:'online',busy:i===5,
  routeLabelState:'MATCHED',assignmentCandidateAtObservation:i!==5
 }));
 const observed={
  schema:'ZGMINI_W04_4938_MAINTENANCE_READONLY_V1',
  requestId:id,status:'READ_ONLY_OBSERVED',
  actualControllerSha:target,workflowState:'active',
  historicalRequest:{status:'RECOVERY_REQUIRED',code:'POSTCHECK_OUTCOME_UNKNOWN',
   phase:'RECOVERY_REQUIRED',firstFail:'POSTCHECK_PENDING',postIssueNumber:4942},
  recoveryEvidence:{leaseHeld:true,recoveryRequired:true,postIssueNumber:4942,
   backlog:{file:'PRESENT',windows:1,openWindows:0,replayCount:0},
   installLease:{directory:'PRESENT',ownerFile:'PRESENT',recoveryMarker:'PRESENT',
    ownerMarkerMatch:true}},
  protectedStateUnchanged:true,protectedDifferenceClass:'UNCHANGED',
  recoveryCas:{status:'LINEAGE_CORRELATED',leaseLineageCorrelated:true,
   ownerAlive:false,originalLedgerMatches:true,ownerMarkerMatches:true,
   recoveryTimelineMatches:true,recoveryEligible:false,casDigests:cas},
  backup:{status:'READ_ONLY_OBSERVED',snapshotHostMatchesLedger:true,
   snapshotFilesVerified:true,snapshotFileCount:84,previousHostMatchesSnapshot:true,
   snapshotSourceSha:'15c109dcc2e64a9d2d443f50efc7fe4ce06ff807'},
  runtime:{state:'HEALTHY',localControllerState:'HEALTHY',
   maintenanceFilesVerified:true,controllerFilesVerified:true,workflowState:'active',
   supervisor:{mode:'LISTENING',identityVerified:true,ownerProcessAlive:true,
    heartbeatFresh:true,childrenVerified:true,childCount:6},runners},
  backlogReconciled:true
 };
 const receipt={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',
  requestId:'5a9e4f83-1c72-4d0e-8b15-6f20d4a7c931',issueNumber:4997,
  runId:'46531761749',attempt:'1',host:'PC',role:'operating',
  runnerName:'zgmini-pc-06',runnerLabel:'zgmini-pc-control',
  status:'PASS',code:'W04_4938_STATUS_OBSERVED',observedAtUtc:'2026-11-30T22:56:47.305Z',
  w04938MaintenanceStatus:observed,operationalWrites:0,providerCalls:0,
  d1Writes:0,automaticRetries:0};
 const issue={number:4997,title:'pc-process-inventory-readonly',
  user:{login:'ansqhd5774-Choi'},body:JSON.stringify({
   schema:'ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1',
   operation:'process-inventory-readonly',role:'operating',
   requestId:receipt.requestId,probe:'w04-4938-maintenance-status-readonly'})};
 const run={id:46531761749,event:'issues',head_sha:fixed.proofSourceSha,
  status:'completed',conclusion:'success'};
 const step={name:'Collect read-only runtime process snapshot on existing operating PC',conclusion:'success'};
 const job={id:142247229981,run_id:run.id,name:'operating-process-snapshot',
  runner_name:'zgmini-pc-06',status:'completed',conclusion:'success',steps:[step]};
 const ledger={updatedAt:'2026-11-30T20:37:36.267Z'};
 assert.equal(verify4938IndependentOperatingA({receipt,issue,run,job,cas,ledger,
  targetSha:target,postIssueNumber:4942,proofSourceSha:fixed.proofSourceSha,
  proofCase:fixed.proof}),true);
 const negative=[
  {...run,head_sha:'f'.repeat(40)},
  {...job,runner_name:'zgmini-pc-05'},
  {...receipt,w04938MaintenanceStatus:{...observed,protectedStateUnchanged:false}},
  {...receipt,w04938MaintenanceStatus:{...observed,recoveryCas:{...observed.recoveryCas,ownerAlive:true}}},
  {...receipt,w04938MaintenanceStatus:{...observed,runtime:{...observed.runtime,runners:runners.map((r,i)=>i===2?{...r,status:'offline'}:r)}}}
 ];
 assert.equal(verify4938IndependentOperatingA({receipt,issue,run:negative[0],job,cas,ledger,
  targetSha:target,postIssueNumber:4942,proofSourceSha:fixed.proofSourceSha,proofCase:fixed.proof}),false);
 assert.equal(verify4938IndependentOperatingA({receipt,issue,run,job:negative[1],cas,ledger,
  targetSha:target,postIssueNumber:4942,proofSourceSha:fixed.proofSourceSha,proofCase:fixed.proof}),false);
 for(const badReceipt of negative.slice(2)){
  assert.equal(verify4938IndependentOperatingA({receipt:badReceipt,issue,run,job,cas,ledger,
   targetSha:target,postIssueNumber:4942,proofSourceSha:fixed.proofSourceSha,proofCase:fixed.proof}),false);
 }
 assert.equal(verify4938IndependentOperatingA({receipt,issue,run,job,cas:{...cas,ledgerSha256:'f'.repeat(64)},ledger,
  targetSha:target,postIssueNumber:4942,proofSourceSha:fixed.proofSourceSha,proofCase:fixed.proof}),false);
 assert.equal(verify4938IndependentOperatingA({receipt,issue,run,job,cas,ledger,
  targetSha:'f'.repeat(40),postIssueNumber:4942,proofSourceSha:fixed.proofSourceSha,proofCase:fixed.proof}),false);
});
test('W04 exact unchanged protection never accepts Writer drift; legacy remains narrow',()=>{
 const legacy=fixedInstalledRecoveryCase('pc-update-e8767e20-6bad-4418-97c6-561cf79a8213');
 const w04=fixedInstalledRecoveryCase('pc-update-71ea39dc-7048-4e10-9d11-d4be7f6c3ec0');
 const same={allowed:true,code:'RECOVERY_ORIGINAL_PROTECTION_UNCHANGED',preservedWriterConfig:false};
 const delta={allowed:true,code:'RECOVERY_CURRENT_WRITER_CONFIG_PRESERVED',preservedWriterConfig:true};
 assert.equal(permittedInstalledRecoveryProtection(w04,same),true);
 assert.equal(permittedInstalledRecoveryProtection(w04,delta),false);
 assert.equal(permittedInstalledRecoveryProtection(legacy,same),false);
 assert.equal(permittedInstalledRecoveryProtection(legacy,delta),true);
 assert.equal(permittedInstalledRecoveryProtection(w04,{...same,allowed:false}),false);
 assert.equal(permittedInstalledRecoveryProtection(null,same),false);
});
const sha='a'.repeat(40),id='pc-update-recovery-fixture';
test('inspect evidence distinguishes missing, unreadable and malformed bytes without disclosing local paths',()=>{
 const secretFile='E:/private/DO_NOT_EXPOSE_SECRET.json';
 const run=(label,fn)=>()=>inspectEvidenceFile(secretFile,label,fn);
 const missing=Object.assign(Error('DO_NOT_EXPOSE_SECRET'),{code:'ENOENT'});
 const denied=Object.assign(Error('DO_NOT_EXPOSE_SECRET'),{code:'EACCES'});
 for(const [action,expected] of [
  [run('RECOVERY_REQUEST_LEDGER',()=>{throw missing;}),'RECOVERY_REQUEST_LEDGER_MISSING'],
  [run('RECOVERY_INSTALL_OWNER',()=>{throw denied;}),'RECOVERY_INSTALL_OWNER_UNREADABLE'],
  [run('RECOVERY_INSTALL_MARKER',()=>Buffer.from('{DO_NOT_EXPOSE_SECRET')),'RECOVERY_INSTALL_MARKER_INVALID_JSON'],
  [run('RECOVERY_CONTROLLER_HOST',()=>Buffer.from('null')),'RECOVERY_CONTROLLER_HOST_INVALID_JSON'],
 ]){
  assert.throws(action,e=>e.code===expected&&e.message===expected&&
   !e.message.includes(secretFile)&&!e.message.includes('DO_NOT_EXPOSE_SECRET'));
 }
 const good=inspectEvidenceFile(secretFile,'RECOVERY_REQUEST_LEDGER',()=>Buffer.from('{"status":"RECOVERY_REQUIRED"}'));
 assert.equal(good.value.status,'RECOVERY_REQUIRED');
 assert.equal(good.bytes.toString(),'{"status":"RECOVERY_REQUIRED"}');
});
const state=()=>({identityVerified:true,ownerAlive:false,
 ledger:{status:'RECOVERY_REQUIRED',phase:'RECOVERY_REQUIRED',firstFail:'RECEIVED',installedShaBefore:sha,intakePaused:false,workflowEnabled:true},
 actualSha:sha,controllerVerified:true,maintenanceVerified:true,backupExists:false,backlogExists:false,
 workflow:'active',runnerSetVerified:true,runnersIdle:true,otherLeaseCount:0});
test('status and recovery verify both pre-handoff six and post-handoff seven exact runtime files',()=>{
 const original=['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
  'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs',
  'tools/update.mjs','tools/maintenance-ancestry.vbs'];
 const next=[...original,'tools/source-bundle-register.mjs'];
 const data=Object.fromEntries([...next,'tools/unapproved.mjs'].map(p=>[p,Buffer.from(p)]));
 const oldSha='4f076a0228f8ba9598e85b7d0f64f161b6b7c8a4';
 const targetSha='f'.repeat(40);
 const manifest=(files,sourceSha=files.length===original.length?oldSha:targetSha)=>({
  schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha,files:Object.fromEntries(
  files.map(p=>[p,createHash('sha256').update(data[p]).digest('hex')]))});
 const readBytes=p=>data[path.relative('/fixture',p).split(path.sep).join('/')];
 for(const validate of [recoveryInventory,statusInventory]){
  assert.equal(validate(manifest(original),'/fixture',readBytes),true);
  assert.equal(validate(manifest(next),'/fixture',readBytes),true);
  assert.equal(validate(manifest(original,targetSha),'/fixture',readBytes),false);
  assert.equal(validate(manifest([...original,'tools/unapproved.mjs']),'/fixture',readBytes),false);
  assert.equal(validate(manifest([...next,'tools/unapproved.mjs']),'/fixture',readBytes),false);
  const changed=manifest(next);changed.files['tools/update.mjs']='0'.repeat(64);
  assert.equal(validate(changed,'/fixture',readBytes),false);
  const missing=manifest(next);delete missing.files['tools/source-bundle-register.mjs'];
  missing.files['tools/unapproved.mjs']='0'.repeat(64);
  assert.equal(validate(missing,'/fixture',readBytes),false);
 }
});
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-recovery-'));
 fs.mkdirSync(path.join(root,'leases/controller-install'),{recursive:true});fs.mkdirSync(path.join(root,'ledger'));
 const ownerBytes=Buffer.from(JSON.stringify({pid:123,nonce:'fixture'}));
 const markerBytes=Buffer.from(JSON.stringify({nonce:'fixture'})),ledgerBytes=Buffer.from(JSON.stringify(state().ledger));
 fs.writeFileSync(path.join(root,'leases/controller-install/owner.json'),ownerBytes);
 fs.writeFileSync(path.join(root,'leases/controller-install/RECOVERY_REQUIRED.json'),markerBytes);
 fs.writeFileSync(path.join(root,'ledger',id+'.json'),ledgerBytes);
 return {root,requestId:id,ownerBytes,markerBytes,ledgerBytes,observe:state,isAlive:()=>false};
}
test('installed recovery admits #4938 only through its exact fixed original request',()=>{
 const fixed=fixedInstalledRecoveryCase('pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6');
 assert.equal(fixed.issueNumber,4938);
 assert.equal(fixed.targetSha,'0323d47515b6be1687f3b93084461bd095554320');
 assert.equal(fixed.proofMode,'EXACT_W04_4938_OPERATING_INVENTORY');
 for(const other of ['pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed7',
  'pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6-postcheck',
  'pc-update-00000000-0000-0000-0000-000000000000'])
  assert.equal(fixedInstalledRecoveryCase(other),null);
});

test('#4938 installed recovery candidate remains unapproved and matches the fixed proof',()=>{
 const file=JSON.parse(fs.readFileSync(new URL(
  '../approvals/maintenance-recoveries/candidates/pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6.installed.json',
  import.meta.url),'utf8'));
 const fixed=fixedInstalledRecoveryCase(file.requestId);
 assert.equal(file.approved,false);
 assert.equal(file.operation,'RECONCILE_INSTALLED');
 assert.equal(file.issueNumber,4938);
 assert.equal(file.sourceSha,'e8e11fcc8c3a22d24eb5972e0b5246533c8c733f');
 assert.equal(file.targetControllerSha,'0323d47515b6be1687f3b93084461bd095554320');
 assert.equal(file.proof.issueNumber,fixed.proof.issueNumber);
 assert.equal(file.proof.runId,fixed.proof.runId);
 assert.equal(file.proof.jobId,fixed.proof.jobId);
 assert.equal(file.proof.runnerName,fixed.proof.runnerName);
 assert.equal(file.proof.resultPath,fixed.proof.resultPath);
 assert.equal(file.proof.resultSha256,fixed.proof.resultSha256);
 assert.equal(file.casDigests.writerSha256,file.approvedCurrentWriterConfigSha256);
 assert.equal(Object.keys(file.casDigests).length,7);
 assert.match(file.note,/CANDIDATE_ONLY_NOT_APPROVED/);
});

test('only proven untouched prevalidation failure is eligible',()=>assert.equal(classifyRecovery(state()).status,'ABORT_UNTOUCHED_ELIGIBLE'));
for(const [name,change] of Object.entries({liveOwner:s=>s.ownerAlive=true,unknownOwner:s=>s.ownerAlive=null,
 switched:s=>s.ledger.firstFail='SWITCHED',staged:s=>s.backupExists=true,paused:s=>s.backlogExists=true,
 changedController:s=>s.actualSha='b'.repeat(40),missingBytes:s=>s.controllerVerified=false,
 missingMaintainer:s=>s.maintenanceVerified=false,
 otherLease:s=>s.otherLeaseCount=1,badIdentity:s=>s.identityVerified=false,
 postcheck:s=>s.ledger.postIssueNumber=5}))test('fails closed: '+name,()=>{
 const s=state();change(s);assert.equal(classifyRecovery(s).status,'RECOVERY_REQUIRED');
});
test('archive preserves original journal and complete lease; never retries',()=>{
 const f=fixture();try{
  const r=archiveUntouched(f);assert.equal(r.status,'ABORTED_UNTOUCHED');
  assert.equal(r.originalRequestRetried,false);assert.equal(r.controllerChanged,false);
  assert.deepEqual(fs.readFileSync(path.join(f.root,'ledger',id+'.json')),f.ledgerBytes);
  assert.deepEqual(fs.readFileSync(path.join(f.root,'recovery',r.archiveName,'owner.json')),f.ownerBytes);
  assert.equal(fs.existsSync(path.join(f.root,'leases/controller-install')),false);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
test('changed nonce or journal never archives another owner',()=>{
 const f=fixture();try{
  fs.writeFileSync(path.join(f.root,'leases/controller-install/owner.json'),'{}');
  assert.throws(()=>archiveUntouched(f),{code:'RECOVERY_EVIDENCE_CHANGED'});
  assert.ok(fs.existsSync(path.join(f.root,'leases/controller-install')));
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
test('owner liveness rechecked after fresh observation',()=>{
 const f=fixture();try{
  let n=0;f.isAlive=()=>++n===1?false:true;
  assert.throws(()=>archiveUntouched(f),{code:'RECOVERY_OWNER_NOT_DEAD'});
  assert.ok(fs.existsSync(path.join(f.root,'leases/controller-install')));
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
test('second recovery cannot compete for single reservation',()=>{
 const f=fixture();try{
  fs.mkdirSync(path.join(f.root,'leases/controller-recovery'));
  assert.throws(()=>archiveUntouched(f),{code:'EEXIST'});
  assert.ok(fs.existsSync(path.join(f.root,'leases/controller-install')));
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});

const operating=()=>Array.from({length:6},(_,i)=>({name:'zgmini-pc-0'+(i+1),status:'online',busy:false}));
test('six operating runners pass with or without isolated runner',()=>{
 const six=operating();const isolated={name:'DESKTOP-N62L0NG',status:'online',busy:true};
 assert.deepEqual(verifyOperatingRunners(six),{runnerSetVerified:true,runnersIdle:true});
 assert.deepEqual(verifyOperatingRunners([...six,isolated]),{runnerSetVerified:true,runnersIdle:true});
});
test('operating runner duplicates, missing, offline and busy fail closed',()=>{
 const six=operating();
 for(const rows of [[...six,six[0]],six.slice(1),six.map((x,i)=>i===0?{...x,status:'offline'}:x)]){
  assert.equal(verifyOperatingRunners(rows).runnerSetVerified,false);
 }
 const busy=six.map((x,i)=>i===0?{...x,busy:true}:x);
 assert.equal(verifyOperatingRunners(busy).runnersIdle,false);
 assert.equal(verifyOperatingRunners(null).runnerSetVerified,false);
});

test('W01 runner API HTTP 403 does not block untouched archive eligibility',()=>{
 const denied=inspectOperatingRunners(()=>{throw Object.assign(Error('forbidden'),{code:'RECOVERY_GITHUB_QUERY_UNAVAILABLE'});});
 assert.deepEqual(denied,{runnerSetVerified:false,runnersIdle:false,runnerQueryStatus:'UNAVAILABLE'});
 const recovery=state();Object.assign(recovery,denied);
 const judged=classifyRecovery(recovery);
 assert.equal(judged.status,'ABORT_UNTOUCHED_ELIGIBLE');
 assert.equal(judged.checks.NO_OTHER_CONTROL_LEASES,true);
 assert.equal(classifyRecovery({...recovery,otherLeaseCount:1}).status,'RECOVERY_REQUIRED');
});
test('W01 runner inventory malformed/missing remains unknown; valid six verified unchanged',()=>{
 const missing=inspectOperatingRunners(()=>({status:'HTTP_403_FORBIDDEN'}));
 assert.deepEqual(missing,{runnerSetVerified:false,runnersIdle:false,runnerQueryStatus:'UNVERIFIED'});
 assert.equal(classifyRecovery({...state(),...missing}).status,'ABORT_UNTOUCHED_ELIGIBLE');
 const ok=inspectOperatingRunners(()=>({runners:operating()}));
 assert.deepEqual(ok,{runnerSetVerified:true,runnersIdle:true,runnerQueryStatus:'VERIFIED'});
 const busy=inspectOperatingRunners(()=>({runners:operating().map((x,i)=>i===1?{...x,busy:true}:x)}));
 assert.equal(busy.runnerSetVerified,true);
 assert.equal(busy.runnersIdle,false);
 assert.equal(classifyRecovery({...state(),...busy}).status,'ABORT_UNTOUCHED_ELIGIBLE');
 assert.equal(classifyRecovery({...state(),...busy,otherLeaseCount:1}).status,'RECOVERY_REQUIRED');
});

function w043516IndependentFixture(){
 const targetSha='83679b013ac9a9820331d93311ec97e572b18e13';
 const proofSourceSha='8bd11c9a396e19e7881ce7d21cd52c3cb520f6e2';
 const requestId='pc-update-c087fa10-88e2-42e3-bc60-c758ab93f0c1';
 const proofCase={issueNumber:3528,runId:45579963186,jobId:139087219551,
  runnerName:'zgmini-pc-03'};
 const keys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256',
  'snapshotSha256','protectionSha256','writerSha256'];
 const cas=Object.fromEntries(keys.map((key,i)=>[key,String(i).repeat(64)]));
 const receipt={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',
  requestId:'f4c7a6a2-5c62-4f1e-973b-4aba72ca8589',issueNumber:3528,
  runId:'45579963186',attempt:'1',host:'PC',role:'operating',
  runnerName:'zgmini-pc-03',runnerLabel:'zgmini-pc-control',
  status:'PASS',code:'W04_3516_STATUS_OBSERVED',
  observedAtUtc:'2026-11-25T08:52:36.006Z',
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0,
  w043516MaintenanceStatus:{
   schema:'ZGMINI_W04_3516_MAINTENANCE_READONLY_V1',
   requestId,status:'READ_ONLY_OBSERVED',actualControllerSha:targetSha,
   workflowState:'active',
   historicalRequest:{status:'RECOVERY_REQUIRED',code:'POSTCHECK_OUTCOME_UNKNOWN',
    firstFail:'POSTCHECK_PENDING',postIssueNumber:3519},
   recoveryEvidence:{leaseHeld:true,recoveryRequired:true,postIssueNumber:3519},
   protectedStateUnchanged:true,protectedDifferenceClass:'UNCHANGED',
   recoveryCas:{status:'LINEAGE_CORRELATED',leaseLineageCorrelated:true,
    ownerAlive:false,originalLedgerMatches:true,ownerMarkerMatches:true,
    recoveryTimelineMatches:true,recoveryEligible:false,casDigests:{...cas}}
  }
 };
 const issue={number:3528,user:{login:'ansqhd5774-Choi'},
  title:'pc-process-inventory-readonly',
  body:JSON.stringify({schema:'ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1',
   operation:'process-inventory-readonly',
   requestId:receipt.requestId,role:'operating',
   probe:'w04-3516-maintenance-status-readonly'})};
 const run={id:proofCase.runId,event:'issues',head_sha:proofSourceSha,
  status:'completed',conclusion:'success'};
 const job={id:proofCase.jobId,run_id:proofCase.runId,name:'operating-process-snapshot',
  runner_name:proofCase.runnerName,status:'completed',conclusion:'success',
  steps:[{name:'Collect read-only runtime process snapshot on existing operating PC',
   conclusion:'success'}]};
 const ledger={updatedAt:'2026-11-25T08:28:02.253Z'};
 return {receipt,issue,run,job,cas,ledger,targetSha,postIssueNumber:3519,
  proofSourceSha,proofCase};
}
test('W04 #3516 independent A is exact and not the missing original core-status receipt',()=>{
 const v=w043516IndependentFixture();
 assert.equal(verify3516IndependentOperatingA(v),true);
 assert.equal(verify3516IndependentOperatingA({...v,receipt:null}),false);
 const mutate=(field,change)=>{
  const next=structuredClone(v);change(next);assert.equal(
   verify3516IndependentOperatingA(next),false,field);
 };
 for(const [label,change] of [
  ['otherIssue',v=>v.issue.number=3519],
  ['otherRole',v=>v.receipt.role='handoff'],
  ['notOriginalRequest',v=>v.issue.body=JSON.stringify({...JSON.parse(v.issue.body),
   requestId:'pc-other'})],
  ['notOriginalProbe',v=>v.issue.body=JSON.stringify({...JSON.parse(v.issue.body),
   probe:'w04-3409-maintenance-status-readonly'})],
  ['untrustedIssueOwner',v=>v.issue.user.login='github-actions[bot]'],
  ['differentHost',v=>v.receipt.host='isolation-PC'],
  ['incorrectRunner',v=>v.job.runner_name='zgmini-pc-02'],
  ['differentRun',v=>v.run.id=4],
  ['differentControlSource',v=>v.run.head_sha='f'.repeat(40)],
  ['skippedOperatingJob',v=>v.job.conclusion='skipped'],
  ['missingSnapshotExecution',v=>v.job.steps=[]],
  ['fakeCorePASS',v=>v.receipt.code='CORE_READONLY_DIAGNOSIS'],
  ['providerCalled',v=>v.receipt.providerCalls=1],
  ['operationalWrites',v=>v.receipt.operationalWrites=1],
  ['historicalPostcheckNotUnknown',v=>v.receipt.w043516MaintenanceStatus.historicalRequest.code='PASS'],
  ['controllerDrift',v=>v.receipt.w043516MaintenanceStatus.actualControllerSha='f'.repeat(40)],
  ['workflowNotActive',v=>v.receipt.w043516MaintenanceStatus.workflowState='disabled_manually'],
  ['protectionChanged',v=>v.receipt.w043516MaintenanceStatus.protectedStateUnchanged=false],
  ['leaseOwnerAlive',v=>v.receipt.w043516MaintenanceStatus.recoveryCas.ownerAlive=true],
  ['markerUncorrelated',v=>v.receipt.w043516MaintenanceStatus.recoveryCas.ownerMarkerMatches=false],
  ['wrongCas',v=>v.cas.writerSha256='e'.repeat(64)],
  ['extraCas',v=>v.cas.extraSha256='d'.repeat(64)],
  ['oldReceipt',v=>v.receipt.observedAtUtc='2026-11-25T08:20:00.000Z'],
  ['postIssueMismatch',v=>v.postIssueNumber=3410],
  ['errorCodeFake',v=>v.receipt.status='RECOVERED_INSTALLED_STATE'],
 ])mutate(label,change);
});

 test('local supervisor observation is independent of remote runner registry',()=>{
 const supervisor={ownerProcessAlive:true,identityVerified:true,heartbeatFresh:true,childrenVerified:true,mode:'LISTENING'};
 assert.equal(verifyObservedSupervisor({runtimeState:'UNVERIFIED',supervisor}),true);
 for(const key of ['ownerProcessAlive','identityVerified','heartbeatFresh','childrenVerified'])
  assert.equal(verifyObservedSupervisor({runtimeState:'HEALTHY',supervisor:{...supervisor,[key]:false}}),false);
 assert.equal(verifyObservedSupervisor({supervisor:{...supervisor,mode:null}}),false);
 assert.equal(verifyObservedSupervisor(null),false);
});


test('workflow API failure preserves unknown observation without authorizing recovery',()=>{
});

test('workflow API failure preserves unknown observation independently of untouched eligibility',()=>{
 for(const query of [()=>{throw Error('HTTP 403');},()=>null,()=>({state:'unexpected'})]){
  const workflow=inspectWorkflowState(query);
  assert.equal(workflow,null);
  assert.equal(classifyRecovery({...state(),workflow}).status,'ABORT_UNTOUCHED_ELIGIBLE');
  assert.equal(classifyRecovery({...state(),workflow,ledger:{...state().ledger,intakePaused:true}}).status,'RECOVERY_REQUIRED');
 }
 for(const value of ['active','disabled_manually','disabled_inactivity'])
  assert.equal(inspectWorkflowState(()=>({state:value})),value);
});

test('untouched archive does not require current workflow activation',()=>{
 for(const workflow of [null,'disabled_manually','disabled_inactivity','active']){
  assert.equal(classifyRecovery({...state(),workflow}).status,'ABORT_UNTOUCHED_ELIGIBLE');
  assert.equal(classifyRecovery({...state(),workflow,ledger:{...state().ledger,workflowEnabled:false}}).status,'RECOVERY_REQUIRED');
 }
});

test('installed recovery lineage is eligible from original evidence without case-number registration',()=>{
 const id='pc-update-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',target='a'.repeat(40);
 assert.equal(fixedInstalledRecoveryCase(id),null);
 const input={requestId:id,originalPackage:{issue:{requestId:id},manifest:{targetSha:target}},
  ledger:{requestId:id,issueNumber:99712,targetSha:target,status:'RECOVERY_REQUIRED',
   phase:'RECOVERY_REQUIRED',firstFail:'POSTCHECK_PENDING',code:'POSTCHECK_OUTCOME_UNKNOWN'},
  owner:{pid:12345,nonce:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',requestId:id},
  marker:{requestOwnerPid:12345,nonce:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',requestId:id},
  actualControllerSha:target,controllerBytesVerified:true,backupVerified:true,
  protectedStateVerified:true,supervisorVerified:true,intakeVerified:true,
  noConflictingLease:true,ownerAlive:false,casVerified:true};
 const ok=classifyInstalledRecoveryLineage(input);
 assert.equal(ok.status,'ORIGINAL_LINEAGE_VERIFIED_READONLY');
 assert.equal(ok.recoveryAuthorized,false);
 assert.equal(ok.operationalWrites,0);
 assert.deepEqual(ok.failed,[]);
 assert.equal(ok.originalPostcheckVerified,false);
 for(const change of [
  {ownerAlive:true},{ownerAlive:null},{casVerified:false},
  {requestId:'pc-update-ffffffff-bbbb-cccc-dddd-eeeeeeeeeeee'},
  {marker:{...input.marker,nonce:'00000000-bbbb-cccc-dddd-eeeeeeeeeeee'}},
  {backupVerified:false},{protectedStateVerified:false},
  {supervisorVerified:false},{intakeVerified:false},{noConflictingLease:false},
  {ledger:{...input.ledger,code:'POSTCHECK_PASS'}}
 ]) {
  const report=classifyInstalledRecoveryLineage({...input,...change});
  assert.equal(report.status,'RECOVERY_REQUIRED');
  assert.ok(report.failed.length>0);
 }
 const incomplete=classifyInstalledRecoveryLineage({...input,actualControllerSha:'b'.repeat(40)});
 assert.equal(incomplete.status,'ROLLBACK_ASSESSMENT_REQUIRED');
 assert.equal(incomplete.code,'CONTROLLER_TARGET_MISMATCH');
 assert.equal(classifyInstalledRecoveryLineage({requestId:id}).status,'RECOVERY_REQUIRED');
});

test('installed archive records are verified and interrupted completion is never replayed',()=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-recovery-resume-'));
 try{
  const requestId='pc-update-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  const nonce='11111111-2222-3333-4444-555555555555';
  const stem=requestId+'-installed-'+nonce;
  const recovery=path.join(base,'recovery');
  const archive=path.join(recovery,stem+'.lease');
  fs.mkdirSync(archive,{recursive:true});
  fs.mkdirSync(path.join(base,'ledger'),{recursive:true});
  const owner=Buffer.from('{"pid":123,"nonce":"test"}');
  const marker=Buffer.from('{"requestOwnerPid":123,"nonce":"test"}');
  const ledger=Buffer.from('{"status":"RECOVERY_REQUIRED","code":"POSTCHECK_OUTCOME_UNKNOWN"}');
  const hash=b=>createHash('sha256').update(b).digest('hex');
  fs.writeFileSync(path.join(archive,'owner.json'),owner);
  fs.writeFileSync(path.join(archive,'RECOVERY_REQUIRED.json'),marker);
  fs.writeFileSync(path.join(base,'ledger',requestId+'.json'),ledger);
  const cas={ledgerSha256:hash(ledger),ownerSha256:hash(owner),
   markerSha256:hash(marker),backlogSha256:'a'.repeat(64),
   snapshotSha256:'b'.repeat(64),protectionSha256:'c'.repeat(64),
   writerSha256:'d'.repeat(64)};
  const prepared={schema:'ZGMINI_PC_INSTALLED_RECOVERY_RESULT_V1',
   requestId,status:'PREPARED',historicalPostcheck:'OUTCOME_UNKNOWN',
   originalRequestRetried:false,historicalLedgerPreserved:true,
   installedSha:'f'.repeat(40),casDigests:cas};
  fs.writeFileSync(path.join(recovery,stem+'.json'),JSON.stringify(prepared));
  const before=inspectInstalledRecoveryArchive(requestId,{base});
  const pending=classifyInactiveInstalledRecovery(requestId,'reconcile-installed',{base});
  assert.equal(pending.status,'ARCHIVE_PREPARED_COMPLETION_UNVERIFIED');
  assert.equal(pending.executionAuthorized,false);
  assert.equal(pending.next,'ARCHIVE_UNVERIFIED_NO_REPLAY_OR_NEW_EFFECT');
  assert.equal(before.status,'ARCHIVE_PREPARED_COMPLETION_UNVERIFIED');
  assert.equal(before.leaseArchived,true);
  assert.equal(before.changed,false);
  const completed={...prepared,status:'RECOVERED_INSTALLED_STATE',leaseArchived:true};
  const complete=path.join(recovery,stem+'.complete.json');
  fs.writeFileSync(complete,JSON.stringify(completed));
  const done=inspectInstalledRecoveryArchive(requestId,{base});
  assert.equal(done.status,'RECOVERED_INSTALLED_STATE');
  for(const mode of ['reconcile-installed','inspect-installed']){
   const replay=classifyInactiveInstalledRecovery(requestId,mode,{base});
   assert.equal(replay.status,'RECOVERED_INSTALLED_STATE');
   assert.equal(replay.executionAuthorized,false);
   assert.equal(replay.originalRequestRetried,false);
   assert.equal(replay.changed,false);
   assert.equal(replay.next,'EXISTING_ARCHIVE_CONFIRMED_NO_REPLAY');
  }
  assert.equal(classifyInactiveInstalledRecovery(requestId,'inspect',{base}).status,'NO_ACTIVE_INSTALL_LEASE');
  assert.equal(done.changed,false);
  assert.equal(done.originalPostcheckVerified,false);
  fs.mkdirSync(path.join(base,'leases/controller-install'),{recursive:true});
  assert.equal(inspectInstalledRecoveryArchive(requestId,{base}).code,
   'RECOVERY_INSTALL_LEASE_STILL_PRESENT');
  fs.rmdirSync(path.join(base,'leases/controller-install'));
  fs.writeFileSync(path.join(base,'ledger',requestId+'.json'),'{"tampered":true}');
  assert.equal(inspectInstalledRecoveryArchive(requestId,{base}).code,
   'RECOVERY_ARCHIVE_EVIDENCE_MISMATCH');
  fs.writeFileSync(path.join(base,'ledger',requestId+'.json'),ledger);
  fs.writeFileSync(complete,JSON.stringify({...completed,casDigests:{...cas,ownerSha256:'0'.repeat(64)}}));
  assert.equal(inspectInstalledRecoveryArchive(requestId,{base}).code,
   'RECOVERY_COMPLETION_EVIDENCE_MISMATCH');
  fs.writeFileSync(complete,JSON.stringify(completed));
  fs.mkdirSync(path.join(recovery,requestId+'-installed-'+'9'.repeat(36)+'.lease'));
  assert.equal(inspectInstalledRecoveryArchive(requestId,{base}).code,
   'RECOVERY_ARCHIVE_AMBIGUOUS');
  assert.equal(inspectInstalledRecoveryArchive('../../bad',{base}).code,
   'RECOVERY_REQUEST_ID_INVALID');
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});

test('seven fixed recovery CAS files must remain identical and match original ledger owner marker',()=>{
 const names=['ledger','owner','marker','backlog','snapshot','protection','writer'];
 const original=Object.fromEntries(names.map((k,i)=>[k,Buffer.from(k+'-'+i)]));
 const next=Object.fromEntries(names.map(k=>[k,Buffer.from(original[k])]));
 assert.equal(verifyInstalledRecoveryCasSnapshot(original,next,{
  ledger:original.ledger,owner:original.owner,marker:original.marker}),true);
 for(const name of names){
  const changed={...next,[name]:Buffer.from('tampered')};
  assert.equal(verifyInstalledRecoveryCasSnapshot(original,changed),false,name);
  const absent={...next};delete absent[name];
  assert.equal(verifyInstalledRecoveryCasSnapshot(original,absent),false,name+' missing');
 }
 assert.equal(verifyInstalledRecoveryCasSnapshot(original,next,{
  ledger:Buffer.from('wrong'),owner:original.owner,marker:original.marker}),false);
 assert.equal(verifyInstalledRecoveryCasSnapshot(original,null),false);
});

test('generic recovery CAS digest projection is exact, fixed-scope and rejects missing or drifting evidence',()=>{
 const names=['ledger','owner','marker','backlog','snapshot','protection','writer'];
 const first=Object.fromEntries(names.map(k=>[k,Buffer.from(k+' fixture')]));
 const second=Object.fromEntries(names.map(k=>[k,Buffer.from(first[k])]));
 const observed={ledger:first.ledger,owner:first.owner,marker:first.marker};
 const expected=Object.fromEntries(names.map(k=>[k+'Sha256',createHash('sha256').update(first[k]).digest('hex')]));
 assert.deepEqual(verifiedInstalledRecoveryCasDigests(first,second,observed),expected);
 assert.equal(verifiedInstalledRecoveryCasDigests(first,second,{}),null);
 for(const k of ['ledger','owner','marker']){
  const missing={...observed};delete missing[k];
  assert.equal(verifiedInstalledRecoveryCasDigests(first,second,missing),null);
  assert.equal(verifiedInstalledRecoveryCasDigests(first,second,{...observed,[k]:Buffer.from('wrong')}),null);
 }
 for(const k of names){
  assert.equal(verifiedInstalledRecoveryCasDigests(first,{...second,[k]:Buffer.from('changed')},observed),null);
  const missing={...second};delete missing[k];
  assert.equal(verifiedInstalledRecoveryCasDigests(first,missing,observed),null);
 }
 assert.equal(verifiedInstalledRecoveryCasDigests(first,{...second,extra:Buffer.from('extra')},observed),null);
});

test('shared installed archival moves complete lease atomically and preserves original UNKNOWN journal',()=>{
 const id='pc-update-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
 const nonce='11111111-2222-3333-4444-555555555555';
 const b=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-installed-archive-effect-'));
 const digest=b=>createHash('sha256').update(b).digest('hex');
 const setup=()=>{
  const lease=path.join(b,'leases/controller-install');
  fs.mkdirSync(lease,{recursive:true});
  const ledger=Buffer.from('{"status":"RECOVERY_REQUIRED","code":"POSTCHECK_OUTCOME_UNKNOWN"}');
  const owner=Buffer.from('{"pid":927,"nonce":"test"}');
  const marker=Buffer.from('{"requestOwnerPid":927,"nonce":"test"}');
  fs.mkdirSync(path.join(b,'ledger'),{recursive:true});
  fs.writeFileSync(path.join(b,'ledger',id+'.json'),ledger);
  fs.writeFileSync(path.join(lease,'owner.json'),owner);
  fs.writeFileSync(path.join(lease,'RECOVERY_REQUIRED.json'),marker);
  const cas={ledgerSha256:digest(ledger),ownerSha256:digest(owner),
   markerSha256:digest(marker),backlogSha256:'1'.repeat(64),
   snapshotSha256:'2'.repeat(64),protectionSha256:'3'.repeat(64),
   writerSha256:'4'.repeat(64)};
  return {lease,ledger,owner,marker,cas};
 };
 const run=(e,options={})=>exerciseInstalledStateArchiveFixture({
  base:b,requestId:id,sourceSha:'a'.repeat(40),targetSha:'b'.repeat(40),
  casDigests:e.cas,ownerBytes:e.owner,markerBytes:e.marker,
  ledgerBytes:e.ledger,nonceFactory:()=>options.nonce??nonce,
  prearchive:options.prearchive??(()=>true),io:options.io??fs
 });
 try{
  const e=setup();
  let inspections=0;
  const out=run(e,{prearchive:()=>{
   inspections++;
   assert.equal(fs.existsSync(e.lease),true);
   assert.equal(fs.readFileSync(path.join(b,'ledger',id+'.json')).equals(e.ledger),true);
   return true;
  }});
  assert.equal(inspections,1);
  assert.equal(out.status,'RECOVERED_INSTALLED_STATE');
  assert.equal(out.leaseArchived,true);
  assert.equal(out.originalPostcheckVerified,false);
  assert.equal(out.intakeResumed,false);
  assert.equal(fs.existsSync(e.lease),false);
  const archived=path.join(b,'recovery',id+'-installed-'+nonce+'.lease');
  assert.equal(fs.readFileSync(path.join(archived,'owner.json')).equals(e.owner),true);
  assert.equal(fs.readFileSync(path.join(archived,'RECOVERY_REQUIRED.json')).equals(e.marker),true);
  assert.equal(fs.readFileSync(path.join(b,'ledger',id+'.json')).equals(e.ledger),true);
  assert.equal(fs.existsSync(path.join(b,'recovery',id+'-installed-'+nonce+'.json')),true);
  assert.equal(fs.existsSync(path.join(b,'recovery',id+'-installed-'+nonce+'.complete.json')),true);
  assert.equal(fs.existsSync(path.join(b,'leases/controller-recovery')),false);
  assert.equal(inspectInstalledRecoveryArchive(id,{base:b}).status,'RECOVERED_INSTALLED_STATE');
  assert.throws(()=>run(e),/ENOENT/);
 }finally{fs.rmSync(b,{recursive:true,force:true});}
});
test('shared archive rejects CAS drift and alive owners, crash after rename is PREPARED not replay',()=>{
 const id='pc-update-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
 const nonce='88888888-2222-3333-4444-555555555555';
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-installed-archive-crash-'));
 try{
  const lease=path.join(base,'leases/controller-install');
  fs.mkdirSync(lease,{recursive:true});
  const owner=Buffer.from('owner'),marker=Buffer.from('marker'),ledger=Buffer.from('ledger');
  fs.mkdirSync(path.join(base,'ledger'),{recursive:true});
  fs.writeFileSync(path.join(base,'ledger',id+'.json'),ledger);
  fs.writeFileSync(path.join(lease,'owner.json'),owner);
  fs.writeFileSync(path.join(lease,'RECOVERY_REQUIRED.json'),marker);
  const hash=b=>createHash('sha256').update(b).digest('hex');
  const cas={ledgerSha256:hash(ledger),ownerSha256:hash(owner),
   markerSha256:hash(marker),backlogSha256:'a'.repeat(64),
   snapshotSha256:'b'.repeat(64),protectionSha256:'c'.repeat(64),
   writerSha256:'d'.repeat(64)};
  const params={base,requestId:id,sourceSha:'e'.repeat(40),targetSha:'f'.repeat(40),
   casDigests:cas,ledgerBytes:ledger,ownerBytes:owner,markerBytes:marker,
   nonceFactory:()=>nonce};
  assert.throws(()=>exerciseInstalledStateArchiveFixture({...params,casDigests:{
   ...cas,ownerSha256:'0'.repeat(64)},prearchive:()=>true}),/INSTALLED_RECOVERY_TRANSACTION_INPUT_UNVERIFIED/);
  assert.equal(fs.existsSync(path.join(base,'leases/controller-recovery')),false);
  assert.throws(()=>exerciseInstalledStateArchiveFixture({...params,prearchive:()=>false}),
   /INSTALLED_RECOVERY_PREARCHIVE_UNVERIFIED/);
  assert.equal(fs.existsSync(lease),true);
  assert.equal(fs.existsSync(path.join(base,'leases/controller-recovery')),true);
  fs.rmSync(path.join(base,'leases/controller-recovery'),{recursive:true,force:true});
  const injected={...fs,renameSync:(src,dst)=>{fs.renameSync(src,dst);throw Error('TEST_CRASH_AFTER_RENAME');}};
  assert.throws(()=>exerciseInstalledStateArchiveFixture({...params,
   io:injected,prearchive:()=>true}),/TEST_CRASH_AFTER_RENAME/);
  assert.equal(fs.existsSync(lease),false);
  assert.equal(fs.existsSync(path.join(base,'leases/controller-recovery')),true);
  const result=inspectInstalledRecoveryArchive(id,{base});
  assert.equal(result.status,'ARCHIVE_PREPARED_COMPLETION_UNVERIFIED');
  assert.equal(result.leaseArchived,true);
  assert.equal(result.changed,false);
  assert.equal(fs.existsSync(path.join(base,'recovery',id+'-installed-'+nonce+'.complete.json')),false);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});

test('generic installed backup member changes after initial CAS leave original lease untouched',()=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-installed-archive-backup-'));
 const id='pc-update-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
 const sum=b=>createHash('sha256').update(b).digest('hex');
 try{
  const install=path.join(base,'leases/controller-install');
  const snapshotRoot=path.join(base,'snapshot');
  fs.mkdirSync(install,{recursive:true});
  fs.mkdirSync(snapshotRoot,{recursive:true});
  fs.mkdirSync(path.join(base,'ledger'),{recursive:true});
  const owner=Buffer.from('owner-proof'),marker=Buffer.from('marker-proof');
  const ledger=Buffer.from('original POSTCHECK_OUTCOME_UNKNOWN');
  fs.writeFileSync(path.join(install,'owner.json'),owner);
  fs.writeFileSync(path.join(install,'RECOVERY_REQUIRED.json'),marker);
  fs.writeFileSync(path.join(base,'ledger',id+'.json'),ledger);
  const names=['controller/a.mjs','controller/b.mjs','controller/c.mjs',
   'controller/d.mjs','config/operations.json'];
  const files={};
  for(const name of names){
   const bytes=Buffer.from('original-'+name),dest=path.join(snapshotRoot,name);
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.writeFileSync(dest,bytes);files[name]=sum(bytes);
  }
  const original='f'.repeat(40);
  const snapshotBytes=Buffer.from(JSON.stringify({
   controllerSourceSha:original,controllerFiles:files}));
  const check=()=>verifyInstalledRecoveryBackupFiles({
   snapshotBytes,installedShaBefore:original,snapshotRoot,readBytes:p=>fs.readFileSync(p)});
  assert.equal(check(),true);
  const stableManifest=sum(snapshotBytes);
  fs.writeFileSync(path.join(snapshotRoot,names[2]),'tampered-controller-backup');
  assert.equal(sum(snapshotBytes),stableManifest);
  assert.equal(check(),false);
  const cas={ledgerSha256:sum(ledger),ownerSha256:sum(owner),markerSha256:sum(marker),
   backlogSha256:'a'.repeat(64),snapshotSha256:stableManifest,
   protectionSha256:'b'.repeat(64),writerSha256:'c'.repeat(64)};
  assert.throws(()=>exerciseInstalledStateArchiveFixture({
   base,requestId:id,sourceSha:'e'.repeat(40),targetSha:'d'.repeat(40),
   casDigests:cas,ownerBytes:owner,markerBytes:marker,ledgerBytes:ledger,
   prearchive:check}),/INSTALLED_RECOVERY_PREARCHIVE_UNVERIFIED/);
  assert.equal(fs.existsSync(install),true);
  assert.equal(fs.existsSync(path.join(base,'recovery',id+'-installed')),false);
  assert.equal(fs.readFileSync(path.join(base,'ledger',id+'.json')).equals(ledger),true);
  assert.equal(verifyInstalledRecoveryBackupFiles({
   snapshotBytes,installedShaBefore:'0'.repeat(40),snapshotRoot,
   readBytes:p=>fs.readFileSync(p)}),false);
  assert.equal(verifyInstalledRecoveryBackupFiles({
   snapshotBytes,installedShaBefore:original,snapshotRoot,
   readBytes:()=>Buffer.from('forged')}),false);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});

import {verifyPublicCoreStatusRecoveryProof} from '../tools/maintenance-recovery.mjs';
function publicCoreFixture(){
 const targetSha='a'.repeat(40),sourceSha='b'.repeat(40),workflowSourceSha='c'.repeat(40);
 const proof={kind:'PUBLIC_CORE_STATUS',sourceSha,workflowSourceSha,issueNumber:100,runId:200,jobId:300,runnerName:'zgmini-pc-04',resultPath:'results/200-1-seat-4.json'};
 const issue={number:100,title:'pc-job',user:{login:'ansqhd5774-Choi',id:327938088},labels:[{name:'pc-job'}],body:JSON.stringify({schema:'ZGMINI_PC_JOB_V1',operation:'core-status',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha,requestId:'pc-test-public-core'})};
 const repo={full_name:'ansqhd5774-Choi/zgmini-pc-control'};
 const run={id:200,event:'issues',run_attempt:1,head_sha:workflowSourceSha,path:'.github/workflows/pc-job.yml',repository:repo,head_repository:repo,actor:{id:327938088},display_title:'ZGMINI PC Job issue #100',status:'completed',conclusion:'success'};
 const job={id:300,run_id:200,runner_name:proof.runnerName,name:'public-approved-a',status:'completed',conclusion:'success',started_at:'2026-12-02T15:36:00Z',completed_at:'2026-12-02T15:37:00Z',steps:['Verify pinned installed Public A Controller before all host actions','Execute fixed host allowlist entry','Upload sanitized TXT JSON and issue result'].map(name=>({name,conclusion:'success'}))};
 const receipt={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-200-1-seat-4',requestId:'pc-test-public-core',seat:4,operation:'core-status',status:'PASS',code:'PUBLIC_RESULT_CODE_REDACTED',actualExecutionSha:targetSha,reportTransfer:{status:'SUMMARY_ONLY',code:'PUBLIC_REPOSITORY_REDACTED'}};
 return {proof,issue,run,job,receipt,ledger:{updatedAt:'2026-12-02T15:30:00Z'},targetSha};
}
test('public core proof accepts distinct application and workflow source without private fields',()=>assert.equal(verifyPublicCoreStatusRecoveryProof(publicCoreFixture()),true));
for(const [name,mutate] of [
 ['wrong workflow source',f=>f.run.head_sha=f.proof.sourceSha],
 ['wrong application source',f=>{const b=JSON.parse(f.issue.body);b.sourceSha=f.proof.workflowSourceSha;f.issue.body=JSON.stringify(b)}],
 ['wrong owner',f=>f.issue.user.id=1],
 ['wrong run issue',f=>f.run.display_title='ZGMINI PC Job issue #101'],
 ['wrong runner',f=>f.job.runner_name='zgmini-pc-02'],
 ['guard skipped',f=>f.job.steps[0].conclusion='skipped'],
 ['upload failed',f=>f.job.steps[2].conclusion='failure'],
 ['wrong installed SHA',f=>f.receipt.actualExecutionSha='d'.repeat(40)],
 ['wrong request',f=>f.receipt.requestId='pc-other'],
 ['wrong seat',f=>f.receipt.seat=2],
 ['old proof',f=>f.ledger.updatedAt='2026-12-02T15:38:00Z'],
 ['wrong path',f=>f.proof.resultPath='results/201-1-seat-4.json']
])test('public core recovery proof rejects '+name,()=>{const f=publicCoreFixture();mutate(f);assert.equal(verifyPublicCoreStatusRecoveryProof(f),false);});

function technicalCoreFixture(){
 const f=publicCoreFixture(),h='e'.repeat(64);
 Object.assign(f.receipt,{code:'CORE_READONLY_DIAGNOSIS',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
  controlSourceSha:f.targetSha,sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',requestedSourceSha:f.proof.sourceSha,
  exitCode:0,operationalWrites:0,providerCalls:0,d1Writes:0,protectedStateUnchanged:true,protectedBeforeSha256:h,protectedAfterSha256:h,
  lastPass:'ALLOWLISTED_OPERATION_COMPLETED',firstFail:null,startedAt:'2026-12-02T15:36:10Z',finishedAt:'2026-12-02T15:36:20Z',
  result:{status:'PASS',code:'CORE_READONLY_DIAGNOSIS',providerCalls:0,d1Writes:0,sqliteOpened:false},
  returnContract:{schema:'ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1',status:'COMPLETE',missingFields:[],protectedFieldCount:29,executionStatusUnchanged:true},
  reportTransfer:{status:'TECHNICAL_EVIDENCE',code:'STRUCTURED_TECHNICAL_RETURN',hashRepresentation:'COMPACT_JSON_UTF8',fullReportSha256:h}});
 return f;
}
test('public core recovery accepts complete fresh technical projection',()=>assert.equal(verifyPublicCoreStatusRecoveryProof(technicalCoreFixture()),true));
for(const [name,mutate] of [
 ['incomplete',r=>r.returnContract.status='INCOMPLETE'],
 ['missing fields',r=>r.returnContract.missingFields=['/core']],
 ['invalid commitment',r=>r.reportTransfer.fullReportSha256='invalid'],
 ['mixed transfer',r=>r.reportTransfer.status='SUMMARY_ONLY'],
 ['reused',r=>r.reused=true],
 ['reuse marker',r=>r.reuseCode='DUPLICATE_REUSED_NO_EXECUTION'],
 ['nonzero exit',r=>r.exitCode=1],
 ['operational write',r=>r.operationalWrites=1],
 ['provider call',r=>r.providerCalls=1],
 ['D1 write',r=>r.d1Writes=1],
 ['protection changed',r=>r.protectedStateUnchanged=false],
 ['protection digest drift',r=>r.protectedAfterSha256='f'.repeat(64)],
 ['wrong control source',r=>r.controlSourceSha='f'.repeat(40)],
 ['wrong application source',r=>r.requestedSourceSha='f'.repeat(40)],
 ['nested failure',r=>r.result.status='FAIL'],
 ['nested SQLite access',r=>r.result.sqliteOpened=true],
 ['old execution',r=>r.startedAt='2026-12-02T15:29:00Z'],
 ['late execution',r=>r.finishedAt='2026-12-02T15:38:00Z'],
 ['first failure',r=>r.firstFail='UNKNOWN']
])test('technical recovery proof rejects '+name,()=>{const f=technicalCoreFixture();mutate(f.receipt);assert.equal(verifyPublicCoreStatusRecoveryProof(f),false);});

import {installedRecoveryMode,finishInstalledRecoveryValidation} from '../tools/maintenance-recovery.mjs';

test('final installed recovery inspection explicitly uses the full read-only route for generic and fixed cases',()=>{
 for(const fixed of [true,false]){
  assert.equal(installedRecoveryMode('inspect-installed-final',fixed),'FINAL_READONLY');
  assert.equal(installedRecoveryMode('reconcile-installed',fixed),'RECONCILE');
 }
 assert.equal(installedRecoveryMode('inspect-installed',false),'LINEAGE_READONLY');
 assert.equal(installedRecoveryMode('inspect-installed',true),'FIXED_READONLY');
 assert.equal(installedRecoveryMode('abort-untouched',false),null);
 assert.equal(installedRecoveryMode('inspect',true),null);
});

function finalPreflightFixture(mode='FINAL_READONLY'){
 const calls={prearchive:0,archive:0};
 const options={mode,verdict:{status:'INSTALLED_RECONCILIATION_ELIGIBLE',code:'INSTALLED_RECOVERY_PREFLIGHT_VERIFIED'},
  requestId:'pc-update-12345678-1234-4234-8234-123456789abc',sourceSha:'a'.repeat(40),
  casDigests:{ledgerSha256:'b'.repeat(64)},
  prearchive:()=>{calls.prearchive++;return true;},
  archive:()=>{calls.archive++;return {status:'fixture-only'};}};
 return {options,calls};
}

test('final read-only preflight checks live evidence but never reserves or archives',()=>{
 const {options,calls}=finalPreflightFixture();
 const result=finishInstalledRecoveryValidation(options);
 assert.deepEqual(calls,{prearchive:1,archive:0});
 assert.equal(result.prearchiveVerified,true);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.changed,false);
 assert.equal(result.leaseArchived,false);
 assert.equal(result.operationalWrites,0);
 assert.deepEqual(result.casDigests,options.casDigests);
});

test('final read-only inspection returns the exact existing verification failure, with no effect',()=>{
 const {options,calls}=finalPreflightFixture();
 options.verdict={status:'RECOVERY_REQUIRED',code:'RECOVERY_OPERATOR_ATTESTATION_UNVERIFIED'};
 assert.throws(()=>finishInstalledRecoveryValidation(options),{code:'RECOVERY_OPERATOR_ATTESTATION_UNVERIFIED'});
 assert.deepEqual(calls,{prearchive:0,archive:0});
});

test('final read-only inspection rejects live CAS drift or an occupied recovery reservation without effects',()=>{
 for(const code of ['INSTALLED_RECOVERY_PREARCHIVE_CAS_DRIFT','INSTALLED_RECOVERY_OTHER_CLAIM_ACTIVE']){
  const {options,calls}=finalPreflightFixture();
  options.prearchive=()=>{calls.prearchive++;throw Object.assign(Error(code),{code});};
  assert.throws(()=>finishInstalledRecoveryValidation(options),{code});
  assert.deepEqual(calls,{prearchive:1,archive:0});
 }
 const {options,calls}=finalPreflightFixture();
 options.prearchive=()=>false;
 assert.throws(()=>finishInstalledRecoveryValidation(options),{code:'INSTALLED_RECOVERY_PREARCHIVE_UNVERIFIED'});
 assert.equal(calls.archive,0);
});

test('legacy fixed inspection and reconcile preserve their distinct paths',()=>{
 const read=finalPreflightFixture('FIXED_READONLY');
 assert.equal(finishInstalledRecoveryValidation(read.options).changed,false);
 assert.deepEqual(read.calls,{prearchive:0,archive:0});
 const effect=finalPreflightFixture('RECONCILE');
 assert.deepEqual(finishInstalledRecoveryValidation(effect.options),{status:'fixture-only'});
 assert.deepEqual(effect.calls,{prearchive:0,archive:1});
 const unknown=finalPreflightFixture('LINEAGE_READONLY');
 assert.throws(()=>finishInstalledRecoveryValidation(unknown.options),{code:'INSTALLED_RECOVERY_MODE_INVALID'});
 assert.deepEqual(unknown.calls,{prearchive:0,archive:0});
});

test('final inspection of an inactive lease never authorizes another recovery effect',()=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-final-inspect-'));
 try{
  const id='pc-update-12345678-1234-4234-8234-123456789abc';
  const verdict=classifyInactiveInstalledRecovery(id,'inspect-installed-final',{base});
  assert.equal(verdict.executionAuthorized,false);
  assert.equal(verdict.originalRequestRetried,false);
  assert.notEqual(verdict.status,'INSTALLED_RECONCILIATION_ELIGIBLE');
  assert.deepEqual(fs.readdirSync(base),[]);
 }finally{fs.rmSync(base,{recursive:true,force:true});}
});

import {verifyWatchdogRecoveryBinding} from '../tools/maintenance-recovery.mjs';
function watchdogRecoveryBindingFixture(){
 const stageId='pc-65680000-6667-4b81-9c31-202612100013',originalId='pc-update-65680000-2026-4910-8000-000000000006';
 const source='a'.repeat(40),targetSha='b'.repeat(40),manifestSha='c'.repeat(64),issueNumber=6672;
 const body=JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId:stageId,
  chatId:'chat-recovery-test',operation:'controller-installed-recovery',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
  targetControllerSha:targetSha,approvalManifestSha256:manifestSha,originalRequestId:originalId});
 const now=Date.parse('2026-12-10T13:00:00Z');
 return {stageId,originalId,source,targetSha,manifestSha,now,workerPid:20,
  stage:{sourceSha:source,specSha256:manifestSha,mainSha:'d'.repeat(40)},
  record:{schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',requestId:stageId,originalRequestId:originalId,
   issueNumber,status:'RUNNING',code:'RECOVERY_LANE_CLAIMED',bodyDigest:createHash('sha256').update(body).digest('hex')},
  claim:{requestId:stageId,originalRequestId:originalId,issueNumber},
  issue:{number:issueNumber,state:'open',title:'pc-independent-controller-recovery',user:{login:'ansqhd5774-Choi',id:327938088},
   labels:[{name:'pc-maintenance'}],body},
  installed:{sha256:'e'.repeat(64),recoveryLane:{schema:'ZGMINI_INDEPENDENT_RECOVERY_LANE_V1',sourceSha:'f'.repeat(40),sha256:'1'.repeat(64)}},
  owner:{pid:10,nonce:'12345678-1234-4234-8234-123456789abc'},
  heartbeat:{pid:20,watchdogPid:10,sourceSha:'f'.repeat(40),bindingStatus:'BOUND',phase:'POLLING',status:'LISTENING',at:'2026-12-10T12:59:55Z'}};
}
test('Watchdog recovery binding admits only exact active request and effect identity',()=>{
 assert.equal(verifyWatchdogRecoveryBinding(watchdogRecoveryBindingFixture()),true);
});
for(const [name,mutate] of [
 ['old unknown effect',f=>f.record.status='UNKNOWN'],
 ['unclaimed request',f=>f.record.code='QUEUED'],
 ['missing claim',f=>delete f.claim],
 ['different claim',f=>f.claim.requestId='pc-other'],
 ['different original',f=>f.claim.originalRequestId='pc-update-other'],
 ['different issue',f=>f.claim.issueNumber++],
 ['revoked issue',f=>f.issue.state='closed'],
 ['wrong owner',f=>f.issue.user.id=1],
 ['missing label',f=>f.issue.labels=[]],
 ['changed body',f=>f.issue.body+=' '],
 ['wrong staged source',f=>f.stage.sourceSha='0'.repeat(40)],
 ['wrong manifest',f=>f.stage.specSha256='0'.repeat(64)],
 ['unbound worker',f=>f.heartbeat.bindingStatus='UNKNOWN'],
 ['idle worker',f=>f.heartbeat.phase='IDLE'],
 ['wrong worker',f=>f.heartbeat.pid++],
 ['wrong Watchdog',f=>f.heartbeat.watchdogPid++],
 ['wrong worker source',f=>f.heartbeat.sourceSha='0'.repeat(40)],
 ['stale heartbeat',f=>f.now+=60000],
 ['future heartbeat',f=>f.now-=60000],
 ['invalid nonce',f=>f.owner.nonce='bad'],
 ['unexpected path',f=>f.stageId='../other'],
])test('Watchdog recovery binding rejects '+name,()=>{const f=watchdogRecoveryBindingFixture();mutate(f);assert.equal(verifyWatchdogRecoveryBinding(f),false);});
test('Watchdog origin opt-in preserves desktop policy and requires a positive WMI response',()=>{
 const s=fs.readFileSync(new URL('../tools/maintenance-recovery.mjs',import.meta.url),'utf8');
 const block=s.slice(s.indexOf('function verifyInstalledRecoveryOrigin('),s.indexOf('async function reconcileInstalledRecoveryFixed('));
 assert.match(block,/approval\.watchdogOrigin!=='ATTEST_RECOVERY_V1'/);
 assert.match(block,/verifyRecoveryOperator\(0,\{sourceDesktopAncestry:id===REC5259\}\)/);
 assert.match(block,/WATCHDOG_RECOVERY_CHILD_ATTESTED/);
 assert.match(block,/policy\.sourceSha\+':\\?'\+gitPath|policy\.sourceSha\+':'\+gitPath/);
 assert.match(block,/RECOVERY_WATCHDOG_ORIGIN_APPROVAL_DRIFT/);
 assert.match(s,/if\(origin==='WATCHDOG'\)need\(verifyOrigin\(\)==='WATCHDOG'/);
});

import {classifyInstalledContinuation} from '../tools/maintenance-recovery.mjs';
function continuationFixture(){
 const id='pc-update-65680000-2026-4910-8000-000000000006',requestId='pc-65680000-6667-4b81-9c31-202612100013';
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const bytes=o=>Buffer.from(JSON.stringify(o));
 const old={schema:'ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2',approved:true,operation:'RECONCILE_INSTALLED',
  requestId:id,issueNumber:6650,sourceSha:'a'.repeat(40),targetControllerSha:'b'.repeat(40),
  approvedCurrentWriterConfigSha256:'c'.repeat(64),casDigests:{writerSha256:'c'.repeat(64)},postcheck:{issueNumber:6653},proof:{issueNumber:6664}};
 const originalApprovalBytes=bytes(old),originalApprovalSha256=hash(originalApprovalBytes);
 const body=JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId,chatId:'chat-recovery-test',
  operation:'controller-installed-recovery',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
  targetControllerSha:old.targetControllerSha,approvalManifestSha256:originalApprovalSha256,originalRequestId:id});
 const receiptBytes=bytes({schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',requestId,originalRequestId:id,
  issueNumber:6672,status:'UNKNOWN',code:'RECOVERY_LANE_RESULT_NOT_VERIFIED',bodyDigest:hash(body),at:'2026-12-10T12:55:28.393Z'});
 const claimBytes=bytes({requestId,issueNumber:6672,originalRequestId:id});
 const approval={...structuredClone(old),sourceSha:'d'.repeat(40),continuation:{schema:'ZGMINI_INSTALLED_RECOVERY_CONTINUATION_V1',
  requestId,issueNumber:6672,originalApprovalSha256,receiptSha256:hash(receiptBytes),claimSha256:hash(claimBytes)}};
 return {approval,originalApproval:old,originalApprovalBytes,receiptBytes,claimBytes,
  issue:{number:6672,state:'open',title:'pc-independent-controller-recovery',user:{id:327938088,login:'ansqhd5774-Choi'},
   labels:[{name:'pc-maintenance'}],body},stage:{sourceSha:old.sourceSha,specSha256:originalApprovalSha256},
  archiveEntries:[],reservationAbsent:true,journalAbsent:true,oldChildAbsent:true,oldSourceVerified:true,installLeasePresent:true};
}
test('continuation classifier positively verifies exact pre-effect boundary but grants no execution authority',()=>{
 const f=continuationFixture();
 const result=classifyInstalledContinuation(f);
 assert.equal(result.status,'PRE_EFFECT_BOUNDARY_VERIFIED');
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.changed,false);
});
for(const [name,mutate] of [
 ['prior PREPARED record',f=>f.archiveEntries=['original-installed-prepared.json']],
 ['prior archive',f=>f.archiveEntries=['original-installed.lease']],
 ['prior complete record',f=>f.archiveEntries=['original-installed.complete.json']],
 ['unreadable inventory',f=>f.archiveEntries=null],
 ['active reservation',f=>f.reservationAbsent=false],
 ['unknown reservation',f=>f.reservationAbsent=null],
 ['prior continuation',f=>f.journalAbsent=false],
 ['live old child',f=>f.oldChildAbsent=false],
 ['unknown child',f=>f.oldChildAbsent=null],
 ['original lease missing',f=>f.installLeasePresent=false],
 ['receipt bytes drift',f=>f.receiptBytes=Buffer.concat([f.receiptBytes,Buffer.from(' ')])],
 ['claim bytes drift',f=>f.claimBytes=Buffer.concat([f.claimBytes,Buffer.from(' ')])],
 ['original approval drift',f=>f.originalApprovalBytes=Buffer.concat([f.originalApprovalBytes,Buffer.from(' ')])],
 ['new target',f=>f.approval.targetControllerSha='f'.repeat(40)],
 ['new CAS',f=>f.approval.casDigests.writerSha256='f'.repeat(64)],
 ['new proof',f=>f.approval.proof.issueNumber++],
 ['revoked request',f=>f.issue.state='closed'],
 ['wrong issuer',f=>f.issue.user.id=1],
 ['missing label',f=>f.issue.labels=[]],
 ['changed body',f=>f.issue.body+=' '],
 ['old source drift',f=>f.oldSourceVerified=false],
 ['different stage',f=>f.stage.sourceSha='f'.repeat(40)],
 ['unapproved Watchdog route',f=>f.approval.watchdogOrigin='ATTEST_RECOVERY_V1'],
 ['missing continuation approval',f=>delete f.approval.continuation],
])test('continuation rejects '+name,()=>{
 const f=continuationFixture();mutate(f);
 const r=classifyInstalledContinuation(f);
 assert.equal(r.status,'BLOCKED');assert.equal(r.changed,false);assert.equal(r.executionAuthorized,false);
});
test('continuation rejects a different historical terminal status even with matching digest',()=>{
 const f=continuationFixture(),receipt=JSON.parse(f.receiptBytes);
 receipt.status='PASS';f.receiptBytes=Buffer.from(JSON.stringify(receipt));
 f.approval.continuation.receiptSha256=createHash('sha256').update(f.receiptBytes).digest('hex');
 assert.equal(classifyInstalledContinuation(f).code,'RECOVERY_CONTINUATION_CLAIM_UNVERIFIED');
});
test('continuation routing preserves legacy behavior and separates inspection from effect',()=>{
 assert.equal(installedRecoveryMode('inspect-installed-continuation',false),'FINAL_READONLY');
 assert.equal(installedRecoveryMode('continue-installed',false),'RECONCILE');
 assert.equal(installedRecoveryMode('inspect-installed',false),'LINEAGE_READONLY');
 const s=fs.readFileSync(new URL('../tools/maintenance-recovery.mjs',import.meta.url),'utf8');
 assert.match(s,/prearchive\(\{owned:false\}\);\s+continuation\.begin\(\);/);
 assert.match(s,/fs\.writeFileSync\(journal,journalBytes,\{flag:'wx',mode:0o600\}\)/);
 assert.match(s,/continuation\.verify\(\{owned\}\)/);
 assert.match(s,/RECOVERY_CONTINUATION_DESKTOP_SCOPE_REQUIRED/);
 assert.match(s,/\.continuation\.json/);
});
