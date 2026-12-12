// R5-10 research candidate only. No I/O, no installation or execution authority.
// Inputs must come from an independently authenticated same-invocation observer.
// A PASS from this predicate alone is never sufficient for an operating effect.
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
const result=(code,eligible=false)=>({eligible,code,executionAuthorized:false,operationalWrites:0});
export function classifyArchiveRetirement({nativeCore:n,invocation:i,publication:p}={}){
 if(n?.mode==='LEGACY'||n?.mode==='LEGACY_WITH_NATIVE_HISTORY')return result('LEGACY_BEHAVIOR_REQUIRED');
 if(n?.mode!=='NATIVE'||n.status!=='PASS'||n.policyEnabled!==true||n.selected?.status!=='VERIFIED')return result('NATIVE_SELECTION_UNVERIFIED');
 const c=n.completed;
 if(c?.status!=='VERIFIED'||c.lineageVerified!==true||c.cycleStatus!=='COMPLETE'||c.collectionExit!==0||c.publicationExit!==0||c.writerStatus!=='VERIFIED'||c.allBusinessDataVerified!==true)return result('NATIVE_COMPLETION_UNVERIFIED');
 // Independent invocation binding is mandatory; do not infer from last-run recency.
 if(i?.bindingVerified!==true||i.childExit!==0||!sha(i.sourceSha)||!hash(i.manifestSha256)||!uuid(i.nativeRunId)||!uuid(i.coreCycleId)||i.sourceSha!==c.sourceSha||i.manifestSha256!==c.manifestSha256||i.nativeRunId!==c.nativeRunId||i.coreCycleId!==c.coreCycleId)return result('INVOCATION_UNVERIFIED');
 if(p?.bindingVerified!==true||p.sourceSha!==c.sourceSha||p.coreCycleId!==c.coreCycleId||p.cnnObservedArchive!=='VERIFIED'||p.cnnCurrentPublication!=='VERIFIED'||!['VERIFIED','UNCHANGED'].includes(p.compositeObserved)||p.compositeObservedPublication!=='VERIFIED'||p.deferredDays!==0)return result('REPLACEMENT_PUBLICATION_UNVERIFIED');
 return result('RETIREMENT_EVIDENCE_ELIGIBLE_ONLY',true);
}
