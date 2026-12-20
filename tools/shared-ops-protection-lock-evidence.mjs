// Source-only adapter. Readers must authenticate official result and approval
// provenance before returning records. No local observation grants authorization.
import {createHash} from 'node:crypto';
import {createOperatingStateCollector} from './shared-ops-operating-state-collector.mjs';
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const locks=['controller-install','pc-job-heavy-memory','result-upload','writer-source'];
const protection=['config-json','quota-runner','run-local','core-task','korea-task','retired-iran-task'];
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join(',')===[...keys].sort().join(',');
const trusted=e=>e?.authenticated===true&&e.publicationAllowed===true&&e.latestVerified===true&&sha(e.evidenceSha256);
export function createProtectionLockEvidenceCollector({readProtection,readLocks}={}){
 const make=(scope,keys,read,project)=>async(now,maxAgeMs)=>{
  if(typeof read!=='function')return null;
  const e=await read();
  if(!trusted(e)||!iso(e.observedAt)||Date.parse(e.observedAt)>Date.parse(now)||Date.parse(now)-Date.parse(e.observedAt)>maxAgeMs||!exact(e.records,keys))return null;
  const rows=keys.map(key=>({key,state:project(e.records[key],key)}));
  if(rows.some(r=>r.state===null))return null;
  return {scope,authenticated:true,complete:true,publicationAllowed:true,observedAt:e.observedAt,evidenceSha256:createHash('sha256').update(JSON.stringify([scope,e.evidenceSha256,rows])).digest('hex'),rows};
 };
 const p=make('protection',protection,readProtection,(r,key)=>{if(r?.approvalVerified!==true)return null;if(key==='retired-iran-task')return r.approvedState==='APPROVED_RETIRED_ABSENT'&&r.actualState==='APPROVED_RETIRED_ABSENT'&&r.absenceVerified===true?'PROTECTED':null;return sha(r.approvedSha256)&&sha(r.actualSha256)?(r.approvedSha256===r.actualSha256?'PROTECTED':'UNPROTECTED'):null;});
 const l=make('locks',locks,readLocks,r=>r?.ownershipVerified===true&&r?.readbackVerified===true&&['LOCKED','RELEASED'].includes(r.state)?r.state:null);
 return Object.freeze({async collect({now,maxAgeMs}={}){
  const at=typeof now==='function'?now():now;
  const collector=createOperatingStateCollector({publicKeys:{protection,locks,integrity:[],compatibility:[],installation:[],recovery:[],incidents:[],restrictions:[],availability:[]},readers:{protection:()=>p(at,maxAgeMs),locks:()=>l(at,maxAgeMs)}});
  return collector.collect({now,maxAgeMs});
 }});
}
