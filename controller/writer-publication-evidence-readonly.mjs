// A/light ER1 evidence. Local output is readOnly/query_only SQLite; D1 metadata
// is from the authenticated Writer's existing local publication ledger.
import fs from 'node:fs';
import {projectCompanySecEvidence} from './company-sec-evidence-projection.mjs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {inspectER1DecemberSavedEvidence} from './market-calendar-er1-dec31-evidence-readonly.mjs';

const SHA40=/^[a-f0-9]{40}$/i;
const SHA64=/^[a-f0-9]{64}$/;
const SAFE_STATUS=/^[A-Z0-9_]{1,80}$/;
const MONTH=/^20[0-9]{2}-(0[1-9]|1[0-2])$/;
const OUT_KEY=/^market-calendar:earnings-er1-score-20[0-9]{2}-(0[1-9]|1[0-2])-public$/;
const MAX_OUTPUT_BODY=4_000_000;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const safeTime=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))?
 new Date(s).toISOString():null;
const safeStatus=s=>typeof s==='string'&&SAFE_STATUS.test(s)?s:null;
const safeCount=n=>Number.isSafeInteger(n)&&n>=0&&n<=1_000_000?n:null;
const safeEpoch=n=>Number.isSafeInteger(n)&&n>0&&n<=8_640_000_000_000_000?
 safeTime(new Date(n).toISOString()):null;
const safeStoredAt=v=>Number.isSafeInteger(v)&&v>0?v:
 typeof v==='string'?safeTime(v):null;

export function readER1LocalOutput(dataRoot,{fileSystem=fs,
 openDatabase=(filename)=>new DatabaseSync(filename,{readOnly:true,timeout:1000})}={}){
 const filename=path.join(dataRoot,'pc-writer','storage','core.sqlite');
 let db;
 try{
  const root=fileSystem.realpathSync.native(dataRoot);
  const stat=fileSystem.lstatSync(filename);
  if(!stat.isFile()||stat.isSymbolicLink()||!Number.isSafeInteger(stat.size)||
   stat.size<100||stat.size>2_000_000_000)return {state:'DB_FILE_UNSAFE',sqliteOpened:false};
  const real=fileSystem.realpathSync.native(filename);
  const rel=path.relative(root,real);
  if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))
   return {state:'DB_PATH_UNSAFE',sqliteOpened:false};
  db=openDatabase(filename);
  db.exec('PRAGMA query_only=ON');
  const rows=db.prepare("SELECT feed_key,stored_at,body FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key LIKE 'market-calendar:earnings-er1-score-%-public' AND snapshot_key='current' ORDER BY feed_key DESC LIMIT 24").all();
  const row=rows.find(item=>OUT_KEY.test(item.feed_key));
  if(!row)return {state:'NOT_FOUND',key:null,sqliteOpened:true};
  if(typeof row.body!=='string'||Buffer.byteLength(row.body)>MAX_OUTPUT_BODY)
   return {state:'INVALID_BODY',key:row.feed_key,sqliteOpened:true};
  return {state:'READ',key:row.feed_key,storedAt:safeStoredAt(row.stored_at),
   bodySha256:hash(Buffer.from(row.body,'utf8')),sqliteOpened:true};
 }catch(error){return {state:'READ_FAILED',sqliteOpened:!!db,
  errorCode:/^SQLITE_[A-Z_]+$|^ERR_[A-Z_]+$/.test(error?.code??'')?
   error.code:'SQLITE_READ_ERROR'};}
 finally{try{db?.close();}catch{}}
}
function readLedger(dataRoot,filename,{fileSystem=fs}={}){
 const read=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer',filename),
  {fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131_072});
 if(!read.ok)return {state:read.reason};
 try{
  const o=JSON.parse(read.bytes.toString('utf8'));
  if(!o||typeof o!=='object'||Array.isArray(o))throw Error('INVALID');
  return {state:'READY',value:o};
 }catch{return {state:'INVALID'};}
}
// Reuse the installed A reader for the three W05 informational sidecars.
// Only project exact-key, bounded receipt metadata from the existing Writer
// report. A Writer receipt is not a fresh independent D1/API query.
const W05_KEYS=Object.freeze({
 wpsfd42:'detail:earnings-recession-indicators:bls-wpsfd42:v1',
 qfr:'detail:earnings-recession-indicators:census-qfr-mfg-margin:v1',
 bea:'detail:earnings-bea-unit-profit:v1',
});
const W05_OK=new Set(['READBACK_VERIFIED','ALREADY_STORED']);
export function projectW05SavedSidecars(writer){
 const source=SHA40.test(writer?.source??'')?writer.source:null;
 const at=safeTime(writer?.at);
 const validRun=Boolean(source&&at&&writer?.mode==='PUBLISH'&&
  ['VERIFIED','VERIFIED_WITH_GAPS'].includes(writer?.status));
 const report=writer?.w05SavedSidecars;
 const validReport=report&&typeof report==='object'&&!Array.isArray(report);
 const failures=Array.isArray(writer?.failures)?writer.failures:[];
 const keys={};
 for(const [id,key] of Object.entries(W05_KEYS)){
  const r=validReport?report[id]:null;
  const row=r&&typeof r==='object'&&!Array.isArray(r)?r:null;
  const status=safeStatus(row?.status);
  const version=SHA64.test(row?.sourceVersion??'')?row.sourceVersion:null;
  const sourceStoredAt=Number.isSafeInteger(row?.sourceStoredAt)&&
   row.sourceStoredAt>0?row.sourceStoredAt:null;
  const publishedAt=safeStoredAt(row?.publishedAt);
  const error=failures.find(f=>f?.id===`w05-saved-sidecar:${id}`);
  const failedReason=safeStatus(error?.reason);
  const readback=Boolean(validRun&&row?.key===key&&W05_OK.has(status)&&
   version&&sourceStoredAt);
  keys[id]={key,status:status??(failedReason?'FAILED':null),
   evidence:readback?'WRITER_READBACK_RECORDED':
    failedReason?'WRITER_FAILED':status?.startsWith('SKIPPED_')?'SKIPPED':
    row?'UNVERIFIED':'NOT_RECORDED',
   sourceVersion:version,sourceStoredAt,publishedAt,
   failureReason:failedReason,readbackAtWriter:readback};
 }
 return {evidenceLevel:'SAVED_LOCAL_WRITER_REPORT_NOT_FRESH_D1_API',
  writerSource:source,writerAt:at,keys,providerCalls:0,
  productionVerified:false,publicApiUiVerified:false};
}

