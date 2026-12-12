// Growth R2 #2237: fixed, read-only local SQLite -> authenticated D1 -> public API parity.
// No Writer execution, supplier access, D1 mutations, arbitrary SQL, caller-selected URL or path.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readPublicMarketRows} from './cnn-public-d1-api-readback-readonly.mjs';

const URL='https://zgmini.kr/api/market-score';
const MAX=2_000_000;
const METHOD='GROWTH_R2_G16_CANDIDATE_R1';
const SHA64=/^[a-f0-9]{64}$/;
const score=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100;
const epoch=v=>Number.isSafeInteger(v)&&v>0&&v<=8640000000000000;
const day=v=>typeof v==='string'&&/^\\d{4}-\\d{2}-\\d{2}$/.test(v)&&
 Number.isFinite(Date.parse(v+'T00:00:00Z'))&&
 new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const hash=value=>createHash('sha256').update(value,'utf8').digest('hex');
const canonical=value=>{
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 return JSON.stringify(value);
};
const canonicalHash=value=>hash(canonical(value));
function base(code='GROWTH_PUBLIC_READBACK_UNVERIFIED'){
 return {status:'STATE_UNKNOWN',code,evidenceScope:'GROWTH_R2_CURRENT_AND_DATED_SNAPSHOT_ONLY',
  snapshotDate:null,storedAt:null,score:null,methodologyVersion:null,coverage:null,
  indicatorCount:null,trendPointCount:null,
  stages:{localCurrent:false,localDay:false,localPair:false,d1Current:false,d1Day:false,
   d1Pair:false,apiBody:false,generationCoherent:false},
  generation:{attempts:0,changed:false,coherent:false},
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0};
}
function parseRow(row){
 if(!row||typeof row.body!=='string'||Buffer.byteLength(row.body,'utf8')>MAX||
  !epoch(row.stored_at))return null;
 let body;try{body=JSON.parse(row.body);}catch{return null;}
 return {body,storedAt:row.stored_at,rawHash:hash(row.body),canonicalHash:canonicalHash(body)};
}
function growthDomain(body){
 if(!body||body.status!=='SUCCESS'||!day(body.asOfDate)||!Array.isArray(body.domains))return null;
 const domains=body.domains.filter(d=>d?.id==='growth');
 if(domains.length!==1)return null;
 const d=domains[0];
 if(d.status!=='READY'||d.methodologyVersion!==METHOD||!score(d.score)||
  d.coverage!==24||d.requiredCoverage!==24||
  !Array.isArray(d.missingFactors)||d.missingFactors.length!==0||
  !Array.isArray(d.indicators)||d.indicators.length!==24||
  !Array.isArray(d.trend)||d.trend.length<1||d.trend.length>370)return null;
 const ids=new Set();
 for(const item of d.indicators){
  if(typeof item?.id!=='string'||!item.id||ids.has(item.id)||
   item.status!=='READY'||!score(item.score))return null;
  ids.add(item.id);
 }
 for(let i=0;i<d.trend.length;i++){
  const p=d.trend[i];
  if(!day(p?.label)||!(p.value===null||score(p.value))||
   (i>0&&d.trend[i-1].label>=p.label))return null;
 }
 const last=d.trend.at(-1);
 if(last.label>body.asOfDate||last.label.slice(0,7)!==body.asOfDate.slice(0,7))return null;
 return {snapshotDate:body.asOfDate,score:d.score,methodologyVersion:d.methodologyVersion,
  coverage:d.coverage,indicatorCount:d.indicators.length,trendPointCount:d.trend.length};
}
export function readGrowthLocal(dataRoot,{fileSystem=fs,openDatabase=(filename)=>new DatabaseSync(filename,{readOnly:true,timeout:1000})}={}){
 const unknown={state:'UNVERIFIED',current:null,day:null};
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return unknown;
 const filename=path.join(dataRoot,'pc-writer','storage','core.sqlite');
 let db;
 try{
  const root=fileSystem.realpathSync.native(dataRoot);
  const stat=fileSystem.lstatSync(filename);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||!Number.isSafeInteger(stat.size)||
   stat.size<100||stat.size>2_000_000_000)return unknown;
  const real=fileSystem.realpathSync.native(filename),rel=path.relative(root,real);
  if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))return unknown;
  db=openDatabase(filename);db.exec('PRAGMA query_only=ON; BEGIN');
  const rows=db.prepare('SELECT snapshot_key,body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key IN (?,?) LIMIT 3')
   .all('current');
  if(!Array.isArray(rows)||rows.length!==1||rows[0]?.snapshot_key!=='current')return unknown;
  const current=rows[0],stored=epoch(current.stored_at)?current.stored_at:null;
  if(!stored)return unknown;
  const storageDay=new Date(stored).toISOString().slice(0,10);
  const dated=db.prepare('SELECT snapshot_key,body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key IN (?,?) LIMIT 3')
   .all('current',storageDay);
  if(!Array.isArray(dated)||dated.length!==2)return unknown;
  const found={current:null,day:null};
  for(const row of dated){
   const key=row?.snapshot_key==='current'?'current':row?.snapshot_key===storageDay?'day':null;
   if(!key||found[key]!==null)return unknown;
   found[key]=row;
  }
  return found.current&&found.day?{state:'READ',current:found.current,day:found.day,storageDay}:unknown;
 }catch{return unknown;}
 finally{try{db?.close();}catch{}}
}
async function fetchPublic(fetcher=fetch){
 try{
  const response=await fetcher(URL,{method:'GET',redirect:'error',
   headers:{accept:'application/json','cache-control':'no-cache'},
   signal:AbortSignal.timeout(12000)});
  if(!response.ok||!response.body||Number(response.headers.get('content-length')??'0')>MAX)
   return {state:'UNAVAILABLE',httpStatus:Number.isInteger(response.status)?response.status:null,body:null,rawHash:null};
  const reader=response.body.getReader(),chunks=[];let length=0;
  try{
   while(length<=MAX){
    const {done,value}=await reader.read();if(done)break;
    length+=value.byteLength;if(length>MAX)break;chunks.push(value);
   }
  }finally{await reader.cancel().catch(()=>{});}
  if(length>MAX)return {state:'INVALID',httpStatus:response.status,body:null,rawHash:null};
  const bytes=Buffer.concat(chunks);
  let body;try{body=JSON.parse(bytes.toString('utf8'));}catch{return {state:'INVALID',httpStatus:response.status,body:null,rawHash:null};}
  return {state:'READ',httpStatus:response.status,body,rawHash:createHash('sha256').update(bytes).digest('hex')};
 }catch{return {state:'UNAVAILABLE',httpStatus:null,body:null,rawHash:null};}
}
function rowIdentity(row){
 return typeof row?.body==='string'&&epoch(row.stored_at)&&Buffer.byteLength(row.body,'utf8')<=MAX?
  JSON.stringify([row.stored_at,hash(row.body)]):null;
}
function localIdentity(local){
 return {current:rowIdentity(local?.current),day:rowIdentity(local?.day),storageDay:day(local?.storageDay)?local.storageDay:null};
}
function generation(a,b){
 const required=['current','day','storageDay'];
 const changed=required.some(k=>a[k]!==null&&b[k]!==null&&a[k]!==b[k]);
 return {changed,coherent:!changed&&required.every(k=>a[k]!==null&&b[k]!==null)};
}
function compareOne(dataRoot,{localRead=readGrowthLocal,queryFixed=readPublicMarketRows,
 fetchFixed=fetchPublic,fileSystem=fs}={}){
 return (async()=>{
  const result=base(),local=await localRead(dataRoot,{fileSystem});
  if(local?.state!=='READ')return {...result,code:'LOCAL_UNAVAILABLE'};
  const lc=parseRow(local.current),ld=parseRow(local.day),storageDay=local.storageDay;
  if(!lc||!ld||!day(storageDay))return {...result,code:'LOCAL_ROW_INVALID'};
  const localDomain=growthDomain(lc.body),dayDomain=growthDomain(ld.body);
  if(!localDomain||!dayDomain||localDomain.snapshotDate!==storageDay||
   dayDomain.snapshotDate!==storageDay)return {...result,code:'LOCAL_GROWTH_INVALID'};
  const localPair=lc.storedAt===ld.storedAt&&lc.rawHash===ld.rawHash&&
   lc.canonicalHash===ld.canonicalHash;
  const d1=await queryFixed(dataRoot,storageDay,{fileSystem}).catch(()=>null);
  if(!d1)return {...result,snapshotDate:storageDay,storedAt:lc.storedAt,score:localDomain.score,
   methodologyVersion:METHOD,coverage:24,indicatorCount:24,trendPointCount:localDomain.trendPointCount,
   stages:{...result.stages,localCurrent:true,localDay:true,localPair},code:'D1_UNAVAILABLE'};
  const dc=parseRow(d1.current),dd=parseRow(d1.day);
  if(!dc||!dd)return {...result,snapshotDate:storageDay,storedAt:lc.storedAt,score:localDomain.score,
   methodologyVersion:METHOD,coverage:24,indicatorCount:24,trendPointCount:localDomain.trendPointCount,
   stages:{...result.stages,localCurrent:true,localDay:true,localPair},
   code:'D1_ROW_MISSING_OR_INVALID'};
  const d1Current=dc.rawHash===lc.rawHash&&dc.storedAt===lc.storedAt&&
   dc.canonicalHash===lc.canonicalHash;
  const d1Day=dd.rawHash===ld.rawHash&&dd.storedAt===ld.storedAt&&
   dd.canonicalHash===ld.canonicalHash;
  const d1Pair=dc.rawHash===dd.rawHash&&dc.storedAt===dd.storedAt;
  const api=await fetchFixed();
  if(api?.state!=='READ'){
   return {...result,snapshotDate:storageDay,storedAt:lc.storedAt,score:localDomain.score,
    methodologyVersion:METHOD,coverage:24,indicatorCount:24,trendPointCount:localDomain.trendPointCount,
    stages:{...result.stages,localCurrent:true,localDay:true,localPair,d1Current,d1Day,d1Pair},
    code:'API_UNAVAILABLE',apiHttpStatus:Number.isInteger(api?.httpStatus)?api.httpStatus:null};
  }
  const apiDomain=growthDomain(api.body);
  const apiMatches=Boolean(apiDomain&&apiDomain.snapshotDate===storageDay&&
   canonicalHash(api.body)===lc.canonicalHash);
  const stages={localCurrent:true,localDay:true,localPair,d1Current,d1Day,d1Pair,
   apiBody:apiMatches,generationCoherent:false};
  const all=[stages.localCurrent,stages.localDay,stages.localPair,stages.d1Current,stages.d1Day,stages.d1Pair,stages.apiBody].every(Boolean);
  return {...result,status:all?'PASS':'STATE_UNKNOWN',
   code:all?'GROWTH_SQLITE_D1_API_CURRENT_DAY_MATCHED':'DATA_MISMATCH',
   snapshotDate:storageDay,storedAt:lc.storedAt,score:localDomain.score,
   methodologyVersion:METHOD,coverage:24,indicatorCount:24,
   trendPointCount:localDomain.trendPointCount,stages};
 })();
}
export async function inspectGrowthPublicReadback(dataRoot,{
 localRead=readLocal,queryFixed=readPublicMarketRows,fetchFixed=fetchPublic,
 fileSystem=fs
}={}){
 const firstLocal=await localRead(dataRoot,{fileSystem});
 const firstIdentity=localIdentity(firstLocal);
 const first=await compareOne(dataRoot,{localRead:async()=>firstLocal,queryFixed,fetchFixed,fileSystem});
 const afterLocal=await localRead(dataRoot,{fileSystem});
 const afterIdentity=localIdentity(afterLocal),firstGeneration=generation(firstIdentity,afterIdentity);
 if(firstGeneration.changed){
  const secondLocal=await localRead(dataRoot,{fileSystem});
  const secondBefore=localIdentity(secondLocal);
  const second=await compareOne(dataRoot,{localRead:async()=>secondLocal,queryFixed,fetchFixed,fileSystem});
  const secondAfter=localIdentity(await localRead(dataRoot,{fileSystem}));
  const secondGeneration=generation(secondBefore,secondAfter);
  if(secondGeneration.coherent){
   return {...second,generation:{attempts:2,changed:true,coherent:true,
    first:{status:first.status,code:first.code}}};
  }
  return {...base('GENERATION_MISMATCH'),snapshotDate:second.snapshotDate??first.snapshotDate,
   generation:{attempts:2,changed:true,coherent:false,first:{status:first.status,code:first.code}}};
 }
 if(!firstGeneration.coherent)return {...base('EVIDENCE_UNAVAILABLE'),
  generation:{attempts:1,changed:false,coherent:false}};
 return {...first,generation:{attempts:1,changed:false,coherent:true},
  stages:{...first.stages,generationCoherent:true},
  status:first.status==='PASS'?'PASS':'STATE_UNKNOWN'};
}
