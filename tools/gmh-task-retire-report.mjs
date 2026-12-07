#!/usr/bin/env node
// Publish only the fixed GMH task's redacted disable/readback receipt.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {OPERATION,REQUEST_SCHEMA,TASK,PINS} from './gmh-task-retire-once.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control',OWNER='ansqhd5774-Choi';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SHA40=/^[a-f0-9]{40}$/i,SHA64=/^[a-f0-9]{64}$/i,RUN=/^\d{1,18}$/;
const MANIFEST=/^approvals\/gmh-task-retire\/[a-z0-9-]{6,80}\.json$/;
const CODE=/^(?:GMH_RETIRE_[A-Z0-9_]{3,100}|GMH_EXACT_TASK_DISABLED_READBACK_VERIFIED)$/;
const need=(v,c)=>{if(!v)throw Object.assign(Error(c),{code:c});};
const exact=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const REQUEST_KEYS=['schema','requestId','chatId','operation','controlRepository','approvalManifestPath','approvalManifestSha256'];
function verifyEvent(event,env){
 need(env?.GITHUB_REPOSITORY===REPO&&env.GITHUB_EVENT_NAME==='issues'&&
  env.GITHUB_EVENT_ACTION==='opened'&&env.GITHUB_RUN_ATTEMPT==='1'&&
  env.GITHUB_ACTOR===OWNER&&RUN.test(env.GITHUB_RUN_ID??'')&&SHA40.test(env.GITHUB_SHA??'')&&SHA40.test(env.ZGMINI_CONTROL_SHA??env.GITHUB_SHA)&&
  event?.repository?.full_name===REPO&&event.repository.id===1442936296&&event.repository.private===false&&
  event.repository.owner?.id===327938088&&event.sender?.login===OWNER&&event.sender?.id===327938088&&
  event.issue?.user?.login===OWNER&&event.issue?.user?.id===327938088&&
  event.issue?.title===OPERATION&&!event.issue.pull_request&&
  event.issue.labels?.some(x=>x.name==='pc-writer-b-install')&&
  Number.isSafeInteger(event.issue.number)&&event.issue.number>0,
  'GMH_RETIRE_REPORT_EVENT_STOP');
 let request;try{request=JSON.parse(event.issue.body)}catch{need(false,'GMH_RETIRE_REPORT_REQUEST_JSON_STOP')}
 need(exact(request,REQUEST_KEYS)&&request.schema===REQUEST_SCHEMA&&
  request.operation===OPERATION&&request.controlRepository===REPO&&
  UUID.test(request.requestId??'')&&UUID.test(request.chatId??'')&&
  MANIFEST.test(request.approvalManifestPath??'')&&SHA64.test(request.approvalManifestSha256??''),
  'GMH_RETIRE_REPORT_REQUEST_STOP');
 return request;
}
export function sanitizeGmhRetireResult(raw,request,env){
 const controlSha=env?.ZGMINI_CONTROL_SHA??env?.GITHUB_SHA;
 const base={schema:'ZGMINI_GMH_TASK_RETIRE_RECEIPT_V1',requestId:request.requestId,
  task:TASK,controlSha,status:'STATE_UNKNOWN',code:'GMH_RETIRE_RESULT_UNVERIFIED_STOP',
  taskDisabled:null,taskChanges:null,protectedTaskUnchanged:null,
  providerCalls:null,sourceWrites:null,sqliteWrites:null,d1Writes:null,
  noFutureHttpGuaranteed:false,runId:RUN.test(env?.GITHUB_RUN_ID??'')?env.GITHUB_RUN_ID:null,
  retry:'NO_REPLAY'};
 if(!raw||typeof raw!=='object'||!CODE.test(raw.code??'')||
  raw.requestId!==request.requestId||raw.controlSha!==controlSha||
  raw.providerCalls!==0||raw.sourceWrites!==0||raw.sqliteWrites!==0||raw.d1Writes!==0||
  raw.noFutureHttpGuaranteed!==false)return base;
 const common={code:raw.code,providerCalls:0,sourceWrites:0,sqliteWrites:0,d1Writes:0};
 if(raw.status==='PASS'&&raw.code==='GMH_EXACT_TASK_DISABLED_READBACK_VERIFIED'&&
  raw.taskDisabled===true&&raw.taskChanges===1&&raw.protectedTaskUnchanged===true&&
  raw.runningInstancesBefore===0&&raw.sourceProcessesBefore===0&&
  raw.beforeXmlSha256===PINS.xml&&raw.actionSha256===PINS.action&&
  SHA64.test(raw.afterXmlSha256??'')&&
  SHA64.test(raw.protectedTaskXmlSha256??'')&&
  raw.protectedMarketParquetTaskXmlSha256===PINS.protectedSchtasksXml&&
  SHA64.test(raw.otherTaskDefinitionsSha256??''))
  return {...base,...common,status:'PASS',taskDisabled:true,taskChanges:1,
   protectedTaskUnchanged:true,runningInstancesBefore:0,sourceProcessesBefore:0,
   beforeXmlSha256:raw.beforeXmlSha256,afterXmlSha256:raw.afterXmlSha256,
   actionSha256:raw.actionSha256,protectedTaskXmlSha256:raw.protectedTaskXmlSha256,
   protectedMarketParquetTaskXmlSha256:raw.protectedMarketParquetTaskXmlSha256,
   otherTaskDefinitionsSha256:raw.otherTaskDefinitionsSha256};
 if(raw.status==='PREFLIGHT_STOP'&&raw.taskDisabled===false&&raw.taskChanges===0&&raw.disableAttempted!==true)
  return {...base,...common,status:'PREFLIGHT_STOP',taskDisabled:false,taskChanges:0};
 if(raw.status==='STATE_UNKNOWN'&&raw.disableAttempted===true){
  if(raw.code==='GMH_RETIRE_LOCK_RELEASE_UNVERIFIED'&&raw.taskDisabled===true&&
   raw.taskChanges===1&&raw.protectedTaskUnchanged===true&&raw.lockReleased===false&&
   raw.beforeXmlSha256===PINS.xml&&raw.actionSha256===PINS.action&&
   SHA64.test(raw.afterXmlSha256??'')&&SHA64.test(raw.protectedTaskXmlSha256??'')&&
   raw.protectedMarketParquetTaskXmlSha256===PINS.protectedSchtasksXml&&
   SHA64.test(raw.otherTaskDefinitionsSha256??''))
   return {...base,...common,status:'STATE_UNKNOWN',taskDisabled:true,taskChanges:1,
    protectedTaskUnchanged:true,disableAttempted:true,lockReleased:false,
    beforeXmlSha256:raw.beforeXmlSha256,afterXmlSha256:raw.afterXmlSha256,
    actionSha256:raw.actionSha256,protectedTaskXmlSha256:raw.protectedTaskXmlSha256,
    protectedMarketParquetTaskXmlSha256:raw.protectedMarketParquetTaskXmlSha256,
    otherTaskDefinitionsSha256:raw.otherTaskDefinitionsSha256};
  return {...base,...common,status:'STATE_UNKNOWN',taskDisabled:null,
   taskChanges:null,disableAttempted:true,lockReleased:null};
 }
 return base;
}
function asText(v){return Object.entries(v).map(([k,x])=>k+'='+String(x)).join('\n')+'\n';}
async function readback(fetchApi,url,headers,bytes){
 try{const r=await fetchApi(url+'?ref=main',{method:'GET',headers,redirect:'error'});if(r.status!==200)return false;
  const v=await r.json();return v?.encoding==='base64'&&typeof v.content==='string'&&
   Buffer.from(v.content.replace(/\s/g,''),'base64').equals(Buffer.from(bytes));
 }catch{return false;}
}
export function parseGmhRetireResult(raw){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>8192)return null;
 try{return JSON.parse(raw);}catch{}
 // Compatibility only for the exact historical terminal suffix defect.
 if(raw.endsWith('\\n'))try{return JSON.parse(raw.slice(0,-2));}catch{}
 return null;
}
export async function publishGmhRetireReceipt({event,env,raw,fetchApi=fetch}={}){
 const request=verifyEvent(event,env);
 need(typeof env.GITHUB_TOKEN==='string'&&env.GITHUB_TOKEN.length>=20,'GMH_RETIRE_REPORT_TOKEN_STOP');
 const parsed=parseGmhRetireResult(raw);
 const out=sanitizeGmhRetireResult(parsed,request,env);
 const headers={accept:'application/vnd.github+json',authorization:'Bearer '+env.GITHUB_TOKEN,
  'x-github-api-version':'2022-11-28','content-type':'application/json','user-agent':'zgmini-gmh-retire'};
 let created=0,verified=0;
 for(const [ext,body] of [['json',JSON.stringify(out,null,2)+'\n'],['txt',asText(out)]]){
  const url='https://api.github.com/repos/'+REPO+'/contents/results/gmh-task-retire-'+request.requestId+'.'+ext;
  try{const r=await fetchApi(url,{method:'PUT',headers,redirect:'error',
   body:JSON.stringify({message:'evidence: exact GMH replacement task retirement',content:Buffer.from(body).toString('base64')})});
   if(r.status===201)created++;
  }catch{}
  if(await readback(fetchApi,url,headers,body))verified++;
 }
 const status=verified===2?out.status:'STATE_UNKNOWN';
 const comment='<!-- gmh-exact-task-retire:'+request.requestId+' -->\n'+
  'GMH replacement retirement: '+status+' / '+out.code+
  '; task='+TASK+'; JSON/TXT readback '+verified+'/2; created '+created+
  '/2; run '+out.runId+'; authorized scope: one scheduled task only; '+
  (verified===2&&out.protectedTaskUnchanged===true?'protected task unchanged verified; ':'protected task state unverified; ')+
  (verified===2&&[out.providerCalls,out.sourceWrites,out.sqliteWrites,out.d1Writes].every(v=>v===0)?'reported provider calls and source/SQLite/D1 writes: zero; ':'provider calls and source/SQLite/D1 writes unverified; ')+
  'no automatic replay.\n';
 const posted=await fetchApi('https://api.github.com/repos/'+REPO+'/issues/'+event.issue.number+'/comments',
  {method:'POST',headers,redirect:'error',body:JSON.stringify({body:comment})});
 need(posted.status===201,'GMH_RETIRE_REPORT_COMMENT_STOP');
 return {status,created,verified};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const env=process.env,event=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
  let raw='{}';try{raw=fs.readFileSync(path.join(env.RUNNER_TEMP,'gmh-task-retire-result.json'),'utf8')}catch{}
  const result=await publishGmhRetireReceipt({event,env,raw});
  process.stdout.write('GMH_RETIRE_REPORT '+result.status+' '+result.verified+'/2\n');
 }catch{process.stderr.write('GMH_RETIRE_REPORT_STATE_UNKNOWN_NO_REPLAY\n');process.exitCode=1;}
}
