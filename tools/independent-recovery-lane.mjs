// Watchdog-owned recovery transport. No dependency on installed Controller or Receiver modules.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {execFile,spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {fileURLToPath} from 'node:url';

const repository='ansqhd5774-Choi/zgmini-pc-control';
const home='E:/ZGmini/automation/pc-watchdog/recovery-lane';
const maintenance='E:/ZGmini/automation/pc-maintenance';
const control='E:/ZGmini/automation/pc-control';
const node='E:/ZGmini/runtime/node.exe',gh='C:/Program Files/GitHub CLI/gh.exe';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex');
const id=/^pc-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const original=/^pc-update-[a-f0-9-]{36}$/;
const need=(v,c)=>{if(!v)throw Object.assign(Error(c),{code:c});};
const safe=e=>/^[A-Z][A-Z0-9_]{1,90}$/.test(e?.code??'')?e.code:'RECOVERY_LANE_OUTCOME_UNKNOWN';
const alive=pid=>{try{process.kill(pid,0);return true;}catch(e){if(e.code==='ESRCH')return false;throw e;}};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const sourceFiles=['tools/maintenance-recovery.mjs','tools/update.mjs','tools/maintenance-contract.mjs','controller/fixed-readonly-bytes.mjs'];
const casKeys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256','snapshotSha256','protectionSha256','writerSha256'];
const preSwitchId='pc-update-18830000-5665-4cf1-9a31-202612040001';
const preSwitchPrevious='f26d3c07ee4db79270659e4b048592904bbf6537';
const preSwitchTarget='c98646d1cf7c26993058a386d9ce7a7d69136ac2';
const preSwitchFiles=['tools/controller-intake-recovery.mjs','tools/automation-status.mjs','tools/update.mjs',
 'tools/maintenance-apply.mjs','tools/maintenance-contract.mjs','tools/maintenance-lock.mjs','tools/source-bundle-register.mjs',
 'controller/fixed-readonly-bytes.mjs','r17-writer-b/r17-b-claim.mjs'];
const preSwitchKeys=['ledger','owner','marker','backlog','host','snapshot','historicalProtection','writerProof','currentProtection','originalApproval'];
const isPreSwitch=a=>a?.schema==='ZGMINI_PC_PRE_SWITCH_INTAKE_APPROVAL_V1';
const preSwitchCommitment=cas=>sha(JSON.stringify(preSwitchKeys.map(k=>[k,cas[k]])));

function direct(file,directory=false){
 for(let p=path.resolve(file);;p=path.dirname(p)){
  const s=fs.lstatSync(p);need(!s.isSymbolicLink()&&(p===path.resolve(file)&&!directory?s.isFile()&&s.nlink===1:s.isDirectory()),'RECOVERY_LANE_PATH_UNSAFE');
  if(path.dirname(p)===p)break;
 }
 return directory?null:fs.readFileSync(file);
}
const json=file=>JSON.parse(direct(file));
function write(file,value,exclusive=false){
 const bytes=JSON.stringify(value,null,2)+'\n';
 if(exclusive){fs.writeFileSync(file,bytes,{flag:'wx',mode:0o600});return;}
 const temp=file+'.'+randomUUID()+'.tmp';fs.writeFileSync(temp,bytes,{flag:'wx',mode:0o600});fs.renameSync(temp,file);
}
const run=(binary,args,cwd,timeout=60000)=>new Promise((resolve,reject)=>{
 execFile(binary,args,{cwd,windowsHide:true,timeout,maxBuffer:6000000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}},(error,stdout,stderr)=>{
  if(error){error.output=stdout;error.stderr=stderr;reject(error);}else resolve(stdout);
 });
});
const api=async route=>JSON.parse(await run(gh,['api','repos/'+repository+'/'+route]));
// Delivery-only, bounded positive observation cache. Never used by admission,
// source/manifest verification, CAS, or execution. Expiry never extends on hits.
export function createRecoveryReportDelivery({readComments,postComment,now=Date.now,ttlMs=300000,capacity=512}){
 need(Number.isSafeInteger(ttlMs)&&ttlMs>0&&Number.isSafeInteger(capacity)&&capacity>0,'RECOVERY_REPORT_CACHE_POLICY_INVALID');
 const confirmed=new Map();
 const observed=(comment,marker)=>comment?.user?.id===327938088&&typeof comment.body==='string'&&comment.body.startsWith(marker);
 const remember=key=>{
  const at=now();if(!Number.isFinite(at))return;
  confirmed.delete(key);confirmed.set(key,at);
  while(confirmed.size>capacity)confirmed.delete(confirmed.keys().next().value);
 };
 return async (issueNumber,marker,makeBody)=>{
  need(Number.isSafeInteger(issueNumber)&&issueNumber>0&&typeof marker==='string'&&marker.startsWith('<!-- ')&&marker.endsWith(' -->'),'RECOVERY_REPORT_TARGET_INVALID');
  const key=JSON.stringify([issueNumber,marker]),at=confirmed.get(key),time=now();
  if(at!==undefined&&Number.isFinite(time)&&time>=at&&time-at<ttlMs)return 'CONFIRMED_RECENTLY';
  confirmed.delete(key);
  const comments=await readComments(issueNumber);
  need(Array.isArray(comments),'RECOVERY_REPORT_COMMENT_INVENTORY_INVALID');
  if(comments.some(c=>observed(c,marker))){remember(key);return 'OBSERVED';}
  const body=makeBody();
  need(typeof body==='string'&&body.startsWith(marker),'RECOVERY_REPORT_BODY_INVALID');
  const ack=await postComment(issueNumber,body);
  if(observed(ack,marker)&&Number.isSafeInteger(ack.id)&&ack.id>0){remember(key);return 'POSTED_CONFIRMED';}
  return 'POSTED_UNVERIFIED';
 };
}
const deliverRecoveryReport=createRecoveryReportDelivery({
 readComments:async number=>{
  const pages=JSON.parse(await run(gh,['api','--paginate','--slurp','repos/'+repository+'/issues/'+number+'/comments?per_page=100']));
  need(Array.isArray(pages)&&pages.every(Array.isArray),'RECOVERY_REPORT_COMMENT_INVENTORY_INVALID');
  return pages.flat();
 },
 postComment:async(number,body)=>{
  const raw=await run(gh,['api','repos/'+repository+'/issues/'+number+'/comments','--method','POST','-f','body='+body]);
  try{return JSON.parse(raw);}catch{return null;}
 }
});
const runtimeEvidence=new Set();
export function verifyRecoveryMaintenanceSpec(manifest,spec){
 const keys=['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs','tools/maintenance-agent.mjs',
  'tools/maintenance-lock.mjs','tools/update.mjs','tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs'];
 return manifest?.schema==='ZGMINI_PC_MAINTENANCE_INSTALL_V1'&&spec?.schema==='ZGMINI_MAINTENANCE_HANDOFF_V2'&&
  spec.targetSha===manifest.sourceSha&&spec.transition==='SEVEN_TO_SEVEN'&&
  exact(manifest.files,keys)&&keys.every(p=>/^[a-f0-9]{64}$/.test(manifest.files[p])&&manifest.files[p]===spec.files?.[p]);
}
// Existing exact pins stay valid. A changed component is independently anchored
// to its authenticated Main execution specification, not a stale peer-version pin.
// Verification is cached by exact manifest bytes; no installation or policy write.
export async function resolveRecoveryRuntimePolicy(installed){
 const pins=structuredClone(installed.externalRuntimeManifestPins),status={};
 if(!pins)return installed;
 for(const kind of ['controller','maintenance']){
  try{
   const base=kind==='controller'?control:maintenance;
   const bytes=direct(path.join(base,kind==='controller'?'host.json':'MAINTENANCE_INSTALL.json'));
   const manifest=JSON.parse(bytes),digest=sha(bytes),source=kind==='controller'?manifest.controllerSourceSha:manifest.sourceSha;
   need(/^[a-f0-9]{40}$/.test(source??''),'RECOVERY_RUNTIME_SOURCE_INVALID');
   if(pins[kind]?.sha256===digest){status[kind]='EXISTING_PIN_VERIFIED';continue;}
   const key=kind+':'+digest;
   if(!runtimeEvidence.has(key)){
    if(kind==='controller'){
     const helper=path.join(path.dirname(home),'public-controller-tree-readonly.mjs');
     need(sha(direct(helper))===installed.recoveryLane.runtimeVerifierSha256,'RECOVERY_RUNTIME_VERIFIER_DRIFT');
     const {verifyRegisteredPublicAController}=await import(pathToFileURL(helper).href);
     need((await verifyRegisteredPublicAController({host:manifest,readLocal:p=>direct(path.join(base,p)),readJson:api})).status==='PASS',
      'RECOVERY_RUNTIME_CONTROLLER_NOT_REGISTERED');
    }else{
     const f=await api('contents/approvals/maintenance-handoffs/'+source+'.json?ref=main');
     const raw=Buffer.from(f.content??'','base64');need(f.type==='file'&&f.encoding==='base64'&&blob(raw)===f.sha,'RECOVERY_RUNTIME_MAINTENANCE_SPEC_UNVERIFIED');
     need(verifyRecoveryMaintenanceSpec(manifest,JSON.parse(raw))&&
      Object.entries(manifest.files).every(([p,h])=>sha(direct(path.join(base,p)))===h),'RECOVERY_RUNTIME_MAINTENANCE_NOT_REGISTERED');
    }
    runtimeEvidence.add(key);
   }
   pins[kind]={schema:manifest.schema,sourceSha:source,sha256:digest};status[kind]='REGISTERED_SOURCE_VERIFIED';
  }catch(e){status[kind]=safe(e);} // One component never invalidates the other.
 }
 write(path.join(home,'RUNTIME_AUTH_STATUS.json'),{at:new Date().toISOString(),...status});
 return {...installed,externalRuntimeManifestPins:pins};
}

