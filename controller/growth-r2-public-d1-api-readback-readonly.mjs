// Growth R2 public snapshot parity A probe.
// Reads the same fixed whole-market D1 current/day rows used by the existing
// authenticated Writer client. It does not publish, recalculate, or mutate.
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readPublicMarketRows} from './cnn-public-d1-api-readback-readonly.mjs';

const URL='https://zgmini.kr/api/market-score';
const MAX_DB=2_000_000_000;
const MAX_BODY=8_000_000;
const METHOD='GROWTH_R2_G16_CANDIDATE_R1';
const ACTUAL_MODE='STORED_DAILY_GROWTH_R2';
const BACKCAST_POLICY='GROWTH_R2_DAILY_OBSERVATION_REFERENCE_V1';
const SHA64=/^[a-f0-9]{64}$/;
const hash=value=>createHash('sha256').update(value,'utf8').digest('hex');
const validScore=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=100;
const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&
 Number.isFinite(Date.parse(value+'T00:00:00.000Z'))&&
 new Date(value+'T00:00:00.000Z').toISOString().slice(0,10)===value;
const validEpoch=value=>Number.isSafeInteger(value)&&value>0&&
 value<=8_640_000_000_000_000;
const iso=value=>validEpoch(value)?new Date(value).toISOString():null;
const strictObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);

