import crypto from 'node:crypto';
const MAX_MANIFEST_BYTES=65_536;
const isSha=value=>typeof value==='string'&&/^[a-f0-9]{40}$/.test(value);
const coded=code=>Object.assign(new Error(code),{code});
export function decodeIndependentWriterApprovalBlob(file,relative){
 if(!/^approvals\/writer-(?:preimage|effects)\/[a-z0-9][a-z0-9-]{3,79}\.json$/.test(relative)||
  file?.path!==relative||file.type!=='file'||file.encoding!=='base64'||
  !isSha(file.sha)||typeof file.content!=='string'||file.content.length>MAX_MANIFEST_BYTES*2)
  throw coded('WRITER_B_APPROVAL_BLOB_STOP');
 const encoded=file.content.replace(/\s/g,'');
 if(!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))throw coded('WRITER_B_APPROVAL_BLOB_STOP');
 const bytes=Buffer.from(encoded,'base64');
 if(!bytes.length||bytes.length>MAX_MANIFEST_BYTES||
  crypto.createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex')!==file.sha)
  throw coded('WRITER_B_APPROVAL_BLOB_STOP');
 return bytes;
}

import {createHash} from 'node:crypto';
import {readNativeCoreSnapshotSync} from './core-native-readonly.mjs';
const requireEvidence=(ok,code)=>{if(!ok)throw Error(code);};
const sha=s=>/^[a-f0-9]{40}$/.test(s??'');
function validateNativeCoreEffect(effect){
 requireEvidence(effect?.schema==='ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1'&&effect.mode==='ACTIVATE'&&effect.sourceRepository==='ansqhd5774-Choi/zgmini'&&effect.preimageIssueNumber===8651&&effect.candidateSourceSha==='757f9176e7a60b9f11ba014ff7fe4e257f1d1ea7'&&Array.isArray(effect.files)&&effect.files.length===2,'CORE_EFFECT_SCOPE_MISMATCH');
 const pins=new Map([['worker/korea-rev7-fsc-store.mjs','8bc5dacfcc51dffdbd4aae175720a3b66a2d4715859c0f5806a2ea023505c067'],['scripts/pc-writer/run-local.mjs','a8b8a5cda8282cb197c6a74a5226da49fbdab62dde78710610e93daabea78388']]);
 for(const row of effect.files){requireEvidence(row.change==='M'&&pins.get(row.path)===row.afterSha256,'CORE_EFFECT_SCOPE_MISMATCH');pins.delete(row.path);}
 return effect;
}
export function verifySelectedCoreEffect({effectBytes,approvedEffectSha256,installedCoreSha,candidateSourceSha=installedCoreSha,readSnapshot=readNativeCoreSnapshotSync}){
 requireEvidence(Buffer.isBuffer(effectBytes)&&/^[a-f0-9]{64}$/.test(approvedEffectSha256??'')&&createHash('sha256').update(effectBytes).digest('hex')===approvedEffectSha256,'CORE_EFFECT_HASH_MISMATCH');
 const effect=validateNativeCoreEffect(JSON.parse(effectBytes.toString('utf8')));
 requireEvidence(effect.mode==='ACTIVATE'&&sha(installedCoreSha)&&sha(candidateSourceSha)&&effect.candidateSourceSha===candidateSourceSha&&effect.files.length>0,'CORE_EFFECT_SCOPE_MISMATCH');
 const snapshot=readSnapshot({includeInventory:true}),selected=snapshot?.nativeCore?.selected,local=snapshot?.selectedReleaseInventory;
 requireEvidence(snapshot?.nativeCore?.status==='PASS'&&selected?.status==='VERIFIED'&&selected.sourceSha===installedCoreSha&&local?.status==='PASS'&&local.scope==='NATIVE_RELEASE_MANIFEST_ONLY'&&local.sourceSha===installedCoreSha&&/^[a-f0-9]{64}$/.test(selected.manifestSha256??'')&&local.manifestSha256===selected.manifestSha256&&Array.isArray(local.files)&&local.fileCount===local.files.length&&createHash('sha256').update(JSON.stringify(local.files)).digest('hex')===local.inventorySha256,'CORE_SELECTED_INVENTORY_UNVERIFIED');
 const rows=new Map();
 for(const f of local.files){
  requireEvidence(typeof f.path==='string'&&/^[a-f0-9]{64}$/.test(f.sha256??'')&&!rows.has(f.path.toLowerCase()),'CORE_SELECTED_INVENTORY_INVALID');
  rows.set(f.path.toLowerCase(),f);
 }
 for(const f of effect.files){const actual=rows.get(f.path.toLowerCase());requireEvidence(actual?.path===f.path&&actual.sha256===f.afterSha256,'CORE_INSTALLED_FILE_HASH_MISMATCH');}
 return {status:'CORE_EFFECT_FILES_VERIFIED',checked:effect.files.length,installedCoreSha,manifestSha256:local.manifestSha256,selectionScope:'SELECTED_NOT_ACTIVE_PROCESS',executionAuthorized:false};
}


export function projectApprovedCoreFileEvidence({effectBytes,approvedEffectSha256,installedCoreSha,candidateSourceSha,readSnapshot=readNativeCoreSnapshotSync}){
 const snapshot=readSnapshot({includeInventory:true});
 const verified=verifySelectedCoreEffect({effectBytes,approvedEffectSha256,installedCoreSha,candidateSourceSha,readSnapshot:()=>snapshot});
 const effect=validateNativeCoreEffect(JSON.parse(effectBytes.toString('utf8')));
 const rows=new Map(snapshot.selectedReleaseInventory.files.map(f=>[f.path,f]));
 return {...verified,approvedEffectSha256,files:effect.files.map(f=>({path:f.path,afterSha256:rows.get(f.path).sha256,status:'MATCH'})),operationalWrites:0};
}
