// Fixed #7735 read-only Stage source proof. No caller-selected paths.
// No installer, backup deletion, archive rename, chmod, lock, or recovery action.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const ID='pc-update-77160000-0000-4000-8000-202612160001';
const TARGET='9e5e8f419a95cc72c088cf48ff709626cca69e6c';
const BEFORE='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const W=path.win32;
const CONTROL='E:\\ZGmini\\automation\\pc-control';
const MAINT='E:\\ZGmini\\automation\\pc-maintenance';
const BACKUP=W.join(CONTROL,'backups','controller-update-'+ID);
const STAGE=W.join(BACKUP,'stage');
const PACKAGE=W.join(MAINT,'approved',ID+'.json');
const SHA=/^[a-f0-9]{64}$/;
const digest=b=>createHash('sha256').update(b).digest('hex');
const fail=code=>Object.freeze({schema:'ZGMINI_7735_STAGE_CONTENT_A_V1',
 status:'UNVERIFIED',code,stageTreeSha256:null,stageFileCount:null,
 stageHostSha256:null,sourcePinned:false,
 archiveAuthorized:false,executionAuthorized:false,operationalWrites:0});
function safelyInspect(io=fs,includeFileRows=false){
 const directory=p=>{
  const st=io.lstatSync(p);
  if(!st.isDirectory()||st.isSymbolicLink())throw Error('DIRECTORY_UNSAFE');
  return io.readdirSync(p);
 };
 const file=(p,max=2097152)=>{
  const st=io.lstatSync(p);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||
    st.size<1||st.size>max)throw Error('FILE_UNSAFE');
  const b=io.readFileSync(p);
  if(!Buffer.isBuffer(b)||b.length!==st.size)throw Error('FILE_DRIFT');
  const after=io.lstatSync(p);
  if(after.ino!==st.ino||after.dev!==st.dev||
    after.size!==st.size||after.mtimeMs!==st.mtimeMs||
    after.ctimeMs!==st.ctimeMs)throw Error('FILE_DRIFT');
  return b;
 };
 // Validate each parent: a junction/symlink is never accepted as an
 // archiveable source and no path segment is supplied by the Issue body.
 for(const p of [CONTROL,W.join(CONTROL,'backups'),BACKUP,STAGE])directory(p);
 const listing=directory(STAGE).sort();
 if(JSON.stringify(listing)!==JSON.stringify(['config','controller','host.json']))
  throw Error('STAGE_LAYOUT');
 const controller=directory(W.join(STAGE,'controller')).sort();
 const config=directory(W.join(STAGE,'config')).sort();
 if(controller.length<1||controller.length>160||
   controller.some(n=>!/^[a-z0-9-]+\.mjs$/.test(n))||
   JSON.stringify(config)!==JSON.stringify(['operations.json']))
  throw Error('STAGE_LAYOUT');
 const paths=[...controller.map(n=>'controller/'+n),'config/operations.json'].sort();
 const rows=[];let total=0;
 for(const rel of paths){
  const bytes=file(W.join(STAGE,...rel.split('/')));
  total+=bytes.length;
  if(total>16777216)throw Error('STAGE_BOUNDS');
  rows.push({path:rel,sha256:digest(bytes)});
 }
 const hostBytes=file(W.join(STAGE,'host.json'),262144);
 const host=JSON.parse(hostBytes.toString('utf8'));
 const h=host?.controllerFiles;
 if(host?.controllerSourceSha!==TARGET||!h||typeof h!=='object'||
  Array.isArray(h)||Object.keys(h).length!==rows.length||
  rows.some(r=>h[r.path]!==r.sha256))throw Error('STAGE_HOST_DRIFT');
 const pkg=JSON.parse(file(PACKAGE,262144).toString('utf8'));
 const issue=pkg.issue,raw=Buffer.from(pkg.manifestRawBase64??'','base64');
 if(issue?.requestId!==ID||issue?.targetControllerSha!==TARGET||
   !SHA.test(issue?.approvalManifestSha256??'')||
   digest(raw)!==issue.approvalManifestSha256)throw Error('APPROVAL_NOT_ATTESTED');
 const manifest=JSON.parse(raw.toString('utf8'));
 if(manifest.installedSha!==BEFORE||manifest.targetSha!==TARGET||
    !Array.isArray(manifest.allowFiles)||manifest.allowFiles.length!==3||
    !manifest.allowFiles.every(a=>a&&typeof a.path==='string'&&
      SHA.test(a.sha256)&&rows.some(r=>r.path===a.path&&r.sha256===a.sha256)))
  throw Error('STAGE_APPROVAL_MISMATCH');
 const checkHostAgain=file(W.join(STAGE,'host.json'),262144);
 if(!checkHostAgain.equals(hostBytes))throw Error('STAGE_HOST_DRIFT');
 // This digest is only an observation of bytes; it is NOT permission to
 // rename the original Stage/Backlog or release an exclusive effect claim.
 return Object.freeze({schema:'ZGMINI_7735_STAGE_CONTENT_A_V1',
  status:'OBSERVED',code:'PINNED_STAGE_CONTENT_READONLY_VERIFIED',
  stageTreeSha256:digest(Buffer.from(JSON.stringify(rows))),
  stageFileCount:rows.length,stageHostSha256:digest(hostBytes),
  sourcePinned:true,
  ...(includeFileRows?{files:rows.map(r=>({path:r.path,sha256:r.sha256,
   exactPinnedBytes:true,safeFile:true,nonHardlinked:true}))}:{}),
  archiveAuthorized:false,executionAuthorized:false,operationalWrites:0});
}
export function inspect7735StageContentReadonly({io=fs}={}){
 try{return safelyInspect(io);}catch{return fail('STAGE_CONTENT_OR_PIN_UNVERIFIED');}
}
// Private Owner-side inventory for the archive transaction. This returns the
// exact allowlisted file rows only after every regular-file, hardlink, stable
// byte, manifest and Host digest check has passed. No path is caller-selectable.
export function inspect7735StageArchiveEvidence({io=fs}={}){
 try{return safelyInspect(io,true);}catch{return fail('STAGE_CONTENT_OR_PIN_UNVERIFIED');}
}
