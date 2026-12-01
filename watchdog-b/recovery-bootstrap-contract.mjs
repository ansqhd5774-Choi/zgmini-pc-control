// Fixed Watchdog B bootstrap for the one approved #4938 recovery.
// This permits ONLY the two Watchdog files to update while the exact #4938
// dead-owner install lease remains present. It never archives or alters it.
import {createHash} from 'node:crypto';
import {FINAL_SCOPE,PROTECTION_POLICY,REQUEST_SCHEMA,OP,REPO,ISSUE_TITLE,error,exact} from './contract.mjs';

export const R7_TARGET='f75cba06963591bdee0220e3208f45f7b3186047';
export const R7_SOURCE_SHA256='2e471a15e7210c126754359be02571c9bd5325a08563fb5414503b6494ab1430';
export const R7_PREIMAGE_SHA256='2fe4af998924670812432263eb4ab8e501e5fdc02cd0da21a5c8b53a7301756c';
export const R7_INSTALL_PREIMAGE_SHA256='ea1bbd3949f5eb5803955863f2b2a82828db11c0b4ed15d837090b4062079c71';
export const R7_APPROVAL_BASIS='2026-12-01_OWNER_APPROVED_4938_RECOVERY_BOOTSTRAP';
export const R7_CONTROLLER_SHA='0323d47515b6be1687f3b93084461bd095554320';
export const R7_PRIOR_APPROVED_SOURCE='6f6cf623e9026639d07aaaab5b3f9668a583eb7b';
export const R7_RECOVERY_ID='pc-update-5424f3a8-03c6-49a3-9bf2-6257c0e84ed6';
export const R7_RECOVERY_MANIFEST_SHA256='7cb6fbfec29f80c805cbe1b617820e0a0324f6ed60f94cc1f92f091263dfc9fd';
export const R7_REQUEST_ID='pc-watchdog-b-6f2c3b90-5e41-4c7b-9d22-1a3e8a4fbc16';
export const R7_MANIFEST_SCHEMA='ZGMINI_PC_WATCHDOG_B_RECOVERY_BOOTSTRAP_V1';
export const R7_ALLOWED_FILES=Object.freeze(['pc-watchdog/runner-watchdog.mjs','pc-watchdog/INSTALL.json']);
export const R7_CAS=Object.freeze({
 ledgerSha256:'03c9a1084f46fc0edb898b6349c96a789b728733264560af825bf750116661f4',
 ownerSha256:'01a7cf6532d925e4efdea1aff7af3e60c2cfab9e546fd343f56e6f5fdaec9bf2',
 markerSha256:'3057a84585236b9459c6573cd8eecbf70d221a3100eb771b3f297316fd1c3da5',
 backlogSha256:'523e07946bde3558af6eacb12c42dfd18d0b7f1c1beed120ec7cb860a41807f9',
 snapshotSha256:'eff8221e3e75013a7445a954ad5bc47f832a53d7d6591f0e310edd075170a80f',
 protectionSha256:'dc6f66796e807cac59891c550b5be2969089e2f01e275470a48ee78768000d1c',
 writerSha256:'03be0363bb6fff23a249e0c54016c730182c4d970f90cd20adfabd40c809973f'
});
export const R7_PROOF=Object.freeze({
 issueNumber:4997,runId:46531761749,jobId:142247229981,runnerName:'zgmini-pc-06',
 resultSha256:'dddc18894360624c325609de89ef0e5079a9896aba3867d62f523f9ed4ae51db'
});
const sha64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const strict=(v,keys)=>exact(v,keys);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function validateR7RecoveryBootstrapRequest(event,body,approval,installed,
 sourceDigest,approvalDigest,installedManifestDigest){
 if(event?.action!=='opened'||event?.repository?.full_name!==REPO||
    event.repository?.private!==false||event?.sender?.login!=='ansqhd5774-Choi'||
    event?.issue?.user?.login!=='ansqhd5774-Choi'||event?.issue?.title!==ISSUE_TITLE||
    !Number.isSafeInteger(event?.issue?.number)||event.issue.number<1||
    !Array.isArray(event.issue.labels)||!event.issue.labels.some(x=>x?.name==='pc-maintenance'))
  throw error('WATCHDOG_R7_PUBLIC_OWNER_EVENT_INVALID');
 if(!strict(body,['schema','requestId','operation','targetSha','approvalManifestSha256'])||
    body.schema!==REQUEST_SCHEMA||body.operation!==OP||body.requestId!==R7_REQUEST_ID||
    body.targetSha!==R7_TARGET||!sha64(body.approvalManifestSha256))
  throw error('WATCHDOG_R7_REQUEST_CONTRACT');
 const keys=['schema','approved','scope','installedSha256','installedManifestSha256',
  'targetSha','targetSha256','fromScope','toScope','allowedFiles','operation',
  'approvalBasis','revision','expectedControllerSha','protectionPolicy','requestId',
  'recoveryIssueNumber','recoveryRequestId','recoveryTargetControllerSha',
  'recoveryApprovalManifestSha256','recoveryCasDigests','recoveryProof',
  'priorApprovedSourceSha','standby'];
 if(!strict(approval,keys)||approval.schema!==R7_MANIFEST_SCHEMA||approval.approved!==true||
    approval.scope!=='SAME_HOST_ACTIVE_1_STANDBY_2_WATCHDOG_B'||
    approval.installedSha256!==R7_PREIMAGE_SHA256||
    approval.installedManifestSha256!==R7_INSTALL_PREIMAGE_SHA256||
    approval.targetSha!==R7_TARGET||approval.targetSha256!==R7_SOURCE_SHA256||
    approval.fromScope!==FINAL_SCOPE||approval.toScope!==FINAL_SCOPE||
    JSON.stringify(approval.allowedFiles)!==JSON.stringify(R7_ALLOWED_FILES)||
    approval.operation!==OP||approval.approvalBasis!==R7_APPROVAL_BASIS||
    approval.revision!==7||approval.expectedControllerSha!==R7_CONTROLLER_SHA||
    approval.protectionPolicy!==PROTECTION_POLICY||approval.requestId!==R7_REQUEST_ID||
    approval.recoveryIssueNumber!==4938||approval.recoveryRequestId!==R7_RECOVERY_ID||
    approval.recoveryTargetControllerSha!==R7_CONTROLLER_SHA||
    approval.recoveryApprovalManifestSha256!==R7_RECOVERY_MANIFEST_SHA256||
    approval.priorApprovedSourceSha!==R7_PRIOR_APPROVED_SOURCE||
    !strict(approval.standby,['mode','approved'])||
    approval.standby.mode!=='ACTIVE_1_STANDBY_2'||approval.standby.approved!==true||
    !strict(approval.recoveryCasDigests,Object.keys(R7_CAS))||
    Object.entries(R7_CAS).some(([k,v])=>approval.recoveryCasDigests[k]!==v)||
    !strict(approval.recoveryProof,Object.keys(R7_PROOF))||
    Object.entries(R7_PROOF).some(([k,v])=>approval.recoveryProof[k]!==v)||
    approvalDigest!==body.approvalManifestSha256||
    sourceDigest!==R7_SOURCE_SHA256||installedManifestDigest!==R7_INSTALL_PREIMAGE_SHA256)
  throw error('WATCHDOG_R7_APPROVAL_OR_SOURCE_MISMATCH');
 if(!installed||installed.scope!==FINAL_SCOPE||installed.sha256!==R7_PREIMAGE_SHA256||
    installed.approvedTargetSourceSha!==R7_PRIOR_APPROVED_SOURCE||
    !strict(installed.standby,['mode','approved'])||
    installed.standby.mode!=='ACTIVE_1_STANDBY_2'||installed.standby.approved!==true||
    !sha64(installed.startupSha256)||!sha64(installed.priorStartupSha256))
  throw error('WATCHDOG_R7_INSTALLED_PREIMAGE_MISMATCH');
 return Object.freeze({
  requestId:body.requestId,issueNumber:event.issue.number,targetSha:R7_TARGET,
  oldSha:R7_PREIMAGE_SHA256,newSha:R7_SOURCE_SHA256,
  oldManifestSha:R7_INSTALL_PREIMAGE_SHA256,expectedControllerSha:R7_CONTROLLER_SHA
 });
}

