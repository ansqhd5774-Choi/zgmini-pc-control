import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readNativeCoreSnapshotSync} from './core-native-readonly.mjs';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
export const TARGETS=Object.freeze([
 'lib/company-facts-archive-readonly.mjs',
 'scripts/pc-writer/collect-local.mjs',
 'scripts/pc-writer/company-stored-registry-readonly.mjs',
 'scripts/pc-writer/company-submissions-core-bridge.mjs',
 'lib/company-analysis-v4/form4.mjs'
]);
const effects={operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
const unknown=()=>({status:'STATE_UNKNOWN',code:'NATIVE_2782_FILE_EVIDENCE_UNVERIFIED',...effects});
const hash=b=>createHash('sha256').update(b).digest('hex');
export function inspect2782NativeFiles({snapshot=readNativeCoreSnapshotSync,rootFor=sha=>path.join('E:/ZGmini/projects/core-releases',sha),io=fs,read=readFixedReadonlyBytes}={}){
 try{
 const get=()=>{
 const s=snapshot({includeInventory:true}),d=s.nativeCore?.selected,i=s.selectedReleaseInventory;
 if(s.nativeCore?.status!=='PASS'||d?.status!=='VERIFIED'||i?.status!=='PASS'||i.scope!=='NATIVE_RELEASE_MANIFEST_ONLY'||! /^[a-f0-9]{40}$/.test(d.sourceSha)||! /^[a-f0-9]{64}$/.test(d.manifestSha256)||!d.requestId||i.sourceSha!==d.sourceSha||i.manifestSha256!==d.manifestSha256||!Array.isArray(i.files)||i.fileCount!==i.files.length||hash(JSON.stringify(i.files))!==i.inventorySha256)throw Error();
 return {d,i};
 };
 const a=get(),root=rootFor(a.d.sourceSha),real=io.realpathSync.native??io.realpathSync;
 const canonical=real(root);
 if(io.lstatSync(root).isSymbolicLink()||!io.lstatSync(root).isDirectory())throw Error();
 const rows=new Map();
 for(const f of a.i.files){const k=f.path.toLowerCase();if(rows.has(k))throw Error();rows.set(k,f);}
 const observe=()=>TARGETS.map(relative=>{
 const row=rows.get(relative.toLowerCase());
 if(row&&row.path!==relative)throw Error();
 let current=root;
 const parts=relative.split('/');
 for(let n=0;n<parts.length;n++){
 current=path.join(current,parts[n]);
 let st;
 try{st=io.lstatSync(current);}catch(e){if(e.code==='ENOENT'&&!row)return {path:relative,state:'ABSENT',effect:'A',sha256:null};throw e;}
 if(st.isSymbolicLink()||real(current)!==path.join(canonical,...parts.slice(0,n+1)))throw Error();
 if(n<parts.length-1&&!st.isDirectory())throw Error();
 if(n===parts.length-1&&!st.isFile())throw Error();
 }
 if(!row)throw Error();
 const result=read(current,{verifiedRoot:root,minBytes:1,maxBytes:16*1024*1024,fileSystem:io});
 if(!result.ok||result.bytes.length!==row.size||hash(result.bytes)!==row.sha256)throw Error();
 return {path:relative,state:'PRESENT',effect:'M',sha256:row.sha256,size:row.size};
 });
 const files=observe(),z=get();
 if(JSON.stringify(a.d)!==JSON.stringify(z.d)||a.i.inventorySha256!==z.i.inventorySha256||JSON.stringify(files)!==JSON.stringify(observe()))return unknown();
 const result={status:'PASS',code:'NATIVE_2782_FILE_EVIDENCE_VERIFIED',selectionScope:'SELECTED_NOT_ACTIVE_PROCESS',sourceSha:a.d.sourceSha,manifestSha256:a.d.manifestSha256,requestId:a.d.requestId,files,...effects};
 return Buffer.byteLength(JSON.stringify(result))<=8192?result:unknown();
 }catch{return unknown();}
}
