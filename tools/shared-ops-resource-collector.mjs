import {createHash} from 'node:crypto';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const key=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const paths=Object.freeze({
 26:['AGENTS.md','docs/GENERAL_CHAT_START.md'],
 27:['docs/PC_AUTOMATION_STANDARD.md','docs/operations/ZGMINI_SHARED_SKILL_LIBRARY_GUIDELINE_R2.md'],
 28:['config/operations.json'],
 29:['skills/SKILL_INDEX.json'],
 30:['docs/operations/controller-operation-runbook.md','docs/operations/required-result-return-contract.md'],
 31:['docs/operations/controller-operation-runbook.md','docs/operations/required-result-return-contract.md']
});
const grades=new Set(['PROD_VERIFIED','TEST_VERIFIED','CANDIDATE','DESIGN_ONLY']);
const sorted=a=>a.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
function unique(rows){if(new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('DUPLICATE_ID');return sorted(rows);}
export function createSharedResourceCollector({reader,authority}={}){
 if(typeof reader?.snapshotFile!=='function')throw Error('READER_REQUIRED');
 return Object.freeze({async collect({snapshot,now,maxAgeMs}={}){
  if(!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1||!sha(snapshot?.[REPO]))throw Error('INVALID_INPUT');
  const revision=snapshot[REPO],cache=new Map();
  function read(path){
   if(!cache.has(path))cache.set(path,Promise.resolve().then(async()=>{
    const f=await reader.snapshotFile(snapshot,REPO,path);
    if(f?.revision!==revision||!sha(f.blobSha)||!Buffer.isBuffer(f.bytes))throw Error('FILE_IDENTITY');
    const actual=createHash('sha1').update('blob '+f.bytes.length+'\0').update(f.bytes).digest('hex');
    if(actual!==f.blobSha)throw Error('BLOB_MISMATCH');
    return {ref:{repository:REPO,path,revision,blobSha:f.blobSha},bytes:f.bytes};
   }));
   return cache.get(path);
  }
  async function proof(id){
   try{
    const e=await authority?.readAuthenticatedResourceState?.({field:id,revision});
    if(e?.authenticated!==true||e.complete!==true||e.publicationAllowed!==true||e.field!==id||e.revision!==revision||!iso(e.observedAt)||Date.parse(e.observedAt)>Date.parse(now)||Date.parse(now)-Date.parse(e.observedAt)>maxAgeMs||!Array.isArray(e.rows))return null;
    return new Map(unique(e.rows.map(r=>{if(!key(r?.id)||!['AVAILABLE','UNAVAILABLE','UNKNOWN'].includes(r.state))throw Error('STATE');return {id:r.id,state:r.state};})).map(r=>[r.id,r.state]));
   }catch{return null;}
  }
  const result={};
  await Promise.all(Object.entries(paths).map(async ([id,files])=>{
   try{
    const entries=await Promise.all(files.map(read)),refs=entries.map(x=>x.ref);
    let value={documents:refs};
    if(id==='28'||id==='29'){
     const data=JSON.parse(entries[0].bytes.toString('utf8'));
     let rows;
     if(id==='28'){
      if(data.schema!=='ZGMINI_PC_OPERATIONS_V1'||data.controlRepository!==REPO||!data.operations||Array.isArray(data.operations)||typeof data.operations!=='object')throw Error('OPERATIONS_SCHEMA');
      rows=Object.keys(data.operations).map(id=>({id}));
     }else{
      if(data.schema!=='ZGMINI_SHARED_SKILL_INDEX_R2'||!Array.isArray(data.skills))throw Error('SKILLS_SCHEMA');
      rows=data.skills.map(s=>({id:s.id,verification:grades.has(s.verification?.status)?s.verification.status:'UNKNOWN'}));
     }
     if(!rows.length||rows.some(r=>!key(r.id)))throw Error('REGISTRY_ID');
     const states=await proof(Number(id));
     value={documents:refs,entries:unique(rows).map(r=>({...r,availability:states?.get(r.id)??'UNKNOWN'}))};
    }
    if(id==='30'||id==='31')value={documents:refs,scope:'REFERENCE_ONLY',operationalAvailability:'UNKNOWN'};
    result[id]={verified:true,observedAt:now,source:REPO+'@'+revision,value};
   }catch{/* Missing or invalid source stays absent. */}
  }));
  return result;
 }});
}
