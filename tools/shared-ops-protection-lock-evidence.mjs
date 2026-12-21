// Source-only adapter. Readers must authenticate official result and approval
// provenance before returning records. No local observation grants authorization.
import {projectControllerInstallationInventory} from './shared-ops-controller-installation-state.mjs';
import {createHash} from 'node:crypto';
import {projectControllerInventory} from './shared-ops-installation-collector.mjs';
import {createOperatingStateCollector} from './shared-ops-operating-state-collector.mjs';
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const locks=['controller-install','pc-job-heavy-memory','result-upload','writer-source'];
const protection=['config-json','quota-runner','run-local','core-task','korea-task','retired-iran-task'];
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join(',')===[...keys].sort().join(',');
const trusted=e=>e?.authenticated===true&&e.publicationAllowed===true&&e.latestVerified===true&&sha(e.evidenceSha256);
export function createProtectionLockEvidenceCollector({readProtection,readLocks,readIntegrity,readCompatibility,readControllerInstallation}={}){
 const make=(scope,keys,read,project)=>async(now,maxAgeMs,snapshot)=>{
  if(typeof read!=='function')return null;
  const e=await read({now,maxAgeMs,snapshot});
  if(!trusted(e)||!iso(e.observedAt)||Date.parse(e.observedAt)>Date.parse(now)||Date.parse(now)-Date.parse(e.observedAt)>maxAgeMs||!exact(e.records,keys))return null;
  const rows=keys.map(key=>({key,state:project(e.records[key],key)}));
  if(rows.some(r=>r.state===null))return null;
  return {scope,authenticated:true,complete:true,publicationAllowed:true,observedAt:e.observedAt,evidenceSha256:createHash('sha256').update(JSON.stringify([scope,e.evidenceSha256,rows])).digest('hex'),rows};
 };
 const p=make('protection',protection,readProtection,(r,key)=>{if(r?.approvalVerified!==true)return null;if(key==='retired-iran-task')return r.approvedState==='APPROVED_RETIRED_ABSENT'&&r.actualState==='APPROVED_RETIRED_ABSENT'&&r.absenceVerified===true?'PROTECTED':null;return sha(r.approvedSha256)&&sha(r.actualSha256)?(r.approvedSha256===r.actualSha256?'PROTECTED':'UNPROTECTED'):null;});
 const i=make('integrity',['controller','maintenance','writer-a','writer-b','core'],readIntegrity,(r,key)=>['controller','maintenance'].includes(key)?(r?.filesVerified===true?'VERIFIED':null):(r?.state==='UNKNOWN'?'UNKNOWN':null));
 const compatibility=['controller','maintenance','writer-a','writer-b','core','watchdog-fixed-executable'];
 const c=make('compatibility',compatibility,readCompatibility,(r,key)=>key==='watchdog-fixed-executable'?(['COMPATIBLE','INCOMPATIBLE'].includes(r?.state)?r.state:null):(r?.state==='UNKNOWN'?'UNKNOWN':null));
 const l=make('locks',locks,readLocks,r=>r?.ownershipVerified===true&&r?.readbackVerified===true&&['LOCKED','RELEASED'].includes(r.state)?r.state:null);
 return Object.freeze({async collect({now,maxAgeMs,snapshot}={}){
  const at=typeof now==='function'?now():now;
  const collector=createOperatingStateCollector({publicKeys:{protection,locks,integrity:['controller','maintenance','writer-a','writer-b','core'],compatibility,installation:[],recovery:[],incidents:[],restrictions:[],availability:[]},readers:{protection:()=>p(at,maxAgeMs,snapshot),locks:()=>l(at,maxAgeMs,snapshot),integrity:()=>i(at,maxAgeMs,snapshot),compatibility:()=>c(at,maxAgeMs,snapshot)}});
  const out=await collector.collect({now,maxAgeMs});
  try{
   const e=await readControllerInstallation?.({now:at,maxAgeMs,snapshot});
   const v=e?.coverage==='CONTROLLER_LEDGER_ONLY'&&trusted({...e,latestVerified:true})&&iso(e.observedAt)&&Date.parse(e.observedAt)<=Date.parse(at)&&Date.parse(at)-Date.parse(e.observedAt)<=maxAgeMs?e:projectControllerInstallationInventory(e,{now:at,maxAgeMs});
   if(v)out[20]={verified:true,source:'sha256:'+v.evidenceSha256,observedAt:v.observedAt,value:{scope:v.scope,coverage:v.coverage,rows:v.rows}};
  }catch{/* isolate unavailable observation */}
  return out;
 }});
}

// The official Inventory Reader already verifies latest run, pinned blob and
// maintenance integrity. Only its verified controller-install readback is used.
export function createControllerInstallLockProvider(inventoryReader){
 if(typeof inventoryReader!=='function')throw Error('LOCK_INVENTORY_POLICY');
 return async context=>{
  const e=await inventoryReader(context),m=e?.record?.maintenance;
  if(!projectControllerInventory(e)||m.installLockReadbackVerified!==true||m.installLockHeld!==false||m.installLockRecoveryRequired!==false)return null;
  return {authenticated:true,publicationAllowed:true,latestVerified:true,evidenceSha256:e.evidenceSha256,observedAt:m.observedAtUtc,key:'controller-install',record:{ownershipVerified:true,readbackVerified:true,state:'RELEASED'}};
 };
}
// Independent providers must each return a current authenticated record for
// their exact key. Missing providers cannot be silently excluded from coverage.
export function createIndividualEvidenceReader(scope,providers={}){
 const keys=scope==='protection'?protection:scope==='locks'?locks:null;
 if(!keys)throw Error('EVIDENCE_SCOPE');
 return async context=>{
  const {now,maxAgeMs}=context??{};
  if(!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)return null;
  const items=await Promise.all(keys.map(async key=>{
   try{const e=await providers[key]?.(context);
    return trusted(e)&&e.key===key&&iso(e.observedAt)&&Date.parse(e.observedAt)<=Date.parse(now)&&Date.parse(now)-Date.parse(e.observedAt)<=maxAgeMs&&e.record?e:null;
   }catch{return null;}
  }));
  if(items.some(e=>!e))return null;
  return {authenticated:true,publicationAllowed:true,latestVerified:true,observedAt:items.map(e=>e.observedAt).sort()[0],evidenceSha256:createHash('sha256').update(JSON.stringify(items.map(e=>[e.key,e.evidenceSha256,e.observedAt,e.record]))).digest('hex'),records:Object.fromEntries(items.map(e=>[e.key,e.record]))};
 };
}

// Only the explicitly verified Controller/Maintenance scope is projected.
export function createControllerIntegrityReader(inventoryReader){
 if(typeof inventoryReader!=='function')throw Error('INTEGRITY_INVENTORY_POLICY');
 return async context=>{
  const e=await inventoryReader(context),m=e?.record?.maintenance;
  if(!projectControllerInventory(e)||m.maintenanceFilesVerified!==true||m.runtimeSignals?.controllerFilesVerified!==true)return null;
  return {authenticated:true,publicationAllowed:true,latestVerified:true,evidenceSha256:e.evidenceSha256,observedAt:m.observedAtUtc,records:{controller:{filesVerified:true},maintenance:{filesVerified:true},'writer-a':{state:'UNKNOWN'},'writer-b':{state:'UNKNOWN'},core:{state:'UNKNOWN'}}};
 };
}
