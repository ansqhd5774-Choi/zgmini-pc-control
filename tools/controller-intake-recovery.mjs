// Exact #1501 and #1745 RECONNECTED recovery. No install, replay, workflow PUT or rollback.
import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {collectAutomationStatus} from './automation-status.mjs';
import {protectedSnapshot,verifyRecoveryOperator,closeLatestPause,loadApprovedPackage,reconcileMaintenanceBacklog} from './update.mjs';
import {acquireInstallLock,releaseInstallClaim} from '../r17-writer-b/r17-b-claim.mjs';
import {readFixedReadonlyBytes} from '../controller/fixed-readonly-bytes.mjs';

export const REQUEST='pc-update-95a0c24a-e0eb-4ad5-a250-559750f8450b';
export const REQUEST1979='pc-update-6ca8cf47-2f0d-4dfa-b520-df377c1d38fe';
export const REQUEST1745='pc-update-45b549d0-f233-40eb-9075-02942c25f8cd';
const root='E:/ZGmini/automation/pc-maintenance',control='E:/ZGmini/automation/pc-control';
const repository='ansqhd5774-Choi/zgmini-pc-control';
const repo=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const digest=b=>createHash('sha256').update(b).digest('hex');
const need=(v,c)=>{if(!v)throw Object.assign(Error(c),{code:c});};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const alive=p=>{try{process.kill(p,0);return true;}catch(e){return e.code==='ESRCH'?false:null;}};
const gh=(route)=>JSON.parse(execFileSync('C:/Program Files/GitHub CLI/gh.exe',
 ['api',route.startsWith('search/')?route:`repos/${repository}/${route}`],
 {windowsHide:true,encoding:'utf8',timeout:30000,maxBuffer:4e6}));
const put=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n',{flag:'wx',mode:0o600});
const dependencies=['tools/controller-intake-recovery.mjs','tools/automation-status.mjs',
 'tools/update.mjs','tools/maintenance-apply.mjs','tools/maintenance-contract.mjs',
 'tools/maintenance-lock.mjs','tools/source-bundle-register.mjs'];

// New pre-switch recovery contract. This is deliberately not an alias for
// installed-state reconciliation: the rejected target was never installed.
// The original missing protection baseline remains missing and the original
// ledger remains RECOVERY_REQUIRED. A separately pinned current-state proof
// is required. The coordinator has no CLI/admission route until its trusted
// Windows evidence/authorization ports are bound by the independent lane.
export const REQUEST5667='pc-update-18830000-5665-4cf1-9a31-202612040001';
const PREVIOUS5667='f26d3c07ee4db79270659e4b048592904bbf6537';
const TARGET5667='c98646d1cf7c26993058a386d9ce7a7d69136ac2';
const CURRENT_KEYS=['ledger','owner','marker','backlog','host','snapshot','historicalProtection','writerProof','currentProtection','originalApproval'];
const sha64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const exactCas=(a,b)=>a&&b&&Object.keys(a).length===CURRENT_KEYS.length&&
 Object.keys(b).length===CURRENT_KEYS.length&&CURRENT_KEYS.every(k=>sha64(a[k])&&a[k]===b[k]);
// Fixed successful effects between #5620 and the failed Controller update.
const WRITER5667=Object.freeze([
 [5635,'18320000-5631-4db6-9c31-202612040001','48027dcaab10c9a27f3f57412acb6aaa40e1ac13cef774bf1b022d47ed623fa7','757deb8299ca6ed367ca4e567896530146c66b79032b19989034635ede422303','e424aa5bedf307ae51904a017cb81f2d51bf5952','d1c838515f5204deb1ead27a8a095468e21e48ae',3],
 [5651,'b5644000-1884-4e1f-9a60-202612040002','14e55309aea16409ba74a6dc6eab41f3d732cc4e91b0297899e5712d16883b4a','310c4a2e92fd02863eb0e09702ffc3c0971f87043967ef9c6a061e6e1e5acd47','791472fbc942d420fb5d6ed4c6015e2b5703ab61','67434c62b48a8a2acccf135b3508489c713109ad',6],
 [5654,'18320000-5652-4db6-9c31-202612040001','f42e1e7383fcfbadfc71e672bccb0d53eff9223a2c990b51ff58202ca969cf25','6c015d0067795933e42e9c5090b7bc7702e546dfc2ec419f2ec91a3b90f8db25','f79b187d07d5a7c4ed7bf9d74a168c0cf189eaae','80160b8b44a3f175bc1786554d4c1ee6f443b1d8',1],
 [5666,'b5663000-1903-4e1f-9a60-202612040002','e52167986f1f724110b8808b2583ad6b6aa01cfa974f3920c7e45aad6c313812','310384cd0cb99d5b511486d6201fd6356f94688f9e978da162f1288ca5e757c8','067bb3b9e080b71e3790f2da807cc03bed5d59fc','34d507594c93385efb9409b474b5fddb038b23fb',5]
].map(Object.freeze));
const HIST5667='pc-update-012bd5ca-0ee4-44bd-bc69-c2368b42ff63';
const writerRoot5667='E:/ZGmini/data/pc-writer';
const writerSource5667='E:/ZGmini/projects/zgmini-earnings-history-pc-release';
const sha40=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const switchConfig=(before,from,to)=>{
 const text=before.toString('utf8'),matches=[...text.matchAll(/"source"\s*:\s*"([a-f0-9]{40})"/gi)];
 need(Buffer.from(text,'utf8').equals(before)&&matches.length===1&&matches[0][1]===from&&
  JSON.parse(text).source===from&&sha40(from)&&sha40(to)&&from!==to,'PRE_SWITCH_WRITER_CONFIG_FORMAT');
 const m=matches[0],next=text.slice(0,m.index)+m[0].replace(from,to)+text.slice(m.index+m[0].length);
 need(JSON.stringify({...JSON.parse(text),source:to})===JSON.stringify(JSON.parse(next)),'PRE_SWITCH_WRITER_CONFIG_SCOPE');
 return Buffer.from(next);
};
// No raw config, Task XML, or proof hash is returned by the public projection.
// The trusted local adapter can use the private evidence directly.
export function verify5667WriterChain({baselineDigest,currentBytes,writerHead,readBytes,readIssue,readReceipt,historicalAt,failureAt}){
 let expectedDigest=baselineDigest,previousAt=Date.parse(historicalAt),previousTarget=null;
 const records=[];
 need(sha64(expectedDigest)&&Buffer.isBuffer(currentBytes)&&Number.isFinite(previousAt)&&Number.isFinite(Date.parse(failureAt)),'PRE_SWITCH_WRITER_CHAIN_INPUT');
 for(const [issueNumber,requestId,effect,manifest,target,candidate,count] of WRITER5667){
  const issue=readIssue(issueNumber),body=JSON.parse(issue.body),receipt=readReceipt(requestId);
  need(issue.number===issueNumber&&issue.state==='closed'&&issue.user?.id===327938088&&issue.user?.login==='ansqhd5774-Choi'&&
   issue.title==='pc-writer-source-install'&&body.schema==='ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1'&&
   body.operation==='pc-writer-source-install'&&body.controlRepository===repository&&body.requestId===requestId&&body.effectSha256===effect&&
   receipt.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'&&receipt.requestId===requestId&&receipt.status==='SUCCEEDED'&&
   receipt.code==='WRITER_B_INSTALLED_VERIFIED'&&receipt.writerStatus==='WRITER_B_INSTALLED_VERIFIED'&&
   receipt.writerEffectSha256===effect&&receipt.writerManifestSha256===manifest&&receipt.writerSourceSha===target&&
   receipt.writerCandidateSourceSha===candidate&&receipt.writerFileCount===count,'PRE_SWITCH_WRITER_RECEIPT_UNVERIFIED');
  const dir=path.join(writerRoot5667,'writer-b-install-once',requestId);
  const take=(file,limit)=>readBytes(file,writerRoot5667,limit);
  const raw={claim:take(path.join(writerRoot5667,'writer-b-install-once','effect-'+effect+'.json'),4096),
   journal:take(path.join(dir,'journal.jsonl'),32768),preimage:take(path.join(dir,'preimage.json'),65536),
   provenance:take(path.join(dir,'provenance.json'),65536),before:take(path.join(dir,'config.original.bin'),65536)};
  const claim=JSON.parse(raw.claim),pre=JSON.parse(raw.preimage),v=JSON.parse(raw.provenance);
  need(claim.schema==='ZGMINI_WRITER_SCOPED_EFFECT_CLAIM_V1'&&claim.requestId===requestId&&claim.effectSha256===effect&&
   pre.requestId===requestId&&pre.manifestSha256===manifest&&sha40(pre.head)&&
   (previousTarget===null||pre.head===previousTarget)&&pre.originalConfigSha256===expectedDigest&&digest(raw.before)===expectedDigest&&
   v.schema==='ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1'&&v.localOnly===true&&v.mode==='LOCAL_OVERLAY'&&
   v.requestId===requestId&&v.manifestSha===manifest&&v.baseHead===pre.head&&v.preparedLocalSha===target&&v.candidateSourceSha===candidate&&
   v.localRef==='refs/heads/writer-b/'+requestId&&v.changedPaths?.length===count,'PRE_SWITCH_WRITER_CHAIN_DISCONTINUITY');
  const journal=raw.journal.toString('utf8');
  need(journal.endsWith('\n'),'PRE_SWITCH_WRITER_JOURNAL_PARTIAL');
  const entries=journal.trimEnd().split('\n').map(x=>JSON.parse(x));
  const phases=entries.map(x=>x.phase??x.status),times=entries.map(x=>Date.parse(x.at));
  const order=['BACKED_UP','STAGED','TASK_PAUSED','SOURCE_SWITCHED','CONFIG_SWITCHED','CORE_RESUMED','FINALIZED'];
  need(entries.length<=64&&phases[0]==='CLAIMED'&&phases.at(-1)==='FINALIZED'&&
   times.every((x,i)=>Number.isFinite(x)&&x>=previousAt&&(!i||x>=times[i-1]))&&
   order.every((p,i)=>phases.includes(p)&&phases.indexOf(p)===phases.lastIndexOf(p)&&(!i||phases.indexOf(p)>phases.indexOf(order[i-1])))&&
   !phases.some(p=>/ROLLBACK|ROLLED_BACK|RECOVERY_REQUIRED/.test(p))&&
   times[phases.indexOf('CONFIG_SWITCHED')]<=Date.parse(failureAt),'PRE_SWITCH_WRITER_JOURNAL_UNVERIFIED');
  expectedDigest=digest(switchConfig(raw.before,pre.head,target));previousTarget=target;previousAt=times.at(-1);
  records.push({issueNumber,requestId,receipt:digest(JSON.stringify(receipt)),issueBody:digest(issue.body),
   ...Object.fromEntries(Object.entries(raw).map(([k,b])=>[k,digest(b)]))});
 }
 need(writerHead===previousTarget&&JSON.parse(currentBytes).source===previousTarget&&digest(currentBytes)===expectedDigest,
  'PRE_SWITCH_WRITER_CURRENT_DRIFT');
 return {verified:true,issues:records.map(x=>x.issueNumber),proofDigest:digest(JSON.stringify(records))};
}