function canonical(value){
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(strictObject(value))return '{'+Object.keys(value).sort().map(key=>
  JSON.stringify(key)+':'+canonical(value[key])).join(',')+'}';
 return JSON.stringify(value);
}
function oneRow(rows,key){
 if(!Array.isArray(rows)||rows.length>3)throw Error('LOCAL_ROW_SHAPE');
 const matches=rows.filter(row=>row?.snapshot_key===key);
 if(matches.length>1)throw Error('LOCAL_ROW_DUPLICATE');
 return matches[0]??null;
}
function validateRow(row){
 if(!row||typeof row.body!=='string'||Buffer.byteLength(row.body,'utf8')>MAX_BODY||
  !validEpoch(row.stored_at))return false;
 try{
  const body=JSON.parse(row.body);
  return strictObject(body)&&body.status==='SUCCESS'&&validDate(body.asOfDate);
 }catch{return false;}
}
function growthDomain(body){
 if(!strictObject(body)||body.status!=='SUCCESS'||!validDate(body.asOfDate)||
  !Array.isArray(body.domains))return null;
 const rows=body.domains.filter(domain=>domain?.id==='growth');
 return rows.length===1?rows[0]:null;
}
function validateGrowthDomain(body){
 const domain=growthDomain(body);
 if(!domain||domain.status!=='READY'||domain.methodologyVersion!==METHOD||
  domain.freshness!=='STORED_D1_HISTORY_ONLY'||
  !validScore(domain.score)||!Array.isArray(domain.missingFactors)||
  domain.missingFactors.length!==0||!Array.isArray(domain.indicators)||
  domain.indicators.length!==24)return null;
 const ids=new Set();
 for(const item of domain.indicators){
  if(!strictObject(item)||typeof item.id!=='string'||!item.id||ids.has(item.id)||
   item.status!=='READY'||!validScore(item.score)||typeof item.source!=='string'||
   !validDate(item.observationDate)||item.observationDate>body.asOfDate||
   typeof item.availableAt!=='string'||!Number.isFinite(Date.parse(item.availableAt))||
   Date.parse(item.availableAt)>Date.parse(body.asOfDate+'T23:59:59.999Z'))return null;
  ids.add(item.id);
 }
 if(!Array.isArray(domain.trend)||domain.trend.length===0||domain.trend.length>367)return null;
 let previous='';
 for(const point of domain.trend){
  if(!strictObject(point)||!validDate(point.label)||point.label<=previous||
   point.label>body.asOfDate||!(point.value===null||validScore(point.value)))return null;
  previous=point.label;
 }
 if(domain.trend.at(-1)?.label!==body.asOfDate||
  domain.trend.at(-1)?.value!==domain.score)return null;
 const comparisons=domain.scoreComparisons;
 if(!strictObject(comparisons)||
  !['week','month','threeMonth','sixMonth','year'].every(key=>
   Object.hasOwn(comparisons,key)&&
   (comparisons[key]===null||(typeof comparisons[key]==='number'&&
    Number.isFinite(comparisons[key])&&Math.abs(comparisons[key])<=100))))return null;
 const backcast=domain.growthBackcast;
 if(backcast!==undefined){
  if(!strictObject(backcast)||backcast.historyMode!=='CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT'||
   backcast.policy!==BACKCAST_POLICY||backcast.lookAheadSafe!==false||
   backcast.methodologyVersion!==METHOD||backcast.asOfDate!==body.asOfDate||
   backcast.inputSnapshotId!==domain.inputSnapshotId||!SHA64.test(backcast.inputSnapshotId??'')||
   !Array.isArray(backcast.points)||backcast.points.length>366)return null;
  let priorDate='';
  for(const point of backcast.points){
   if(!strictObject(point)||!validDate(point.date)||point.date<=priorDate||
    point.date>=body.asOfDate||!(point.status==='READY'&&validScore(point.value)||
     point.status==='PARTIAL'&&point.value===null))return null;
   priorDate=point.date;
  }
 }
 const actual=domain.growthActualHistory;
 if(actual!==undefined){
  if(!strictObject(actual)||actual.historyMode!==ACTUAL_MODE||
   actual.methodologyVersion!==METHOD||actual.asOfDate!==body.asOfDate||
   !Array.isArray(actual.points)||actual.points.length===0||actual.points.length>367)return null;
  let actualDate='';
  for(const point of actual.points){
   if(!strictObject(point)||!validDate(point.date)||point.date<=actualDate||
    point.date>body.asOfDate||!validScore(point.value))return null;
   actualDate=point.date;
  }
  if(actual.points.at(-1)?.date!==body.asOfDate||
   actual.points.at(-1)?.value!==domain.score)return null;
 }
 return domain;
}
function readLocalRows(dataRoot,{fileSystem=fs,openDatabase=filename=>
 new DatabaseSync(filename,{readOnly:true,timeout:1000})}={}){
 const filename=path.join(dataRoot,'pc-writer','storage','core.sqlite');
 let db;
 try{
  const root=fileSystem.realpathSync.native(dataRoot);
  const stat=fileSystem.lstatSync(filename);
  if(!stat.isFile()||stat.isSymbolicLink()||!Number.isSafeInteger(stat.size)||
   stat.size<100||stat.size>MAX_DB)throw Error('LOCAL_DB_UNSAFE');
  const real=fileSystem.realpathSync.native(filename),relative=path.relative(root,real);
  if(!relative||relative==='..'||relative.startsWith('..'+path.sep)||
   path.isAbsolute(relative))throw Error('LOCAL_DB_PATH_UNSAFE');
  db=openDatabase(filename);
  db.exec('PRAGMA query_only=ON; BEGIN');
  const statement=db.prepare(
   'SELECT snapshot_key,body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key IN (?,?) LIMIT 3'
  );
  const currentRows=statement.all('current','current');
  const current=oneRow(currentRows,'current');
  if(!validateRow(current))throw Error('LOCAL_CURRENT_INVALID');
  const day=new Date(current.stored_at).toISOString().slice(0,10);
  if(!validDate(day))throw Error('LOCAL_STORAGE_DAY_INVALID');
  const rows=statement.all('current',day);
  const dayRow=oneRow(rows,day);
  if(!validateRow(dayRow))throw Error('LOCAL_DAY_INVALID');
  db.exec('COMMIT');
  return {current:{body:current.body,stored_at:current.stored_at},
   day:{body:dayRow.body,stored_at:dayRow.stored_at},dayKey:day};
 }finally{try{db?.close();}catch{}}
}
function rowIdentity(row){
 return validRowIdentity(row)?JSON.stringify([row.stored_at,hash(row.body)]):null;
}
function validRowIdentity(row){
 return Boolean(row&&typeof row.body==='string'&&Buffer.byteLength(row.body,'utf8')<=MAX_BODY&&
  validEpoch(row.stored_at));
}
function localIdentity(local){
 if(!local)return null;
 const current=rowIdentity(local.current),day=rowIdentity(local.day);
 return current&&day?JSON.stringify([local.dayKey,current,day]):null;
}
async function readPublicApi(fetcher=fetch){
 let response;
 try{
  response=await fetcher(URL,{method:'GET',redirect:'error',
   headers:{accept:'application/json','cache-control':'no-cache'},
   signal:AbortSignal.timeout(12000)});
 }catch{return {httpStatus:null,reasonCode:'PUBLIC_GET_UNAVAILABLE'};}
 if(!response?.body)return {httpStatus:Number.isInteger(response?.status)?response.status:null,
  reasonCode:'PUBLIC_BODY_UNAVAILABLE'};
 const declared=Number(response.headers?.get?.('content-length')??'0');
 if(declared>MAX_BODY){await response.body.cancel().catch(()=>{});return {
  httpStatus:response.status,reasonCode:'PUBLIC_BODY_TOO_LARGE'};}
 const reader=response.body.getReader(),chunks=[];
 let length=0;
 try{
  while(length<=MAX_BODY){
   const {done,value}=await reader.read();if(done)break;
   length+=value.byteLength;if(length>MAX_BODY)break;chunks.push(value);
  }
 }catch{
  await reader.cancel().catch(()=>{});
  return {httpStatus:response.status,reasonCode:'PUBLIC_BODY_READ_FAILED'};
 }finally{await reader.cancel().catch(()=>{});}
 if(length>MAX_BODY)return {httpStatus:response.status,reasonCode:'PUBLIC_BODY_TOO_LARGE'};
 let body;
 const raw=Buffer.concat(chunks).toString('utf8');
 try{body=JSON.parse(raw);}catch{return {httpStatus:response.status,
  snapshotAt:response.headers?.get?.('x-market-snapshot-at')??null,
  bodySha256:hash(raw),reasonCode:'PUBLIC_JSON_INVALID'};}
 return {httpStatus:response.status,
  snapshotAt:response.headers?.get?.('x-market-snapshot-at')??null,
  body,bodySha256:hash(raw)};
}
const mismatch=(a,b)=>a!==null&&b!==null&&a!==b;

