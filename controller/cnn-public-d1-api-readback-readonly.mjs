// CNN #1521: fixed, read-only SQLite->D1->public GET evidence for 1D/1W.
// No supplier access, arbitrary SQL, writes, deployment, or raw payload in receipts.
import fs from 'node:fs';
import {verifyArchiveFromFile} from './cnn-archive-sqlite-readonly.mjs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {inspectFearGreedArchive} from './fear-greed-archive-readonly.mjs';
import {selectR6GitBinary} from './employment-r6-d1-readback-readonly.mjs';

export const CNN_PUBLIC_OPERATION='cnn-public-d1-api-readback-readonly';
const SQL="SELECT body,stored_at FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key=? AND snapshot_key=? LIMIT 2";
const FEEDS=Object.freeze([
 ['observed','fear-greed-observed','CNN_OBSERVED_ARCHIVE_R1','observations','observedAt'],
 ['checks','fear-greed-verified-checks','CNN_VERIFIED_CHECKS_R1','checks','checkedAt']
]);
const PERIODS=Object.freeze(['1D','1W']);
const URLS=Object.freeze({
 current:'https://zgmini.kr/api/fear-greed',
 '1D':'https://zgmini.kr/api/fear-greed/observations?period=1D',
 '1W':'https://zgmini.kr/api/fear-greed/observations?period=1W'
});
const MAX=750000, SHA40=/^[a-f0-9]{40}$/;
const iso=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))&&
 new Date(t).toISOString()===t;
const score=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100;
const stamp=x=>Number.isSafeInteger(Number(x))&&Number(x)>0?Number(x):null;
const hash=text=>createHash('sha256').update(text).digest('hex');
const base=code=>({status:'STATE_UNKNOWN',code,
 local:{status:'NOT_CHECKED'},d1:{status:'NOT_CHECKED'},api:{status:'NOT_CHECKED'},
 sameDayMatched:false,publicPeriodsMatched:false,providerCalls:0,d1Writes:0,
 operationalWrites:0,sqliteOpened:false});
function summarizeFeed(raw,kind,day){
 if(!raw)return {status:'MISSING',count:0,lastAt:null,storedAt:null,hash:null,points:[]};
 const [,key,version,field,timeKey]=FEEDS.find(x=>x[0]===kind);
 if(typeof raw.body!=='string'||Buffer.byteLength(raw.body,'utf8')>MAX)
  return {status:'INVALID',count:0,lastAt:null,storedAt:null,hash:null,points:[]};
 let body;try{body=JSON.parse(raw.body)}catch{return {status:'INVALID',count:0,lastAt:null,storedAt:null,hash:null,points:[]};}
 if(body?.version!==version||body?.date!==day||!Array.isArray(body[field])||
    body[field].length>1500)return {status:'INVALID',count:0,lastAt:null,storedAt:null,hash:null,points:[]};
 const points=[];const seen=new Set();
 for(const p of body[field]){
  const at=p?.[timeKey];
  if(!iso(at)||at.slice(0,10)!==day||!score(p?.score)||seen.has(at))
   return {status:'INVALID',count:0,lastAt:null,storedAt:null,hash:null,points:[]};
  if(kind==='checks'&&(!iso(p?.sourceObservedAt)||Date.parse(p.sourceObservedAt)>Date.parse(at)+300000||
     p.sourceStoredAt!==Date.parse(at)))
   return {status:'INVALID',count:0,lastAt:null,storedAt:null,hash:null,points:[]};
  seen.add(at);points.push(kind==='checks'?
    {checkedAt:at,sourceObservedAt:p.sourceObservedAt,score:p.score}:
    {observedAt:at,score:p.score});
 }
 points.sort((a,b)=>a[timeKey].localeCompare(b[timeKey]));
 return {status:'READ',count:points.length,lastAt:points.at(-1)?.[timeKey]??null,
  storedAt:stamp(raw.stored_at),hash:hash(raw.body),points};
}
const digest=(points,field,day)=>JSON.stringify(points.filter(p=>iso(p?.[field])&&p[field].slice(0,10)===day)
 .map(p=>field==='checkedAt'?{checkedAt:p.checkedAt,sourceObservedAt:p.sourceObservedAt,score:p.score}:
  {observedAt:p.observedAt,score:p.score}).sort((a,b)=>a[field].localeCompare(b[field])));
