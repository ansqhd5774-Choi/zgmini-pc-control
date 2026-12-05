// #5900: source staging primitive for the existing authenticated Writer B adapter.
// Not an operation/CLI. Caller must hold the existing Writer B install claim,
// validate the exact prepared commit/provenance, and supply the fixed gitLive
// (isolated environment, empty hooks) and protected release parent.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from '../controller/fixed-readonly-bytes.mjs';
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code})};
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const refPattern=/^refs\/heads\/writer-b\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const hash=b=>createHash('sha256').update(b).digest('hex');
const filePath=v=>typeof v==='string'&&v.split('/').every(x=>/^[a-zA-Z0-9_.-]+$/.test(x)&&x!=='.'&&x!=='..');
export function materializePinnedWorktree({source,repositoryRoot=source,stage,releaseParent,prepared,manifestFiles,git,gitLive,journal,runtimeDependencies=null}){
 need(sha(prepared?.sha)&&sha(prepared?.preparedTreeOid)&&refPattern.test(prepared?.sourceRef??'')&&Array.isArray(manifestFiles)&&manifestFiles.length>0&&manifestFiles.every(f=>filePath(f.path)&&digest(f.afterSha256)),'WRITER_RELEASE_PREPARED_SCOPE_STOP');
 need(typeof git==='function'&&typeof gitLive==='function'&&typeof journal==='function','WRITER_RELEASE_ADAPTER_STOP');
 const root=fs.realpathSync.native(source),parent=fs.realpathSync.native(releaseParent);
 const equal=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
 need(equal(root,path.resolve(source))&&equal(parent,path.resolve(releaseParent))&&fs.statSync(parent).isDirectory(),'WRITER_RELEASE_ROOT_STOP');
 const repository=fs.realpathSync.native(repositoryRoot);
 need(equal(repository,path.resolve(repositoryRoot))&&fs.statSync(repository).isDirectory(),'WRITER_RELEASE_REPOSITORY_ROOT_STOP');
 const common=dir=>fs.realpathSync.native(git(dir,'rev-parse','--path-format=absolute','--git-common-dir'));
 need(equal(common(root),common(repository)),'WRITER_RELEASE_REPOSITORY_MISMATCH_STOP');
 const rel=path.relative(root,parent);
 need(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel),'WRITER_RELEASE_PARENT_INSIDE_SOURCE_STOP');
 const dest=path.join(parent,prepared.sha);
 need(!fs.existsSync(dest),'WRITER_RELEASE_DEST_EXISTS_STOP');
 need(git(stage,'rev-parse','--verify',prepared.sourceRef)===prepared.sha&&git(stage,'rev-parse',prepared.sha+'^{tree}')===prepared.preparedTreeOid,'WRITER_RELEASE_PREPARED_DRIFT_STOP');
 const liveBefore=git(root,'rev-parse','HEAD');
 const liveBranch=git(root,'rev-parse','--abbrev-ref','HEAD');
 need(git(stage,'rev-parse',prepared.sha+'^')===liveBefore,'WRITER_RELEASE_PARENT_DRIFT_STOP');
 const liveStatus=git(root,'status','--porcelain','--untracked-files=all');
 need(!git(repository,'show-ref','--heads').split(/\r?\n/).some(x=>x.endsWith(' '+prepared.sourceRef)),'WRITER_RELEASE_REF_EXISTS_STOP');
 // The exact existing Writer B fetch, without switching the live checkout.
 // Preserve partial stage/journal on errors; never delete or retry blindly.
 journal('RELEASE_FETCH_INTENT');
 gitLive('-C',repository,'fetch','--no-tags','--no-write-fetch-head',stage,prepared.sourceRef+':'+prepared.sourceRef);
 need(git(repository,'rev-parse','--verify',prepared.sourceRef)===prepared.sha,'WRITER_RELEASE_FETCH_READBACK_STOP');
 journal('RELEASE_FETCHED');
 gitLive('-C',repository,'worktree','add','--detach',dest,prepared.sha);
 verifyStagedWorktree({dest,repository,prepared,manifestFiles,git});
 const dependencies=runtimeDependencies===null?null:stageReleaseDependencies({source:root,dest,sourceSha:liveBefore,releaseSha:prepared.sha,manifestBytes:runtimeDependencies.manifestBytes,manifestSha256:runtimeDependencies.manifestSha256});
 if(dependencies)need(git(dest,'--no-optional-locks','status','--porcelain','--untracked-files=all')==='','WRITER_RELEASE_WORKTREE_DIRTY_STOP');
 need(git(root,'rev-parse','HEAD')===liveBefore&&git(root,'rev-parse','--abbrev-ref','HEAD')===liveBranch&&git(root,'status','--porcelain','--untracked-files=all')===liveStatus,'WRITER_RELEASE_LIVE_DRIFT_STOP');
 journal('RELEASE_SOURCE_STAGED');
 // Source tree alone is NOT a runnable release. Runtime dependency closure,
 // protected config/ACL, process pin/retire and activation still require proof.
 return {status:'SOURCE_STAGED_ONLY',sourceSha:prepared.sha,treeOid:prepared.preparedTreeOid,canonicalRoot:dest,activationAllowed:false,...(dependencies?{runtimeDependencies:dependencies}:{})};
}