// W01: independent, protected local projection; never a public receipt or gate.
const W01_METHODS=new Set(['CM_INFLATION_30_V1','CM_INFLATION_30_V2']);
const W01_STATES=new Set(['READY','PARTIAL','CALCULATION_FAILED']);
const W01_IDS=new Set(['1','2','3','4','5','6','7','8','9','10','11','12','13','14',
 '16','18','19','21','22','23','24','25','26','28','29','31',
 'corePce','coreCpi','cpi','inflationExpectations']);
const W01_REASONS=new Set(['STORED_SERIES_UNAVAILABLE','TARGET_OR_VALUE_UNAVAILABLE',
 'ALIGNED_YOY_OR_REFERENCE_UNAVAILABLE','THREE_MONTH_REFERENCE_UNAVAILABLE',
 'SCORE_UNAVAILABLE','SOURCE_VINTAGE_NOT_AVAILABLE','NATIVE_OBSERVATION_INVALID',
 'OBSERVATION_AVAILABILITY_INVALID','WEEKLY_OBSERVATION_DAY_INVALID',
 'NO_OBSERVATION_AVAILABLE_AS_OF','NATIVE_YEAR_COMPARISON_UNAVAILABLE',
 'NATIVE_REFERENCE_COVERAGE_UNAVAILABLE']);
const strictDay=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&
 Number.isFinite(Date.parse(v+'T00:00:00Z'))&&
 new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export function projectInflation30(writer){
 const d=writer?.inflation30;
 if(!d||typeof d!=='object'||Array.isArray(d))return {status:'NOT_OBSERVED'};
 const status=W01_STATES.has(d.status)?d.status:'UNKNOWN';
 const ids=Array.isArray(d.missingFactors)&&d.missingFactors.length<=30&&
  d.missingFactors.every(id=>W01_IDS.has(id))&&
  new Set(d.missingFactors).size===d.missingFactors.length?d.missingFactors:null;
 const reasons=ids===null?null:Object.fromEntries(ids.map(id=>[id,
  W01_REASONS.has(d.reasons?.[id])?d.reasons[id]:null]));
 return {status,methodologyVersion:W01_METHODS.has(d.selectedMethodology)?d.selectedMethodology:null,
  asOfDate:strictDay(d.selectedAsOfDate)?d.selectedAsOfDate:null,
  missingFactors:ids===null?null:[...ids],reasons,
  // A selection may be a preserved previous release. It is not local/D1 readback.
  evidenceScope:'WRITER_CALCULATION_REPORT_ONLY'};
}

