// Growth R2 public D1 readback — fixed, A-grade, read-only.
// Uses the authenticated fixed market snapshot reader shared by the existing
// CNN/W01 code, but applies a Growth-only contract and its own probe entrypoint.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readPublicMarketRows} from './cnn-public-d1-api-readback-readonly.mjs';

const API_URL='https://zgmini.kr/api/market-score';
const MAX_BODY=2_000_000;
const MAX_AGE_MS=8*86400000;
const METHOD='GROWTH_R2_G16_CANDIDATE_R1';
const BACKCAST_POLICY='GROWTH_R2_DAILY_OBSERVATION_REFERENCE_V1';
const ACTUAL_MODE='STORED_DAILY_GROWTH_R2';
const BACKCAST_MODE='CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT';
const GROWTH_FEATURES=Object.freeze([
 ['G010','Census M3',0.010416666666666666],['G011','Census M3',0.010416666666666666],
 ['G012','Census M3',0.010416666666666666],['G013','Census M3',0.010416666666666666],
 ['G014','Census M3',0.010416666666666666],
 ['G016','Census M3',0.010416666666666666],['G017','Census M3 derived',0.010416666666666666],
 ['G018','Census M3 derived',0.010416666666666666],['G015','Census M3',0.08333333333333333],
 ['G019','Federal Reserve G.17',0.020833333333333332],
 ['G020','Federal Reserve G.17',0.020833333333333332],
 ['G021','Federal Reserve G.17',0.020833333333333332],
 ['G022','Federal Reserve G.17',0.020833333333333332],
 ['G023','Federal Reserve G.17',0.041666666666666664],
 ['G024','Federal Reserve G.17',0.041666666666666664],
 ['G035','BLS CES',0.03333333333333333],['G036','BLS CES',0.03333333333333333],
 ['G040','BLS CES',0.03333333333333333],['G042','BLS CES',0.03333333333333333],
 ['G043','BLS CES',0.03333333333333333],['G044','BLS CES',0.16666666666666666],
 ['G060','Census BFS',0.1111111111111111],['G061','Census BFS',0.1111111111111111],
 ['G062','Census BFS',0.1111111111111111]
]);
const GROWTH_FEATURE_IDS=Object.freeze(GROWTH_FEATURES.map(x=>x[0]));
function releaseDeadline(value,months){
 const date=new Date(value),m=date.getUTCMonth()+months;
 const year=date.getUTCFullYear()+Math.floor(m/12),month=((m%12)+12)%12;
 const day=Math.min(date.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate());
 return new Date(Date.UTC(year,month,day,23,59,59,999));
}
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const score=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100;
const scoreDelta=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=100;
const releaseDate=value=>typeof value==='string'&&/^\\d{4}-\\d{2}-\\d{2}T/.test(value)&&Number.isFinite(Date.parse(value));
const strictDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&
 Number.isFinite(Date.parse(d+'T00:00:00.000Z'))&&
 new Date(d+'T00:00:00.000Z').toISOString().slice(0,10)===d;
const storedAt=n=>Number.isSafeInteger(n)&&n>0&&n<=8640000000000000?n:null;
const rowBytes=row=>typeof row?.body==='string'&&Buffer.byteLength(row.body,'utf8')<=MAX_BODY?
 Buffer.from(row.body,'utf8'):null;
const decode=row=>{const b=rowBytes(row);if(!b)return null;try{return JSON.parse(b.toString('utf8'));}catch{return null;}};
const validStoredRow=row=>Boolean(rowBytes(row)&&storedAt(row?.stored_at));

