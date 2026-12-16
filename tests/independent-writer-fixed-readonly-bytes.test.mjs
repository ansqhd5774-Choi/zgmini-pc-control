import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {readFixedReadonlyBytes} from '../tools/independent-writer/fixed-readonly-bytes.mjs';

function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fixed-readonly-'));
 const allowed=path.join(dir,'allowed'),outside=path.join(dir,'outside');
 fs.mkdirSync(allowed);fs.mkdirSync(outside);
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const file=path.join(allowed,'snapshot.json');
 const read=(override={})=>readFixedReadonlyBytes(file,{
  verifiedRoot:allowed,maxBytes:2048,...override
 });
 return {dir,allowed,outside,file,read};
}
test('fixed bounded file returns only exact bytes without writing',t=>{
 const f=fixture(t),value='{"source":"KNOWN"}';
 fs.writeFileSync(f.file,value);
 const before=fs.statSync(f.file);
 const calls={lstat:0,fstat:0};
 const fileSystem={
  ...fs,
  lstatSync(target,options){
   calls.lstat++;
   return fs.lstatSync(target,options);
  },
  fstatSync(fd,options){
   calls.fstat++;
   return fs.fstatSync(fd,options);
  },
 };
 const result=f.read({fileSystem});
 assert.equal(result.ok,true,JSON.stringify({reason:result.reason,file:f.file,root:f.allowed,realpath:fs.realpathSync.native(f.file)}));
 assert.equal(result.bytes.toString('utf8'),value);
 assert.equal(calls.lstat,1,'normal read must take one initial lstat snapshot');
 assert.equal(calls.fstat,2,'successful read must take one open and one post-read fstat snapshot');
 const after=fs.statSync(f.file);
 assert.equal(before.size,after.size);
 assert.equal(before.mtimeMs,after.mtimeMs);
});
test('missing, empty and oversized files cannot be read',t=>{
 const f=fixture(t);
 assert.deepEqual(f.read(),{ok:false,reason:'MISSING'});
 fs.writeFileSync(f.file,'');
 assert.equal(f.read().reason,'SIZE_INVALID');
 fs.writeFileSync(f.file,'x'.repeat(2049));
 assert.equal(f.read().reason,'SIZE_INVALID');
});
test('outside-root and relative paths cannot be read',t=>{
 const f=fixture(t);
 const privateFile=path.join(f.outside,'private.json');
 fs.writeFileSync(privateFile,'PRIVATE_CREDENTIAL_DO_NOT_LEAK');
 const result=readFixedReadonlyBytes(privateFile,{
  verifiedRoot:f.allowed,maxBytes:2048});
 assert.deepEqual(result,{ok:false,reason:'UNSAFE_FILE'});
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE_CREDENTIAL/);
 assert.equal(readFixedReadonlyBytes('relative.json',{
  verifiedRoot:f.allowed,maxBytes:2048}).reason,'UNSAFE_FILE');
});
test('symlinks cannot read outside-root private files',t=>{
 const f=fixture(t);
 const privateFile=path.join(f.outside,'private.json');
 fs.writeFileSync(privateFile,'PRIVATE_CREDENTIAL_DO_NOT_LEAK');
 try{fs.symlinkSync(privateFile,f.file);}
 catch(error){
  if(process.platform==='win32'&&['EPERM','EACCES'].includes(error.code)){
   t.skip(`SYMLINK_UNVERIFIED: Windows symlink creation denied (${error.code})`);
   return;
  }
  throw error;
 }
 const symlink=f.read();
 assert.deepEqual(symlink,{ok:false,reason:'UNSAFE_FILE'});
 assert.doesNotMatch(JSON.stringify(symlink),/PRIVATE_CREDENTIAL/);
});
test('rejects short read and changed inode before exposing bytes',t=>{
 const f=fixture(t);fs.writeFileSync(f.file,'{"safe":true}');
 const truncated={...fs,readSync:()=>0};
 assert.deepEqual(f.read({fileSystem:truncated}),{ok:false,reason:'SHORT_READ'});
 const swapped={...fs,fstatSync:(fd,options)=>{
  const s=fs.fstatSync(fd,options);
  return Object.assign(Object.create(s),{ino:typeof s.ino==='bigint'?s.ino+1n:s.ino+1});
 }};
 assert.deepEqual(f.read({fileSystem:swapped}),{ok:false,reason:'CHANGED_DURING_READ'});
});
test('rejects mutation detected after the file was read',t=>{
 const f=fixture(t);fs.writeFileSync(f.file,'{"safe":true}');
 let calls=0;
 const changed={...fs,fstatSync:(fd,options)=>{
  const s=fs.fstatSync(fd,options);
  calls++;
  return calls===1?s:Object.assign(Object.create(s),{size:typeof s.size==='bigint'?s.size+1n:s.size+1});
 }};
 assert.deepEqual(f.read({fileSystem:changed}),{ok:false,reason:'CHANGED_DURING_READ'});
});
test('opened handle with invalid size retains the original size error classification',t=>{
 const f=fixture(t);fs.writeFileSync(f.file,'{"safe":true}');
 const stable=(s,extra={})=>Object.assign(Object.create(s),{
  dev:1,ino:101,...extra
 });
 const oversized={
  ...fs,
  lstatSync:file=>stable(fs.lstatSync(file)),
  fstatSync:fd=>stable(fs.fstatSync(fd),{size:2049})
 };
 assert.deepEqual(f.read({fileSystem:oversized}),{ok:false,reason:'SIZE_INVALID'});
 const empty={
  ...fs,
  lstatSync:file=>stable(fs.lstatSync(file)),
  fstatSync:fd=>stable(fs.fstatSync(fd),{size:0})
 };
 assert.deepEqual(f.read({fileSystem:empty}),{ok:false,reason:'SIZE_INVALID'});
});
test('malformed options and forced I/O errors fail without source leakage',t=>{
 const f=fixture(t);fs.writeFileSync(f.file,'PRIVATE_VALUE');
 assert.equal(f.read({maxBytes:0}).reason,'UNSAFE_FILE');
 assert.equal(f.read({verifiedRoot:null}).reason,'UNSAFE_FILE');
 const inaccessible={
  ...fs,
  lstatSync:file=>Object.assign(Object.create(fs.lstatSync(file)),{dev:1,ino:101}),
  openSync:()=>{const err=Error('access denied');err.code='EACCES';throw err;}
 };
 const out=f.read({fileSystem:inaccessible});
 assert.deepEqual(out,{ok:false,reason:'UNREADABLE'});
 assert.doesNotMatch(JSON.stringify(out),/PRIVATE_VALUE/);
});