export function compareCnnPublicReadback(local,rows,replies,{day}={}){
 const out=base('CNN_PUBLIC_READBACK_UNVERIFIED'),localRows=local?.local;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day??'')||!localRows||localRows.status!=='READ')
  return {...out,code:'CNN_LOCAL_SQLITE_UNVERIFIED'};
 const observed=localRows.original?.recentDates?.find(x=>x.date===day);
 const checked=localRows.checks?.recentDates?.find(x=>x.date===day);
 if(!observed||!checked)return {...out,code:'CNN_LOCAL_DAY_INCOMPLETE',
  local:{status:'DAY_INCOMPLETE',date:day},sqliteOpened:true};
 const d1observed=summarizeFeed(rows?.observed,'observed',day);
 const d1checks=summarizeFeed(rows?.checks,'checks',day);
 const exact=localRows.exactCnnDay;
 const exactMatch=(kind,remote)=>exact?.date===day&&
  typeof exact.rows?.[kind]?.bodySha256==='string'&&
  /^[a-f0-9]{64}$/.test(exact.rows[kind].bodySha256)&&
  exact.rows[kind].bodySha256===remote.hash&&
  Number.isSafeInteger(exact.rows[kind].storedAt)&&exact.rows[kind].storedAt>0;
 const sourceSame=d1observed.status==='READ'&&exactMatch('observed',d1observed)&&d1observed.count===observed.count&&
  d1observed.lastAt===observed.lastAt;
 const checkSame=d1checks.status==='READ'&&exactMatch('checks',d1checks)&&d1checks.count===checked.count&&
  d1checks.lastAt===checked.lastAt;
 // Current source score must agree if the latest local original has that observedAt.
 const cur=localRows.currentPublic;
 const scoreSame=cur?.observedAt===observed.lastAt&&score(cur.score)&&
  d1observed.points.at(-1)?.score===cur.score;
 const localMatched=sourceSame&&checkSame&&scoreSame;
 const d1={status:localMatched?'MATCHED':
    d1observed.status==='MISSING'||d1checks.status==='MISSING'?'MISSING_OR_LAG':
    d1observed.status==='INVALID'||d1checks.status==='INVALID'?'INVALID':'MISMATCH',
  date:day,observedCount:d1observed.count,checkedCount:d1checks.count,
  lastObservedAt:d1observed.lastAt,lastCheckedAt:d1checks.lastAt,
  observedStoredAt:d1observed.storedAt,checkedStoredAt:d1checks.storedAt,
  observedBodySha256:d1observed.hash,checkedBodySha256:d1checks.hash};
 const api={status:'NOT_CHECKED',periods:{}};
 for(const period of PERIODS){
  const response=replies?.[period];
  const actual=response?.body,valid=response?.httpStatus===200&&
   actual?.period===period&&actual?.status==='READY'&&
   typeof actual?.range?.start==='string'&&typeof actual?.range?.end==='string'&&
   actual.range.start<=day&&day<=actual.range.end&&
   Array.isArray(actual.points)&&Array.isArray(actual.checkedPoints);
  const observedMatch=valid&&d1observed.status==='READ'&&
   digest(actual.points,'observedAt',day)===digest(d1observed.points,'observedAt',day);
  const checksMatch=valid&&d1checks.status==='READ'&&
   digest(actual.checkedPoints,'checkedAt',day)===digest(d1checks.points,'checkedAt',day);
  api.periods[period]={httpStatus:response?.httpStatus??null,
   status:observedMatch&&checksMatch?'MATCHED':
    response?.httpStatus!==200?'UNAVAILABLE':'MISMATCH_OR_UNVERIFIED',
   observedMatch:Boolean(observedMatch),checksMatch:Boolean(checksMatch)};
 }
 const publicMatched=PERIODS.every(p=>api.periods[p].status==='MATCHED');
 api.status=publicMatched?'MATCHED':'PARTIAL_OR_UNVERIFIED';
 const all=localMatched&&publicMatched;
 return {...out,status:all?'PASS':'STATE_UNKNOWN',
  code:all?'CNN_SQLITE_D1_API_1D_1W_MATCHED':
   !localMatched?'CNN_D1_LOCAL_NOT_MATCHED':'CNN_PUBLIC_API_NOT_MATCHED',
  local:{status:'READ',date:day,observedCount:observed.count,checkedCount:checked.count,
   lastObservedAt:observed.lastAt,lastCheckedAt:checked.lastAt,
   currentScore:cur?.observedAt===observed.lastAt?cur.score:null},
  d1,api,sameDayMatched:localMatched,publicPeriodsMatched:publicMatched,
  sqliteOpened:true};
}
const CNN_D1_PHASES=new Set([
 'CONFIG_READ','CONFIG_PARSE','CONFIG_VALIDATE','CHECKOUT_RESOLVE','GIT_BINARY',
 'GIT_HEAD','GIT_FILE_INTEGRITY','CLIENT_IMPORT','CLIENT_INIT','D1_SELECT'
]);
const CNN_D1_SAFE_ERRORS=new Set([
 'WRANGLER_LOGIN_REQUIRED','WRANGLER_AUTH_REFRESH_TIMEOUT',
 'D1_AUTH_RESOLUTION_FAILED','D1_OUTCOME_UNKNOWN','D1_BATCH_FAILED',
 'D1_HTTP_401','D1_HTTP_403','D1_HTTP_429','D1_HTTP_500',
 'D1_HTTP_502','D1_HTTP_503','D1_HTTP_504'
]);
// Only finite, predefined phases/errors may leave the PC. Never emit raw
// Git stderr, SQL, API body, file paths, credential text or exception messages.
export function classifyCnnD1ReadFailure(error){
 const failurePhase=CNN_D1_PHASES.has(error?.cnnPhase)?
  error.cnnPhase:'UNCLASSIFIED';
 const code=typeof error?.cnnSafeCode==='string'?error.cnnSafeCode:error?.message;
 const safeError=CNN_D1_SAFE_ERRORS.has(code)?code:null;
 return {failurePhase,...(safeError?{safeError}:{})};
}
async function readD1(dataRoot,fileSystem,day,{pointOnly=false,marketOnly=false,archiveOnly=false}={}){
 let phase='CONFIG_READ';
 try{
 const cfg=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer','config.json'),
  {fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});
 if(!cfg.ok)throw Error('CNN_CONFIG_MISSING');
 phase='CONFIG_PARSE';
 const c=JSON.parse(cfg.bytes.toString('utf8'));
 phase='CONFIG_VALIDATE';
 if(!SHA40.test(c?.source??'')||!/^[a-f0-9]{32}$/.test(c?.account??'')||
  !/^[a-f0-9-]{36}$/.test(c?.core??''))throw Error('CNN_CONFIG_INVALID');
 phase='CHECKOUT_RESOLVE';
 const checkout=path.resolve(dataRoot,'..','projects','zgmini-earnings-history-pc-release');
 const root=(fileSystem.realpathSync.native??fileSystem.realpathSync)(checkout);
 phase='GIT_BINARY';
 const gitBin=selectR6GitBinary({exists:fileSystem.existsSync});
 if(!gitBin)throw Error('CNN_GIT_MISSING');
 const git=args=>execFileSync(gitBin,
  ['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false','-C',root,...args],
  {encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:65536,
   env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},
   stdio:['ignore','pipe','ignore']}).trim();
 phase='GIT_HEAD';
 if(git(['rev-parse','HEAD'])!==c.source)throw Error('CNN_SOURCE_MISMATCH');
 phase='GIT_FILE_INTEGRITY';
 for(const p of ['scripts/pc-writer/d1.mjs','scripts/pc-writer/d1-transient.mjs',
  'scripts/pc-writer/d1-diagnostics.mjs']){
  git(['ls-files','--error-unmatch','--',p]);git(['diff','--quiet','HEAD','--',p]);
  const f=path.join(root,...p.split('/')),s=fileSystem.lstatSync(f);
  if(!s.isFile()||s.isSymbolicLink())throw Error('CNN_SOURCE_FILE_INVALID');
 }
 phase='CLIENT_IMPORT';
 const {client,credential}=await import(pathToFileURL(path.join(root,'scripts','pc-writer','d1.mjs')).href);
 phase='CLIENT_INIT';
 const remote=client(c,()=>credential(root)),result={};
 phase='D1_SELECT';
 // Fixed public market current/day only; same authenticated client.
 // No caller-controlled SQL, DB, URL or table selection.
 if(archiveOnly)return await verifyArchiveFromFile({sqlitePath:path.join(dataRoot,'pc-writer','storage','core.sqlite'),verifiedRoot:dataRoot,d1Client:remote,core:c.core});
 if(marketOnly)return await readFixedMarketSnapshotPair((sql,params)=>remote.query(c.core,sql,params),day);
 for(const [kind,feed] of pointOnly?[FEEDS[0],['current','fear-greed']]:FEEDS){
  const rows=(await remote.query(c.core,SQL,[feed,kind==='current'?'current':day])).results;
  if(!Array.isArray(rows)||rows.length>1)throw Error('CNN_D1_READ_SHAPE');
  result[kind]=rows[0]??null;
 }
 return result;
 }catch(error){
  const failure=new Error('CNN_APPROVED_D1_READ_UNVERIFIED');
  failure.cnnPhase=phase;
  if(CNN_D1_SAFE_ERRORS.has(error?.message))failure.cnnSafeCode=error.message;
  throw failure;
 }
}
// Fixed two-key snapshot: one SQL statement, no caller-selected SQL/table.
export async function readFixedMarketSnapshotPair(query,day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||
  !Number.isFinite(Date.parse(day+'T00:00:00Z'))||
  new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day)
  throw Error('MARKET_DAY_INVALID');
 const sql='SELECT snapshot_key,body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key IN (?,?) LIMIT 3';
 const rows=(await query(sql,['current',day])).results;
 if(!Array.isArray(rows)||rows.length>2)throw Error('MARKET_D1_READ_SHAPE');
 const result={current:null,day:null};
 for(const row of rows){
  const kind=row?.snapshot_key==='current'?'current':row?.snapshot_key===day?'day':null;
  if(!kind||result[kind]!==null)throw Error('MARKET_D1_READ_SHAPE');
  result[kind]={body:row.body,stored_at:row.stored_at};
 }
 return result;
}
// Fixed market snapshot access reuses the existing Writer authentication path.
export async function readPublicMarketRows(dataRoot,day,{fileSystem=fs}={}){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||
  !Number.isFinite(Date.parse(day+'T00:00:00Z'))||
  new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day)
  throw Error('MARKET_DAY_INVALID');
 return readD1(dataRoot,fileSystem,day,{marketOnly:true});
}
async function readApi(period,fetcher=fetch){
 const response=await fetcher(URLS[period],{method:'GET',redirect:'error',
  headers:{accept:'application/json','cache-control':'no-cache'},signal:AbortSignal.timeout(12000)});
 const httpStatus=response.status;
 if(!response.ok||Number(response.headers.get('content-length')??'0')>MAX||!response.body)
  return {httpStatus,body:null};
 const reader=response.body.getReader(),parts=[];let n=0;
 try{while(n<=MAX){const {done,value}=await reader.read();if(done)break;
  n+=value.byteLength;if(n>MAX)break;parts.push(value);}}
 finally{await reader.cancel().catch(()=>{});}
 if(n>MAX)return {httpStatus,body:null};
 try{return {httpStatus,body:JSON.parse(Buffer.concat(parts).toString('utf8'))};}
 catch{return {httpStatus,body:null};}
}
export async function inspectCnnPublicReadback(dataRoot,{
 localProbe=inspectFearGreedArchive,queryFixed=null,fetchFixed=null,fileSystem=fs,clock=Date.now
}={}){
 const out=base('CNN_PUBLIC_READBACK_UNVERIFIED');
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))
  return {...out,code:'CNN_DATA_ROOT_INVALID'};
 let local;
 try{local=localProbe(dataRoot,{exactCnnDay:true})}catch{return {...out,code:'CNN_LOCAL_READ_UNVERIFIED'};}
 const current=local?.local?.currentPublic;
 if(!iso(current?.observedAt))return {...out,code:'CNN_CURRENT_SOURCE_UNVERIFIED'};
 const day=current.observedAt.slice(0,10);
 const original=local?.local?.original?.recentDates?.find(x=>x.date===day);
 const checks=local?.local?.checks?.recentDates?.find(x=>x.date===day);
 if(!original||!checks)return {...out,code:'CNN_LOCAL_DAY_INCOMPLETE',
  local:{status:'DAY_INCOMPLETE',date:day},sqliteOpened:true};
 // Fixed 1D/1W windows only; source dates outside both are reported stale.
 if(clock()-Date.parse(current.observedAt)>2*86400000)
  return {...out,code:'CNN_CURRENT_STALE_FOR_1D',local:{status:'STALE',date:day}};
 let rows;
 try{rows=queryFixed?await queryFixed(day):await readD1(dataRoot,fileSystem,day);}
 catch(error){return {...out,code:'CNN_APPROVED_D1_READ_UNVERIFIED',
  ...classifyCnnD1ReadFailure(error),sqliteOpened:local?.sqliteOpened===true};}
 const replies={};
 for(const period of PERIODS){
  try{replies[period]=fetchFixed?await fetchFixed(period):await readApi(period);}
  catch{replies[period]={httpStatus:null,body:null};}
 }
 return compareCnnPublicReadback(local,rows,replies,{day});
}