function safeDbFile(dataRoot,fileSystem){
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))throw Error('DATA_ROOT_INVALID');
 const root=fileSystem.realpathSync.native(dataRoot);
 const filename=path.join(root,'pc-writer','storage','core.sqlite');
 const stat=fileSystem.lstatSync(filename);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size<100||stat.size>2_000_000_000)
  throw Error('SQLITE_FILE_UNSAFE');
 const real=fileSystem.realpathSync.native(filename),rel=path.relative(root,real);
 if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))
  throw Error('SQLITE_PATH_UNSAFE');
 return filename;
}
function readLocalPair(dataRoot,{fileSystem=fs,openDatabase=(filename)=>new DatabaseSync(filename,{readOnly:true,timeout:1000})}={}){
 let db;
 try{
  const filename=safeDbFile(dataRoot,fileSystem);
  db=openDatabase(filename);
  db.exec('PRAGMA query_only=ON; BEGIN');
  const currentRows=db.prepare("SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key='current' LIMIT 2").all();
  if(!Array.isArray(currentRows)||currentRows.length!==1)throw Error('LOCAL_CURRENT_ROW_INVALID');
  const current=currentRows[0],at=storedAt(current.stored_at);
  if(!at)throw Error('LOCAL_CURRENT_STORED_AT_INVALID');
  const day=new Date(at).toISOString().slice(0,10);
  const dayRows=db.prepare('SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=? LIMIT 2').all(day);
  if(!Array.isArray(dayRows)||dayRows.length!==1)throw Error('LOCAL_DAY_ROW_INVALID');
  const dated=dayRows[0];
  return {current,day:dated,storageDay:day,sqliteOpened:true};
 }finally{try{db?.close();}catch{}}
}
function identity(pair){
 const current=rowBytes(pair?.current),day=rowBytes(pair?.day);
 if(!current||!day)return null;
 return JSON.stringify([
  storedAt(pair.current.stored_at),sha(current),
  storedAt(pair.day.stored_at),sha(day),pair.storageDay
 ]);
}
function growthDomain(body){
 if(body?.status!=='SUCCESS'||!strictDay(body?.asOfDate)||!Array.isArray(body?.domains))return null;
 const matches=body.domains.filter(x=>x?.id==='growth');
 if(matches.length!==1)return null;
 return matches[0];
}
function growthEvidence(body){
 const d=growthDomain(body);
 if(!d)return {valid:false,code:'GROWTH_DOMAIN_MISSING'};
 // Main market payload owns the observation date at envelope level;
 // the Growth domain projection intentionally has no domain.asOfDate field.
 const asOf=body.asOfDate;
 const currentFailures=[];
 if(d.status!=='READY')currentFailures.push('STATUS');
 if(d.methodologyVersion!==METHOD)currentFailures.push('METHODOLOGY');
 if(d.freshness!=='STORED_D1_HISTORY_ONLY')currentFailures.push('FRESHNESS');
 if(!strictDay(asOf))currentFailures.push('ENVELOPE_AS_OF');
 if(!score(d.score))currentFailures.push('SCORE');
 if(!Array.isArray(d.missingFactors)||d.missingFactors.length!==0)currentFailures.push('MISSING_FACTORS');
 if(typeof d.interpretation!=='string'||!d.interpretation.startsWith('Growth R2: 24/24 stored feature history -> expanding percentile -> approved W2 weights; no missing reweight'))currentFailures.push('INTERPRETATION');
 if(!Array.isArray(d.indicators)||d.indicators.length!==GROWTH_FEATURE_IDS.length)currentFailures.push('INDICATOR_COUNT');
 if(!Array.isArray(d.trend)||d.trend.length<1||d.trend.length>367)currentFailures.push('TREND_COUNT');
 if(currentFailures.length)return {valid:false,code:'GROWTH_CURRENT_CONTRACT_INVALID',failed:currentFailures};
 let weighted=0;
 const cutoff=Date.parse(asOf+'T23:59:59.999Z');
 for(let i=0;i<GROWTH_FEATURES.length;i++){
  const [id,source,weight]=GROWTH_FEATURES[i],x=d.indicators[i];
  const available=releaseDate(x?.availableAt)?
   Date.parse(x.availableAt):NaN;
  if(x?.id!==id||x.status!=='READY'||x.source!==source||
   !score(x.score)||!strictDay(x.observationDate)||x.observationDate>asOf||
   !Number.isFinite(available)||available>cutoff||
   releaseDeadline(x.availableAt,2).getTime()<cutoff)
   return {valid:false,code:'GROWTH_FACTOR_SET_INVALID'};
  weighted+=x.score*weight;
 }
 if(Math.abs(weighted-d.score)>1e-6)
  return {valid:false,code:'GROWTH_WEIGHTED_SCORE_INVALID'};
 let previous='';
 for(const p of d.trend){
  const date=p?.label??p?.date, value=p?.value===null?null:(p?.value??p?.score);
  if(!strictDay(date)||date> asOf||date<=previous||!(value===null||score(value)))
   return {valid:false,code:'GROWTH_TREND_INVALID'};
  previous=date;
 }
 const lastTrend=d.trend.at(-1),lastTrendDate=lastTrend?.label??lastTrend?.date;
 const lastTrendValue=lastTrend?.value??lastTrend?.score;
 if(lastTrendDate!==asOf||lastTrendValue!==d.score)
  return {valid:false,code:'GROWTH_TREND_CURRENT_MISMATCH'};
 const comparisons=d.scoreComparisons;
 if(!comparisons||!['week','month','threeMonth','sixMonth','year'].every(key=>
  Object.hasOwn(comparisons,key)&&
  (comparisons[key]===null||scoreDelta(comparisons[key]))))
  return {valid:false,code:'GROWTH_PERIOD_COMPARISON_INVALID'};
 const asOfDate=new Date(asOf+'T00:00:00.000Z');
 const startYear=asOfDate.getUTCFullYear()-1,startMonth=asOfDate.getUTCMonth();
 const startDay=Math.min(asOfDate.getUTCDate(),new Date(Date.UTC(startYear,startMonth+1,0)).getUTCDate());
 const start=new Date(Date.UTC(startYear,startMonth,startDay)).toISOString().slice(0,10);
 const actual=d.growthActualHistory;
 if(actual?.historyMode!==ACTUAL_MODE||actual.methodologyVersion!==METHOD||
  actual.asOfDate!==asOf||!Array.isArray(actual.points)||
  actual.points.length<1||actual.points.length>367)
  return {valid:false,code:'GROWTH_ACTUAL_HISTORY_INVALID'};
 previous='';
 for(const p of actual.points){
  if(!strictDay(p?.date)||p.date<start||p.date>asOf||p.date<=previous||!score(p.value))
   return {valid:false,code:'GROWTH_ACTUAL_POINT_INVALID'};
  previous=p.date;
 }
 if(previous!==asOf||actual.points.at(-1)?.value!==d.score)
  return {valid:false,code:'GROWTH_ACTUAL_CURRENT_MISMATCH'};
 const backcast=d.growthBackcast;
 const expected=(Date.parse(asOf+'T00:00:00.000Z')-Date.parse(start+'T00:00:00.000Z'))/86400000;
 if(backcast?.historyMode!==BACKCAST_MODE||backcast.policy!==BACKCAST_POLICY||
  backcast.lookAheadSafe!==false||backcast.methodologyVersion!==METHOD||
  backcast.asOfDate!==asOf||backcast.inputSnapshotId!==d.inputSnapshotId||
  !/^[a-f0-9]{64}$/.test(d.inputSnapshotId??'')||
  !Array.isArray(backcast.points)||backcast.points.length!==expected)
  return {valid:false,code:'GROWTH_REFERENCE_HISTORY_INVALID'};
 previous='';
 for(let i=0;i<backcast.points.length;i++){
  const p=backcast.points[i],expectedDate=new Date(Date.parse(start+'T00:00:00.000Z')+i*86400000).toISOString().slice(0,10);
  if(!strictDay(p?.date)||p.date!==expectedDate||
   !(p.status==='READY'&&score(p.value)||p.status==='PARTIAL'&&p.value===null))
   return {valid:false,code:'GROWTH_REFERENCE_POINT_INVALID'};
  previous=p.date;
 }
 return {
  valid:true,code:'GROWTH_R2_CONTRACT_VERIFIED',
  asOfDate:asOf,score:d.score,indicatorCount:d.indicators.length,
  actualHistoryCount:actual.points.length,referenceHistoryCount:backcast.points.length,
  displayDays:expected+1,
  notPit:backcast.historyMode===BACKCAST_MODE&&backcast.lookAheadSafe===false
 };
}
function projection(body){
 const d=growthDomain(body);
 if(!d)return null;
 return JSON.stringify({
  status:body.status,asOfDate:body.asOfDate,id:d.id,domainStatus:d.status,
  methodologyVersion:d.methodologyVersion,freshness:d.freshness,score:d.score,
  missingFactors:d.missingFactors,interpretation:d.interpretation,
  indicators:d.indicators,trend:d.trend,growthActualHistory:d.growthActualHistory,
  growthBackcast:d.growthBackcast,scoreComparisons:d.scoreComparisons
 });
}
async function fetchPublic(fetcher=fetch){
 try{
  const response=await fetcher(API_URL,{
   method:'GET',redirect:'error',
   headers:{accept:'application/json','cache-control':'no-cache'},
   signal:AbortSignal.timeout(12000)
  });
  const httpStatus=response.status;
  if(!response.ok||!response.body||
   Number(response.headers.get('content-length')??'0')>MAX_BODY)
   return {httpStatus,body:null,bodyHash:null,storedAt:response.headers.get('x-market-snapshot-at')??null};
  const reader=response.body.getReader(),chunks=[];let length=0;
  try{
   while(length<=MAX_BODY){
    const {done,value}=await reader.read();if(done)break;
    length+=value.byteLength;if(length>MAX_BODY)break;chunks.push(value);
   }
  }finally{await reader.cancel().catch(()=>{});}
  if(length>MAX_BODY)return {httpStatus,body:null,bodyHash:null,storedAt:response.headers.get('x-market-snapshot-at')??null};
  const bytes=Buffer.concat(chunks);
  let body=null;try{body=JSON.parse(bytes.toString('utf8'));}catch{}
  return {httpStatus,body,bodyHash:sha(bytes),storedAt:response.headers.get('x-market-snapshot-at')??null};
 }catch{return {httpStatus:null,body:null,bodyHash:null,storedAt:null};}
}
const rowHash=row=>{const bytes=rowBytes(row);return bytes?sha(bytes):null;};
const rowMatches=(a,b)=>Boolean(validStoredRow(a)&&validStoredRow(b)&&
 a.stored_at===b.stored_at&&rowHash(a)===rowHash(b));

