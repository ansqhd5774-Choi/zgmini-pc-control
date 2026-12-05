// #5900 V3 research-only reference; no production imports.
// Shared store must be truly atomic/durable; policy, resource identity and proofs must be trusted.
// No actual spawn, external effect fencing, Windows ACL/SQLite/D1 adapter here.
export function createV3({store,proof}){
 const need=(v,c)=>{if(!v)throw Error(c)},copy=v=>JSON.parse(JSON.stringify(v));
 const id=v=>typeof v==='string'&&/^[a-zA-Z0-9._:-]{1,512}$/.test(v);
 const hash=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
 const identity=r=>[r.source,r.closure,r.config,r.manifest,r.compatibility].join(':');
 const same=(a,b)=>a&&b&&a.id===b.id&&a.epoch===b.epoch;
 const conflict=(a,b)=>a.some(x=>b.some(y=>x.key===y.key&&(x.mode==='write'||y.mode==='write')));
 // Track direct and transitive input identities; only current outputs are exposed
 // through the outputs index. Historical receipts remain attached to their jobs.
 const tx=f=>store.transaction(f);
 const tuple=v=>({key:v.key,revision:v.revision,digest:v.digest});
 const matching=(a,b)=>a&&a.revision===b.revision&&a.digest===b.digest;
 const currentInput=(t,v)=>Array.isArray(v.lineage)&&matching(t.get('outputs',v.key),v)&&
  v.lineage.every(x=>matching(t.get('outputs',x.key),x));
 const lineage=inputs=>{
  const byKey=new Map();
  for(const v of inputs.flatMap(v=>[tuple(v),...v.lineage])){
   const old=byKey.get(v.key);
   need(!old||matching(old,v),'INPUT_LINEAGE_CONFLICT');
   byKey.set(v.key,tuple(v));
  }
  return [...byKey.values()].sort((a,b)=>a.key.localeCompare(b.key));
 };
 const lane=(t,l)=>{const c=t.policy().contracts[l];need(Object.hasOwn(t.policy().contracts,l)&&c,'LANE');return c};
 const held=j=>j&&['CLAIMED','LAUNCHING','RUNNING','UNKNOWN'].includes(j.state);
 const owner=(t,id,f)=>{const j=t.get('jobs',id);need(held(j)&&j.fence===f,'OWNER_FENCE');return j};
 const save=(t,j)=>{t.put('jobs',j.jobId,j);t.hold(j.jobId,held(j));return copy(j)};
 function prepare(r,e){
  need(hash(r.source,40)&&hash(r.closure,64)&&hash(r.config,64)&&hash(r.manifest,64)&&id(r.compatibility)&&r.id===identity(r),'RELEASE_ID');
  need(proof.release(r,e)===true,'RELEASE_UNVERIFIED');
  return tx(t=>{const old=t.get('releases',r.id);if(old){need(JSON.stringify(old)===JSON.stringify(r),'RELEASE_DRIFT');return r.id}t.put('releases',r.id,r);return r.id});
 }
 function select(l,expected,next,e){
  return tx(t=>{const c=lane(t,l),a=t.get('active',l),r=t.get('releases',next);
   need(r&&proof.release(r,e)===true,'RELEASE_UNVERIFIED');need(r.compatibility===c.compatibility,'MAINTENANCE_REQUIRED');need(a?same(a,expected):expected===null,'POINTER_CAS');
   if(a?.id===next)return a;
   const p={lane:l,id:next,epoch:a?a.epoch+1:0};t.put('active',l,p);return p});
 }
 function start({jobId,lane:l,expected,launchEvidence,scope}){
  need(id(jobId),'JOB_ID');
  return tx(t=>{
   const c=lane(t,l),policy=t.policy();need(Number.isSafeInteger(policy.maxWorkers)&&policy.maxWorkers>0,'CAPACITY_CONFIG');
   need(!t.get('jobs',jobId),'DUPLICATE_OR_UNKNOWN');const a=t.get('active',l);need(same(a,expected),'START_CAS');
   const r=t.get('releases',a.id);need(r&&proof.release(r,launchEvidence)===true,'RELEASE_UNVERIFIED');
   // Scope and snapshot identities must be verified by the installed fixed adapter.
   let resources=proof.resources(l,c,scope);
   need(Array.isArray(resources)&&resources.length>0&&resources.every(x=>id(x.key)&&!x.key.startsWith('lane:')&&['read','write'].includes(x.mode)),'RESOURCE_UNVERIFIED');
   resources=copy(resources);
   // Default is exclusive. Only explicitly approved independent lanes may omit this reservation.
   if(c.parallel!==true)resources.push({key:'lane:'+l,mode:'write'});
   const old=t.heldJobs();
   need(!old.some(j=>conflict(resources,j.resources)),'RESOURCE_BUSY');
   need(old.filter(j=>!j.exitVerified).length<policy.maxWorkers,'CAPACITY');
   const inputs=(c.inputs??[]).map(key=>{const v=t.get('outputs',key);need(v&&Array.isArray(v.lineage)&&proof.input(key,v)===true,'INPUT_UNVERIFIED');need(currentInput(t,v),'INPUT_LINEAGE_STALE');return copy(v)});
   const outputs=(c.outputs??[]).map(key=>({key,revision:t.get('outputs',key)?.revision??null}));
   return save(t,{jobId,lane:l,version:a,release:r,resources,inputs,outputs,contract:copy(c),policyRevision:policy.revision,fence:t.nextFence(),state:'CLAIMED',exitVerified:false});
  });
 }
 function beginLaunch(jobId,fence,evidence){
  return tx(t=>{const j=owner(t,jobId,fence);need(j.state==='CLAIMED','LAUNCH_STATE');need(proof.launch(j,evidence)===true,'LAUNCH_UNVERIFIED');j.state='LAUNCHING';return save(t,j)});
 }
 function attachProcess(jobId,fence,evidence){
  return tx(t=>{const j=owner(t,jobId,fence);need(j.state==='LAUNCHING','LAUNCH_STATE');const p=proof.process(j,evidence);need(p&&id(p.identity),'PROCESS_UNVERIFIED');j.process=copy(p);j.state='RUNNING';return save(t,j)});
 }
 function reconcileNoSpawn(jobId,fence,evidence){
  return tx(t=>{const j=owner(t,jobId,fence);need(['CLAIMED','LAUNCHING'].includes(j.state)&&!j.process,'LAUNCH_STATE');
   // Must prove launch authority revoked/fenced and no process or effect, not merely missing PID.
   const p=proof.noSpawn(j,evidence);need(p?.authorityRevoked===true&&p?.noProcess===true&&p?.noEffect===true,'NO_SPAWN_UNVERIFIED');
   j.exitVerified=true;j.state='NO_EFFECT';j.receipt=copy(p);return save(t,j)});
 }
 function finish(jobId,fence,{exitEvidence,effectEvidence}={}){
  return tx(t=>{
   const j=owner(t,jobId,fence);need(['LAUNCHING','RUNNING','UNKNOWN'].includes(j.state),'LAUNCH_STATE');
   if(!j.exitVerified&&proof.exit(j,exitEvidence)===true)j.exitVerified=true;
   const effect=j.exitVerified?proof.effect(j,effectEvidence):null;
   const unknown=code=>{j.state='UNKNOWN';j.code=code;return save(t,j)};
   if(!effect||!['committed','no-effect'].includes(effect.kind))return unknown('EFFECT_UNVERIFIED');
   const c=j.contract;
   if(effect.kind==='committed'){
    const out=effect.outputs??[];
    if(!Array.isArray(out)||out.length!==j.outputs.length||new Set(out.map(v=>v.key)).size!==out.length||out.some(v=>!j.outputs.some(x=>x.key===v.key)||!id(v.revision)||!hash(v.digest,64)))return unknown('OUTPUT_SCOPE');
    if(out.some(v=>{const base=j.outputs.find(x=>x.key===v.key).revision;return base!==(v.previousRevision??null)||base!==(t.get('outputs',v.key)?.revision??null)}))return unknown('OUTPUT_CAS');

    const stale=j.inputs.filter(v=>!currentInput(t,v));
    if(stale.length){
     if(c.historicalInputs!==true||c.publication===true||stale.some(v=>proof.sealedGeneration(j,v)!==true))return unknown('INPUT_DRIFT');
     // Historical output must be independently proven to have been written only
     // to its approved historical scope. A status string is not that proof.
     if(proof.historicalEffect?.(j,effect)!==true)return unknown('HISTORICAL_EFFECT_UNVERIFIED');
     j.promotion='HISTORICAL_ONLY';
     j.historicalOutputs=out.map(v=>({...v,lineage:lineage(j.inputs)}));
    }else{
     const ancestry=lineage(j.inputs);
     if(out.some(v=>ancestry.some(a=>a.key===v.key)))return unknown('OUTPUT_LINEAGE_CYCLE');
     for(const v of out)t.put('outputs',v.key,{...v,lineage:ancestry});
     j.promotion='CURRENT';
    }
   }
   j.state=effect.kind==='committed'?'COMMITTED':'NO_EFFECT';j.receipt=copy(effect);delete j.code;return save(t,j);
  });
 }
 function remove(rid){return tx(t=>{need(!t.activePointers().some(a=>a.id===rid)&&!t.heldJobs().some(j=>j.release.id===rid),'RELEASE_IN_USE');t.del('releases',rid);return true})}
 return {prepare,select,start,beginLaunch,attachProcess,reconcileNoSpawn,finish,remove};
}