export function compareGrowthR2PublicReadback(local,d1,api,{generationStable=true}={}){
 const base={status:'STATE_UNKNOWN',code:'GROWTH_R2_PUBLIC_READBACK_UNVERIFIED',
  evidenceScope:'GROWTH_R2_D1_CURRENT_DAY_AND_PUBLIC_API',
  stages:{localCurrent:false,localDay:false,localCurrentDaySame:false,
   d1Current:false,d1Day:false,d1CurrentDaySame:false,
   apiHttp:false,apiTimestamp:false,apiGrowthProjection:false,generationStable},
  local:null,d1:null,api:null,providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:true};
 if(!local||!validateRow(local.current)||!validateRow(local.day)||
  local.dayKey!==new Date(local.current.stored_at).toISOString().slice(0,10))
  return {...base,code:'GROWTH_R2_LOCAL_SNAPSHOT_UNVERIFIED'};
 const localCurrentBody=JSON.parse(local.current.body),localDayBody=JSON.parse(local.day.body);
 const localCurrentGrowth=validateGrowthDomain(localCurrentBody);
 const localDayGrowth=validateGrowthDomain(localDayBody);
 if(!localCurrentGrowth||!localDayGrowth)
  return {...base,code:'GROWTH_R2_LOCAL_SHAPE_UNVERIFIED'};
 const localCurrentHash=hash(local.current.body),localDayHash=hash(local.day.body);
 const localCurrentAt=iso(local.current.stored_at),localDayAt=iso(local.day.stored_at);
 const currentDaySame=local.current.stored_at===local.day.stored_at&&
  localCurrentHash===localDayHash&&localCurrentGrowth.asOfDate===localDayGrowth.asOfDate;
 const stages={...base.stages,localCurrent:true,localDay:true,
  localCurrentDaySame:currentDaySame,generationStable};
 const remoteCurrent=validateRow(d1?.current)?d1.current:null;
 const remoteDay=validateRow(d1?.day)?d1.day:null;
 const remoteCurrentHash=remoteCurrent?hash(remoteCurrent.body):null;
 const remoteDayHash=remoteDay?hash(remoteDay.body):null;
 const d1CurrentMatch=Boolean(remoteCurrent&&remoteCurrent.stored_at===local.current.stored_at&&
  remoteCurrentHash===localCurrentHash);
 const d1DayMatch=Boolean(remoteDay&&remoteDay.stored_at===local.day.stored_at&&
  remoteDayHash===localDayHash);
 const d1Same=Boolean(remoteCurrent&&remoteDay&&
  remoteCurrent.stored_at===remoteDay.stored_at&&remoteCurrentHash===remoteDayHash);
 stages.d1Current=d1CurrentMatch;stages.d1Day=d1DayMatch;stages.d1CurrentDaySame=d1Same;
 let d1Growth=null;
 if(remoteCurrent&&validateRow(remoteCurrent)){
  try{d1Growth=validateGrowthDomain(JSON.parse(remoteCurrent.body));}catch{}
 }
 const apiBody=api?.body,apiGrowth=api?.httpStatus===200?validateGrowthDomain(apiBody):null;
 const apiHttp=api?.httpStatus===200&&apiGrowth!==null;
 const expectedApiAt=remoteCurrent?iso(remoteCurrent.stored_at):null;
 const apiTimestamp=apiHttp&&typeof api.snapshotAt==='string'&&
  Number.isFinite(Date.parse(api.snapshotAt))&&new Date(api.snapshotAt).toISOString()===expectedApiAt;
 const localGrowthHash=hash(canonical(localCurrentGrowth));
 const d1GrowthHash=d1Growth?hash(canonical(d1Growth)):null;
 const apiGrowthHash=apiGrowth?hash(canonical(apiGrowth)):null;
 const apiGrowthMatch=Boolean(d1Growth&&apiGrowth&&d1GrowthHash===apiGrowthHash&&
  localGrowthHash===apiGrowthHash);
 stages.apiHttp=apiHttp;stages.apiTimestamp=Boolean(apiTimestamp);
 stages.apiGrowthProjection=apiGrowthMatch;
 stages.generationStable=generationStable;
 const all=Object.values(stages).every(Boolean);
 const hasMismatch=Boolean(
  remoteCurrent&&!d1CurrentMatch||remoteDay&&!d1DayMatch||
  remoteCurrent&&remoteDay&&!d1Same||
  api?.httpStatus===200&&apiGrowth&&!apiGrowthMatch||
  apiHttp&&api.snapshotAt&&!apiTimestamp
 );
 const status=all?'PASS':hasMismatch?'MISMATCH':'STATE_UNKNOWN';
 const code=all?'GROWTH_R2_D1_API_CURRENT_DAY_MATCHED':
  !generationStable?'GROWTH_R2_LOCAL_GENERATION_CHANGED':
  hasMismatch?'GROWTH_R2_D1_API_BODY_MISMATCH':
  api?.httpStatus!==200?'GROWTH_R2_PUBLIC_API_UNAVAILABLE':
  !remoteCurrent||!remoteDay?'GROWTH_R2_D1_ROWS_UNAVAILABLE':
  'GROWTH_R2_PUBLIC_READBACK_INCOMPLETE';
 return {status,code,evidenceScope:base.evidenceScope,stages,
  local:{dayKey:local.dayKey,storedAt:localCurrentAt,
   currentBodySha256:localCurrentHash,dayBodySha256:localDayHash,
   currentDaySame},
  d1:{readCompleted:Boolean(d1),currentPresent:Boolean(remoteCurrent),dayPresent:Boolean(remoteDay),
   currentStoredAt:remoteCurrent?iso(remoteCurrent.stored_at):null,
   dayStoredAt:remoteDay?iso(remoteDay.stored_at):null,
   currentBodySha256:remoteCurrentHash,dayBodySha256:remoteDayHash,
   currentMatchesLocal:d1CurrentMatch,dayMatchesLocal:d1DayMatch,currentDaySame:d1Same},
  api:{httpStatus:api?.httpStatus??null,snapshotAt:api?.snapshotAt??null,
   bodySha256:api?.bodySha256??null,
   growthProjectionSha256:apiGrowthHash,
   growthProjectionMatchesD1AndLocal:apiGrowthMatch,
   asOfDate:apiGrowth?.asOfDate??null,score:apiGrowth?.score??null,
   methodologyVersion:apiGrowth?.methodologyVersion??null,indicatorCount:apiGrowth?.indicators?.length??null},
  providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:true};
}

