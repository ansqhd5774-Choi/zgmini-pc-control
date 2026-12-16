import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {create7735OwnerReservation,classify7735OwnerReservation,verify7735OwnerApprovalEvidence} from '../tools/controller-7735-owner-reservation.mjs';

const W=path.win32;
const ID='pc-update-77160000-0000-4000-8000-202612160001';
const root='E:\\ZGmini\\automation\\pc-maintenance';
const reservation=W.join(root,'leases','controller-recovery');
const jr=W.join(root,'recovery');
const sha='a'.repeat(64);
const pins={
 manifest:'93cfc22e4bc7685045854a4b501361bdd602da4c231d2d44c62490bab111a2d2',
 tree:'8367753445005f2fe5ae8e09bf59a2c8ba439956921255d0fc0880ac2bb48d04',
 host:'a2f0bb5a9e4d105a552b47ee6cd23d211afe43ac1d32d9098358cf3a9b91533e',
 backlog:'1597797972c493bc06452a099b1593442a1eef4b17ccb1b97bcf7b17d4a367a9'
};
const evidence=()=>({
 stage:{status:'OBSERVED',sourcePinned:true,stageFileCount:140,
  stageTreeSha256:pins.tree,stageHostSha256:pins.host},
 backlog:{status:'OBSERVED',backlogSha256:pins.backlog,closedWindows:1,replayCount:0},
 originalCas:{schema:'ZGMINI_7735_ORIGINAL_CAS_CONTENT_A_V1',
  status:'OBSERVED',approvedPackage:{status:'MATCHED',manifestSha256:pins.manifest},
  effectClaim:{status:'MATCHED',sha256:sha},
  successor:{requestLedger:'ABSENT',effectClaim:'ABSENT'}},
 protectedSnapshot:{status:'VERIFIED',sha256:sha},
 originalController:{status:'VERIFIED',sourceSha:'0d335722bb1d86dafeea886ff951df2236ec5c2b'},
 reader:{trustedSourceShaVerified:true}
});
const approval={schema:'ZGMINI_7735_ARCHIVE_APPROVAL_V1',requestId:ID,
 sourceBranch:'main',singleUse:true,preserveOriginalBytes:true,
 allowControllerInstall:false,allowClaimDeletion:false,
 allowOtherTaskChanges:false,archiveScope:'FIXED_BACKUP_AND_BACKLOG_ONLY',
 originalManifestSha256:pins.manifest,stageTreeSha256:pins.tree,stageHostSha256:pins.host,
 backlogSha256:pins.backlog,effectClaimSha256:sha,protectedSnapshotSha256:sha};