export function parseRecoveryLaneIssue(issue){
 if(issue?.state!=='open'||issue.pull_request||issue.user?.id!==327938088||issue.user?.login!=='ansqhd5774-Choi'||
  !Number.isSafeInteger(issue.number)||!issue.labels?.some(x=>x.name==='pc-maintenance')||
  !['pc-independent-controller-recovery','pc-controller-installed-recovery','pc-controller-recovery-inspect'].includes(issue.title)||
  typeof issue.body!=='string'||Buffer.byteLength(issue.body)>4096)return null;
 let r;try{r=JSON.parse(issue.body);}catch{return null;}
 const fields=['schema','requestId','chatId','operation','controlRepository','targetControllerSha','approvalManifestSha256','originalRequestId'];
 const inspect=issue.title==='pc-controller-recovery-inspect';
 if(!exact(r,fields)||r.schema!=='ZGMINI_PC_MAINTENANCE_REQUEST_V1'||r.controlRepository!==repository||
  r.operation!==(inspect?'controller-recovery-inspect':'controller-installed-recovery')||!id.test(r.requestId??'')||
  !original.test(r.originalRequestId??'')||!/^chat-[a-z0-9-]{1,75}$/.test(r.chatId??'')||
  !/^[a-f0-9]{40}$/.test(r.targetControllerSha??'')||!/^[a-f0-9]{64}$/.test(r.approvalManifestSha256??''))return null;
 return Object.freeze({...r,inspect,issueNumber:issue.number,bodyDigest:sha(issue.body)});
}
// Original refresh request is the only authorization input. No new issue,
// caller-selected executor, command, path, privilege or Runner is accepted.
export function parseWatchdogLateRecoveryIssue(issue){
 if(issue?.title!=='pc-watchdog-current-refresh'||issue.state!=='open'||issue.pull_request||
  issue.user?.id!==327938088||issue.user?.login!=='ansqhd5774-Choi'||!Number.isSafeInteger(issue.number)||issue.number<=0||
  !['pc-maintenance','pc-independent'].every(n=>issue.labels?.some(x=>x.name===n))||
  typeof issue.body!=='string'||Buffer.byteLength(issue.body)>2048)return null;
 let r;try{r=JSON.parse(issue.body);}catch{return null;}
 if(!exact(r,['schema','operation','requestId','sourceSha','runnerName','manifestSha256'])||
  r.schema!=='ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1'||r.operation!=='current-bundle-refresh'||
  !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.requestId??'')||
  !/^[a-f0-9]{40}$/.test(r.sourceSha??'')||!/^[a-f0-9]{64}$/.test(r.manifestSha256??'')||
  !/^zgmini-pc-0[1-6]$/.test(r.runnerName??''))return null;
 return Object.freeze({...r,issueNumber:issue.number,bodyDigest:sha(issue.body)});
}
export function verifiedWatchdogLateReceipt(r,v){
 if(v?.schema==='ZGMINI_READY2_RECOVERY_RECEIPT_V1')return v.requestId===r.requestId&&v.sourceSha===r.sourceSha&&v.approvalSha256===r.manifestSha256&&v.status==='PASS'&&v.code==='INSTALL_WATCHDOG_TRANSITION_ARCHIVED'&&v.mode==='POSTRELEASE_READBACK'&&v.originalJournalPreserved===true&&v.installReexecuted===false&&v.rotationReexecuted===false&&v.transitionArchived===true&&Number.isFinite(Date.parse(v.at));
 return v?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RECONCILIATION_V1'&&v.requestId===r.requestId&&v.sourceSha===r.sourceSha&&
  v.status==='PASS'&&v.code==='INDEPENDENT_CAS_LATE_HEALTH_VERIFIED'&&v.stage==='HEALTHY_AFTER_RELEASE'&&v.originalStatus==='STATE_UNKNOWN'&&
  v.installReexecuted===false&&v.rotationReexecuted===false&&v.originalJournalPreserved===true&&v.leaseArchived===true&&Number.isFinite(Date.parse(v.at));
}
export async function processWatchdogLateRecoveryIssue(issue,p){
 const r=parseWatchdogLateRecoveryIssue(issue);if(!r)return null;
 const observation=await p.observe(r);
 if(observation?.receipt){
  need(verifiedWatchdogLateReceipt(r,observation.receipt),'WATCHDOG_LATE_RECOVERY_RECEIPT_UNVERIFIED');
  await p.publish(r,observation.receipt);return {issueNumber:r.issueNumber,status:'PASS',code:observation.receipt.code,reused:true};
 }
 if(observation?.ready!==true)return {issueNumber:r.issueNumber,status:'QUEUED',code:'WATCHDOG_LATE_RECOVERY_WAIT'};
 if(p.canAttempt&&p.canAttempt(r)!==true)return {issueNumber:r.issueNumber,status:'QUEUED',code:'WATCHDOG_LATE_RECOVERY_BACKOFF'};
 // Polling may resume only finalization of the same journal. Recheck the
 // original request after staging; the existing installer verifies all CAS.
 const directory=await p.stage(r);
 const current=parseWatchdogLateRecoveryIssue(await p.readIssue(r));
 need(current?.bodyDigest===r.bodyDigest&&current.issueNumber===r.issueNumber,'WATCHDOG_LATE_RECOVERY_REQUEST_CHANGED');
 const latest=await p.observe(r);
 if(latest?.receipt){
  need(verifiedWatchdogLateReceipt(r,latest.receipt),'WATCHDOG_LATE_RECOVERY_RECEIPT_UNVERIFIED');
  await p.publish(r,latest.receipt);return {issueNumber:r.issueNumber,status:'PASS',code:latest.receipt.code,reused:true};
 }
 if(latest?.ready!==true)return {issueNumber:r.issueNumber,status:'QUEUED',code:'WATCHDOG_LATE_RECOVERY_WAIT'};
 need((latest.mode??null)===(observation.mode??null),'WATCHDOG_LATE_RECOVERY_MODE_CHANGED');
 const result=await p.execute(directory,r,latest.mode);
 // The child stdout is not completion evidence; recover the immutable receipt.
 const saved=(await p.observe(r))?.receipt;
 if(saved){
  need(verifiedWatchdogLateReceipt(r,saved),'WATCHDOG_LATE_RECOVERY_RECEIPT_UNVERIFIED');
  await p.publish(r,saved);return {issueNumber:r.issueNumber,status:'PASS',code:saved.code};
 }
 return {issueNumber:r.issueNumber,status:'BLOCKED',code:safe({code:result?.code})};
}
// Admission only: READY2 remains non-executable until its dedicated durable
// reconciliation contract is connected. Never route it to --reconcile-auto.
export function matchesReady2RecoveryObservation(r,{original,owner,ownerSha256,checkpoint,snapshotSha256,installedManifestSha256,installed,status,current,ownerAlive,leasesAbsent,stopped,pidsAlive,now}={}){
 const digest=v=>/^[a-f0-9]{64}$/.test(v??'');
 const time=v=>Date.parse(v);
 const pids=[current?.pid,status?.standbyPid,status?.secondStandbyPid];
 return original?.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&original.requestId===r.requestId&&original.sourceSha===r.sourceSha&&
  original.status==='STATE_UNKNOWN'&&original.stage==='READY2_AND_POSTCHECK_VERIFIED'&&original.code==='INSTALL_POSTRELEASE_HEALTH_UNVERIFIED'&&
  owner?.schema==='ZGMINI_WATCHDOG_CAS_TRANSITION_V1'&&!Object.hasOwn(owner,'sourceSha')&&owner.requestId===r.requestId&&owner.targetSourceSha===r.sourceSha&&
  owner.approvalSha256===r.manifestSha256&&Number.isSafeInteger(owner.pid)&&owner.pid>0&&/^[a-f0-9-]{36}$/.test(owner.nonce??'')&&ownerAlive===false&&
  leasesAbsent===true&&stopped===false&&digest(ownerSha256)&&digest(snapshotSha256)&&digest(installedManifestSha256)&&
  checkpoint?.schema==='ZGMINI_WATCHDOG_CAS_POSTCHECK_V1'&&checkpoint.requestId===r.requestId&&checkpoint.sourceSha===r.sourceSha&&
  checkpoint.transitionOwnerSha256===ownerSha256&&checkpoint.snapshotSha256===snapshotSha256&&checkpoint.manifestSha256===installedManifestSha256&&
  Number.isFinite(time(owner.at))&&Number.isFinite(time(checkpoint.at))&&Number.isFinite(time(original.at))&&
  time(owner.at)<=time(checkpoint.at)&&time(checkpoint.at)<=time(original.at)&&
  installed?.approvedTargetSourceSha===r.sourceSha&&typeof current?.nonce==='string'&&current.nonce.length>0&&
  checkpoint.newPid===current.pid&&checkpoint.newNonce===current.nonce&&status?.pid===current.pid&&status.state==='HEALTHY'&&
  status.standbyReadyCount===2&&status.standbyRole==='READY'&&status.secondStandbyRole==='READY'&&
  new Set(pids).size===3&&pids.every(pid=>Number.isSafeInteger(pid)&&pid>0)&&pidsAlive===true&&
  Number.isFinite(now)&&Number.isFinite(time(status.at))&&time(status.at)<=now&&now-time(status.at)<30000;
}
export function readReady2RecoveryReceipt(r,watch,original){
  const backup=path.join(watch,'backups','independent-cas-'+r.requestId);
  const proofDir=path.join(backup,'READY2-RECOVERY'),proofFile=path.join(proofDir,'proof.json');
  const absent=file=>{try{fs.lstatSync(file);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}};
  if(!absent(proofDir)){
   direct(proofDir,true);need(fs.readdirSync(proofDir).length===1,'WATCHDOG_READY2_PROOF_INVALID');
   const proof=json(proofFile);
   need(proof.schema==='ZGMINI_READY2_RECOVERY_PROOF_V1'&&proof.requestId===r.requestId&&proof.sourceSha===r.sourceSha&&proof.approvalSha256===r.manifestSha256&&proof.mode==='POSTRELEASE_READBACK'&&/^[a-f0-9-]{36}$/.test(proof.ownerNonce??'')&&original.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'&&original.status==='STATE_UNKNOWN'&&original.code==='INSTALL_POSTRELEASE_HEALTH_UNVERIFIED'&&original.requestId===r.requestId&&original.sourceSha===r.sourceSha&&proof.journalSha256===sha(direct(path.join(watch,'independent-cas-install-'+r.requestId+'.json')))&&proof.checkpointSha256===sha(direct(path.join(backup,'POSTCHECK.json'))),'WATCHDOG_READY2_PROOF_INVALID');
   const archived=path.join(watch,'recovery-lane-install','cas-released-'+proof.ownerNonce);
   if(!absent(archived)){
    const raw=direct(path.join(archived,'owner.json')),owner=JSON.parse(raw);
    need(fs.readdirSync(archived).length===1&&sha(raw)===proof.ownerSha256&&owner.requestId===r.requestId&&owner.targetSourceSha===r.sourceSha&&owner.approvalSha256===r.manifestSha256&&owner.nonce===proof.ownerNonce,'WATCHDOG_READY2_ARCHIVE_INVALID');
    return {schema:'ZGMINI_READY2_RECOVERY_RECEIPT_V1',requestId:r.requestId,sourceSha:r.sourceSha,approvalSha256:r.manifestSha256,status:'PASS',code:'INSTALL_WATCHDOG_TRANSITION_ARCHIVED',mode:proof.mode,originalStatus:'STATE_UNKNOWN',originalJournalPreserved:true,installReexecuted:false,rotationReexecuted:false,transitionArchived:true,at:proof.at};
   }
  }
 return null;
}
function observeReady2Recovery(r,watch,original){
 try{
  const receipt=readReady2RecoveryReceipt(r,watch,original);if(receipt)return {receipt};
  const backup=path.join(watch,'backups','independent-cas-'+r.requestId);
  const absent=file=>{try{fs.lstatSync(file);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}};
  const ownerRaw=direct(path.join(watch,'recovery-lane-install','active','owner.json')),owner=JSON.parse(ownerRaw);
  const checkpoint=json(path.join(backup,'POSTCHECK.json'));
  const installedRaw=direct(path.join(watch,'INSTALL.json')),installed=JSON.parse(installedRaw);
  const current=json(path.join(watch,'receiver','owner.json')),status=json(path.join(watch,'STATUS.json'));
  const eligible=matchesReady2RecoveryObservation(r,{original,owner,ownerSha256:sha(ownerRaw),checkpoint,
   snapshotSha256:sha(direct(path.join(backup,'SNAPSHOT.json'))),installedManifestSha256:sha(installedRaw),installed,status,current,
   ownerAlive:alive(owner.pid),leasesAbsent:['controller-install','controller-recovery'].every(n=>absent(path.join(maintenance,'leases',n))),
   stopped:!absent(path.join(watch,'PAUSE'))||!absent(path.join(watch,'GUARDIAN_STOP.txt'))||!absent(path.join(control,'DRAIN')),
   pidsAlive:[current.pid,status.standbyPid,status.secondStandbyPid].every(pid=>Number.isSafeInteger(pid)&&pid>0&&alive(pid)===true),now:Date.now()});
  return eligible?{ready:false,ready2Observed:true,mode:'POSTRELEASE_READBACK'}:{};
 }catch{return {};}
}
function observeWatchdogLateRecovery(r){
 const watch=path.dirname(home),journal=path.join(watch,'independent-cas-install-'+r.requestId+'.json');
 if(!fs.existsSync(journal))return {};
 const original=json(journal);
 if(original.stage==='READY2_AND_POSTCHECK_VERIFIED')return observeReady2Recovery(r,watch,original);
 if(original.schema!=='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'||original.requestId!==r.requestId||original.sourceSha!==r.sourceSha||
  original.status!=='STATE_UNKNOWN'||original.stage!=='NEW_ORIGIN_VERIFIED'||original.code!=='INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED')return {};
 const terminal=journal.replace(/\.json$/,'.reconciled.json');
 if(fs.existsSync(terminal))return {receipt:json(terminal)};
 if(fs.existsSync(path.join(watch,'PAUSE'))||fs.existsSync(path.join(watch,'GUARDIAN_STOP.txt'))||fs.existsSync(path.join(control,'DRAIN')))return {};
 const archive=path.join(watch,'backups','independent-cas-'+r.requestId,'completed-install-lease'),live=path.join(maintenance,'leases/controller-install');
 const archived=fs.existsSync(archive);
 if(archived&&fs.existsSync(live)||!archived&&!fs.existsSync(live))return {};
 const lease=archived?archive:live,owner=json(path.join(lease,'owner.json')),marker=json(path.join(lease,'RECOVERY_REQUIRED.json'));
 if(!Number.isSafeInteger(owner.pid)||owner.pid<=0||typeof owner.nonce!=='string'||owner.nonce!==marker.nonce||owner.pid!==marker.requestOwnerPid||
  alive(owner.pid)!==false||!Number.isFinite(Date.parse(owner.at))||Math.abs(Date.parse(owner.at)-fs.statSync(journal).birthtimeMs)>=5000)return {};
 const installed=json(path.join(watch,'INSTALL.json')),status=json(path.join(watch,'STATUS.json')),current=json(path.join(watch,'receiver/owner.json'));
 const pids=[current.pid,status.standbyPid,status.secondStandbyPid],now=Date.now(),at=Date.parse(status.at);
 if(installed.approvedTargetSourceSha!==r.sourceSha||status.pid!==current.pid||status.state!==(archived?'HEALTHY':'PAUSED')||
  status.standbyReadyCount!==2||status.standbyRole!=='READY'||status.secondStandbyRole!=='READY'||
  new Set(pids).size!==3||!pids.every(pid=>Number.isSafeInteger(pid)&&pid>0&&alive(pid)===true)||!Number.isFinite(at)||at>now||now-at>=30000)return {};
 return {ready:true}; // Admission only, not permission to archive. CLI revalidates.
}
const watchdogLateRetryAfter=new Map();
async function stageWatchdogLateRecovery(r){
 const head=(await api('git/ref/heads/main')).object?.sha;
 need(/^[a-f0-9]{40}$/.test(head??''),'WATCHDOG_LATE_RECOVERY_MAIN_UNVERIFIED');
 const directory=path.join(home,'sources','watchdog-cas-reconcile-'+head);
 if(!fs.existsSync(directory)){
  await run('git',['clone','--quiet','--filter=blob:none','--no-checkout','--single-branch','--branch','main','https://github.com/'+repository+'.git',directory],home,120000);
  await run('git',['checkout','--detach',head],directory);
 }
 direct(directory,true);
 need((await run('git',['rev-parse','HEAD'],directory)).trim()===head&&
  (await run('git',['remote','get-url','origin'],directory)).trim().replace(/\.git$/,'')==='https://github.com/'+repository&&
  (await run('git',['status','--porcelain','--untracked-files=all'],directory)).trim()==='','WATCHDOG_LATE_RECOVERY_CHECKOUT_UNVERIFIED');
 const rel='approvals/independent-cas-activations/'+r.requestId+'.json',raw=direct(path.join(directory,rel));
 need(sha(raw)===r.manifestSha256,'WATCHDOG_LATE_RECOVERY_MANIFEST_UNVERIFIED');
 const spec=JSON.parse(raw);
 need(spec.schema==='ZGMINI_INDEPENDENT_CAS_INSTALL_V1'&&spec.mode==='REFRESH_19_TO_19_CAS'&&spec.requestId===r.requestId&&
  spec.sourceSha===r.sourceSha&&spec.expectedRunnerName===r.runnerName,'WATCHDOG_LATE_RECOVERY_MANIFEST_UNVERIFIED');
 direct(path.join(directory,'tools/independent-cas-install.mjs'));
 return directory;
}
async function executeWatchdogLateRecovery(directory,r,mode){
 need(mode===undefined||mode==='POSTRELEASE_READBACK','WATCHDOG_LATE_RECOVERY_MODE_INVALID');
 let output;try{output=await run(node,[path.join(directory,'tools/independent-cas-install.mjs'),mode==='POSTRELEASE_READBACK'?'--reconcile-ready2-auto':'--reconcile-auto',r.requestId,r.manifestSha256],directory,120000);}
 catch(e){output=e.output;if(!output)throw e;}
 try{return JSON.parse(output.trim());}catch{throw Object.assign(Error(),{code:'WATCHDOG_LATE_RECOVERY_OUTPUT_UNKNOWN'});}
}
async function publishWatchdogLateRecovery(r,receipt){
 need(verifiedWatchdogLateReceipt(r,receipt),'WATCHDOG_LATE_RECOVERY_RECEIPT_UNVERIFIED');
 const marker='<!-- independent-watchdog-cas-reconcile:'+r.requestId+' -->';
 await deliverRecoveryReport(r.issueNumber,marker,()=>{
 if(receipt.schema==='ZGMINI_READY2_RECOVERY_RECEIPT_V1')return marker+'\nWATCHDOG_RECONCILIATION: '+JSON.stringify(receipt);
 const result={requestId:r.requestId,sourceSha:r.sourceSha,status:receipt.status,code:receipt.code,stage:receipt.stage,originalStatus:receipt.originalStatus,leaseArchived:true,originalJournalPreserved:true,installReexecuted:false,rotationReexecuted:false};
  return marker+'\nWATCHDOG_RECONCILIATION: '+JSON.stringify(result);
 });
}

export function parseRecoveryLaneUpdate(issue){
 if(issue?.title!=='pc-recovery-lane-update'||issue.state!=='open'||issue.pull_request||
  issue.user?.id!==327938088||issue.user?.login!=='ansqhd5774-Choi'||!Number.isSafeInteger(issue.number)||
  !issue.labels?.some(x=>x.name==='pc-maintenance')||typeof issue.body!=='string'||Buffer.byteLength(issue.body)>2048)return null;
 let r;try{r=JSON.parse(issue.body);}catch{return null;}
 if(!exact(r,['schema','operation','requestId','controlRepository','sourceSha','manifestSha256'])||
  r.schema!=='ZGMINI_RECOVERY_LANE_UPDATE_REQUEST_V1'||r.operation!=='recovery-lane-update'||
  r.controlRepository!==repository||!id.test(r.requestId??'')||!/^[a-f0-9]{40}$/.test(r.sourceSha??'')||
  !/^[a-f0-9]{64}$/.test(r.manifestSha256??''))return null;
 return {...r,issueNumber:issue.number,bodyDigest:sha(issue.body)};
}

// Preparation is a fixed read-only observation, never a remote B installer.
// Reuse the existing Owner CLI inside the authenticated Watchdog session.
export function parseWriterPreparationIssue(issue){
 if(issue?.title!=='pc-writer-prepare-readonly'||issue.state!=='open'||issue.pull_request||
  issue.user?.id!==327938088||issue.user?.login!=='ansqhd5774-Choi'||!Number.isSafeInteger(issue.number)||
  !issue.labels?.some(x=>x.name==='pc-maintenance')||typeof issue.body!=='string'||Buffer.byteLength(issue.body)>2048)return null;
 let r;try{r=JSON.parse(issue.body);}catch{return null;}
 if(!exact(r,['schema','operation','requestId','controlRepository','preimageIssueNumber'])||
  r.schema!=='ZGMINI_WRITER_PREPARATION_REQUEST_V1'||r.operation!=='writer-prepare-readonly'||
  r.controlRepository!==repository||!id.test(r.requestId??'')||
  !Number.isSafeInteger(r.preimageIssueNumber)||r.preimageIssueNumber<1||r.preimageIssueNumber>999999999)return null;
 return {...r,issueNumber:issue.number,bodyDigest:sha(issue.body)};
}
export function projectWriterPreparation(value,r){
 const keys=['schema','status','issueNumber','requestId','controlSha','fileCount','effectSha256','manifestSha256','operationalWrites','executionAuthorized'];
 need(exact(value,keys)&&value.schema==='ZGMINI_SINGLE_PC_WRITER_PREPARATION_RESULT_V1'&&
  value.status==='PREPARED_NOT_AUTHORIZED'&&value.issueNumber===r.preimageIssueNumber&&
  /^[a-z0-9][a-z0-9-]{7,79}$/.test(value.requestId??'')&&/^[a-f0-9]{40}$/.test(value.controlSha??'')&&
  Number.isSafeInteger(value.fileCount)&&value.fileCount>0&&value.fileCount<=100&&
  /^[a-f0-9]{64}$/.test(value.effectSha256??'')&&/^[a-f0-9]{64}$/.test(value.manifestSha256??'')&&
  value.operationalWrites===0&&value.executionAuthorized===false,'WRITER_PREPARATION_OUTPUT_UNVERIFIED');
 return Object.fromEntries(keys.map(k=>[k,value[k]]));
}
export function projectWriterPreparationDiagnostics(value){
 const d=value?.preparationDiagnostics;
 const groups=['ORIGINAL','TASK','CANDIDATE','IMPORT'];
 if(!Array.isArray(d)||d.length!==groups.length||d.some((x,i)=>
  x?.group!==groups[i]||!Number.isSafeInteger(x.failed)||x.failed<0||x.failed>160||
  !Number.isSafeInteger(x.unverified)||x.unverified<0||x.unverified>160||
  x.state!==(x.failed?'BLOCKED':x.unverified?'UNVERIFIED':'PASS')||
  !Array.isArray(x.codes)||x.codes.length>8||x.codes.length>x.failed||
  (x.failed>0&&x.codes.length===0)||new Set(x.codes).size!==x.codes.length||
  x.codes.some(c=>typeof c!=='string'||!/^WRITER_B_[A-Z0-9_]{1,90}$/.test(c))))return {};
 if(!d.some(x=>x.failed>0))return {};
 return {preparationDiagnostics:d.map(({group,state,failed,unverified,codes})=>({group,state,failed,unverified,codes:[...codes]}))};
}
// Revalidate the CLI projection without depending on installed Controller modules.
export function projectPrivateWriterImportEvidence(value){
 const v=value?.privateImportDiagnostics,code='WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP';
 if(v?.code!==code||!(value.code===code||projectWriterPreparationDiagnostics(value).preparationDiagnostics?.[3].codes.includes(code)))return {};
 const reasons=['NOT_FOUND','SYMLINK','NOT_FILE','SIZE','OUTSIDE_ROOT','READ_ERROR','UNAVAILABLE_OR_UNSAFE'];
 const relative=p=>typeof p==='string'&&p.length<=180&&/^(?:scripts\/pc-writer|lib|worker)\/[A-Za-z0-9_./-]+$/.test(p)&&!p.split('/').some(x=>!x||x==='.'||x==='..');
 const entry=d=>d?.sourceKind==='APPROVED_AFTER'&&relative(d.sourcePath)&&relative(d.dependencyPath)&&reasons.includes(d.reason)?
  {sourceKind:d.sourceKind,sourcePath:d.sourcePath,dependencyPath:d.dependencyPath,reason:d.reason}:null;
 const diagnostic=entry(v.diagnostic);if(!diagnostic)return {};
 const result={code,diagnostic};
 if(Array.isArray(v.diagnostics)&&v.diagnostics.length>=2&&v.diagnostics.length<=8&&Number.isInteger(v.diagnosticsOmitted)&&v.diagnosticsOmitted>=0&&v.diagnosticsOmitted<=1024){
  const diagnostics=v.diagnostics.map(entry);
  if(diagnostics.every(Boolean)&&JSON.stringify(diagnostics[0])===JSON.stringify(diagnostic))
   Object.assign(result,{diagnostics,diagnosticsOmitted:v.diagnosticsOmitted});
 }
 return {privateImportDiagnostics:result};
}
export function projectWriterPreparationImportDiagnostics(value){
 // Reuse the boundary validator, but only for an explicitly public field.
 const safe=projectPrivateWriterImportEvidence({...value,privateImportDiagnostics:value?.importDiagnostics});
 return safe.privateImportDiagnostics?{importDiagnostics:safe.privateImportDiagnostics}:{};
}
// Local receipt only; never send the private field to a publication port.
function writerPreparationDelivery(record){
 const {privateImportDiagnostics,importDiagnostics,...publicRecord}=record;
 return {...publicRecord,...projectWriterPreparationImportDiagnostics(record)};
}
export async function processWriterPreparationIssue(issue,p){
 const r=parseWriterPreparationIssue(issue);if(!r)return {status:'IGNORED'};
 let record=await p.load(r);
 if(record){
  need(record.bodyDigest===r.bodyDigest&&record.issueNumber===r.issueNumber,'WRITER_PREPARATION_REQUEST_CHANGED');
  // A process interruption is reported, never silently re-executed.
  if(record.status==='RUNNING'){record={...record,status:'UNKNOWN',code:'WRITER_PREPARATION_INTERRUPTED'};await p.save(r,record);}
  try{await p.publish(r,writerPreparationDelivery(record));}catch{}
  return {...record,reused:true};
 }
 record={schema:'ZGMINI_INDEPENDENT_WRITER_PREPARATION_RECEIPT_V1',requestId:r.requestId,
  issueNumber:r.issueNumber,preimageIssueNumber:r.preimageIssueNumber,bodyDigest:r.bodyDigest,
  status:'RUNNING',code:'WRITER_PREPARATION_CLAIMED',operationalWrites:0,executionAuthorized:false};
 await p.save(r,record,true);
 try{
  const result=projectWriterPreparation(await p.prepare(r),r);
  record={...record,status:'PASS',code:'PREPARED_NOT_AUTHORIZED',result,at:new Date().toISOString()};
 }catch(e){record={...record,status:e?.code==='WRITER_PREPARATION_EXECUTION_TIMEOUT'?'UNKNOWN':'BLOCKED',
  code:safe(e),...(e?.code==='WRITER_PREPARATION_EXECUTION_TIMEOUT'?{}:{...projectWriterPreparationDiagnostics(e),...projectPrivateWriterImportEvidence(e),...projectWriterPreparationImportDiagnostics(e)}),at:new Date().toISOString()};}
 await p.save(r,record);
 try{await p.publish(r,writerPreparationDelivery(record));}catch{} // Retry delivery only; no observation replay.
 return record;
}
async function prepareWriter(r){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-writer-prepare-'));
 const checkout=path.join(directory,'control'),candidate=path.join(directory,'candidate');
 const revision=await api('git/ref/heads/main'),head=revision.object?.sha;
 need(/^[a-f0-9]{40}$/.test(head??''),'WRITER_PREPARATION_MAIN_UNVERIFIED');
 // Immutable authenticated Main checkout; no installed Controller/Receiver update.
 await run('git',['-c','core.autocrlf=false','clone','--quiet','--filter=blob:none','--no-checkout',
  '--single-branch','--branch','main','https://github.com/'+repository+'.git',checkout],directory,120000);
 await run('git',['-c','core.autocrlf=false','checkout','--detach',head],checkout);
 need((await run('git',['rev-parse','HEAD'],checkout)).trim()===head&&
  (await run('git',['status','--porcelain=v1','--untracked-files=all'],checkout)).trim()==='',
  'WRITER_PREPARATION_CONTROL_DRIFT');
 const a=await api('issues/'+r.preimageIssueNumber);
 need(a?.user?.id===327938088&&a.user.login==='ansqhd5774-Choi'&&a.state==='closed'&&a.title==='pc-job'&&
  !a.pull_request&&a.labels?.some(x=>x.name==='pc-job'),'WRITER_PREPARATION_A_IDENTITY_STOP');
 const request=JSON.parse(a.body);
 need(request.schema==='ZGMINI_PC_JOB_V1'&&request.operation==='writer-install-preimage-readonly'&&
  /^approvals\/writer-preimage\/[a-z0-9][a-z0-9-]{3,79}\.json$/.test(request.preimageManifestPath??''),
  'WRITER_PREPARATION_A_SCOPE_STOP');
 const effectPath=request.preimageManifestPath.replace('/writer-preimage/','/writer-effects/');
 const effect=JSON.parse(await run('git',['show','HEAD:'+effectPath],checkout));
 need(effect.schema==='ZGMINI_WRITER_B_PREPARATION_EFFECT_V1'&&effect.status==='PREPARATION_ONLY'&&
  effect.sourceRepository==='ansqhd5774-Choi/zgmini'&&effect.preimageIssueNumber===r.preimageIssueNumber&&
  effect.preimageRequestId===request.requestId&&effect.preimageManifestPath===request.preimageManifestPath&&
  effect.preimageManifestSha256===request.preimageManifestSha256&&/^[a-f0-9]{40}$/.test(effect.candidateSourceSha??''),
  'WRITER_PREPARATION_EFFECT_STOP');
 await run('git',['-c','core.autocrlf=false','clone','--quiet','--filter=blob:none','--no-checkout',
  'https://github.com/ansqhd5774-Choi/zgmini.git',candidate],directory,120000);
 await run('git',['-c','core.autocrlf=false','checkout','--detach',effect.candidateSourceSha],candidate);
 need((await run('git',['rev-parse','HEAD'],candidate)).trim()===effect.candidateSourceSha,
  'WRITER_PREPARATION_CANDIDATE_DRIFT');
 need(parseWriterPreparationIssue(await api('issues/'+r.issueNumber))?.bodyDigest===r.bodyDigest,
  'WRITER_PREPARATION_REQUEST_REVOKED');
 // No --execute/--preflight substitution, inherited identity spoofing, or candidate code execution.
 let output;
 try{output=await run(node,[path.join(checkout,'writer-b/single-pc-owner-once.mjs'),'--prepare',String(r.preimageIssueNumber),candidate],checkout,120000);}
 catch(e){
  if(e.killed)throw Object.assign(Error(),{code:'WRITER_PREPARATION_EXECUTION_TIMEOUT'});
  let stopped;try{stopped=JSON.parse(e.output?.trim());}catch{}
  throw Object.assign(Error(),{code:/^WRITER_B_[A-Z0-9_]+$/.test(stopped?.code??'')?stopped.code:'WRITER_PREPARATION_EXECUTION_STOP',
   ...(stopped?.status==='WRITER_B_SINGLE_PC_SETUP_STOP'?{...projectWriterPreparationDiagnostics(stopped),...projectPrivateWriterImportEvidence(stopped),...projectWriterPreparationImportDiagnostics(stopped)}:{})});
 }
 const result=projectWriterPreparation(JSON.parse(output.trim()),r);
 need(result.controlSha===head&&result.requestId===request.requestId&&result.fileCount===effect.files.length,
  'WRITER_PREPARATION_RESULT_BINDING_STOP');
 return result;
}
async function publishWriterPreparation(r,record){
 const marker='<!-- independent-writer-preparation:'+r.requestId+':'+record.status+' -->';
 await deliverRecoveryReport(r.issueNumber,marker,()=>{
 const projection={requestId:r.requestId,preimageIssueNumber:r.preimageIssueNumber,status:record.status,code:record.code,
  executionRoute:'INDEPENDENT_WATCHDOG',operationalWrites:0,executionAuthorized:false,
  ...(record.result?{result:projectWriterPreparation(record.result,r)}:{}),
  ...(record.status==='BLOCKED'?{...projectWriterPreparationDiagnostics(record),...projectWriterPreparationImportDiagnostics(record)}:{})};
  return marker+'\nWriter preparation (read-only)\n```json\n'+JSON.stringify(projection,null,2)+'\n```';
 });
}
export function validateRecoveryLaneSpec(raw,r){
 need(Buffer.isBuffer(raw)&&sha(raw)===r.approvalManifestSha256,'RECOVERY_LANE_SPEC_HASH_MISMATCH');
 const a=JSON.parse(raw);
 if(isPreSwitch(a)){
  need(a.approved===true&&a.operation==='RECONCILE_PRE_SWITCH_INTAKE'&&a.requestId===preSwitchId&&
   a.requestId===r.originalRequestId&&a.issueNumber===5667&&a.targetControllerSha===preSwitchTarget&&
   a.targetControllerSha===r.targetControllerSha&&a.actualControllerSha===preSwitchPrevious&&a.proofIssueNumber===5692&&
   /^[a-f0-9]{40}$/.test(a.sourceSha??'')&&/^[a-f0-9]{64}$/.test(a.proofCommitment??'')&&
   Array.isArray(a.files)&&a.files.length===preSwitchFiles.length&&
   preSwitchFiles.every(p=>a.files.filter(f=>f.path===p&&/^[a-f0-9]{64}$/.test(f.sha256??'')).length===1),
   'RECOVERY_LANE_PRE_SWITCH_SPEC_INVALID');
  return a;
 }
 need(a.schema==='ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2'&&a.approved===true&&a.operation==='RECONCILE_INSTALLED'&&
  a.requestId===r.originalRequestId&&a.targetControllerSha===r.targetControllerSha&&Number.isSafeInteger(a.issueNumber)&&
  /^[a-f0-9]{40}$/.test(a.sourceSha??'')&&Array.isArray(a.files)&&a.files.length===4&&
  sourceFiles.every(p=>a.files.filter(f=>f.path===p&&/^[a-f0-9]{64}$/.test(f.sha256??'')).length===1)&&
  exact(a.casDigests,casKeys)&&casKeys.every(k=>/^[a-f0-9]{64}$/.test(a.casDigests[k]))&&
  a.approvedCurrentWriterConfigSha256===a.casDigests.writerSha256&&
  ['CORE_STATUS_READONLY','PUBLIC_CORE_STATUS'].includes(a.proof?.kind), 'RECOVERY_LANE_SPEC_INVALID');
 return a;
}
export function sameRecoveryCas(checked,spec){
 if(isPreSwitch(spec))return checked?.status==='PRE_SWITCH_CURRENT_STATE_PROOF_VERIFIED'&&
  checked.requestId===spec.requestId&&checked.actualControllerSha===spec.actualControllerSha&&
  checked.targetControllerSha===spec.targetControllerSha&&checked.proofCommitment===spec.proofCommitment&&
  checked.changed===false&&checked.recoveryAuthorized===false;
 return checked?.status==='ORIGINAL_LINEAGE_VERIFIED_READONLY'&&checked.requestId===spec.requestId&&
  checked.targetControllerSha===spec.targetControllerSha&&checked.changed===false&&checked.recoveryAuthorized===false&&
  exact(checked.casDigests,casKeys)&&casKeys.every(k=>checked.casDigests[k]===spec.casDigests[k]);
}
export function decideSupervisorReconnect({host,status,owner,ownerAlive,childrenAlive,sourceVerified,targetSha}){
 if(host?.controllerSourceSha!==targetSha||sourceVerified!==true)return 'SOURCE_UNVERIFIED';
 if(ownerAlive===true)return owner?.pid===status?.pid&&status?.sourceSha===targetSha?'ALREADY_RUNNING':'OWNER_UNVERIFIED';
 return ownerAlive===false&&childrenAlive===false?'RECONNECT_VERIFIED_INSTALLED':'OWNER_UNVERIFIED';
}

// A completed Desktop continuation has its own approved source, but never a
// new effect claim. Verify immutable historical evidence, not current mutable
// runtime files (which may legitimately have advanced since the archive).
export function verifyContinuationArchive({r,originalBytes,continuationBytes,evidence}={}){
 try{
  const {receiptBytes,claimBytes,journalBytes,archiveBytes,ownerBytes,markerBytes,ledgerBytes,stageBytes,
   installLeaseAbsent,recoveryLeaseAbsent}=evidence;
  if(r.inspect||!id.test(r.requestId)||!original.test(r.originalRequestId)||
   installLeaseAbsent!==true||recoveryLeaseAbsent!==true||
   ![originalBytes,continuationBytes,receiptBytes,claimBytes,journalBytes,archiveBytes,ownerBytes,markerBytes,ledgerBytes,stageBytes].every(Buffer.isBuffer))return null;
  const old=validateRecoveryLaneSpec(originalBytes,r);
  const next=validateRecoveryLaneSpec(continuationBytes,{...r,approvalManifestSha256:sha(continuationBytes)});
  if(isPreSwitch(old)||isPreSwitch(next)||old.sourceSha===next.sourceSha||
   old.continuation!==undefined||next.watchdogOrigin!==undefined)return null;
  const c=next.continuation,receipt=JSON.parse(receiptBytes),claim=JSON.parse(claimBytes),
   journal=JSON.parse(journalBytes),done=JSON.parse(archiveBytes),stage=JSON.parse(stageBytes);
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const scope=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!['sourceSha','files','continuation'].includes(k)));
  if(!same(scope(old),scope(next))||
   !exact(c,['schema','requestId','issueNumber','originalApprovalSha256','receiptSha256','claimSha256'])||
   c.schema!=='ZGMINI_INSTALLED_RECOVERY_CONTINUATION_V1'||c.requestId!==r.requestId||c.issueNumber!==r.issueNumber||
   c.originalApprovalSha256!==sha(originalBytes)||c.receiptSha256!==sha(receiptBytes)||c.claimSha256!==sha(claimBytes)||
   receipt.schema!=='ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1'||receipt.requestId!==r.requestId||
   receipt.issueNumber!==r.issueNumber||receipt.originalRequestId!==r.originalRequestId||receipt.bodyDigest!==r.bodyDigest||
   receipt.status!=='UNKNOWN'||receipt.code!=='RECOVERY_LANE_RESULT_NOT_VERIFIED'||receipt.leaseArchived===true||
   !exact(claim,['requestId','issueNumber','originalRequestId'])||
   claim.requestId!==r.requestId||claim.issueNumber!==r.issueNumber||claim.originalRequestId!==r.originalRequestId||
   stage.sourceSha!==old.sourceSha||stage.specSha256!==sha(originalBytes)||!/^[a-f0-9]{40}$/.test(stage.mainSha??''))return null;
  if(journal.schema!=='ZGMINI_INSTALLED_RECOVERY_CONTINUATION_JOURNAL_V1'||
   journal.requestId!==r.originalRequestId||journal.originalRecoveryRequestId!==r.requestId||
   journal.originalReceiptSha256!==c.receiptSha256||journal.originalClaimSha256!==c.claimSha256||
   journal.approvalSha256!==sha(continuationBytes)||journal.status!=='CONTINUATION_STARTED'||
   journal.originalRequestRetried!==false||!Number.isSafeInteger(journal.pid)||journal.pid<=0)return null;
  const times=[receipt.at,journal.at,done.archivedAt].map(v=>Date.parse(v));
  if(!times.every(Number.isFinite)||times[0]>times[1]||times[1]>times[2])return null;
  if(done.schema!=='ZGMINI_PC_INSTALLED_RECOVERY_RESULT_V1'||
   done.status!=='RECOVERED_INSTALLED_STATE'||done.code!=='INSTALLED_RUNTIME_RECOVERED_HISTORIC_POSTCHECK_UNKNOWN'||
   done.requestId!==r.originalRequestId||done.installedSha!==r.targetControllerSha||done.sourceSha!==next.sourceSha||
   done.leaseArchived!==true||done.historicalLedgerPreserved!==true||done.historicalPostcheck!=='OUTCOME_UNKNOWN'||
   done.originalPostcheckVerified!==false||done.originalRequestRetried!==false||done.controllerChanged!==false||
   done.workflowChanged!==false||done.writerChanged!==false||done.dbD1Writes!==0||
   !Array.isArray(done.failedChecks)||done.failedChecks.length!==0||!exact(done.casDigests,casKeys)||
   !casKeys.every(k=>done.casDigests[k]===old.casDigests[k])||
   sha(ownerBytes)!==old.casDigests.ownerSha256||sha(markerBytes)!==old.casDigests.markerSha256||
   sha(ledgerBytes)!==old.casDigests.ledgerSha256)return null;
  return {schema:'ZGMINI_RECOVERY_CONTINUATION_RECONCILIATION_V1',requestId:r.requestId,
   originalRequestId:r.originalRequestId,issueNumber:r.issueNumber,bodyDigest:r.bodyDigest,
   status:'PASS',code:'RECOVERY_LANE_CONTINUATION_ARCHIVE_RECONCILED',leaseArchived:true,
   historicalPostcheck:'OUTCOME_UNKNOWN',originalRequestRetried:false,originalReceiptPreserved:true,
   originalReceiptSha256:sha(receiptBytes),originalClaimSha256:sha(claimBytes),
   originalApprovalSha256:sha(originalBytes),continuationApprovalSha256:sha(continuationBytes),
   journalSha256:sha(journalBytes),archiveSha256:sha(archiveBytes),sourceSha:next.sourceSha,archivedAt:done.archivedAt};
 }catch{return null;}
}
// undefined: legacy route, null: continuation evidence incomplete. The
// original UNKNOWN is never rewritten. A saved positive proof is historical
// delivery evidence, not an admission cache; reverify all local digests.
export async function reconcileCompletedContinuation(r,p){
 const first=p.readEvidence();
 if(first===undefined||first===null)return first;
 const saved=p.loadSaved();
 let originalBytes,continuationBytes;
 if(saved){
  originalBytes=Buffer.from(saved.originalApprovalBase64??'','base64');
  continuationBytes=Buffer.from(saved.continuationApprovalBase64??'','base64');
 }else{
  [originalBytes,continuationBytes]=await Promise.all([p.readApproval('installed'),p.readApproval('continuation')]);
 }
 const evidence=p.readEvidence();
 if(!evidence)return null;
 const result=verifyContinuationArchive({r,originalBytes,continuationBytes,evidence});
 if(!result)return null;
 if(saved){
  need(JSON.stringify(saved.result)===JSON.stringify(result),'RECOVERY_CONTINUATION_SAVED_PROOF_DRIFT');
 }else{
  p.saveVerified({result,originalApprovalBase64:originalBytes.toString('base64'),
   continuationApprovalBase64:continuationBytes.toString('base64')});
 }
 return result;
}
function continuationEvidence(r,file){
 const effect=sha('INSTALLED_RECOVERY:'+r.originalRequestId);
 const journal=path.join(maintenance,'requests','continuation-'+effect+'.json');
 if(!fs.existsSync(journal))return undefined;
 if(fs.existsSync(maintenance+'/leases/controller-install')||fs.existsSync(maintenance+'/leases/controller-recovery'))return null;
 const dir=path.join(maintenance,'recovery');direct(dir,true);
 const files=fs.readdirSync(dir).filter(n=>n.startsWith(r.originalRequestId+'-installed-')&&n.endsWith('.complete.json'));
 if(files.length!==1)return null;
 const archive=path.join(dir,files[0]),archived=archive.replace(/\.complete\.json$/,'.lease');
 return {receiptBytes:direct(file),claimBytes:direct(path.join(maintenance,'requests','effect-'+effect+'.json')),
  journalBytes:direct(journal),archiveBytes:direct(archive),ownerBytes:direct(path.join(archived,'owner.json')),
  markerBytes:direct(path.join(archived,'RECOVERY_REQUIRED.json')),
  ledgerBytes:direct(path.join(maintenance,'ledger',r.originalRequestId+'.json')),
  stageBytes:direct(path.join(home,'sources',r.requestId,'.recovery-stage.json')),
  installLeaseAbsent:!fs.existsSync(maintenance+'/leases/controller-install'),
  recoveryLeaseAbsent:!fs.existsSync(maintenance+'/leases/controller-recovery')};
}
async function readContinuationApproval(r,kind){
 need(['installed','continuation'].includes(kind),'RECOVERY_CONTINUATION_APPROVAL_KIND_INVALID');
 const f=await api('contents/approvals/maintenance-recoveries/'+r.originalRequestId+'.'+kind+'.json?ref=main');
 const b=Buffer.from(f.content??'','base64');
 need(f.type==='file'&&f.encoding==='base64'&&blob(b)===f.sha,'RECOVERY_CONTINUATION_APPROVAL_BLOB_UNVERIFIED');
 return b;
}

