// Generic fail-closed read-only inspector for selected Native Core release files.
// Targets come exclusively from an approved, hash-pinned preimage manifest.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readNativeCoreSnapshotSync} from './core-native-readonly.mjs';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {validateApprovedPreimageScope} from './preimage-manifest-contract.mjs';

const EFFECTS=Object.freeze({operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false});
const MAX_RESULT_BYTES=16384;
const MAX_FILE_BYTES=16*1024*1024;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const unknown=()=>({status:'STATE_UNKNOWN',code:'NATIVE_CORE_FILES_EVIDENCE_UNVERIFIED',...EFFECTS});

export function inspectNativeCoreFiles({
 approvedPreimageScope,
 snapshot=readNativeCoreSnapshotSync,
 rootFor=sha=>path.join('E:/ZGmini/projects/core-releases',sha),
 io=fs,
 read=readFixedReadonlyBytes,
}={}){
 try{
  const scope=validateApprovedPreimageScope(approvedPreimageScope);
  if(!scope||scope===false)return unknown();
  const get=()=>{
   const s=snapshot({includeInventory:true});
   const d=s?.nativeCore?.selected;
   const i=s?.selectedReleaseInventory;
   if(
    s?.nativeCore?.status!=='PASS'||
    d?.status!=='VERIFIED'||
    i?.status!=='PASS'||
    i.scope!=='NATIVE_RELEASE_MANIFEST_ONLY'||
    !/^[a-f0-9]{40}$/.test(d.sourceSha??'')||
    !/^[a-f0-9]{64}$/.test(d.manifestSha256??'')||
    typeof d.requestId!=='string'||!d.requestId||
    i.sourceSha!==d.sourceSha||
    i.manifestSha256!==d.manifestSha256||
    !Array.isArray(i.files)||
    i.fileCount!==i.files.length||
    hash(JSON.stringify(i.files))!==i.inventorySha256
   )throw Error('NATIVE_CORE_INVENTORY_INVALID');
   return {d,i};
  };
  const before=get();
  const root=rootFor(before.d.sourceSha);
  const real=io.realpathSync.native??io.realpathSync;
  const rootStat=io.lstatSync(root);
  if(rootStat.isSymbolicLink()||!rootStat.isDirectory())return unknown();
  const canonical=real(root);
  const rows=new Map();
  for(const f of before.i.files){
   if(typeof f?.path!=='string')return unknown();
   const k=f.path.toLowerCase();
   if(rows.has(k))return unknown();
   rows.set(k,f);
  }
  const observe=()=>scope.files.map(entry=>{
   const relative=entry.path;
   const row=rows.get(relative.toLowerCase());
   if(row&&row.path!==relative)throw Error('NATIVE_CORE_CASE_COLLISION');
   let current=root;
   const parts=relative.split('/');
   for(let n=0;n<parts.length;n++){
    current=path.join(current,parts[n]);
    let st;
    try{st=io.lstatSync(current);}
    catch(e){
     if(e?.code==='ENOENT'&&!row){
      return {path:relative,state:'ABSENT',effect:'A',sha256:null};
     }
     throw e;
    }
    if(st.isSymbolicLink()||real(current)!==path.join(canonical,...parts.slice(0,n+1))){
     throw Error('NATIVE_CORE_SYMLINK_OR_ESCAPE');
    }
    if(n<parts.length-1&&!st.isDirectory())throw Error('NATIVE_CORE_PARENT_NOT_DIR');
    if(n===parts.length-1&&!st.isFile())throw Error('NATIVE_CORE_TARGET_NOT_FILE');
   }
   if(!row)throw Error('NATIVE_CORE_UNLISTED_FILE');
   const result=read(current,{verifiedRoot:root,minBytes:1,maxBytes:MAX_FILE_BYTES,fileSystem:io});
   if(!result?.ok||result.bytes.length!==row.size||hash(result.bytes)!==row.sha256){
    throw Error('NATIVE_CORE_HASH_MISMATCH');
   }
   return {path:relative,state:'PRESENT',effect:'M',sha256:row.sha256,size:row.size};
  });
  const files=observe();
  const after=get();
  if(
   JSON.stringify(before.d)!==JSON.stringify(after.d)||
   before.i.inventorySha256!==after.i.inventorySha256||
   JSON.stringify(files)!==JSON.stringify(observe())
  )return unknown();
  const out={
   status:'PASS',
   code:'NATIVE_CORE_FILES_EVIDENCE_VERIFIED',
   selectionScope:'SELECTED_NOT_ACTIVE_PROCESS',
   sourceSha:before.d.sourceSha,
   manifestSha256:before.d.manifestSha256,
   requestId:before.d.requestId,
   manifestPath:scope.manifestPath,
   preimageManifestSha256:scope.manifestSha256,
   files,
   ...EFFECTS,
  };
  return Buffer.byteLength(JSON.stringify(out))<=MAX_RESULT_BYTES?out:unknown();
 }catch{
  return unknown();
 }
}
