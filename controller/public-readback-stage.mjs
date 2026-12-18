import fs from 'node:fs';
import path from 'node:path';
import {attestOwnerPcJobEvent,validateRequest} from './common.mjs';
import {bindPublicReadbackScope,PUBLIC_READBACK_OPERATION} from './public-readback-request-contract.mjs';
import {validatePublicReadbackSpec} from './public-readback-spec.mjs';
import {inspectFixedMarketPublicReadback} from './public-readback-adapter.mjs';
const denied=()=>({status:'STATE_UNKNOWN',code:'PUBLIC_READBACK_STAGE_UNVERIFIED',providerCalls:0,d1Writes:0,operationalWrites:0});
const repo='ansqhd5774-Choi/zgmini-pc-control';
export async function stagePublicReadback({event,env,policy,fetchImpl=fetch}={}){
 try{
  attestOwnerPcJobEvent(event,env,policy);
  const request=validateRequest(JSON.parse(event.issue.body),policy);
  if(request.operation!==PUBLIC_READBACK_OPERATION||policy.operations[request.operation]?.grade!=='A')return null;
  const scope=bindPublicReadbackScope(request,env.GITHUB_SHA);
  if(!scope||typeof env.GITHUB_TOKEN!=='string'||env.GITHUB_TOKEN.length<20)return null;
  const url='https://api.github.com/repos/'+repo+'/contents/'+scope.path+'?ref='+scope.sourceSha;
  const response=await fetchImpl(url,{method:'GET',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github.object+json','User-Agent':'zgmini-public-readback'}});
  if(!response.ok||!response.body)return null;
  const reader=response.body.getReader(),chunks=[];let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;if(size>65536){await reader.cancel();return null;}chunks.push(Buffer.from(value));}}
  finally{reader.releaseLock();}
  const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if(data.type!=='file'||data.path!==scope.path||data.encoding!=='base64'||typeof data.content!=='string'||data.content.length>24000)return null;
  const encoded=data.content.replace(/\s/g,''),bytes=Buffer.from(encoded,'base64');
  if(bytes.toString('base64')!==encoded||data.size!==bytes.length)return null;
  const checked=validatePublicReadbackSpec(bytes,scope.specSha256);
  if(!checked.ok||checked.spec.target!==scope.target)return null;
  return {schema:'ZGMINI_PUBLIC_READBACK_STAGE_V1',requestId:request.requestId,scope,base64:encoded};
 }catch{return null;}
}
// Only call with a stage obtained through the protected Controller context.
// Never accept stage or eventSha from the Issue body.
export async function inspectStagedPublicReadback({request,eventSha,stage,dataRoot}={}){
 try{
  const scope=bindPublicReadbackScope(request,eventSha);
  if(!scope||stage?.schema!=='ZGMINI_PUBLIC_READBACK_STAGE_V1'||stage.requestId!==request.requestId||
   !stage.scope||Object.keys(scope).some(k=>scope[k]!==stage.scope[k])||
   typeof stage.base64!=='string'||stage.base64.length>21848)return denied();
  const bytes=Buffer.from(stage.base64,'base64');
  if(bytes.toString('base64')!==stage.base64)return denied();
  const checked=validatePublicReadbackSpec(bytes,scope.specSha256);
  if(!checked.ok||checked.spec.target!==scope.target)return denied();
  return await inspectFixedMarketPublicReadback({dataRoot,request:scope,approvedSource:scope,
   readApprovedBlob:async({sourceSha,path,maxBytes})=>{
    if(sourceSha!==scope.sourceSha||path!==scope.path||bytes.length>maxBytes)throw Error('SCOPE_MISMATCH');
    return Buffer.from(bytes);
   }});
 }catch{return denied();}
}

export function publicReadbackStageFile(env){
 const run=String(env.GITHUB_RUN_ID??''),attempt=String(env.GITHUB_RUN_ATTEMPT??'1');
 if(!/^\d{1,18}$/.test(run)||!/^[1-9]\d{0,4}$/.test(attempt)||typeof env.RUNNER_TEMP!=='string'||!path.isAbsolute(env.RUNNER_TEMP))throw Error('PUBLIC_READBACK_STAGE_UNVERIFIED');
 return path.join(env.RUNNER_TEMP,'zgmini-public-readback-'+run+'-'+attempt+'.json');
}
export function readPublicReadbackStage(env){
 const file=publicReadbackStageFile(env),stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size>32768)throw Error('PUBLIC_READBACK_STAGE_UNVERIFIED');
 return JSON.parse(fs.readFileSync(file,'utf8'));
}