// Ports make crash, receiver absence and publication failure testable without operational effects.
export async function processRecoveryLaneIssue(issue,p){
 const r=parseRecoveryLaneIssue(issue);if(!r)return {status:'IGNORED'};
 let record=await p.load(r);
 if(record){
  need(record.bodyDigest===r.bodyDigest&&record.issueNumber===r.issueNumber,'RECOVERY_LANE_REQUEST_CHANGED');
  if(record.status==='UNKNOWN'&&record.code==='RECOVERY_LANE_RESULT_NOT_VERIFIED'&&p.reconcileContinuation){
   const continued=await p.reconcileContinuation(record,r);
   if(continued!==undefined){
    const observed=continued??record;
    try{await p.publish(r,observed);}catch{/* Only historical delivery retries. */}
    return {...observed,reused:true};
   }
  }
  if(['RUNNING','UNKNOWN'].includes(record.status)){
   const recovered=await p.reconcile?.(record,r);
   if(recovered){record={...record,...recovered};await p.save(r,record);}
  }
  try{await p.publish(r,record);}catch{/* Durable result remains; no execution retry. */}
  return {...record,reused:true};
 }
 const spec=validateRecoveryLaneSpec(await p.spec(r),r);
 const staged=await p.stage(r,spec);
 const preSwitch=isPreSwitch(spec);
 const inspected=await p.execute(staged,spec,preSwitch?'inspect-preswitch':'inspect-installed');
 if(inspected?.status==='RECOVERED_INSTALLED_STATE'&&inspected.requestId===r.originalRequestId&&inspected.leaseArchived===true){
  const prior=await p.reconcile?.(null,r);
  need(prior?.status==='PASS','RECOVERY_LANE_EXISTING_ARCHIVE_UNVERIFIED');
  record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',requestId:r.requestId,issueNumber:r.issueNumber,
   originalRequestId:r.originalRequestId,bodyDigest:r.bodyDigest,...prior,changed:false,at:new Date().toISOString()};
  await p.save(r,record,true);try{await p.publish(r,record);}catch{}
  return record;
 }
 need(sameRecoveryCas(inspected,spec),'RECOVERY_LANE_PREFLIGHT_OR_CAS_MISMATCH');
 if(r.inspect){
  record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',requestId:r.requestId,issueNumber:r.issueNumber,
   originalRequestId:r.originalRequestId,bodyDigest:r.bodyDigest,status:'PASS',code:'RECOVERY_LANE_READONLY_VERIFIED',
   changed:false,leaseArchived:false,at:new Date().toISOString()};
  await p.save(r,record,true);
 }else{
  record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',requestId:r.requestId,issueNumber:r.issueNumber,
   originalRequestId:r.originalRequestId,bodyDigest:r.bodyDigest,status:'RUNNING',code:'RECOVERY_LANE_CLAIMED',at:new Date().toISOString()};
  await p.save(r,record,true);
  try{
   await p.claim(r); // Same atomic original-effect key as the existing Receiver.
   if(!preSwitch)await p.reconnect(r,spec,staged);
   const result=await p.execute(staged,spec,preSwitch?'reconcile-preswitch':'reconcile-installed');
   record={...record,executionOutcome:{status:typeof result?.status==='string'?result.status.slice(0,80):null,code:typeof result?.code==='string'&&/^[A-Z][A-Z0-9_]{1,90}$/.test(result.code)?result.code:null}};
   const verified=preSwitch?
    result.status==='PRE_SWITCH_INTAKE_RECOVERED'&&result.actualControllerSha===spec.actualControllerSha&&
    result.proofCommitment===spec.proofCommitment&&result.workflowEnabled===true&&
    result.backlogReconciled===true&&result.originalLedgerPreserved===true:
    result.status==='RECOVERED_INSTALLED_STATE'&&result.installedSha===spec.targetControllerSha;
   need(verified&&result.requestId===spec.requestId&&result.leaseArchived===true&&
    result.originalRequestRetried===false,'RECOVERY_LANE_RESULT_NOT_VERIFIED');
   record={...record,status:'PASS',code:result.code,leaseArchived:true,historicalPostcheck:preSwitch?'NOT_STARTED':'OUTCOME_UNKNOWN',at:new Date().toISOString()};
  }catch(e){
   const excluded=['EEXIST','RECOVERY_LANE_RECEIVER_ALREADY_CLAIMED','RECOVERY_LANE_REQUEST_REVOKED'].includes(e?.code);
   record={...record,status:excluded?'BLOCKED':'UNKNOWN',code:e?.code==='EEXIST'?'RECOVERY_LANE_EFFECT_ALREADY_CLAIMED':safe(e),at:new Date().toISOString()};
  }
  await p.save(r,record);
 }
 try{await p.publish(r,record);}catch{/* Only result transfer is retried. */}
 return record;
}