export function collect5667PreSwitchEvidence({readBytes,loadPackage,readIssue,readReceipt,status,protectedProbe,writerHead,ownerAlive,noOtherRecoveryClaim}){
 const backup=path.join(control,'backups','controller-update-'+REQUEST5667);
 const historical=path.join(control,'backups','controller-update-'+HIST5667);
 const readRoot=(p,r,max=131072)=>readBytes(p,r,max);
 const collect=()=>{
  const bytes={
   ledger:readRoot(path.join(root,'ledger',REQUEST5667+'.json'),root),
   owner:readRoot(path.join(root,'leases/controller-install/owner.json'),root,4096),
   marker:readRoot(path.join(root,'leases/controller-install/RECOVERY_REQUIRED.json'),root,4096),
   backlog:readRoot(path.join(root,'backlog',REQUEST5667+'.json'),root),
   host:readRoot(path.join(control,'host.json'),control,65536),
   snapshot:readRoot(path.join(backup,'snapshot/host.json'),control,65536),
   historicalProtection:readRoot(path.join(historical,'PROTECTED_BEFORE.json'),control,65536),
   originalApproval:readRoot(path.join(root,'approved',REQUEST5667+'.json'),root)
  };
  const original=loadPackage(REQUEST5667),prior=loadPackage(HIST5667);
  const priorLedger=JSON.parse(readRoot(path.join(root,'ledger',HIST5667+'.json'),root));
  const l=JSON.parse(bytes.ledger),owner=JSON.parse(bytes.owner),marker=JSON.parse(bytes.marker),b=JSON.parse(bytes.backlog),host=JSON.parse(bytes.host);
  need(original.actor==='ansqhd5774-Choi'&&original.issueNumber===5667&&original.issue.requestId===REQUEST5667&&
   original.manifest.installedSha===PREVIOUS5667&&original.manifest.targetSha===TARGET5667&&
   prior.actor==='ansqhd5774-Choi'&&prior.issueNumber===5620&&prior.issue.requestId===HIST5667&&prior.manifest.targetSha===PREVIOUS5667&&
   priorLedger.requestId===HIST5667&&priorLedger.issueNumber===5620&&priorLedger.status==='PASS'&&priorLedger.phase==='PASS'&&
   priorLedger.actualInstalledSha===PREVIOUS5667&&priorLedger.protectedStateUnchanged===true&&priorLedger.workflowEnabled===true,
   'PRE_SWITCH_HISTORICAL_IDENTITY_UNVERIFIED');
  need(host.controllerSourceSha===PREVIOUS5667&&bytes.host.equals(bytes.snapshot)&&
   Object.keys(host.controllerFiles??{}).length>=5&&Object.keys(host.controllerFiles).length<=256,'PRE_SWITCH_HOST_UNVERIFIED');
  for(const [p,h] of Object.entries(host.controllerFiles)){
   need(/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p)&&sha64(h)&&
    digest(readRoot(path.join(control,p),control,4194304))===h&&
    digest(readRoot(path.join(backup,'snapshot',p),control,4194304))===h,'PRE_SWITCH_CONTROLLER_BYTES_UNVERIFIED');
  }
  const baseline=JSON.parse(bytes.historicalProtection),current=protectedProbe();
  need(baseline?.files&&current?.files&&baseline?.tasks&&current?.tasks&&sha64(baseline.files['config.json'])&&
   JSON.stringify(Object.keys(baseline.files).sort())===JSON.stringify(Object.keys(current.files).sort())&&
   JSON.stringify(Object.keys(baseline.tasks).sort())===JSON.stringify(Object.keys(current.tasks).sort())&&
   ['quota-runner.cmd','run-local.cmd'].every(k=>baseline.files[k]===current.files[k])&&
   ['ZGMINI-PC-Local-Core','ZGMINI-PC-Local-Korea','ZGMINI-PC-Iran-Progress-R13'].every(k=>Object.hasOwn(baseline.tasks,k)&&baseline.tasks[k]===current.tasks[k])&&
   Object.keys(baseline.tasks).length===3&&Object.keys(baseline.files).every(k=>['config.json','quota-runner.cmd','run-local.cmd'].includes(k)),
   'PRE_SWITCH_HISTORICAL_OTHER_PROTECTION_DRIFT');
  const currentBytes=readRoot(path.join(writerRoot5667,'config.json'),writerRoot5667,65536);
  need(digest(currentBytes)===current.files['config.json'],'PRE_SWITCH_WRITER_PROTECTION_DRIFT');
  const chain=verify5667WriterChain({baselineDigest:baseline.files['config.json'],currentBytes,writerHead:writerHead(),readBytes:readRoot,readIssue,readReceipt,historicalAt:priorLedger.updatedAt,failureAt:l.updatedAt});
  const missing=readBytes(path.join(backup,'PROTECTED_BEFORE.json'),control,65536,{allowMissing:true})===null;
  need(missing&&Number.isSafeInteger(owner.pid)&&owner.pid>0&&/^[a-f0-9-]{36}$/.test(owner.nonce??'')&&
   marker.requestOwnerPid===owner.pid&&marker.nonce===owner.nonce&&Date.parse(owner.at)<=Date.parse(marker.at)&&
   Math.abs(Date.parse(marker.at)-Date.parse(l.updatedAt))<5000,'PRE_SWITCH_OWNER_OR_BASELINE_DRIFT');
  const cas={...Object.fromEntries(Object.entries(bytes).map(([k,v])=>[k,digest(v)])),
   writerProof:chain.proofDigest,currentProtection:digest(JSON.stringify(current))};
  return {ledger:l,backlog:b,status:status(),identityVerified:true,ownerMarkerCorrelated:true,ownerAlive:ownerAlive(owner.pid),
   originalBaselineMissing:true,originalBaselineReconstructed:false,currentControllerBytesVerified:true,backupControllerBytesVerified:true,
   previousHostBytesEqual:true,noOtherRecoveryClaim:noOtherRecoveryClaim(),historicalIssue:5620,historicalProofVerified:true,
   historicalOtherProtectionEqual:true,writerChainVerified:true,writerIssues:chain.issues,writerFinalized:true,currentWriterSourcePairVerified:true,
   currentProtectionVerified:true,cas};
 };
 const first=collect(),second=collect();
 need(exactCas(first.cas,second.cas)&&first.ownerAlive===false&&second.ownerAlive===false,'PRE_SWITCH_EVIDENCE_CHANGED');
 return second;
}