// Initial registration stages the already approved source, not a synthetic
// overlay commit. Caller holds the existing authenticated Writer claim and
// supplies the exact original source/tree and approved file/dependency bytes.
// No fetch, branch switch, live configuration write or activation occurs.
export function materializeInitialPinnedWorktree({source,releaseParent,initial,manifestFiles,git,gitLive,journal,runtimeDependencies=null}){
 need(sha(initial?.sourceSha)&&sha(initial?.treeOid)&&Array.isArray(manifestFiles)&&manifestFiles.length>0&&manifestFiles.every(f=>filePath(f.path)&&digest(f.afterSha256))&&new Set(manifestFiles.map(f=>f.path.toLowerCase())).size===manifestFiles.length,'WRITER_RELEASE_BOOTSTRAP_SCOPE_STOP');
 need(typeof git==='function'&&typeof gitLive==='function'&&typeof journal==='function','WRITER_RELEASE_ADAPTER_STOP');
 const equal=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
 const root=fs.realpathSync.native(source),parent=fs.realpathSync.native(releaseParent);
 need(equal(root,path.resolve(source))&&equal(parent,path.resolve(releaseParent))&&fs.lstatSync(root).isDirectory()&&!fs.lstatSync(root).isSymbolicLink()&&fs.lstatSync(parent).isDirectory()&&!fs.lstatSync(parent).isSymbolicLink(),'WRITER_RELEASE_ROOT_STOP');
 const rel=path.relative(root,parent);
 need(rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel),'WRITER_RELEASE_PARENT_INSIDE_SOURCE_STOP');
 const dest=path.join(parent,initial.sourceSha);
 // lstat detects even a dangling destination link; never adopt or overwrite.
 try{fs.lstatSync(dest);need(false,'WRITER_RELEASE_DEST_EXISTS_STOP');}
 catch(e){if(e?.code!=='ENOENT')throw e;}
 const branch=git(root,'rev-parse','--abbrev-ref','HEAD');
 const stable=()=>git(root,'rev-parse','HEAD')===initial.sourceSha&&git(root,'rev-parse','HEAD^{tree}')===initial.treeOid&&git(root,'rev-parse','--abbrev-ref','HEAD')===branch&&git(root,'--no-optional-locks','status','--porcelain','--untracked-files=all')==='';
 need(stable(),'WRITER_RELEASE_BOOTSTRAP_PREIMAGE_STOP');
 for(const f of manifestFiles){
  const target=path.join(root,...f.path.split('/'));
  need(fs.lstatSync(target).isFile()&&!fs.lstatSync(target).isSymbolicLink()&&equal(fs.realpathSync.native(target),target)&&hash(fs.readFileSync(target))===f.afterSha256,'WRITER_RELEASE_FILE_READBACK_STOP');
 }
 journal('RELEASE_BOOTSTRAP_STAGE_INTENT');
 gitLive('-C',root,'worktree','add','--detach',dest,initial.sourceSha);
 verifyStagedWorktree({dest,repository:root,prepared:{sha:initial.sourceSha,preparedTreeOid:initial.treeOid},manifestFiles,git});
 const dependencies=runtimeDependencies===null?null:stageReleaseDependencies({source:root,dest,sourceSha:initial.sourceSha,releaseSha:initial.sourceSha,manifestBytes:runtimeDependencies.manifestBytes,manifestSha256:runtimeDependencies.manifestSha256});
 need(stable()&&git(dest,'--no-optional-locks','status','--porcelain','--untracked-files=all')==='','WRITER_RELEASE_LIVE_DRIFT_STOP');
 journal('RELEASE_SOURCE_STAGED');
 return {status:'SOURCE_STAGED_ONLY',sourceSha:initial.sourceSha,treeOid:initial.treeOid,canonicalRoot:dest,activationAllowed:false,...(dependencies?{runtimeDependencies:dependencies}:{})};
}

