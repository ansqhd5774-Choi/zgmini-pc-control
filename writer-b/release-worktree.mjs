// #5900: source staging primitive for the existing authenticated Writer B adapter.
// Not an operation/CLI. Caller must hold the existing Writer B install claim,
// validate the exact prepared commit/provenance, and supply the fixed gitLive
// (isolated environment, empty hooks) and protected release parent.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code})};
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const refPattern=/^refs\/heads\/writer-b\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const hash=b=>createHash('sha256').update(b).digest('hex');
const filePath=v=>typeof v==='string'&&v.split('/').every(x=>/^[a-zA-Z0-9_.-]+$/.test(x)&&x!=='.'&&x!=='..');
export function materializePinnedWorktree({source,repositoryRoot=source,stage,releaseParent,prepared,manifestFiles,git,gitLive,journal}){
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
 need(equal(fs.realpathSync.native(dest),dest)&&git(dest,'rev-parse','HEAD')===prepared.sha&&git(dest,'rev-parse','HEAD^{tree}')===prepared.preparedTreeOid,'WRITER_RELEASE_WORKTREE_READBACK_STOP');
 need(git(dest,'status','--porcelain','--untracked-files=all')==='','WRITER_RELEASE_WORKTREE_DIRTY_STOP');
 for(const f of manifestFiles){
  const target=path.join(dest,...f.path.split('/'));
  need(fs.lstatSync(target).isFile()&&!fs.lstatSync(target).isSymbolicLink()&&equal(fs.realpathSync.native(target),target)&&hash(fs.readFileSync(target))===f.afterSha256,'WRITER_RELEASE_FILE_READBACK_STOP');
 }
 need(git(root,'rev-parse','HEAD')===liveBefore&&git(root,'rev-parse','--abbrev-ref','HEAD')===liveBranch&&git(root,'status','--porcelain','--untracked-files=all')===liveStatus,'WRITER_RELEASE_LIVE_DRIFT_STOP');
 journal('RELEASE_SOURCE_STAGED');
 // Source tree alone is NOT a runnable release. Runtime dependency closure,
 // protected config/ACL, process pin/retire and activation still require proof.
 return {status:'SOURCE_STAGED_ONLY',sourceSha:prepared.sha,treeOid:prepared.preparedTreeOid,canonicalRoot:dest,activationAllowed:false};
}