// Optional exact-source Guardian helper for the new approved recovery origin.
async function bindRecoveryOriginHelper(directory,spec,existing){
 if(spec.watchdogOrigin!=='ATTEST_RECOVERY_V1')return;
 need(!isPreSwitch(spec),'RECOVERY_LANE_ORIGIN_SCOPE_INVALID');
 const rel='watchdog-b/guardian-rotate.vbs',file=path.join(directory,rel);
 // run() decodes stdout; Git show bytes for the UTF-8 ASCII helper are preserved.
 const pinned=Buffer.from(await run('git',['show',spec.sourceSha+':'+rel],directory));
 need(pinned.length>0&&pinned.length<=65536,'RECOVERY_LANE_ORIGIN_HELPER_INVALID');
 const local=direct(file);
 if(existing)need(local.equals(pinned),'RECOVERY_LANE_ORIGIN_HELPER_DRIFT');
 else fs.writeFileSync(file,pinned);
}
async function stage(r,spec){
 const revision=await api('git/ref/heads/main');const head=revision.object?.sha;
 need(/^[a-f0-9]{40}$/.test(head??''),'RECOVERY_LANE_MAIN_UNVERIFIED');
 const directory=path.join(home,'sources',r.requestId);
 if(fs.existsSync(directory)){
  const saved=json(path.join(directory,'.recovery-stage.json'));
  need(saved.specSha256===r.approvalManifestSha256&&saved.sourceSha===spec.sourceSha&&
   spec.files.every(f=>sha(direct(path.join(directory,f.path)))===f.sha256), 'RECOVERY_LANE_STAGE_UNVERIFIED');
  await bindRecoveryOriginHelper(directory,spec,true);
  return directory;
 }
 await run('git',['clone','--quiet','--filter=blob:none','--no-checkout','--single-branch','--branch','main',
  'https://github.com/'+repository+'.git',directory],home,120000);
 await run('git',['checkout','--detach',head],directory);
 await run('git',['merge-base','--is-ancestor',spec.sourceSha,'HEAD'],directory);
 const rel='approvals/maintenance-recoveries/'+r.originalRequestId+'.installed.json';
 const specBytes=Buffer.from(await run('git',['show','HEAD:'+rel],directory));
 need(sha(specBytes)===r.approvalManifestSha256,'RECOVERY_LANE_MAIN_SPEC_CHANGED');
 direct(path.join(directory,rel));fs.writeFileSync(path.join(directory,rel),specBytes);
 for(const f of spec.files){
  const bytes=Buffer.from(await run('git',['show',spec.sourceSha+':'+f.path],directory));
  need(sha(bytes)===f.sha256,'RECOVERY_LANE_SOURCE_PIN_MISMATCH');
  direct(path.join(directory,f.path));fs.writeFileSync(path.join(directory,f.path),bytes);
 }
 await bindRecoveryOriginHelper(directory,spec,false);
 write(path.join(directory,'.recovery-stage.json'),{mainSha:head,sourceSha:spec.sourceSha,specSha256:r.approvalManifestSha256},true);
 return directory;
}
async function execute(directory,spec,mode){
 let output;
 const args=isPreSwitch(spec)?[path.join(directory,'tools/controller-intake-recovery.mjs'),mode,'--source-sha',spec.sourceSha]:
  [path.join(directory,'tools/maintenance-recovery.mjs'),mode,'--request-id',spec.requestId,'--source-sha',spec.sourceSha];
 try{output=await run(node,args,directory,isPreSwitch(spec)?600000:240000);}
 catch(e){output=e.output;if(!output)throw e;}
 try{return JSON.parse(output.trim());}catch{throw Object.assign(Error(),{code:'RECOVERY_LANE_EXECUTION_OUTPUT_UNKNOWN'});}
}
async function publishRecovery(r,record,preflight=false){
 const marker='<!-- independent-recovery-lane:'+r.requestId+':'+record.status+(preflight?':'+record.code:'')+' -->';
 await deliverRecoveryReport(r.issueNumber,marker,()=>{
 const publicResult={requestId:record.requestId,originalRequestId:record.originalRequestId,status:record.status,code:record.code,
  leaseArchived:record.leaseArchived??false,originalRequestRetried:false,historicalPostcheck:record.historicalPostcheck??'UNCHANGED',
  ...(record.operation==='recovery-lane-update'&&record.status==='BLOCKED'&&record.code===preEffectCode&&record.runtimeFileEffectStarted===false?{runtimeFileEffectStarted:false}:{}),
  ...(record.operation==='recovery-lane-update'&&record.installerDiagnostic&&
      /^RECOVERY_INSTALL_[A-Z0-9_]{1,70}$/.test(record.installerDiagnostic.code??'')?
   {installerDiagnostic:{stage:record.installerDiagnostic.stage,code:record.installerDiagnostic.code,exitCode:record.installerDiagnostic.exitCode}}:{})};
  return marker+'\nIndependent recovery executor\n```json\n'+JSON.stringify(publicResult,null,2)+'\n```';
 });
}

