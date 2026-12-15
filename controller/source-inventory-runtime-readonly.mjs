// Fixed A-grade inventory of *stored* operational inputs. Never returns raw
// values, provider credentials, security identifiers, or observation bodies.
// DECLARED/ENABLED/CALENDAR_ELIGIBLE are separate audits, not inferred here.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {openSqliteReadonly} from './common.mjs';
import {gunzipSync} from 'node:zlib';
import {inspectEarningsCCheckpoint} from './earnings-c-checkpoint-readonly.mjs';

const DB_NAMES=Object.freeze(['core','history']);
const TABLES=Object.freeze({
 batch:'market_input_batches_v1',
 employment:'market_score_employment_r4_shadow_current_v1',
 employmentR6:'market_score_employment_r6_raw_snapshot_v1',
 breadth:'market_score_breadth_b1_r3_current_v1',
 breadthUniverse:'market_score_breadth_b1_r3_universe_v1',
 earningsUniverse:'market_score_earnings_e1_r3_universe_v1',
 consumption:'c1_r3_source_snapshots_v1',
 feeds:'public_feed_snapshots_v1',
});
const BATCH_KEYS=Object.freeze(['macro','credit','supply','fundFlows','bisDsr','bisTc','rates']);
// Classify/count metadata once. Never scan and sort every stored body for
// each family: those bodies can occupy most of the operational database.
function batchMetadata(db){
 const families=[...BATCH_KEYS,'__taws'];
 const patterns=[...BATCH_KEYS.map(key=>key+':%'),'release-calendar:treasury:taws:%'];
 const conditions=families.map(()=> 'WHEN batch_key LIKE ? THEN ?').join(' ');
 const rows=db.prepare(`WITH classified AS (
  SELECT batch_key,stored_at,CASE ${conditions} ELSE NULL END AS family
  FROM market_input_batches_v1
 ), ranked AS (
  SELECT family,batch_key,stored_at,COUNT(*) OVER (PARTITION BY family) AS n,
   ROW_NUMBER() OVER (PARTITION BY family ORDER BY stored_at DESC,batch_key ASC) AS position
  FROM classified
 ) SELECT family,batch_key,stored_at,n FROM ranked WHERE position=1`)
  .all(...families.flatMap((family,i)=>[patterns[i],family]));
 let count=0,latest=null;
 for(const row of rows){count+=row.n;if(row.stored_at!==null&&(latest===null||row.stored_at>latest))latest=row.stored_at;}
 return {rows:new Map(rows.map(row=>[row.family,row])),count,latest};
}
const CENSUS_2027_DIAGNOSTIC_KEY='release-calendar:census:diagnostic:2027';
// The collector writes this fixed family; marketOperationalStore appends the
// UTC collection day to the SQLite primary key (key:YYYY-MM-DD).
const TREASURY_TAWS_INPUT_PREFIX='release-calendar:treasury:taws:';
const TREASURY_TAWS_MAX_TEXT_BYTES=6*1024*1024;
const TREASURY_TAWS_SOURCE_URL='https://www.treasurydirect.gov/TA_WS/securities/search';
const CENSUS_DIAGNOSTIC_STATUSES=new Set(['READY','READY_WITH_FALLBACK','SOURCE_FAILED']);
const CENSUS_DIAGNOSTIC_CODES=new Set([
 'HTTP_400','HTTP_401','HTTP_403','HTTP_404','HTTP_408','HTTP_429',
 'HTTP_500','HTTP_502','HTTP_503','HTTP_504',
 'REQUEST_TIMEOUT_OR_ABORT','YEAR_EVENTS_EMPTY_OR_WRONG_YEAR',
 'SOURCE_TOO_LARGE','STORED_EVENTS_EMPTY','SOURCE_PARSE_OR_FORMAT_FAILED',
 'NETWORK_OR_RESPONSE_ERROR','SOURCE_UNCLASSIFIED',
]);
const SQLITE_MAGIC='SQLite format 3\0';
const MAX_DB_BYTES=64*1024**3;
const integer=x=>Number.isSafeInteger(x)&&x>=0?x:null;
const stamp=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d(?:T[\d:.]+Z)?$/.test(x)?x:null;
const noWrite=()=>({providerCalls:0,d1Writes:0,operationalWrites:0});
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function savedBatchKeyCounts(encoded){
 try{
  if(typeof encoded!=='string'||encoded.length>2_000_000)return {status:'SIZE_REJECTED'};
  const decoded=encoded.startsWith('gzip:')?
   gunzipSync(Buffer.from(encoded.slice(5),'base64'),{maxOutputLength:32_000_000}).toString('utf8'):encoded;
  if(Buffer.byteLength(decoded)>32_000_000)return {status:'SIZE_REJECTED'};
  const body=JSON.parse(decoded);
  if(!object(body))return {status:'INVALID_SHAPE'};
  const keys=x=>object(x)?Object.keys(x).length:null;
  return {status:'OBSERVED_KEYS_NOT_ACTIVE_SERIES_PROOF',
   rootSeriesKeys:keys(body.series),rateR2SeriesKeys:keys(body.rateR2?.series),
   externalKeys:keys(body.external),providerSummaryKeys:keys(body.providerSummary)};
 }catch{return {status:'UNREADABLE_OR_INVALID'};}
}

