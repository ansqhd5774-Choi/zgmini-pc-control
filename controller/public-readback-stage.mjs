import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {attestOwnerPcJobEvent,validateRequest} from './common.mjs';
import {bindPublicReadbackScope,PUBLIC_READBACK_OPERATION} from './public-readback-request-contract.mjs';
import {validatePublicReadbackSpec} from './public-readback-spec.mjs';
const denied=()=>({status:'STATE_UNKNOWN',code:'PUBLIC_READBACK_STAGE_UNVERIFIED',providerCalls:0,d1Writes:0,operationalWrites:0});
const repo='ansqhd5774-Choi/zgmini-pc-control';
export async function stagePublicReadback({event,env,policy,fetchImpl=fetch}={}){
 try{
  attestOwnerPcJobEvent(event,env,policy);
  const request=validateRequest(JSON.parse(event.issue.body),policy);
  if(event.issue.state!=='open'||event.issue.title!=='pc-job'||event.issue.body!==JSON.stringify(request)||policy.mutationsEnabled!==false||policy.maxAutomaticRetries!==0)return null;
  if(request.operation!==PUBLIC_READBACK_OPERATION||policy.operations[request.operation]?.grade!=='A')return null;
  const scope=bindPublicReadbackScope(request,env.GITHUB_SHA);
  const identity=stageIdentity(env,event.issue.number);
  if(!scope||typeof env.GITHUB_TOKEN!=='string'||env.GITHUB_TOKEN.length<20)return null;
  const get=async(url,limit)=>{
  const response=await fetchImpl(url,{method:'GET',redirect:'error',signal:AbortSignal.timeout(10000),
   headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github.object+json','User-Agent':'zgmini-public-readback'}});
  if(!response.ok||!response.body)return null;
  const reader=response.body.getReader(),chunks=[];let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;if(size>limit){await reader.cancel();return null;}chunks.push(Buffer.from(value));}}
  finally{reader.releaseLock();}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  };
  const base='https://api.github.com/repos/'+repo+'/git/';
  const commit=await get(base+'commits/'+scope.sourceSha,65536);
  if(commit?.sha!==scope.sourceSha||! /^[a-f0-9]{40}$/.test(commit.tree?.sha??''))return null;
  let treeSha=commit.tree.sha,entry;
  const parts=scope.path.split('/');
  for(let i=0;i<parts.length;i++){
   const tree=await get(base+'trees/'+treeSha,262144);
   if(tree?.sha!==treeSha||tree.truncated!==false||!Array.isArray(tree.tree))return null;
   const matches=tree.tree.filter(x=>x.path===parts[i]);
   if(matches.length!==1)return null;
   entry=matches[0];
   if(!/^[a-f0-9]{40}$/.test(entry.sha??''))return null;
   if(i<parts.length-1){if(entry.type!=='tree'||entry.mode!=='040000')return null;treeSha=entry.sha;}
  }
  if(entry.type!=='blob'||!['100644','100755'].includes(entry.mode)||!Number.isSafeInteger(entry.size)||entry.size<1||entry.size>16384)return null;
  const data=await get(base+'blobs/'+entry.sha,65536);
  if(data?.sha!==entry.sha||data.encoding!=='base64'||typeof data.content!=='string'||data.content.length>24000)return null;
  const encoded=data.content.replace(/\s/g,''),bytes=Buffer.from(encoded,'base64');
  if(bytes.toString('base64')!==encoded||data.size!==bytes.length||entry.size!==bytes.length||createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==entry.sha)return null;
  const checked=validatePublicReadbackSpec(bytes,scope.specSha256);
  if(!checked.ok||checked.spec.target!==scope.target)return null;
  return {schema:'ZGMINI_PUBLIC_READBACK_STAGE_V2',requestId:request.requestId,...identity,scope,base64:encoded};
 }catch{return null;}
}
// Only call with a stage obtained through the protected Controller context.
// Never accept stage or eventSha from the Issue body.
export async function inspectStagedPublicReadback({request,eventSha,stage,dataRoot}={}){
 try{
  const scope=bindPublicReadbackScope(request,eventSha);
  if(!scope||stage?.schema!=='ZGMINI_PUBLIC_READBACK_STAGE_V2'||stage.requestId!==request.requestId||
   !stage.scope||Object.keys(scope).some(k=>scope[k]!==stage.scope[k])||
   typeof stage.base64!=='string'||stage.base64.length>21848)return denied();
  const bytes=Buffer.from(stage.base64,'base64');
  if(bytes.toString('base64')!==stage.base64)return denied();
  const checked=validatePublicReadbackSpec(bytes,scope.specSha256);
  if(!checked.ok||checked.spec.target!==scope.target)return denied();
  const {inspectFixedMarketPublicReadback}=await import('./public-readback-adapter.mjs');
  return await inspectFixedMarketPublicReadback({dataRoot,request:scope,approvedSource:scope,
   readApprovedBlob:async({sourceSha,path,maxBytes})=>{
    if(sourceSha!==scope.sourceSha||path!==scope.path||bytes.length>maxBytes)throw Error('SCOPE_MISMATCH');
    return Buffer.from(bytes);
   }});
 }catch{return denied();}
}

