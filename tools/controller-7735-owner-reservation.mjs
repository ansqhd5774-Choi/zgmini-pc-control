// #7735 Windows Desktop Owner recovery reservation and durable journal PORTS.
// Source-only: no CLI, no receiver registration and no automatic invocation.
// Admission must additionally verify an independently approved immutable
// recovery manifest and the exact operational/source CAS before using these.
// No stage rename, backlog rename, effect-claim deletion, or retry is here.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {verifyRecoveryOperator} from './update.mjs';

const W=path.win32;
const ID='pc-update-77160000-0000-4000-8000-202612160001';
const ROOT='E:\\ZGmini\\automation\\pc-maintenance';
const RESERVATION=W.join(ROOT,'leases','controller-recovery');
const JOURNAL_ROOT=W.join(ROOT,'recovery');
const SHA=/^[a-f0-9]{64}$/;
const PINS=Object.freeze({
 originalManifest:'93cfc22e4bc7685045854a4b501361bdd602da4c231d2d44c62490bab111a2d2',
 stageTree:'8367753445005f2fe5ae8e09bf59a2c8ba439956921255d0fc0880ac2bb48d04',
 stageHost:'a2f0bb5a9e4d105a552b47ee6cd23d211afe43ac1d32d9098358cf3a9b91533e',
 backlog:'1597797972c493bc06452a099b1593442a1eef4b17ccb1b97bcf7b17d4a367a9'
});
// The original effect claim is incident-specific, not a fabricated literal.
// Bind the immutable approval to fresh independently verified CAS evidence.
export function verify7735OwnerApprovalEvidence(approval,evidence){
 const cas=evidence?.originalCas;
 return approval?.schema==='ZGMINI_7735_ARCHIVE_APPROVAL_V1'&&
  approval.requestId===ID&&approval.sourceBranch==='main'&&
  approval.singleUse===true&&approval.preserveOriginalBytes===true&&
  approval.allowControllerInstall===false&&
  approval.allowClaimDeletion===false&&
  approval.allowOtherTaskChanges===false&&
  approval.archiveScope==='FIXED_BACKUP_AND_BACKLOG_ONLY'&&
  approval.originalManifestSha256===PINS.originalManifest&&
  approval.stageTreeSha256===PINS.stageTree&&
  approval.stageHostSha256===PINS.stageHost&&
  approval.backlogSha256===PINS.backlog&&
  evidence?.stage?.status==='OBSERVED'&&
  evidence.stage.sourcePinned===true&&
  evidence.stage.stageFileCount===140&&
  evidence.stage.stageTreeSha256===PINS.stageTree&&
  evidence.stage.stageHostSha256===PINS.stageHost&&
  evidence?.backlog?.status==='OBSERVED'&&
  evidence.backlog.backlogSha256===PINS.backlog&&
  evidence.backlog.closedWindows===1&&
  evidence.backlog.replayCount===0&&
  cas?.schema==='ZGMINI_7735_ORIGINAL_CAS_CONTENT_A_V1'&&
  cas.status==='OBSERVED'&&
  cas.approvedPackage?.status==='MATCHED'&&
  cas.approvedPackage.manifestSha256===PINS.originalManifest&&
  cas.effectClaim?.status==='MATCHED'&&
  SHA.test(cas.effectClaim.sha256??'')&&
  cas.effectClaim.sha256===approval.effectClaimSha256&&
  cas.successor?.requestLedger==='ABSENT'&&
  cas.successor?.effectClaim==='ABSENT'&&
  evidence?.protectedSnapshot?.status==='VERIFIED'&&
  SHA.test(evidence.protectedSnapshot.sha256??'')&&
  evidence.protectedSnapshot.sha256===approval.protectedSnapshotSha256&&
  evidence?.originalController?.status==='VERIFIED'&&
  evidence.originalController.sourceSha==='0d335722bb1d86dafeea886ff951df2236ec5c2b'&&
  evidence?.reader?.trustedSourceShaVerified===true;
}

