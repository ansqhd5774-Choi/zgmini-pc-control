// #6876 transport candidate; deliberately no runtime authorization.
import fs from 'node:fs';
import path from 'node:path';
import {compareInvocation} from './archive-invocation-binding-6876.mjs';
const int=x=>Number.isSafeInteger(x)&&x>0;
const identity=x=>x&&['outerPid','outerCreatedMs','processPid','processCreatedMs'].every(k=>int(x[k]))&&x.processCreatedMs>=x.outerCreatedMs;
function filename(root,i){
 if(!identity(i))throw Error('IDENTITY_INVALID');
 return path.join(root,'archive-'+i.outerPid+'-'+i.outerCreatedMs+'.json');
}
function checkRoot(root){
 const p=path.resolve(root),s=fs.lstatSync(p);
 if(!s.isDirectory()||s.isSymbolicLink()||fs.realpathSync.native(p)!==p)throw Error('ROOT_INVALID');
 return p;
}
// Caller must supply a verified, dedicated owner-only directory; no mkdir or
// permissions changes here. Synthetic identity cannot authorize retirement.
export function writeInvocationCandidate(root,{producer,runId,sourceSha}){
 const p=filename(checkRoot(root),producer);
 if(!/^[0-9a-f]{40}$/.test(sourceSha??'')||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(runId??''))throw Error('RUN_INVALID');
 const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_ARCHIVE_INVOCATION_RESEARCH_V1',producer,runId,sourceSha}));
 const fd=fs.openSync(p,'wx');
 try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 return {status:'CANDIDATE_WRITTEN',executionAuthorized:false};
}
export function consumeInvocationCandidate(root,consumer){
 try{
  const p=filename(checkRoot(root),consumer),s=fs.lstatSync(p);
  if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.size<1||s.size>4096||fs.realpathSync.native(p)!==p)throw Error('RECEIPT_INVALID');
  const fd=fs.openSync(p,'r');let bytes;
  try{
   const before=fs.fstatSync(fd);
   if(before.dev!==s.dev||before.ino!==s.ino||before.size!==s.size)throw Error('RECEIPT_DRIFT');
   bytes=Buffer.alloc(s.size);
   if(fs.readSync(fd,bytes,0,bytes.length,0)!==bytes.length||fs.fstatSync(fd).size!==s.size)throw Error('RECEIPT_DRIFT');
  }finally{fs.closeSync(fd);}
  const r=JSON.parse(bytes.toString('utf8'));
  if(r.schema!=='ZGMINI_ARCHIVE_INVOCATION_RESEARCH_V1'||!compareInvocation({...r,consumer}).eligible)throw Error('INVOCATION_INVALID');
  // Exclusive durable claim; no replay even after ambiguous claim write.
  const claim=fs.openSync(p+'.consumed','wx');
  try{fs.writeFileSync(claim,JSON.stringify({consumer,runId:r.runId}));fs.fsyncSync(claim);}finally{fs.closeSync(claim);}
  return {status:'CANDIDATE_CONSUMED',executionAuthorized:false};
 }catch{return {status:'CANDIDATE_UNAVAILABLE',executionAuthorized:false};}
}
