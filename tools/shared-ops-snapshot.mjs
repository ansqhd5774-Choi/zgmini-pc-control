import {createHash} from 'node:crypto';
export const FIELD_IDS=Object.freeze(Array.from({length:31},(_,i)=>i+1));
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const time=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
function canonical(x){
 if(x===null||typeof x==='string'||typeof x==='boolean'||(typeof x==='number'&&Number.isFinite(x)))return JSON.stringify(x);
 if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';
 if(x&&Object.getPrototypeOf(x)===Object.prototype)return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
 throw Error('INVALID_VALUE');
}
const digest=x=>createHash('sha256').update(canonical(x)).digest('hex');
// Adapter must authenticate and redact before handing data to this pure module.
export function buildSnapshot({observations={},previous=null,now,maxAgeMs}={}){
 if(!time(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)throw Error('INVALID_CLOCK');
 if(previous&&(!time(previous.generatedAt)||Date.parse(previous.generatedAt)>Date.parse(now)))throw Error('CLOCK_REGRESSION');
 const fields={};
 for(const id of FIELD_IDS.filter(x=>x!==2&&x!==3)){
  const o=observations[id],p=previous?.fields?.[id];
  const valid=o?.verified===true&&time(o.observedAt)&&Date.parse(o.observedAt)<=Date.parse(now)&&typeof o.source==='string'&&o.source.length>0&&o.value!==undefined&&o.value!==null;
  if(valid&&(!p?.observedAt||Date.parse(o.observedAt)>=Date.parse(p.observedAt))){
   canonical(o.value);
   fields[id]={status:Date.parse(now)-Date.parse(o.observedAt)>maxAgeMs?'STALE':'VALID',value:o.value,source:o.source,observedAt:o.observedAt};
  }else if(p&&p.value!==null){fields[id]={...p,status:'STALE'};}
  else fields[id]={status:'UNKNOWN',value:null,source:null,observedAt:null};
 }
 const status=Object.values(fields).every(x=>x.status==='VALID')?'VALID':'PARTIAL';
 // Exclude observation timestamps from semantic hash to avoid unchanged polling writes.
 const semantic=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,{status:v.status,value:v.value,source:v.source}]));
 const hash=digest({status,fields:semantic});
 const changed=previous?.hash!==hash;
 const publishedAt=changed?now:previous.publishedAt;
 fields[2]={status:'VALID',value:publishedAt,source:'publisher',observedAt:publishedAt};
 fields[3]={status:'VALID',value:status,source:'publisher',observedAt:now};
 return {schema:'ZGMINI_SHARED_OPS_SNAPSHOT_V1',generatedAt:now,publishedAt,status,fields,hash,changed};
}
// Reuse existing policy-scoped repository reader, injected by trusted caller.
export async function collectRepositoryFields(reader,{now,source}={}){
 if(!time(now)||typeof source!=='string'||!source)throw Error('INVALID_INPUT');
 const revisions=await reader.repositorySnapshot();
 if(!Object.keys(revisions).length||!Object.values(revisions).every(sha))throw Error('INVALID_REVISIONS');
 return {1:{verified:true,observedAt:now,source,value:Object.keys(revisions).sort()},4:{verified:true,observedAt:now,source,value:{...revisions}}};
}
export function compareIdentity(main,installed,{sameRepository=false,comparable=false}={}){
 if(!sha(main)||!sha(installed)||!sameRepository||!comparable)return 'UNKNOWN';
 return main===installed?'MATCH':'DIFFERENT';
}