export function observe5667PreSwitchWindows({claimed=false}={}){
 const readBytes=(file,verifiedRoot,maxBytes,{allowMissing=false}={})=>{
  const x=readFixedReadonlyBytes(file,{verifiedRoot,minBytes:1,maxBytes});
  if(allowMissing&&x.reason==='MISSING')return null;
  need(x.ok===true&&Buffer.isBuffer(x.bytes),'PRE_SWITCH_FIXED_READ_UNVERIFIED');
  return x.bytes;
 };
 return collect5667PreSwitchEvidence({readBytes,
  loadPackage:id=>loadApprovedPackage(id,path.join(root,'approved',id+'.json'),{recovery:true}),
  readIssue:n=>gh('issues/'+n),
  readReceipt:id=>{const x=gh('contents/results/maintenance-'+id+'.json?ref=main');
   need(x.type==='file'&&x.encoding==='base64','PRE_SWITCH_RECEIPT_UNAVAILABLE');return JSON.parse(Buffer.from(x.content,'base64'));},
  status:()=>collectAutomationStatus([]),protectedProbe:protectedSnapshot,
  writerHead:()=>execFileSync('C:/Program Files/Git/cmd/git.exe',['-C',writerSource5667,'-c','core.fsmonitor=false','rev-parse','--verify','HEAD'],{encoding:'utf8',windowsHide:true,timeout:12000,maxBuffer:4096}).trim(),
  ownerAlive:alive,noOtherRecoveryClaim:()=>claimed||!fs.existsSync(path.join(root,'leases/controller-recovery'))});
}

export function plan5667PreSwitchIntakeRecovery(e){
 const l=e?.ledger,b=e?.backlog,s=e?.status;
 need(l?.requestId===REQUEST5667&&l.issueNumber===5667&&l.status==='RECOVERY_REQUIRED'&&
  l.phase==='RECOVERY_REQUIRED'&&l.firstFail==='DRAINED'&&l.failureOperation==='backup'&&
  l.code==='PROTECTED_STATE_DRIFT'&&l.installedShaBefore===PREVIOUS5667&&l.targetSha===TARGET5667&&
  !l.postIssueNumber&&l.intakePaused===true&&l.workflowEnabled===false,'PRE_SWITCH_ORIGINAL_PHASE_UNVERIFIED');
 need(e.identityVerified===true&&e.ownerMarkerCorrelated===true&&e.ownerAlive===false&&
  e.originalBaselineMissing===true&&e.originalBaselineReconstructed===false,
  'PRE_SWITCH_ORIGINAL_IDENTITY_UNVERIFIED');
 need(s?.localControllerState==='HEALTHY'&&s.runnerRegistryState==='ALL_SIX_ONLINE'&&
  s.maintenanceState==='HEALTHY'&&s.workflowState==='disabled_manually'&&
  s.actualControllerSha===PREVIOUS5667&&s.installLock?.held===true&&
  s.installLock.recoveryRequired===true&&e.currentControllerBytesVerified===true&&
  e.backupControllerBytesVerified===true&&e.previousHostBytesEqual===true&&
  e.noOtherRecoveryClaim===true,'PRE_SWITCH_RUNTIME_UNVERIFIED');
 // Historical proof must come from the authenticated successful #5620 and
 // the exact preserved approved Writer transition, not a fabricated #5667
 // preimage. The trusted adapter must prove all four successful Writer
 // transitions from the historical digest to the current config bytes.
 need(e.historicalIssue===5620&&e.historicalProofVerified===true&&
  e.historicalOtherProtectionEqual===true&&e.writerChainVerified===true&&
  JSON.stringify(e.writerIssues)==='[5635,5651,5654,5666]'&&
  e.writerFinalized===true&&e.currentWriterSourcePairVerified===true&&
  e.currentProtectionVerified===true,'PRE_SWITCH_CURRENT_PROTECTION_UNVERIFIED');
 need(b?.schema==='ZGMINI_PC_BACKLOG_V1'&&b.requestId===REQUEST5667&&
  b.pausedAt==='2026-12-03T20:11:14.937Z'&&b.resumedAt===null&&b.windows?.length===1&&
  b.windows[0].pausedAt===b.pausedAt&&b.windows[0].resumedAt===null&&
  b.replays&&typeof b.replays==='object'&&!Array.isArray(b.replays)&&
  Object.keys(b.replays).length===0,'PRE_SWITCH_BACKLOG_UNVERIFIED');
 need(exactCas(e.cas,e.cas),'PRE_SWITCH_CAS_UNVERIFIED');
 return Object.freeze({schema:'ZGMINI_PC_PRE_SWITCH_INTAKE_PLAN_V1',requestId:REQUEST5667,
  issueNumber:5667,actualControllerSha:PREVIOUS5667,rejectedTargetSha:TARGET5667,
  historicalBaselineIssue:5620,originalBaselineMissing:true,originalBaselineReconstructed:false,
  originalLedgerPreserved:true,originalRequestRetried:false,controllerChanged:false,
  writerChanged:false,cas:Object.freeze({...e.cas}),executionAuthorized:false});
}
// Non-operational injectable transaction coordinator. No arbitrary CLI or
// approval shortcut. The independent lane must supply trusted source/Owner
// authorization and the original-effect claim, existing recovery reservation,
// existing Writer mutex, existing resumeIntake/reconcileMaintenanceBacklog
// ports, durable journaling and byte-verified whole-lease archive.
export async function coordinate5667PreSwitchIntakeRecovery(p){
 const names=['observe','authorize','acquire','persistPrepared','resumeIntake','verifyResumed','reconcileBacklog','verifyFinal','archiveLease','persistComplete','release'];
 need(p&&names.every(k=>typeof p[k]==='function'),'PRE_SWITCH_PORTS_REQUIRED');
 const first=plan5667PreSwitchIntakeRecovery(await p.observe());
 const approved=await p.authorize(first);
 need(approved?.schema==='ZGMINI_PC_PRE_SWITCH_INTAKE_APPROVAL_V1'&&approved.approved===true&&
  approved.requestId===first.requestId&&approved.actualControllerSha===first.actualControllerSha&&
  approved.rejectedTargetSha===first.rejectedTargetSha&&exactCas(approved.cas,first.cas),
  'PRE_SWITCH_APPROVAL_MISMATCH');
 let claimed=false,started=false;
 try{
  // No waiting while owning both resources: a busy mutex refuses before effects.
  await p.acquire(first);claimed=true;
  const fresh=plan5667PreSwitchIntakeRecovery(await p.observe({claimed:true}));
  need(exactCas(fresh.cas,first.cas),'PRE_SWITCH_EVIDENCE_CHANGED');
  await p.persistPrepared(first);
  started=true; // Even a lost PUT acknowledgement is an uncertain effect.
  await p.resumeIntake(first);
  need(await p.verifyResumed(first)===true,'PRE_SWITCH_INTAKE_READBACK_FAILED');
  await p.reconcileBacklog(first); // Existing authenticated exact-once replay.
  need(await p.verifyFinal(first)===true,'PRE_SWITCH_FINAL_STATE_UNVERIFIED');
  const archived=await p.archiveLease(first);
  need(archived?.leaseArchived===true&&archived.originalLedgerPreserved===true&&
   archived.ownerMarkerBytesVerified===true,'PRE_SWITCH_ARCHIVE_UNVERIFIED');
  const result={...first,status:'PRE_SWITCH_INTAKE_RECOVERED',workflowEnabled:true,
   backlogReconciled:true,leaseArchived:true,executionAuthorized:false};
  await p.persistComplete(result);
  started=false;return result;
 }finally{
  // A failure after PREPARED preserves reservations and evidence. Reconcile
  // the original outcome rather than submitting or applying another request.
  if(claimed)await p.release({retain:started});
 }
}