export async function inspectGrowthPublicReadback(dataRoot,{
 localRead=readLocalPair,queryFixed=null,fetchFixed=fetchPublic,
 fileSystem=fs,clock=Date.now
}={}){
 const base={
  status:'STATE_UNKNOWN',code:'GROWTH_PUBLIC_D1_API_UNVERIFIED',
  evidenceScope:'GROWTH_R2_CURRENT_AND_DATED_SNAPSHOT_READONLY',
  observedAt:new Date(clock()).toISOString(),
  checks:{
   localCurrentPresent:false,localDayPresent:false,localCurrentDayMatch:false,
   d1CurrentPresent:false,d1DayPresent:false,d1CurrentMatchesLocal:false,d1DayMatchesLocal:false,
   apiGrowthContractValid:false,apiGrowthMatchesD1Current:false,apiStoredAtMatchesD1:false,
   localGenerationStable:false,publicSnapshotFresh:false
  },
  growth:{valid:false,asOfDate:null,score:null,indicatorCount:null,
   actualHistoryCount:null,referenceHistoryCount:null,displayDays:null,periodCount:null,notPit:null},
  httpStatus:null,d1Read:'NOT_ATTEMPTED',localRead:'NOT_ATTEMPTED',
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0,sqliteOpened:false
 };
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))
  return {...base,code:'GROWTH_DATA_ROOT_INVALID'};
 let local,remote,api,after;
 try{local=await localRead(dataRoot,{fileSystem});base.localRead='READ';base.sqliteOpened=local?.sqliteOpened===true;}
 catch{return {...base,code:'GROWTH_LOCAL_READ_UNVERIFIED',localRead:'FAILED'};}
 const localCurrent=local?.current,localDay=local?.day;
 base.checks.localCurrentPresent=validStoredRow(localCurrent);
 base.checks.localDayPresent=validStoredRow(localDay);
 if(!base.checks.localCurrentPresent||!base.checks.localDayPresent)
  return {...base,code:'GROWTH_LOCAL_SNAPSHOT_MISSING'};
 const localIdentity=identity(local);
 const currentBody=decode(localCurrent),dayBody=decode(localDay);
 const localGrowth=growthEvidence(currentBody),dayGrowth=growthEvidence(dayBody);
 const localDayKey=new Date(localCurrent.stored_at).toISOString().slice(0,10);
 base.checks.localCurrentDayMatch=rowMatches(localCurrent,localDay)&&
  local.storageDay===localDayKey&&currentBody?.asOfDate===localDayKey&&
  dayBody?.asOfDate===localDayKey;
 if(!base.checks.localCurrentDayMatch)
  return {...base,code:'GROWTH_LOCAL_CURRENT_DAY_MISMATCH'};
 if(!localGrowth.valid||!dayGrowth.valid||projection(currentBody)!==projection(dayBody))
  return {...base,code:'GROWTH_LOCAL_BODY_CONTRACT_INVALID',
   growthValidation:{current:localGrowth.code,day:dayGrowth.code,
    projectionMatches:projection(currentBody)===projection(dayBody)}};
 base.growth={valid:true,asOfDate:localGrowth.asOfDate,score:localGrowth.score,
  indicatorCount:localGrowth.indicatorCount,actualHistoryCount:localGrowth.actualHistoryCount,
  referenceHistoryCount:localGrowth.referenceHistoryCount,displayDays:localGrowth.displayDays,
  periodCount:localGrowth.periodCount,notPit:localGrowth.notPit};
 try{
  const query=queryFixed??(await import('./cnn-public-d1-api-readback-readonly.mjs')).readPublicMarketRows;
  remote=await query(dataRoot,localDayKey,{fileSystem});
  base.d1Read='READ';
 }catch{return {...base,code:'GROWTH_D1_READ_UNVERIFIED',d1Read:'FAILED'};}
 const d1Current=remote?.current,d1Day=remote?.day;
 base.checks.d1CurrentPresent=validStoredRow(d1Current);
 base.checks.d1DayPresent=validStoredRow(d1Day);
 if(!base.checks.d1CurrentPresent||!base.checks.d1DayPresent)
  return {...base,code:'GROWTH_D1_SNAPSHOT_MISSING'};
 base.checks.d1CurrentMatchesLocal=rowMatches(localCurrent,d1Current);
 base.checks.d1DayMatchesLocal=rowMatches(localDay,d1Day);
 if(!base.checks.d1CurrentMatchesLocal||!base.checks.d1DayMatchesLocal)
  return {...base,code:'GROWTH_D1_BODY_MISMATCH'};
 const d1CurrentBody=decode(d1Current);
 const d1DayBody=decode(d1Day);
 if(!growthEvidence(d1CurrentBody).valid||!growthEvidence(d1DayBody).valid||
  projection(d1CurrentBody)!==projection(d1DayBody))
  return {...base,code:'GROWTH_D1_DOMAIN_INVALID'};
 try{api=await fetchFixed();}catch{api={httpStatus:null,body:null,bodyHash:null,storedAt:null};}
 base.httpStatus=Number.isInteger(api?.httpStatus)?api.httpStatus:null;
 if(base.httpStatus!==200||!api?.body||!api?.bodyHash)
  return {...base,code:'GROWTH_PUBLIC_API_UNAVAILABLE'};
 const apiGrowth=growthEvidence(api.body);
 base.checks.apiGrowthContractValid=apiGrowth.valid;
 if(!apiGrowth.valid)return {...base,code:'GROWTH_PUBLIC_API_DOMAIN_INVALID'};
 base.checks.apiGrowthMatchesD1Current=projection(api.body)===projection(d1CurrentBody);
 const expectedStoredAt=new Date(d1Current.stored_at).toISOString();
 base.checks.apiStoredAtMatchesD1=api.storedAt===expectedStoredAt;
 if(!base.checks.apiGrowthMatchesD1Current||!base.checks.apiStoredAtMatchesD1)
  return {...base,code:'GROWTH_PUBLIC_API_MISMATCH'};
 const now=clock(),at=storedAt(d1Current.stored_at);
 base.checks.publicSnapshotFresh=Boolean(at&&now>=at&&now-at<MAX_AGE_MS);
 if(!base.checks.publicSnapshotFresh)return {...base,code:'GROWTH_PUBLIC_SNAPSHOT_STALE'};
 try{after=await localRead(dataRoot,{fileSystem});}
 catch{return {...base,code:'GROWTH_LOCAL_GENERATION_UNVERIFIED'};}
 base.checks.localGenerationStable=Boolean(localIdentity&&identity(after)===localIdentity);
 if(!base.checks.localGenerationStable)
  return {...base,code:'OBSERVATION_GENERATION_CHANGED'};
 const all=Object.values(base.checks).every(Boolean);
 return {...base,status:all?'PASS':'STATE_UNKNOWN',
  code:all?'GROWTH_D1_API_LOCAL_CURRENT_DAY_MATCHED':'GROWTH_PUBLIC_D1_API_NOT_FULLY_MATCHED',
  localRead:'READ',d1Read:'READ',httpStatus:200,
  operationalWrites:0,providerCalls:0,d1Writes:0,automaticRetries:0};
}
