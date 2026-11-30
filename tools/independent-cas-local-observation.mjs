// Local observation only. WMI identity must be produced by the installed,
// hash-pinned ancestry helper; caller-supplied PID/nonce flags are never proof.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {inspectInstalledBytes} from './independent-cas-installed-bytes.mjs';
import {projectIndependentCas} from './independent-cas-projection.mjs';
const unknown=(code='LOCAL_OBSERVATION_UNVERIFIED')=>({status:'UNKNOWN',code,executionAuthorized:false});
function absent(io,p){
 try{io.lstatSync(p);return false;}catch(e){if(e?.code==='ENOENT')return true;throw e;}
}
function json(io,p){
 for(let q=path.dirname(p);;q=path.dirname(q)){
  const parent=io.lstatSync(q);
  if(!parent.isDirectory()||parent.isSymbolicLink())throw Error('UNSAFE_RECORD_PARENT');
  if(path.dirname(q)===q)break;
 }
 const st=io.lstatSync(p);
 if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<1||st.size>131072)throw Error('UNSAFE_RECORD');
 const b=io.readFileSync(p);if(!Buffer.isBuffer(b)||b.length!==st.size)throw Error('RECORD_DRIFT');
 return JSON.parse(b.toString('utf8'));
}
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const sha64=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const sha40=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
function ancestry(script,args,run){
 const output=run('C:/Windows/System32/cscript.exe',['//Nologo',script,...args],{
  encoding:'utf8',windowsHide:true,timeout:10000,stdio:['ignore','pipe','ignore']
 });
 if(typeof output!=='string'||output.length>512)throw Error('ANCESTRY_OUTPUT_INVALID');
 return output.trim();
}
function recoveryState(io,root){
 const controller=path.join(root,'leases','controller-install');
 const receiver=path.join(root,'leases','receiver');
 const markerPaths=[path.join(root,'RECOVERY_REQUIRED.json'),
  path.join(root,'MAINTENANCE_RECOVERY_REQUIRED.json'),
  path.join(receiver,'RECOVERY_REQUIRED.json'),
  path.join(controller,'RECOVERY_REQUIRED.json')];
 let controllerHeld=false,receiverHeld=false;
 for(const [dir,key] of [[controller,'controller'],[receiver,'receiver']]){
  try{const st=io.lstatSync(dir);if(!st.isDirectory()||st.isSymbolicLink())return null;
   if(key==='controller')controllerHeld=true;else receiverHeld=true;
  }catch(error){if(error?.code!=='ENOENT')return null;}
 }
 let markersAbsent=true;
 for(const file of markerPaths){try{io.lstatSync(file);markersAbsent=false;}catch(error){if(error?.code!=='ENOENT')return null;}}
 return {held:controllerHeld,recoveryRequired:!markersAbsent,unfinishedRecoveryMarkersAbsent:markersAbsent,receiverLeaseHeld:receiverHeld};
}
function requireOrigin(owner,proof,manifest,identified){
 if(!Number.isSafeInteger(owner?.pid)||owner.pid<1||!uuid(owner.nonce)||
    !Number.isFinite(owner.bootAt)||owner.bootAt<=0||
    proof?.schema!=='ZGMINI_PC_RECEIVER_ORIGIN_V1'||
    proof.pid!==owner.pid||proof.nonce!==owner.nonce||proof.bootAt!==owner.bootAt||
    proof.sourceSha!==manifest.sourceSha||proof.startupSha256!==manifest.startupSha256||
    !/^[0-9]{14}\.[0-9]{6}[+-][0-9]{3}$/.test(proof.created??'')||
    !/^[0-9]{1,9}$/.test(String(proof.session??''))||
    !/^S-1-[0-9-]{4,100}$/.test(proof.sid??'')||
    identified!==`IDENTIFIED|${proof.created}|${proof.session}|${proof.sid}`)
  throw Error('RECEIVER_ORIGIN_NOT_PROVEN');
}
export function observeLocalCas({request,identity,root,startup,io=fs,clock=Date.now,
 isAlive,runAncestry=execFileSync}={}){
 try{
  if(typeof isAlive!=='function')return unknown();
  const start=clock();
  const lease=path.join(root,'leases','controller-install');
  const guard=path.join(root,'HANDOFF_RECEIVER_PROBE_GUARD.json');
  if(!absent(io,lease)||!absent(io,guard))return unknown();
  const locks=recoveryState(io,root);
  if(!locks||locks.held||locks.recoveryRequired||!locks.receiverLeaseHeld||!locks.unfinishedRecoveryMarkersAbsent)return unknown('LOCAL_OBSERVATION_LOCK_OR_RECOVERY_UNVERIFIED');
  const bytes=inspectInstalledBytes({root,startup,io});
  if(bytes.maintenanceFilesVerified!==true||bytes.startupHashVerified!==true)return unknown();
  // Use only the identity returned by the direct, byte-pinned install-manifest read.
  // Do not perform a second unbound JSON read that could mix generations.
  const manifest={sourceSha:bytes.sourceSha,startupSha256:bytes.startupSha256};
  if(!sha40(manifest.sourceSha)||!sha64(manifest.startupSha256))return unknown();
  const ownerPath=path.join(root,'leases','receiver','owner.json');
  const statusPath=path.join(root,'RECEIVER_STATUS.json');
  const owner=json(io,ownerPath),receiver=json(io,statusPath);
  if(owner.pid!==receiver.pid||!Number.isSafeInteger(owner.pid)||owner.pid<1||!uuid(owner.nonce))return unknown();
  const proofPath=path.join(root,'receivers',owner.nonce+'.json');
  const proof=json(io,proofPath);
  const script=path.join(root,'tools','maintenance-ancestry.vbs');
  const identified=ancestry(script,['IDENTIFY',String(owner.pid)],runAncestry);
  requireOrigin(owner,proof,manifest,identified);
  if(isAlive(owner.pid)!==true)return unknown();
  const at=Date.parse(receiver.at);
  const ownerAgain=json(io,ownerPath),receiverAgain=json(io,statusPath),proofAgain=json(io,proofPath);
  const identifiedAgain=ancestry(script,['IDENTIFY',String(owner.pid)],runAncestry);
  // Re-read the full installed generation after receiver observation so the
  // returned PASS cannot combine old manifest identity with later runtime bytes.
  const bytesAgain=inspectInstalledBytes({root,startup,io});
  const end=clock();
  if(JSON.stringify(owner)!==JSON.stringify(ownerAgain)||
     JSON.stringify(receiver)!==JSON.stringify(receiverAgain)||
     JSON.stringify(proof)!==JSON.stringify(proofAgain)||
     identifiedAgain!==identified||
     bytesAgain.manifestSha256!==bytes.manifestSha256||
     bytesAgain.sourceSha!==bytes.sourceSha||
     bytesAgain.startupSha256!==bytes.startupSha256||
     bytesAgain.maintenanceFilesVerified!==true||
     bytesAgain.startupHashVerified!==true||
     isAlive(owner.pid)!==true||!absent(io,lease)||!absent(io,guard)||
     JSON.stringify(recoveryState(io,root))!==JSON.stringify(locks)||
     end<start||end-start>60000)return unknown();
  return projectIndependentCas(request,identity,{...bytes,observedAtMs:start,
   receiverIdentityVerified:true,
   receiverFresh:Number.isFinite(at)&&at<=end&&end-at<180000,
   receiverListening:receiver.status==='LISTENING',receiverSourceOnly:receiver.status==='PUBLIC_SOURCE_ONLY',
   installLock:{held:locks.held,recoveryRequired:locks.recoveryRequired},
   unfinishedRecoveryMarkersAbsent:locks.unfinishedRecoveryMarkersAbsent},end);
 }catch(error){const reason=error?.code??error?.message??'';const code=/^[A-Z0-9_]{1,80}$/.test(reason)?reason:'FAILED';return unknown('LOCAL_OBSERVATION_'+code);}
}
