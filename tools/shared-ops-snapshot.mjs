import {createHash} from 'node:crypto';
export const FIELD_IDS=Object.freeze(Array.from({length:31},(_,i)=>i+1));
// Historical proof is distinct from a claim about current operational state.
export const FRESHNESS_POLICY=Object.freeze(Object.fromEntries(FIELD_IDS.map(id=>[id,[2,3].includes(id)?'DERIVED':[1,4,9,11,12,13,15,16,26,27,30,31].includes(id)?'PINNED':[20,21,22,23,25].includes(id)?'LIVE':'HYBRID'])));
// Only an authenticated latest historical result may bypass observation age.
// Runtime identity, current installation and availability retain their age gate.
export function isFreshObservation(id,o,now,maxAgeMs){
 const assessment=assessPinnedEvidence(id,o,now,maxAgeMs);
 if(o?.historicalOnly===true)return false;
 if(o?.pinAttestation!==undefined)return assessment.reusable;
 if(assessment.changeStatus==='CHANGED')return false;
 return assessment.reusable||([15,16].includes(id)&&o.latestVerified===true)||Date.parse(now)-Date.parse(o.observedAt)<=maxAgeMs;
}
const time=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
function canonical(x){
 if(x===null||typeof x==='string'||typeof x==='boolean'||(typeof x==='number'&&Number.isFinite(x)))return JSON.stringify(x);
 if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';
 if(x&&Object.getPrototypeOf(x)===Object.prototype)return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
 throw Error('INVALID_VALUE');
}
const digest=x=>createHash('sha256').update(canonical(x)).digest('hex');
const pin=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const reusableIds=new Set([11,12,13,26,27]);
// The trusted collector must independently authenticate both pin sets and
// the original evidence. This module never authenticates a caller itself.
export function assessPinnedEvidence(id,o,now,maxAgeMs){
 const a=o?.pinAttestation;
 const unknown={verificationStatus:o?.verified===true?'VERIFIED':'UNKNOWN',changeStatus:'UNKNOWN',observationStatus:'UNKNOWN',reusable:false};
 if(!reusableIds.has(id)||o?.verified!==true||a?.authenticated!==true||a.complete!==true||!time(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1||!time(a.checkedAt)||Date.parse(a.checkedAt)>Date.parse(now)||!time(o.observedAt)||Date.parse(o.observedAt)>Date.parse(a.checkedAt))return unknown;
 
 const keys=id>=26?['revision']:['main','installed'];
 const validPins=p=>p&&Object.keys(p).length===keys.length&&keys.every(k=>pin(p[k]));
 if(!validPins(a.evidencePins)||!validPins(a.currentPins))return unknown;
 try{if(a.evidenceSha256!==digest({id,value:o.value,source:o.source,observedAt:o.observedAt,pins:a.evidencePins}))return {...unknown,verificationStatus:'FAILED'};}catch{return {...unknown,verificationStatus:'FAILED'};}
 const same=keys.every(k=>a.evidencePins[k]===a.currentPins[k]);
 const fresh=Date.parse(now)-Date.parse(a.checkedAt)<=maxAgeMs;
 return {verificationStatus:'VERIFIED',changeStatus:fresh?(same?'UNCHANGED':'CHANGED'):'UNKNOWN',observationStatus:fresh?'FRESH':'STALE',reusable:fresh&&same};
}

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
   fields[id]={status:isFreshObservation(id,o,now,maxAgeMs)?((id===20&&o.value?.scope==='installation'&&['CONTROLLER_ONLY','CONTROLLER_LEDGER_ONLY'].includes(o.value?.coverage))||(((id===18&&o.value?.scope==='integrity')||(id===19&&o.value?.scope==='compatibility'))&&o.value.rows?.some(r=>r.state==='UNKNOWN'))?'PARTIAL':'VALID'):'STALE',value:o.value,source:o.source,observedAt:o.observedAt};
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
