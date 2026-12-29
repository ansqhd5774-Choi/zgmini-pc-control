import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {readNativeCoreSnapshotSync} from './core-native-readonly.mjs';

const SOURCE='9c5f3bba20bcc00b7caa0d13c3780ee4f3200852';
const MANIFEST='5e292c5b213b6e6472bad9e9e34065f571ae0a1e2101c6ec6f01986886523714';
const REQUEST='7c3d9a21-6f84-4b52-9e17-a8d0c45f263b';
const EFFECT='22691f2cea912741607936ab1e1d4b132426fc51d66e553fec88211c76e0d47e';
const PINS=Object.freeze({
 'sec-guard-runtime-config.mjs':'ce30e4d75571abc2feac1dcd04ef46eb972a04f804c2bdf0b3048950bd7b979c',
 'collection-events.mjs':'c0274d73f035b5c7eacbc0f71a39de4104a5443856793b243fdbaad716af2e8c',
 'provider-endpoint-fingerprint.mjs':'96f5a2107397b64cf9013453e577289287da78fb064242d44d20b3cd4f92f007',
 'release-calendar.mjs':'0b7f683082553fd6364c8dfc7be7f13f37b9332254177227d8934fe7d834c55b',
 'employment-r6-auto-collection.mjs':'4c3840ea88de2c7ad6ba1ee09813ad1f51fdd981dd4db71e40f13857228c7b3a',
 'fsc-2535-cli.mjs':'027f1aea65c9311d0717934db829587544673fc92d083800c208a107ad65207b'
});
const sha=b=>createHash('sha256').update(b).digest('hex');
const stop=()=>{throw Error('NATIVE_8917_EVIDENCE_UNVERIFIED');};
// Internal evidence only. Never return this object through the public result projector.
export function collectFixed8917Evidence({snapshot=readNativeCoreSnapshotSync,
 root=path.join('E:/ZGmini/projects/core-releases',SOURCE),
 home='E:/ZGmini/data/pc-writer'}={}){
 return collect8917EvidenceInternal({snapshot,root,home,pins:PINS});
}
// Synthetic fixtures only; production wrapper always supplies immutable pins.
export function collect8917EvidenceInternal({snapshot,root,home,pins}){
 const read=(base,relative,optional=false)=>{
  const canonical=fs.realpathSync.native(base);
  if(fs.lstatSync(base).isSymbolicLink()||path.relative(base,canonical)!=='')stop();
  let current=base;
  for(const part of relative.split('/')){
   current=path.join(current,part);
   try{const st=fs.lstatSync(current);if(st.isSymbolicLink()||path.relative(current,fs.realpathSync.native(current))!=='')stop();}
   catch(e){if(optional&&e.code==='ENOENT')return null;throw e;}
  }
  const r=readFixedReadonlyBytes(current,{verifiedRoot:base,maxBytes:65536});
  if(!r.ok)stop();return r.bytes;
 };
 const observe=()=>{
  const s=snapshot({includeInventory:true}),d=s?.nativeCore?.selected,i=s?.selectedReleaseInventory;
  if(s?.nativeCore?.status!=='PASS'||d?.status!=='VERIFIED'||d.sourceSha!==SOURCE||d.manifestSha256!==MANIFEST||
   i?.status!=='PASS'||i.scope!=='NATIVE_RELEASE_MANIFEST_ONLY'||i.sourceSha!==SOURCE||i.manifestSha256!==MANIFEST||
   !Array.isArray(i.files)||i.fileCount!==i.files.length||sha(JSON.stringify(i.files))!==i.inventorySha256)stop();
  const files=Object.entries(pins).map(([leaf,expected])=>{
   const relative='scripts/pc-writer/'+leaf, rows=i.files.filter(x=>x.path.toLowerCase()===relative.toLowerCase());
   const b=read(root,relative);
   if(rows.length!==1||rows[0].path!==relative||rows[0].sha256!==expected||rows[0].size!==b.length||sha(b)!==expected)stop();
   return {path:relative,sha256:expected,base64:b.toString('base64')};
  });
  const journal=read(home,'writer-b-install-once/'+REQUEST+'/journal.jsonl',true);
  const claim=read(home,'writer-b-install-once/effect-'+EFFECT+'.json',true);
  const lock=read(home,'writer-source-install.lock',true);
  const state=inspect8917Journal({journal,claim,lock});
  return {sourceSha:SOURCE,manifestSha256:MANIFEST,requestId:REQUEST,effectSha256:EFFECT,files,
   ...state,
   releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0};
 };
 const first=observe(),second=observe();if(JSON.stringify(first)!==JSON.stringify(second))stop();return first;
}

export function inspect8917Journal({journal=null,claim=null,lock=null}={}){
 const c=claim?JSON.parse(claim.toString('utf8')):null;
 if(claim&&(!c||c.schema!=='ZGMINI_WRITER_SCOPED_EFFECT_CLAIM_V1'||c.effectSha256!==EFFECT||c.requestId!==REQUEST))stop();
 const rows=journal?journal.toString('utf8').trimEnd().split('\n').map(JSON.parse):[];
 if(journal&&(rows[0]?.status!=='CLAIMED'||rows.some(x=>!x||typeof x!=='object')))stop();
 return {journal:journal?{sha256:sha(journal),base64:journal.toString('base64'),lastPhase:rows.at(-1)?.phase??rows.at(-1)?.status??null}:null,
 claim:claim?{sha256:sha(claim),owned:true}:null,
 lock:lock?{sha256:sha(lock),owned:lock.toString('utf8')===REQUEST}:null};
}