// Only one fixed, private Census troubleshooting key is read. Never return
// the raw source body, URLs, unexpected diagnostic fields or SQLite errors.
function census2027DiagnosticSummary(encoded,storedAt){
 try{
  if(typeof encoded!=='string'||encoded.length>12000)
   return {status:'UNREADABLE_OR_INVALID',year:2027};
  const decoded=encoded.startsWith('gzip:')?
   gunzipSync(Buffer.from(encoded.slice(5),'base64'),{maxOutputLength:16000}).toString('utf8'):encoded;
  if(Buffer.byteLength(decoded)>16000)return {status:'UNREADABLE_OR_INVALID',year:2027};
  const body=JSON.parse(decoded);
  if(!object(body)||body.year!==2027||!CENSUS_DIAGNOSTIC_STATUSES.has(body.status)||
     !Array.isArray(body.attempts)||body.attempts.length>2)
   return {status:'UNREADABLE_OR_INVALID',year:2027};
  const attempts=body.attempts.map(x=>({
   endpoint:x?.endpoint==='annual'||x?.endpoint==='official-list'?x.endpoint:'UNKNOWN',
   code:CENSUS_DIAGNOSTIC_CODES.has(x?.code)?x.code:'UNKNOWN',
  }));
  return {status:'OBSERVED',year:2027,collectionStatus:body.status,
   attempts,attemptedAt:stamp(body.attemptedAt),storedAt:integer(storedAt)};
 }catch{return {status:'UNREADABLE_OR_INVALID',year:2027};}
}