export function planIntakeRecovery(e){
 need(e.ledger.requestId===REQUEST&&e.ledger.issueNumber===1501&&
  e.ledger.status==='RECOVERY_REQUIRED'&&e.ledger.firstFail==='RECONNECTED'&&
  e.ledger.failureOperation==='resumeIntake'&&!e.ledger.postIssueNumber,'INTAKE_ORIGINAL_PHASE');
 need(e.identityVerified===true&&e.ownerAlive===false,'INTAKE_OWNER_UNVERIFIED');
 need(e.status.runtimeState==='HEALTHY'&&e.status.maintenanceState==='HEALTHY'&&
  e.status.workflowState==='active'&&e.status.actualControllerSha===e.ledger.targetSha&&
  e.status.installLock.held===true&&e.status.installLock.recoveryRequired===true,
  'INTAKE_RUNTIME_UNVERIFIED');
 need(e.backlog.schema==='ZGMINI_PC_BACKLOG_V1'&&e.backlog.requestId===REQUEST&&
  e.backlog.windows?.length===1&&e.backlog.windows[0].resumedAt===null&&
  Object.keys(e.backlog.replays??{}).length===0,'INTAKE_BACKLOG_NOT_ORIGINAL');
 need(e.protectedTasksSame===true,'INTAKE_PROTECTED_TASK_DRIFT');
 need(e.searchComplete===true&&JSON.stringify([...e.candidates].sort((a,b)=>a-b))==='[1503,1508]',
  'INTAKE_BACKLOG_CANDIDATES_UNVERIFIED');
 const fields=['operation','sourceRepository','sourceBranch','sourceSha'];
 need(fields.every(k=>e.original1503[k]===e.replacement1517[k]),'INTAKE_REPLACEMENT_SCOPE');
 for(const [body,r] of [[e.replacement1517,e.receipt1517],[e.original1508,e.receipt1508]]){
  need(r.schema==='ZGMINI_PC_RESULT_V1'&&r.controlRepository===repository&&
   r.requestId===body.requestId&&r.operation===body.operation&&r.sourceRepository===body.sourceRepository&&
   r.sourceBranch===body.sourceBranch&&r.requestedSourceSha===body.sourceSha&&
   r.protectedStateUnchanged===true&&r.providerCalls===0&&r.operationalWrites===0&&r.d1Writes===0&&
   ['PASS','BLOCKED'].includes(r.status)&&Number.isFinite(Date.parse(r.finishedAt)),'INTAKE_RECEIPT_UNVERIFIED');
 }
 need(e.receipt1508.status==='PASS'&&e.botReceipt1508===true&&e.botReceipt1517===true&&
  e.resultPairsVerified===true,'INTAKE_REMOTE_RECEIPT_UNVERIFIED');
 const resumedAt=e.receipt1508.startedAt;
 need(Number.isFinite(Date.parse(resumedAt))&&Date.parse(resumedAt)>=Date.parse(e.backlog.pausedAt),
  'INTAKE_RESUME_BOUND_INVALID');
 const backlog=closeLatestPause(e.backlog,resumedAt);
 backlog.resumeEvidence={kind:'SUCCESSFUL_DISPATCH_UPPER_BOUND',issueNumber:1508,
  observedAt:e.status.observedAt,exactEnableTimeKnown:false};
 backlog.replays={
  '1503':{status:'SKIPPED_EQUIVALENT_EXECUTION',replacementIssueNumber:1517,
   originalRequestId:e.original1503.requestId,resultStatus:e.receipt1517.status},
  '1508':{status:'SKIPPED_RESULT_PRESENT',originalRequestId:e.original1508.requestId}};
 return {backlog,summary:{schema:'ZGMINI_PC_INTAKE_RECOVERY_V1',requestId:REQUEST,
  status:'INTAKE_RECONCILIATION_ELIGIBLE',actualControllerSha:e.status.actualControllerSha,
  originalLedgerPreserved:true,originalRequestRetried:false,controllerChanged:false,
  workflowChanged:false,replayedRequests:0,providerCalls:0,operationalWrites:0,d1Writes:0,
  protectedStateUnchanged:true,candidateCount:2,replacementIssueNumber:1517,
  replacementFunctionalStatus:e.receipt1517.status,resumeEvidenceIssueNumber:1508}};
}

export function plan1745IntakeRecovery(e){
 need(e.ledger.requestId===REQUEST1745&&e.ledger.issueNumber===1745&&
  e.ledger.status==='RECOVERY_REQUIRED'&&e.ledger.firstFail==='RECONNECTED'&&
  e.ledger.failureOperation==='resumeIntake'&&!e.ledger.postIssueNumber,'INTAKE_ORIGINAL_PHASE');
 need(e.identityVerified===true&&e.ownerAlive===false,'INTAKE_OWNER_UNVERIFIED');
 need(e.status.runtimeState==='HEALTHY'&&e.status.maintenanceState==='HEALTHY'&&
  e.status.workflowState==='active'&&e.status.actualControllerSha===e.ledger.targetSha&&
  e.ledger.targetSha==='e3a495c97d6b40d6d4eea2ff4f586bef46216eb7'&&
  e.status.installLock.held===true&&e.status.installLock.recoveryRequired===true,'INTAKE_RUNTIME_UNVERIFIED');
 need(e.backlog.schema==='ZGMINI_PC_BACKLOG_V1'&&e.backlog.requestId===REQUEST1745&&
  e.backlog.windows?.length===1&&e.backlog.windows[0].resumedAt===null&&
  e.backlog.resumedAt==null&&e.backlog.pausedAt==='2026-11-16T13:24:40.774Z'&&
  e.backlog.windows[0].pausedAt===e.backlog.pausedAt&&
  Object.keys(e.backlog.replays??{}).length===0,'INTAKE_BACKLOG_NOT_ORIGINAL');
 need(e.protectedTasksSame===true,'INTAKE_PROTECTED_TASK_DRIFT');
 need(e.searchComplete===true&&JSON.stringify(e.candidates)==='[1747]','INTAKE_BACKLOG_CANDIDATES_UNVERIFIED');
 const body=e.original1747,r=e.receipt1747;
 need(r.schema==='ZGMINI_PC_RESULT_V1'&&r.controlRepository===repository&&
  r.requestId===body.requestId&&r.operation===body.operation&&body.operation==='core-status'&&
  r.sourceRepository===body.sourceRepository&&r.sourceBranch===body.sourceBranch&&
  r.requestedSourceSha===body.sourceSha&&r.actualExecutionSha===e.ledger.targetSha&&
  r.controlSourceSha===e.ledger.targetSha&&r.protectedStateUnchanged===true&&
  r.providerCalls===0&&r.operationalWrites===0&&r.d1Writes===0&&r.status==='PASS'&&
  r.code==='CORE_READONLY_DIAGNOSIS'&&r.firstFail===null&&
  Number.isFinite(Date.parse(r.finishedAt)),'INTAKE_RECEIPT_UNVERIFIED');
 need(e.botReceipt1747===true&&e.resultPairsVerified===true,'INTAKE_REMOTE_RECEIPT_UNVERIFIED');
 const resumedAt=r.startedAt;
 need(Number.isFinite(Date.parse(resumedAt))&&Date.parse(resumedAt)>=Date.parse(e.backlog.pausedAt)&&
  Date.parse(r.finishedAt)>=Date.parse(resumedAt),'INTAKE_RESUME_BOUND_INVALID');
 const backlog=closeLatestPause(e.backlog,resumedAt);
 backlog.resumeEvidence={kind:'SUCCESSFUL_DISPATCH_UPPER_BOUND',issueNumber:1747,
  observedAt:e.status.observedAt,exactEnableTimeKnown:false};
 backlog.replays={'1747':{status:'SKIPPED_RESULT_PRESENT',originalRequestId:body.requestId}};
 return {backlog,summary:{schema:'ZGMINI_PC_INTAKE_RECOVERY_V1',requestId:REQUEST1745,
  issueNumber:1745,status:'INTAKE_RECONCILIATION_ELIGIBLE',actualControllerSha:e.status.actualControllerSha,
  originalLedgerPreserved:true,originalRequestRetried:false,controllerChanged:false,workflowChanged:false,
  replayedRequests:0,providerCalls:0,operationalWrites:0,d1Writes:0,protectedStateUnchanged:true,
  candidateCount:1,resumeEvidenceIssueNumber:1747}};
}