// The worker deliberately exits when its installed bytes change. An updater
// must survive that exit and the subsequent cooperative Watchdog rotation.
export function startRecoveryInstaller(directory,source,start=spawn){
 // Keep the existing detached lifecycle. Diagnostic writes are best effort,
 // fixed to the already authenticated staging directory, and never authorize
 // a second execution or change the install outcome.
 const preserve=(stage,error,exitCode)=>{
  try{
   direct(directory,true);
   const code=stage==='SPAWN_ERROR'?
    (['ENOENT','EACCES','EPERM','EAGAIN','EMFILE','ENFILE'].includes(error?.code)?
     'RECOVERY_INSTALL_SPAWN_'+error.code:'RECOVERY_INSTALL_SPAWN_UNVERIFIED'):
    'RECOVERY_INSTALL_PROCESS_EXIT';
   write(path.join(directory,stage==='SPAWN_ERROR'?'recovery-installer-spawn-error.json':'recovery-installer-process-exit.json'),
    {schema:'ZGMINI_RECOVERY_INSTALL_LAUNCH_V1',sourceSha:source,stage,code,
     exitCode:Number.isInteger(exitCode)&&exitCode>=0&&exitCode<=255?exitCode:null,at:new Date().toISOString()},true);
  }catch{/* Diagnostics must never interfere with the original effect. */}
 };
 let child;
 try{
  child=start(node,[path.join(directory,'tools/install-recovery-lane.mjs'),source],
   {cwd:directory,windowsHide:true,detached:true,stdio:'ignore'});
 }catch(e){preserve('SPAWN_ERROR',e);throw e;}
 child.on('error',e=>preserve('SPAWN_ERROR',e));
 child.on('exit',code=>preserve('PROCESS_EXIT',null,code));
 child.unref();return child;
}

// A verified diagnostic is a failure observation, not proof that an effect
// did not occur. No replay, release or new admission is derived from it.
export function readRecoveryInstallerDiagnostic(directory,source){
 const files=['recovery-installer-exit.json','recovery-installer-spawn-error.json','recovery-installer-process-exit.json'];
 const stages=new Set(['START','OPERATOR_ENVIRONMENT','MAIN_MANIFEST','SOURCE_INTEGRITY','INSTALLED_PREIMAGE',
  'MAINTENANCE_INTEGRITY','OPERATOR_ANCESTRY','WATCHDOG_ORIGIN','INSTALL_LEASE','PROTECTION_AND_ACL',
  'TRANSITION_ADMISSION','INSTALL_CLAIM','STAGE_FILES','EFFECT_CAS','FILE_REPLACEMENT','GUARDIAN_ACTIVATION','SPAWN_ERROR','PROCESS_EXIT']);
 for(const name of files){
  try{
   const file=path.join(directory,name);
   if(fs.lstatSync(file).size>4096)continue;
   const x=json(file);
   if(x.sourceSha!==source||!stages.has(x.stage)||!/^RECOVERY_INSTALL_[A-Z0-9_]{1,70}$/.test(x.code??'')||
      !Number.isFinite(Date.parse(x.at)))continue;
   const installer=x.schema==='ZGMINI_RECOVERY_INSTALL_EXIT_V1'&&name===files[0]&&x.status==='AUTOMATION_BLOCKED'&&x.exitCode===2;
   const spawn=x.schema==='ZGMINI_RECOVERY_INSTALL_LAUNCH_V1'&&name===files[1]&&x.stage==='SPAWN_ERROR';
   const exit=x.schema==='ZGMINI_RECOVERY_INSTALL_LAUNCH_V1'&&name===files[2]&&x.stage==='PROCESS_EXIT'&&Number.isInteger(x.exitCode)&&x.exitCode>0&&x.exitCode<=255;
   if(!installer&&!spawn&&!exit)continue;
   return {stage:x.stage,code:x.code,exitCode:Number.isInteger(x.exitCode)&&x.exitCode>=0&&x.exitCode<=255?x.exitCode:null};
  }catch{/* Legacy staging, missing receipts and invalid receipts remain unknown. */}
 }
 return null;
}