// Only bounded verification metadata is exposed. Never return the TA_WS rows,
// CUSIPs, source URL, raw response, unexpected fields or decode errors.
function treasuryTawsInputSummary(encoded,storedAt,batchKey){
 try{
  if(typeof batchKey!=='string'||
     !/^release-calendar:treasury:taws:20\d{2}-\d{2}-\d{2}$/.test(batchKey)||
     typeof encoded!=='string'||Buffer.byteLength(encoded)>20_000_000)
   return {status:'UNREADABLE_OR_INVALID'};
  const decoded=encoded.startsWith('gzip:')?
   gunzipSync(Buffer.from(encoded.slice(5),'base64'),{maxOutputLength:16_000_000}).toString('utf8'):encoded;
  if(Buffer.byteLength(decoded)>16_000_000)return {status:'UNREADABLE_OR_INVALID'};
  const body=JSON.parse(decoded);
  const validDay=d=>typeof d==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(d)&&
   Number.isFinite(Date.parse(d+'T00:00:00Z'))&&
   new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
  if(!object(body)||!validDay(body.fromDate)||!validDay(body.toDate)||
     !validDay(batchKey.slice(TREASURY_TAWS_INPUT_PREFIX.length))||
     batchKey.slice(TREASURY_TAWS_INPUT_PREFIX.length)!==body.toDate||
     Date.parse(body.toDate)-Date.parse(body.fromDate)>=365*86400000||
     body.toDate<body.fromDate||body.sourceUrl!==TREASURY_TAWS_SOURCE_URL||
     !Number.isSafeInteger(body.awardedCount)||
     body.awardedCount<1||body.awardedCount>2000||
     typeof body.text!=='string'||
     Buffer.byteLength(body.text)>TREASURY_TAWS_MAX_TEXT_BYTES)
   return {status:'UNREADABLE_OR_INVALID'};
  const rows=JSON.parse(body.text);
  if(!Array.isArray(rows)||rows.length<1||rows.length>2000)
   return {status:'UNREADABLE_OR_INVALID'};
  let eligibleAwardedRows=0;
  for(const r of rows){
   if(!object(r)||typeof r.competitiveAuctionCloseDate!=='string'||
      !/^20\d{2}-\d{2}-\d{2}T00:00:00(?:\.0+)?Z?$/.test(r.competitiveAuctionCloseDate))
    return {status:'UNREADABLE_OR_INVALID'};
   const day=r.competitiveAuctionCloseDate.slice(0,10);
   if(!validDay(day))return {status:'UNREADABLE_OR_INVALID'};
   if(day<body.fromDate||day>body.toDate)continue;
   // Match the collector parser's string-only ratio contract. A numeric JSON
   // value is not an awarded result in the approved parser.
   const ratio=typeof r.bidToCoverRatio==='string'?r.bidToCoverRatio.trim():'';
   if(!ratio||ratio.toLowerCase()==='null')continue;
   if(!/^\d+(?:\.\d+)?$/.test(ratio))return {status:'UNREADABLE_OR_INVALID'};
   eligibleAwardedRows++;
  }
  return {status:'OBSERVED',storedAt:integer(storedAt),fromDate:body.fromDate,
   toDate:body.toDate,rawRowCount:rows.length,storedAwardedCount:body.awardedCount,
   eligibleAwardedRows,eligibleCountMatchesStored:eligibleAwardedRows===body.awardedCount,
   textBytes:Buffer.byteLength(body.text),
   textSha256:createHash('sha256').update(body.text).digest('hex'),
   scope:'ELIGIBLE_RESULT_COUNT_NOT_FULL_PARSER_REVALIDATION'};
 }catch{return {status:'UNREADABLE_OR_INVALID'};}
}

function safePath(p,root,filesystem){
 try{
  const s=filesystem.lstatSync(p),real=filesystem.realpathSync(p);
  const rel=path.relative(root,real);
  return !s.isSymbolicLink()&&rel&&rel!=='..'&&!rel.startsWith('..'+path.sep)&&
   !path.isAbsolute(rel)?{real,stat:s}:null;
 }catch{return null;}
}

