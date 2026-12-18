import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {makeIndependentCasReceipt,classifyIndependentCasReceipt} from './independent-cas-watchdog-adapter.mjs';
import {validWriterObservation,validWriterBundleRefreshObservation} from './independent-cas-writer-observation.mjs';
import {validControllerBObservation} from './independent-controller-b-observation.mjs';
const validObservation=o=>validWriterObservation(o)||validWriterBundleRefreshObservation(o)||validControllerBObservation(o);
const safeCode=v=>typeof v==='string'&&/^[A-Z0-9_]{1,80}$/.test(v);
const safeRequestId=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export function recordIndependentIncident({plan,directory,trustedRoot=directory,io=fs}={}){
 if(plan?.incidentKey===null)return {status:'NONE'};
 if(plan?.schema!=='ZGMINI_INDEPENDENT_RECOVERY_PLAN_V1'||plan.executionAuthorized!==false||
  plan.maxAutomaticDispatches!==0||plan.automaticRetries!==0||
  !/^[a-f0-9]{64}$/.test(plan.incidentKey??'')||
  !['REUSE_TERMINAL_REPORT_ONLY','RECONCILE_RUNNING_NO_REEXECUTE','REVIEW_EXACT_TRANSITION_NO_APPLY','RECONCILE_OUTCOME_NO_NEW_REQUEST'].includes(plan.action))return {status:'UNVERIFIED'};
 try{
  const dir=ensureTrustedIndependentCasDirectory(path.join(directory,'incidents'),trustedRoot,io);
  const file=path.join(dir,plan.incidentKey+'.json');
  const record={schema:'ZGMINI_INDEPENDENT_INCIDENT_V1',incidentKey:plan.incidentKey,action:plan.action,executionAuthorized:false};
  let fd;
  try{fd=io.openSync(file,'wx',0o600);io.writeFileSync(fd,JSON.stringify(record)+'\n');io.fsyncSync(fd);io.closeSync(fd);fd=undefined;return {status:'RECORDED',incidentKey:plan.incidentKey};}
  catch(e){if(fd!==undefined)try{io.closeSync(fd);}catch{}if(e?.code!=='EEXIST')throw e;
   const existing=readReceipt(io,file,dir,trustedRoot);
   if(JSON.stringify(existing)!==JSON.stringify(record))throw Error('INCIDENT_RECORD_MISMATCH');
   return {status:'EXISTING',incidentKey:plan.incidentKey};}
 }catch{return {status:'UNVERIFIED'};}
}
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
function readReceipt(io,file,directory,trustedRoot,withDigest=false){
 // Revalidate the complete trusted parent chain both before and after the read.
 // A leaf lstat alone does not bind a receipt to the configured trusted root.
 trustedDirectory(io,directory,trustedRoot);
 const before=io.lstatSync(file);
 if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||
    before.size<1||before.size>4096)
  throw Object.assign(Error('RECEIPT_FILE_UNTRUSTED'),{code:'RECEIPT_FILE_UNTRUSTED'});
 const bytes=io.readFileSync(file);
 const after=io.lstatSync(file);
 trustedDirectory(io,directory,trustedRoot);
 if(!Buffer.isBuffer(bytes)||bytes.length!==before.size||
    after.size!==before.size||after.mtimeMs!==before.mtimeMs||
    after.ctimeMs!==before.ctimeMs||after.ino!==before.ino||
    after.dev!==before.dev||after.nlink!==1)
  throw Object.assign(Error('RECEIPT_FILE_UNTRUSTED'),{code:'RECEIPT_FILE_UNTRUSTED'});
 try{const receipt=JSON.parse(bytes.toString('utf8'));return withDigest?{receipt,receiptSha256:createHash('sha256').update(bytes).digest('hex')}:receipt;}
 catch{throw Object.assign(Error('RECEIPT_FILE_UNTRUSTED'),{code:'RECEIPT_FILE_UNTRUSTED'});}
}
function validReceiptShape(receipt){
 const keys=['schema','requestId','issueNumber','status','code','at','executionAuthorized'];
 return receipt!==null&&typeof receipt==='object'&&!Array.isArray(receipt)&&
  keys.every(key=>Object.hasOwn(receipt,key))&&
  (Object.keys(receipt).length===keys.length||
   (Object.keys(receipt).length===keys.length+1&&receipt.status!=='RUNNING'&&validObservation(receipt.observation)));
}
function validRunningClaim(receipt,request,issueNumber){
 return validReceiptShape(receipt)&&receipt.schema==='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'&&
  receipt.requestId===request?.requestId&&receipt.issueNumber===issueNumber&&
  receipt.status==='RUNNING'&&receipt.code==='REQUEST_CLAIMED'&&
  receipt.executionAuthorized===false&&typeof receipt.at==='string'&&
  Number.isFinite(Date.parse(receipt.at));
}
function reconcileTerminal({io,directory,trustedRoot,request,issueNumber,withDigest=false}){
 const file=path.join(directory,request.requestId+'.result.json');
 try{
  trustedDirectory(io,directory,trustedRoot);
  const read=readReceipt(io,file,directory,trustedRoot,withDigest);
  const receipt=withDigest?read.receipt:read;
  const classified=classifyIndependentCasReceipt({receipt,request,issueNumber});
  if(!validReceiptShape(receipt)||classified.status!=='EXISTING'||!safeCode(receipt.code)||
     typeof receipt.at!=='string'||!Number.isFinite(Date.parse(receipt.at)))
   return {status:'BLOCKED',code:'TERMINAL_RECEIPT_INVALID',executionAuthorized:false};
  return {...classified,receipt,...(withDigest?{receiptSha256:read.receiptSha256}:{}),executionAuthorized:false};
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
   // A terminal result may be committed after the first reconciliation but
   // before this exclusive-claim collision. Reconcile again before treating
   // the surviving RUNNING claim as interrupted.
   const terminalAfterCollision=reconcileTerminal({io,directory,trustedRoot,request,issueNumber});
   if(terminalAfterCollision)return terminalAfterCollision;
   const existing=readReceipt(io,file,directory,trustedRoot);
   if(!validRunningClaim(existing,request,issueNumber))
    return {status:'BLOCKED',code:'RUNNING_RECEIPT_INVALID',executionAuthorized:false};
   const classified=classifyIndependentCasReceipt({receipt:existing,request,issueNumber});
   return {...classified,receipt:existing,executionAuthorized:false};
  }
 }catch(e){return e?.code==='RECEIPT_FILE_UNTRUSTED'?{status:'BLOCKED',code:'RECEIPT_FILE_UNTRUSTED',executionAuthorized:false}:{status:'UNKNOWN',code:'RECEIPT_STORAGE_UNAVAILABLE',executionAuthorized:false};}
}
export function finalizeIndependentCasReceipt({directory,trustedRoot=directory,request,issueNumber,status,code,at,observation,io=fs}={}){
 try{
  if(!directory||!path.isAbsolute(directory)||!safeRequestId(request?.requestId)||!['PASS','UNKNOWN','BLOCKED'].includes(status)||!safeCode(code))
   return {status:'BLOCKED',code:'RECEIPT_FINALIZE_INPUT_INVALID',executionAuthorized:false};
  trustedDirectory(io,directory,trustedRoot);
  const running=path.join(directory,request.requestId+'.json');
  trustedDirectory(io,directory,trustedRoot);
  const existing=readReceipt(io,running,directory,trustedRoot);
  if(!validRunningClaim(existing,request,issueNumber))
   return {status:'BLOCKED',code:'RECEIPT_FINALIZE_IDENTITY_MISMATCH',executionAuthorized:false};
  const next=makeIndependentCasReceipt({request,issueNumber,status,code,at,observation});
  if(!next)return {status:'BLOCKED',code:'RECEIPT_FINALIZE_INPUT_INVALID',executionAuthorized:false};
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
    const old=readReceipt(io,terminal,directory,trustedRoot),classified=classifyIndependentCasReceipt({receipt:old,request,issueNumber});
    if(classified.status==='EXISTING'&&safeCode(old.code)&&typeof old.at==='string'&&Number.isFinite(Date.parse(old.at)))
     return {status:'EXISTING',receipt:old,executionAuthorized:false};
   }
   return {status:'UNKNOWN',code:'RECEIPT_FINALIZE_UNCERTAIN',executionAuthorized:false};
  }
 }catch(e){return e?.code==='RECEIPT_FILE_UNTRUSTED'?{status:'BLOCKED',code:'RECEIPT_FILE_UNTRUSTED',executionAuthorized:false}:{status:'UNKNOWN',code:'RECEIPT_FINALIZE_UNCERTAIN',executionAuthorized:false};}
}

// Read only: the existing protected owner must authenticate the directory
// and original request. Never claim, finalize, create or publish.
export function readIndependentCasTerminalReadonly({directory,trustedRoot,request,issueNumber,verifyTrustedPath,io=fs}={}){
 const fail=(status,code)=>({status,code,executionAuthorized:false});
 try{
  if(!safeRequestId(request?.requestId)||!Number.isSafeInteger(issueNumber)||issueNumber<1||
   typeof directory!=='string'||typeof trustedRoot!=='string'||typeof verifyTrustedPath!=='function')
   return fail('BLOCKED','RECEIPT_READ_INPUT_INVALID');
  if(verifyTrustedPath(directory)!==true)return fail('BLOCKED','RECEIPT_PATH_UNVERIFIED');
  trustedDirectory(io,directory,trustedRoot);
  const result=reconcileTerminal({io,directory,trustedRoot,request,issueNumber,withDigest:true});
  if(verifyTrustedPath(directory)!==true)return fail('BLOCKED','RECEIPT_PATH_UNVERIFIED');
  return result??fail('UNKNOWN','TERMINAL_RECEIPT_NOT_FOUND');
 }catch{return fail('BLOCKED','TERMINAL_RECEIPT_UNTRUSTED');}
}
