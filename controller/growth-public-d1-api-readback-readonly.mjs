// Growth R2 public D1/API parity probe. Fixed read-only scope only.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readPublicMarketRows} from './cnn-public-d1-api-readback-readonly.mjs';

const API_URL='https://zgmini.kr/api/market-score';
const MAX_BODY=2_000_000, MAX_AGE_MS=8*86400000;
const METHOD='GROWTH_R2_G16_CANDIDATE_R1';
const BACKCAST_POLICY='GROWTH_R2_DAILY_OBSERVATION_REFERENCE_V1';
const ACTUAL_MODE='STORED_DAILY_GROWTH_R2';
const BACKCAST_MODE='CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT';
const PERIODS=Object.freeze(['week','month','threeMonth','sixMonth','year']);
const FEATURES=Object.freeze([
 ['G010','Census M3',0.010416666666666666],['G011','Census M3',0.010416666666666666],
 ['G012','Census M3',0.010416666666666666],['G013','Census M3',0.010416666666666666],
 ['G014','Census M3',0.010416666666666666],['G015','Census M3',0.08333333333333333],
 ['G016','Census M3',0.010416666666666666],['G017','Census M3 derived',0.010416666666666666],
 ['G018','Census M3 derived',0.010416666666666666],
 ['G019','Federal Reserve G.17',0.020833333333333332],['G020','Federal Reserve G.17',0.020833333333333332],
 ['G021','Federal Reserve G.17',0.020833333333333332],['G022','Federal Reserve G.17',0.020833333333333332],
 ['G023','Federal Reserve G.17',0.041666666666666664],['G024','Federal Reserve G.17',0.041666666666666664],
 ['G035','BLS CES',0.03333333333333333],['G036','BLS CES',0.03333333333333333],
 ['G040','BLS CES',0.03333333333333333],['G042','BLS CES',0.03333333333333333],
 ['G043','BLS CES',0.03333333333333333],['G044','BLS CES',0.16666666666666666],
 ['G060','Census BFS',0.1111111111111111],['G061','Census BFS',0.1111111111111111],
 ['G062','Census BFS',0.1111111111111111]
]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const score=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100;
const delta=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=100;
const strictDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&
 Number.isFinite(Date.parse(d+'T00:00:00.000Z'))&&
 new Date(d+'T00:00:00.000Z').toISOString().slice(0,10)===d;
const storedAt=n=>Number.isSafeInteger(n)&&n>0&&n<=8640000000000000?n:null;
const bytes=row=>typeof row?.body==='string'&&Buffer.byteLength(row.body,'utf8')<=MAX_BODY?
 Buffer.from(row.body,'utf8'):null;
const decode=row=>{const b=bytes(row);if(!b)return null;try{return JSON.parse(b.toString('utf8'));}catch{return null;}};
const validRow=row=>Boolean(bytes(row)&&storedAt(row?.stored_at));
const rowHash=row=>{const b=bytes(row);return b?sha(b):null;};
const rawRowsEqual=(a,b)=>Boolean(validRow(a)&&validRow(b)&&a.stored_at===b.stored_at&&rowHash(a)===rowHash(b));
function releaseDeadline(value,months){
 const d=new Date(value),m=d.getUTCMonth()+months;
 return new Date(Date.UTC(d.getUTCFullYear()+Math.floor(m/12),((m%12)+12)%12,
  d.getUTCDate(),23,59,59,999));
}
function safeDbFile(rootPath,fileSystem){
 if(typeof rootPath!=='string'||!path.isAbsolute(rootPath))throw Error('DATA_ROOT_INVALID');
 const root=fileSystem.realpathSync.native(rootPath);
 const file=path.join(root,'pc-writer','storage','core.sqlite'),stat=fileSystem.lstatSync(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size<100||stat.size>2_000_000_000)throw Error('SQLITE_FILE_UNSAFE');
 const real=fileSystem.realpathSync.native(file),rel=path.relative(root,real);
 if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))throw Error('SQLITE_PATH_UNSAFE');
 return file;
}
function readLocalPair(rootPath,{fileSystem=fs,openDatabase=file=>new DatabaseSync(file,{readOnly:true,timeout:1000})}={}){
 let db;
 try{
  const file=safeDbFile(rootPath,fileSystem);db=openDatabase(file);
  db.exec('PRAGMA query_only=ON; BEGIN');
  const currentRows=db.prepare("SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key='current' LIMIT 2").all();
  if(!Array.isArray(currentRows)||currentRows.length!==1)throw Error('LOCAL_CURRENT_ROW_INVALID');
  const current=currentRows[0],at=storedAt(current.stored_at);
  if(!at)throw Error('LOCAL_CURRENT_STORED_AT_INVALID');
  const storageDay=new Date(at).toISOString().slice(0,10);
  const dayRows=db.prepare('SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=? LIMIT 2').all(storageDay);
  if(!Array.isArray(dayRows)||dayRows.length!==1)throw Error('LOCAL_DAY_ROW_INVALID');
  return {current,day:dayRows[0],storageDay,sqliteOpened:true};
 }finally{try{db?.close();}catch{}}
}
function pairIdentity(pair){
 const a=bytes(pair?.current),b=bytes(pair?.day);
 return a&&b?JSON.stringify([pair.current.stored_at,sha(a),pair.day.stored_at,sha(b),pair.storageDay]):null;
}
function growthDomain(body){
 if(body?.status!=='SUCCESS'||!strictDay(body?.asOfDate)||!Array.isArray(body?.domains))return null;
 const found=body.domains.filter(d=>d?.id==='growth');
 return found.length===1?found[0]:null;
}
function growthEvidence(body,{requireActual=false}={}){
 const d=growthDomain(body);if(!d)return {valid:false,code:'GROWTH_DOMAIN_MISSING'};
 const asOf=body.asOfDate;
 if(d.status!=='READY'||d.methodologyVersion!==METHOD||d.freshness!=='STORED_D1_HISTORY_ONLY'||
  !score(d.score)||!Array.isArray(d.missingFactors)||d.missingFactors.length||
  typeof d.interpretation!=='string'||
  !d.interpretation.startsWith('Growth R2: 24/24 stored feature history -> expanding percentile -> approved W2 weights; no missing reweight')||
  !Array.isArray(d.indicators)||d.indicators.length!==FEATURES.length||
  !Array.isArray(d.trend)||d.trend.length<1||d.trend.length>367)
  return {valid:false,code:'GROWTH_CURRENT_CONTRACT_INVALID'};
 let weighted=0,cutoff=Date.parse(asOf+'T23:59:59.999Z');
 for(let i=0;i<FEATURES.length;i++){
  const [id,provider,weight]=FEATURES[i],x=d.indicators[i];
  const available=typeof x?.availableAt==='string'&&Number.isFinite(Date.parse(x.availableAt))?Date.parse(x.availableAt):NaN;
  if(x?.id!==id||x.status!=='READY'||x.source!==provider||!score(x.score)||
   !strictDay(x.observationDate)||x.observationDate>asOf||!Number.isFinite(available)||available>cutoff||
   releaseDeadline(x.availableAt,2).getTime()<cutoff)
   return {valid:false,code:'GROWTH_FACTOR_SET_INVALID'};
  weighted+=x.score*weight;
 }
 if(Math.abs(weighted-d.score)>1e-6)return {valid:false,code:'GROWTH_WEIGHTED_SCORE_INVALID'};
 let previous='';
 for(const p of d.trend){
  const date=p?.label??p?.date,value=p?.value===null?null:(p?.value??p?.score);
  if(!strictDay(date)||date>asOf||date<=previous||!(value===null||score(value)))
   return {valid:false,code:'GROWTH_TREND_INVALID'};
  previous=date;
 }
 const date=new Date(asOf+'T00:00:00.000Z'),year=date.getUTCFullYear()-1,month=date.getUTCMonth();
 const day=Math.min(date.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate());
 const start=new Date(Date.UTC(year,month,day)).toISOString().slice(0,10);
 const span=(Date.parse(asOf+'T00:00:00.000Z')-Date.parse(start+'T00:00:00.000Z'))/86400000;
 const backcast=d.growthBackcast;
 if(backcast?.historyMode!==BACKCAST_MODE||backcast.policy!==BACKCAST_POLICY||backcast.lookAheadSafe!==false||
  backcast.methodologyVersion!==METHOD||backcast.asOfDate!==asOf||backcast.inputSnapshotId!==d.inputSnapshotId||
  !/^[a-f0-9]{64}$/.test(d.inputSnapshotId??'')||!Array.isArray(backcast.points)||backcast.points.length!==span)
  return {valid:false,code:'GROWTH_REFERENCE_HISTORY_INVALID'};
 for(let i=0;i<backcast.points.length;i++){
  const p=backcast.points[i],expected=new Date(Date.parse(start+'T00:00:00.000Z')+i*86400000).toISOString().slice(0,10);
  if(p?.date!==expected||!(p.status==='READY'&&score(p.value)||p.status==='PARTIAL'&&p.value===null))
   return {valid:false,code:'GROWTH_REFERENCE_POINT_INVALID'};
 }
 const comparisons=d.scoreComparisons;
 if(comparisons!==undefined&&(!comparisons||!PERIODS.every(k=>Object.hasOwn(comparisons,k)&&
  (comparisons[k]===null||delta(comparisons[k])))))
  return {valid:false,code:'GROWTH_PERIOD_COMPARISON_INVALID'};
 let actualCount=null;
 if(requireActual||d.growthActualHistory!==undefined){
  const actual=d.growthActualHistory;
  if(actual?.historyMode!==ACTUAL_MODE||actual.methodologyVersion!==METHOD||actual.asOfDate!==asOf||
   !Array.isArray(actual.points)||actual.points.length<1||actual.points.length>367)
   return {valid:false,code:'GROWTH_ACTUAL_HISTORY_INVALID'};
  previous='';
  for(const p of actual.points){
   if(!strictDay(p?.date)||p.date<start||p.date>asOf||p.date<=previous||!score(p.value))
    return {valid:false,code:'GROWTH_ACTUAL_POINT_INVALID'};
   previous=p.date;
  }
  if(previous!==asOf||actual.points.at(-1)?.value!==d.score)
   return {valid:false,code:'GROWTH_ACTUAL_CURRENT_MISMATCH'};
  actualCount=actual.points.length;
 }
 return {valid:true,code:'GROWTH_R2_CONTRACT_VERIFIED',asOfDate:asOf,score:d.score,
  indicatorCount:d.indicators.length,actualHistoryCount:actualCount,
  referenceHistoryCount:backcast.points.length,displayDays:span+1,
  periodCount:PERIODS.length,notPit:true};
}
// Deliberately excludes the PC-only actual saved history. It is not part of the
// public composite projection; Growth actual history is independently checked
// in local SQLite. Every field used by the public score/chart remains compared.
function publicGrowthProjection(body){
 const d=growthDomain(body);if(!d)return null;
 const out={bodyStatus:body.status,asOfDate:body.asOfDate};
 for(const key of ['id','status','methodologyVersion','freshness','score','missingFactors',
  'interpretation','indicators','trend','growthBackcast','inputSnapshotId','scoreComparisons']){
  if(d[key]!==undefined)out[key]=d[key];
 }
 return JSON.stringify(out);
}
async function fetchPublic(fetcher=fetch){
 try{
  const response=await fetcher(API_URL,{method:'GET',redirect:'error',
   headers:{accept:'application/json','cache-control':'no-cache'},
   signal:AbortSignal.timeout(12000)});
  const httpStatus=response.status,storedAtHeader=response.headers.get('x-market-snapshot-at');
  if(!response.ok||!response.body||Number(response.headers.get('content-length')??'0')>MAX_BODY)
   return {httpStatus,body:null,bodyHash:null,storedAt:storedAtHeader};
  const reader=response.body.getReader(),parts=[];let n=0;
  try{while(n<=MAX_BODY){const {done,value}=await reader.read();if(done)break;
   n+=value.byteLength;if(n>MAX_BODY)break;parts.push(value);}}
  finally{await reader.cancel().catch(()=>{});}
  if(n>MAX_BODY)return {httpStatus,body:null,bodyHash:null,storedAt:storedAtHeader};
  const raw=Buffer.concat(parts);let body=null;try{body=JSON.parse(raw.toString('utf8'));}catch{}
  return {httpStatus,body,bodyHash:sha(raw),storedAt:storedAtHeader};
 }catch{return {httpStatus:null,body:null,bodyHash:null,storedAt:null};}
}
export async function inspectGrowthPublicReadback(dataRoot,{
 localRead=readLocalPair,queryFixed=null,fetchFixed=fetchPublic,fileSystem=fs,clock=Date.now
}={}){
 const out={status:'STATE_UNKNOWN',code:'GROWTH_PUBLIC_D1_API_UNVERIFIED',
  evidenceScope:'GROWTH_R2_LOCAL_D1_PUBLIC_CURRENT_DAY_READONLY',
  observedAt:new Date(clock()).toISOString(),
  checks:{
   localCurrentPresent:false,localDayPresent:false,localGrowthValid:false,localActualHistoryValid:false,
   localCurrentDayRawMatch:false,d1CurrentPresent:false,d1DayPresent:false,d1CurrentDayRawMatch:false,
   d1CurrentGrowthValid:false,d1DayGrowthValid:false,d1CurrentMatchesLocalPublicProjection:false,
   d1DayMatchesLocalPublicProjection:false,apiGrowthValid:false,apiGrowthMatchesD1Current:false,
   apiStoredAtMatchesD1:false,publicSnapshotFresh:false,localGenerationStable:false
  },
  rawParity:{localCurrentEqualsD1Current:null,localDayEqualsD1Day:null,apiBytesEqualD1Current:null},
  growth:{valid:false,asOfDate:null,score:null,indicatorCount:null,actualHistoryCount:null,
   referenceHistoryCount:null,displayDays:null,periodCount:PERIODS.length,notPit:null},
  httpStatus:null,d1Read:'NOT_ATTEMPTED',localRead:'NOT_ATTEMPTED',
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0,sqliteOpened:false};
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return {...out,code:'GROWTH_DATA_ROOT_INVALID'};
 let local,remote,api,after;
 try{local=await localRead(dataRoot,{fileSystem});out.localRead='READ';out.sqliteOpened=local?.sqliteOpened===true;}
 catch{return {...out,code:'GROWTH_LOCAL_READ_UNVERIFIED',localRead:'FAILED'};}
 const lc=local?.current,ld=local?.day;
 out.checks.localCurrentPresent=validRow(lc);out.checks.localDayPresent=validRow(ld);
 if(!out.checks.localCurrentPresent||!out.checks.localDayPresent)return {...out,code:'GROWTH_LOCAL_SNAPSHOT_MISSING'};
 const localId=pairIdentity(local),lcBody=decode(lc),ldBody=decode(ld);
 const lcEvidence=growthEvidence(lcBody,{requireActual:true}),ldEvidence=growthEvidence(ldBody,{requireActual:true});
 const dayKey=new Date(lc.stored_at).toISOString().slice(0,10);
 out.checks.localCurrentDayRawMatch=rawRowsEqual(lc,ld)&&local.storageDay===dayKey&&
  lcBody?.asOfDate===dayKey&&ldBody?.asOfDate===dayKey&&
  publicGrowthProjection(lcBody)===publicGrowthProjection(ldBody);
 out.checks.localGrowthValid=lcEvidence.valid&&ldEvidence.valid&&publicGrowthProjection(lcBody)===publicGrowthProjection(ldBody);
 out.checks.localActualHistoryValid=lcEvidence.valid&&ldEvidence.valid&&lcEvidence.actualHistoryCount!==null&&ldEvidence.actualHistoryCount!==null;
 if(!out.checks.localCurrentDayRawMatch)return {...out,code:'GROWTH_LOCAL_CURRENT_DAY_MISMATCH',
  localValidation:{current:lcEvidence.code,day:ldEvidence.code}};
 if(!out.checks.localGrowthValid||!out.checks.localActualHistoryValid)return {...out,code:'GROWTH_LOCAL_BODY_CONTRACT_INVALID',
  growthValidation:{current:lcEvidence.code,day:ldEvidence.code}};
 out.growth={valid:true,asOfDate:lcEvidence.asOfDate,score:lcEvidence.score,
  indicatorCount:lcEvidence.indicatorCount,actualHistoryCount:lcEvidence.actualHistoryCount,
  referenceHistoryCount:lcEvidence.referenceHistoryCount,displayDays:lcEvidence.displayDays,
  periodCount:lcEvidence.periodCount,notPit:lcEvidence.notPit};
 try{const q=queryFixed??(await import('./cnn-public-d1-api-readback-readonly.mjs')).readPublicMarketRows;
  remote=await q(dataRoot,dayKey,{fileSystem});out.d1Read='READ';}
 catch{return {...out,code:'GROWTH_D1_READ_UNVERIFIED',d1Read:'FAILED'};}
 const dc=remote?.current,dd=remote?.day;
 out.checks.d1CurrentPresent=validRow(dc);out.checks.d1DayPresent=validRow(dd);
 if(!out.checks.d1CurrentPresent||!out.checks.d1DayPresent)return {...out,code:'GROWTH_D1_SNAPSHOT_MISSING'};
 const dcBody=decode(dc),ddBody=decode(dd);
 const dcEvidence=growthEvidence(dcBody),ddEvidence=growthEvidence(ddBody);
 out.checks.d1CurrentDayRawMatch=rawRowsEqual(dc,dd)&&dcBody?.asOfDate===dayKey&&ddBody?.asOfDate===dayKey;
 out.checks.d1CurrentGrowthValid=dcEvidence.valid;out.checks.d1DayGrowthValid=ddEvidence.valid;
 out.rawParity.localCurrentEqualsD1Current=rawRowsEqual(lc,dc);
 out.rawParity.localDayEqualsD1Day=rawRowsEqual(ld,dd);
 out.checks.d1CurrentMatchesLocalPublicProjection=dcEvidence.valid&&
  publicGrowthProjection(dcBody)===publicGrowthProjection(lcBody);
 out.checks.d1DayMatchesLocalPublicProjection=ddEvidence.valid&&
  publicGrowthProjection(ddBody)===publicGrowthProjection(ldBody);
 if(!out.checks.d1CurrentDayRawMatch)return {...out,code:'GROWTH_D1_CURRENT_DAY_RAW_MISMATCH'};
 if(!out.checks.d1CurrentGrowthValid||!out.checks.d1DayGrowthValid)return {...out,
  code:'GROWTH_D1_GROWTH_CONTRACT_INVALID',
  growthValidation:{current:dcEvidence.code,day:ddEvidence.code}};
 if(!out.checks.d1CurrentMatchesLocalPublicProjection||!out.checks.d1DayMatchesLocalPublicProjection)
  return {...out,code:'GROWTH_D1_PUBLIC_PROJECTION_MISMATCH'};
 try{api=await fetchFixed();}catch{api={httpStatus:null,body:null,bodyHash:null,storedAt:null};}
 out.httpStatus=Number.isInteger(api?.httpStatus)?api.httpStatus:null;
 if(out.httpStatus!==200||!api?.body||!api?.bodyHash)return {...out,code:'GROWTH_PUBLIC_API_UNAVAILABLE'};
 const apiEvidence=growthEvidence(api.body);
 out.checks.apiGrowthValid=apiEvidence.valid;
 if(!apiEvidence.valid)return {...out,code:'GROWTH_PUBLIC_API_DOMAIN_INVALID',growthValidation:{api:apiEvidence.code}};
 out.checks.apiGrowthMatchesD1Current=publicGrowthProjection(api.body)===publicGrowthProjection(dcBody);
 out.checks.apiStoredAtMatchesD1=api.storedAt===new Date(dc.stored_at).toISOString();
 out.rawParity.apiBytesEqualD1Current=api.bodyHash===rowHash(dc);
 const now=clock(),at=storedAt(dc.stored_at);
 out.checks.publicSnapshotFresh=Boolean(at&&now>=at&&now-at<MAX_AGE_MS);
 if(!out.checks.apiGrowthMatchesD1Current||!out.checks.apiStoredAtMatchesD1)
  return {...out,code:'GROWTH_PUBLIC_API_MISMATCH'};
 if(!out.checks.publicSnapshotFresh)return {...out,code:'GROWTH_PUBLIC_SNAPSHOT_STALE'};
 try{after=await localRead(dataRoot,{fileSystem});}
 catch{return {...out,code:'GROWTH_LOCAL_GENERATION_UNVERIFIED'};}
 out.checks.localGenerationStable=Boolean(localId&&pairIdentity(after)===localId);
 if(!out.checks.localGenerationStable)return {...out,code:'OBSERVATION_GENERATION_CHANGED'};
 const required=Object.values(out.checks).every(Boolean);
 return {...out,status:required?'PASS':'STATE_UNKNOWN',
  code:required?'GROWTH_D1_API_LOCAL_PUBLIC_PROJECTION_MATCHED':'GROWTH_PUBLIC_D1_API_NOT_FULLY_MATCHED',
  localRead:'READ',d1Read:'READ',httpStatus:200,
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0};
}