// WAL read-only connections can create a missing -shm file. Preserve the
// existing R6 preflight restriction: both sidecars must already be ordinary
// files before any SQLite handle is opened. A normal checkpoint may remove
// them, so missing sidecars mean STATE_UNKNOWN, not database corruption.
function preflight(file,root,filesystem){
 const entry=safePath(file,root,filesystem);
 if(!entry)return {status:'UNKNOWN',code:'DB_MISSING_OR_UNSAFE'};
 if(!entry.stat.isFile()||entry.stat.size<100||entry.stat.size>MAX_DB_BYTES)
  return {status:'UNKNOWN',code:'DB_SIZE_OR_TYPE_DENIED'};
 let fd,header;
 try{
  fd=filesystem.openSync(entry.real,'r');header=Buffer.alloc(20);
  if(filesystem.readSync(fd,header,0,20,0)!==20)throw Error('HEADER_SHORT');
 }catch{return {status:'UNKNOWN',code:'DB_HEADER_UNREADABLE'};}
 finally{if(fd!==undefined)filesystem.closeSync(fd);}
 if(header.toString('ascii',0,16)!==SQLITE_MAGIC||
    ![1,2].includes(header[18])||![1,2].includes(header[19]))
  return {status:'UNKNOWN',code:'DB_HEADER_INVALID'};
 if(header[18]===2||header[19]===2){
  for(const ext of ['-wal','-shm']){
   try{
    filesystem.lstatSync(file+ext);
    const side=safePath(file+ext,root,filesystem);
    if(!side?.stat.isFile()||side.stat.isSymbolicLink())
     return {status:'UNKNOWN',code:'WAL_SIDECAR_UNSAFE'};
   }catch(error){if(error?.code!=='ENOENT')return {status:'UNKNOWN',code:'WAL_SIDECAR_UNSAFE'};}
  }
 }
 return {status:'READY',code:'READONLY_OPEN_APPROVED',path:entry.real};
}

// R54-specific bounded inventory: check the exact already-stored current/day
// snapshots, not inferred chart points or a GET-time calculation.
function r54StoredEventSummary(db,tables){
 const result={status:'UNVERIFIED',reason:'SNAPSHOT_NOT_PRESENT',
  currentStoredAt:null,asOfDate:null,methodologyVersion:null,score:null,
  eventCalculatedAt:null,datedSnapshotMatched:false,trendLastDate:null,
  eventVerified:false};
 if(!tables.has('market_public_snapshots_v1'))
  return {...result,reason:'TABLE_NOT_PRESENT'};
 const current=db.prepare("SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key='current' LIMIT 1").get();
 if(!current)return result;
 const safeDay=d=>typeof d==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(d)&&
  Number.isFinite(Date.parse(d+'T00:00:00Z'))&&
  new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 const safeIso=d=>typeof d==='string'&&/^20\d{2}-\d{2}-\d{2}T/.test(d)&&
  Number.isFinite(Date.parse(d))&&new Date(d).toISOString()===d;
 if(typeof current.body!=='string'||Buffer.byteLength(current.body)>2_000_000)
  return {...result,reason:'CURRENT_BODY_UNREADABLE'};
 let body;try{body=JSON.parse(current.body);}catch{return {...result,reason:'CURRENT_BODY_UNREADABLE'};}
 if(!body||typeof body!=='object'||!safeDay(body.asOfDate))
  return {...result,reason:'CURRENT_BODY_INVALID'};
 const employment=Array.isArray(body.domains)?
  body.domains.filter(d=>d?.id==='employment'):[];
 const domain=employment.length===1?employment[0]:null;
 const score=typeof domain?.score==='number'&&Number.isFinite(domain.score)&&
  domain.score>=0&&domain.score<=100?domain.score:null;
 const resultBase={...result,currentStoredAt:integer(current.stored_at),
  asOfDate:body.asOfDate,methodologyVersion:
   domain?.methodologyVersion==='EMPLOYMENT_R54_STORED_4FACTOR_R1'?
    domain.methodologyVersion:null,score};
 if(!domain)return {...resultBase,reason:'EMPLOYMENT_DOMAIN_MISSING'};
 const dated=db.prepare('SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=? LIMIT 1')
  .get(body.asOfDate);
 const datedMatch=typeof dated?.body==='string'&&dated.body===current.body&&
  dated.stored_at===current.stored_at;
 const trend=Array.isArray(domain.trend)?domain.trend:[];
 const last=trend.at(-1),lastDate=last?.label??last?.date;
 const event=domain.lastCalculationEvent;
 const eventStamp=safeIso(event?.calculatedAt)?event.calculatedAt:null;
 const eventPresent=event?.kind==='R54_STORED_CALCULATION_EVENT_R1';
 const factorIds=['employment-41','employment-42','employment-43','employment-44'];
 const factorSources=['BLS / UNRATE','BLS / PAYEMS',
  'DOL ETA 539 / stored state claims','DOL ETA 539 / stored state claims breadth'];
 const factorWeights=[0.3,0.3,0.2,0.2];
 const factors=domain.indicators, dates=event?.factorObservationDates;
 const factorVerified=Array.isArray(factors)&&factors.length===4&&
  Array.isArray(dates)&&dates.length===4&&
  factors.every((factor,i)=>factor?.id===factorIds[i]&&
   factor.status==='READY'&&factor.source===factorSources[i]&&
   typeof factor.score==='number'&&Number.isFinite(factor.score)&&
   factor.score>=0&&factor.score<=100&&safeDay(factor.observationDate)&&
   factor.observationDate<=body.asOfDate&&dates[i]?.id===factorIds[i]&&
   dates[i]?.date===factor.observationDate)&&
  score!==null&&Math.abs(factors.reduce((sum,factor,i)=>
   sum+factor.score*factorWeights[i],0)-score)<=1e-6;
 const exact=body.status==='SUCCESS'&&body.updatedAt===eventStamp&&
  eventStamp?.slice(0,10)===body.asOfDate&&
  resultBase.methodologyVersion!==null&&
  event?.methodologyVersion===resultBase.methodologyVersion&&
  domain?.asOfDate===body.asOfDate&&domain?.status==='READY'&&
  score!==null&&
  factorVerified&&
  lastDate===body.asOfDate&&last?.pointKind==='R54_STORED_CALCULATION_EVENT_R1'&&
  last?.calculatedAt===eventStamp&&
  last?.value===score&&datedMatch;
 return {...resultBase,status:exact?'VERIFIED':'UNVERIFIED',
  reason:exact?'STORED_EVENT_CONFIRMED':eventPresent?'EVENT_INCONSISTENT':
   'EVENT_NOT_STORED',eventCalculatedAt:eventStamp,
  datedSnapshotMatched:datedMatch,trendLastDate:safeDay(lastDate)?lastDate:null,
  eventVerified:exact};
}

