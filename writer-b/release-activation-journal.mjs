// #5900: versioned activation evidence in the existing Writer B request journal.
// Not an operation, authorization, or permission to activate. The installed
// receiver must authenticate the exact versioned effect before using this port.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from '../controller/fixed-readonly-bytes.mjs';
import {compareAndSwapVersionedWriterConfigSource} from './config-source-cas.mjs';
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const hash=b=>createHash('sha256').update(b).digest('hex');
const equal=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
const same=(a,b)=>a.dev===b.dev&&a.ino===b.ino&&a.ino!==0;
function canonicalDir(dir){
 const resolved=path.resolve(dir),st=fs.lstatSync(resolved);
 need(st.isDirectory()&&!st.isSymbolicLink()&&equal(fs.realpathSync.native(resolved),resolved),'WRITER_ACTIVATION_ROOT_STOP');return resolved;
}
function fixedRead(file,root){
 const st=fs.lstatSync(file);
 need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size>0&&st.size<=65536&&equal(fs.realpathSync.native(file),path.join(root,path.basename(file))),'WRITER_ACTIVATION_FILE_STOP');
 const read=readFixedReadonlyBytes(file,{verifiedRoot:root,maxBytes:65536});
 need(read.ok&&same(st,fs.lstatSync(file)),'WRITER_ACTIVATION_FILE_DRIFT_STOP');
 return read.bytes;
}
function journalInfo(journalRoot,requestId){
 need(typeof requestId==='string'&&/^[a-z0-9][a-z0-9-]{7,79}$/i.test(requestId),'WRITER_ACTIVATION_REQUEST_STOP');
 const root=canonicalDir(journalRoot),dir=canonicalDir(path.join(root,requestId)),file=path.join(dir,'journal.jsonl');
 const raw=fixedRead(file,dir),text=raw.toString('utf8');
 need(text.endsWith('\n'),'WRITER_ACTIVATION_JOURNAL_PARTIAL_STOP');
 const rows=text.trimEnd().split('\n').map(x=>JSON.parse(x));
 const phases=rows.map((x,i)=>i===0?x.status:x.phase),prefix=['CLAIMED','CLAIMED','BACKED_UP','STAGED','RELEASE_FETCH_INTENT','RELEASE_FETCHED','RELEASE_SOURCE_STAGED'];
 need(phases.length>=prefix.length&&prefix.every((v,i)=>phases[i]===v),'WRITER_ACTIVATION_JOURNAL_SCOPE_STOP');
 return {dir,file,raw,rows,phases,prefix};
}
function validateIntent(intent,scope){
 need(intent?.schema==='ZGMINI_WRITER_RELEASE_ACTIVATION_V1'&&intent.requestId===scope.requestId&&digest(scope.manifestSha256)&&intent.manifestSha256===scope.manifestSha256&&sha(scope.from)&&sha(scope.to)&&scope.from!==scope.to&&intent.from===scope.from&&intent.to===scope.to&&digest(scope.previousReceiptSha256)&&intent.previousReceiptSha256===scope.previousReceiptSha256&&digest(scope.configBeforeSha256)&&intent.configBeforeSha256===scope.configBeforeSha256&&digest(intent.configAfterSha256),'WRITER_ACTIVATION_INTENT_SCOPE_STOP');
 const core={schema:intent.schema,requestId:intent.requestId,manifestSha256:intent.manifestSha256,previousReceiptSha256:intent.previousReceiptSha256,from:intent.from,to:intent.to,configBeforeSha256:intent.configBeforeSha256};
 need(hash(Buffer.from(JSON.stringify(core)+'\n','utf8'))===intent.receiptSha256,'WRITER_ACTIVATION_INTENT_HASH_STOP');
 return {...core,receiptSha256:intent.receiptSha256,configAfterSha256:intent.configAfterSha256};
}
// Existing Writer mutex remains held by the caller. The exact scope must come
// from its authenticated manifest/preimage, not from an Issue or config file.
export function recordReleaseActivationIntent({journalRoot,sharedLock,fd,scope},intent){
 const entry=validateIntent(intent,scope),lockRoot=canonicalDir(path.dirname(sharedLock));
 const lock=fixedRead(sharedLock,lockRoot);
 need(Number.isInteger(fd)&&fd>=0&&same(fs.fstatSync(fd),fs.lstatSync(sharedLock))&&lock.toString('utf8')===scope.requestId,'WRITER_ACTIVATION_LOCK_OWNER_STOP');
 const j=journalInfo(journalRoot,scope.requestId);
 need(j.phases.length===j.prefix.length,'WRITER_ACTIVATION_ALREADY_RECORDED_STOP');
 const line=Buffer.from(JSON.stringify({phase:'RELEASE_ACTIVATION_INTENT',at:new Date().toISOString(),intent:entry})+'\n','utf8');
 need(j.raw.length+line.length<=65536,'WRITER_ACTIVATION_JOURNAL_SIZE_STOP');
 const out=fs.openSync(j.file,'a');
 try{
  need(same(fs.fstatSync(out),fs.lstatSync(j.file))&&fixedRead(j.file,j.dir).equals(j.raw),'WRITER_ACTIVATION_JOURNAL_DRIFT_STOP');
  need(fs.writeSync(out,line)===line.length,'WRITER_ACTIVATION_JOURNAL_SHORT_WRITE_STOP');fs.fsyncSync(out);
 }finally{fs.closeSync(out);}
 need(fixedRead(j.file,j.dir).equals(Buffer.concat([j.raw,line])),'WRITER_ACTIVATION_JOURNAL_READBACK_STOP');
 return entry.receiptSha256;
}
// Read-only observation for the exact original request. No retry, unlock,
// cleanup, activation authorization or whole-install success is implied.
export function inspectReleaseActivation({journalRoot,configPath,scope}){
 const result=(status,code)=>({status,code,retryAllowed:false,activationAllowed:false});
 try{
  const j=journalInfo(journalRoot,scope.requestId);
  need(j.phases.length===j.prefix.length+1&&j.phases.at(-1)==='RELEASE_ACTIVATION_INTENT','WRITER_ACTIVATION_JOURNAL_SCOPE_STOP');
  const intent=validateIntent(j.rows.at(-1).intent,scope);
  const root=canonicalDir(path.dirname(configPath)),bytes=fixedRead(configPath,root),cfg=JSON.parse(bytes.toString('utf8')),h=hash(bytes);
  need(fixedRead(j.file,j.dir).equals(j.raw)&&fixedRead(configPath,root).equals(bytes),'WRITER_ACTIVATION_EVIDENCE_DRIFT_STOP');
  if(h===intent.configBeforeSha256&&cfg.source===intent.from&&cfg.sourceActivation===intent.previousReceiptSha256)return result('BEFORE_CONFIG_OBSERVED','WRITER_ACTIVATION_NOT_APPLIED_AT_READBACK');
  if(h===intent.configAfterSha256&&cfg.source===intent.to&&cfg.sourceActivation===intent.receiptSha256)return result('AFTER_CONFIG_OBSERVED','WRITER_ACTIVATION_CONFIG_READBACK_ONLY');
  return result('STATE_UNKNOWN','WRITER_ACTIVATION_CONFIG_DRIFT_STOP');
 }catch(e){return result('STATE_UNKNOWN',/^WRITER_ACTIVATION_[A-Z0-9_]+$/.test(e?.code??'')?e.code:'WRITER_ACTIVATION_EVIDENCE_UNVERIFIED');}
}

// Compose actual journal persistence and the existing versioned CAS. The
// caller must hold the protected install claim and authenticated scope, and
// retain it on any uncertain outcome. No Task or runtime success is inferred.
export function applyJournaledReleaseActivation({journalRoot,sharedLock,fd,scope,configPath,expected,readVerifiedActivation}){
 need(Buffer.isBuffer(expected)&&hash(expected)===scope.configBeforeSha256,'WRITER_ACTIVATION_PREIMAGE_STOP');
 const transition=compareAndSwapVersionedWriterConfigSource({file:configPath,expected,from:scope.from,to:scope.to,id:scope.requestId,manifestSha256:scope.manifestSha256,expectedActivation:{source:scope.from,receiptSha256:scope.previousReceiptSha256},readVerifiedActivation,recordActivationIntent:intent=>recordReleaseActivationIntent({journalRoot,sharedLock,fd,scope},intent)});
 if(!transition.changed)return transition;
 const observed=inspectReleaseActivation({journalRoot,configPath,scope});
 need(observed.status==='AFTER_CONFIG_OBSERVED','WRITER_ACTIVATION_CONFIG_READBACK_STOP');
 return {...transition,observation:observed.status};
}