const PHASES=['PREPARED','STAGE_ARCHIVED','BACKLOG_ARCHIVED','COMPLETE'];
const hash=x=>createHash('sha256').update(x).digest('hex');
const stop=code=>{throw Object.assign(Error(code),{code});};
const need=(v,code)=>{if(!v)stop(code);};
const fixed=(p)=>W.normalize(p);
function strictDir(io,p){
 const s=io.lstatSync(fixed(p));
 need(s.isDirectory()&&!s.isSymbolicLink(),'ARCHIVE_RESERVATION_PARENT_UNVERIFIED');
}
function notExists(io,p){
 try{io.lstatSync(fixed(p));return false;}
 catch(e){if(e?.code==='ENOENT')return true;stop('ARCHIVE_PATH_EXISTENCE_UNVERIFIED');}
}
function durableFile(io,p,bytes){
 const fd=io.openSync(fixed(p),'wx',0o600);
 try{
  io.writeSync(fd,bytes);
  io.fsyncSync(fd);
 }finally{io.closeSync(fd);}
 const readback=io.readFileSync(fixed(p));
 need(Buffer.isBuffer(readback)&&readback.equals(bytes),
  'ARCHIVE_JOURNAL_DURABILITY_UNVERIFIED');
}
export function classify7735OwnerReservation({
 platform=process.platform,host=os.hostname(),environment=process.env,
 approval,ownerVerified=false,sourceVerified=false
}={}){
 const blocked=code=>Object.freeze({schema:'ZGMINI_7735_OWNER_RESERVATION_ADMISSION_V1',
  status:'BLOCKED',code,admitted:false,operationalWrites:0});
 if(platform!=='win32'||host.toUpperCase()!=='PC'||
  environment?.GITHUB_ACTIONS||environment?.RUNNER_NAME)
  return blocked('ARCHIVE_DESKTOP_OWNER_ONLY');
 if(ownerVerified!==true||sourceVerified!==true)
  return blocked('ARCHIVE_OWNER_SOURCE_UNVERIFIED');
 if(approval?.schema!=='ZGMINI_7735_ARCHIVE_APPROVAL_V1'||
  approval.requestId!==ID||approval.sourceBranch!=='main'||
  approval.singleUse!==true||approval.preserveOriginalBytes!==true||
  approval.allowControllerInstall!==false||
  approval.allowClaimDeletion!==false||
  approval.allowOtherTaskChanges!==false||
  approval.archiveScope!=='FIXED_BACKUP_AND_BACKLOG_ONLY'||
  !SHA.test(approval.originalManifestSha256??'')||
  !SHA.test(approval.stageTreeSha256??'')||
  !SHA.test(approval.stageHostSha256??'')||
  !SHA.test(approval.backlogSha256??'')||
  !SHA.test(approval.effectClaimSha256??'')||
  !SHA.test(approval.protectedSnapshotSha256??''))
  return blocked('ARCHIVE_APPROVAL_NOT_ATTESTED');
 return Object.freeze({schema:'ZGMINI_7735_OWNER_RESERVATION_ADMISSION_V1',
  status:'EVIDENCE_READY',code:'ARCHIVE_OWNER_ADMISSION_READY',
  admitted:false,operationalWrites:0});
}
// No call to this factory creates paths or changes files. The independently
// approved Owner executor must supply a source/approval verifier and use
// acquire only after its exact signed approval and live CAS checks.
export function create7735OwnerReservation({
 io=fs,platform=process.platform,host=os.hostname(),environment=process.env,
 approval,verifyOwner=verifyRecoveryOperator,verifyApproval,verifyLiveCas,
 readVerifiedEvidence,
 nonceFactory=randomUUID
}={}){
 let nonce=null,owner=null,held=false,mutated=false,phaseIndex=-1;
 const ownerCheck=()=>{
  need(platform==='win32'&&host.toUpperCase()==='PC'&&
   !environment?.GITHUB_ACTIONS&&!environment?.RUNNER_NAME,
   'ARCHIVE_DESKTOP_OWNER_ONLY');
  // The production operator verifier throws on failure and returns undefined
  // on success. An injected verifier that explicitly denies must not pass.
  const ownerProof=verifyOwner(0,{sourceDesktopAncestry:true});
  need(ownerProof===undefined||ownerProof===true,'ARCHIVE_OWNER_ATTESTATION_DENIED');
  need(typeof verifyApproval==='function'&&verifyApproval(approval)===true,
   'ARCHIVE_INDEPENDENT_APPROVAL_REQUIRED');
  need(typeof readVerifiedEvidence==='function'&&
   verify7735OwnerApprovalEvidence(approval,readVerifiedEvidence())===true,
   'ARCHIVE_APPROVAL_EVIDENCE_CAS_MISMATCH');
  need(typeof verifyLiveCas==='function'&&verifyLiveCas('ADMISSION')===true,
   'ARCHIVE_LIVE_CAS_UNVERIFIED');
  need(classify7735OwnerReservation({platform,host,environment,approval,
   ownerVerified:true,sourceVerified:true}).status==='EVIDENCE_READY',
   'ARCHIVE_APPROVAL_NOT_ATTESTED');
 };
 const owned=()=>{
  need(held&&nonce,'ARCHIVE_RECOVERY_RESERVATION_REQUIRED');
  const directory=fixed(RESERVATION);
  strictDir(io,directory);
  const names=io.readdirSync(directory);
  const allowedNames=['owner.json'];
  if(Array.isArray(names)&&names.length===2&&names.includes('RECOVERY_REQUIRED.json'))
   allowedNames.push('RECOVERY_REQUIRED.json');
  need(Array.isArray(names)&&
   JSON.stringify([...names].sort())===JSON.stringify(allowedNames.sort()),
   'ARCHIVE_RECOVERY_RESERVATION_CONTENT_CHANGED');
  const ownerFile=fixed(W.join(directory,'owner.json'));
  const before=io.lstatSync(ownerFile);
  need(before.isFile()&&!before.isSymbolicLink()&&before.nlink===1&&
   Number.isSafeInteger(before.ino)&&before.ino>0&&
   Number.isSafeInteger(before.dev)&&before.size>0&&before.size<=4096,
   'ARCHIVE_RECOVERY_OWNER_FILE_UNSAFE');
  const bytes=io.readFileSync(ownerFile);
  const after=io.lstatSync(ownerFile);
  need(Buffer.isBuffer(bytes)&&bytes.length===before.size&&
   after.isFile()&&!after.isSymbolicLink()&&after.nlink===1&&
   after.dev===before.dev&&after.ino===before.ino&&
   after.size===before.size&&after.mtimeMs===before.mtimeMs&&
   after.ctimeMs===before.ctimeMs,
   'ARCHIVE_RECOVERY_OWNER_FILE_CHANGED');
  const current=JSON.parse(bytes.toString('utf8'));
  need(current?.schema==='ZGMINI_7735_OWNER_RESERVATION_V1'&&
   current.requestId===ID&&current.pid===process.pid&&
   current.nonce===nonce&&current.approvalSha256===owner.approvalSha256,
   'ARCHIVE_RECOVERY_OWNER_CHANGED');
  return true;
 };
 return Object.freeze({
  acquire(){
   need(!held,'ARCHIVE_RESERVATION_ALREADY_HELD');
   ownerCheck();
   strictDir(io,ROOT);strictDir(io,W.join(ROOT,'leases'));
   strictDir(io,JOURNAL_ROOT);
   need(notExists(io,RESERVATION),'ARCHIVE_RESERVATION_ALREADY_PRESENT');
   nonce=nonceFactory();
   need(typeof nonce==='string'&&/^[a-f0-9-]{36}$/i.test(nonce),
    'ARCHIVE_RESERVATION_NONCE_UNVERIFIED');
   owner={schema:'ZGMINI_7735_OWNER_RESERVATION_V1',
    requestId:ID,pid:process.pid,nonce,
    approvalSha256:hash(Buffer.from(JSON.stringify(approval))),
    schemaVersion:1};
   io.mkdirSync(fixed(RESERVATION));held=true;
   try{durableFile(io,W.join(RESERVATION,'owner.json'),
    Buffer.from(JSON.stringify(owner)+'\n'));}
   catch(error){mutated=true;throw error;} // no unsafe cleanup on ambiguity
   owned();
  },
  isHeld(){return held&&owned();},
  assertOwned(){return owned()&&verifyLiveCas('OWNED')===true;},
  journal(phase){
   owned();need(verifyLiveCas('JOURNAL_'+phase)===true,
    'ARCHIVE_JOURNAL_CAS_UNVERIFIED');
   const i=PHASES.indexOf(phase);
   need(i===phaseIndex+1,'ARCHIVE_JOURNAL_PHASE_SEQUENCE');
   need(notExists(io,W.join(JOURNAL_ROOT,'7735-'+ID+'-'+phase+'.json')),
    'ARCHIVE_JOURNAL_DUPLICATE_PHASE');
   // A durable phase record is created before marking progress.
   const data=Buffer.from(JSON.stringify({
    schema:'ZGMINI_7735_OWNER_ARCHIVE_JOURNAL_V1',
    requestId:ID,phase,ordinal:i+1,approvalSha256:owner.approvalSha256,
    ownerNonceSha256:hash(Buffer.from(nonce))
   })+'\n');
   durableFile(io,W.join(JOURNAL_ROOT,'7735-'+ID+'-'+phase+'.json'),data);
   phaseIndex=i;mutated=true;
  },
  ownerCas(phase){
   owned();
   return verifyLiveCas(phase)===true;
  },
  release({retain=true}={}){
   if(!held)return;
   owned();
   // PREPARED or any archive write cannot be silently erased. The recovery
   // lock is retained even after COMPLETE; separate owner reconciliation
   // decides subsequent admission, never this source-only port.
   if(mutated||retain)return;
   need(notExists(io,W.join(RESERVATION,'RECOVERY_REQUIRED.json')),
    'ARCHIVE_RECOVERY_MARKER_PRESENT');
   io.unlinkSync(fixed(W.join(RESERVATION,'owner.json')));
   io.rmdirSync(fixed(RESERVATION));
   held=false;
  }
 });
}
