// Read-only projection of authenticated, publication-approved existing evidence.
// Trusted adapters own source authentication, completeness and scope.
const specs=Object.freeze({
 17:['protection',['PROTECTED','UNPROTECTED','UNKNOWN']],
 18:['integrity',['VERIFIED','MISMATCH','UNKNOWN']],
 19:['compatibility',['COMPATIBLE','INCOMPATIBLE','UNKNOWN']],
 20:['installation',['RUNNING','WAITING','BLOCKED']],
 21:['recovery',['RUNNING','WAITING','BLOCKED']],
 22:['locks',['LOCKED','RELEASED','UNKNOWN']],
 23:['incidents',['ACTIVE','DEGRADED','UNKNOWN']],
 24:['restrictions',['ACTIVE','UNKNOWN']],
 25:['availability',['AVAILABLE','UNAVAILABLE','DEGRADED','UNKNOWN']]
});
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const digest=v=>typeof v==='string'&&v.length===64&&/^[a-f0-9]+$/.test(v);
const key=v=>typeof v==='string'&&v.length>=1&&v.length<=64&&/^[A-Za-z0-9_-]+$/.test(v);
export function createOperatingStateCollector({readers,authenticate,publicKeys}={}){
 if(!readers||typeof authenticate!=='function'||!publicKeys)throw Error('OPERATING_POLICY');
 const allowed=new Map();
 for(const [id,[scope]] of Object.entries(specs)){
  const keys=publicKeys[scope];
  if(!Array.isArray(keys)||!keys.every(key)||new Set(keys).size!==keys.length)throw Error('OPERATING_KEYS');
  allowed.set(id,new Set(keys));
 }
 return Object.freeze({async collect({now,maxAgeMs}={}){
  const clock=typeof now==='function'?now:()=>now;
  if(!iso(clock())||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)throw Error('OPERATING_CLOCK');
  const entries=await Promise.all(Object.entries(specs).map(async([id,[scope,states]])=>{
   try{
    if(typeof readers[scope]!=='function')return null;
    const raw=await readers[scope]();
    const e=await authenticate(scope,raw),at=clock();
    if(!iso(at)||e?.scope!==scope||e.authenticated!==true||e.complete!==true||e.publicationAllowed!==true||!digest(e.evidenceSha256)||!iso(e.observedAt)||Date.parse(e.observedAt)>Date.parse(at)||Date.parse(at)-Date.parse(e.observedAt)>maxAgeMs||!Array.isArray(e.rows)||e.rows.length>256)return null;
    const seen=new Set(),rows=[];
    for(const r of e.rows){
     if(!key(r?.key)||!allowed.get(id).has(r.key)||seen.has(r.key)||!states.includes(r.state))return null;
     seen.add(r.key);rows.push({key:r.key,state:r.state});
    }
    // Fixed component coverage is mandatory; complete empty active inventories are valid.
    if([17,18,19,22,25].includes(Number(id))&&(seen.size===0||seen.size!==allowed.get(id).size))return null;
    rows.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
    return [id,{verified:true,source:'sha256:'+e.evidenceSha256,observedAt:e.observedAt,value:{scope,rows}}];
   }catch{return null;}
  }));
  return Object.fromEntries(entries.filter(Boolean));
 }});
}
