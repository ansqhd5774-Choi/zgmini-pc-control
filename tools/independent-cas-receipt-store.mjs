import fs from 'node:fs';
import path from 'node:path';
import {makeIndependentCasReceipt,classifyIndependentCasReceipt} from './independent-cas-watchdog-adapter.mjs';
const safeCode=v=>typeof v==='string'&&/^[A-Z0-9_]{1,80}$/.test(v);
const safeRequestId=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
function trustedDirectory(io,dir){
 const st=io.lstatSync(dir);
 if(!st.isDirectory()||st.isSymbolicLink())throw Error('RECEIPT_DIRECTORY_UNTRUSTED');
}
export function claimIndependentCasReceipt({directory,request,issueNumber,at,io=fs}={}){
 try{
  if(!directory||!path.isAbsolute(directory)||!safeRequestId(request?.requestId))return {status:'BLOCKED',code:'RECEIPT_PATH_INVALID',executionAuthorized:false};
  trustedDirectory(io,directory);
  const receipt=makeIndependentCasReceipt({request,issueNumber,status:'RUNNING',code:'REQUEST_CLAIMED',at});
  if(!receipt)return {status:'BLOCKED',code:'RECEIPT_INPUT_INVALID',executionAuthorized:false};
  const file=path.join(directory,request.requestId+'.json');
  const bytes=Buffer.from(JSON.stringify(receipt)+'\n','utf8');
  let fd;
  try{
   fd=io.openSync(file,'wx',0o600);
   io.writeFileSync(fd,bytes);
   io.fsyncSync(fd);
   io.closeSync(fd);fd=undefined;
   if(process.platform!=='win32'){
    const dirfd=io.openSync(directory,'r');
    try{io.fsyncSync(dirfd);}finally{io.closeSync(dirfd);}
   }
   return {status:'CLAIMED',receipt,executionAuthorized:false};
  }catch(e){
   if(fd!==undefined)try{io.closeSync(fd);}catch{}
   if(e?.code!=='EEXIST')throw e;
   const st=io.lstatSync(file);
   if(!st.isFile()||st.isSymbolicLink()||st.size>4096) return {status:'BLOCKED',code:'RECEIPT_FILE_UNTRUSTED',executionAuthorized:false};
   const existing=JSON.parse(io.readFileSync(file,'utf8'));
   const classified=classifyIndependentCasReceipt({receipt:existing,request,issueNumber});
   return {...classified,receipt:existing,executionAuthorized:false};
  }
 }catch{return {status:'UNKNOWN',code:'RECEIPT_STORAGE_UNAVAILABLE',executionAuthorized:false};}
}
export function finalizeIndependentCasReceipt({directory,request,issueNumber,status,code,at,io=fs}={}){
 try{
  if(!directory||!path.isAbsolute(directory)||!safeRequestId(request?.requestId)||!['PASS','UNKNOWN','BLOCKED'].includes(status)||!safeCode(code))
   return {status:'BLOCKED',code:'RECEIPT_FINALIZE_INPUT_INVALID',executionAuthorized:false};
  trustedDirectory(io,directory);
  const running=path.join(directory,request.requestId+'.json'),st=io.lstatSync(running);
  if(!st.isFile()||st.isSymbolicLink()||st.size>4096)return {status:'BLOCKED',code:'RECEIPT_FILE_UNTRUSTED',executionAuthorized:false};
  const existing=JSON.parse(io.readFileSync(running,'utf8'));
  if(existing.schema!=='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'||existing.requestId!==request.requestId||
     existing.issueNumber!==issueNumber||existing.status!=='RUNNING'||existing.executionAuthorized!==false)
   return {status:'BLOCKED',code:'RECEIPT_FINALIZE_IDENTITY_MISMATCH',executionAuthorized:false};
  const next=makeIndependentCasReceipt({request,issueNumber,status,code,at});
  const terminal=path.join(directory,request.requestId+'.result.json');
  let fd;
  try{
   fd=io.openSync(terminal,'wx',0o600);io.writeFileSync(fd,JSON.stringify(next)+'\n');io.fsyncSync(fd);io.closeSync(fd);fd=undefined;
   if(process.platform!=='win32'){
    const dirfd=io.openSync(directory,'r');try{io.fsyncSync(dirfd);}finally{io.closeSync(dirfd);}
   }
   return {status:'FINALIZED',receipt:next,executionAuthorized:false};
  }catch(e){
   if(fd!==undefined)try{io.closeSync(fd);}catch{}
   if(e?.code==='EEXIST'){
    const old=JSON.parse(io.readFileSync(terminal,'utf8'));
    if(old.requestId===request.requestId&&old.issueNumber===issueNumber&&old.executionAuthorized===false)
     return {status:'EXISTING',receipt:old,executionAuthorized:false};
   }
   return {status:'UNKNOWN',code:'RECEIPT_FINALIZE_UNCERTAIN',executionAuthorized:false};
  }
 }catch{return {status:'UNKNOWN',code:'RECEIPT_FINALIZE_UNCERTAIN',executionAuthorized:false};}
}