export function resultPair(issueNumber,basename){
 const i=gh(`issues/${issueNumber}`),body=JSON.parse(i.body);
 need(i.user?.login==='ansqhd5774-Choi'&&i.labels.some(x=>x.name==='pc-job'),'INTAKE_PC_ISSUE_IDENTITY');
 const comments=gh(`issues/${issueNumber}/comments?per_page=100`);
 need(comments.length<100,'INTAKE_COMMENTS_TRUNCATED');
 const file=ext=>gh(`contents/results/${basename}.${ext}?ref=main`);
 const j=file('json'),t=file('txt');
 const raw=Buffer.from(j.content,'base64'),txt=Buffer.from(t.content,'base64').toString('utf8');
 const receipt=JSON.parse(raw);
 need(txt.includes('requestId='+body.requestId)&&txt.includes('status='+receipt.status)&&
  txt.includes('code='+receipt.code),'INTAKE_RESULT_PAIR_MISMATCH');
 const bot=comments.some(x=>x.user?.login==='github-actions[bot]'&&
  x.body.includes('zgmini-pc-result:')&&x.body.includes(`results/${basename}.json`)&&
  x.body.includes(body.requestId));
 if([1747,1985].includes(issueNumber)){
  const match=comments.filter(x=>x.user?.login==='github-actions[bot]'&&
   x.body.includes('zgmini-pc-result:')&&x.body.includes('results/'+basename+'.json'));
  need(match.length===1,'INTAKE_BOT_RECEIPT_AMBIGUOUS');
  const embedded=match[0].body.match(/\x60\x60\x60json\s*([\s\S]*?)\x60\x60\x60/);
  need(embedded&&JSON.stringify(JSON.parse(embedded[1]))===JSON.stringify(receipt),'INTAKE_BOT_RESULT_MISMATCH');
 }
 return {body,receipt,bot};
}

export function collectEvidence(issueNumber=1501){
 const requestId=issueNumber===1745?REQUEST1745:REQUEST;
 const dir=path.join(root,'leases/controller-install');
 const files={ledger:path.join(root,'ledger',requestId+'.json'),owner:path.join(dir,'owner.json'),
  marker:path.join(dir,'RECOVERY_REQUIRED.json'),backlog:path.join(root,'backlog',requestId+'.json'),
  host:path.join(control,'host.json'),baseline:path.join(control,'backups','controller-update-'+requestId,'PROTECTED_BEFORE.json')};
 const bytes=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,fs.readFileSync(p)]));
 const values=Object.fromEntries(Object.entries(bytes).map(([k,b])=>[k,JSON.parse(b)]));
 const status=collectAutomationStatus([]),protectedState=protectedSnapshot();
 const a=issueNumber===1745?resultPair(1747,'43876398674-1-seat-1'):resultPair(1508,'43786853022-1-seat-1');
 const b=issueNumber===1745?null:resultPair(1517,'43789176758-1-seat-4');
 const original=gh('issues/'+issueNumber),body=JSON.parse(original.body),missing=issueNumber===1745?null:gh('issues/1503');
 if(missing)need(missing.user?.login==='ansqhd5774-Choi'&&missing.labels.some(x=>x.name==='pc-job'),'INTAKE_ORIGINAL_PC_ISSUE');
 const from=new Date(Date.parse(values.backlog.pausedAt)-2000).toISOString();
 const to=a.receipt.startedAt;
 const query=`repo:${repository} is:issue label:pc-job created:${from}..${to}`;
 const search=gh('search/issues?q='+encodeURIComponent(query)+'&per_page=100');
 const owner=values.owner,marker=values.marker;
 const identityVerified=original.user?.login==='ansqhd5774-Choi'&&original.title==='pc-controller-update'&&
  body.requestId===requestId&&body.targetControllerSha===values.ledger.targetSha&&
  owner.nonce===marker.nonce&&owner.pid===marker.requestOwnerPid&&
  Number.isSafeInteger(owner.pid)&&owner.pid>0;
 for(const [k,p] of Object.entries(files))need(fs.readFileSync(p).equals(bytes[k]),'INTAKE_EVIDENCE_CHANGED');
 const e={...values,status,identityVerified,ownerAlive:alive(owner.pid),
  protectedTasksSame:JSON.stringify(protectedState.tasks)===JSON.stringify(values.baseline.tasks),
  searchComplete:search.incomplete_results===false&&search.total_count===search.items.length&&search.total_count<100,
  candidates:search.items.map(x=>x.number).sort((a,b)=>a-b),...(issueNumber===1745?{original1747:a.body,receipt1747:a.receipt,botReceipt1747:a.bot}:{original1503:JSON.parse(missing.body),
  replacement1517:b.body,original1508:a.body,receipt1508:a.receipt,receipt1517:b.receipt,
  botReceipt1508:a.bot,botReceipt1517:b.bot}),resultPairsVerified:true};
 const plan=issueNumber===1745?plan1745IntakeRecovery(e):planIntakeRecovery(e);
 return {...plan,files,bytes,hashes:{...Object.fromEntries(Object.entries(bytes).map(([k,b])=>[k,digest(b)])),
  protectedState:digest(JSON.stringify(protectedState))},ownerPid:owner.pid};
}

