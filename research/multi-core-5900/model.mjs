// #5900 — pure state-transition prototype, NOT an operational launcher.
// Synthetic contracts only; does not implement durable CAS, authenticated manifests,
// process identity, Windows filesystem, snapshots, quotas, or DB/D1 fencing.
// Never import from a production entrypoint until the actual adapters are verified.
export function createModel({maxWorkers=3,initial,contracts}) {
  const fail=(code)=>{throw new Error(code)};
  const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9._:-]{1,120}$/.test(x);
  const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
  const git=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
  const copy=x=>JSON.parse(JSON.stringify(x));
  if(!Number.isSafeInteger(maxWorkers)||maxWorkers<1)fail('WORKER_LIMIT');
  const releases=new Map(),active=new Map(),running=new Map(),completed=new Set(),unknown=new Map();
  const lanes=new Map(Object.entries(contracts).map(([lane,c])=>{
    if(!validId(lane)||!Array.isArray(c.resources)||!c.resources.length||!validId(c.compatibility))fail('CONTRACT');
    const seen=new Set();
    for(const a of c.resources){
      if(!validId(a.key)||!['read','write'].includes(a.mode)||seen.has(a.key))fail('RESOURCE_CONTRACT');
      seen.add(a.key);
    }
    return [lane,copy(c)];
  }));
  function prepare(r){
    if(!git(r.source)||!sha(r.closure)||!sha(r.config)||!validId(r.compatibility)||!validId(r.id))fail('RELEASE_ID');
    if(releases.has(r.id)){if(JSON.stringify(releases.get(r.id))!==JSON.stringify(r))fail('IMMUTABLE_RELEASE');return;}
    releases.set(r.id,copy(r));
  }
  for(const [lane,r] of Object.entries(initial)){
    if(!lanes.has(lane)||r.compatibility!==lanes.get(lane).compatibility)fail('INITIAL_CONTRACT');
    prepare(r);active.set(lane,{id:r.id,epoch:0});
  }
  if(active.size!==lanes.size)fail('INITIAL_LANES');
  function select(lane,expected,next){
    const a=active.get(lane),r=releases.get(next),c=lanes.get(lane);
    if(!a||!r||!c)fail('UNKNOWN_RELEASE_OR_LANE');
    if(a.id!==expected.id||a.epoch!==expected.epoch)fail('POINTER_CAS');
    if(r.compatibility!==c.compatibility)fail('MAINTENANCE_REQUIRED');
    active.set(lane,{id:next,epoch:a.epoch+1});
    return copy(active.get(lane));
  }
  function conflict(a,b){return a.some(x=>b.some(y=>x.key===y.key&&(x.mode==='write'||y.mode==='write')));}
  function start({jobId,lane,expected}){
    if(!validId(jobId)||!active.has(lane))fail('JOB');
    if(completed.has(jobId)||running.has(jobId)||unknown.has(jobId))fail('DUPLICATE_OR_UNKNOWN');
    const a=active.get(lane),c=lanes.get(lane);
    if(a.id!==expected.id||a.epoch!==expected.epoch)fail('START_CAS');
    if(running.size+unknown.size>=maxWorkers)fail('CAPACITY');
    for(const j of [...running.values(),...unknown.values()])if(j.lane===lane||conflict(c.resources,j.resources))fail('RESOURCE_BUSY');
    const j={jobId,lane,version:copy(a),release:copy(releases.get(a.id)),resources:copy(c.resources)};
    running.set(jobId,j);return copy(j);
  }
  function finish(jobId,outcome){
    const j=running.get(jobId);
    if(!j||!['committed','no-effect','unknown'].includes(outcome))fail('FINISH');
    running.delete(jobId);
    if(outcome==='unknown')unknown.set(jobId,j);
    else completed.add(jobId);
  }
  // No recovery or automatic retries in this model; unknown retains reservations.
  function remove(id){
    if([...active.values()].some(a=>a.id===id)||[...running.values(),...unknown.values()].some(j=>j.release.id===id))fail('RELEASE_IN_USE');
    releases.delete(id);
  }
  function snapshot(){return copy({active:Object.fromEntries(active),running:[...running.values()],unknown:[...unknown.values()],completed:[...completed],releases:[...releases.keys()]});}
  return {prepare,select,start,finish,remove,snapshot};
}
