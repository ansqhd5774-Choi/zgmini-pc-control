// Source-only Legacy effect validation. No execution authority or receiver route.
import {isWriterPreparationFile,SOURCE_REPO} from './contract.mjs';
export const LEGACY_EFFECT_SCHEMA='ZGMINI_WRITER_LEGACY_EFFECT_V1';
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
const keys=['schema','mode','sourceRepository','candidateSourceSha','preimageIssueNumber','preimageRequestId','preimageManifestPath','preimageManifestSha256','preimageExecutionSha','files'];
const sha40=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const sha64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export function validateLegacyEffect(e){
 need(e&&typeof e==='object'&&!Array.isArray(e)&&Object.keys(e).length===keys.length&&keys.every(k=>Object.hasOwn(e,k))&&e.schema===LEGACY_EFFECT_SCHEMA&&e.mode==='ACTIVATE'&&e.sourceRepository===SOURCE_REPO&&sha40(e.candidateSourceSha)&&Number.isSafeInteger(e.preimageIssueNumber)&&e.preimageIssueNumber>0&&typeof e.preimageRequestId==='string'&&/^[a-z0-9][a-z0-9-]{7,79}$/.test(e.preimageRequestId)&&typeof e.preimageManifestPath==='string'&&/^approvals\/writer-preimage\/[a-z0-9-]+\.json$/.test(e.preimageManifestPath)&&sha64(e.preimageManifestSha256)&&sha40(e.preimageExecutionSha)&&Array.isArray(e.files)&&e.files.length>=1&&e.files.length<=32,'WRITER_LEGACY_EFFECT_SCOPE_STOP');
 // First effect supports exact replacements only; no additions or insertions.
 need(e.files.every(f=>f&&typeof f==='object'&&Object.keys(f).length===3&&['path','change','afterSha256'].every(k=>Object.hasOwn(f,k))&&f.change==='M'&&sha64(f.afterSha256)&&isWriterPreparationFile(f)),'WRITER_LEGACY_FILE_SCOPE_STOP');
 need(new Set(e.files.map(f=>f.path.toLowerCase())).size===e.files.length,'WRITER_LEGACY_FILE_SCOPE_STOP');
 return e;
}
// This check does not authenticate an A receipt. Receiver must authenticate it
// through the existing contract before calling this pure scope comparison.
export function assertLegacyEffectScope(e,{request,scope,result}={}){
 validateLegacyEffect(e);
 need(request?.sourceSha===e.candidateSourceSha&&request?.requestId===e.preimageRequestId&&request?.preimageManifestPath===e.preimageManifestPath&&request?.preimageManifestSha256===e.preimageManifestSha256&&scope?.manifestPath===e.preimageManifestPath&&scope?.manifestSha256===e.preimageManifestSha256&&Array.isArray(scope.files)&&Array.isArray(result?.scopedPreimage?.files)&&scope.files.length===e.files.length&&result.scopedPreimage.files.length===e.files.length,'WRITER_LEGACY_A_SCOPE_STOP');
 for(const f of e.files){
  const a=scope.files.filter(x=>x.path===f.path&&x.change===f.change);
  const b=result.scopedPreimage.files.filter(x=>x.path===f.path&&x.expectedEffect===f.change);
  need(a.length===1&&b.length===1&&b[0].exists===true&&b[0].state==='PRESENT'&&b[0].trackedDirty===false&&sha64(b[0].sha256),'WRITER_LEGACY_A_SCOPE_STOP');
 }
 return e;
}