/** Direct W06 acceptance read: one real public current point across stores.
 * The old full-day reader is unchanged. No checks/composite/tasks dependency,
 * provider call, write, private payload or caller-supplied path/query.
 */
function currentPoint(body){
 return body?.status==='verified'&&iso(body.observedAt)&&score(body.score)?
  {observedAt:body.observedAt,score:body.score}:null;
}
function storedCurrent(row){
 try{return typeof row?.body==='string'&&Buffer.byteLength(row.body,'utf8')<=MAX?
  currentPoint(JSON.parse(row.body)):null;}catch{return null}
}
function readLocalPoint(dataRoot,day){
 let db;
 try{
  db=new DatabaseSync(path.join(dataRoot,'pc-writer','storage','core.sqlite'),
   {readOnly:true,timeout:1000});
  db.exec('PRAGMA query_only=ON; BEGIN');
  const stmt=db.prepare(SQL);
  const single=(feed,key)=>{const rows=stmt.all(feed,key);return rows.length===1?rows[0]:null;};
  return {current:single('fear-greed','current'),
   observed:single('fear-greed-observed',day)};
 }finally{db?.close()}
}
const exactPoint=(a,b)=>Boolean(a&&b&&a.observedAt===b.observedAt&&Object.is(a.score,b.score));
function periodPoint(reply,period,point,{latest=true}={}){
 const v=reply?.body;
 if(reply?.httpStatus!==200||v?.status!=='READY'||v.period!==period||
  v.version!=='CNN_OBSERVED_ARCHIVE_R1'||v.sampled!==false||
  !Array.isArray(v.points)||v.totalObservedPoints!==v.points.length||
  v.points.length>13500)return null;
 if(v.points.some((p,i)=>!iso(p?.observedAt)||!score(p?.score)||
  (i>0&&v.points[i-1].observedAt>=p.observedAt)))return null;
 const day=point.observedAt.slice(0,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v.range?.start??'')||
  !/^\d{4}-\d{2}-\d{2}$/.test(v.range?.end??'')||
  day<v.range.start||day>v.range.end)return false;
 return (latest?exactPoint(v.points.at(-1),point):v.points.some(p=>exactPoint(p,point)))&&
  (period!=='1D'||v.points.length>=2);
}
export function compareCnnCurrentPoint(local,remote,replies){
 const publicPoint=replies?.current?.httpStatus===200?currentPoint(replies.current.body):null;
 const stages={localCurrent:null,localArchive:null,d1Current:null,d1Archive:null,oneDay:null,oneWeek:null};
 const out={status:'STATE_UNKNOWN',code:'CNN_PUBLIC_CURRENT_UNVERIFIED',
  evidenceScope:'SINGLE_PUBLIC_CURRENT_POINT_NOT_WHOLE_ARCHIVE',
  publicPoint,stages,providerCalls:0,d1Writes:0,operationalWrites:0};
 if(!publicPoint)return out;
 const day=publicPoint.observedAt.slice(0,10);
 const localCurrent=storedCurrent(local?.current),remoteCurrent=storedCurrent(remote?.current);
 const archivePoint=rows=>{const v=summarizeFeed(rows?.observed,'observed',day);
  return v.status==='READ'?v.points.at(-1):null;};
 const localArchive=archivePoint(local),remoteArchive=archivePoint(remote);
 for(const [k,p] of Object.entries({localCurrent,localArchive,d1Current:remoteCurrent,d1Archive:remoteArchive}))
  stages[k]=p?exactPoint(p,publicPoint):null;
 stages.oneDay=periodPoint(replies?.['1D'],'1D',publicPoint);
 stages.oneWeek=periodPoint(replies?.['1W'],'1W',publicPoint);
 const pass=Object.values(stages).every(v=>v===true);
 const advanced=[localCurrent,localArchive,remoteCurrent,remoteArchive]
  .some(p=>p&&p.observedAt>publicPoint.observedAt);
 return {...out,status:pass?'PASS':'STATE_UNKNOWN',
  code:pass?'CNN_CURRENT_POINT_MATCHED':advanced?'CNN_SOURCE_ADVANCED_DURING_READ':
  'CNN_CURRENT_POINT_NOT_MATCHED'};
}
export async function inspectCnnCurrentPointReadback(dataRoot,{
 localRead=readLocalPoint,queryFixed=null,fetchFixed=null,fileSystem=fs
}={}){
 const replies={};
 await Promise.all(['current','1D','1W'].map(async period=>{
  try{replies[period]=fetchFixed?await fetchFixed(period):await readApi(period);}
  catch{replies[period]={httpStatus:null,body:null};}
 }));
 const target=replies.current?.httpStatus===200?currentPoint(replies.current.body):null;
 if(!target)return compareCnnCurrentPoint(null,null,replies);
 const day=target.observedAt.slice(0,10);
 let local=null,remote=null,failure=null;
 try{local=localRead(dataRoot,day)}catch{/* read failure stays unknown */}
 try{remote=queryFixed?await queryFixed(day):await readD1(dataRoot,fileSystem,day,{pointOnly:true});}
 catch(error){failure=classifyCnnD1ReadFailure(error)}
 return {...compareCnnCurrentPoint(local,remote,replies),
  localReadCompleted:local!==null,d1ReadCompleted:remote!==null,
  ...(failure?{d1Failure:failure}:{})};
}

