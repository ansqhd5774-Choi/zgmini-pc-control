// #5900 isolated reference model v2. NOT production code.
// store.transaction must be synchronous, serializable, durable and atomic in a real adapter.
// proof ports must verify trusted actual evidence; fixture ports are not authentication.
// External effects still need existing resource leases, fencing and reconciliation.
export function createModelV2({store,proof,maxWorkers=3,contracts}){
 const need=(v,c)=>{if(!v)throw Error(c)},copy=v=>JSON.parse(JSON.stringify(v));
 const id=v=>typeof v==='string'&&/^[a-zA-Z0-9._:-]{1,512}$/.test(v);
 const sha=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
 const identity=r=>[r.source,r.closure,r.config,r.manifest,r.compatibility].join(':');
 need(Number.isSafeInteger(maxWorkers)&&maxWorkers>0,'CAPACITY_CONFIG');
 const lanes=copy(contracts),contract=l=>{need(Object.hasOwn(lanes,l),'LANE');return lanes[l]};
 const tx=f=>store.transaction(f),find=(a,k,v)=>a.find(x=>x[k]===v);
 const same=(a,b)=>a&&b&&a.id===b.id&&a.epoch===b.epoch;
 const held=j=>['CLAIMED','UNKNOWN'].includes(j.state);
 const conflict=(a,b)=>a.some(x=>b.some(y=>x.key===y.key&&(x.mode==='write'||y.mode==='write')));
 function prepare(r,e){
  need(sha(r.source,40)&&sha(r.closure,64)&&sha(r.config,64)&&sha(r.manifest,64)&&id(r.compatibility)&&r.id===identity(r),'RELEASE_ID');
  need(proof.release(r,e)===true,'RELEASE_UNVERIFIED');
  return tx(s=>{const old=find(s.releases,'id',r.id);if(old){need(JSON.stringify(old)===JSON.stringify(r),'RELEASE_DRIFT');return r.id} s.releases.push(copy(r));return r.id});
 }
 function select(l,expected,next,e){
  const c=contract(l);
  return tx(s=>{const a=find(s.active,'lane',l),r=find(s.releases,'id',next);
   need(r&&proof.release(r,e)===true,'RELEASE_UNVERIFIED');
   need(r.compatibility===c.compatibility,'MAINTENANCE_REQUIRED');need(a?same(a,expected):expected===null,'POINTER_CAS');
   const p={lane:l,id:next,epoch:a?a.epoch+1:0};if(a)Object.assign(a,p);else s.active.push(p);return copy(p);
  });
 }
 function start({jobId,lane,expected,launchEvidence}){
  const c=contract(lane);need(id(jobId),'JOB_ID');
  return tx(s=>{
   need(!find(s.jobs,'jobId',jobId),'DUPLICATE_OR_UNKNOWN');
   const a=find(s.active,'lane',lane);need(same(a,expected),'START_CAS');
   const r=find(s.releases,'id',a.id);need(r&&proof.release(r,launchEvidence)===true,'RELEASE_UNVERIFIED');
   const resources=proof.resources(lane,c);need(Array.isArray(resources)&&resources.length>0&&resources.every(x=>id(x.key)&&['read','write'].includes(x.mode)),'RESOURCE_UNVERIFIED');
   const old=s.jobs.filter(held);
   need(!old.some(j=>j.lane===lane||conflict(resources,j.resources)),'RESOURCE_BUSY');
   need(old.filter(j=>!j.exitVerified).length<maxWorkers,'CAPACITY');
   const inputs=(c.inputs??[]).map(key=>{const v=find(s.outputs,'key',key);need(v&&proof.input(key,v)===true,'INPUT_UNVERIFIED');return copy(v)});
   const j={jobId,lane,version:copy(a),release:copy(r),resources:copy(resources),inputs,fence:++s.fence,state:'CLAIMED',exitVerified:false};
   s.jobs.push(j);return copy(j);
  });
 }
 function finish(jobId,fence,{exitEvidence,effectEvidence}={}){
  return tx(s=>{
   const j=find(s.jobs,'jobId',jobId);need(j&&held(j)&&j.fence===fence,'OWNER_FENCE');
   if(!j.exitVerified&&proof.exit(copy(j),exitEvidence)===true)j.exitVerified=true;
   const effect=j.exitVerified?proof.effect(copy(j),effectEvidence):null;
   const unknown=code=>{j.state='UNKNOWN';j.code=code;return copy(j)};
   if(!effect||!['committed','no-effect'].includes(effect.kind))return unknown('EFFECT_UNVERIFIED');
   const c=contract(j.lane);
   if(effect.kind==='committed'){
    const out=effect.outputs??[];
    if(!Array.isArray(out)||out.length!==(c.outputs??[]).length||new Set(out.map(v=>v.key)).size!==out.length||out.some(v=>!(c.outputs??[]).includes(v.key)||!id(v.revision)||!sha(v.digest,64)))return unknown('OUTPUT_SCOPE');
    if(out.some(v=>(find(s.outputs,'key',v.key)?.revision??null)!==(v.previousRevision??null)))return unknown('OUTPUT_CAS');
    if(j.inputs.some(v=>{const current=find(s.outputs,'key',v.key);return current?.revision!==v.revision||current?.digest!==v.digest}))return unknown('INPUT_DRIFT');
    for(const v of out){const i=s.outputs.findIndex(x=>x.key===v.key);if(i<0)s.outputs.push(copy(v));else s.outputs[i]=copy(v)}
   }
   j.state=effect.kind==='committed'?'COMMITTED':'NO_EFFECT';j.receipt=copy(effect);delete j.code;return copy(j);
  });
 }
 function remove(id){
  return tx(s=>{need(!s.active.some(a=>a.id===id)&&!s.jobs.some(j=>held(j)&&j.release.id===id),'RELEASE_IN_USE');s.releases=s.releases.filter(r=>r.id!==id);return true});
 }
 return {prepare,select,start,finish,remove,snapshot:()=>store.snapshot()};
}
