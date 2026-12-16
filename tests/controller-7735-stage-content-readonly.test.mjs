import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspect7735StageContentReadonly,inspect7735StageArchiveEvidence} from '../tools/controller-7735-stage-content-readonly.mjs';
const W=path.win32;
const id='pc-update-77160000-0000-4000-8000-202612160001';
const before='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const target='9e5e8f419a95cc72c088cf48ff709626cca69e6c';
const root='E:\\ZGmini\\automation\\pc-control';
const backup=W.join(root,'backups','controller-update-'+id);
const stage=W.join(backup,'stage');
const approved=W.join('E:\\ZGmini\\automation\\pc-maintenance','approved',id+'.json');
const sha=b=>createHash('sha256').update(b).digest('hex');
function scenario(){
 const dirs=new Map(),files=new Map();
 const addDir=(p,list)=>dirs.set(W.normalize(p),list);
 const addFile=(p,value)=>files.set(W.normalize(p),Buffer.isBuffer(value)?value:Buffer.from(value));
 addDir(root,[]);
 addDir(W.join(root,'backups'),[]);
 addDir(backup,[]);
 addDir(stage,['config','controller','host.json']);
 addDir(W.join(stage,'controller'),['entry.mjs','operations.mjs']);
 addDir(W.join(stage,'config'),['operations.json']);
 const contents=[
  {path:'controller/entry.mjs',data:Buffer.from('export const entry=true;')},
  {path:'controller/operations.mjs',data:Buffer.from('export const ops=true;')},
  {path:'config/operations.json',data:Buffer.from('{"operations":{}}')}
 ];
 for(const x of contents)addFile(W.join(stage,...x.path.split('/')),x.data);
 const hashes=Object.fromEntries(contents.map(x=>[x.path,sha(x.data)]));
 addFile(W.join(stage,'host.json'),JSON.stringify({
  controllerSourceSha:target,controllerFiles:hashes,owner:{secret:'PRIVATE'}
 }));
 const manifest={installedSha:before,targetSha:target,
  allowFiles:contents.map(x=>({path:x.path,sha256:hashes[x.path]}))};
 const manifestBytes=Buffer.from(JSON.stringify(manifest));
 addFile(approved,JSON.stringify({issue:{requestId:id,targetControllerSha:target,
  approvalManifestSha256:sha(manifestBytes)},manifestRawBase64:manifestBytes.toString('base64')}));
 const unsafe=new Set();
 const io={
  lstatSync(p){
   const key=W.normalize(p),isDir=dirs.has(key),b=files.get(key);
   if(!isDir&&!b){const err=Error('not found');err.code='ENOENT';throw err;}
   return {isFile:()=>!!b,isDirectory:()=>isDir,
    isSymbolicLink:()=>unsafe.has(key),nlink:1,size:b?.length??0,
    ino:123,dev:1,mtimeMs:50,ctimeMs:50};
  },
  readdirSync(p){const a=dirs.get(W.normalize(p));if(!a)throw Error('not directory');return [...a];},
  readFileSync(p){const b=files.get(W.normalize(p));if(!b)throw Error('not file');return Buffer.from(b);}
 };
 return {io,files,dirs,unsafe,stage,approved};
}
test('pinned and complete original Stage tree is read-only verified',()=>{
 const x=inspect7735StageContentReadonly({io:scenario().io});
 assert.equal(x.status,'OBSERVED');
 assert.equal(x.code,'PINNED_STAGE_CONTENT_READONLY_VERIFIED');
 assert.equal(x.stageFileCount,3);
 assert.match(x.stageTreeSha256,/^[a-f0-9]{64}$/);
 assert.equal(x.sourcePinned,true);
 assert.equal(x.archiveAuthorized,false);
 assert.equal(x.executionAuthorized,false);
 assert.equal(x.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(x),/PRIVATE|operations\.mjs|owner/);
});
test('extra staged file, symlink, and hard failures never authorize archiving',()=>{
 for(const change of [
  x=>x.dirs.get(x.stage).push('unknown.txt'),
  x=>x.unsafe.add(x.stage),
  x=>x.unsafe.add(W.join(x.stage,'controller','entry.mjs')),
  x=>x.files.delete(x.approved),
  x=>x.files.set(W.join(x.stage,'controller','entry.mjs'),Buffer.from('tampered')),
  x=>x.files.set(W.join(x.stage,'host.json'),Buffer.from('{"controllerSourceSha":"bad"}'))
 ]){
  const x=scenario();change(x);
  const out=inspect7735StageContentReadonly({io:x.io});
  assert.equal(out.status,'UNVERIFIED');
  assert.equal(out.archiveAuthorized,false);
  assert.equal(out.operationalWrites,0);
 }
});
test('no local directory or valid approval fails closed',()=>{
 const r=inspect7735StageContentReadonly({io:{lstatSync:()=>{throw Error('missing');}}});
 assert.equal(r.status,'UNVERIFIED');
 assert.equal(r.stageTreeSha256,null);
});

test('Owner archive inventory exposes only verified path and digest rows',()=>{
 const x=inspect7735StageArchiveEvidence({io:scenario().io});
 assert.equal(x.status,'OBSERVED');
 assert.equal(x.files.length,3);
 assert.ok(x.files.every(row=>/^(controller\\/[a-z0-9-]+\\.mjs|config\\/operations\\.json)$/.test(row.path)&&
  /^[a-f0-9]{64}$/.test(row.sha256)&&row.exactPinnedBytes===true&&
  row.safeFile===true&&row.nonHardlinked===true));
 assert.doesNotMatch(JSON.stringify(x),/PRIVATE|owner/);
 assert.equal(x.archiveAuthorized,false);
 assert.equal(x.operationalWrites,0);
});