function inspectDb(file,root,{filesystem=fs,openDatabase=openSqliteReadonly}={}){
 const gate=preflight(file,root,filesystem);
 if(gate.status!=='READY')return {status:'STATE_UNKNOWN',code:gate.code,sqliteOpened:false};
 let db,queryStage='OPEN_READONLY';
 try{
  db=openDatabase(gate.path);
  queryStage='READONLY_PRAGMAS';
  db.exec('PRAGMA query_only=ON');
  db.exec('PRAGMA busy_timeout=4000');
  queryStage='TABLE_DISCOVERY';
  const tables=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name));
  const has=key=>tables.has(TABLES[key]);
  const row=sql=>db.prepare(sql).get();
  const found=Object.values(TABLES).filter(name=>tables.has(name)).length;
  const out={status:'PASS',code:'STORED_INVENTORY_READONLY',sqliteOpened:true,
   coverageStatus:found===0?'NO_TARGET_TABLES':found===Object.keys(TABLES).length?'ALL_TARGET_TABLES_PRESENT':'PARTIAL_TABLE_SET',
   observedTableCount:found,targetTableCount:Object.keys(TABLES).length,
   tableAvailability:Object.fromEntries(Object.entries(TABLES).map(([k,v])=>[k,tables.has(v)])),
   batch:null,employment:null,employmentR6:null,breadth:null,breadthUniverse:null,
   earningsUniverse:null,consumption:null,publicFeeds:null,census2027Diagnostic:null,
   treasuryTawsInput:null,earningsCompanionC:null,r54StoredEvent:null};
  // R54 probe must never invalidate unrelated source inventory results.
  queryStage='R54_STORED_SNAPSHOT';
  try{out.r54StoredEvent=r54StoredEventSummary(db,tables);}
  catch{out.r54StoredEvent={status:'UNVERIFIED',reason:'SNAPSHOT_QUERY_FAILED',
   eventVerified:false};}
  if(has('batch')){
   queryStage='BATCH';
   const metadata=batchMetadata(db);
   const known={};
   for(const key of BATCH_KEYS){
    const x=metadata.rows.get(key);
    const saved=x?db.prepare('SELECT body FROM market_input_batches_v1 WHERE batch_key=? LIMIT 1').get(x.batch_key):null;
    known[key]={storedBatches:integer(x?.n??0),latestStoredAt:integer(x?.stored_at??null),
     latestBodyKeys:saved?savedBatchKeyCounts(saved.body):{status:'NOT_STORED'}};
   }
   out.batch={storedBatches:integer(metadata.count),latestStoredAt:integer(metadata.latest),knownFamilies:known,
    distinctSeriesInsideBodies:'NOT_INSPECTED'};
   queryStage='TREASURY_TAWS_FIXED_INPUT';
   const tawsMetadata=metadata.rows.get('__taws');
   const taws=tawsMetadata?db.prepare('SELECT batch_key,body,stored_at FROM market_input_batches_v1 WHERE batch_key=? LIMIT 1')
    .get(tawsMetadata.batch_key):null;
   out.treasuryTawsInput=taws?
    treasuryTawsInputSummary(taws.body,taws.stored_at,taws.batch_key):{status:'NOT_STORED'};
  }
  if(has('employment')){
   queryStage='EMPLOYMENT_R4';
   const x=row('SELECT COUNT(*) AS n,MAX(retrieved_at) AS latest FROM market_score_employment_r4_shadow_current_v1');
   const keys=row('SELECT COUNT(*) AS n FROM (SELECT provider,provider_series_id,geography_type,geography_code FROM market_score_employment_r4_shadow_current_v1 GROUP BY provider,provider_series_id,geography_type,geography_code)');
   out.employment={observationRows:integer(x.n),uniqueProviderSeriesGeography:integer(keys.n),latestRetrievedAt:stamp(x.latest)};
  }
  if(has('employmentR6')){
   queryStage='EMPLOYMENT_R6';
   const x=row('SELECT COUNT(*) AS n,COUNT(DISTINCT snapshot_id) AS snapshots,MAX(retrieved_at) AS latest FROM market_score_employment_r6_raw_snapshot_v1');
   const keys=row('SELECT COUNT(*) AS n FROM (SELECT release_group,provider,request_key FROM market_score_employment_r6_raw_snapshot_v1 GROUP BY release_group,provider,request_key)');
   out.employmentR6={storedChunks:integer(x.n),snapshots:integer(x.snapshots),uniqueReleaseRequests:integer(keys.n),latestRetrievedAt:stamp(x.latest)};
  }
  if(has('breadth')){
   queryStage='BREADTH';
   const date=row('SELECT MAX(trade_date) AS d FROM market_score_breadth_b1_r3_current_v1')?.d;
   const x=date?db.prepare('SELECT COUNT(*) AS n,COUNT(DISTINCT ticker) AS u FROM market_score_breadth_b1_r3_current_v1 WHERE trade_date=?').get(date):{n:0,u:0};
   out.breadth={latestTradeDate:stamp(date),latestRows:integer(x.n),latestUniqueTickers:integer(x.u)};
  }
  if(has('breadthUniverse')){
   queryStage='BREADTH_UNIVERSE';
   const x=row('SELECT trade_date,member_count FROM market_score_breadth_b1_r3_universe_v1 ORDER BY trade_date DESC LIMIT 1');
   out.breadthUniverse={latestTradeDate:stamp(x?.trade_date),reportedMemberCount:integer(x?.member_count)};
  }
  // An independent, fixed-key BLS receipt; a missing C dataset must never
  // fail inventory checks for other source families.
  out.earningsCompanionC=inspectEarningsCCheckpoint(db);
  if(has('earningsUniverse')){
   queryStage='EARNINGS_UNIVERSE';
   const x=row('SELECT period_end,security_count,issuer_count,retrieved_at FROM market_score_earnings_e1_r3_universe_v1 ORDER BY period_end DESC LIMIT 1');
   out.earningsUniverse={latestPeriodEnd:stamp(x?.period_end),reportedSecurityCount:integer(x?.security_count),reportedIssuerCount:integer(x?.issuer_count),retrievedAt:stamp(x?.retrieved_at)};
  }
  if(has('consumption')){
   queryStage='CONSUMPTION';
   const d=row('SELECT MAX(score_date) AS d FROM c1_r3_source_snapshots_v1')?.d;
   const x=d?db.prepare('SELECT COUNT(*) AS n,COUNT(DISTINCT source_key) AS u,COUNT(DISTINCT provider) AS providers FROM c1_r3_source_snapshots_v1 WHERE score_date=?').get(d):{n:0,u:0,providers:0};
   out.consumption={latestScoreDate:stamp(d),storedRows:integer(x.n),uniqueSourceKeys:integer(x.u),uniqueProviders:integer(x.providers)};
  }
  if(has('feeds')){
   queryStage='PUBLIC_FEEDS';
   const x=row("SELECT COUNT(DISTINCT feed_key) AS n FROM public_feed_snapshots_v1 WHERE kind='output' AND snapshot_key='current'");
   out.publicFeeds={currentOutputFeedKeys:integer(x.n),countedAsRawInput:false};
   queryStage='CENSUS_2027_FIXED_DIAGNOSTIC';
   const diagnostic=db.prepare("SELECT body,stored_at FROM public_feed_snapshots_v1 WHERE kind='input' AND feed_key=? AND snapshot_key='current' LIMIT 1").get(CENSUS_2027_DIAGNOSTIC_KEY);
   out.census2027Diagnostic=diagnostic?
    census2027DiagnosticSummary(diagnostic.body,diagnostic.stored_at):{status:'NOT_STORED',year:2027};
  }
  return out;
 }catch{
  return {status:'STATE_UNKNOWN',code:'READONLY_QUERY_FAILED',firstFail:queryStage,sqliteOpened:!!db};
 }finally{try{db?.close();}catch{}}
}