export function inspectWriterPublicationEvidence(dataRoot,{fileSystem=fs,
 readOutput=readER1LocalOutput}={}){
 const result={status:'STATE_UNKNOWN',code:'ER1_WRITER_EVIDENCE_UNAVAILABLE',
  observedAt:new Date().toISOString(),evidenceLevel:'LOCAL_WRITER_AND_OUTPUT_READONLY',
  writer:null,er1Future:null,er1DecemberInput:null,ledger:null,w05Sidecars:null,
  companySecEvidence:projectCompanySecEvidence(null),
  output:{key:null,state:'NOT_OBSERVED',storedAt:null,bodySha256:null},
  d1:{perKeyReadback:'NOT_RECORDED',matchedToLocal:false,
   productionVerified:false,publicApiUiVerified:false,
   verificationScope:'AT_WRITER_PUBLISH_TIME'},
  localOutputVerified:false,globalLedgerVerified:false,
  providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false};
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return result;
 result.er1DecemberInput=inspectER1DecemberSavedEvidence(dataRoot);
 const output=readOutput(dataRoot,{fileSystem});
 result.sqliteOpened=output.sqliteOpened===true;
 result.output={key:OUT_KEY.test(output.key??'')?output.key:null,state:output.state,
  storedAt:output.storedAt??null,bodySha256:output.bodySha256??null};
 result.localOutputVerified=output.state==='READ'&&
  SHA64.test(output.bodySha256??'')&&output.storedAt!==null;
 const writer=readLedger(dataRoot,'local-writer-last-run.json',{fileSystem});
 const ledger=readLedger(dataRoot,'local-publication-ledger.json',{fileSystem});
 if(writer.state!=='READY')return {...result,writer:{state:writer.state}};
 const w=writer.value;
 const months=(Array.isArray(w.er1Future?.months)?w.er1Future.months:[])
  .filter(x=>x&&typeof x==='object'&&MONTH.test(x.month))
  .slice(0,24).map(x=>({month:x.month,status:safeStatus(x.status),
   sqliteDays:safeCount(x.sqliteDays),privateDays:safeCount(x.privateDays),
   scoreableIssuers:safeCount(x.scoreableIssuers)}));
 const failed=(Array.isArray(w.failures)?w.failures:[])
  .filter(x=>x?.id==='market-calendar-er1-future'||
   (result.output.key&&x?.id===`feed:${result.output.key}`)).slice(0,3)
  .map(x=>({stage:x.id,reason:safeStatus(x.reason)}));
 result.writer={at:safeTime(w.at),source:SHA40.test(w.source??'')?w.source:null,
  coreCycleId:typeof w.coreCycleId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(w.coreCycleId)?w.coreCycleId:null,
  nativeRunId:typeof w.nativeRunId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(w.nativeRunId)?w.nativeRunId:null,
  mode:w.mode==='PUBLISH'?'PUBLISH':w.mode==='DRY_RUN'?'DRY_RUN':null,
  status:safeStatus(w.status)};
 result.er1Future={status:safeStatus(w.er1Future?.status),months,failures:failed};
 result.w05Sidecars=projectW05SavedSidecars(w);
 result.companySecEvidence=projectCompanySecEvidence(w);
 try{result.w01=projectInflation30(w);}catch{result.w01={status:'EVIDENCE_UNAVAILABLE'};}
 if(ledger.state==='READY'){
  const l=ledger.value;
  result.ledger={state:'READY',status:safeStatus(l.status),
   at:safeEpoch(l.at),
   sourceMatchesWriter:l.source===result.writer.source};
  // Global ledger success is not evidence for this specific output key.
  result.globalLedgerVerified=Boolean(result.writer.mode==='PUBLISH'&&
   l.source===result.writer.source&&l.status==='VERIFIED');
  const readback=(Array.isArray(l.er1FeedReadbacks)?l.er1FeedReadbacks:[])
   .slice(0,24).find(x=>x&&x.key===result.output.key);
  if(readback&&OUT_KEY.test(readback.key)){
   const status=safeStatus(readback.status);
   const observedAt=safeTime(readback.observedAt);
   const d1Sha=SHA64.test(readback.d1BodySha256??'')?
    readback.d1BodySha256:null;
   const d1StoredAt=safeStoredAt(readback.d1StoredAt);
   const localSame=result.localOutputVerified&&
    readback.localStoredAt===result.output.storedAt&&
    readback.localBodySha256===result.output.bodySha256;
   const ledgerAt=safeEpoch(l.at);
   const writerAt=result.writer.at;
   const matchingRun=Boolean(result.writer.mode==='PUBLISH'&&
    ['VERIFIED','VERIFIED_WITH_GAPS'].includes(result.writer.status)&&
    l.source===result.writer.source&&['VERIFIED','PARTIAL'].includes(l.status)&&
    writerAt&&ledgerAt&&
    Date.parse(ledgerAt)>=Date.parse(writerAt)&&
    observedAt&&Date.parse(observedAt)>=Date.parse(writerAt)&&
    Date.parse(observedAt)<=Date.parse(ledgerAt));
   const matched=Boolean(localSame&&status==='MATCHED'&&observedAt&&
    d1StoredAt===result.output.storedAt&&d1Sha===result.output.bodySha256&&
    matchingRun);
   result.d1={perKeyReadback:matched?'VERIFIED':status??'INVALID_RECORD',
    matchedToLocal:matched,productionVerified:false,publicApiUiVerified:false,
    verificationScope:'AT_WRITER_PUBLISH_TIME',
    evidenceState:matched?'VERIFIED':status==='MATCHED'?'STALE':'UNMATCHED',
    observedAt,d1StoredAt,d1BodySha256:d1Sha,
   };
  }
 }else result.ledger={state:ledger.state};
 result.status='PASS';result.code='ER1_WRITER_METADATA_READONLY';
 return result;
}


 // Fixed W01 public-point acceptance through the existing authenticated Runner.
 // Public API is the only source of values returned; never return private Writer
 // statuses, reasons, factor values, paths, hashes, or unposted scores.