// A conservative, request-scoped observation only. This must not gate launch,
// release an effect claim, replay an installer or reinterpret an old UNKNOWN.
const preEffectCode='RECOVERY_LANE_UPDATE_PREIMAGE_CHANGED_BEFORE_EFFECT';
const busyEffectCode='RECOVERY_LANE_UPDATE_TRANSITION_BUSY_BEFORE_EFFECT';
function absentRecoveryEntry(file){
 try{fs.lstatSync(file);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}
}
function updateObservationPaths(r,record,directory,watchdogRoot){
 if(!/^pc-[a-f0-9-]{36}$/.test(r?.requestId??'')||!(/^[a-f0-9]{40}$/.test(r?.sourceSha??''))||
  !(/^[a-f0-9]{64}$/.test(r?.manifestSha256??''))||record?.schema!=='ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1'||
  record.operation!=='recovery-lane-update'||record.status!=='RUNNING'||record.code!=='RECOVERY_LANE_UPDATE_CLAIMED'||
  record.requestId!==r.requestId||record.sourceSha!==r.sourceSha||record.issueNumber!==r.issueNumber||
  record.bodyDigest!==r.bodyDigest||!Number.isFinite(Date.parse(record.at)))return null;
 const expected=path.join(watchdogRoot,'recovery-lane','sources',r.requestId);
 if(path.resolve(directory)!==path.resolve(expected))return null;
 direct(watchdogRoot,true);direct(directory,true);
 const area=path.join(watchdogRoot,'recovery-lane-install');direct(area,true);
 return {claim:path.join(area,'claim-'+r.sourceSha),active:path.join(area,'active'),
  exit:path.join(directory,'recovery-installer-exit.json'),
  spec:path.join(directory,'approvals','recovery-lanes',r.sourceSha+'.json'),
  installer:path.join(directory,'tools','install-recovery-lane.mjs')};
}
export function observeRecoveryUpdateBaseline(args){
 try{
  const p=updateObservationPaths(args.r,args.record,args.directory,args.watchdogRoot);
  return !!p&&absentRecoveryEntry(p.exit)&&absentRecoveryEntry(p.claim)&&absentRecoveryEntry(p.active);
 }catch{return false;}
}
// Unlike the preimage-drift baseline, contention may legitimately exist
// at launch and at observation. The foreign owner's state is not our proof.
export function observeRecoveryBusyBaseline(args){
 try{
  const p=updateObservationPaths(args.r,args.record,args.directory,args.watchdogRoot);
  return !!p&&absentRecoveryEntry(p.exit)&&absentRecoveryEntry(p.claim);
 }catch{return false;}
}
export function classifyRecoveryUpdateBusy({r,record,directory,watchdogRoot,busyBaseline,now=Date.now()}={}){
 try{
  if(busyBaseline!==true||!Number.isFinite(now))return null;
  const p=updateObservationPaths(r,record,directory,watchdogRoot);
  if(!p||!absentRecoveryEntry(p.claim)||fs.lstatSync(p.exit).size>4096)return null;
  const raw=direct(p.exit),x=JSON.parse(raw),at=Date.parse(x.at);
  if(x.schema!=='ZGMINI_RECOVERY_INSTALL_EXIT_V1'||x.sourceSha!==r.sourceSha||
   x.stage!=='TRANSITION_ADMISSION'||x.status!=='AUTOMATION_BLOCKED'||x.exitCode!==2||
   x.code!=='RECOVERY_INSTALL_TRANSITION_BUSY'||!Number.isFinite(at)||at<Date.parse(record.at)||at>now)return null;
  const approval=direct(p.spec),spec=JSON.parse(approval);
  if(sha(approval)!==r.manifestSha256||spec.schema!=='ZGMINI_RECOVERY_LANE_INSTALL_V1'||
   spec.sourceSha!==r.sourceSha||spec.operation!=='WATCHDOG_RECOVERY_LANE_ONLY'||spec.interruptedInstall!==null||
   Object.hasOwn(spec,'preReconcile')||sha(direct(p.installer))!==spec.files?.['tools/install-recovery-lane.mjs'])return null;
  // The exact pinned installer only emits this code when its shared-name
  // acquisition fails before the per-source effect claim. Foreign writes are
  // permitted concurrently; no claim absence or owner health is inferred
  // from their manifest, and no foreign owner is touched.
  if(!absentRecoveryEntry(p.claim)||!direct(p.exit).equals(raw))return null;
  return {status:'BLOCKED',code:busyEffectCode,runtimeFileEffectStarted:false,
   installerDiagnostic:{stage:x.stage,code:x.code,exitCode:x.exitCode}};
 }catch{return null;}
}
export function classifyRecoveryUpdatePreEffect({r,record,directory,watchdogRoot,baseline,now=Date.now()}={}){
 try{
  if(baseline!==true||!Number.isFinite(now))return null;
  const p=updateObservationPaths(r,record,directory,watchdogRoot);
  if(!p||!absentRecoveryEntry(p.claim)||!absentRecoveryEntry(p.active)||fs.lstatSync(p.exit).size>4096)return null;
  const raw=direct(p.exit),x=JSON.parse(raw),at=Date.parse(x.at);
  // Only the original installer-authored receipt, before the first possible
  // runtime or preReconcile effect. Generic process exits are not evidence.
  if(x.schema!=='ZGMINI_RECOVERY_INSTALL_EXIT_V1'||x.sourceSha!==r.sourceSha||
   x.stage!=='INSTALLED_PREIMAGE'||x.status!=='AUTOMATION_BLOCKED'||x.exitCode!==2||
   x.code!=='RECOVERY_INSTALL_PREIMAGE_DRIFT'||!Number.isFinite(at)||at<Date.parse(record.at)||at>now)return null;
  const approval=direct(p.spec),spec=JSON.parse(approval);
  if(sha(approval)!==r.manifestSha256||spec.schema!=='ZGMINI_RECOVERY_LANE_INSTALL_V1'||
   spec.sourceSha!==r.sourceSha||spec.operation!=='WATCHDOG_RECOVERY_LANE_ONLY'||spec.interruptedInstall!==null||
   Object.hasOwn(spec,'preReconcile')||!(/^[a-f0-9]{64}$/.test(spec.installedManifestSha256??''))||
   !(/^[a-f0-9]{64}$/.test(spec.installedWatchdogSha256??''))||
   sha(direct(p.installer))!==spec.files?.['tools/install-recovery-lane.mjs'])return null;
  const manifestFile=path.join(watchdogRoot,'INSTALL.json'),watchFile=path.join(watchdogRoot,'runner-watchdog.mjs');
  const installedRaw=direct(manifestFile),installed=JSON.parse(installedRaw),watch=direct(watchFile);
  // Require an independently observed, internally consistent successor, not
  // missing or partially replaced runtime bytes. Do not bless a target install.
  if(installed.recoveryLane?.sourceSha===r.sourceSha||sha(watch)!==installed.sha256||
   (sha(installedRaw)===spec.installedManifestSha256&&sha(watch)===spec.installedWatchdogSha256))return null;
  if(!absentRecoveryEntry(p.claim)||!absentRecoveryEntry(p.active)||!direct(p.exit).equals(raw)||
   !direct(manifestFile).equals(installedRaw)||!direct(watchFile).equals(watch))return null;
  return {status:'BLOCKED',code:preEffectCode,runtimeFileEffectStarted:false,
   installerDiagnostic:{stage:x.stage,code:x.code,exitCode:x.exitCode}};
 }catch{return null;}
}

// Fixed self-update entry. It stages authenticated Main source and invokes only
// the pinned bootstrap installer, without using the Controller/Receiver handoff.
// The operator resume and automatic finalizer must compete for the same
// nonce-fixed, nonempty destination. Never rename a successor's active.
export function archiveCompletedRecoveryUpdate(area,raw,{pidAlive=alive}={}){
 const owner=JSON.parse(raw);
 need(Number.isSafeInteger(owner.pid)&&owner.pid>0&&/^[a-f0-9]{40}$/.test(owner.sourceSha??'')&&
  /^[a-f0-9-]{36}$/.test(owner.nonce??'')&&pidAlive(owner.pid)===false,'RECOVERY_LANE_UPDATE_CLAIM_CHANGED');
 const active=path.join(area,'active'),archived=path.join(area,'recovery-released-'+owner.nonce);
 direct(area,true);
 const verify=dir=>{
  direct(dir,true);need(fs.readdirSync(dir).length===1&&direct(path.join(dir,'owner.json')).equals(raw),'RECOVERY_LANE_UPDATE_CLAIM_CHANGED');
 };
 if(fs.existsSync(archived)){verify(archived);return;}
 verify(active);
 need(pidAlive(owner.pid)===false,'RECOVERY_LANE_UPDATE_CLAIM_CHANGED');
 try{fs.renameSync(active,archived);}catch(e){if(!fs.existsSync(archived))throw e;}
 verify(archived);
}
// The installed worker is standalone; use the same nonempty-directory
// publication contract as the pinned operator installer, without an import.
export function readRecoveryCompletion(file,original){
 const dir=file.replace(/\.json$/,''),published=path.join(dir,'receipt.json');
 const valid=value=>{
  const keys=['schema','sourceSha','sourceMainSpecSha256','oldPid','maintenanceManifestSha256','protectionSha256'];
  need(value?.status==='PASS'&&keys.every(k=>value[k]===original[k])&&
   (value.code==='RECOVERY_INSTALL_COMPLETED_STATE_VERIFIED_AFTER_INTERRUPTION'||
    (value.code==='RECOVERY_INSTALL_STAGED_ACTIVATION_RESUMED'&&Number.isSafeInteger(value.newPid)&&value.newPid>0&&
     value.newPid!==original.oldPid&&value.reinstalled===false)),'RECOVERY_LANE_UPDATE_COMPLETION_DRIFT');
  return value;
 };
 let legacy=null,current=null;
 if(!absentRecoveryEntry(file))legacy=valid(json(file));
 if(!absentRecoveryEntry(dir)){
  direct(dir,true);need(fs.readdirSync(dir).length===1,'RECOVERY_LANE_UPDATE_COMPLETION_DRIFT');
  current=valid(json(published));
 }
 if(legacy&&current&&Object.hasOwn(legacy,'newPid')&&Object.hasOwn(current,'newPid'))
  need(legacy.newPid===current.newPid,'RECOVERY_LANE_UPDATE_COMPLETION_DRIFT');
 return current??legacy;
}
export function publishRecoveryCompletion(file,original,result){
 const prior=readRecoveryCompletion(file,original);if(prior)return prior;
 const dir=file.replace(/\.json$/,''),prepared=dir+'.prepared-'+randomUUID();
 fs.mkdirSync(prepared);
 const fd=fs.openSync(path.join(prepared,'receipt.json'),'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(result,null,2)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 const concurrent=readRecoveryCompletion(file,original);if(concurrent)return concurrent;
 try{fs.renameSync(prepared,dir);}catch(e){if(absentRecoveryEntry(dir))throw e;}
 const saved=readRecoveryCompletion(file,original);
 need(saved,'RECOVERY_LANE_UPDATE_COMPLETION_DRIFT');return saved;
}
// A Guardian restart reconciles its durable install result; it never invokes B twice.
async function processLaneUpdate(issue){
 const r=parseRecoveryLaneUpdate(issue),file=path.join(home,'requests',sha(r.requestId)+'.json');
 const completed=async()=>{
  const resultFile=path.join(path.dirname(home),'recovery-lane-install','claim-'+r.sourceSha,'result.json');
  if(!fs.existsSync(resultFile))return null;
  const completeFile=resultFile.replace('result.json','result.complete.json');
  const original=json(resultFile);
  let result=readRecoveryCompletion(completeFile,original)??original;
  const installed=json(path.join(path.dirname(home),'INSTALL.json'));
  if(result.sourceSha!==r.sourceSha||installed.recoveryLane?.sourceSha!==r.sourceSha||
   sha(direct(path.join(path.dirname(home),'independent-recovery-lane.mjs')))!==installed.recoveryLane.sha256||
   sha(direct(path.join(path.dirname(home),'runner-watchdog.mjs')))!==installed.sha256)return null;
  const active=path.join(path.dirname(home),'recovery-lane-install','active');
  let activeBytes=null,activeOwner=null;
  if(fs.existsSync(active)){
   activeBytes=direct(active+'/owner.json');activeOwner=JSON.parse(activeBytes);
   if(activeOwner.sourceSha!==r.sourceSha||alive(activeOwner.pid)!==false)return result.status==='PASS'?result:null;
  }
  if(result.status!=='PASS'){
   if(!['STAGED','RECOVERY_REQUIRED'].includes(result.status)||result.sourceMainSpecSha256!==r.manifestSha256||
    sha(direct(maintenance+'/MAINTENANCE_INSTALL.json'))!==result.maintenanceManifestSha256)return null;
   const f=await api('contents/approvals/recovery-lanes/'+r.sourceSha+'.json?ref=main'),raw=Buffer.from(f.content??'','base64');
   need(blob(raw)===f.sha&&sha(raw)===r.manifestSha256,'RECOVERY_LANE_UPDATE_RECONCILIATION_SPEC_DRIFT');
   const spec=JSON.parse(raw),helper=await api('contents/tools/install-runner-watchdog.mjs?ref='+r.sourceSha);
   const bytes=Buffer.from(helper.content??'','base64');
   need(blob(bytes)===helper.sha&&sha(bytes)===spec.files?.['tools/install-runner-watchdog.mjs'],'RECOVERY_LANE_UPDATE_RECONCILIATION_HELPER_DRIFT');
   const dir=path.join(home,'verifiers');fs.mkdirSync(dir,{recursive:true});direct(dir,true);
   const file=path.join(dir,r.sourceSha+'-protection.mjs');
   if(!fs.existsSync(file))fs.writeFileSync(file,bytes,{flag:'wx'});
   need(sha(direct(file))===sha(bytes),'RECOVERY_LANE_UPDATE_RECONCILIATION_LOCAL_DRIFT');
   const {protection}=await import(pathToFileURL(file).href);
   if(sha(JSON.stringify(protection()))!==result.protectionSha256)return null;
   const owner=json(path.join(path.dirname(home),'receiver/owner.json'));
   if(owner.pid!==process.ppid||owner.pid===result.oldPid||!alive(owner.pid))return null;
   // Validate the third runtime file against the same approved closure before
   // publishing completion, including when the installer died mid-journal.
   if(spec.files?.['tools/runner-watchdog.mjs']!==installed.sha256||
    spec.files?.['tools/independent-recovery-lane.mjs']!==installed.recoveryLane.sha256||
    spec.files?.['tools/public-controller-tree-readonly.mjs']!==installed.recoveryLane.runtimeVerifierSha256||
    sha(direct(path.join(path.dirname(home),'public-controller-tree-readonly.mjs')))!==installed.recoveryLane.runtimeVerifierSha256)return null;
   result=publishRecoveryCompletion(completeFile,original,{...result,status:'PASS',code:'RECOVERY_INSTALL_COMPLETED_STATE_VERIFIED_AFTER_INTERRUPTION',
    newPid:owner.pid,reconciledAt:new Date().toISOString()});
  }
  if(activeBytes){
   archiveCompletedRecoveryUpdate(path.dirname(active),activeBytes);
  }
  return result;
 };
 let record=fs.existsSync(file)?json(file):null;
 if(record){
  need(record.bodyDigest===r.bodyDigest&&record.issueNumber===r.issueNumber,'RECOVERY_LANE_REQUEST_CHANGED');
  if(record.status==='BLOCKED'&&[preEffectCode,busyEffectCode].includes(record.code)){await publishRecovery(r,record);return record;}
  if(await completed()){record={...record,status:'PASS',code:'RECOVERY_LANE_UPDATE_ARCHIVE_VERIFIED'};write(file,record);}
  await publishRecovery(r,record);return record;
 }
 const revision=await api('git/ref/heads/main'),head=revision.object?.sha;
 need(/^[a-f0-9]{40}$/.test(head??''),'RECOVERY_LANE_MAIN_UNVERIFIED');
 const rel='approvals/recovery-lanes/'+r.sourceSha+'.json',f=await api('contents/'+rel+'?ref='+head);
 const bytes=Buffer.from(f.content??'','base64');
 need(f.type==='file'&&blob(bytes)===f.sha&&sha(bytes)===r.manifestSha256,'RECOVERY_LANE_UPDATE_SPEC_DRIFT');
 const spec=JSON.parse(bytes);
 const required=['tools/runner-watchdog.mjs','tools/independent-recovery-lane.mjs','tools/install-recovery-lane.mjs','tools/install-runner-watchdog.mjs','tools/public-controller-tree-readonly.mjs','watchdog-b/guardian-rotate.vbs'];
 need(spec.schema==='ZGMINI_RECOVERY_LANE_INSTALL_V1'&&spec.sourceSha===r.sourceSha&&spec.operation==='WATCHDOG_RECOVERY_LANE_ONLY'&&
  exact(spec.files,required)&&required.every(p=>/^[a-f0-9]{64}$/.test(spec.files[p])),'RECOVERY_LANE_UPDATE_SCOPE_INVALID');
 if(await completed()){
  record={requestId:r.requestId,issueNumber:r.issueNumber,bodyDigest:r.bodyDigest,status:'PASS',code:'RECOVERY_LANE_UPDATE_ARCHIVE_VERIFIED'};
  write(file,record,true);await publishRecovery(r,record);return record;
 }
 const directory=path.join(home,'sources',r.requestId);
 if(!fs.existsSync(directory)){
  await run('git',['clone','--quiet','--filter=blob:none','--no-checkout','--single-branch','--branch','main','https://github.com/'+repository+'.git',directory],home,120000);
  await run('git',['checkout','--detach',head],directory);
 }
 await run('git',['merge-base','--is-ancestor',r.sourceSha,'HEAD'],directory);
 need(sha(await run('git',['show','HEAD:'+rel],directory))===r.manifestSha256,'RECOVERY_LANE_UPDATE_MAIN_CHANGED');
 direct(path.join(directory,rel));fs.writeFileSync(path.join(directory,rel),bytes);
 for(const p of required){
  const source=Buffer.from(await run('git',['show',r.sourceSha+':'+p],directory));
  need(sha(source)===spec.files[p],'RECOVERY_LANE_UPDATE_SOURCE_DRIFT');direct(path.join(directory,p));fs.writeFileSync(path.join(directory,p),source);
 }
 record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',operation:r.operation,requestId:r.requestId,sourceSha:r.sourceSha,
  issueNumber:r.issueNumber,bodyDigest:r.bodyDigest,status:'RUNNING',code:'RECOVERY_LANE_UPDATE_CLAIMED',at:new Date().toISOString()};
 need(parseRecoveryLaneUpdate(await api('issues/'+r.issueNumber))?.bodyDigest===r.bodyDigest,'RECOVERY_LANE_REQUEST_REVOKED');
 write(file,record,true);
 const observation={r,record,directory,watchdogRoot:path.dirname(home)};
 const baseline=observeRecoveryUpdateBaseline(observation),busyBaseline=observeRecoveryBusyBaseline(observation);
 try{
  startRecoveryInstaller(directory,r.sourceSha);
  for(let attempt=0;attempt<120;attempt++){
   if(await completed())break;
   const diagnostic=readRecoveryInstallerDiagnostic(directory,r.sourceSha);
   if(diagnostic){record={...record,installerDiagnostic:diagnostic};break;}
   await new Promise(resolve=>setTimeout(resolve,2000));
  }
  need(await completed(),'RECOVERY_LANE_UPDATE_OUTCOME_UNKNOWN');
  record={...record,status:'PASS',code:'RECOVERY_LANE_UPDATE_ARCHIVE_VERIFIED'};
 }catch(e){
  const proof=e?.code==='RECOVERY_LANE_UPDATE_OUTCOME_UNKNOWN'?(classifyRecoveryUpdatePreEffect({...observation,baseline})??classifyRecoveryUpdateBusy({...observation,busyBaseline})):null;
  record=proof?{...record,...proof}:{...record,status:'UNKNOWN',code:safe(e)};
 }
 write(file,record);await publishRecovery(r,record);return record;
}
async function reconnect(r,spec,directory){
 // Read-only preflight already authenticated the seven-byte CAS and original dead owner.
 // Recheck them before a runtime start. No arbitrary paths, process stops or file restore.
 const checked=await execute(directory,spec,'inspect-installed');need(sameRecoveryCas(checked,spec),'RECOVERY_LANE_RECONNECT_CAS_DRIFT');
 const host=json(control+'/host.json'),owner=json(control+'/leases/supervisor/owner.json');
 const status=json(control+'/SUPERVISOR_STATUS.json');
 const entries=Object.entries(host.controllerFiles??{});
 const verified=entries.length>=5&&entries.every(([p,h])=>/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p)&&sha(direct(path.join(control,p)))===h);
 const decision=decideSupervisorReconnect({host,status,owner,sourceVerified:verified,targetSha:spec.targetControllerSha,
  ownerAlive:alive(owner.pid),childrenAlive:status.children?.some(c=>alive(c.pid))!==false});
 if(decision==='ALREADY_RUNNING')return;
 need(decision==='RECONNECT_VERIFIED_INSTALLED'&&owner.pid===status.pid,'RECOVERY_LANE_SUPERVISOR_UNVERIFIED');
 need(Math.abs(owner.bootAt-(Date.now()-os.uptime()*1000))<10000,'RECOVERY_LANE_SUPERVISOR_BOOT_UNVERIFIED');
 need(fs.readdirSync(control+'/leases').every(n=>n==='supervisor'),'RECOVERY_LANE_ACTIVE_CONTROL_EFFECT');
 const before=direct(control+'/leases/supervisor/owner.json');
 need(alive(owner.pid)===false&&before.equals(direct(control+'/leases/supervisor/owner.json')),'RECOVERY_LANE_SUPERVISOR_CHANGED');
 fs.renameSync(control+'/leases/supervisor',path.join(home,'archives','supervisor-'+randomUUID()));
 const normal=['SystemRoot','WINDIR','Path','ComSpec','TEMP','TMP','USERPROFILE','APPDATA','LOCALAPPDATA','HOMEDRIVE','HOMEPATH','USERNAME','USERDOMAIN','COMPUTERNAME','OS','PATHEXT','PROGRAMDATA','PROGRAMFILES','ProgramFiles(x86)','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'];
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>normal.some(n=>n.toLowerCase()===k.toLowerCase())));
 const child=spawn(node,[control+'/controller/supervisor.mjs'],{cwd:control,windowsHide:true,detached:true,stdio:'ignore',env});child.unref();
 for(let n=0;n<45;n++){
  await new Promise(resolve=>setTimeout(resolve,1000));
  const fresh=json(control+'/SUPERVISOR_STATUS.json');
  if(fresh.pid===child.pid&&fresh.sourceSha===spec.targetControllerSha&&fresh.children?.length===6&&
   fresh.children.every(c=>c.alive===true&&alive(c.pid)))return;
 }
 throw Object.assign(Error(),{code:'RECOVERY_LANE_RECONNECT_OUTCOME_UNKNOWN'});
}

