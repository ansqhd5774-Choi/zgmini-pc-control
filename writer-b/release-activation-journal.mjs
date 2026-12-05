// #5900: versioned activation evidence in the existing Writer B request journal.
// Not an operation, authorization, or permission to activate. The installed
// receiver must authenticate the exact versioned effect before using this port.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from '../controller/fixed-readonly-bytes.mjs';
import {compareAndSwapVersionedWriterConfigSource,compareAndSwapWriterConfigBootstrap} from './config-source-cas.mjs';
import {assertAuthenticatedCoreBootstrap} from './contract.mjs';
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
function journalInfo(journalRoot,requestId,{bootstrap=false}={}){
 need(typeof requestId==='string'&&/^[a-z0-9][a-z0-9-]{7,79}$/i.test(requestId),'WRITER_ACTIVATION_REQUEST_STOP');
 const root=canonicalDir(journalRoot),dir=canonicalDir(path.join(root,requestId)),file=path.join(dir,'journal.jsonl');
 const raw=fixedRead(file,dir),text=raw.toString('utf8');
 need(text.endsWith('\n'),'WRITER_ACTIVATION_JOURNAL_PARTIAL_STOP');
 const rows=text.trimEnd().split('\n').map(x=>JSON.parse(x));
 const phases=rows.map((x,i)=>i===0?x.status:x.phase),prefix=bootstrap?['CLAIMED','CLAIMED','BACKED_UP','RELEASE_BOOTSTRAP_STAGE_INTENT','RELEASE_SOURCE_STAGED']:['CLAIMED','CLAIMED','BACKED_UP','STAGED','RELEASE_FETCH_INTENT','RELEASE_FETCHED','RELEASE_SOURCE_STAGED'];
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
function appendReleaseIntent({journalRoot,sharedLock,fd,scope},entry,phase){
 const lockRoot=canonicalDir(path.dirname(sharedLock));
 const lock=fixedRead(sharedLock,lockRoot);
 need(Number.isInteger(fd)&&fd>=0&&same(fs.fstatSync(fd),fs.lstatSync(sharedLock))&&lock.toString('utf8')===scope.requestId,'WRITER_ACTIVATION_LOCK_OWNER_STOP');
 const j=journalInfo(journalRoot,scope.requestId,{bootstrap:phase==='RELEASE_BOOTSTRAP_INTENT'});
 need(j.phases.length===j.prefix.length,'WRITER_ACTIVATION_ALREADY_RECORDED_STOP');
 const line=Buffer.from(JSON.stringify({phase,at:new Date().toISOString(),intent:entry})+'\n','utf8');
 need(j.raw.length+line.length<=65536,'WRITER_ACTIVATION_JOURNAL_SIZE_STOP');
 const out=fs.openSync(j.file,'a');
 try{
  need(same(fs.fstatSync(out),fs.lstatSync(j.file))&&fixedRead(j.file,j.dir).equals(j.raw),'WRITER_ACTIVATION_JOURNAL_DRIFT_STOP');
  need(fs.writeSync(out,line)===line.length,'WRITER_ACTIVATION_JOURNAL_SHORT_WRITE_STOP');fs.fsyncSync(out);
 }finally{fs.closeSync(out);}
 need(fixedRead(j.file,j.dir).equals(Buffer.concat([j.raw,line])),'WRITER_ACTIVATION_JOURNAL_READBACK_STOP');
 return entry.receiptSha256;
}
export function recordReleaseActivationIntent(args,intent){
 return appendReleaseIntent(args,validateIntent(intent,args.scope),'RELEASE_ACTIVATION_INTENT');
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

// Bootstrap is a separate intent, not an activation from a fictional previous
// receipt. It preserves the exact current source. Use the same existing
// request journal, exclusive Writer descriptor and single append/readback.
function validateBootstrapIntent(intent,scope){
 need(intent?.schema==='ZGMINI_WRITER_RELEASE_BOOTSTRAP_V1'&&intent.requestId===scope.requestId&&digest(scope.manifestSha256)&&intent.manifestSha256===scope.manifestSha256&&sha(scope.source)&&intent.source===scope.source&&digest(scope.closureSha256)&&intent.closureSha256===scope.closureSha256&&digest(scope.configBeforeSha256)&&intent.configBeforeSha256===scope.configBeforeSha256&&digest(intent.configAfterSha256),'WRITER_BOOTSTRAP_INTENT_SCOPE_STOP');
 const core={schema:intent.schema,requestId:intent.requestId,manifestSha256:intent.manifestSha256,source:intent.source,closureSha256:intent.closureSha256,configBeforeSha256:intent.configBeforeSha256};
 need(hash(Buffer.from(JSON.stringify(core)+'\n','utf8'))===intent.receiptSha256,'WRITER_BOOTSTRAP_INTENT_HASH_STOP');
 return {...core,receiptSha256:intent.receiptSha256,configAfterSha256:intent.configAfterSha256};
}
export function recordReleaseBootstrapIntent(args,intent){
 return appendReleaseIntent(args,validateBootstrapIntent(intent,args.scope),'RELEASE_BOOTSTRAP_INTENT');
}

// Bounded recovery evidence only. No source/Task/Launcher authorization or
// permission to unlock/retry is implied by the config readback.
export function inspectReleaseBootstrap({journalRoot,configPath,scope}){
 const result=(status,code)=>({status,code,retryAllowed:false,activationAllowed:false});
 try{
  const j=journalInfo(journalRoot,scope.requestId,{bootstrap:true});
  need(j.phases.length===j.prefix.length+1&&j.phases.at(-1)==='RELEASE_BOOTSTRAP_INTENT','WRITER_BOOTSTRAP_JOURNAL_SCOPE_STOP');
  const intent=validateBootstrapIntent(j.rows.at(-1).intent,scope);
  const root=canonicalDir(path.dirname(configPath)),bytes=fixedRead(configPath,root),cfg=JSON.parse(bytes.toString('utf8')),h=hash(bytes);
  need(fixedRead(j.file,j.dir).equals(j.raw)&&fixedRead(configPath,root).equals(bytes),'WRITER_ACTIVATION_EVIDENCE_DRIFT_STOP');
  if(h===intent.configBeforeSha256&&cfg.source===intent.source&&!Object.hasOwn(cfg,'sourceActivation'))return result('BEFORE_CONFIG_OBSERVED','WRITER_BOOTSTRAP_NOT_APPLIED_AT_READBACK');
  if(h===intent.configAfterSha256&&cfg.source===intent.source&&cfg.sourceActivation===intent.receiptSha256)return result('AFTER_CONFIG_OBSERVED','WRITER_BOOTSTRAP_CONFIG_READBACK_ONLY');
  return result('STATE_UNKNOWN','WRITER_BOOTSTRAP_CONFIG_DRIFT_STOP');
 }catch(e){return result('STATE_UNKNOWN',/^WRITER_(ACTIVATION|BOOTSTRAP)_[A-Z0-9_]+$/.test(e?.code??'')?e.code:'WRITER_BOOTSTRAP_EVIDENCE_UNVERIFIED');}
}

// The authenticated bootstrap coordinator must already have verified the
// initial release, immutable dependency closure and installed Launcher/Task.
// This composition does not create that authority or finalize the B receipt.
export function applyJournaledReleaseBootstrap({journalRoot,sharedLock,fd,scope,configPath,expected,readVerifiedBootstrap}){
 need(Buffer.isBuffer(expected)&&hash(expected)===scope.configBeforeSha256,'WRITER_BOOTSTRAP_PREIMAGE_STOP');
 const transition=compareAndSwapWriterConfigBootstrap({file:configPath,expected,source:scope.source,id:scope.requestId,manifestSha256:scope.manifestSha256,closureSha256:scope.closureSha256,readVerifiedBootstrap,recordBootstrapIntent:intent=>recordReleaseBootstrapIntent({journalRoot,sharedLock,fd,scope},intent)});
 const observed=inspectReleaseBootstrap({journalRoot,configPath,scope});
 need(observed.status==='AFTER_CONFIG_OBSERVED','WRITER_BOOTSTRAP_CONFIG_READBACK_STOP');
 return {...transition,observation:observed.status};
}

// Authenticated initial registration adapter: bind the existing sealed grant
// to the actual protected config/journal transaction, not caller-created
// scope objects. It never provisions a launcher or treats staged bytes as
// a runnable release. The installed Windows receiver must supply live proof
// of the already installed launcher, selected immutable release and closure.
export function applyAuthenticatedReleaseBootstrap({auth,journalRoot,sharedLock,fd,configPath,expected,readNativeProof}={}){
 assertAuthenticatedCoreBootstrap(auth);
 const m=auth.manifest;
 need(typeof readNativeProof==='function','WRITER_BOOTSTRAP_NATIVE_PROOF_REQUIRED');
 need(Buffer.isBuffer(expected)&&hash(expected)===m.configBeforeSha256,'WRITER_BOOTSTRAP_PREIMAGE_STOP');
 const scope={requestId:auth.requestId,manifestSha256:auth.manifestSha256,source:m.initialSourceSha,closureSha256:m.closureSha256,configBeforeSha256:m.configBeforeSha256};
 const proofFields={requestId:auth.requestId,manifestSha256:auth.manifestSha256,source:m.initialSourceSha,treeOid:m.initialTreeOid,configBeforeSha256:m.configBeforeSha256,taskXmlSha256:m.taskXmlSha256,launcherProofSha256:m.launcherProofSha256,closureSha256:m.closureSha256,executionConfigSha256:m.executionConfigSha256};
 const readVerifiedBootstrap=()=>{
  const v=readNativeProof();
  const lockRoot=canonicalDir(path.dirname(sharedLock));
  const lock=fixedRead(sharedLock,lockRoot);
  need(Number.isInteger(fd)&&fd>=0&&same(fs.fstatSync(fd),fs.lstatSync(sharedLock))&&lock.toString('utf8')===auth.requestId,'WRITER_ACTIVATION_LOCK_OWNER_STOP');
  const current=fixedRead(configPath,canonicalDir(path.dirname(configPath)));
  need(current.equals(expected),'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP');
  need(v?.authorizedNow===true&&v.scopeVerified===true&&v.launcherInstalledVerified===true&&v.releaseClosureVerified===true&&v.taskBindingVerified===true&&Object.entries(proofFields).every(([k,x])=>v[k]===x),'WRITER_BOOTSTRAP_NATIVE_PROOF_UNVERIFIED');
  return {...scope,authorizedNow:true,scopeVerified:true};
 };
 return applyJournaledReleaseBootstrap({journalRoot,sharedLock,fd,scope,configPath,expected,readVerifiedBootstrap});
}