const W01_PUBLIC_URL='https://zgmini.kr/api/market-score';
const W01_MAX=2_000_000;
const W01_PERIODS=['week','month','threeMonth','sixMonth','year'];
const W01_SQL='SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=? LIMIT 2';
const w01Score=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100;
const w01Delta=n=>n===null||(typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=100);
const w01Epoch=n=>Number.isSafeInteger(n)&&n>0&&n<=8640000000000000?n:null;
// Fixed verification predicates only. No private values or free-form diagnostics.
function w01ShapeChecks(body){
 const ds=Array.isArray(body?.domains)?body.domains.filter(x=>x?.id==='inflation'):[],d=ds.length===1?ds[0]:null;
 const ids=d?.indicators,trend=d?.trend;
 return {
  snapshotValid:body?.status==='SUCCESS'&&strictDay(body.asOfDate),
  domainPresent:d!==null,
  versionMatched:d?.methodologyVersion==='CM_INFLATION_30_V2',
  readyScore:d?.status==='READY'&&w01Score(d.score),
  datesValid:strictDay(d?.asOfDate)&&strictDay(body?.asOfDate)&&d.asOfDate<=body.asOfDate,
  factorsValid:Array.isArray(ids)&&ids.length===30&&new Set(ids.map(x=>x?.id)).size===30&&
   ids.every(x=>W01_IDS.has(x?.id)&&x.status==='READY'&&w01Score(x.score)),
  trendValid:Array.isArray(trend)&&trend.length>0&&trend.length<=367&&
   trend.every((x,i)=>strictDay(x?.label)&&(x.value===null||w01Score(x.value))&&
    x.label<=d.asOfDate&&(i===0||trend[i-1].label<x.label))&&
   trend.at(-1)?.label===d.asOfDate&&trend.at(-1)?.value===d.score,
  comparisonsValid:Boolean(d?.scoreComparisons&&W01_PERIODS.every(k=>
   Object.hasOwn(d.scoreComparisons,k)&&w01Delta(d.scoreComparisons[k])))
 };
}
function w01PublicShape(body){
 if(!Object.values(w01ShapeChecks(body)).every(Boolean))return null;
 const d=body.domains.find(x=>x?.id==='inflation'),trend=d.trend,ids=d.indicators;
 return {snapshotDate:body.asOfDate,asOfDate:d.asOfDate,score:d.score,
  methodologyVersion:'CM_INFLATION_30_V2',factorCount:30,
  factorScores:ids.map(x=>({id:x.id,score:x.score})).sort((a,b)=>a.id.localeCompare(b.id)),
  trend:trend.map(x=>({label:x.label,value:x.value})),
  comparisons:Object.fromEntries(W01_PERIODS.map(k=>[k,d.scoreComparisons[k]]))};
}
function w01Decoded(row){
 if(typeof row?.body!=='string'||Buffer.byteLength(row.body)>W01_MAX)return null;
 try{return JSON.parse(row.body);}catch{return null;}
}
function w01Row(row){
 if(typeof row?.body!=='string'||Buffer.byteLength(row.body)>W01_MAX||!w01Epoch(row.stored_at))return null;
 try{const point=w01PublicShape(JSON.parse(row.body));return point?{point,storedAt:row.stored_at,bodyHash:hash(row.body)}:null;}
 catch{return null;}
}
const w01Same=(a,b)=>Boolean(a&&b&&JSON.stringify(a)===JSON.stringify(b));
export function readFixedMarketLocal(dataRoot,{fileSystem=fs}={}){
 const filename=path.join(dataRoot,'pc-writer','storage','core.sqlite');
 const root=fileSystem.realpathSync.native(dataRoot),real=fileSystem.realpathSync.native(filename);
 const rel=path.relative(root,real),stat=fileSystem.lstatSync(filename);
 if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||
  !stat.isFile()||stat.isSymbolicLink())throw Error('W01_LOCAL_PATH_UNVERIFIED');
 let db,current,dayRow;
 try{
  db=new DatabaseSync(filename,{readOnly:true,timeout:1000});
  db.exec('PRAGMA query_only=ON; BEGIN');
  const stmt=db.prepare(W01_SQL);
  const single=key=>{const rows=stmt.all(key);return rows.length===1?rows[0]:null;};
  current=single('current');
  // The day key is the actual local snapshot's storage day, not a caller date.
  const stored=w01Epoch(current?.stored_at);
  const localDay=stored&&stored<=8640000000000000?new Date(stored).toISOString().slice(0,10):null;
  dayRow=localDay?single(localDay):null;
 }finally{db?.close();}
 const writer=readLedger(dataRoot,'local-writer-last-run.json',{fileSystem});
 const ledger=readLedger(dataRoot,'local-market-ledger.json',{fileSystem});
 const cfg=readLedger(dataRoot,'config.json',{fileSystem});
 const file=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer','local-market-result.json'),
  {fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:W01_MAX});
 return {current,day:dayRow,writer:writer.value??null,ledger:ledger.value??null,
  configuredSource:cfg.value?.source??null,
  resultHash:file.ok?hash(file.bytes):null};
}
function readW01Local(dataRoot,day,options){return readFixedMarketLocal(dataRoot,options);}
async function fetchW01Public(fetcher=fetch){
 const res=await fetcher(W01_PUBLIC_URL,{method:'GET',redirect:'error',
  headers:{accept:'application/json','cache-control':'no-cache'},signal:AbortSignal.timeout(12000)});
 if(!res.ok||!res.body||Number(res.headers.get('content-length')??'0')>W01_MAX)return null;
 const reader=res.body.getReader(),chunks=[];let n=0;
 try{while(n<=W01_MAX){const {done,value}=await reader.read();if(done)break;
  n+=value.byteLength;if(n>W01_MAX)break;chunks.push(value);}}
 finally{await reader.cancel().catch(()=>{});}
 return n<=W01_MAX?JSON.parse(Buffer.concat(chunks).toString('utf8')):null;
}
// The local identity is never emitted. Read-only files and SQLite are not a
// single atomic snapshot; compare both ends, without holding a Writer lock.
function w01Identity(local){
 const row=r=>w01Epoch(r?.stored_at)&&typeof r.body==='string'&&Buffer.byteLength(r.body)<=W01_MAX?
  JSON.stringify([r.stored_at,hash(r.body)]):null;
 const w=local?.writer,l=local?.ledger;
 return {current:row(local?.current),day:row(local?.day),
  result:SHA64.test(local?.resultHash??'')?local.resultHash:null,
  writer:SHA40.test(w?.source??'')&&safeTime(w?.at)?
   JSON.stringify([safeTime(w.at),w.source,w.mode??null,w.market?.status??null,w01Epoch(w.market?.storedAt)]):null,
  ledger:w01Epoch(l?.storedAt)&&SHA64.test(l?.bodyHash??'')&&safeStatus(l?.status)?
   JSON.stringify([l.storedAt,l.bodyHash,l.status]):null,
  config:SHA40.test(local?.configuredSource??'')?local.configuredSource:null};
}
function w01Generation(before,after){
 const keys=['current','day','result','writer','ledger'];
 const changed=[...keys,'config'].some(k=>before[k]!==null&&after[k]!==null&&before[k]!==after[k]);
 return {changed,coherent:!changed&&keys.every(k=>before[k]!==null&&after[k]!==null)};
}
// Mirror only the approved public W01 backcast fields, not the operating
// calculator. Optional legacy data remains valid; actual zero beats backcast.
const W01_PARTIAL_POLICY='W01_BACKCAST_PARTIAL_R1';
const W01_PARTIAL_WEIGHTS=Object.freeze({'22':4,'23':4,'28':1});
function w01Backcast(body){
 const domain=Array.isArray(body?.domains)?body.domains.find(x=>x?.id==='inflation'):null;
 if(!domain)return {kind:'UNAVAILABLE'};
 const b=domain.inflationBackcast;
 if(b===undefined)return {kind:'ABSENT'};
 const invalid={kind:'INVALID'};
 if(!b||domain.methodologyVersion!=='CM_INFLATION_30_V2'||
  b.historyMode!=='CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT'||b.lookAheadSafe!==false||
  b.methodologyVersion!==domain.methodologyVersion||b.asOfDate!==domain.asOfDate||
  !strictDay(b.asOfDate)||safeTime(b.calculatedAt)!==b.calculatedAt||
  typeof b.calculatedAt!=='string'||b.calculatedAt.slice(0,10)!==b.asOfDate||
  !Array.isArray(b.points)||b.points.length>366)return invalid;
 const partial=b.policy===W01_PARTIAL_POLICY;
 if(b.policy!==undefined&&!partial)return invalid;
 const start=new Date(b.asOfDate+'T00:00:00Z');start.setUTCFullYear(start.getUTCFullYear()-1);
 const first=start.toISOString().slice(0,10),points=[];let prev='';
 for(const p of b.points){
  if(!strictDay(p?.label)||p.label<first||p.label>=b.asOfDate||p.label<=prev||
   !(p.value===null||w01Score(p.value)))return invalid;
  const point={label:p.label,value:p.value};
  if(partial){
   const ids=p.missingFactors;
   if(!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length||
    ids.some(id=>typeof id!=='string'||!Object.hasOwn(W01_PARTIAL_WEIGHTS,id)))return invalid;
   const coverage=100-ids.reduce((n,id)=>n+W01_PARTIAL_WEIGHTS[id],0);
   if(p.value===null?(p.coverage!==null||ids.length!==0):(coverage<90||p.coverage!==coverage))return invalid;
   Object.assign(point,{coverage:p.coverage,missingFactors:[...ids].sort()});
  }
  points.push(point);prev=p.label;
 }
 return {kind:'VALID',projection:{historyMode:b.historyMode,lookAheadSafe:false,
  methodologyVersion:b.methodologyVersion,asOfDate:b.asOfDate,calculatedAt:b.calculatedAt,
  ...(partial?{policy:W01_PARTIAL_POLICY}:{}),points},first};
}
function w01HistoryEvidence(publicBody,local,remote,point){
 const parts=[publicBody,w01Decoded(local?.current),w01Decoded(local?.day),
  w01Decoded(remote?.current),w01Decoded(remote?.day)].map(w01Backcast);
 const p=parts[0],valid=p.kind==='VALID'&&Boolean(point);
 const match=parts.every(x=>x.kind===p.kind&&(p.kind!=='VALID'||w01Same(x.projection,p.projection)));
 const absent=Boolean(point)&&p.kind==='ABSENT'&&match;
 let pointCount=null,finiteCount=null,displaySlots=null,displayFinite=null,displayComparisons=null;
 if(valid){
  pointCount=p.projection.points.length;
  finiteCount=p.projection.points.filter(x=>w01Score(x.value)).length;
  const values=new Map(point.trend.filter(x=>x.label>=p.first&&x.label<=point.asOfDate&&w01Score(x.value)).map(x=>[x.label,x.value]));
  for(const x of p.projection.points)if(!values.has(x.label)&&w01Score(x.value))values.set(x.label,x.value);
  displaySlots=Math.round((Date.parse(point.asOfDate+'T00:00:00Z')-Date.parse(p.first+'T00:00:00Z'))/86400000)+1;
  displayFinite=values.size;
  if(p.projection.policy===W01_PARTIAL_POLICY){
   const end=Date.parse(point.asOfDate+'T00:00:00Z');
   const periods={week:[7,7],month:[30,14],threeMonth:[90,21],sixMonth:[180,30],year:[365,45]};
   const series=[...values].sort(([a],[b])=>a.localeCompare(b));
   displayComparisons=Object.fromEntries(Object.entries(periods).map(([key,[days,tolerance]])=>{
    const target=end-days*86400000;
    const earlier=series.filter(([d])=>Date.parse(d+'T00:00:00Z')<=target).at(-1);
    return [key,earlier&&(target-Date.parse(earlier[0]+'T00:00:00Z'))/86400000<=tolerance?
     Math.round((point.score-earlier[1])*10)/10:null];
   }));
  }
 }
 return {status:absent?'NOT_APPLICABLE':valid&&match?'PASS':'STATE_UNKNOWN',
  present:point?p.kind!=='ABSENT':null,policyValid:point?p.kind==='VALID'?true:p.kind==='ABSENT'?null:false:null,
  coverageValid:valid&&p.projection.policy===W01_PARTIAL_POLICY?true:null,
  projectionMatches:absent||valid&&match,pointCount,finiteCount,displaySlots,displayFinite,
  displayComplete:displaySlots===null?null:displayFinite===displaySlots,displayComparisons};
}
function w01Reason(base,local,remote,point,lc,ld,dc,dd){
 if(base.status==='PASS')return base.verification.writer?.configuredSourceReadable&&
  !base.verification.writer.configuredSourceMatches?'MATCHED_PREVIOUS_SOURCE':'MATCHED';
 if(base.history?.status==='STATE_UNKNOWN'&&Object.values(base.stages).every(Boolean))return 'HISTORY_NOT_FULLY_MATCHED';
 if(lc&&dc&&lc.storedAt===dc.storedAt&&!w01Same(lc.point,dc.point)||
    ld&&dd&&ld.storedAt===dd.storedAt&&!w01Same(ld.point,dd.point))return 'DATA_MISMATCH';
 const ledger=local?.ledger,w=local?.writer;
 const linkedLedger=Boolean(lc&&ledger?.storedAt===lc.storedAt&&ledger.bodyHash===lc.bodyHash);
 const currentStoresMatch=Boolean(lc&&ld&&dc&&dd&&lc.storedAt===dc.storedAt&&ld.storedAt===dd.storedAt&&
  w01Same(lc.point,dc.point)&&w01Same(ld.point,dd.point));
 if(point&&base.localV2StoredVerified&&linkedLedger&&ledger.status==='VERIFIED'&&currentStoresMatch&&
  !w01Same(lc.point,point))return 'API_CONTENT_MISMATCH';
 if(linkedLedger&&ledger.status==='SUBMITTING'){
  const exactFailure=w?.market?.storedAt===lc.storedAt&&Array.isArray(w.failures)&&w.failures.find(x=>x?.id==='market-publication');
  if(exactFailure&&exactFailure.reason==='MARKET_PUBLISH_OUTCOME_UNKNOWN')return 'PUBLISH_OUTCOME_UNKNOWN';
  if(exactFailure&&exactFailure.reason==='MARKET_READBACK_MISMATCH')return 'PUBLISH_FAILED';
  return 'PUBLISH_PENDING_OBSERVED';
 }
 if(lc&&dc&&lc.storedAt!==dc.storedAt)return 'GENERATION_MISMATCH';
 return 'EVIDENCE_UNAVAILABLE';
}
async function inspectW01Once(dataRoot,{
 local,queryFixed,fetchFixed,fileSystem
}){
 const base={status:'STATE_UNKNOWN',code:'W01_PUBLIC_V2_NOT_OBSERVED',
  evidenceScope:'PUBLIC_V2_CURRENT_AND_DATED_SNAPSHOT_ONLY',
  publicPoint:null,localV2StoredVerified:null,localV2CalculationLinked:null,
  verification:{api:null,localCurrent:null,localDay:null,writer:null,localStorage:null,d1:null},
  stages:{localCurrent:false,localDay:false,writerLinked:false,
   d1Current:false,d1Day:false,publicationLedgerMatched:false},
  providerCalls:0,d1Writes:0,operationalWrites:0};
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return base;
 let point,publicBody=null;
 try{publicBody=await fetchFixed();}catch{}
 if(publicBody!==null&&publicBody!==undefined){
  base.verification.api=w01ShapeChecks(publicBody);
  point=w01PublicShape(publicBody);
 }
 // Local evidence is independent of public availability. Return only fixed
 // verification booleans, never an unpublished date, score, or factor reason.
 let remote=null;
 const lc=w01Row(local?.current),ld=w01Row(local?.day);
 const stored=Boolean(lc&&ld&&lc.storedAt===ld.storedAt&&lc.bodyHash===ld.bodyHash&&
  lc.bodyHash===local?.resultHash&&lc.point.snapshotDate===new Date(lc.storedAt).toISOString().slice(0,10));
 const w=local?.writer,evidence=projectInflation30(w);
 const sameRunTime=Boolean(lc&&Number.isFinite(Date.parse(w?.at))&&Date.parse(w.at)<=lc.storedAt&&
  w?.market?.storedAt===lc.storedAt);
 const calcObserved=evidence.status==='READY'&&evidence.methodologyVersion==='CM_INFLATION_30_V2'&&strictDay(evidence.asOfDate);
 const linked=Boolean(stored&&w?.mode==='PUBLISH'&&SHA40.test(w?.source??'')&&
  sameRunTime&&calcObserved&&evidence.asOfDate===lc.point.asOfDate);
 if(local){
  base.localV2StoredVerified=stored;base.localV2CalculationLinked=linked;
  const currentBody=w01Decoded(local.current),dayBody=w01Decoded(local.day);
  const currentAt=w01Epoch(local.current?.stored_at);
  // These storage predicates are independent of model/shape acceptance.
  const currentHash=currentBody!==null?hash(local.current.body):null;
  const dayHash=dayBody!==null?hash(local.day.body):null;
  base.verification.localCurrent=w01ShapeChecks(currentBody);
  base.verification.localDay=w01ShapeChecks(dayBody);
  base.verification.localStorage={
   currentRowPresent:local.current!=null,dayRowPresent:local.day!=null,
   currentBodyReadable:currentBody!==null,dayBodyReadable:dayBody!==null,
   timestampsMatch:Boolean(currentAt&&currentAt===local.day?.stored_at),
   rowBytesMatch:Boolean(currentHash&&currentHash===dayHash),
   resultFileMatches:Boolean(currentHash&&currentHash===local.resultHash),
   snapshotStorageDayMatches:Boolean(currentAt&&currentBody?.asOfDate===new Date(currentAt).toISOString().slice(0,10))
  };
  base.verification.writer={
   checkpointReadable:Boolean(w),calculationEvidenceObserved:evidence.status!=='NOT_OBSERVED',
   calculationReadyV2:calcObserved,
   calculationCompletedWithoutException:['READY','PARTIAL'].includes(evidence.status),
   configuredSourceReadable:SHA40.test(local.configuredSource??''),
   configuredSourceMatches:SHA40.test(local.configuredSource??'')&&local.configuredSource===w?.source,
   localOutputRecorded:['LOCAL_STORED','VERIFIED'].includes(w?.market?.status),
   sameSnapshotTimestamp:sameRunTime,
   selectedDateMatches:Boolean(lc&&evidence.asOfDate===lc.point.asOfDate)
  };
 }
 // Query the existing fixed D1 rows even if the API is unavailable. The local
 // storage day is used only internally, and no D1/local values are returned.
 const localAt=w01Epoch(local?.current?.stored_at);
 const day=localAt?new Date(localAt).toISOString().slice(0,10):point?.snapshotDate??null;
 if(strictDay(day)){
  try{
   const query=queryFixed??(await import('./cnn-public-d1-api-readback-readonly.mjs')).readPublicMarketRows;
   remote=await query(dataRoot,day,{fileSystem});
  }catch{}
 }
 const dc=w01Row(remote?.current),dd=w01Row(remote?.day);
 if(remote)base.verification.d1={
  currentRowPresent:remote.current!=null,dayRowPresent:remote.day!=null,
  current:w01ShapeChecks(w01Decoded(remote.current)),day:w01ShapeChecks(w01Decoded(remote.day)),
  localCurrentMatches:Boolean(lc&&dc&&w01Same(lc.point,dc.point)&&lc.storedAt===dc.storedAt),
  localDayMatches:Boolean(ld&&dd&&w01Same(ld.point,dd.point)&&ld.storedAt===dd.storedAt),
  currentRawBodyMatches:lc&&dc?lc.bodyHash===dc.bodyHash:null,
  dayRawBodyMatches:ld&&dd?ld.bodyHash===dd.bodyHash:null
 };
 base.history=w01HistoryEvidence(publicBody,local,remote,point);
 if(!point)return {...base,reasonCode:'EVIDENCE_UNAVAILABLE'};
 // All returned point values originate solely from the already public GET.
 const {trend,factorScores,...safe}=point;
 base.publicPoint={...safe,trendPoints:trend.length,trendLast:trend.at(-1)};
 const match=x=>w01Same(x?.point,point);
 const currentMatched=match(lc),dayMatched=match(ld)&&lc?.storedAt===ld?.storedAt&&lc?.bodyHash===ld?.bodyHash;
 const d1Current=match(dc)&&lc?.storedAt===dc?.storedAt;
 const d1Day=match(dd)&&lc?.storedAt===dd?.storedAt;
 const ledger=local?.ledger;
 const writerLinked=Boolean(currentMatched&&dayMatched&&linked);
 const publicationLedgerMatched=Boolean(currentMatched&&ledger?.status==='VERIFIED'&&
  ledger.storedAt===lc.storedAt&&ledger.bodyHash===lc.bodyHash);
 base.stages={localCurrent:currentMatched,localDay:dayMatched,writerLinked,
  d1Current,d1Day,publicationLedgerMatched};
 const all=Object.values(base.stages).every(Boolean);
 const complete=all&&base.history.status!=='STATE_UNKNOWN';
 const result={...base,status:complete?'PASS':'STATE_UNKNOWN',
  code:complete?'W01_PUBLIC_V2_MATCHED':'W01_PUBLIC_V2_NOT_FULLY_MATCHED',
  currentStatus:all?'PASS':'STATE_UNKNOWN'};
 return {...result,reasonCode:w01Reason(result,local,remote,point,lc,ld,dc,dd)};
}