const platform='win32',host='PC',environment={};
function memoryIO(){
 const dirs=new Set([root,W.join(root,'leases'),jr]),files=new Map();
 const symlinks=new Set(),calls=[],fds=new Map();let fd=10;
 const norm=p=>W.normalize(p);
 const absent=()=>{let e=Error('missing');e.code='ENOENT';throw e;};
 return {dirs,files,symlinks,calls,
  lstatSync(p){p=norm(p);if(!dirs.has(p)&&!files.has(p))absent();
   const isDir=dirs.has(p),bytes=files.get(p);
   return {isDirectory:()=>isDir,isFile:()=>!isDir&&!symlinks.has(p),
    isSymbolicLink:()=>symlinks.has(p),nlink:1,dev:1,
    ino:isDir?2:3,size:bytes?.length??0,mtimeMs:1,ctimeMs:1};},
  readdirSync(p){p=norm(p);if(!dirs.has(p))throw Error('not directory');
   return [...files.keys()].filter(k=>W.dirname(k)===p).map(k=>W.basename(k))
    .concat([...dirs].filter(k=>W.dirname(k)===p).map(k=>W.basename(k)))
    .sort();},
  mkdirSync(p){p=norm(p);calls.push('mkdir');if(dirs.has(p))throw Error('exists');dirs.add(p);},
  openSync(p,flags,mode){p=norm(p);calls.push('open');
   if(flags!=='wx'||mode!==0o600||files.has(p))throw Error('unsafe open');
   files.set(p,Buffer.alloc(0));fd++;fds.set(fd,p);return fd;},
  writeSync(f,b){calls.push('write');const p=fds.get(f);files.set(p,Buffer.from(b));return b.length;},
  fsyncSync(f){calls.push('fsync');if(!fds.has(f))throw Error('bad fd');},
  closeSync(f){calls.push('close');fds.delete(f);},
  readFileSync(p){p=norm(p);if(!files.has(p))absent();return Buffer.from(files.get(p));},
  unlinkSync(p){p=norm(p);calls.push('unlink');if(!files.has(p))absent();files.delete(p);},
  rmdirSync(p){p=norm(p);calls.push('rmdir');dirs.delete(p);}
 };
}
function setup(overrides={}){
 const io=memoryIO(),steps=[];
 const p=create7735OwnerReservation({
  io,platform,host,environment,approval,
  verifyOwner:()=>{steps.push('owner');},
  verifyApproval:()=>{steps.push('approval');return true;},
  readVerifiedEvidence:()=>{steps.push('evidence');return evidence();},
  verifyLiveCas:phase=>{steps.push('cas:'+phase);return true;},
  nonceFactory:()=> '00000000-0000-4000-8000-202612160001',
  ...overrides
 });return {p,io,steps};
}
test('admission is non-authorizing and rejects missing desktop/approval gate',()=>{
 const q=classify7735OwnerReservation({platform,host,environment,
  approval,ownerVerified:true,sourceVerified:true});
 assert.equal(q.status,'EVIDENCE_READY');
 assert.equal(q.admitted,false);
 assert.equal(q.operationalWrites,0);
 for(const change of [
  {host:'LAPTOP'}, {platform:'linux'}, {environment:{GITHUB_ACTIONS:'true'}},
  {approval:{...approval,allowClaimDeletion:true}},
  {approval:{...approval,effectClaimSha256:'bad'}},
  {ownerVerified:false}
 ]){const x=classify7735OwnerReservation({platform,host,environment,approval,
  ownerVerified:true,sourceVerified:true,...change});
  assert.equal(x.status,'BLOCKED');}
});
test('explicit false/null Desktop Owner proof cannot authorize reservation',()=>{
 for(const answer of [false,null,0,'DENIED']){
  const {p,io,steps}=setup({verifyOwner:()=>{steps.push('denied');return answer;}});
  assert.throws(()=>p.acquire(),/ARCHIVE_OWNER_ATTESTATION_DENIED/);
  assert.equal(io.calls.length,0);
  assert.deepEqual(steps,['denied']);
 }
});
test('operator and independent approval run before any filesystem mutation',()=>{
 for(const overrides of [
  {verifyOwner:()=>{throw Error('no Desktop ancestry');}},
  {verifyApproval:()=>false},
  {verifyLiveCas:()=>false},
  {platform:'linux'}
 ]){const {p,io}=setup(overrides);
  assert.throws(()=>p.acquire());
  assert.equal(io.calls.length,0);
  assert.equal(io.dirs.has(reservation),false);}
});
test('pre-existing recovery reservation blocks without deleting it',()=>{
 const {p,io}=setup();
 io.dirs.add(reservation);
 assert.throws(()=>p.acquire(),/ARCHIVE_RESERVATION_ALREADY_PRESENT/);
 assert.equal(io.calls.length,0);
 assert.equal(io.dirs.has(reservation),true);
});
test('acquire creates a durable and exact Owner record, with no raw private output',()=>{
 const {p,io,steps}=setup();
 p.acquire();
 assert.deepEqual(io.calls.slice(0,5),['mkdir','open','write','fsync','close']);
 assert.equal(p.assertOwned(),true);
 assert.deepEqual(steps.slice(0,4),['owner','approval','evidence','cas:ADMISSION']);
 const bytes=io.readFileSync(W.join(reservation,'owner.json')).toString();
 assert.equal(JSON.parse(bytes).requestId,ID);
 assert.doesNotMatch(bytes,/privateToken|sourcePath/);
 p.release({retain:false});
 assert.equal(io.dirs.has(reservation),false);
});
test('Owner readback rejects a linked owner file and foreign reservation entries without cleanup',()=>{
 const linked=setup();linked.p.acquire();
 const ownerFile=W.join(reservation,'owner.json');
 linked.io.symlinks.add(ownerFile);
 assert.throws(()=>linked.p.assertOwned(),/ARCHIVE_RECOVERY_OWNER_FILE_UNSAFE/);
 assert.throws(()=>linked.p.release({retain:false}),/ARCHIVE_RECOVERY_OWNER_FILE_UNSAFE/);
 assert.equal(linked.io.files.has(ownerFile),true);
 assert.equal(linked.io.calls.includes('unlink'),false);

 const extra=setup();extra.p.acquire();
 const foreign=W.join(reservation,'foreign.json');
 extra.io.files.set(foreign,Buffer.from('foreign'));
 assert.throws(()=>extra.p.assertOwned(),/ARCHIVE_RECOVERY_RESERVATION_CONTENT_CHANGED/);
 assert.throws(()=>extra.p.release({retain:false}),/ARCHIVE_RECOVERY_RESERVATION_CONTENT_CHANGED/);
 assert.equal(extra.io.files.has(W.join(reservation,'owner.json')),true);
 assert.equal(extra.io.files.has(foreign),true);
 assert.equal(extra.io.calls.includes('unlink'),false);
});
test('journal MUST be durable, sequential and cannot be replayed',()=>{
 const {p,io}=setup();p.acquire();
 assert.throws(()=>p.journal('BACKLOG_ARCHIVED'),/ARCHIVE_JOURNAL_PHASE_SEQUENCE/);
 p.journal('PREPARED');
 assert.ok(io.calls.includes('fsync'));
 assert.throws(()=>p.journal('PREPARED'),/ARCHIVE_JOURNAL_PHASE_SEQUENCE/);
 p.journal('STAGE_ARCHIVED');
 p.journal('BACKLOG_ARCHIVED');
 p.journal('COMPLETE');
 assert.equal(io.files.size,5); // owner and four phase files
 for(const phase of ['PREPARED','STAGE_ARCHIVED','BACKLOG_ARCHIVED','COMPLETE']){
  const j=JSON.parse(io.readFileSync(W.join(jr,'7735-'+ID+'-'+phase+'.json')));
  assert.equal(j.phase,phase);assert.equal(j.requestId,ID);
 }
 p.release({retain:false});
 assert.equal(io.dirs.has(reservation),true);
 assert.equal(io.files.has(W.join(reservation,'owner.json')),true);
 assert.equal(io.calls.includes('unlink'),false);
});
test('lost Owner nonce or unexpected recovery marker fails closed',()=>{
 const {p,io}=setup();p.acquire();
 const o=W.join(reservation,'owner.json');
 const x=JSON.parse(io.readFileSync(o));x.nonce='changed';
 io.files.set(o,Buffer.from(JSON.stringify(x)));
 assert.throws(()=>p.assertOwned(),/ARCHIVE_RECOVERY_OWNER_CHANGED/);
 assert.throws(()=>p.release({retain:false}),/ARCHIVE_RECOVERY_OWNER_CHANGED/);
 const h=setup();h.p.acquire();
 h.io.files.set(W.join(reservation,'RECOVERY_REQUIRED.json'),Buffer.from('{}'));
 assert.throws(()=>h.p.release({retain:false}),/ARCHIVE_RECOVERY_MARKER_PRESENT/);
});

