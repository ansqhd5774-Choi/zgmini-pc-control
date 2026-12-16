// #7735 fixed Windows archive IO ports. Source-only: not registered as a
// maintenance operation, not a CLI, and never called by a receiver.
// The separate authorized Desktop Owner executor must supply assertOwnerCas,
// a durable PREPARED journal, admission approval, and the recovery reservation.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const W=path.win32;
const ID='pc-update-77160000-0000-4000-8000-202612160001';
const C='E:\\ZGmini\\automation\\pc-control';
const M='E:\\ZGmini\\automation\\pc-maintenance';
const B=W.join(C,'backups','controller-update-'+ID);
const K=W.join(M,'backlog',ID+'.json');
const R=W.join(M,'recovery');
const ARCHIVED_BACKUP=W.join(R,'7735-'+ID+'-original-backup');
const ARCHIVED_BACKLOG=W.join(R,'7735-'+ID+'-original-backlog.json');
const STAGE_SHA='8367753445005f2fe5ae8e09bf59a2c8ba439956921255d0fc0880ac2bb48d04';
const HOST_SHA='a2f0bb5a9e4d105a552b47ee6cd23d211afe43ac1d32d9098358cf3a9b91533e';
const BACKLOG_SHA='1597797972c493bc06452a099b1593442a1eef4b17ccb1b97bcf7b17d4a367a9';
const sha=x=>createHash('sha256').update(x).digest('hex');
const error=code=>Object.assign(Error(code),{code});
function need(v,code){if(!v)throw error(code);}
const sameNames=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
function isAbsent(io,p){
 try{io.lstatSync(p);return false;}
 catch(e){if(e?.code==='ENOENT')return true;throw error('ARCHIVE_SOURCE_STATE_UNVERIFIED');}
}
function dir(io,p){
 const st=io.lstatSync(p);
 need(st.isDirectory()&&!st.isSymbolicLink(),'ARCHIVE_DIRECTORY_UNSAFE');
 return io.readdirSync(p);
}
function file(io,p,max=2097152){
 const before=io.lstatSync(p);
 need(before.isFile()&&!before.isSymbolicLink()&&before.nlink===1&&
  before.size>0&&before.size<=max,'ARCHIVE_FILE_UNSAFE');
 const bytes=io.readFileSync(p);
 const after=io.lstatSync(p);
 need(Buffer.isBuffer(bytes)&&bytes.length===before.size&&
  after.isFile()&&!after.isSymbolicLink()&&after.nlink===1&&
  after.dev===before.dev&&after.ino===before.ino&&
  after.size===before.size&&after.mtimeMs===before.mtimeMs&&
  after.ctimeMs===before.ctimeMs,'ARCHIVE_FILE_DRIFT');
 return bytes;
}
function stageEvidence(io,base){
 need(sameNames(dir(io,base),['stage']),'ARCHIVE_BACKUP_UNEXPECTED_CONTENT');
 const stage=W.join(base,'stage');
 need(sameNames(dir(io,stage),['controller','config','host.json']),
  'ARCHIVE_STAGE_LAYOUT');
 const ctl=W.join(stage,'controller'),config=W.join(stage,'config');
 const ctlNames=dir(io,ctl);
 need(ctlNames.length===139&&ctlNames.every(n=>/^[a-z0-9-]+\.mjs$/.test(n))&&
  new Set(ctlNames).size===ctlNames.length,'ARCHIVE_STAGE_FILE_SCOPE');
 need(sameNames(dir(io,config),['operations.json']),'ARCHIVE_STAGE_CONFIG_SCOPE');
 let total=0;
 const rows=[];
 for(const rel of [...ctlNames.map(n=>'controller/'+n),'config/operations.json'].sort()){
  const bytes=file(io,W.join(stage,...rel.split('/')));
  total+=bytes.length;
  need(total<=16777216,'ARCHIVE_STAGE_BYTES_BOUNDS');
  rows.push({path:rel,sha256:sha(bytes)});
 }
 const hostBytes=file(io,W.join(stage,'host.json'),262144);
 const host=JSON.parse(hostBytes.toString('utf8'));
 need(host&&host.controllerSourceSha==='9e5e8f419a95cc72c088cf48ff709626cca69e6c'&&
  host.controllerFiles&&typeof host.controllerFiles==='object'&&
  !Array.isArray(host.controllerFiles)&&
  Object.keys(host.controllerFiles).length===140&&
  rows.every(x=>host.controllerFiles[x.path]===x.sha256),
  'ARCHIVE_STAGE_HOST_MANIFEST_UNVERIFIED');
 const tree=sha(Buffer.from(JSON.stringify(rows))),hostDigest=sha(hostBytes);
 need(tree===STAGE_SHA&&hostDigest===HOST_SHA,'ARCHIVE_STAGE_PIN_CHANGED');
 return {tree,host:hostDigest,count:rows.length};
}
function backlogEvidence(io,p){
 const bytes=file(io,p,131072),parsed=JSON.parse(bytes.toString('utf8'));
 need(parsed.schema==='ZGMINI_PC_BACKLOG_V1'&&parsed.requestId===ID&&
  Array.isArray(parsed.windows)&&parsed.windows.length===1&&
  parsed.windows.every(w=>Number.isFinite(Date.parse(w.pausedAt??''))&&
   Number.isFinite(Date.parse(w.resumedAt??''))&&
   Date.parse(w.resumedAt)>=Date.parse(w.pausedAt))&&
  parsed.replays&&typeof parsed.replays==='object'&&
  !Array.isArray(parsed.replays)&&Object.keys(parsed.replays).length===0,
  'ARCHIVE_BACKLOG_NOT_CLOSED');
 const hash=sha(bytes);
 need(hash===BACKLOG_SHA,'ARCHIVE_BACKLOG_PIN_CHANGED');
 return hash;
}
// Every mutation requires a separately implemented and authenticated Owner
// callback. A simple {approved:true} input is never an authorization source.
// The receiver must not load this module as an independent B operation.
export function create7735FixedArchiveIo({io=fs,assertOwnerCas}={}){
 const owner=async phase=>{
  need(typeof assertOwnerCas==='function','ARCHIVE_OWNER_CAS_PORT_REQUIRED');
  need(await assertOwnerCas(phase)===true,'ARCHIVE_OWNER_CAS_UNVERIFIED');
 };
 const parents=()=>{
  for(const p of [C,W.join(C,'backups'),M,W.join(M,'backlog'),R])dir(io,p);
  need(W.parse(B).root.toLowerCase()===W.parse(ARCHIVED_BACKUP).root.toLowerCase(),
   'ARCHIVE_VOLUME_MISMATCH');
  need(W.parse(K).root.toLowerCase()===W.parse(ARCHIVED_BACKLOG).root.toLowerCase(),
   'ARCHIVE_VOLUME_MISMATCH');
 };
 return Object.freeze({
  async archiveStage(pinned){
   await owner('PRE_STAGE');
   need(pinned?.stageTree===STAGE_SHA&&pinned.stageHost===HOST_SHA&&
    pinned.backlog===BACKLOG_SHA,'ARCHIVE_PLAN_PIN_UNVERIFIED');
   parents();
   need(isAbsent(io,ARCHIVED_BACKUP),'ARCHIVE_BACKUP_DESTINATION_EXISTS');
   stageEvidence(io,B);
   await owner('STAGE_RENAME');
   io.renameSync(B,ARCHIVED_BACKUP); // atomic same-volume; no recursive removal
   const observed=stageEvidence(io,ARCHIVED_BACKUP);
   need(isAbsent(io,B),'ARCHIVE_ORIGINAL_BACKUP_NOT_ABSENT');
   await owner('POST_STAGE');
   return {sourceAbsent:true,originalBackupRootAbsent:true,archiveByteVerified:true,
    archiveTreeSha256:observed.tree,archiveHostSha256:observed.host};
  },
  async archiveBacklog(pinned){
   await owner('PRE_BACKLOG');
   need(pinned?.backlog===BACKLOG_SHA,'ARCHIVE_PLAN_PIN_UNVERIFIED');
   parents();
   need(isAbsent(io,ARCHIVED_BACKLOG),'ARCHIVE_BACKLOG_DESTINATION_EXISTS');
   backlogEvidence(io,K);
   await owner('BACKLOG_RENAME');
   io.renameSync(K,ARCHIVED_BACKLOG);
   const observed=backlogEvidence(io,ARCHIVED_BACKLOG);
   need(isAbsent(io,K),'ARCHIVE_ORIGINAL_BACKLOG_NOT_ABSENT');
   await owner('POST_BACKLOG');
   return {sourceAbsent:true,archiveByteVerified:true,archiveSha256:observed};
  }
 });
}

/** Read-only verification of the two fixed archive destinations and original absence. */
export function inspect7735FixedArchiveReadback({io:fsImpl=fs}={}){
 const originalBackupAbsent=isAbsent(fsImpl,B);
 const originalBacklogAbsent=isAbsent(fsImpl,K);
 let stage=null,backlog=null;
 if(!isAbsent(fsImpl,ARCHIVED_BACKUP)){
  const observed=stageEvidence(fsImpl,ARCHIVED_BACKUP);
  stage={status:'OBSERVED',treeSha256:observed.tree,hostSha256:observed.host,
   fileCount:observed.count};
 }
 if(!isAbsent(fsImpl,ARCHIVED_BACKLOG)){
  backlog={status:'OBSERVED',sha256:backlogEvidence(fsImpl,ARCHIVED_BACKLOG)};
 }
 return Object.freeze({schema:'ZGMINI_7735_FIXED_ARCHIVE_READBACK_V1',
  status:'OBSERVED',originalBackupAbsent,originalBacklogAbsent,stage,backlog,
  archiveAuthorized:false,executionAuthorized:false,operationalWrites:0});
}
