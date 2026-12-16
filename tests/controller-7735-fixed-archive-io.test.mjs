import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {create7735FixedArchiveIo,inspect7735FixedArchiveReadback} from '../tools/controller-7735-fixed-archive-io.mjs';
const W=path.win32,ID='pc-update-77160000-0000-4000-8000-202612160001';
const C='E:\\ZGmini\\automation\\pc-control';
const M='E:\\ZGmini\\automation\\pc-maintenance';
const B=W.join(C,'backups','controller-update-'+ID);
const K=W.join(M,'backlog',ID+'.json');
const R=W.join(M,'recovery');
const D=W.join(R,'7735-'+ID+'-original-backup');
const DK=W.join(R,'7735-'+ID+'-original-backlog.json');
const pinned={stageTree:'8367753445005f2fe5ae8e09bf59a2c8ba439956921255d0fc0880ac2bb48d04',
 stageHost:'a2f0bb5a9e4d105a552b47ee6cd23d211afe43ac1d32d9098358cf3a9b91533e',
 backlog:'1597797972c493bc06452a099b1593442a1eef4b17ccb1b97bcf7b17d4a367a9'};
const missing=()=>{const e=Error('missing');e.code='ENOENT';throw e;};
function source(){
 const dirs=new Map(),files=new Map(),renames=[];
 const mk=(p,names)=>dirs.set(W.normalize(p),names);
 mk(C,[]);mk(W.join(C,'backups'),[]);mk(M,[]);mk(W.join(M,'backlog'),[]);
 mk(R,[]);mk(B,['stage']);mk(W.join(B,'stage'),['controller','config','host.json']);
 mk(W.join(B,'stage','controller'),['a.mjs']);
 mk(W.join(B,'stage','config'),['operations.json']);
 const fake={renames,dirs,files,
  lstatSync(p){
   p=W.normalize(p);
   const b=files.get(p),isDir=dirs.has(p);
   if(!b&&!isDir)missing();
   return {isFile:()=>Boolean(b),isDirectory:()=>isDir,isSymbolicLink:()=>false,
    nlink:1,size:b?.length??0,dev:1,ino:1,mtimeMs:1,ctimeMs:1};
  },
  readdirSync(p){p=W.normalize(p);if(!dirs.has(p))missing();return [...dirs.get(p)];},
  readFileSync(p){p=W.normalize(p);if(!files.has(p))missing();return Buffer.from(files.get(p));},
  renameSync(from,to){renames.push([from,to]);throw Error('should never rename in rejection tests');}
 };
 return fake;
}
test('archive IO has no CLI or effect without trusted Owner CAS callback',async()=>{
 const io=source();
 const archive=create7735FixedArchiveIo({io});
 await assert.rejects(archive.archiveStage(pinned),/ARCHIVE_OWNER_CAS_PORT_REQUIRED/);
 await assert.rejects(archive.archiveBacklog(pinned),/ARCHIVE_OWNER_CAS_PORT_REQUIRED/);
 assert.equal(io.renames.length,0);
});
test('Owner denial blocks before reading or moving anything',async()=>{
 const io=source(),phases=[];
 const archive=create7735FixedArchiveIo({io,assertOwnerCas:async phase=>{
  phases.push(phase);return false;
 }});
 await assert.rejects(archive.archiveStage(pinned),/ARCHIVE_OWNER_CAS_UNVERIFIED/);
 await assert.rejects(archive.archiveBacklog(pinned),/ARCHIVE_OWNER_CAS_UNVERIFIED/);
 assert.deepEqual(phases,['PRE_STAGE','PRE_BACKLOG']);
 assert.equal(io.renames.length,0);
});
test('pinned fingerprint mismatch refuses even under mock Owner admission',async()=>{
 const io=source(),ports=create7735FixedArchiveIo({io,assertOwnerCas:()=>true});
 await assert.rejects(ports.archiveStage({...pinned,stageTree:'0'.repeat(64)}),
  /ARCHIVE_PLAN_PIN_UNVERIFIED/);
 await assert.rejects(ports.archiveBacklog({...pinned,backlog:'0'.repeat(64)}),
  /ARCHIVE_PLAN_PIN_UNVERIFIED/);
 assert.equal(io.renames.length,0);
});
test('existing archive destinations are never overwritten',async()=>{
 const io=source();
 io.dirs.set(W.normalize(D),[]);
 io.files.set(W.normalize(DK),Buffer.from('existing'));
 const ports=create7735FixedArchiveIo({io,assertOwnerCas:()=>true});
 await assert.rejects(ports.archiveStage(pinned),/ARCHIVE_BACKUP_DESTINATION_EXISTS/);
 await assert.rejects(ports.archiveBacklog(pinned),/ARCHIVE_BACKLOG_DESTINATION_EXISTS/);
 assert.equal(io.renames.length,0);
});
test('extra archive source file blocks Stage before any rename',async()=>{
 const io=source();
 io.dirs.get(W.normalize(B)).push('stray.txt');
 const ports=create7735FixedArchiveIo({io,assertOwnerCas:()=>true});
 await assert.rejects(ports.archiveStage(pinned),/ARCHIVE_BACKUP_UNEXPECTED_CONTENT/);
 assert.equal(io.renames.length,0);
});
test('unverified backlog source bytes block before rename',async()=>{
 const io=source();
 io.files.set(W.normalize(K),Buffer.from('{"schema":"UNVERIFIED"}'));
 const ports=create7735FixedArchiveIo({io,assertOwnerCas:()=>true});
 await assert.rejects(ports.archiveBacklog(pinned),/ARCHIVE_BACKLOG_NOT_CLOSED/);
 assert.equal(io.renames.length,0);
});
test('missing original backup or backlog cannot be treated as success',async()=>{
 const io=source();io.dirs.delete(W.normalize(B));
 const ports=create7735FixedArchiveIo({io,assertOwnerCas:()=>true});
 await assert.rejects(ports.archiveStage(pinned));
 await assert.rejects(ports.archiveBacklog(pinned));
 assert.equal(io.renames.length,0);
});

test('archive destination readback is readonly and never treats original files as archived',()=>{
 const io=source();
 io.files.set(W.normalize(K),Buffer.from('{"schema":"FIXTURE_ONLY_BACKLOG"}'));
 const before=inspect7735FixedArchiveReadback({io});
 assert.equal(before.status,'OBSERVED');
 assert.equal(before.originalBackupAbsent,false);
 assert.equal(before.originalBacklogAbsent,false);
 assert.equal(before.stage,null);
 assert.equal(before.backlog,null);
 assert.equal(io.renames.length,0);
});
