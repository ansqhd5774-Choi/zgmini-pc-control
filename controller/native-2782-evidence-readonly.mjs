import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {readHistorical2782SnapshotSync} from './core-native-readonly.mjs';

const SOURCE='730aae2c51883ee28057cd67f7599ec10f725817';
const MANIFEST='d45f3eee74782e02b724899a0aa60d2b21507b2bafedce6e7dab483c400c27d6';
const REQUEST='pc-2782-native-form4-r2-20261230-01';
const PINS=Object.freeze({
 'lib/company-facts-archive-readonly.mjs':'de83e69c21da1e0c7060ad94dc709bab944f62137d5456b1045ea82a30f00644',
 'scripts/pc-writer/collect-local.mjs':'d24397494ee07aeef2d2be60f1b38e5b72f53111020407fb451b1e3da6a029cc',
 'scripts/pc-writer/company-stored-registry-readonly.mjs':'d0dd28dd2336a3cb968db9a1062cffda98b55fc954fbf7f2ec60bdaa6d846b31',
 'scripts/pc-writer/company-submissions-core-bridge.mjs':'41083a4d10554f85e60de3c2b194a4f809ee07f3da104f0728b3bbee0de5905f'
});
const sha=b=>createHash('sha256').update(b).digest('hex');
const stop=()=>{throw Error('NATIVE_2782_EVIDENCE_UNVERIFIED');};
// Internal evidence only. Never return this object through the public result projector.
export function collectFixed2782Evidence({snapshot=readHistorical2782SnapshotSync,
 root=path.join('E:/ZGmini/projects/core-releases',SOURCE)}={}){
 return collect2782EvidenceInternal({snapshot,root,pins:PINS});
}
// Synthetic fixtures only; production wrapper always supplies immutable pins.
export function collect2782EvidenceInternal({snapshot,root,pins}){
 let evidenceStage='NATIVE_SNAPSHOT_UNVERIFIED';
 const deny=()=>{throw Object.assign(Error('NATIVE_2782_EVIDENCE_UNVERIFIED'),{evidenceStage});};
 const read=(base,relative)=>{
  evidenceStage='NATIVE_PATH_UNVERIFIED';
  if(typeof relative!=='string'||! /^(?:lib|scripts\/pc-writer)\/[a-zA-Z0-9_/-]+\.mjs$/.test(relative)||relative.split('/').some(p=>!p||p==='.'||p==='..'))deny();
  const canonical=fs.realpathSync.native(base);
  if(!fs.lstatSync(base).isDirectory()||fs.lstatSync(base).isSymbolicLink()||path.relative(base,canonical)!=='')deny();
  let current=base;
  for(const part of relative.split('/')){
   current=path.join(current,part);
   let st;try{st=fs.lstatSync(current);}catch{deny();}
   if(st.isSymbolicLink())deny();
   let actual;try{actual=fs.realpathSync.native(current);}catch{deny();}
   if(path.relative(current,actual)!=='')deny();
   if(current===path.join(base,relative)?!st.isFile():!st.isDirectory())deny();
  }
  evidenceStage='NATIVE_FILE_READ_UNVERIFIED';
  const r=readFixedReadonlyBytes(current,{verifiedRoot:base,maxBytes:65536});
  if(!r.ok)deny();return r.bytes;
 };
 const observe=()=>{
  evidenceStage='NATIVE_SNAPSHOT_UNVERIFIED';
  const s=snapshot({includeInventory:true}),d=s?.nativeCore?.historical,i=s?.historicalReleaseInventory;
  if(s?.nativeCore?.status!=='PASS'||d?.status!=='VERIFIED'||d.sourceSha!==SOURCE||d.manifestSha256!==MANIFEST||d.requestId!=='bd3676e7-881d-463d-8fff-d5baf0a46023'||
   i?.status!=='PASS'||i.scope!=='NATIVE_RELEASE_MANIFEST_ONLY'||i.sourceSha!==SOURCE||i.manifestSha256!==MANIFEST||
   !Array.isArray(i.files)||i.fileCount!==i.files.length||sha(JSON.stringify(i.files))!==i.inventorySha256)deny();
  const files=Object.entries(pins).map(([leaf,expected])=>{
   const relative=leaf, rows=i.files.filter(x=>x.path.toLowerCase()===relative.toLowerCase());
   const b=read(root,relative);
   evidenceStage='NATIVE_INVENTORY_SHA256_UNVERIFIED';
   if(rows.length!==1||rows[0].path!==relative||rows[0].sha256!==expected||rows[0].size!==b.length||sha(b)!==expected)deny();
   return {path:relative,sha256:expected,base64:b.toString('base64')};
  });
  return {sourceSha:SOURCE,manifestSha256:MANIFEST,requestId:REQUEST,files,
   releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0};
 };
 const first=observe(),second=observe();evidenceStage='NATIVE_DOUBLE_READ_UNVERIFIED';if(JSON.stringify(first)!==JSON.stringify(second))deny();return first;
}