// One bounded repeat only on observed identity change; never poll or block the
// publisher. Keep the initial attempt's fixed public-safe verdict for audit.
export async function inspectW01PublicReadback(dataRoot,{
 localRead=readW01Local,queryFixed=null,fetchFixed=fetchW01Public,fileSystem=fs
}={}){
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))
  return inspectW01Once(dataRoot,{local:null,queryFixed,fetchFixed,fileSystem});
 const readLocal=async()=>{try{return await localRead(dataRoot,null,{fileSystem});}catch{return null;}};
 let first=null;
 for(let attempt=1;attempt<=2;attempt++){
  const local=await readLocal(),before=w01Identity(local);
  const result=await inspectW01Once(dataRoot,{local,queryFixed,fetchFixed,fileSystem});
  const after=w01Identity(await readLocal()),generation=w01Generation(before,after);
  if(generation.changed&&attempt===1){
   first={status:result.status,code:result.code,reasonCode:result.reasonCode??'EVIDENCE_UNAVAILABLE',
    currentStatus:result.currentStatus??'STATE_UNKNOWN',historyStatus:result.history?.status??'STATE_UNKNOWN',stages:result.stages};
   continue;
  }
  const reasonCode=generation.changed?'OBSERVATION_GENERATION_CHANGED':
   !generation.coherent?'EVIDENCE_UNAVAILABLE':result.reasonCode??'EVIDENCE_UNAVAILABLE';
  const accepted=generation.coherent&&result.status==='PASS';
  return {...result,status:accepted?'PASS':'STATE_UNKNOWN',
   code:accepted?'W01_PUBLIC_V2_MATCHED':result.code==='W01_PUBLIC_V2_NOT_OBSERVED'?result.code:'W01_PUBLIC_V2_NOT_FULLY_MATCHED',
   currentStatus:generation.coherent?(result.currentStatus??'STATE_UNKNOWN'):'STATE_UNKNOWN',
   reasonCode,observation:{attempts:attempt,generationChanged:Boolean(first)||generation.changed,
    coherent:generation.coherent,...(first?{first}: {})}};
 }
}