// Existing independent lane stages this exact source and claims the original
// recovery effect. This entry never installs the rejected Controller target.
export const preSwitch5667SourceFiles=Object.freeze([
 ...dependencies,'controller/fixed-readonly-bytes.mjs','r17-writer-b/r17-b-claim.mjs'
]);
export const commitment5667=cas=>digest(JSON.stringify(CURRENT_KEYS.map(k=>[k,cas[k]])));
export function validate5667RecoveryApproval(a,sourceSha,plan){
 need(a?.schema==='ZGMINI_PC_PRE_SWITCH_INTAKE_APPROVAL_V1'&&a.approved===true&&
  a.operation==='RECONCILE_PRE_SWITCH_INTAKE'&&a.requestId===REQUEST5667&&a.issueNumber===5667&&
  a.targetControllerSha===TARGET5667&&a.actualControllerSha===PREVIOUS5667&&
  a.sourceSha===sourceSha&&a.proofIssueNumber===5692&&
  sha64(a.proofCommitment)&&a.proofCommitment===commitment5667(plan.cas)&&
  Array.isArray(a.files)&&a.files.length===preSwitch5667SourceFiles.length&&
  preSwitch5667SourceFiles.every(p=>a.files.filter(x=>x.path===p&&sha64(x.sha256)).length===1),
  'PRE_SWITCH_APPROVAL_MISMATCH');
 return {...a,rejectedTargetSha:TARGET5667,cas:plan.cas};
}
async function execute5667Windows(mode,sourceSha){
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'INTAKE_OPERATOR_WINDOWS_REQUIRED');
 verifyRecoveryOperator();
 const git=args=>execFileSync('git',args,{cwd:repo,windowsHide:true,maxBuffer:12e6});
 const rel='approvals/maintenance-recoveries/'+REQUEST5667+'.installed.json',raw=git(['show','HEAD:'+rel]);
 need(raw.equals(fs.readFileSync(path.join(repo,rel))),'PRE_SWITCH_APPROVAL_UNCOMMITTED');
 const spec=JSON.parse(raw);
 git(['merge-base','--is-ancestor',sourceSha,'HEAD']);
 const first=plan5667PreSwitchIntakeRecovery(observe5667PreSwitchWindows());
 validate5667RecoveryApproval(spec,sourceSha,first);
 for(const p of preSwitch5667SourceFiles){
  const pin=spec.files.find(x=>x.path===p).sha256;
  need(digest(git(['show',sourceSha+':'+p]))===pin&&digest(fs.readFileSync(path.join(repo,p)))===pin,
   'PRE_SWITCH_SOURCE_DRIFT');
 }
 const publicProof={status:'PRE_SWITCH_CURRENT_STATE_PROOF_VERIFIED',requestId:REQUEST5667,
  actualControllerSha:PREVIOUS5667,targetControllerSha:TARGET5667,proofCommitment:spec.proofCommitment,
  changed:false,recoveryAuthorized:false};
 if(mode==='inspect-preswitch')return publicProof;
 // Reuse the original effect key, immutable Owner request, and Main approval.
 const effect=path.join(root,'requests','effect-'+digest('INSTALLED_RECOVERY:'+REQUEST5667)+'.json');
 const effectBytes=fs.readFileSync(effect),claim=JSON.parse(effectBytes);
 const verifyRequest=()=>{
  const i=gh('issues/'+claim.issueNumber),body=JSON.parse(i.body);
  const live=gh('contents/'+rel+'?ref=main');
  need(i.state==='open'&&i.title==='pc-independent-controller-recovery'&&i.user?.id===327938088&&
   i.labels?.some(x=>x.name==='pc-maintenance')&&claim.originalRequestId===REQUEST5667&&
   body.schema==='ZGMINI_PC_MAINTENANCE_REQUEST_V1'&&body.operation==='controller-installed-recovery'&&
   body.controlRepository===repository&&body.requestId===claim.requestId&&body.originalRequestId===REQUEST5667&&
   body.targetControllerSha===TARGET5667&&body.approvalManifestSha256===digest(raw)&&
   live.type==='file'&&Buffer.from(live.content,'base64').equals(raw)&&fs.readFileSync(effect).equals(effectBytes),
   'PRE_SWITCH_REQUEST_OR_EFFECT_UNVERIFIED');
 };
 verifyRequest();
 const lock=path.join(writerRoot5667,'writer-source-install.lock'),journalRoot=path.join(writerRoot5667,'writer-b-install-once');
 const reservation=path.join(root,'leases/controller-recovery'),reservationFile=path.join(reservation,'owner.json');
 const install=path.join(root,'leases/controller-install'),backlogFile=path.join(root,'backlog',REQUEST5667+'.json');
 const nonce=randomUUID(),out=path.join(root,'recovery'),stem=REQUEST5667+'-preswitch-'+nonce,record=path.join(out,stem+'.json'),archive=path.join(out,stem+'.lease');
 let writer=null,reserved=false,originalBacklog,archived=false,finalBacklog;
 const owned=()=>{
  need(reserved&&read(reservationFile).nonce===nonce&&writer&&fs.readFileSync(lock,'utf8')===claim.requestId,'PRE_SWITCH_RECOVERY_CLAIM_CHANGED');
 };
 const release=retain=>{
  if(writer){releaseInstallClaim({fd:writer.fd,sharedLock:lock,requestId:claim.requestId,retain});writer=null;}
  if(reserved&&!retain){need(read(reservationFile).nonce===nonce,'PRE_SWITCH_RECOVERY_CLAIM_CHANGED');fs.unlinkSync(reservationFile);fs.rmdirSync(reservation);reserved=false;}
 };
 const finalProof=plan=>{
  owned();
  const e=observe5667PreSwitchWindows({claimed:true});
  return CURRENT_KEYS.filter(k=>k!=='backlog').every(k=>e.cas[k]===plan.cas[k])&&
   e.ownerAlive===false&&e.status.runtimeState==='HEALTHY'&&e.status.maintenanceState==='HEALTHY'&&e.status.workflowState==='active'&&
   e.status.actualControllerSha===PREVIOUS5667&&e.status.installLock.held===true&&
   e.backlog.windows?.length===1&&!!e.backlog.windows[0].resumedAt&&
   Object.values(e.backlog.replays).every(x=>['DONE','SKIPPED_RESULT_PRESENT','REJECTED_INVALID_ORIGINAL'].includes(x.status));
 };
 const result=await coordinate5667PreSwitchIntakeRecovery({
  observe:opts=>observe5667PreSwitchWindows(opts),
  authorize:plan=>validate5667RecoveryApproval(spec,sourceSha,plan),
  acquire:()=>{
   fs.mkdirSync(reservation);reserved=true;
   try{
    put(reservationFile,{pid:process.pid,nonce,requestId:REQUEST5667});
    writer=acquireInstallLock({journalRoot,requestId:claim.requestId,sharedLock:lock});
    owned();
   }catch(e){if(fs.existsSync(reservationFile))release(false);throw e;}
  },
  persistPrepared:plan=>{
   owned();verifyRequest();
   originalBacklog=fs.readFileSync(backlogFile);
   need(digest(originalBacklog)===plan.cas.backlog,'PRE_SWITCH_BACKLOG_CHANGED');
   fs.mkdirSync(out,{recursive:true});
   put(record,{...plan,sourceSha,proofCommitment:spec.proofCommitment,recoveryRequestId:claim.requestId,status:'PREPARED',at:new Date().toISOString()});
   fs.writeFileSync(record+'.original-backlog.json',originalBacklog,{flag:'wx',mode:0o600});
  },
  resumeIntake:async plan=>{
   owned();verifyRequest();
   need(gh('actions/workflows/pc-job.yml').state==='disabled_manually'&&fs.readFileSync(backlogFile).equals(originalBacklog),'PRE_SWITCH_INTAKE_CHANGED');
   execFileSync('C:/Program Files/GitHub CLI/gh.exe',['api','--method','PUT','repos/'+repository+'/actions/workflows/pc-job.yml/enable'],{windowsHide:true,timeout:30000,maxBuffer:4096});
  },
  verifyResumed:()=>gh('actions/workflows/pc-job.yml').state==='active',
  reconcileBacklog:()=>{
   owned();
   need(fs.readFileSync(backlogFile).equals(originalBacklog),'PRE_SWITCH_BACKLOG_CHANGED');
   const next=closeLatestPause(JSON.parse(originalBacklog),new Date().toISOString()),tmp=backlogFile+'.preswitch-'+nonce+'.tmp';
   put(tmp,next);fs.renameSync(tmp,backlogFile);
   need(JSON.stringify(read(backlogFile))===JSON.stringify(next),'PRE_SWITCH_BACKLOG_READBACK_FAILED');
   reconcileMaintenanceBacklog({backlogFile,requestId:REQUEST5667});
  },
  verifyFinal:plan=>finalProof(plan),
  archiveLease:plan=>{
   need(finalProof(plan),'PRE_SWITCH_FINAL_STATE_UNVERIFIED');
   finalBacklog=read(backlogFile);
   put(record+'.archive-prepared.json',{requestId:REQUEST5667,archiveName:path.basename(archive),proofCommitment:spec.proofCommitment});
   fs.renameSync(install,archive);archived=true;
   const same=digest(fs.readFileSync(path.join(archive,'owner.json')))===plan.cas.owner&&
    digest(fs.readFileSync(path.join(archive,'RECOVERY_REQUIRED.json')))===plan.cas.marker&&
    !fs.existsSync(install);
   return {leaseArchived:archived,originalLedgerPreserved:digest(fs.readFileSync(path.join(root,'ledger',REQUEST5667+'.json')))===plan.cas.ledger,ownerMarkerBytesVerified:same};
  },
  persistComplete:r=>put(record+'.complete.json',{...r,sourceSha,proofCommitment:spec.proofCommitment,recoveryRequestId:claim.requestId,
   archiveName:path.basename(archive),backlogSha256:digest(fs.readFileSync(backlogFile)),
   replayCount:Object.keys(finalBacklog.replays).length,at:new Date().toISOString()}),
  release:({retain})=>release(retain)
 });
 return {status:result.status,code:'PRE_SWITCH_INTAKE_RECOVERED',requestId:REQUEST5667,actualControllerSha:PREVIOUS5667,
  originalRequestRetried:false,originalLedgerPreserved:true,leaseArchived:true,workflowEnabled:true,backlogReconciled:true,
  proofCommitment:spec.proofCommitment};
}

