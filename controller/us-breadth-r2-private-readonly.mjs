/**
 * Fixed, non-sensitive US paid breadth R2 inventory for existing core-status.
 * Reads only directory names, a bounded window of private receipt metadata,
 * and a single immutable calculated-output file. No provider/DB/Task access.
 * This is not raw parquet SHA verification or proof of D1/public publication.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const DATE=/^\d{4}-\d{2}-\d{2}$/;
const SHA=/^[a-f0-9]{64}$/;
const RECEIPT=/^(\d{4}-\d{2}-\d{2})\.parquet\.json$/;
const PRIVATE=/^(\d{4}-\d{2}-\d{2})-([a-f0-9]{64})\.json$/;
const TYPES=['stock_daily','etf_daily'];
const LIMIT_DATES=2000;
const WINDOW=251;
const MAX_RECEIPT_BYTES=16384;
const MAX_PRIVATE_BYTES=8*1024*1024;
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const validDay=s=>typeof s==='string'&&DATE.test(s)
  &&Number.isFinite(Date.parse(s+'T00:00:00Z'))
  &&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;

function isDirectory(fsys,file){
 try{const s=fsys.lstatSync(file);return s.isDirectory()&&!s.isSymbolicLink();}
 catch{return false;}
}
function fileStat(fsys,file,maxBytes){
 try{const s=fsys.lstatSync(file);
  return s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=maxBytes?s:null;
 }catch{return null;}
}
function fixedBytes(fsys,file,maxBytes){
 const before=fileStat(fsys,file,maxBytes);
 if(!before)return null;
 try{
  const bytes=fsys.readFileSync(file);
  const after=fileStat(fsys,file,maxBytes);
  return bytes.length===before.size&&after?.size===before.size
    &&after?.mtimeMs===before.mtimeMs?bytes:null;
 }catch{return null;}
}
function inspectDates(fsys,home,type){
 const directory=path.join(home,type);
 const result={state:'NOT_OBSERVED',receiptDates:0,firstDate:null,
  lastDate:null,latest251FirstDate:null,latest251Candidates:0,selectedMetadataValid:0,
  selectedRawFilesPresent:0,selectedProjectionsPresent:0,
  selectedInvalidOrMissing:0,fullHistoryVerified:false,
  sourceShaReadbackVerified:false,calendarContinuityVerified:false};
 if(!isDirectory(fsys,directory))return {...result,state:'DIRECTORY_UNAVAILABLE'};
 let entries;
 try{entries=fsys.readdirSync(directory);}catch{return {...result,state:'LIST_FAILED'};}
 const dates=entries.map(n=>n.match(RECEIPT)?.[1]??null).filter(validDay).sort();
 if(dates.length>LIMIT_DATES)
  return {...result,state:'DATE_COUNT_EXCEEDS_BOUNDED_LIMIT',receiptDates:dates.length};
 result.receiptDates=dates.length;
 result.firstDate=dates[0]??null;
 result.lastDate=dates.at(-1)??null;
 const selected=dates.slice(-WINDOW);
 result.latest251FirstDate=selected[0]??null;
 result.latest251Candidates=selected.length;
 for(const date of selected){
  const stem=path.join(directory,date+'.parquet');
  const bytes=fixedBytes(fsys,stem+'.json',MAX_RECEIPT_BYTES);
  let receipt=null;
  try{receipt=bytes?JSON.parse(bytes.toString('utf8')):null;}catch{}
  const metadataValid=receipt?.schema==='ZGMINI_MP_PAID_FILE_V1'
   &&receipt.plan==='full'&&receipt.assetType===type
   &&receipt.date===date&&SHA.test(receipt.sha256)
   &&SHA.test(receipt.projectionSha256)
   &&Number.isSafeInteger(receipt.bytes)&&receipt.bytes>0
   &&Number.isSafeInteger(receipt.rows)&&receipt.rows>0;
  if(metadataValid)result.selectedMetadataValid++;
  const raw=fileStat(fsys,stem,16*1024*1024);
  const projection=fileStat(fsys,stem+'.rows.json',32*1024*1024);
  if(raw&&metadataValid&&raw.size===receipt.bytes)result.selectedRawFilesPresent++;
  if(projection)result.selectedProjectionsPresent++;
  if(!metadataValid||!raw||raw.size!==receipt.bytes||!projection)
   result.selectedInvalidOrMissing++;
 }
 result.state='INVENTORIED_FILE_METADATA_ONLY';
 return result;
}
function inspectPrivate(fsys,home){
 const base=path.join(home,'derived','us-breadth-r2');
 const out={state:'NOT_OBSERVED',lastDate:null,comparedSessions:null,
  historyComplete:null,fileSha256:null,
  sourceReceiptsReadbackVerified:false,publicD1Verified:false};
 if(!isDirectory(fsys,base))return {...out,state:'DIRECTORY_UNAVAILABLE'};
 let entries;
 try{entries=fsys.readdirSync(base);}catch{return {...out,state:'LIST_FAILED'};}
 const candidates=entries.filter(n=>PRIVATE.test(n)).sort().reverse();
 if(!candidates.length)return {...out,state:'NO_PRIVATE_OUTPUT'};
 if(candidates.length>1&&candidates[0].slice(0,10)===candidates[1].slice(0,10))
  return {...out,state:'PRIVATE_SAME_DATE_AMBIGUOUS'};
 const name=candidates[0],matched=name.match(PRIVATE);
 const bytes=fixedBytes(fsys,path.join(base,name),MAX_PRIVATE_BYTES);
 if(!bytes)return {...out,state:'OUTPUT_UNREADABLE'};
 if(digest(bytes)!==matched[2])return {...out,state:'OUTPUT_SHA_MISMATCH'};
 let record;
 try{record=JSON.parse(bytes.toString('utf8'));}catch{return {...out,state:'OUTPUT_JSON_INVALID'};}
 const pct=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100;
 const source='MARKETPARQUET_PAID_SPLIT_ADJUSTED_DAILY';
 if(record?.schema!=='ZGMINI_US_PAID_BREADTH_R2_PRIVATE_V1'
  ||record.source!==source||record.priceMode!=='SPLIT_ADJUSTED_DAILY_CLOSE'
  ||record.phase!=='CONFIRMED'||record.publicationAllowed!==false
  ||record.sourceLatestProviderDateVerified!==false
  ||record.lastDate!==matched[1]||!validDay(record.firstDate)
  ||!Array.isArray(record.points)
  ||!Array.isArray(record.sourceReceipts)
  ||record.points.length<1||record.points.length>250
  ||record.comparedSessions!==record.points.length
  ||record.sourceReceipts.length!==record.points.length+1
  ||record.fullYearHistory!==(record.points.length===250)
  ||record.points[0]?.date!==record.firstDate
  ||record.points.at(-1)?.date!==record.lastDate)
  return {...out,state:'OUTPUT_CONTRACT_UNVERIFIED'};
 for(let n=0;n<record.sourceReceipts.length;n++){
  const receipt=record.sourceReceipts[n];
  if(!validDay(receipt?.date)||!SHA.test(receipt?.sha256)
   ||!SHA.test(receipt?.projectionSha256)
   ||n>0&&receipt.date<=record.sourceReceipts[n-1].date)
   return {...out,state:'OUTPUT_CONTRACT_UNVERIFIED'};
 }
 for(let n=0;n<record.points.length;n++){
  const point=record.points[n];
  if(!validDay(point?.date)||point.date!==record.sourceReceipts[n+1].date
   ||!pct(point.risingPct)||!pct(point.unchangedPct)||!pct(point.fallingPct)
   ||Math.abs(point.risingPct+point.unchangedPct+point.fallingPct-100)>1e-7)
   return {...out,state:'OUTPUT_CONTRACT_UNVERIFIED'};
 }
 return {...out,state:'PRIVATE_FILE_SHA_READBACK_VERIFIED',
  lastDate:record.lastDate,comparedSessions:record.comparedSessions,
  historyComplete:record.fullYearHistory,fileSha256:matched[2]};
}
// Existing core-status only. Preserve the public report projection and
// never return an arbitrary error string, raw observation, path or file hash.
const NASDAQ_BACKFILL_STATES=new Set([
 'STORED_READBACK_VERIFIED','RUNNING','PARTIAL','RUNNING_OTHER_CONSUMER',
 'FAILED_PREVIOUS_INPUTS_PRESERVED','BUDGET_EXHAUSTED',
 'BUDGET_UNVERIFIED_NO_COLLECTION','ETF_ARCHIVE_NOT_CONNECTED',
 'DATES_PRESENT_UNVERIFIED'
]);
const NASDAQ_CALC_STATES=new Set([
 'US_PAID_R2_PC_CONFIG_UNAVAILABLE','US_PAID_R2_PC_ENTITLEMENT_OR_MODE_STOP',
 'US_PAID_R2_PC_SOURCE_PIN_STOP','US_PAID_R2_PC_CHECKOUT_UNVERIFIED',
 'ETF_ARCHIVE_NOT_CONNECTED','ETF_FG_PREIMAGE_INVALID_PRESERVED',
 'ETF_FG_EXISTING_DATE_PRESERVED','ETF_FG_PREIMAGE_UNKNOWN_NO_RETRY',
 'ETF_FG_INPUTS_INCOMPLETE','ETF_FG_PRIVATE_READBACK_FAILED',
 'ETF_FG_PUBLIC_RECORD_NOT_READY','ETF_FG_CAS_TIME_CONFLICT',
 'ETF_FG_D1_OUTCOME_UNKNOWN_NO_RETRY','ETF_FG_D1_CAS_READBACK_UNVERIFIED',
 'ETF_FG_D1_CAS_READBACK_VERIFIED','NASDAQ_ETF_OUTCOME_UNVERIFIED'
]);
const NASDAQ_SAFE_ERRORS=new Set([
 'MP_PAID_KEY_MISSING','MP_PAID_FULL_PLAN_REQUIRED','MP_PAID_ASSET_UNAVAILABLE',
 'MP_PAID_STORED_SHA_MISMATCH','MP_PAID_PROJECTION_SHA_MISMATCH',
 'MP_PAID_ROWS_EMPTY','MP_PAID_ROWS_INVALID','MP_PAID_MANIFEST_INVALID',
 'MP_PAID_MANIFEST_DATE_INVALID','MP_PAID_DOWNLOAD_HOST_INVALID',
 'MP_PAID_FILE_SIZE_INVALID','MP_PAID_SIZE_EXCEEDED','MP_PAID_PARQUET_INVALID',
 'MP_PAID_ORPHAN_RAW_DIFFER','MP_PAID_ORPHAN_PROJECTION_DIFFER',
 'NASDAQ_ETF_RUNTIME_FAILED'
]);
const NASDAQ_SAFE_REASONS=new Set(['INPUTS_MISSING','DATES_PRESENT_UNVERIFIED','CANDIDATE']);
const safeEnum=(v,allowed)=>allowed.has(v)?v:null;
const count=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max?v:null;
const httpCode=v=>typeof v==='string'&&/^MP_PAID_(?:API|FILE)_HTTP_[1-5][0-9]{2}$/.test(v)?v:null;
const safeNasdaqError=v=>safeEnum(v,NASDAQ_SAFE_ERRORS)??httpCode(v);
function inspectNasdaqLastRun(fsys,home,approvedSourceSha){
 const empty={state:'UNVERIFIED',at:null,sourceMatchesApproved:null,
  backfill:null,calculation:null,livePublicationVerified:false};
 try{
  const bytes=fixedBytes(fsys,path.join(home,'nasdaq-last-run.json'),MAX_RECEIPT_BYTES);
  if(!bytes)return {...empty,state:'CHECKPOINT_UNAVAILABLE'};
  const r=JSON.parse(bytes.toString('utf8'));
  if(r?.schema!=='ZGMINI_NASDAQ_ETF_LAST_RUN_V1'||!(/^[a-f0-9]{40}$/.test(r.source??''))
   ||typeof r.at!=='string'||!Number.isFinite(Date.parse(r.at))
   ||new Date(r.at).toISOString()!==r.at)
   return {...empty,state:'CHECKPOINT_INVALID'};
  const matches=/^[a-f0-9]{40}$/.test(approvedSourceSha??'')
   ?r.source===approvedSourceSha:null;
  const b=r.backfill,c=r.calculation;
  return {...empty,state:matches===true?'RECORDED_SOURCE_MATCHED':'RECORDED_SOURCE_UNVERIFIED',
   at:r.at,sourceMatchesApproved:matches,
   backfill:b?{status:safeEnum(b.status,NASDAQ_BACKFILL_STATES),
    code:safeNasdaqError(b.code),downloaded:count(b.downloaded,40),
    requestedDates:count(b.requestedDates,40),missing:count(b.missing,753),
    remaining:count(b.remaining,753)}:null,
   calculation:c?{status:safeEnum(c.status,NASDAQ_CALC_STATES),
    code:safeNasdaqError(c.code),reason:safeEnum(c.reason,NASDAQ_SAFE_REASONS),
    missingDates:count(c.missingDates,753),ready:count(c.ready,250),
    points:count(c.points,250),d1Writes:count(c.d1Writes,1)}:null};
 }catch{return {...empty,state:'CHECKPOINT_READ_FAILED'};}
}

// Fixed protected Dow checkpoint only; no arbitrary path or public projection.
// The checkpoint may be overwritten by a subsequent preserved-date run. Never
// infer the initial CAS receipt from that status or from the public API.
const DOW_CALC_STATES=new Set([...NASDAQ_CALC_STATES].filter(s=>s!=='NASDAQ_ETF_OUTCOME_UNVERIFIED').concat('DOW_ETF_OUTCOME_UNVERIFIED'));
const DOW_SYMBOLS=['DIA','EDOW','DJD','IEF'];
const DOW_CORE_STATES=new Set([...DOW_CALC_STATES,'SKIPPED_KOREA_LANE','SKIPPED_READONLY_LANE']);
const strictTime=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v?v:null;
function inspectDowDerived(fsys,home,fingerprint,observationDate){
 const out={state:'NOT_BOUND',receiptCount:null,points:null,firstDate:null,lastDate:null,
  rawSourceReadbackVerified:false,calendarContinuityVerified:false};
 if(!SHA.test(fingerprint??'')||!validDay(observationDate))return out;
 const dir=path.join(home,'derived');
 if(!isDirectory(fsys,dir))return {...out,state:'DIRECTORY_UNAVAILABLE'};
 const bytes=fixedBytes(fsys,path.join(dir,'dow-etf-r1-'+fingerprint+'.json'),MAX_PRIVATE_BYTES);
 if(!bytes)return {...out,state:'OUTPUT_UNREADABLE'};
 if(digest(bytes)!==fingerprint)return {...out,state:'OUTPUT_SHA_MISMATCH'};
 let r;try{r=JSON.parse(bytes.toString('utf8'));}catch{return {...out,state:'OUTPUT_JSON_INVALID'};}
 const proofs=r?.sourceReceipts,points=r?.points;
 const valid=r?.market==='dow'&&r.revision==='DOW_ETF_FG_R1'&&r.status==='CANDIDATE'&&
  r.source==='MARKETPARQUET_PAID'&&r.priceMode==='SPLIT_ADJUSTED_DAILY_CLOSE'&&
  r.publicationAllowed===false&&r.required===753&&r.ready===250&&
  r.providerCalls===0&&r.d1Writes===0&&Array.isArray(r.symbols)&&
  r.symbols.length===4&&DOW_SYMBOLS.every((s,i)=>r.symbols[i]===s&&r.missingSymbols?.[s]===0)&&
  Array.isArray(proofs)&&proofs.length===753&&proofs.every((p,i)=>validDay(p?.date)&&SHA.test(p?.sha256??'')&&(!i||p.date>proofs[i-1].date))&&
  Array.isArray(points)&&points.length===250&&points.every((p,i)=>p?.date===proofs[i+503].date&&typeof p.score==='number'&&Number.isFinite(p.score)&&p.score>=0&&p.score<=100)&&
  r.firstInputDate===proofs[0].date&&r.lastInputDate===proofs.at(-1).date&&r.lastInputDate===observationDate;
 if(!valid)return {...out,state:'OUTPUT_CONTRACT_UNVERIFIED'};
 return {...out,state:'PRIVATE_FILE_SHA_READBACK_VERIFIED',receiptCount:proofs.length,points:points.length,
  firstDate:r.firstInputDate,lastDate:r.lastInputDate};
}
function inspectDowLastRun(fsys,home,approvedSourceSha){
 const empty={state:'UNVERIFIED',at:null,sourceMatchesApproved:null,calculation:null,
  derived:null,storedCasReadbackRecorded:false,livePublicationVerified:false};
 try{
  const bytes=fixedBytes(fsys,path.join(home,'dow-last-run.json'),MAX_RECEIPT_BYTES);
  if(!bytes)return {...empty,state:'CHECKPOINT_UNAVAILABLE'};
  const r=JSON.parse(bytes.toString('utf8'));
  if(r?.schema!=='ZGMINI_DOW_ETF_LAST_RUN_V1'||!/^[a-f0-9]{40}$/.test(r.source??'')||!strictTime(r.at))
   return {...empty,state:'CHECKPOINT_INVALID'};
  const matches=/^[a-f0-9]{40}$/.test(approvedSourceSha??'')?r.source===approvedSourceSha:null;
  const c=r.calculation,status=safeEnum(c?.status,DOW_CALC_STATES),date=validDay(c?.observationDate)?c.observationDate:null;
  const derived=inspectDowDerived(fsys,home,c?.sourceFileSha256,date);
  return {...empty,state:matches===true?'RECORDED_SOURCE_MATCHED':'RECORDED_SOURCE_UNVERIFIED',at:r.at,sourceMatchesApproved:matches,
   calculation:c?{status,observationDate:date,missingDates:count(c.missingDates,753),ready:count(c.ready,250),
    points:count(c.points,250),d1Writes:count(c.d1Writes,1),providerCalls:count(c.providerCalls,0)}:null,
   derived,storedCasReadbackRecorded:matches===true&&status==='ETF_FG_D1_CAS_READBACK_VERIFIED'&&
    c.points===250&&c.d1Writes===1&&c.providerCalls===0&&derived.state==='PRIVATE_FILE_SHA_READBACK_VERIFIED'};
 }catch{return {...empty,state:'CHECKPOINT_READ_FAILED'};}
}
function inspectDowCoreOutcome(fsys,root){
 const empty={state:'NOT_OBSERVED',at:null,calculation:null,sameRunVerified:false};
 try{
  const bytes=fixedBytes(fsys,path.join(root,'local-cycle-last-run.json'),MAX_PRIVATE_BYTES);
  if(!bytes)return empty;
  const r=JSON.parse(bytes.toString('utf8')),d=r?.dow;
  if(!strictTime(r?.at)||!d||d.nonBlocking!==true)return empty;
  return {...empty,state:'RECORDED',at:r.at,calculation:{status:safeEnum(d.status,DOW_CORE_STATES),
   missingDates:count(d.missingDates,753),ready:count(d.ready,250),d1Writes:count(d.d1Writes,1)}};
 }catch{return {...empty,state:'CHECKPOINT_READ_FAILED'};}
}

export function inspectUsBreadthR2PrivateReadonly(dataRoot,{fileSystem=fs,approvedSourceSha=null}={}){
 const fail={status:'STATE_UNKNOWN',code:'US_R2_PRIVATE_READONLY_UNAVAILABLE',
  source:'FIXED_PC_MARKETPARQUET_PAID_RECEIPTS',evidenceLevel:'FILE_METADATA_ONLY',
  stockDaily:null,etfDaily:null,privateOutput:null,nasdaqLastRun:null,dowLastRun:null,dowCoreOutcome:null,
  providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false};
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return fail;
 const root=path.join(dataRoot,'pc-writer'),home=path.join(root,'marketparquet-paid');
 if(!isDirectory(fileSystem,root)||!isDirectory(fileSystem,home))
  return {...fail,code:'US_R2_PAID_STORAGE_UNAVAILABLE'};
 try{
  const inventory=TYPES.map(type=>inspectDates(fileSystem,home,type));
  const privateOutput=inspectPrivate(fileSystem,home);
  return {...fail,status:'PASS',code:'US_R2_PRIVATE_RECEIPTS_INVENTORIED',
   stockDaily:inventory[0],etfDaily:inventory[1],privateOutput,
   nasdaqLastRun:inspectNasdaqLastRun(fileSystem,home,approvedSourceSha),
   dowLastRun:inspectDowLastRun(fileSystem,home,approvedSourceSha),
   dowCoreOutcome:inspectDowCoreOutcome(fileSystem,root)};
 }catch{return {...fail,code:'US_R2_PRIVATE_READ_FAILED'};}
}
