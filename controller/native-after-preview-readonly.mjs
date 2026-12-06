// Bounded, read-only Native AFTER derivation for an already approved Writer A scope.
// Reads only the exact selected immutable Core, approved file paths and pinned candidate.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {applyApprovedInsertions,validateInsertions} from '../writer-b/insert-only-patch.mjs';

const sha256=b=>createHash('sha256').update(b).digest('hex');
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const UUID=/^[a-f0-9-]{36}$/;
const safeRel=p=>typeof p==='string'&&/^(?:lib|worker|scripts\/pc-writer)\/[A-Za-z0-9][A-Za-z0-9_./-]{0,150}\.mjs$/.test(p)&&!p.split('/').some(x=>!x||x==='.'||x==='..');
const inside=(root,file)=>{const rel=path.relative(root,file);return rel!==''&&rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel);};
const failure=code=>({status:'STATE_UNKNOWN',code,nativeAfter:[],providerCalls:0,d1Writes:0,operationalWrites:0});
function read(file,root,{fileSystem=fs,maxBytes=2_000_000,minBytes=1}={}){
 const r=readFixedReadonlyBytes(file,{fileSystem,verifiedRoot:root,minBytes,maxBytes});
 if(!r.ok)throw Error('NATIVE_AFTER_'+r.reason);
 return r.bytes;
}
function stamp(file,fileSystem=fs){
 const x=fileSystem.lstatSync(file);
 if(!x.isFile()||x.isSymbolicLink()||x.nlink!==1)throw Error('NATIVE_AFTER_FILE_IDENTITY_STOP');
 return [x.dev,x.ino,x.size,x.mtimeMs,x.ctimeMs].join(':');
}
function gitHead(root,runGit){
 const v=runGit(root,['rev-parse','HEAD']);
 if(typeof v!=='string'||!SHA40.test(v.trim()))throw Error('NATIVE_AFTER_GIT_HEAD_STOP');
 return v.trim();
}
export function deriveNativeAfterPreview({dataRoot,candidateRoot,candidateSourceSha,files,fileSystem=fs,strictWindowsRoots=true,runGit=(cwd,args)=>execFileSync('git',['-c','maintenance.auto=false','-c','gc.auto=0','-c','core.fsmonitor=false',...args],{cwd,encoding:'utf8',windowsHide:true,timeout:30000})}={}){
 try{
  if((strictWindowsRoots&&process.platform!=='win32')||!path.isAbsolute(dataRoot??'')||!path.isAbsolute(candidateRoot??'')||!SHA40.test(candidateSourceSha??'')||!Array.isArray(files)||files.length<1||files.length>32)return failure('NATIVE_AFTER_ARGUMENTS_STOP');
  const data=fileSystem.realpathSync.native(dataRoot),base=path.dirname(data);
  if(path.basename(data).toLowerCase()!=='data'||path.basename(base).toLowerCase()!=='zgmini'||(strictWindowsRoots&&path.parse(base).root.toLowerCase()!=='e:\\'))return failure('NATIVE_AFTER_DATA_ROOT_STOP');
  const configPath=path.join(data,'pc-writer','config.json');
  const configBytes=read(configPath,data,{fileSystem,maxBytes:131072,minBytes:2}),config=JSON.parse(configBytes.toString('utf8'));
  const selector=config?.coreRelease;
  if(!selector||!UUID.test(selector.requestId??'')||!SHA40.test(selector.source??'')||!SHA64.test(selector.manifestSha256??''))return failure('NATIVE_AFTER_NATIVE_SELECTOR_MISSING');
  const parent=path.join(base,'projects','core-releases');
  const expectedRoot=path.join(parent,selector.source),root=fileSystem.realpathSync.native(expectedRoot);
  if(root.toLowerCase()!==path.resolve(expectedRoot).toLowerCase()||!inside(parent,root)||fileSystem.lstatSync(root).isSymbolicLink()||!fileSystem.lstatSync(root).isDirectory())return failure('NATIVE_AFTER_NATIVE_ROOT_STOP');
  if(gitHead(root,runGit)!==selector.source)return failure('NATIVE_AFTER_NATIVE_HEAD_DRIFT');
  const journalRoot=path.join(data,'pc-writer','writer-b-install-once'),manifestPath=path.join(journalRoot,selector.requestId,'core-runtime.json');
  const manifestBytes=read(manifestPath,journalRoot,{fileSystem,maxBytes:32*1024*1024,minBytes:100});
  if(sha256(manifestBytes)!==selector.manifestSha256)return failure('NATIVE_AFTER_NATIVE_MANIFEST_SHA_STOP');
  const manifest=JSON.parse(manifestBytes.toString('utf8'));
  if(manifest.schema!=='ZGMINI_NATIVE_CORE_RELEASE_V1'||manifest.source!==selector.source||path.resolve(manifest.root).toLowerCase()!==path.resolve(root).toLowerCase()||!Array.isArray(manifest.files))return failure('NATIVE_AFTER_NATIVE_MANIFEST_IDENTITY_STOP');
  const candidate=fileSystem.realpathSync.native(candidateRoot);
  if(candidate.toLowerCase()!==path.resolve(candidateRoot).toLowerCase()||gitHead(candidate,runGit)!==candidateSourceSha)return failure('NATIVE_AFTER_CANDIDATE_HEAD_STOP');
  const out=[];
  for(const f of files){
   if(!f||!safeRel(f.path)||f.change!=='M'||!f.nativeAfter||Object.keys(f).sort().join('|')!=='change|nativeAfter|path')return failure('NATIVE_AFTER_SCOPE_STOP');
   const patch=f.nativeAfter;
   if(!patch||Object.keys(patch).sort().join('|')!=='insertions'||!Array.isArray(patch.insertions))return failure('NATIVE_AFTER_PATCH_SCOPE_STOP');
   validateInsertions(patch.insertions,{filePath:f.path});
   const nativeFile=path.join(root,...f.path.split('/')),candidateFile=path.join(candidate,...f.path.split('/'));
   const nativeStamp=stamp(nativeFile,fileSystem),candidateStamp=stamp(candidateFile,fileSystem);
   const nativeBytes=read(nativeFile,root,{fileSystem}),candidateBytes=read(candidateFile,candidate,{fileSystem});
   const manifestFile=manifest.files.find(x=>x.path===f.path);
   if(!manifestFile||!SHA64.test(manifestFile.sha256??'')||manifestFile.sha256!==sha256(nativeBytes))return failure('NATIVE_AFTER_MANIFEST_FILE_DRIFT');
   const beforeSha256=sha256(nativeBytes),candidateSha256=sha256(candidateBytes);
   const after=applyApprovedInsertions(nativeBytes,patch.insertions,{filePath:f.path}),afterSha256=sha256(after);
   if(stamp(nativeFile,fileSystem)!==nativeStamp||stamp(candidateFile,fileSystem)!==candidateStamp)return failure('NATIVE_AFTER_FILE_CHANGED_DURING_READ');
   out.push({path:f.path,nativeSourceSha:selector.source,nativeManifestSha256:selector.manifestSha256,beforeSha256,candidateSha256,afterSha256,insertions:patch.insertions.length});
  }
  const freshConfig=read(configPath,data,{fileSystem,maxBytes:131072,minBytes:2});
  const freshManifest=read(manifestPath,journalRoot,{fileSystem,maxBytes:32*1024*1024,minBytes:100});
  if(!freshConfig.equals(configBytes)||!freshManifest.equals(manifestBytes)||gitHead(root,runGit)!==selector.source||gitHead(candidate,runGit)!==candidateSourceSha)return failure('NATIVE_AFTER_PIN_CHANGED_DURING_READ');
  return {status:'PASS',code:'NATIVE_AFTER_HASH_DERIVED_READONLY',nativeSourceSha:selector.source,nativeManifestSha256:selector.manifestSha256,candidateSourceSha,nativeAfter:out,providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false};
 }catch(e){return failure(typeof e?.message==='string'&&/^NATIVE_AFTER_[A-Z0-9_]+$/.test(e.message)?e.message:'NATIVE_AFTER_READONLY_UNVERIFIED');}
}