// Re-read the exact staged bootstrap files at the existing config CAS boundary.
// No broad repository scan or new lock; this is byte evidence, not complete
// closure, ACL, launcher authority or execution proof.
export function verifyInitialReleaseBytes({releaseParent,initial,manifestFiles}={}){
 need(sha(initial?.sourceSha)&&Array.isArray(manifestFiles)&&manifestFiles.length>0&&manifestFiles.every(f=>filePath(f.path)&&digest(f.afterSha256))&&new Set(manifestFiles.map(f=>f.path.toLowerCase())).size===manifestFiles.length,'WRITER_RELEASE_BOOTSTRAP_SCOPE_STOP');
 const equal=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
 const parent=path.resolve(releaseParent),root=path.join(parent,initial.sourceSha);
 for(const dir of [parent,root]){
  const st=fs.lstatSync(dir);
  need(st.isDirectory()&&!st.isSymbolicLink()&&equal(fs.realpathSync.native(dir),dir),'WRITER_RELEASE_ROOT_STOP');
 }
 for(const f of manifestFiles){
  const target=path.join(root,...f.path.split('/')),before=fs.lstatSync(target);
  need(before.isFile()&&!before.isSymbolicLink()&&before.nlink===1&&equal(fs.realpathSync.native(target),target),'WRITER_RELEASE_FILE_READBACK_STOP');
  const read=readFixedReadonlyBytes(target,{verifiedRoot:root,maxBytes:2_000_000});
  const after=fs.lstatSync(target);
  need(read.ok&&hash(read.bytes)===f.afterSha256&&after.isFile()&&!after.isSymbolicLink()&&after.nlink===1&&before.dev===after.dev&&before.ino===after.ino&&before.size===after.size&&before.mtimeMs===after.mtimeMs&&equal(fs.realpathSync.native(target),target),'WRITER_RELEASE_FILE_READBACK_STOP');
 }
 return {status:'APPROVED_STAGED_BYTES_VERIFIED',sourceSha:initial.sourceSha,files:manifestFiles.length};
}

// Shared verification of actual worktree identity and approved file bytes.
function verifyStagedWorktree({dest,repository,prepared,manifestFiles,git}){
 const equal=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
 const common=dir=>fs.realpathSync.native(git(dir,'rev-parse','--path-format=absolute','--git-common-dir'));
 need(fs.lstatSync(dest).isDirectory()&&!fs.lstatSync(dest).isSymbolicLink()&&equal(fs.realpathSync.native(dest),dest)&&equal(common(dest),common(repository))&&git(dest,'rev-parse','HEAD')===prepared.sha&&git(dest,'rev-parse','HEAD^{tree}')===prepared.preparedTreeOid&&git(dest,'rev-parse','--abbrev-ref','HEAD')==='HEAD','WRITER_RELEASE_WORKTREE_READBACK_STOP');
 need(git(dest,'--no-optional-locks','status','--porcelain','--untracked-files=all')==='','WRITER_RELEASE_WORKTREE_DIRTY_STOP');
 for(const f of manifestFiles){
  const target=path.join(dest,...f.path.split('/'));
  need(fs.lstatSync(target).isFile()&&!fs.lstatSync(target).isSymbolicLink()&&equal(fs.realpathSync.native(target),target)&&hash(fs.readFileSync(target))===f.afterSha256,'WRITER_RELEASE_FILE_READBACK_STOP');
 }
}