const stop=()=>{throw Object.assign(Error('PUBLIC_READBACK_STAGE_UNVERIFIED'),{code:'PUBLIC_READBACK_STAGE_UNVERIFIED'});};
function stageIdentity(env,issueNumber){
 const runId=env?.GITHUB_RUN_ID,attempt=env?.GITHUB_RUN_ATTEMPT;
 if(typeof runId!=='string'||!/^[1-9]\d{0,17}$/.test(runId)||typeof attempt!=='string'||!/^[1-9]\d{0,4}$/.test(attempt)||!Number.isSafeInteger(issueNumber)||issueNumber<1)stop();
 return {issueNumber,runId,attempt};
}
function stageDirectory(env){
 const dir=env?.RUNNER_TEMP;
 if(typeof dir!=='string'||!path.isAbsolute(dir)||path.normalize(dir)!==dir||dir.startsWith('\\\\')||dir===path.parse(dir).root)stop();
 const stat=fs.lstatSync(dir);
 if(!stat.isDirectory()||stat.isSymbolicLink()||path.relative(fs.realpathSync(dir),dir)!=='')stop();
 return dir;
}
export function publicReadbackStageFile(env,issueNumber){
 const {runId,attempt}=stageIdentity(env,issueNumber);
 return path.join(stageDirectory(env),'zgmini-public-readback-'+issueNumber+'-'+runId+'-'+attempt+'.json');
}
function exactKeys(value,keys){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
}
function verifyStage(stage,{env,issueNumber,request}){
 const identity=stageIdentity(env,issueNumber),scope=bindPublicReadbackScope(request,env.GITHUB_SHA);
 if(!scope||!exactKeys(stage,['schema','requestId','issueNumber','runId','attempt','scope','base64'])||
 stage.schema!=='ZGMINI_PUBLIC_READBACK_STAGE_V2'||stage.requestId!==request.requestId||
 Object.keys(identity).some(k=>identity[k]!==stage[k])||!exactKeys(stage.scope,Object.keys(scope))||
 Object.keys(scope).some(k=>scope[k]!==stage.scope[k])||typeof stage.base64!=='string'||stage.base64.length>21848)stop();
 const bytes=Buffer.from(stage.base64,'base64');
 if(bytes.toString('base64')!==stage.base64)stop();
 const checked=validatePublicReadbackSpec(bytes,scope.specSha256);
 if(!checked.ok||checked.spec.target!==scope.target)stop();
 return stage;
}
export function writePublicReadbackStage({env,issueNumber,request,stage}){
 try{
  verifyStage(stage,{env,issueNumber,request});
  const file=publicReadbackStageFile(env,issueNumber);
  try{fs.lstatSync(file+'.consumed');stop();}catch(error){if(error.code!=='ENOENT')throw error;}
  fs.writeFileSync(file,JSON.stringify(stage),{flag:'wx',mode:0o600});
 }catch{stop();}
}
export function readPublicReadbackStage({env,issueNumber,request}){
 try{
  const file=publicReadbackStageFile(env,issueNumber),before=fs.lstatSync(file);
  const valid=s=>s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size>0&&s.size<=32768;
  if(!valid(before))stop();
  const fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW??0));
  let stage;
  try{
   const opened=fs.fstatSync(fd);
   if(!valid(opened)||opened.dev!==before.dev||opened.ino!==before.ino||opened.size!==before.size)stop();
   const bytes=Buffer.alloc(opened.size+1),count=fs.readSync(fd,bytes,0,bytes.length,0),after=fs.fstatSync(fd);
   if(count!==opened.size||!valid(after)||after.size!==opened.size||after.mtimeMs!==opened.mtimeMs||after.ctimeMs!==opened.ctimeMs)stop();
   const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,count));
   stage=JSON.parse(raw);
   if(JSON.stringify(stage)!==raw)stop();
   verifyStage(stage,{env,issueNumber,request});
   const current=fs.lstatSync(file);
   if(!valid(current)||current.dev!==opened.dev||current.ino!==opened.ino||current.size!==opened.size||current.mtimeMs!==opened.mtimeMs||current.ctimeMs!==opened.ctimeMs)stop();
  }finally{fs.closeSync(fd);}
  // Exclusive claim persists for this run; never remove it or retry automatically.
  fs.writeFileSync(file+'.consumed','CONSUMED',{flag:'wx',mode:0o600});
  fs.unlinkSync(file);
  return stage;
 }catch{stop();}
}
