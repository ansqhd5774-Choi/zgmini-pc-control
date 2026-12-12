// A-grade Growth R2 D1/API readback. Fixed local SQLite, D1 current/day,
// and public GET only. No collection, provider calls, writes, or publication.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readPublicMarketRows} from './cnn-public-d1-api-readback-readonly.mjs';

const URL='https://zgmini.kr/api/market-score';
const METHOD='GROWTH_R2_G16_CANDIDATE_R1';
const ACTUAL_MODE='STORED_DAILY_GROWTH_R2';
const REFERENCE_MODE='CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT';
const REFERENCE_POLICY='GROWTH_R2_DAILY_OBSERVATION_REFERENCE_V1';
const MAX=2_000_000;
const SHA64=/^[a-f0-9]{64}$/;
const DAY=/^20[0-9]{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])$/;
const validDay=s=>typeof s==='string'&&DAY.test(s)&&
 Number.isFinite(Date.parse(s+'T00:00:00Z'))&&
 new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const validScore=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100;
const FEATURES=Object.freeze([
 ['G010','Census M3'],['G011','Census M3'],['G012','Census M3'],['G013','Census M3'],
 ['G014','Census M3'],['G015','Census M3'],['G016','Census M3'],['G017','Census M3 derived'],
 ['G018','Census M3 derived'],['G019','Federal Reserve G.17'],['G020','Federal Reserve G.17'],
 ['G021','Federal Reserve G.17'],['G022','Federal Reserve G.17'],['G023','Federal Reserve G.17'],
 ['G024','Federal Reserve G.17'],['G035','BLS CES'],['G036','BLS CES'],['G040','BLS CES'],
 ['G042','BLS CES'],['G043','BLS CES'],['G044','BLS CES'],['G060','Census BFS'],
 ['G061','Census BFS'],['G062','Census BFS']
]);
const WEIGHTS=Object.freeze({
 G010:0.010416666666666666,G011:0.010416666666666666,G012:0.010416666666666666,
 G013:0.010416666666666666,G014:0.010416666666666666,G015:0.08333333333333333,
 G016:0.010416666666666666,G017:0.010416666666666666,G018:0.010416666666666666,
 G019:0.020833333333333332,G020:0.020833333333333332,G021:0.020833333333333332,
 G022:0.020833333333333332,G023:0.041666666666666664,G024:0.041666666666666664,
 G035:0.03333333333333333,G036:0.03333333333333333,G040:0.03333333333333333,
 G042:0.03333333333333333,G043:0.03333333333333333,G044:0.16666666666666666,
 G060:0.1111111111111111,G061:0.1111111111111111,G062:0.1111111111111111
});
const releaseDate=t=>typeof t==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(t)&&Number.isFinite(Date.parse(t));
function staleDeadline(value,months){
 const d=new Date(value),m=d.getUTCMonth()+months;
 return new Date(Date.UTC(d.getUTCFullYear()+Math.floor(m/12),((m%12)+12)%12,d.getUTCDate(),23,59,59,999));
}
const epoch=n=>Number.isSafeInteger(n)&&n>0?n:null;
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
function stable(value){
 if(value===null||typeof value!=='object')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(stable).join(',')+']';
 return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+stable(value[k])).join(',')+'}';
}
function priorYearStart(asOf){
 const d=new Date(asOf+'T00:00:00Z'),year=d.getUTCFullYear()-1,month=d.getUTCMonth();
 const day=Math.min(d.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate());
 return new Date(Date.UTC(year,month,day)).toISOString().slice(0,10);
}
function daysBetween(start,end){
 return Math.round((Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000);
}
function summarizeGrowthBody(body,storedAt=null){
 const out={valid:false,storedAt,asOfDate:null,score:null,methodologyVersion:null,
  indicatorCount:0,actualHistoryDays:0,referenceHistoryDays:0,trendPoints:0};
 if(!body||typeof body!=='object'||Array.isArray(body)||body.status!=='SUCCESS'||
  !validDay(body.asOfDate)||!Array.isArray(body.domains))return out;
 const matches=body.domains.filter(x=>x?.id==='growth');
 if(matches.length!==1)return out;
 const d=matches[0],score=d.score,start=priorYearStart(body.asOfDate);
 const indicators=d.indicators,cutoff=Date.parse(body.asOfDate+'T23:59:59.999Z');
 const indicatorsValid=Array.isArray(indicators)&&indicators.length===FEATURES.length&&
  indicators.every((x,i)=>x?.id===FEATURES[i][0]&&x.status==='READY'&&
   x.source===FEATURES[i][1]&&validScore(x.score)&&validDay(x.observationDate)&&
   x.observationDate<=body.asOfDate&&releaseDate(x.availableAt)&&
   Date.parse(x.availableAt)<=cutoff&&staleDeadline(x.availableAt,2).getTime()>=cutoff);
 const weightedScore=indicatorsValid?indicators.reduce((sum,x)=>sum+x.score*WEIGHTS[x.id],0):null;
 const weightedScoreValid=weightedScore!==null&&Math.abs(weightedScore-d.score)<=1e-6;
 const back=d.growthBackcast,expectedDays=daysBetween(start,body.asOfDate);
 let referenceValid=back?.historyMode===REFERENCE_MODE&&back.policy===REFERENCE_POLICY&&
  back.lookAheadSafe===false&&back.methodologyVersion===METHOD&&back.asOfDate===body.asOfDate&&
  SHA64.test(d.inputSnapshotId??'')&&back.inputSnapshotId===d.inputSnapshotId&&
  Array.isArray(back.points)&&back.points.length===expectedDays;
 if(referenceValid){
  for(let i=0;i<back.points.length;i++){
   const p=back.points[i],expected=new Date(Date.parse(start+'T00:00:00Z')+i*86400000).toISOString().slice(0,10);
   if(p?.date!==expected||!(p.status==='READY'&&validScore(p.value)||
      p.status==='PARTIAL'&&p.value===null)){referenceValid=false;break;}
  }
 }
 const actual=d.growthActualHistory,actualPoints=actual?.points;
 let actualValid=actual?.historyMode===ACTUAL_MODE&&actual.methodologyVersion===METHOD&&
  actual.asOfDate===body.asOfDate&&Array.isArray(actualPoints)&&
  actualPoints.length>0&&actualPoints.length<=367;
 if(actualValid){
  let previous='';
  for(const p of actualPoints){
   if(!validDay(p?.date)||p.date<start||p.date>body.asOfDate||p.date<=previous||
    !validScore(p.value)){actualValid=false;break;}
   previous=p.date;
  }
  if(actualValid){
   const last=actualPoints.at(-1);
   actualValid=last.date===body.asOfDate&&last.value===score;
  }
 }
 const trend=Array.isArray(d.trend)?d.trend:[];
 const trendValid=trend.length>0&&trend.length<=24&&trend.every((p,i)=>
  validDay(p?.label)&&p.label<=body.asOfDate&&validScore(p.value)&&
  (i===0||trend[i-1].label<p.label))&&
  trend.at(-1)?.label===body.asOfDate&&trend.at(-1)?.value===score;
 const valid=d.status==='READY'&&d.methodologyVersion===METHOD&&
  d.freshness==='STORED_D1_HISTORY_ONLY'&&d.asOfDate===body.asOfDate&&
  validScore(score)&&d.coverage===24&&d.requiredCoverage===24&&
  Array.isArray(d.missingFactors)&&d.missingFactors.length===0&&
  typeof d.interpretation==='string'&&d.interpretation.startsWith('Growth R2: 24/24 stored feature history')&&
  indicatorsValid&&weightedScoreValid&&referenceValid&&actualValid&&trendValid;
 return {...out,valid,asOfDate:body.asOfDate,score:valid?score:null,
  methodologyVersion:valid?METHOD:null,indicatorCount:indicatorsValid?24:0,
  actualHistoryDays:actualValid?actualPoints.length:0,
  referenceHistoryDays:referenceValid?back.points.length:0,trendPoints:trendValid?trend.length:0};
}
function parseRow(row){
 const storedAt=epoch(row?.stored_at);
 if(!storedAt||typeof row?.body!=='string'||Buffer.byteLength(row.body,'utf8')>MAX)
  return {valid:false,storedAt,body:null,rawHash:null,canonicalHash:null,summary:summarizeGrowthBody(null,storedAt)};
 let body;try{body=JSON.parse(row.body);}catch{return {valid:false,storedAt,body:null,rawHash:null,canonicalHash:null,summary:summarizeGrowthBody(null,storedAt)};}
 const summary=summarizeGrowthBody(body,storedAt);
 return {valid:summary.valid,storedAt,body,rawHash:hash(row.body),
  canonicalHash:hash(stable(body)),summary};
}
function singleRow(rows){
 return Array.isArray(rows)&&rows.length===1?rows[0]:null;
}
export function readGrowthLocalSnapshots(dataRoot,{fileSystem=fs,
 openDatabase=filename=>new DatabaseSync(filename,{readOnly:true,timeout:1000})}={}){
 const unknown=code=>({state:'UNVERIFIED',code,current:null,day:null});
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return unknown('DATA_ROOT_INVALID');
 const filename=path.join(dataRoot,'pc-writer','storage','core.sqlite');
 let db,transaction=false;
 try{
  const root=fileSystem.realpathSync.native(dataRoot),stat=fileSystem.lstatSync(filename);
  if(!stat.isFile()||stat.isSymbolicLink()||!Number.isSafeInteger(stat.size)||stat.size<100||stat.size>2_000_000_000)
   return unknown('LOCAL_DB_FILE_UNSAFE');
  const real=fileSystem.realpathSync.native(filename),relative=path.relative(root,real);
  if(!relative||relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))
   return unknown('LOCAL_DB_PATH_UNSAFE');
  db=openDatabase(filename);db.exec('PRAGMA query_only=ON; BEGIN');transaction=true;
  const stmt=db.prepare('SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=? LIMIT 2');
  const current=singleRow(stmt.all('current'));
  if(!current){db.exec('ROLLBACK');transaction=false;return unknown('LOCAL_CURRENT_MISSING_OR_DUPLICATE');}
  const stored=epoch(current.stored_at);
  if(!stored){db.exec('ROLLBACK');transaction=false;return unknown('LOCAL_CURRENT_TIMESTAMP_INVALID');}
  const day=new Date(stored).toISOString().slice(0,10),dated=singleRow(stmt.all(day));
  db.exec('COMMIT');transaction=false;
  if(!dated)return unknown('LOCAL_DAY_MISSING_OR_DUPLICATE');
  return {state:'READ',code:'LOCAL_CURRENT_DAY_READ',day,current,dated};
 }catch{
  if(transaction){try{db?.exec('ROLLBACK');}catch{}}
  return unknown('LOCAL_SQLITE_READ_FAILED');
 }finally{try{db?.close();}catch{}}
}
function base(){
 return {status:'STATE_UNKNOWN',code:'GROWTH_R2_D1_API_NOT_VERIFIED',
  local:{status:'NOT_CHECKED',asOfDate:null,score:null,methodologyVersion:null,
   indicatorCount:0,actualHistoryDays:0,referenceHistoryDays:0,trendPoints:0},
  d1:{status:'NOT_CHECKED',currentMatched:false,dayMatched:false,
   currentStoredAt:null,dayStoredAt:null,currentBodyHashMatched:false,dayBodyHashMatched:false},
  api:{status:'NOT_CHECKED',httpStatus:null,bodyMatchedD1:false},
  providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false};
}
async function fetchPublic(fetcher=fetch){
 const response=await fetcher(URL,{method:'GET',redirect:'error',
  headers:{accept:'application/json','cache-control':'no-cache'},
  signal:AbortSignal.timeout(12000)});
 const httpStatus=response.status;
 const length=Number(response.headers?.get?.('content-length')??'0');
 if(!response.ok||!response.body||length>MAX)return {httpStatus,body:null};
 const reader=response.body.getReader(),chunks=[];let size=0;
 try{
  while(size<=MAX){
   const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;if(size>MAX)break;chunks.push(value);
  }
 }finally{await reader.cancel().catch(()=>{});}
 if(size>MAX)return {httpStatus,body:null};
 try{return {httpStatus,body:JSON.parse(Buffer.concat(chunks).toString('utf8')),
  snapshotAt:response.headers?.get?.('x-market-snapshot-at')??null};}
 catch{return {httpStatus,body:null};}
}
export function compareGrowthPublicEvidence(local,remote,apiResponse){
 const out=base();out.sqliteOpened=local?.state==='READ';
 const lc=parseRow(local?.current),ld=parseRow(local?.dated);
 if(local?.state!=='READ'||!lc.valid||!ld.valid||lc.summary.asOfDate!==local.day){
  return {...out,code:'GROWTH_LOCAL_CURRENT_DAY_UNVERIFIED',
   local:{...out.local,status:'UNVERIFIED'}};
 }
 out.local={status:'VERIFIED',asOfDate:lc.summary.asOfDate,score:lc.summary.score,
  methodologyVersion:lc.summary.methodologyVersion,indicatorCount:lc.summary.indicatorCount,
  actualHistoryDays:lc.summary.actualHistoryDays,referenceHistoryDays:lc.summary.referenceHistoryDays,
  trendPoints:lc.summary.trendPoints};
 const localDayMatched=lc.storedAt===ld.storedAt&&lc.rawHash===ld.rawHash&&
  lc.summary.asOfDate===local.day&&ld.summary.asOfDate===local.day;
 const rc=parseRow(remote?.current),rd=parseRow(remote?.day);
 const currentHashMatched=rc.valid&&lc.rawHash===rc.rawHash;
 const dayHashMatched=rd.valid&&ld.rawHash===rd.rawHash;
 const currentMatched=currentHashMatched&&lc.storedAt===rc.storedAt&&
  lc.summary.asOfDate===rc.summary.asOfDate;
 const dayMatched=dayHashMatched&&ld.storedAt===rd.storedAt&&
  ld.summary.asOfDate===rd.summary.asOfDate;
 const d1Complete=localDayMatched&&currentMatched&&dayMatched;
 out.d1={status:d1Complete?'VERIFIED':'MISMATCH_OR_MISSING',
  currentMatched,dayMatched,currentStoredAt:rc.storedAt,dayStoredAt:rd.storedAt,
  currentBodyHashMatched:Boolean(currentHashMatched),dayBodyHashMatched:Boolean(dayHashMatched),
  localCurrentDayMatched:Boolean(localDayMatched)};
 const api=apiResponse??{httpStatus:null,body:null};
 const apiSummary=summarizeGrowthBody(api.body);
 const d1Growth=rc.valid&&Array.isArray(rc.body?.domains)?
  rc.body.domains.filter(x=>x?.id==='growth'):[];
 const apiGrowth=apiSummary.valid&&Array.isArray(api.body?.domains)?
  api.body.domains.filter(x=>x?.id==='growth'):[];
 // The public route masks retired domains and overlays paid breadth. Compare
 // the complete Growth domain projection, not unrelated market-domain bytes.
 const apiHashMatched=apiSummary.valid&&d1Growth.length===1&&apiGrowth.length===1&&
  hash(stable(apiGrowth[0]))===hash(stable(d1Growth[0]));
 const expectedSnapshotAt=rc.valid?new Date(rc.storedAt).toISOString():null;
 const apiSnapshotAt=typeof api.snapshotAt==='string'?api.snapshotAt:null;
 const apiSnapshotMatched=Boolean(expectedSnapshotAt&&apiSnapshotAt===expectedSnapshotAt);
 const apiMatches=api.httpStatus===200&&apiSummary.valid&&apiHashMatched&&apiSnapshotMatched;
 out.api={status:apiMatches?'VERIFIED':api.httpStatus===200?'MISMATCH_OR_UNVERIFIED':'UNAVAILABLE',
  httpStatus:Number.isInteger(api.httpStatus)?api.httpStatus:null,
  asOfDate:apiSummary.valid?apiSummary.asOfDate:null,
  score:apiSummary.valid?apiSummary.score:null,
  methodologyVersion:apiSummary.valid?apiSummary.methodologyVersion:null,
  bodyMatchedD1:Boolean(apiHashMatched),snapshotAt:apiSnapshotAt,
  snapshotAtMatched:apiSnapshotMatched};
 const complete=d1Complete&&apiMatches;
 return {...out,status:complete?'PASS':'PARTIAL',
  code:complete?'GROWTH_R2_SQLITE_D1_API_MATCHED':
   !d1Complete?'GROWTH_R2_D1_LOCAL_MISMATCH':'GROWTH_R2_API_D1_MISMATCH'};
}
export async function inspectGrowthPublicReadback(dataRoot,{
 localRead=readGrowthLocalSnapshots,queryFixed=null,fetchFixed=null,fileSystem=fs
}={}){
 const out=base();
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))
  return {...out,code:'GROWTH_DATA_ROOT_INVALID'};
 let local;
 try{local=await localRead(dataRoot,{fileSystem});}
 catch{return {...out,code:'GROWTH_LOCAL_READ_FAILED'};}
 out.sqliteOpened=local?.state==='READ';
 if(local?.state!=='READ')return {...out,code:local?.code??'GROWTH_LOCAL_READ_FAILED'};
 const lc=parseRow(local.current),ld=parseRow(local.dated);
 const localSummary=lc.valid?{status:'VERIFIED',asOfDate:lc.summary.asOfDate,
  score:lc.summary.score,methodologyVersion:lc.summary.methodologyVersion,
  indicatorCount:lc.summary.indicatorCount,actualHistoryDays:lc.summary.actualHistoryDays,
  referenceHistoryDays:lc.summary.referenceHistoryDays,trendPoints:lc.summary.trendPoints}:
  {...out.local,status:'UNVERIFIED'};
 if(!lc.valid)return {...out,code:'GROWTH_LOCAL_CURRENT_INVALID',sqliteOpened:true,local:localSummary};
 if(!ld.valid||local.day!==lc.summary.asOfDate||local.day!==ld.summary.asOfDate)
  return {...out,code:'GROWTH_LOCAL_CURRENT_DAY_UNVERIFIED',sqliteOpened:true,local:localSummary};
 let remote;
 try{
  remote=queryFixed?await queryFixed(local.day):await readPublicMarketRows(dataRoot,local.day,{fileSystem});
 }catch{return {...out,status:'PARTIAL',code:'GROWTH_D1_READ_FAILED',sqliteOpened:true,local:localSummary};}
 let api;
 try{api=fetchFixed?await fetchFixed():await fetchPublic();}
 catch{api={httpStatus:null,body:null};}
 return compareGrowthPublicEvidence(local,remote,api);
}
