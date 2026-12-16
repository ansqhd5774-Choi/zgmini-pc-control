// Fixed #7735, original #7726 backlog byte proof. Read-only and no arbitrary paths.
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from '../controller/fixed-readonly-bytes.mjs';
const ID='pc-update-77160000-0000-4000-8000-202612160001';
const ROOT='E:\\ZGmini\\automation\\pc-maintenance';
const FILE=path.win32.join(ROOT,'backlog',ID+'.json');
const REPLAY_STATUS=new Set(['DONE','SKIPPED_RESULT_PRESENT','REJECTED_INVALID_ORIGINAL']);
const error=(code)=>Object.freeze({schema:'ZGMINI_7735_BACKLOG_BYTE_A_V1',
 status:'UNVERIFIED',code,backlogSha256:null,closedWindows:null,
 replayCount:null,archiveAuthorized:false,executionAuthorized:false,operationalWrites:0});
export function project7735BacklogBytes(raw){
 if(!Buffer.isBuffer(raw)||raw.length<2||raw.length>131072)
  return error('BACKLOG_BYTES_NOT_VERIFIED');
 let j;
 try{j=JSON.parse(raw.toString('utf8'));}catch{return error('BACKLOG_JSON_NOT_VERIFIED');}
 if(j?.schema!=='ZGMINI_PC_BACKLOG_V1'||j.requestId!==ID||
  !Array.isArray(j.windows)||j.windows.length<1||j.windows.length>8||
  !j.windows.every(w=>{
   const a=Date.parse(w?.pausedAt??''),b=Date.parse(w?.resumedAt??'');
   return Number.isFinite(a)&&Number.isFinite(b)&&b>=a;
  })||j.resumedAt==null||!Number.isFinite(Date.parse(j.resumedAt))||
  !j.replays||typeof j.replays!=='object'||Array.isArray(j.replays)||
  Object.keys(j.replays).length>1000||
  !Object.values(j.replays).every(x=>x&&REPLAY_STATUS.has(x.status)))
  return error('BACKLOG_CLOSED_LINEAGE_NOT_VERIFIED');
 const sha=createHash('sha256').update(raw).digest('hex');
 return Object.freeze({schema:'ZGMINI_7735_BACKLOG_BYTE_A_V1',
  status:'OBSERVED',code:'ORIGINAL_CLOSED_BACKLOG_SHA256_VERIFIED',
  backlogSha256:sha,closedWindows:j.windows.length,
  replayCount:Object.keys(j.replays).length,
  archiveAuthorized:false,executionAuthorized:false,operationalWrites:0});
}
export function inspect7735BacklogBytesReadonly({read=readFixedReadonlyBytes}={}){
 try{
  const result=read(FILE,{verifiedRoot:ROOT,minBytes:2,maxBytes:131072});
  return result?.ok===true?project7735BacklogBytes(result.bytes):
   error('BACKLOG_FIXED_FILE_UNVERIFIED');
 }catch{return error('BACKLOG_FIXED_FILE_UNVERIFIED');}
}