test('approval SHA format alone cannot authorize: exact original stage/backlog/claim CAS required',()=>{
 assert.equal(verify7735OwnerApprovalEvidence(approval,evidence()),true);
 const attempts=[
  {a:{...approval,stageTreeSha256:'f'.repeat(64)}},
  {a:{...approval,originalManifestSha256:'f'.repeat(64)}},
  {a:{...approval,effectClaimSha256:'f'.repeat(64)}},
  {a:{...approval,protectedSnapshotSha256:'f'.repeat(64)}},
  {e:x=>{x.stage.stageFileCount=139;}},
  {e:x=>{x.backlog.replayCount=1;}},
  {e:x=>{x.originalCas.successor.requestLedger='MATCHED';}},
  {e:x=>{x.originalCas.effectClaim.status='UNVERIFIED';}},
  {e:x=>{x.protectedSnapshot.status='UNVERIFIED';}},
  {e:x=>{x.reader.trustedSourceShaVerified=false;}},
  {e:x=>{x.originalController.sourceSha='9e5e8f419a95cc72c088cf48ff709626cca69e6c';}}
 ];
 for(const t of attempts){
  const live=evidence();t.e?.(live);
  assert.equal(verify7735OwnerApprovalEvidence(t.a??approval,live),false);
 }
});
test('forged 64-byte approval pins fail BEFORE reservation mkdir',()=>{
 const {p,io}=setup({approval:{...approval,backlogSha256:'f'.repeat(64)}});
 assert.throws(()=>p.acquire(),/ARCHIVE_APPROVAL_EVIDENCE_CAS_MISMATCH/);
 assert.equal(io.calls.length,0);
});
test('verified evidence missing is a strict no-write barrier',()=>{
 const {p,io}=setup({readVerifiedEvidence:undefined});
 assert.throws(()=>p.acquire(),/ARCHIVE_APPROVAL_EVIDENCE_CAS_MISMATCH/);
 assert.equal(io.calls.length,0);
});

test('reservation exposes an exact held-state readback without releasing the Owner',()=>{
 const {p,io}=setup();
 assert.equal(p.isHeld(),false);
 p.acquire();
 assert.equal(p.isHeld(),true);
 assert.equal(io.files.has(W.join(reservation,'owner.json')),true);
 p.release({retain:false});
 assert.equal(p.isHeld(),false);
 assert.equal(io.calls.includes('unlink'),true);
});
