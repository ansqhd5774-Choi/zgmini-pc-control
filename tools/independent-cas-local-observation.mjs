// Local observation only; production caller must establish trusted Windows host identity.
import fs from 'node:fs';
import path from 'node:path';
import {inspectInstalledBytes} from './independent-cas-installed-bytes.mjs';
import {projectIndependentCas} from './independent-cas-projection.mjs';
const unknown=()=>({status:'UNKNOWN',code:'LOCAL_OBSERVATION_UNVERIFIED',executionAuthorized:false});
function absent(io,p){
 try{io.lstatSync(p);return false;}catch(e){if(e?.code==='ENOENT')return true;throw e;}
}
function json(io,p){
 const st=io.lstatSync(p);
 if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>131072)throw Error('UNSAFE_RECORD');
 const b=io.readFileSync(p);if(!Buffer.isBuffer(b)||b.length!==st.size)throw Error('RECORD_DRIFT');
 return JSON.parse(b.toString('utf8'));
}
export function observeLocalCas({request,identity,root,startup,io=fs,clock=Date.now,isAlive}){
 try{
  const start=clock();
  const lease=path.join(root,'leases','controller-install');
  const guard=path.join(root,'HANDOFF_RECEIVER_PROBE_GUARD.json');
  if(!absent(io,lease)||!absent(io,guard))return unknown();
  const bytes=inspectInstalledBytes({root,startup,io});
  const ownerPath=path.join(root,'leases','receiver','owner.json');
  const statusPath=path.join(root,'RECEIVER_STATUS.json');
  const owner=json(io,ownerPath),receiver=json(io,statusPath);
  const end=clock(),at=Date.parse(receiver.at);
  const ownerAgain=json(io,ownerPath),receiverAgain=json(io,statusPath);
  if(JSON.stringify(owner)!==JSON.stringify(ownerAgain)||JSON.stringify(receiver)!==JSON.stringify(receiverAgain)||
     !absent(io,lease)||!absent(io,guard)||end<start||end-start>60000)return unknown();
  return projectIndependentCas(request,identity,{...bytes,observedAtMs:start,
   receiverIdentityVerified:typeof owner.nonce==='string'&&owner.nonce.length>0&&Number.isSafeInteger(owner.pid)&&owner.pid>0&&owner.pid===receiver.pid&&isAlive(owner.pid)===true,
   receiverFresh:Number.isFinite(at)&&at<=end&&end-at<180000,
   receiverListening:receiver.status==='LISTENING',receiverSourceOnly:receiver.status==='PUBLIC_SOURCE_ONLY',
   installLock:{held:false,recoveryRequired:false},unfinishedRecoveryMarkersAbsent:true},end);
 }catch{return unknown();}
}
