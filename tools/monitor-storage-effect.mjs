// Source-only adapter; ports must be supplied by authenticated installed Receiver.
import {createHash} from 'node:crypto';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const blocked=code=>({status:'BLOCKED',code});
export function validateMonitorStorageEffect(raw,namespace){
 const keys=['schema','requestId','namespace','mode','expectedRevision','evidenceSha256'];
 if(!raw||Object.keys(raw).length!==keys.length||!keys.every(k=>Object.hasOwn(raw,k))||raw.schema!=='ZGMINI_MONITOR_STORAGE_EFFECT_V1'||! /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(raw.requestId??'')||typeof namespace!=='string'||! /^[a-zA-Z0-9-]{1,64}$/.test(namespace)||raw.namespace!==namespace||!['bootstrap','append'].includes(raw.mode)||!sha(raw.expectedRevision)||!hash(raw.evidenceSha256))throw Error('STORAGE_EFFECT_INVALID');
 return Object.freeze({...raw});
}
export async function executeMonitorStorageEffect({effect,namespace,ports}={}){
 let request,bytes;
 try{request=validateMonitorStorageEffect(effect,namespace);}catch{return blocked('STORAGE_EFFECT_INVALID');}
 if(!['verifyOrigin','readAuthenticatedEvidence','claimOnce','executeVerifiedStorage'].every(k=>typeof ports?.[k]==='function'))return blocked('STORAGE_AUTHORITY_UNAVAILABLE');
 try{
  if(await ports.verifyOrigin()!==true)return blocked('STORAGE_ORIGIN_INVALID');
  const evidence=await ports.readAuthenticatedEvidence(request);
  if(!Buffer.isBuffer(evidence?.bytes)||evidence.bytes.length<1||evidence.bytes.length>65536)return blocked('STORAGE_EVIDENCE_INVALID');
  bytes=Buffer.from(evidence.bytes);
  if(createHash('sha256').update(bytes).digest('hex')!==request.evidenceSha256)return blocked('STORAGE_EVIDENCE_INVALID');
  if(await ports.verifyOrigin()!==true)return blocked('STORAGE_ORIGIN_INVALID');
 }catch{return blocked('STORAGE_AUTHORITY_UNAVAILABLE');}
 try{if((await ports.claimOnce(request))?.status!=='CLAIMED')return blocked('STORAGE_CLAIM_NOT_ACQUIRED');}catch{return {status:'UNKNOWN',code:'STORAGE_CLAIM_UNKNOWN'};}
 try{
  if(await ports.verifyOrigin()!==true)return blocked('STORAGE_ORIGIN_INVALID');
  const r=await ports.executeVerifiedStorage(request,bytes);
  if(r?.status==='RECORDED'&&sha(r.revision)&&r.revision!==request.expectedRevision&&sha(r.blobSha)&&hash(r.sha256))return {status:'RECORDED',revision:r.revision,blobSha:r.blobSha,sha256:r.sha256};
  if(['BLOCKED','UNCHANGED'].includes(r?.status))return {status:r.status,code:'STORAGE_NOT_WRITTEN'};
 }catch{}
 return {status:'UNKNOWN',code:'STORAGE_OUTCOME_UNKNOWN'};
}
