// Draft-only independent effect approval shape. This is NOT an authenticator,
// receiver, authorization decision or installer. Never wire into production.
import {createHash} from 'node:crypto';
import {V3} from './v3-preimage-6876.mjs';

export const EFFECT_SCHEMA='ZGMINI_ARCHIVE_SUCCESSOR_EFFECT_DRAFT_6876_V1';
export const REQUEST_SCHEMA='ZGMINI_ARCHIVE_SUCCESSOR_EFFECT_REQUEST_DRAFT_6876_V1';
export const REPOSITORY='ansqhd5774-Choi/zgmini-pc-control';
export const TARGET=String.raw`E:\ZGmini\data\pc-writer\archive-sidecar-r7\archive-run.mjs`;
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const REQUEST_KEYS=['schema','requestId','repository','effectManifestPath','effectManifestSha256','controlHead'];
const MANIFEST_KEYS=['schema','approvalStatus','requestId','repository','effect','target','beforeSha256','afterSha256','rollbackSha256','candidateCommit','candidateSourceSha','installedHead','installedConfigSource','taskDefinitionSha256','wrapperSha256','expiresAtMs','runCount','allowProviderCalls','allowDbChanges','allowD1Writes','allowTaskChanges'];
const blocked=(reason)=>({status:'BLOCKED',effectAuthorized:false,reason});
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const digest=b=>createHash('sha256').update(b).digest('hex');

// Request body shape is separate from the existing Sidecar B issue contract.
// Caller must separately prove event origin, actor, label, immutable control
// checkout and manifest bytes through a newly reviewed workflow.
export function projectEffectRequest(request,manifestBytes,controlHead){
 if(!exact(request,REQUEST_KEYS))return blocked('REQUEST_FIELDS');
 if(request.schema!==REQUEST_SCHEMA||!UUID.test(request.requestId??'')||
  request.repository!==REPOSITORY||
  typeof request.effectManifestPath!=='string'||
  !/^approvals\/archive-successor\/[a-z0-9][a-z0-9._-]{0,95}\.json$/.test(request.effectManifestPath)||
  !SHA64.test(request.effectManifestSha256??'')||
  !SHA40.test(controlHead??'')||request.controlHead!==controlHead)
  return blocked('REQUEST_SCOPE');
 if(!Buffer.isBuffer(manifestBytes)||manifestBytes.length<100||manifestBytes.length>8192||
  digest(manifestBytes)!==request.effectManifestSha256)return blocked('MANIFEST_BYTES');
 let manifest;
 try{manifest=JSON.parse(manifestBytes.toString('utf8'));}catch{return blocked('MANIFEST_JSON');}
 const projection=projectEffectManifest(manifest,controlHead);
 if(projection.status!=='DRAFT_SHAPE_VALID'||manifest.requestId!==request.requestId)
  return blocked('MANIFEST_SCOPE');
 return {status:'DRAFT_REQUEST_SHAPE_VALID',effectAuthorized:false,manifest};
}

// A DRAFT_FOR_INDEPENDENT_REVIEW value is deliberately required. No boolean
// or status in this document can grant approval; cryptographic/organizational
// authorization remains an unimplemented external prerequisite.
export function projectEffectManifest(m,controlHead,nowMs=Date.now()){
 if(!exact(m,MANIFEST_KEYS))return blocked('MANIFEST_FIELDS');
 if(m.schema!==EFFECT_SCHEMA||m.approvalStatus!=='DRAFT_FOR_INDEPENDENT_REVIEW'||
  !UUID.test(m.requestId??'')||m.repository!==REPOSITORY||
  m.effect!=='REPLACE_ARCHIVE_RUN_SOURCE_ONLY'||
  m.target!==TARGET||m.beforeSha256!==V3||m.rollbackSha256!==V3||
  !SHA64.test(m.afterSha256??'')||m.afterSha256===V3||
  !SHA40.test(m.candidateCommit??'')||!SHA40.test(m.candidateSourceSha??'')||
  !SHA40.test(m.installedHead??'')||m.installedHead!==m.installedConfigSource||
  !SHA40.test(controlHead??'')||m.candidateCommit!==controlHead||
  !SHA64.test(m.taskDefinitionSha256??'')||!SHA64.test(m.wrapperSha256??'')||
  !Number.isSafeInteger(nowMs)||nowMs<0||!Number.isSafeInteger(m.expiresAtMs)||
  m.expiresAtMs<=nowMs||m.expiresAtMs-nowMs>24*60*60*1000||
  m.runCount!==1||
  !['allowProviderCalls','allowDbChanges','allowD1Writes','allowTaskChanges'].every(k=>m[k]===false))
  return blocked('MANIFEST_SCOPE');
 return {status:'DRAFT_SHAPE_VALID',effectAuthorized:false};
}

export function projectApprovedCandidate(m,bytes,controlHead,nowMs=Date.now()){
 const shape=projectEffectManifest(m,controlHead,nowMs);
 if(shape.status!=='DRAFT_SHAPE_VALID')return shape;
 if(!Buffer.isBuffer(bytes)||bytes.length===0||bytes.length>131072||
  digest(bytes)!==m.afterSha256)return blocked('CANDIDATE_BYTES');
 return {status:'DRAFT_BYTES_MATCH',effectAuthorized:false};
}
