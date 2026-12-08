import {WRITER_INSERTION_CONTRACT_VERSION} from '../controller/preimage-manifest-contract.mjs';
// Hash-bound proof that Native B uses exactly the AFTER bytes observed by A.
// No host access, mutation, fallback or weakening of the Native effect schema.
const fail=()=>{throw Object.assign(Error('WRITER_NATIVE_AFTER_PREVIEW_RECEIPT_STOP'),{code:'WRITER_NATIVE_AFTER_PREVIEW_RECEIPT_STOP'});};
export function assertNativeAfterPreviewEvidence({effect,aScope,ledger,plan}={}){
 const files=effect?.files,scopeFiles=aScope?.files,scoped=ledger?.report?.result?.scopedPreimage;
 const status=scoped?.nativeAfterStatus;
 if(!Array.isArray(files)||!Array.isArray(scopeFiles)||!Array.isArray(scoped?.files)||
  !plan||typeof plan.source!=='string'||!plan.previousSelector)return fail();
 const insertions=files.filter(f=>Object.hasOwn(f,'insertions'));
 const approved=scopeFiles.filter(f=>Object.hasOwn(f,'nativeAfter'));
 if(insertions.length<1||insertions.length!==approved.length||
  status?.status!=='PASS'||status.nativeSourceSha!==plan.source||status.candidateSourceSha!==effect.candidateSourceSha||
  status.nativeManifestSha256!==plan.previousSelector.manifestSha256)return fail();
 // Legacy valid A evidence remains reusable; explicit future versions cannot
 // silently pass an older B implementation. This applies only to this effect.
 if(status.insertionContractVersion!==undefined&&status.insertionContractVersion!==WRITER_INSERTION_CONTRACT_VERSION)throw Object.assign(Error('WRITER_NATIVE_AFTER_CONTRACT_VERSION_STOP'),{code:'WRITER_NATIVE_AFTER_CONTRACT_VERSION_STOP'});
 const seen=new Set();
 for(const f of insertions){
  if(seen.has(f.path))return fail();seen.add(f.path);
  const a=approved.filter(x=>x.path===f.path),o=scoped.files.filter(x=>x.path===f.path),p=plan.overlay.filter(x=>x.path===f.path);
  if(a.length!==1||o.length!==1||p.length!==1||a[0].change!=='M'||
   a[0].nativeAfter?.insertions===undefined||
   JSON.stringify(a[0].nativeAfter.insertions)!==JSON.stringify(f.insertions))return fail();
  const observed=o[0].nativeAfter;
  if(observed?.path!==f.path||observed.nativeSourceSha!==plan.source||
   observed.nativeManifestSha256!==plan.previousSelector.manifestSha256||
   observed.beforeSha256!==p[0].beforeSha256||
   observed.candidateSha256!==f.candidateSha256||
   observed.afterSha256!==f.afterSha256||
   !/^[a-f0-9]{64}$/.test(observed.beforeSha256??'')||
   !/^[a-f0-9]{64}$/.test(observed.candidateSha256??'')||
   !/^[a-f0-9]{64}$/.test(observed.afterSha256??''))return fail();
 }
 return true;
}