export async function main(args=process.argv.slice(2)){
 if(args.length===3&&['inspect-resumed-5667','complete-resumed-5667'].includes(args[0])&&args[1]==='--source-sha'&&sha40(args[2])){
  const sourceSha=args[2];
  if(args[0]==='inspect-resumed-5667'){const e=inspect5667PostResumeWindows();return {status:'PRE_SWITCH_POST_RESUME_VERIFIED',sourceSha,requestId:REQUEST5667,recordName:e.recordName,hashes:e.hashes};}
  const rel='approvals/maintenance-recoveries/'+REQUEST5667+'.preswitch-resume.json';
  const bytes=fs.readFileSync(path.join(repo,rel)),a=JSON.parse(bytes),remote=gh('contents/'+rel+'?ref=main');
  need(remote.type==='file'&&Buffer.from(remote.content??'','base64').equals(bytes)&&a.sourceSha===sourceSha,'PRE_SWITCH_RESUME_MAIN_APPROVAL_DRIFT');
  for(const f of a.files??[]){need(preSwitch5667SourceFiles.includes(f.path)&&digest(fs.readFileSync(path.join(repo,f.path)))===f.sha256&&digest(execFileSync('git',['show',sourceSha+':'+f.path],{cwd:repo,windowsHide:true}))===f.sha256,'PRE_SWITCH_RESUME_SOURCE_DRIFT');}
  need(a.files?.length===preSwitch5667SourceFiles.length&&new Set(a.files.map(f=>f.path)).size===a.files.length,'PRE_SWITCH_RESUME_SOURCE_SET_INVALID');
  return complete5667PostResumeWindows({sourceSha,approval:a});
 }

 if(args.length===3&&['inspect-preswitch','reconcile-preswitch'].includes(args[0])&&args[1]==='--source-sha'&&sha40(args[2]))return execute5667Windows(args[0],args[2]);
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'INTAKE_OPERATOR_WINDOWS_REQUIRED');
 const issueNumber=args.length===5&&args[3]==='--issue'&&args[4]==='1745'?1745:1501;
 need((args.length===3||issueNumber===1745)&&['inspect','apply'].includes(args[0])&&args[1]==='--source-sha'&&
  /^[a-f0-9]{40}$/.test(args[2]),'INTAKE_USAGE');
 const [mode,,sourceSha]=args;
 const git=a=>execFileSync('git',a,{cwd:repo,windowsHide:true,maxBuffer:12e6});
 git(['merge-base','--is-ancestor',sourceSha,'HEAD']);
 const fileHashes=Object.fromEntries(dependencies.map(p=>{
  const pinned=git(['show',sourceSha+':'+p]);
  need(digest(pinned)===digest(fs.readFileSync(path.join(repo,p))),'INTAKE_SOURCE_DRIFT');
  return [p,digest(pinned)];
 }));
 const e=collectEvidence(issueNumber);
 const proposal={...e.summary,sourceSha,hashes:e.hashes,fileHashes};
 if(mode==='inspect')return proposal;
 verifyRecoveryOperator();
 const requestId=issueNumber===1745?REQUEST1745:REQUEST;
 const rel=`approvals/maintenance-recoveries/${requestId}.intake.json`;
 const raw=fs.readFileSync(path.join(repo,rel)),approval=JSON.parse(raw);
 need(digest(raw)===digest(git(['show','HEAD:'+rel])),'INTAKE_APPROVAL_UNCOMMITTED');
 need(approval.schema==='ZGMINI_PC_INTAKE_RECOVERY_APPROVAL_V1'&&approval.approved===true&&
  approval.requestId===requestId&&approval.sourceSha===sourceSha&&
  JSON.stringify(approval.hashes)===JSON.stringify(e.hashes)&&
  JSON.stringify(approval.fileHashes)===JSON.stringify(fileHashes),'INTAKE_APPROVAL_MISMATCH');
 return commitIntakeRecovery({e,proposal,sourceSha,freshEvidence:()=>collectEvidence(issueNumber),
  verifyFinal:()=>{
   const s=collectAutomationStatus([]);
   need(s.runtimeState==='HEALTHY'&&s.maintenanceState==='HEALTHY'&&s.workflowState==='active'&&
    s.actualControllerSha===e.summary.actualControllerSha,'INTAKE_FINAL_RUNTIME_DRIFT');
   need(digest(JSON.stringify(protectedSnapshot()))===e.hashes.protectedState,'INTAKE_FINAL_PROTECTION_DRIFT');
  }});
}

export function commitIntakeRecovery({e,proposal,sourceSha,freshEvidence,verifyFinal,
 rootDir=root,isAlive=alive}){
 const requestId=e.summary.requestId??REQUEST;
 need([REQUEST,REQUEST1745,REQUEST1979].includes(requestId),'INTAKE_REQUEST_UNSUPPORTED');
 const claim=path.join(rootDir,'leases/controller-recovery');fs.mkdirSync(claim);
 const nonce=randomUUID(),claimFile=path.join(claim,'owner.json');
 put(claimFile,{pid:process.pid,nonce,requestId});
 const out=path.join(rootDir,'recovery'),record=path.join(out,requestId+'-intake-'+nonce+'.json');
 fs.mkdirSync(out,{recursive:true});let started=false;
 try{
  const fresh=freshEvidence();
  need(JSON.stringify(fresh.hashes)===JSON.stringify(e.hashes)&&isAlive(e.ownerPid)===false,'INTAKE_EVIDENCE_CHANGED');
  put(record,{...proposal,status:'PREPARED',at:new Date().toISOString()});
  fs.writeFileSync(record+'.original-backlog.json',e.bytes.backlog,{flag:'wx',mode:0o600});
  // Durable PREPARED and claim precede the first operational bookkeeping write.
  started=true;
  const tmp=e.files.backlog+'.intake-'+nonce+'.tmp';put(tmp,e.backlog);
  need(fs.readFileSync(e.files.backlog).equals(e.bytes.backlog),'INTAKE_BACKLOG_CHANGED');
  fs.renameSync(tmp,e.files.backlog);
  need(JSON.stringify(read(e.files.backlog))===JSON.stringify(e.backlog),'INTAKE_BACKLOG_READBACK');
  verifyFinal();
  for(const k of ['ledger','owner','marker','host','baseline'])
   need(fs.readFileSync(e.files[k]).equals(e.bytes[k]),'INTAKE_FINAL_IDENTITY_DRIFT');
  need(isAlive(e.ownerPid)===false,'INTAKE_OWNER_REVIVED');
  const archive=path.join(out,requestId+'-intake-'+nonce+'.lease');
  put(record+'.archive-prepared.json',{...proposal,status:'ARCHIVE_PREPARED',archiveName:path.basename(archive)});
  fs.renameSync(path.join(rootDir,'leases/controller-install'),archive);
  const result={...e.summary,status:'INTAKE_RECOVERED_EXISTING_CONTROLLER_PRESERVED',sourceSha,
   leaseArchived:true,archiveName:path.basename(archive),maintenanceBookkeepingWrites:2,
   at:new Date().toISOString()};
  put(record+'.complete.json',result);
  started=false;return result;
 }finally{
  // Any uncertain write preserves the reservation and durable evidence. No retry.
  if(!started){need(read(claimFile).nonce===nonce,'INTAKE_CLAIM_CHANGED');fs.unlinkSync(claimFile);fs.rmdirSync(claim);}
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(await main()));}catch(e){
  console.log(JSON.stringify({status:'RECOVERY_REQUIRED',code:/^[A-Z0-9_]+$/.test(e.code??'')?e.code:'INTAKE_INSPECTION_FAILED',
   next:'INSPECT_ORIGINAL_AND_RECOVERY_RECORDS_NO_RETRY'}));process.exitCode=2;
 }
}