/** Fixed dataRoot is supplied by the installed Controller, never by Issue JSON. */
export function inspectSourceInventory(dataRoot,opts={}){
 const filesystem=opts.fileSystem??fs;
 const result={status:'BLOCKED',code:'SOURCE_INVENTORY_DATA_ROOT_DENIED',
  scope:'STORED_PC_SQLITE_ONLY',overallUniqueSourceCount:null,
  declaredEnabledCalendarMapping:'NOT_INSPECTED',core:null,history:null,...noWrite()};
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return result;
 const real=(()=>{try{return filesystem.realpathSync(dataRoot)}catch{return null}})();
 if(!real||path.basename(real).toLowerCase()!=='data'||path.basename(path.dirname(real)).toLowerCase()!=='zgmini')return result;
 const pc=safePath(path.join(real,'pc-writer'),real,filesystem);
 const storage=pc&&safePath(path.join(real,'pc-writer','storage'),real,filesystem);
 if(!pc?.stat.isDirectory()||!storage?.stat.isDirectory())return result;
 for(const kind of DB_NAMES)result[kind]=inspectDb(path.join(storage.real,kind+'.sqlite'),real,opts);
 result.status=result.core?.status==='PASS'&&result.history?.status==='PASS'?'PASS':'STATE_UNKNOWN';
 result.code=result.status==='PASS'?'SOURCE_INVENTORY_STORED_READONLY':'SOURCE_INVENTORY_PARTIAL_READONLY';
 result.sqliteOpened=!!result.core?.sqliteOpened||!!result.history?.sqliteOpened;
 return result;
}