const parse=bytes=>{try{return JSON.parse(bytes.toString('utf8'));}catch{return null;}};
export function verifyR7RecoveryLeasePreimage({approval,files,ownerAlive,hashBytes=sha256}={}){
 if(approval?.approved!==true||approval?.recoveryApprovalManifestSha256!==R7_RECOVERY_MANIFEST_SHA256||
    !files||!['ledger','owner','marker','backlog','snapshot','protection','writer','controllerHost']
      .every(k=>Buffer.isBuffer(files[k]))||ownerAlive!==false)return false;
 for(const [name,digest] of Object.entries(R7_CAS)){
  const key=name.replace('Sha256','');
  if(hashBytes(files[key])!==digest)return false;
 }
 if(!files.controllerHost.equals(files.snapshot))return false;
 const ledger=parse(files.ledger),owner=parse(files.owner),marker=parse(files.marker),
  backlog=parse(files.backlog),host=parse(files.snapshot),protection=parse(files.protection),
  writer=parse(files.writer);
 if(!ledger||!owner||!marker||!backlog||!host||!protection||!writer)return false;
 if(ledger.requestId!==R7_RECOVERY_ID||ledger.issueNumber!==4938||
    ledger.status!=='RECOVERY_REQUIRED'||ledger.phase!=='RECOVERY_REQUIRED'||
    ledger.firstFail!=='POSTCHECK_PENDING'||ledger.code!=='POSTCHECK_OUTCOME_UNKNOWN'||
    ledger.postIssueNumber!==4942||ledger.targetSha!==R7_CONTROLLER_SHA)return false;
 if(!Number.isSafeInteger(owner.pid)||owner.pid<=0||
    !/^[0-9a-f-]{36}$/.test(owner.nonce??'')||
    owner.pid!==marker.requestOwnerPid||owner.nonce!==marker.nonce)return false;
 const ownerAt=Date.parse(owner.at??''),markerAt=Date.parse(marker.at??''),ledgerAt=Date.parse(ledger.updatedAt??'');
 if(!Number.isFinite(ownerAt)||!Number.isFinite(markerAt)||!Number.isFinite(ledgerAt)||
    ownerAt>markerAt||Math.abs(markerAt-ledgerAt)>=5000)return false;
 if(backlog.schema!=='ZGMINI_PC_BACKLOG_V1'||backlog.requestId!==R7_RECOVERY_ID||
    !Array.isArray(backlog.windows)||backlog.windows.length<1||
    !backlog.windows.every(w=>typeof w?.pausedAt==='string'&&
      typeof w?.resumedAt==='string'&&Number.isFinite(Date.parse(w.resumedAt))&&
      Date.parse(w.resumedAt)>=Date.parse(w.pausedAt))||
    !backlog.replays||typeof backlog.replays!=='object'||Array.isArray(backlog.replays)||
    !Object.values(backlog.replays).every(x=>['DONE','SKIPPED_RESULT_PRESENT'].includes(x?.status)))
  return false;
 if(host.controllerSourceSha!==R7_CONTROLLER_SHA||
    !host.controllerFiles||typeof host.controllerFiles!=='object'||
    Array.isArray(host.controllerFiles)||Object.keys(host.controllerFiles).length<5||
    Object.entries(host.controllerFiles).some(([p,h])=>
      !/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p)||!sha64(h)))
  return false;
 return true;
}
