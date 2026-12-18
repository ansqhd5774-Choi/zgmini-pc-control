import {createHash} from 'node:crypto';
import {createGmailReadAdapter} from './gmail-read-adapter.mjs';
const REPO='ansqhd5774-Choi/zgmini-private-results';
const ROOT='repos/'+REPO;
const MAX=8*1024*1024;
const sha=(algorithm,bytes)=>createHash(algorithm).update(bytes).digest('hex');
// Same fixed private repository identity as the existing research delivery.
// No caller-selected repository, path, branch or overwrite SHA.
export function createGmailPrivateDelivery({api}={}){
 if(typeof api!=='function')throw Error('GMAIL_PRIVATE_API_REQUIRED');
 return async artifact=>{
  const pending={status:'PENDING'};
  try{
   if(!/^[A-Za-z0-9_-]{1,128}$/.test(artifact.requestId)||typeof artifact.operation!=='string')return pending;
   const bytes=Buffer.from(JSON.stringify(artifact)+'\n');
   if(bytes.length>MAX)return pending;
   const repo=await api(ROOT);
   if(repo?.id!==1483026037||repo.private!==true||repo.visibility!=='private'||repo.owner?.id!==327938088||repo.full_name!==REPO||repo.permissions?.push!==true||repo.default_branch!=='main')return pending;
   const digest=sha('sha256',bytes);
   const blob=sha('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]));
   const relative='gmail/'+artifact.requestId+'/'+digest+'.json';
   const endpoint=ROOT+'/contents/'+relative;
   const matches=v=>v?.type==='file'&&v.sha===blob&&v.size===bytes.length;
   let prior;
   try{prior=await api(endpoint+'?ref=main');}catch(e){if(e?.status!==404)return pending;}
   if(prior){if(!matches(prior))return pending;}
   else await api(endpoint,{method:'PUT',body:{message:'Deliver Gmail private result',branch:'main',content:bytes.toString('base64')}});
   if(!matches(await api(endpoint+'?ref=main')))return pending;
   return {status:'DELIVERED',requestId:artifact.requestId,resultSha256:digest,blobSha:blob};
  }catch{return pending;}
 };
}
// Engine-facing handler for the first fixed, non-sensitive request shape.
// Must be invoked after the existing Engine request/owner/lease validation.
// No registration or production authority is granted by this module.
export function createGmailProfileOperation({executeBridge,api}={}){
 const execute=createGmailReadAdapter({executeBridge,deliverPrivate:createGmailPrivateDelivery({api})});
 return async request=>{
  if(request?.operation!=='gmail-profile-readonly'||request.schema!=='ZGMINI_PC_JOB_V1'||typeof request.requestId!=='string'||!/^[a-z0-9][a-z0-9-]{7,79}$/.test(request.requestId))
   return {status:'BLOCKED',code:'GMAIL_REQUEST_INVALID'};
  const result=await execute({schema:'ZGMINI_GMAIL_BRIDGE_V1',requestId:request.requestId,operation:'profile.get',args:{}});
  return {...result,operationalWrites:0,d1Writes:0};
 };
}