// Owner-session parity verified: 75/75 inventory, 9/9 eligible, 1 point.
// Discovery only; fresh per-effect issue, manifest, CAS and WMI gates remain.
export const RECOVERY_DISCOVERY_QUERY = `query RecoveryDiscovery($cursor: String) {
 viewer { login databaseId }
 repository(owner: "ansqhd5774-Choi", name: "zgmini-pc-control") {
  nameWithOwner databaseId
  owner { __typename login ... on User { databaseId } }
  issues(first: 100, after: $cursor, states: [OPEN], labels: ["pc-maintenance"], orderBy: {field: CREATED_AT, direction: DESC}) {
   totalCount pageInfo { hasNextPage endCursor }
   nodes { number state title body
    author { __typename login ... on User { databaseId } }
    labels(first: 100) { totalCount pageInfo { hasNextPage } nodes { name } }
   }
  }
 }
 rateLimit { cost remaining resetAt }
}`;
export async function readGraphqlRecoveryDiscovery(readPage){
 const issues=[],numbers=new Set(),cursors=new Set();let cursor=null,total=null,cost=0,pages=0,rate=null;
 for(let n=0;n<10;n++){
  const envelope=await readPage(cursor);
  if(Array.isArray(envelope?.errors)&&envelope.errors.some(e=>e?.type==='RATE_LIMITED'))throw discoveryError('RECOVERY_DISCOVERY_RATE_LIMIT');
  need(envelope&&(!Object.hasOwn(envelope,'errors')||Array.isArray(envelope.errors)&&envelope.errors.length===0),
   'RECOVERY_GRAPHQL_RESPONSE_ERROR');
  const {viewer,repository:repo,rateLimit}=envelope.data??{};
  need(viewer?.databaseId===327938088&&viewer.login==='ansqhd5774-Choi'&&repo?.databaseId===1442936296&&
   repo.nameWithOwner===repository&&repo.owner?.__typename==='User'&&repo.owner.databaseId===327938088&&
   repo.owner.login==='ansqhd5774-Choi','RECOVERY_LANE_IDENTITY_UNVERIFIED');
  need(Number.isSafeInteger(rateLimit?.cost)&&rateLimit.cost>0&&Number.isSafeInteger(rateLimit.remaining)&&rateLimit.remaining>=0&&
   Number.isFinite(Date.parse(rateLimit.resetAt)),'RECOVERY_GRAPHQL_RATE_EVIDENCE_INVALID');
  rate=rateLimit;cost+=rateLimit.cost;pages++;
  const page=repo.issues,info=page?.pageInfo;
  need(Number.isSafeInteger(page?.totalCount)&&page.totalCount>=0&&page.totalCount<=1000&&
   (total===null||total===page.totalCount)&&Array.isArray(page.nodes)&&page.nodes.length<=100&&
   typeof info?.hasNextPage==='boolean','RECOVERY_GRAPHQL_INVENTORY_INCOMPLETE');
  total=page.totalCount;
  for(const issue of page.nodes){
   const labels=issue?.labels,author=issue?.author;
   need(Number.isSafeInteger(issue?.number)&&issue.number>0&&!numbers.has(issue.number)&&issue.state==='OPEN'&&
    typeof issue.title==='string'&&typeof issue.body==='string'&&Array.isArray(labels?.nodes)&&
    labels.nodes.length===labels.totalCount&&labels.nodes.length<=100&&labels.pageInfo?.hasNextPage===false&&
    labels.nodes.every(l=>typeof l?.name==='string')&&labels.nodes.some(l=>l.name==='pc-maintenance'),
    'RECOVERY_GRAPHQL_ISSUE_INCOMPLETE');
   if(author?.login==='ansqhd5774-Choi'||author?.databaseId===327938088)
    need(author.__typename==='User'&&author.login==='ansqhd5774-Choi'&&author.databaseId===327938088,'RECOVERY_GRAPHQL_AUTHOR_UNVERIFIED');
   numbers.add(issue.number);
   issues.push({number:issue.number,state:'open',title:issue.title,body:issue.body,
    user:author?.__typename==='User'?{id:author.databaseId,login:author.login}:null,
    labels:labels.nodes.map(l=>({name:l.name}))});
  }
  if(!info.hasNextPage){
   need(issues.length===total,'RECOVERY_GRAPHQL_INVENTORY_INCOMPLETE');
   return {issues,pages,cost,remaining:rate.remaining,resetAt:rate.resetAt};
  }
  if(rateLimit.remaining===0)throw discoveryError('RECOVERY_DISCOVERY_RATE_LIMIT',rateLimit.resetAt);
  need(page.nodes.length>0&&issues.length<total&&typeof info.endCursor==='string'&&info.endCursor.length>0&&!cursors.has(info.endCursor),
   'RECOVERY_GRAPHQL_CURSOR_INVALID');
  cursors.add(info.endCursor);cursor=info.endCursor;
 }
 throw Object.assign(Error('RECOVERY_GRAPHQL_INVENTORY_INCOMPLETE'),{code:'RECOVERY_GRAPHQL_INVENTORY_INCOMPLETE'});
}
export function compareRecoveryDiscovery(rest,graphql){
 const accepted=i=>!!(parseRecoveryLaneUpdate(i)||parseRecoveryLaneIssue(i)||parseWriterPreparationIssue(i)||parseWatchdogLateRecoveryIssue(i));
 const project=i=>({number:i.number,title:i.title,state:i.state,bodySha256:sha(i.body),
  userId:i.user.id,login:i.user.login,labels:i.labels.map(l=>l.name).sort()});
 const a=rest.filter(accepted).map(project),b=graphql.filter(accepted).map(project);
 const left=new Map(a.map(i=>[i.number,JSON.stringify(i)])),right=new Map(b.map(i=>[i.number,JSON.stringify(i)]));
 const missing=[...left.keys()].filter(n=>!right.has(n)),extra=[...right.keys()].filter(n=>!left.has(n));
 const changed=[...left.keys()].filter(n=>right.has(n)&&left.get(n)!==right.get(n));
 const orderEqual=a.length===b.length&&a.every((i,n)=>i.number===b[n].number);
 return {parity:missing.length===0&&extra.length===0&&changed.length===0&&orderEqual&&left.size===a.length&&right.size===b.length,
  restEligible:a.length,graphqlEligible:b.length,missing,extra,changed,orderEqual};
}
// Do not return raw CLI stderr or untrusted GraphQL errors to public status.
export function classifyRecoveryDiscoveryFailure(error){
 const message=typeof error?.stderr==='string'?error.stderr:'';
 if(/secondary rate limit|abuse detection/i.test(message))return 'RECOVERY_DISCOVERY_SECONDARY_LIMIT';
 if(/rate limit exceeded|API rate limit|rate limit for/i.test(message)||/\(HTTP 429\)/i.test(message))return 'RECOVERY_DISCOVERY_RATE_LIMIT';
 if(/(?:\bHTTP (?:502|503|504)\b|\b(?:502 Bad Gateway|503 Service Unavailable|504 Gateway Timeout)\b)/i.test(message))return 'RECOVERY_DISCOVERY_TRANSPORT_UNAVAILABLE';
 if(error?.killed===true&&error?.signal==='SIGTERM')return 'RECOVERY_DISCOVERY_TRANSPORT_UNAVAILABLE';
 return 'RECOVERY_DISCOVERY_CLI_FAILED';
}
function discoveryError(code,resetAt=null){
 return Object.assign(Error(code),{code,resetAt});
}
async function readGraphqlDiscoveryPage(cursor){
 const args=['api','graphql','--method','POST','-f','query='+RECOVERY_DISCOVERY_QUERY];
 if(cursor!==null)args.push('-f','cursor='+cursor);
 let output;
 try{output=await run(gh,args);}catch(error){
  // A GraphQL error envelope may be returned with a nonzero CLI exit.
  // Never silently turn a partial authenticated response into a REST fallback.
  let envelope=null;try{envelope=JSON.parse(error.output??'');}catch{}
  if(envelope&&Array.isArray(envelope.errors)&&envelope.errors.length){
   if(envelope.errors.some(e=>e?.type==='RATE_LIMITED'))throw discoveryError('RECOVERY_DISCOVERY_RATE_LIMIT');
   throw discoveryError('RECOVERY_GRAPHQL_RESPONSE_ERROR');
  }
  throw discoveryError(classifyRecoveryDiscoveryFailure(error));
 }
 try{return JSON.parse(output);}catch{throw discoveryError('RECOVERY_GRAPHQL_RESPONSE_ERROR');}
}
async function readRestRecoveryDiscovery(){
 const user=JSON.parse(await run(gh,['api','user']));
 const repo=JSON.parse(await run(gh,['api','repos/'+repository]));
 need(user.id===327938088&&user.login==='ansqhd5774-Choi'&&repo.id===1442936296&&repo.owner?.id===327938088,'RECOVERY_LANE_IDENTITY_UNVERIFIED');
 const pages=JSON.parse(await run(gh,['api','--paginate','--slurp','repos/'+repository+'/issues?state=open&labels=pc-maintenance&per_page=100']));
 need(Array.isArray(pages)&&pages.length>=1&&pages.length<=10&&pages.every(Array.isArray),'RECOVERY_LANE_ISSUE_INVENTORY_INCOMPLETE');
 return {issues:pages.flat(),requests:2+pages.length};
}
// Local discovery-only state. Rate failures never cause a burst of REST
// calls. Integrity failures never trigger a weaker path. A bounded transport
// outage may use the original fresh REST identity and inventory verification.
export function createRecoveryDiscovery({readGraphql,readRest,now=Date.now}){
 let deferUntil=0,deferCode=null,rateDelay=60000,restUntil=0;
 const onRate=(code,resetAt)=>{
  const time=now(),reset=Date.parse(resetAt??'');
  deferUntil=Math.max(time+rateDelay,Number.isFinite(reset)&&reset>time?reset+1000:0);
  deferCode=code;rateDelay=Math.min(900000,rateDelay*2);
  throw discoveryError(code);
 };
 const freshRest=async()=>{
  try{const rest=await readRest();return {issues:rest.issues,transport:'REST_FALLBACK',requests:rest.requests,graphqlCost:0};}
  catch(error){
   const code=classifyRecoveryDiscoveryFailure(error);
   if(['RECOVERY_DISCOVERY_RATE_LIMIT','RECOVERY_DISCOVERY_SECONDARY_LIMIT'].includes(code))onRate(code);
   throw error;
  }
 };
 return async()=>{
  const time=now();
  if(time<deferUntil)throw discoveryError(deferCode);
  if(time<restUntil)return freshRest();
  let result;
  try{result=await readGraphql();}catch(error){
   if(['RECOVERY_DISCOVERY_RATE_LIMIT','RECOVERY_DISCOVERY_SECONDARY_LIMIT'].includes(error?.code))onRate(error.code,error.resetAt);
   if(error?.code!=='RECOVERY_DISCOVERY_TRANSPORT_UNAVAILABLE')throw error;
   restUntil=now()+60000;return freshRest();
  }
  rateDelay=60000;deferUntil=0;deferCode=null;restUntil=0;
  if(result.remaining===0){
   const reset=Date.parse(result.resetAt);
   deferUntil=Math.max(now()+1000,reset+1000);deferCode='RECOVERY_DISCOVERY_RATE_LIMIT';
  }
  return {issues:result.issues,transport:'GRAPHQL',requests:result.pages,graphqlCost:result.cost};
 };
}
const discoverRecoveryIssues=createRecoveryDiscovery({readGraphql:()=>readGraphqlRecoveryDiscovery(readGraphqlDiscoveryPage),readRest:readRestRecoveryDiscovery});