// Link an already observed public UI point to retained archives. Current rows
// may have legitimately advanced; never assert their historical contents.
// Require both public windows before consulting the stored archive at all.
export function validCnnReferencePoint(point){
 return point!==null&&typeof point==='object'&&!Array.isArray(point)&&
  Object.keys(point).sort().join(',')==='observedAt,score'&&iso(point.observedAt)&&score(point.score);
}
export async function inspectCnnReferencePointReadback(dataRoot,referencePoint,{
 localRead=readLocalPoint,queryFixed=null,fetchFixed=null,fileSystem=fs
}={}){
 const result={status:'STATE_UNKNOWN',code:'CNN_REFERENCE_PUBLIC_UNVERIFIED',
  evidenceScope:'RETAINED_ARCHIVE_LINK_TO_PUBLIC_UI_POINT_NOT_HISTORICAL_CURRENT_ROWS',
  publicPoint:null,stages:{localArchive:null,d1Archive:null,oneDay:null,oneWeek:null},
  providerCalls:0,d1Writes:0,operationalWrites:0};
 if(!validCnnReferencePoint(referencePoint))return {...result,code:'CNN_REFERENCE_INVALID'};
 const replies={};
 await Promise.all(PERIODS.map(async period=>{
  try{replies[period]=fetchFixed?await fetchFixed(period):await readApi(period);}
  catch{replies[period]={httpStatus:null,body:null};}
 }));
 const stages=result.stages;
 stages.oneDay=periodPoint(replies['1D'],'1D',referencePoint,{latest:false});
 stages.oneWeek=periodPoint(replies['1W'],'1W',referencePoint,{latest:false});
 if(stages.oneDay!==true||stages.oneWeek!==true)return result;
 result.publicPoint={observedAt:referencePoint.observedAt,score:referencePoint.score};
 const day=referencePoint.observedAt.slice(0,10);
 const member=rows=>{const archive=summarizeFeed(rows?.observed,'observed',day);
  return archive.status==='READ'?archive.points.some(p=>exactPoint(p,referencePoint)):null;};
 let local=null,remote=null,failure=null;
 try{local=localRead(dataRoot,day);}catch{}
 try{remote=queryFixed?await queryFixed(day):await readD1(dataRoot,fileSystem,day,{pointOnly:true});}
 catch(error){failure=classifyCnnD1ReadFailure(error);}
 stages.localArchive=member(local);stages.d1Archive=member(remote);
 const pass=Object.values(stages).every(v=>v===true);
 return {...result,status:pass?'PASS':'STATE_UNKNOWN',
  code:pass?'CNN_REFERENCE_ARCHIVES_MATCHED':'CNN_REFERENCE_ARCHIVES_UNVERIFIED',
  localReadCompleted:local!==null,d1ReadCompleted:remote!==null,
  ...(failure?{d1Failure:failure}:{})};
}