export async function inspectGrowthR2PublicReadback(dataRoot,{
 localRead=readLocalRows,queryFixed=readPublicMarketRows,fetchFixed=readPublicApi,
 fileSystem=fs
}={}){
 const base={status:'STATE_UNKNOWN',code:'GROWTH_R2_PUBLIC_READBACK_UNVERIFIED',
  evidenceScope:'GROWTH_R2_D1_CURRENT_DAY_AND_PUBLIC_API',
  providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false};
 let before,after,remote,api,day;
 try{
  before=await localRead(dataRoot,{fileSystem});
  if(!before?.current||!before?.day)return {...base,code:'GROWTH_R2_LOCAL_READ_UNVERIFIED',
   sqliteOpened:true};
  day=before.dayKey;
  if(!validDate(day))return {...base,code:'GROWTH_R2_LOCAL_DAY_INVALID',sqliteOpened:true};
 }catch{return {...base,code:'GROWTH_R2_LOCAL_READ_FAILED',sqliteOpened:false};}
 try{remote=await queryFixed(dataRoot,day,{fileSystem});}
 catch{return {...base,code:'GROWTH_R2_D1_READ_UNVERIFIED',sqliteOpened:true};}
 try{api=await fetchFixed();}
 catch{api={httpStatus:null,reasonCode:'PUBLIC_GET_UNAVAILABLE'};}
 try{after=await localRead(dataRoot,{fileSystem});}
 catch{return {...base,code:'GROWTH_R2_LOCAL_RECHECK_FAILED',sqliteOpened:true};}
 const stable=localIdentity(before)!==null&&localIdentity(before)===localIdentity(after);
 const compared=compareGrowthR2PublicReadback(before,remote,api,{generationStable:stable});
 return {...compared,observedAt:new Date().toISOString(),
  publicApiReasonCode:api?.reasonCode??null,
  providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:true};
}
