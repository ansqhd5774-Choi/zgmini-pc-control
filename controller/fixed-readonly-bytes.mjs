import fs from 'node:fs';
import path from 'node:path';

// Only call with a fixed, caller-owned file path under an already verified root.
// This module does not discover paths, interpret secrets or validate domain JSON.
const failure=reason=>({ok:false,reason});
const hasStableWindowsFileId=stats=>{
 const validDevice=v=>(typeof v==='bigint'&&v>=0n)||Number.isSafeInteger(v);
 const validFile=v=>(typeof v==='bigint'&&v>0n)||(Number.isSafeInteger(v)&&v>0);
 return validDevice(stats?.dev)&&validFile(stats?.ino);
};
const sameFileId=(left,right)=>{
 const asBigInt=v=>typeof v==='bigint'?v:
  Number.isSafeInteger(v)?BigInt(v):null;
 const leftDev=asBigInt(left?.dev),rightDev=asBigInt(right?.dev);
 const leftIno=asBigInt(left?.ino),rightIno=asBigInt(right?.ino);
 return leftDev!==null&&rightDev!==null&&leftIno!==null&&rightIno!==null&&
  leftDev===rightDev&&leftIno===rightIno;
};
const inside=(root,file)=>{
 const rel=path.relative(root,file);
 return rel!==''&&rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel);
};

export function readFixedReadonlyBytes(file,{
 fileSystem=fs,verifiedRoot,minBytes=1,maxBytes
}={}){
 if(typeof file!=='string'||!path.isAbsolute(file)||
  typeof verifiedRoot!=='string'||!path.isAbsolute(verifiedRoot)||
  !Number.isSafeInteger(minBytes)||minBytes<1||
  !Number.isSafeInteger(maxBytes)||maxBytes<minBytes)
  return failure('UNSAFE_FILE');
 let initial,resolved,initialIdentity;
 try{
  // On Windows, take file type, size and 64-bit identity from one lstat snapshot.
  // A second lstat would create an avoidable replacement window before realpath/open.
  initial=fileSystem.lstatSync(file,process.platform==='win32'?{bigint:true}:undefined);
  if(process.platform==='win32')initialIdentity=initial;
 }
 catch(error){return failure(error?.code==='ENOENT'?'MISSING':'UNREADABLE');}
 if(!initial.isFile()||initial.isSymbolicLink())return failure('UNSAFE_FILE');
 // Windows does not expose O_NOFOLLOW through Node's supported open flags.
 // Require a usable volume/file identity before path resolution and compare it
 // with the opened handle so a reparse-point swap between realpath and open fails closed.
 if(process.platform==='win32'&&!hasStableWindowsFileId(initialIdentity))
  return failure('FILE_ID_UNAVAILABLE');
 const initialSize=typeof initial.size==='bigint'?
  (initial.size<=BigInt(Number.MAX_SAFE_INTEGER)?Number(initial.size):NaN):initial.size;
 if(!Number.isSafeInteger(initialSize)||initialSize<minBytes||initialSize>maxBytes)
  return failure('SIZE_INVALID');
 let canonicalRoot;
 try{
  const realpath=fileSystem.realpathSync.native??fileSystem.realpathSync;
  // Resolve both values before containment comparison. Windows may return an
  // 8.3 short name for the caller's root and a long name for the file; those
  // are the same directory and must not be mistaken for an outside path.
  canonicalRoot=realpath(verifiedRoot);
  resolved=realpath(file);
  if(!inside(canonicalRoot,resolved))return failure('UNSAFE_FILE');
 }catch{return failure('UNSAFE_FILE');}
 let fd;
 try{
  const flags=process.platform==='win32'?'r':
   fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW??0);
  fd=fileSystem.openSync(file,flags);
  const opened=fileSystem.fstatSync(fd);
  const openedIdentity=process.platform==='win32'?
   fileSystem.fstatSync(fd,{bigint:true}):null;
  if(process.platform==='win32'&&!hasStableWindowsFileId(openedIdentity))
   return failure('FILE_ID_UNAVAILABLE');
  if(!opened.isFile()||opened.size<minBytes||opened.size>maxBytes)
   return failure('SIZE_INVALID');
  if(opened.size!==initialSize||
   (process.platform==='win32'?!sameFileId(initialIdentity,openedIdentity):
    ((initial.ino!==undefined&&opened.ino!==undefined&&initial.ino!==opened.ino)||
     (initial.dev!==undefined&&opened.dev!==undefined&&initial.dev!==opened.dev))))
   return failure('CHANGED_DURING_READ');
  const bytes=Buffer.alloc(opened.size);
  let total=0;
  while(total<bytes.length){
   const read=fileSystem.readSync(fd,bytes,total,bytes.length-total,total);
   if(!Number.isSafeInteger(read)||read<=0)break;
   total+=read;
  }
  if(total!==bytes.length)return failure('SHORT_READ');
  const after=fileSystem.fstatSync(fd);
  const afterIdentity=process.platform==='win32'?
   fileSystem.fstatSync(fd,{bigint:true}):null;
  if(process.platform==='win32'&&!hasStableWindowsFileId(afterIdentity))
   return failure('FILE_ID_UNAVAILABLE');
  if(!after.isFile()||after.size!==opened.size||
   (process.platform==='win32'?!sameFileId(openedIdentity,afterIdentity):
    ((opened.ino!==undefined&&after.ino!==undefined&&opened.ino!==after.ino)||
     (opened.dev!==undefined&&after.dev!==undefined&&opened.dev!==after.dev)))||
   (Number.isFinite(opened.mtimeMs)&&Number.isFinite(after.mtimeMs)&&
     opened.mtimeMs!==after.mtimeMs))
   return failure('CHANGED_DURING_READ');
  return {ok:true,bytes};
 }catch(error){
  if(error?.code==='ELOOP')return failure('UNSAFE_FILE');
  return failure('UNREADABLE');
 }finally{
  if(fd!==undefined)try{fileSystem.closeSync(fd);}catch{}
 }
}

