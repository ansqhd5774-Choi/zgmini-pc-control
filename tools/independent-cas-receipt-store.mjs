import fs from 'node:fs';
import path from 'node:path';
import {makeIndependentCasReceipt,classifyIndependentCasReceipt} from './independent-cas-watchdog-adapter.mjs';
const safeCode=v=>typeof v==='string'&&/^[A-Z0-9_]{1,80}$/.test(v);
const safeRequestId=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export function ensureTrustedIndependentCasDirectory(dir,trustedRoot=dir,io=fs){
 if(typeof dir!=='string'||typeof trustedRoot!=='string'||!path.isAbsolute(dir)||!path.isAbsolute(trustedRoot))throw Error('RECEIPT_PATH_INVALID');
 const resolved=path.resolve(dir),root=path.resolve(trustedRoot),relative=path.relative(root,resolved);
 if(path.isAbsolute(relative)||relative==='..'||relative.startsWith('..'+path.sep))throw Error('RECEIPT_PATH_OUTSIDE_TRUSTED_ROOT');
 let rootStat=io.lstatSync(root);
 if(!rootStat.isDirectory()||rootStat.isSymbolicLink())throw Error('RECEIPT_DIRECTORY_UNTRUSTED');
 const parts=relative?relative.split(path.sep).filter(Boolean):[];
 let cursor=root;
 for(const part of parts){
  cursor=path.join(cursor,part);
  let st;
  try{st=io.lstatSync(cursor);}
  catch(error){
   if(error?.code!=='ENOENT')throw error;
   io.mkdirSync(cursor);
   st=io.lstatSync(cursor);
  }
  if(!st.isDirectory()||st.isSymbolicLink())throw Error('RECEIPT_DIRECTORY_UNTRUSTED');
 }
 return resolved;
}
function trustedDirectory(io,dir,trustedRoot=dir){
 if(typeof dir!=='string'||typeof trustedRoot!=='string'||!path.isAbsolute(dir)||!path.isAbsolute(trustedRoot))
  throw Error('RECEIPT_PATH_INVALID');
 const resolved=path.resolve(dir),root=path.resolve(trustedRoot),relative=path.relative(root,resolved);
 if(path.isAbsolute(relative)||relative==='..'||relative.startsWith('..'+path.sep))
  throw Error('RECEIPT_PATH_OUTSIDE_TRUSTED_ROOT');
 let cursor=root;
 const parts=relative?relative.split(path.sep).filter(Boolean):[];
 for(let i=-1;i<parts.length;i++){
  if(i>=0)cursor=path.join(cursor,parts[i]);
  const st=io.lstatSync(cursor);
  if(!st.isDirectory()||st.isSymbolicLink())throw Error('RECEIPT_DIRECTORY_UNTRUSTED');
 }
 return resolved;
}
function readReceipt(io,file){
 const st=io.lstatSync(file);
 if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>4096)throw Object.assign(Error('RECEIPT_FILE_UNTRUSTED'),{code:'RECEIPT_FILE_UNTRUSTED'});
 return JSON.parse(io.readFileSync(file,'utf8'));
}
function reconcileTerminal({io,directory,trustedRoot,request,issueNumber}){
 const file=path.join(directory,request.requestId+'.result.json');
 try{
  trustedDirectory(io,directory,trustedRoot);
  const receipt=readReceipt(io,file);
  const classified=classifyIndependentCasReceipt({receipt,request,issueNumber});
  if(classified.status!=='EXISTING'||!safeCode(receipt.code)||
     typeof receipt.at!=='string'||!Number.isFinite(Date.parse(receipt.at)))
   return {status:'BLOCKED',code:'TERMINAL_RECEIPT_INVALID',executionAuthorized:false};
  return {...classified,receipt,executionAuthorized:false};
 }catch(e){
  if(e?.code==='ENOENT')return null;
  return {status:'BLOCKED',code:'TERMINAL_RECEIPT_UNTRUSTED',executionAuthorized:false};
 }
}
export function claimIndependentCasReceipt({directory,trustedRoot=directory,request,issueNumber,at,io=fs}={}){
 try{
  if(!directory||!path.isAbsolute(directory)||!safeRequestId(request?.requestId))return {status:'BLOCKED',code:'RECEIPT_PATH_INVALID',executionAuthorized:false};
  trustedDirectory(io,directory,trustedRoot);
  const terminal=reconcileTerminal({io,directory,trustedRoot,request,issueNumber});
  if(terminal)return terminal;
  const receipt=makeIndependentCasReceipt({request,issueNumber,status:'RUNNING',code:'REQUEST_CLAIMED',at});
  if(!receipt)return {status:'BLOCKED',code:'RECEIPT_INPUT_INVALID',executionAuthorized:false};
  const file=path.join(directory,request.requestId+'.json');
  trustedDirectory(io,directory,trustedRoot);
  const bytes=Buffer.from(JSON.stringify(receipt)+'\n','utf8');
  let fd;
  try{
   fd=io.openSync(file,'wx',0o600);io.writeFileSync(fd,bytes);io.fsyncSync(fd);
   io.closeSync(fd);fd=undefined;
   if(process.platform!=='win32'){
    const dirfd=io.openSync(directory,'r');try{io.fsyncSync(dirfd);}finally{io.closeSync(dirfd);}
   }
   return {status:'CLAIMED',receipt,executionAuthorized:false};
  }catch(e){
   if(fd!==undefined)try{io.closeSync(fd);}catch{}
   if(e?.code!=='EEXIST')throw e;
   trustedDirectory(io,directory,trustedRoot);
   const existing=readReceipt(io,file);
   const classified=classifyIndependentCasReceipt({receipt:existing,request,issueNumber});
   return {...classified,receipt:existing,executionAuthorized:false};
  }
 }catch(e){return e?.code==='RECEIPT_FILE_UNTRUSTED'?{status:'BLOCKED',code:'RECEIPT_FILE_UNTRUSTED',executionAuthorized:false}:{status:'UNKNOWN',code:'RECEIPT_STORAGE_UNAVAILABLE',executionAuthorized:false};}
}
export function finalizeIndependentCasReceipt({directory,trustedRoot=directory,request,issueNumber,status,code,at,io=fs}={}){
 try{
  if(!directory||!path.isAbsolute(directory)||!safeRequestId(request?.requestId)||!['PASS','UNKNOWN','BLOCKED'].includes(status)||!safeCode(code))
   return {status:'BLOCKED',code:'RECEIPT_FINALIZE_INPUT_INVALID',executionAuthorized:false};
  trustedDirectory(io,directory,trustedRoot);
  const running=path.join(directory,request.requestId+'.json');
  trustedDirectory(io,directory,trustedRoot);
  const existing=readReceipt(io,running);
  if(existing.schema!=='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'||existing.requestId!==request.requestId||
     existing.issueNumber!==issueNumber||existing.status!=='RUNNING'||existing.executionAuthorized!==false)
   return {status:'BLOCKED',code:'RECEIPT_FINALIZE_IDENTITY_MISMATCH',executionAuthorized:false};
  const next=makeIndependentCasReceipt({request,issueNumber,status,code,at});
  const terminal=path.join(directory,request.requestId+'.result.json');
  trustedDirectory(io,directory,trustedRoot);
  let fd;
  try{
   fd=io.openSync(terminal,'wx',0o600);io.writeFileSync(fd,JSON.stringify(next)+'\n');io.fsyncSync(fd);
   io.closeSync(fd);fd=undefined;
   if(process.platform!=='win32'){
    const dirfd=io.openSync(directory,'r');try{io.fsyncSync(dirfd);}finally{io.closeSync(dirfd);}
   }
   return {status:'FINALIZED',receipt:next,executionAuthorized:false};
  }catch(e){
   if(fd!==undefined)try{io.closeSync(fd);}catch{}
   if(e?.code==='EEXIST'){
    trustedDirectory(io,directory,trustedRoot);
    const old=readReceipt(io,terminal),classified=classifyIndependentCasReceipt({receipt:old,request,issueNumber});
    if(classified.status==='EXISTING'&&safeCode(old.code)&&typeof old.at==='string'&&Number.isFinite(Date.parse(old.at)))
     return {status:'EXISTING',receipt:old,executionAuthorized:false};
   }
   return {status:'UNKNOWN',code:'RECEIPT_FINALIZE_UNCERTAIN',executionAuthorized:false};
  }
 }catch(e){return e?.code==='RECEIPT_FILE_UNTRUSTED'?{status:'BLOCKED',code:'RECEIPT_FILE_UNTRUSTED',executionAuthorized:false}:{status:'UNKNOWN',code:'RECEIPT_FINALIZE_UNCERTAIN',executionAuthorized:false};}
}