// Read-only reconciliation of the original staging request. The installed
// recovery caller must supply its already authenticated original receipt and
// fixed protected roots, not Issue-supplied paths or self-reported digests.
// Neither a missing path nor verified source staging permits retry/activation.
export function inspectStagedRelease({journalRoot,requestId,manifestSha256,provenanceSha256,repositoryRoot,releaseParent,git}){
 const result=(status,code,extra={})=>({status,code,activationAllowed:false,retryAllowed:false,...extra});
 const equal=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
 const fixedDir=dir=>{
  const st=fs.lstatSync(dir),real=fs.realpathSync.native(dir);
  need(st.isDirectory()&&!st.isSymbolicLink()&&equal(real,path.resolve(dir)),'WRITER_RELEASE_RECOVERY_ROOT_STOP');return real;
 };
 try{
  const ref='refs/heads/writer-b/'+requestId;
  need(refPattern.test(ref)&&digest(manifestSha256)&&digest(provenanceSha256)&&typeof git==='function','WRITER_RELEASE_RECOVERY_SCOPE_STOP');
  const root=fixedDir(journalRoot),dir=fixedDir(path.join(root,requestId));
  const take=name=>{const r=readFixedReadonlyBytes(path.join(dir,name),{verifiedRoot:dir,maxBytes:65536});need(r.ok,'WRITER_RELEASE_RECOVERY_BYTES_STOP');return r.bytes;};
  const raw=take('provenance.json');
  need(hash(raw)===provenanceSha256,'WRITER_RELEASE_RECOVERY_PROVENANCE_STOP');
  const p=JSON.parse(raw.toString('utf8'));
  need(p.schema==='ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1'&&p.mode==='LOCAL_OVERLAY'&&p.localOnly===true&&p.requestId===requestId&&p.manifestSha===manifestSha256&&p.localRef===ref&&sha(p.baseHead)&&sha(p.preparedLocalSha)&&sha(p.preparedTreeOid)&&p.preparedLocalSha!==p.baseHead&&Array.isArray(p.fileHashes)&&p.fileHashes.length>0&&p.fileHashes.length<=32&&p.fileHashes.every(f=>filePath(f.path)&&digest(f.afterSha256))&&new Set(p.fileHashes.map(f=>f.path.toLowerCase())).size===p.fileHashes.length,'WRITER_RELEASE_RECOVERY_PROVENANCE_STOP');
  const journalBytes=take('journal.jsonl'),text=journalBytes.toString('utf8');
  need(text.endsWith('\n'),'WRITER_RELEASE_RECOVERY_JOURNAL_STOP');
  const rows=text.trimEnd().split('\n').map(line=>JSON.parse(line));
  const phases=rows.map((row,i)=>i===0?row.status:row.phase);
  const prefix=['CLAIMED','CLAIMED','BACKED_UP','STAGED','RELEASE_FETCH_INTENT','RELEASE_FETCHED','RELEASE_SOURCE_STAGED'];
  need(phases.length>=5&&phases.length<=prefix.length&&phases.every((v,i)=>v===prefix[i]),'WRITER_RELEASE_RECOVERY_JOURNAL_STOP');
  const repository=fixedDir(repositoryRoot),parent=fixedDir(releaseParent),dest=path.join(parent,p.preparedLocalSha);
  const refs=git(repository,'show-ref','--heads').split(/\r?\n/).filter(line=>line.endsWith(' '+ref));
  need(refs.length<=1&&(!refs.length||refs[0]===p.preparedLocalSha+' '+ref),'WRITER_RELEASE_RECOVERY_REF_DRIFT_STOP');
  // No mutation, cleanup, optional Git locks, or resume. A complete checkout
  // with an incomplete journal is an observation, not a completed B request.
  if(!refs.length||!fs.existsSync(dest))return result('PARTIAL_RELEASE_RETAINED','WRITER_RELEASE_STAGE_INCOMPLETE');
  need(git(repository,'rev-parse',p.preparedLocalSha+'^')===p.baseHead,'WRITER_RELEASE_PARENT_DRIFT_STOP');
  verifyStagedWorktree({dest,repository,prepared:{sha:p.preparedLocalSha,preparedTreeOid:p.preparedTreeOid},manifestFiles:p.fileHashes,git});
  need(take('journal.jsonl').equals(journalBytes)&&take('provenance.json').equals(raw),'WRITER_RELEASE_RECOVERY_EVIDENCE_DRIFT_STOP');
  return result('SOURCE_STAGED_VERIFIED','WRITER_RELEASE_SOURCE_READBACK_ONLY',{sourceSha:p.preparedLocalSha,treeOid:p.preparedTreeOid,journalStageRecorded:phases.at(-1)==='RELEASE_SOURCE_STAGED'});
 }catch(error){
  const code=/^WRITER_RELEASE_[A-Z0-9_]+$/.test(error?.code??'')?error.code:'WRITER_RELEASE_RECOVERY_UNVERIFIED';
  return result('STATE_UNKNOWN',code);
 }
}