test('Windows reads fail closed when stable file identity is unavailable',t=>{
 if(process.platform!=='win32'){t.skip('WINDOWS_FILE_ID_REQUIRED');return;}
 const f=fixture(t);fs.writeFileSync(f.file,'KNOWN_BYTES');
 const noIdentity={
  ...fs,
  lstatSync:file=>Object.assign(Object.create(fs.lstatSync(file)),{ino:0}),
 };
 assert.deepEqual(f.read({fileSystem:noIdentity}),{
  ok:false,reason:'FILE_ID_UNAVAILABLE'
 });
});

test('Windows directory-junction swap after realpath and before open fails closed on handle identity',t=>{
 if(process.platform!=='win32'){t.skip('WINDOWS_REPARSE_RACE_REQUIRED');return;}
 const f=fixture(t);
 const nested=path.join(f.allowed,'nested');
 const parked=path.join(f.allowed,'nested.original');
 const file=path.join(nested,'snapshot.json');
 const outsideFile=path.join(f.outside,'snapshot.json');
 fs.mkdirSync(nested);
 const insideBytes=Buffer.alloc(64,0x49);
 const outsideBytes=Buffer.alloc(64,0x4f);
 fs.writeFileSync(file,insideBytes);
 fs.writeFileSync(outsideFile,outsideBytes);

 const before=fs.lstatSync(file,{bigint:true});
 const outside=fs.statSync(outsideFile,{bigint:true});
 const fd=fs.openSync(outsideFile,'r');
 let opened;
 try{opened=fs.fstatSync(fd,{bigint:true});}finally{fs.closeSync(fd);}
 const hasFileId=s=>typeof s?.dev==='bigint'&&typeof s?.ino==='bigint'&&s.ino>0n;
 const identityAvailable=hasFileId(opened);
 assert.ok(hasFileId(before),
  'Windows lstat BigInt stats must expose a stable volume/file identity');
 if(identityAvailable){
  assert.notEqual(before.ino,outside.ino,
   'same-volume files must have different file identities');
 }
 t.diagnostic('WINDOWS_HANDLE_IDENTITY='+(identityAvailable?'AVAILABLE_BIGINT':'UNAVAILABLE_FAIL_CLOSED'));

 let swapped=false;
 let lstatCalls=0;
 let fstatCalls=0;
 const fileSystem={
  lstatSync(target,options){
   lstatCalls++;
   return fs.lstatSync(target,options);
  },
  realpathSync:{native:fs.realpathSync.native.bind(fs)},
  openSync(target,flags){
   if(!swapped&&path.resolve(target).toLowerCase()===path.resolve(file).toLowerCase()){
    // The helper has completed lstat + realpath containment at this point.
    // Replace only the intermediate directory with a junction before CreateFile/open.
    fs.renameSync(nested,parked);
    fs.symlinkSync(f.outside,nested,'junction');
    swapped=true;
   }
   return fs.openSync(target,flags);
  },
  fstatSync(fd,options){
   fstatCalls++;
   return fs.fstatSync(fd,options);
  },
  readSync:fs.readSync.bind(fs),
  closeSync:fs.closeSync.bind(fs),
 };

 let result;
 try{
  result=readFixedReadonlyBytes(file,{
   fileSystem,verifiedRoot:f.allowed,minBytes:1,maxBytes:2048
  });
 }finally{
  if(swapped){
   fs.rmSync(nested,{recursive:true,force:true});
   fs.renameSync(parked,nested);
  }
 }
 assert.equal(lstatCalls,1,'file type, size and identity must come from one lstat snapshot');
 assert.equal(fstatCalls,1,'opened-handle identity mismatch must stop before any read/post-read fstat');
 assert.equal(swapped,true,'race hook must replace the directory before open');
 assert.deepEqual(result,{
  ok:false,
  reason:identityAvailable?'CHANGED_DURING_READ':'FILE_ID_UNAVAILABLE'
 });
 assert.equal(Object.hasOwn(result,'bytes'),false);
});