// Resume only the already completed intake/backlog phase of #5667. Never PUT
// workflow state, replay backlog, install a Controller or reconstruct baseline.
export function inspect5667PostResumeWindows(){
 verifyRecoveryOperator();
 const viewer=JSON.parse(execFileSync('C:/Program Files/GitHub CLI/gh.exe',['api','user'],{windowsHide:true,encoding:'utf8',timeout:30000}));need(viewer.id===327938088&&viewer.login==='ansqhd5774-Choi','PRE_SWITCH_RESUME_IDENTITY_UNVERIFIED');
 const lane='E:/ZGmini/automation/pc-watchdog/recovery-lane',requestId='pc-58491f71-10ef-4b7f-a564-67fa1c3951a8';
 const receiptFile=path.join(lane,'requests',digest(requestId)+'.json'),receipt=read(receiptFile);
 need(receipt.requestId===requestId&&receipt.issueNumber===5697&&receipt.originalRequestId===REQUEST5667&&receipt.status==='UNKNOWN','PRE_SWITCH_RESUME_RECEIPT_UNVERIFIED');
 const issue=gh('issues/5697'),body=JSON.parse(issue.body);
 need(issue.state==='open'&&issue.title==='pc-independent-controller-recovery'&&issue.user?.id===327938088&&issue.labels?.some(x=>x.name==='pc-maintenance')&&
  body.requestId===requestId&&body.originalRequestId===REQUEST5667&&digest(issue.body)===receipt.bodyDigest,'PRE_SWITCH_RESUME_REQUEST_UNVERIFIED');
 const raw=gh('contents/approvals/maintenance-recoveries/'+REQUEST5667+'.installed.json?ref=main');
 const approvalBytes=Buffer.from(raw.content??'','base64'),approval=JSON.parse(approvalBytes);
 need(raw.type==='file'&&raw.encoding==='base64'&&digest(approvalBytes)===body.approvalManifestSha256,'PRE_SWITCH_RESUME_ORIGINAL_APPROVAL_DRIFT');
 const dir=path.join(root,'recovery');
 const names=fs.readdirSync(dir).filter(n=>n.startsWith(REQUEST5667+'-preswitch-')&&/\.json$/.test(n)&&!n.includes('.json.'));
 need(names.length===1,'PRE_SWITCH_RESUME_RECORD_AMBIGUOUS');
 const recordFile=path.join(dir,names[0]),prepared=read(recordFile);
 need(prepared.status==='PREPARED'&&prepared.recoveryRequestId===requestId&&prepared.sourceSha===approval.sourceSha&&prepared.proofCommitment===approval.proofCommitment&&commitment5667(prepared.cas)===approval.proofCommitment,'PRE_SWITCH_RESUME_RECORD_UNVERIFIED');
 const e=observe5667PreSwitchWindows({claimed:true});
 const reservation=path.join(root,'leases/controller-recovery'),reservationOwner=read(path.join(reservation,'owner.json'));
 need(reservationOwner.requestId===REQUEST5667&&reservationOwner.nonce===names[0].slice((REQUEST5667+'-preswitch-').length,-5),'PRE_SWITCH_RESUME_RESERVATION_UNVERIFIED');
 const lock=path.join(writerRoot5667,'writer-source-install.lock');
 const paths={receipt:receiptFile,prepared:recordFile,owner:path.join(root,'leases/controller-install/owner.json'),marker:path.join(root,'leases/controller-install/RECOVERY_REQUIRED.json'),
  ledger:path.join(root,'ledger',REQUEST5667+'.json'),host:path.join(control,'host.json'),backlog:path.join(root,'backlog',REQUEST5667+'.json'),reservation:path.join(reservation,'owner.json'),writerLock:lock,
  effect:path.join(root,'requests','effect-'+digest('INSTALLED_RECOVERY:'+REQUEST5667)+'.json')};
 const hashes=Object.fromEntries(Object.entries(paths).map(([key,file])=>{const st=fs.lstatSync(file);need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<1048576,'PRE_SWITCH_RESUME_PATH_UNTRUSTED');return [key,digest(fs.readFileSync(file))];}));
 const effect=read(paths.effect);
 const plan=plan5667PostResumeReconciliation({prepared,current:e,reservationOwnerDead:alive(reservationOwner.pid)===false,
  writerLockMatches:fs.readFileSync(lock,'utf8')===requestId,effectMatches:effect.requestId===requestId&&effect.issueNumber===5697&&effect.originalRequestId===REQUEST5667});
 return {plan,paths,hashes,recordName:names[0],approval,requestId};
}
export function plan5667PostResumeReconciliation({prepared,current:e,reservationOwnerDead,writerLockMatches,effectMatches}){
 need(prepared?.schema==='ZGMINI_PC_PRE_SWITCH_INTAKE_PLAN_V1'&&prepared.requestId===REQUEST5667&&prepared.actualControllerSha===PREVIOUS5667&&prepared.originalBaselineMissing===true&&prepared.originalBaselineReconstructed===false,'PRE_SWITCH_RESUME_ORIGINAL_PLAN_INVALID');
 need(e&&CURRENT_KEYS.filter(k=>k!=='backlog').every(k=>sha64(e.cas?.[k])&&e.cas[k]===prepared.cas?.[k])&&e.ownerAlive===false&&
  e.status?.runtimeState==='HEALTHY'&&e.status.localControllerState==='HEALTHY'&&e.status.runnerRegistryState==='ALL_SIX_ONLINE'&&e.status.maintenanceState==='HEALTHY'&&
  e.status.workflowState==='active'&&e.status.actualControllerSha===PREVIOUS5667&&e.status.installLock?.held===true&&e.status.installLock.recoveryRequired===true,'PRE_SWITCH_RESUME_STATE_UNVERIFIED');
 need(e.backlog?.requestId===REQUEST5667&&e.backlog.windows?.length===1&&!!e.backlog.resumedAt&&!!e.backlog.windows[0].resumedAt&&
  e.backlog.replays&&Object.values(e.backlog.replays).every(x=>['DONE','SKIPPED_RESULT_PRESENT','REJECTED_INVALID_ORIGINAL'].includes(x.status)),'PRE_SWITCH_RESUME_BACKLOG_UNVERIFIED');
 need(reservationOwnerDead===true&&writerLockMatches===true&&effectMatches===true,'PRE_SWITCH_RESUME_OWNERSHIP_UNVERIFIED');
 return {schema:'ZGMINI_PC_PRE_SWITCH_RESUME_PLAN_V1',requestId:REQUEST5667,actualControllerSha:PREVIOUS5667,
  originalLedgerPreserved:true,originalRequestRetried:false,workflowChanged:false,backlogReplayed:false};
}
export async function complete5667PostResumeWindows({sourceSha,approval}={}){
 const first=inspect5667PostResumeWindows();
 need(approval?.schema==='ZGMINI_PC_PRE_SWITCH_RESUME_APPROVAL_V1'&&approval.approved===true&&approval.sourceSha===sourceSha&&approval.requestId===REQUEST5667&&
  approval.recoveryRequestId===first.requestId&&approval.recordName===first.recordName&&JSON.stringify(approval.hashes)===JSON.stringify(first.hashes),'PRE_SWITCH_RESUME_APPROVAL_MISMATCH');
 const record=first.paths.prepared,claim=record+'.resume-claim.json',archive=record+'.resumed.lease',reservationArchive=record+'.resumed.recovery-lease',writerArchive=record+'.resumed.writer-lock';
 put(claim,{pid:process.pid,nonce:randomUUID(),sourceSha,requestId:REQUEST5667,at:new Date().toISOString()});
 const fresh=inspect5667PostResumeWindows();need(JSON.stringify(fresh.hashes)===JSON.stringify(first.hashes),'PRE_SWITCH_RESUME_CAS_CHANGED');
 put(record+'.resume-prepared.json',{...first.plan,sourceSha,hashes:first.hashes,at:new Date().toISOString()});
 const verifyFile=(key,file=first.paths[key])=>need(digest(fs.readFileSync(file))===first.hashes[key],'PRE_SWITCH_RESUME_ARCHIVE_CHANGED');
 const lease=path.join(root,'leases/controller-install'),reservation=path.join(root,'leases/controller-recovery');
 need(JSON.stringify(fs.readdirSync(lease).sort())==='["RECOVERY_REQUIRED.json","owner.json"]'&&JSON.stringify(fs.readdirSync(reservation))==='["owner.json"]','PRE_SWITCH_RESUME_LEASE_CONTENTS_CHANGED');
 for(const key of ['owner','marker','reservation','writerLock','ledger','host','backlog','effect'])verifyFile(key);
 fs.renameSync(lease,archive);verifyFile('owner',path.join(archive,'owner.json'));verifyFile('marker',path.join(archive,'RECOVERY_REQUIRED.json'));
 fs.renameSync(reservation,reservationArchive);verifyFile('reservation',path.join(reservationArchive,'owner.json'));
 // The old Writer mutex is released last; every interrupted byte is archived.
 fs.renameSync(first.paths.writerLock,writerArchive);verifyFile('writerLock',writerArchive);
 const result={...first.plan,status:'PRE_SWITCH_INTAKE_RECOVERED',code:'PRE_SWITCH_INTAKE_RECOVERED',sourceSha,originalSourceSha:first.approval.sourceSha,
  recoveryRequestId:first.requestId,leaseArchived:true,workflowEnabled:true,backlogReconciled:true,archivedRecoveryReservation:true,archivedWriterMutex:true,at:new Date().toISOString()};
 put(record+'.resume-complete.json',result);
 const before=read(first.paths.receipt);need(digest(fs.readFileSync(first.paths.receipt))===first.hashes.receipt,'PRE_SWITCH_RESUME_RECEIPT_CHANGED');
 const next={...before,status:'PASS',code:result.code,leaseArchived:true,reconciled:true,reconciliationSourceSha:sourceSha,priorStatus:before.status,priorCode:before.code,at:new Date().toISOString()};
 const tmp=first.paths.receipt+'.resume-'+randomUUID()+'.tmp';put(tmp,next);fs.renameSync(tmp,first.paths.receipt);
 return result;
}