// Development-only entrypoint; not registered as an operating operation.
export async function inspectCnnArchiveParity(dataRoot,{fileSystem=fs}={}){
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return {status:'UNKNOWN',code:'CNN_DATA_ROOT_INVALID'};
 try{return mapCnnArchiveResult(await readD1(dataRoot,fileSystem,null,{archiveOnly:true}));}
 catch(error){return {status:'UNKNOWN',code:'CNN_APPROVED_D1_READ_UNVERIFIED',...classifyCnnD1ReadFailure(error)};}
}

export function mapCnnArchiveResult(result){
 const verdicts={PASS:'PASS',MISMATCH:'FAIL',INVALID:'FAIL',BACKLOG:'STATE_UNKNOWN',RECONCILE_REQUIRED:'STATE_UNKNOWN',REMOTE_ONLY:'STATE_UNKNOWN',PENDING:'STATE_UNKNOWN',LIMIT_EXCEEDED:'BLOCKED',UNKNOWN:'STATE_UNKNOWN'};
 const raw=Object.hasOwn(verdicts,result?.status)?result.status:'UNKNOWN';
 return {...result,status:verdicts[raw],code:'CNN_ARCHIVE_PARITY_'+raw,archiveVerdict:raw,providerCalls:0,d1Writes:0,operationalWrites:0};
}