// Explicit diagnostic only: two fresh inventories, no effect, no worker loop.
export async function probeRecoveryDiscoveryParity(){
 const gql=await readGraphqlRecoveryDiscovery(readGraphqlDiscoveryPage),rest=await readRestRecoveryDiscovery();
 return {...compareRecoveryDiscovery(rest.issues,gql.issues),restInventory:rest.issues.filter(i=>!i.pull_request).length,
  graphqlInventory:gql.issues.length,restDiscoveryCalls:rest.requests,graphqlRequests:gql.pages,
  graphqlCost:gql.cost,graphqlRemaining:gql.remaining,graphqlResetAt:gql.resetAt,
  operationalWrites:0,executionAuthorized:false,originalRequestRetried:false};
}

export async function pollIndependentRecoveryLane({issueNumber=null}={}){
 need(issueNumber===null||Number.isSafeInteger(issueNumber)&&issueNumber>0,'RECOVERY_LANE_ISSUE_SCOPE_INVALID');
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'RECOVERY_LANE_INDEPENDENT_WINDOWS_REQUIRED');
 for(const dir of [home,path.join(home,'sources'),path.join(home,'requests'),path.join(home,'archives')]){
  fs.mkdirSync(dir,{recursive:true});direct(dir,true);
 }
 const discovery=await discoverRecoveryIssues();
 const results=[];
 const scopedIssues=discovery.issues.filter(i=>issueNumber===null||i.number===issueNumber);
 for(const issue of scopedIssues.filter(i=>parseRecoveryLaneUpdate(i))){
  try{results.push(await processLaneUpdate(issue));}catch(e){results.push({issueNumber:issue.number,status:'BLOCKED',code:safe(e)});}
 }
 for(const issue of scopedIssues.filter(i=>parseRecoveryLaneIssue(i))){
  const r=parseRecoveryLaneIssue(issue),file=path.join(home,'requests',sha(r.requestId)+'.json');
  try{
   results.push(await processRecoveryLaneIssue(issue,{
    load:()=>fs.existsSync(file)?json(file):null,save:(_r,v,exclusive)=>write(file,v,exclusive),
    spec:async()=>{const f=await api('contents/approvals/maintenance-recoveries/'+r.originalRequestId+'.installed.json?ref=main');
     const b=Buffer.from(f.content??'','base64');need(f.type==='file'&&f.encoding==='base64'&&blob(b)===f.sha,'RECOVERY_LANE_SPEC_BLOB_UNVERIFIED');return b;},
    stage,execute,reconnect,
    claim:async()=>{
     need(parseRecoveryLaneIssue(await api('issues/'+r.issueNumber))?.bodyDigest===r.bodyDigest,'RECOVERY_LANE_REQUEST_REVOKED');
     const live=await api('contents/approvals/maintenance-recoveries/'+r.originalRequestId+'.installed.json?ref=main');
     need(sha(Buffer.from(live.content??'','base64'))===r.approvalManifestSha256,'RECOVERY_LANE_SPEC_CHANGED_BEFORE_CLAIM');
     const prior=path.join(maintenance,'requests',sha(r.requestId)+'.json');
     need(!fs.existsSync(prior),'RECOVERY_LANE_RECEIVER_ALREADY_CLAIMED');
     const effect=path.join(maintenance,'requests','effect-'+sha('INSTALLED_RECOVERY:'+r.originalRequestId)+'.json');
     direct(path.dirname(effect),true);write(effect,{requestId:r.requestId,issueNumber:r.issueNumber,originalRequestId:r.originalRequestId},true);
    },
    reconcileContinuation:(_record,request)=>reconcileCompletedContinuation(request,{
     readEvidence:()=>continuationEvidence(request,file),
     readApproval:kind=>readContinuationApproval(request,kind),
     loadSaved:()=>fs.existsSync(file+'.continuation-reconciled.json')?json(file+'.continuation-reconciled.json'):null,
     saveVerified:value=>write(file+'.continuation-reconciled.json',value,true)
    }),
    reconcile:async()=>{
     if(r.originalRequestId===preSwitchId){
      const approval=validateRecoveryLaneSpec(Buffer.from((await api('contents/approvals/maintenance-recoveries/'+r.originalRequestId+'.installed.json?ref=main')).content,'base64'),r);
      if(!isPreSwitch(approval))return null;
      const dir=maintenance+'/recovery';
      const files=fs.readdirSync(dir).filter(n=>n.startsWith(preSwitchId+'-preswitch-')&&n.endsWith('.complete.json'));
      if(files.length!==1||fs.existsSync(maintenance+'/leases/controller-install'))return null;
      const done=json(path.join(dir,files[0])),archived=path.join(dir,files[0].replace('.complete.json','.lease'));
      if(done.status!=='PRE_SWITCH_INTAKE_RECOVERED'||done.requestId!==preSwitchId||
       done.sourceSha!==approval.sourceSha||done.actualControllerSha!==approval.actualControllerSha||
       done.proofCommitment!==approval.proofCommitment||done.originalLedgerPreserved!==true||
       done.originalRequestRetried!==false||done.leaseArchived!==true||done.workflowEnabled!==true||done.backlogReconciled!==true||
       !exact(done.cas,preSwitchKeys)||preSwitchCommitment(done.cas)!==approval.proofCommitment||
       sha(direct(archived+'/owner.json'))!==done.cas.owner||sha(direct(archived+'/RECOVERY_REQUIRED.json'))!==done.cas.marker||
       sha(direct(maintenance+'/ledger/'+preSwitchId+'.json'))!==done.cas.ledger||
       sha(direct(maintenance+'/backlog/'+preSwitchId+'.json'))!==done.backlogSha256||
       (await api('actions/workflows/pc-job.yml')).state!=='active')return null;
      return {status:'PASS',code:'PRE_SWITCH_INTAKE_RECOVERED',leaseArchived:true,historicalPostcheck:'NOT_STARTED'};
     }
     const files=fs.readdirSync(maintenance+'/recovery').filter(n=>n.startsWith(r.originalRequestId+'-installed-')&&n.endsWith('.complete.json'));
     if(files.length!==1||fs.existsSync(maintenance+'/leases/controller-install'))return null;
     const done=json(path.join(maintenance,'recovery',files[0]));
     const spec=validateRecoveryLaneSpec(Buffer.from((await api('contents/approvals/maintenance-recoveries/'+r.originalRequestId+'.installed.json?ref=main')).content,'base64'),r);
     const archived=path.join(maintenance,'recovery',files[0].replace('.complete.json','.lease'));
     if(done.status!=='RECOVERED_INSTALLED_STATE'||done.requestId!==r.originalRequestId||done.installedSha!==r.targetControllerSha||
      done.sourceSha!==spec.sourceSha||done.historicalLedgerPreserved!==true||done.historicalPostcheck!=='OUTCOME_UNKNOWN'||done.originalRequestRetried!==false||
      !casKeys.every(k=>done.casDigests?.[k]===spec.casDigests[k])||
      sha(direct(archived+'/owner.json'))!==spec.casDigests.ownerSha256||
      sha(direct(archived+'/RECOVERY_REQUIRED.json'))!==spec.casDigests.markerSha256||
      sha(direct(maintenance+'/ledger/'+r.originalRequestId+'.json'))!==spec.casDigests.ledgerSha256)return null;
     return {status:'PASS',code:'RECOVERY_LANE_EXISTING_ARCHIVE_RECONCILED',leaseArchived:true};
    },
    publish:(_r,record)=>publishRecovery(r,record)
   }));
  }catch(e){
   const admission={requestId:r.requestId,issueNumber:r.issueNumber,originalRequestId:r.originalRequestId,
    status:'BLOCKED',code:safe(e),executionStarted:false,at:new Date().toISOString()};
   write(file+'.admission.json',admission);
   try{await publishRecovery(r,admission,true);}catch{/* Diagnostic stays local; no effect claim. */}
   results.push(admission);
  }
 }
 // Same original requests. Read-only checks and existing recovery routes
 // are unaffected by a bounded retry delay on the exact finalizer.
 for(const issue of scopedIssues.filter(i=>parseWatchdogLateRecoveryIssue(i))){
  const r=parseWatchdogLateRecoveryIssue(issue);
  try{
   const result=await processWatchdogLateRecoveryIssue(issue,{observe:observeWatchdogLateRecovery,stage:stageWatchdogLateRecovery,readIssue:r=>api('issues/'+r.issueNumber),canAttempt:r=>Date.now()>=(watchdogLateRetryAfter.get(r.requestId)??0),execute:async(directory,r)=>{
    watchdogLateRetryAfter.set(r.requestId,Date.now()+120000);
    return executeWatchdogLateRecovery(directory,r);
   },publish:publishWatchdogLateRecovery});
   if(result?.status==='PASS')watchdogLateRetryAfter.delete(r.requestId);
   if(result)results.push(result);
  }catch(e){results.push({issueNumber:issue.number,status:'BLOCKED',code:safe(e)});}
 }
 // Recovery requests retain priority. Writer observation never imports B effect code into the worker.
 for(const issue of scopedIssues.filter(i=>parseWriterPreparationIssue(i))){
  const r=parseWriterPreparationIssue(issue),file=path.join(home,'requests','writer-prepare-'+sha(r.requestId)+'.json');
  try{results.push(await processWriterPreparationIssue(issue,{
   load:()=>fs.existsSync(file)?json(file):null,save:(_r,v,exclusive)=>write(file,v,exclusive),
   prepare:prepareWriter,publish:publishWriterPreparation
  }));}catch(e){results.push({issueNumber:issue.number,status:'BLOCKED',code:safe(e)});}
 }
 return {schema:'ZGMINI_INDEPENDENT_RECOVERY_LANE_STATUS_V1',at:new Date().toISOString(),status:'LISTENING',discovery:{transport:discovery.transport,requests:discovery.requests,graphqlCost:discovery.graphqlCost},results:results.map(r=>({issueNumber:r.issueNumber,status:r.status,code:r.code}))};
}

export function runRecoveryLoop({poll,report,assertBound,onFatal,intervalMs=30000,heartbeatMs=15000}){
 let busy=false,snapshot={status:'STARTING',results:[]},stopped=false;
 const beat=()=>{
  if(stopped)return;
  try{assertBound();report({...snapshot,bindingStatus:'BOUND',at:new Date().toISOString(),phase:busy?'POLLING':'IDLE'});}
  catch(e){stop();onFatal?.(e);}
 };
 const tick=async()=>{
  if(busy||stopped)return;busy=true;
  // Publish the verified active binding before a poll can launch an installer.
  beat();if(stopped){busy=false;return;}
  try{snapshot=await poll();}catch(e){snapshot={status:'UNKNOWN',code:safe(e),results:[]};}
  finally{busy=false;beat();}
 };
 const pollTimer=setInterval(()=>{void tick();},intervalMs),heartbeatTimer=setInterval(beat,heartbeatMs);
 function stop(){stopped=true;clearInterval(pollTimer);clearInterval(heartbeatTimer);}
 beat();void tick();return stop;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3||process.argv[2]!=='--poll'||typeof process.send!=='function')process.exit(2);
 const timeout=setTimeout(()=>process.exit(2),15000);
 process.once('message',message=>{
  try{
   need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'RECOVERY_LANE_INDEPENDENT_WINDOWS_REQUIRED');
   const installed=json(path.join(path.dirname(home),'INSTALL.json')),policy=installed.recoveryLane;
   const assertBound=()=>{
    const owner=json(path.join(path.dirname(home),'receiver/owner.json'));
    need(message?.type==='START_RECOVERY_LANE'&&process.ppid===message.watchdogPid&&owner.pid===message.watchdogPid&&
     owner.nonce===message.nonce&&policy?.sourceSha===message.sourceSha&&
     sha(direct(fileURLToPath(import.meta.url)))===policy.sha256&&
     sha(direct(path.join(path.dirname(home),'runner-watchdog.mjs')))===installed.sha256,
     'RECOVERY_LANE_PARENT_OR_SOURCE_UNVERIFIED');
   };
   assertBound();clearTimeout(timeout);
   process.send({type:'RECOVERY_LANE_READY',pid:process.pid,sourceSha:policy.sourceSha});
   const stop=runRecoveryLoop({poll:pollIndependentRecoveryLane,assertBound,onFatal:()=>process.exit(2),
    report:value=>write(path.join(path.dirname(home),'INDEPENDENT_RECOVERY_STATUS.json'),{
     ...value,pid:process.pid,watchdogPid:message.watchdogPid,sourceSha:policy.sourceSha})});
   process.on('disconnect',()=>{stop();process.exit(0);});
  }catch{process.exit(2);}
 });
}