// Copy only the exact dependency inventory authenticated by the existing B
// caller. No package manager, link to mutable packages, or network invocation.
// The inventory is not a proof of transitive/computed import completeness.
function stageReleaseDependencies({source,dest,sourceSha,releaseSha,manifestBytes,manifestSha256}){
 need(Buffer.isBuffer(manifestBytes)&&digest(manifestSha256)&&hash(manifestBytes)===manifestSha256,'WRITER_RELEASE_DEPENDENCY_MANIFEST_STOP');
 const m=JSON.parse(manifestBytes.toString('utf8'));
 const safe=p=>typeof p==='string'&&p.startsWith('node_modules/')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!/[<>:"\\|?*\x00-\x1f]/.test(x)&&!/[. ]$/.test(x)&&!/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(x));
 need(m?.schema==='ZGMINI_CORE_RELEASE_DEPENDENCIES_V1'&&m.sourceSha===sourceSha&&m.releaseSha===releaseSha&&digest(m.lockfileSha256)&&Array.isArray(m.files)&&m.files.length>0&&m.files.every(f=>safe(f.path)&&digest(f.sha256)&&Number.isSafeInteger(f.size)&&f.size>=0)&&Array.isArray(m.entrypoints)&&m.entrypoints.length>0,'WRITER_RELEASE_DEPENDENCY_SCOPE_STOP');
 const names=new Set(m.files.map(f=>f.path.toLowerCase()));
 need(names.size===m.files.length&&m.entrypoints.every(p=>safe(p)&&m.files.some(f=>f.path===p)),'WRITER_RELEASE_DEPENDENCY_SCOPE_STOP');
 const eq=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
 const sourceModules=fs.realpathSync.native(path.join(source,'node_modules'));
 const fixedFile=(root,rel)=>{
  const p=path.join(root,...rel.split('/')),st=fs.lstatSync(p),expected=eq(root,source)&&rel.startsWith('node_modules/')?path.join(sourceModules,...rel.slice(13).split('/')):p;
  need(st.isFile()&&!st.isSymbolicLink()&&eq(fs.realpathSync.native(p),expected),'WRITER_RELEASE_DEPENDENCY_PATH_STOP');return {p,st};
 };
 const chunk=Buffer.allocUnsafe(1024*1024);
 const fileDigest=(p,size)=>{
  const fd=fs.openSync(p,'r'),h=createHash('sha256');let total=0;
  try{for(;;){const n=fs.readSync(fd,chunk,0,chunk.length,null);if(!n)break;total+=n;need(total<=size,'WRITER_RELEASE_DEPENDENCY_SIZE_STOP');h.update(chunk.subarray(0,n));}}finally{fs.closeSync(fd);}
  need(total===size,'WRITER_RELEASE_DEPENDENCY_SIZE_STOP');return h.digest('hex');
 };
 const lockMatches=(root,expected)=>{const {p,st}=fixedFile(root,'package-lock.json');return fileDigest(p,st.size)===expected;};
 need(m.sourceLockfileSha256===undefined||digest(m.sourceLockfileSha256),'WRITER_RELEASE_DEPENDENCY_LOCKFILE_STOP');
 need(lockMatches(source,m.sourceLockfileSha256??m.lockfileSha256)&&lockMatches(dest,m.lockfileSha256),'WRITER_RELEASE_DEPENDENCY_LOCKFILE_STOP');
 const targetRoot=path.join(dest,'node_modules');
 need(!fs.existsSync(targetRoot),'WRITER_RELEASE_DEPENDENCY_DEST_EXISTS_STOP');
 // Check source paths/sizes before writing; copy and hash the independent
 // destination bytes. A partial copy is retained for the existing recovery.
 const inputs=m.files.map(f=>{const {p,st}=fixedFile(source,f.path);need(st.size===f.size,'WRITER_RELEASE_DEPENDENCY_SIZE_STOP');return {...f,sourceFile:p};});
 fs.mkdirSync(targetRoot);
 let bytes=0;
 for(const f of inputs){
  const target=path.join(dest,...f.path.split('/')),parent=path.dirname(target);
  fs.mkdirSync(parent,{recursive:true});need(eq(fs.realpathSync.native(parent),parent),'WRITER_RELEASE_DEPENDENCY_PATH_STOP');
  fs.copyFileSync(f.sourceFile,target,fs.constants.COPYFILE_EXCL);
  const verified=fixedFile(dest,f.path);
  need(verified.st.nlink===1&&verified.st.size===f.size&&fileDigest(target,f.size)===f.sha256,'WRITER_RELEASE_DEPENDENCY_HASH_STOP');
  bytes+=f.size;need(Number.isSafeInteger(bytes),'WRITER_RELEASE_DEPENDENCY_SIZE_STOP');
 }
 need(lockMatches(source,m.sourceLockfileSha256??m.lockfileSha256)&&lockMatches(dest,m.lockfileSha256),'WRITER_RELEASE_DEPENDENCY_LOCKFILE_STOP');
 return {status:'APPROVED_DEPENDENCY_BYTES_STAGED',manifestSha256,files:inputs.length,bytes,closureVerified:false};
}
