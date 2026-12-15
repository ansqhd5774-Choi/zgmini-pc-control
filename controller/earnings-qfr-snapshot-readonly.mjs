// Fixed, read-only QFR PC SQLite + exact D1 snapshot evidence.
// No provider calls, D1/SQLite writes, scheduler changes, or raw payload return.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {selectR6GitBinary} from './employment-r6-d1-readback-readonly.mjs';

export const EARNINGS_QFR_OPERATION='earnings-qfr-d1-snapshot-readonly';
export const QFR_SNAPSHOT_KEY='detail:earnings-recession-indicators:census-qfr-mfg-margin:v1';
const PROVIDER='CENSUS';
const DATASET='QFR_MFG_US_NSA_AFTER_TAX_MARGIN';
const CONTRACT='EARNINGS_CENSUS_QFR_MFG_RAW_ZIP_V1';
const SOURCE_FILES=[
 'scripts/pc-writer/EARNINGS_CENSUS_QFR_R1_READONLY.mjs',
 'worker/earnings-companion-c-qfr-r1.mjs'
];
const D1_FILES=[
 'scripts/pc-writer/d1.mjs',
 'scripts/pc-writer/d1-transient.mjs',
 'scripts/pc-writer/d1-diagnostics.mjs'
];
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const hash=x=>createHash('sha256').update(x).digest('hex');
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&
 Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const unknown=code=>({status:'STATE_UNKNOWN',code,key:QFR_SNAPSHOT_KEY,
 local:{status:'NOT_CHECKED'},d1:{status:'NOT_CHECKED'},publicApi:{status:'NOT_CHECKED'},
 match:null,providerCalls:0,d1Writes:0,sqliteWrites:0,operationalWrites:0,sqliteOpened:false});
const fail=code=>{throw Object.assign(new Error(code),{code});};

export function summarizeQfrLocalSnapshot(snapshot,chunk,{analyzeQfrZip}={}){
 const base={status:'STATE_UNKNOWN',snapshots:0,chunks:0};
 if(!snapshot)return {...base,status:'MISSING'};
 if(typeof analyzeQfrZip!=='function')return {...base,code:'QFR_LOCAL_PARSER_UNAVAILABLE'};
 const date=snapshot.retrieved_at;
 let hashes,provenance;
 try{hashes=JSON.parse(snapshot.chunk_hashes_json);provenance=JSON.parse(snapshot.provenance_json);}
 catch{return {...base,code:'QFR_LOCAL_SNAPSHOT_JSON_INVALID'};}
 if(!SHA64.test(snapshot.snapshot_sha256??'')||!iso(date)
  ||snapshot.as_of!==date.slice(0,10)||snapshot.status!=='READY_DIRECT_CENSUS_QFR'
  ||snapshot.history_mode!=='CURRENT_RETRIEVAL_NOT_PIT'||snapshot.row_count!==5
  ||!Array.isArray(hashes)||hashes.length!==1||!SHA64.test(hashes[0]))
  return {...base,code:'QFR_LOCAL_SNAPSHOT_INVALID'};
 if(!exact(provenance,['contract','authority','program','sourceURL','sourceSha256','archiveFormat',
   'sourceDataUpdatedOn','sourceRetrievedAt','dataTypes','category','geo','isAdj','etIdx',
   'frequency','unit','officialVintageId','derivedMarginMethod','independentSourceCount',
   'scoreInput','sourceAttribution']))
  return {...base,code:'QFR_LOCAL_PROVENANCE_INVALID'};
 if(!chunk||chunk.chunk_sha256!==hashes[0]||hash(chunk.payload_json??'')!==hashes[0]||
  chunk.row_count!==5||chunk.first_observation_date==null||
  chunk.last_observation_date!==snapshot.latest_observation_date)
  return {...base,code:'QFR_LOCAL_CHUNK_INVALID'};
 let raw;
 try{raw=JSON.parse(chunk.payload_json);}catch{return {...base,code:'QFR_LOCAL_PAYLOAD_INVALID'};}
 if(raw?.contract!==CONTRACT||raw?.sourceURL!=='https://www.census.gov/econ_getzippedfile/?programCode=QFR'||
  !SHA64.test(raw.sourceSha256??'')||typeof raw.rawZipBase64!=='string'||
  raw.rawZipBase64.length<1||raw.rawZipBase64.length>5_400_000||
  !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(raw.rawZipBase64)||
  !Array.isArray(raw.history)||raw.history.length!==5||raw.observedThrough!==snapshot.latest_observation_date||
  provenance.contract!==CONTRACT||provenance.sourceSha256!==raw.sourceSha256||
  provenance.sourceRetrievedAt!==date||!SHA64.test(provenance.sourceSha256??''))
  return {...base,code:'QFR_LOCAL_SOURCE_METADATA_INVALID'};
 let zip;
 try{zip=Buffer.from(raw.rawZipBase64,'base64');}catch{return {...base,code:'QFR_LOCAL_ZIP_INVALID'};}
 if(zip.toString('base64')!==raw.rawZipBase64||hash(zip)!==raw.sourceSha256)
  return {...base,code:'QFR_LOCAL_ZIP_HASH_MISMATCH'};
 let parsed;
 try{parsed=analyzeQfrZip(zip,{retrievedAt:date});}
 catch{return {...base,code:'QFR_LOCAL_ZIP_PARSE_FAILED'};}
 if(parsed.sourceSha256!==raw.sourceSha256||parsed.observedThrough!==raw.observedThrough||
  JSON.stringify(parsed.history)!==JSON.stringify(raw.history)||parsed.adjustment!=='NOT_SEASONALLY_ADJUSTED')
  return {...base,code:'QFR_LOCAL_ZIP_REPLAY_MISMATCH'};
 const expectedSnapshot=hash(JSON.stringify({contract:CONTRACT,provider:PROVIDER,
  dataset:DATASET,chunkSha256:hashes[0]}));
 if(snapshot.snapshot_sha256!==expectedSnapshot||provenance.sourceRetrievedAt!==date||
  provenance.sourceDataUpdatedOn!==parsed.dataUpdatedOn||
  chunk.first_observation_date!==parsed.history[0]?.period||
  chunk.last_observation_date!==parsed.history.at(-1)?.period||
  snapshot.latest_observation_date!==parsed.observedThrough)
  return {...base,code:'QFR_LOCAL_SNAPSHOT_IDENTITY_MISMATCH'};
 return {status:'VALID',snapshots:1,chunks:1,snapshotSha256:snapshot.snapshot_sha256,
  chunkSha256:hashes[0],sourceSha256:raw.sourceSha256,sourceDataUpdatedOn:parsed.dataUpdatedOn,
  observedThrough:raw.observedThrough,retrievedAt:date,sourceStoredAt:Date.parse(date),
  historyPoints:raw.history.length,historyFirst:raw.history[0].period,
  historyLast:raw.history.at(-1).period};
}

export function summarizeQfrD1Row(record,{now=Date.now(),validatePayload,qfrFreshness}={}){
 if(!record)return {status:'MISSING'};
 if(typeof record.body!=='string'||record.body.length>30_500||
  !Number.isSafeInteger(Number(record.stored_at))||Number(record.stored_at)<1||
  Number(record.stored_at)>now)return {status:'INVALID',code:'QFR_D1_ROW_INVALID'};
 let envelope;
 try{envelope=JSON.parse(record.body);}catch{return {status:'INVALID',code:'QFR_D1_JSON_INVALID'};}
 if(!exact(envelope,['payload','projection'])||
  !exact(envelope.projection,['status','builtAt','sourceStoredAt','sourceVersion',
   'expectedSourceStoredAt','expectedSourceVersion']))
  return {status:'INVALID',code:'QFR_D1_ENVELOPE_INVALID'};
 let payload;
 try{payload=validatePayload(envelope.payload,{now});}catch{return {status:'INVALID',code:'QFR_D1_PAYLOAD_INVALID'};}
 const projection=envelope.projection;
 if(projection.status!=='READY'||!Number.isSafeInteger(projection.builtAt)||
  projection.builtAt!==Number(record.stored_at)||projection.sourceStoredAt!==payload.sourceStoredAt||
  projection.sourceVersion!==payload.sourceVersion||
  projection.expectedSourceStoredAt!==payload.sourceStoredAt||
  projection.expectedSourceVersion!==payload.sourceVersion)
  return {status:'INVALID',code:'QFR_D1_PROJECTION_INVALID'};
 const freshness=qfrFreshness(payload.rows[0],{now});
 return {status:freshness.status==='FRESH'?'VALID':'STALE',
  freshnessReason:freshness.reason,observedPeriodEnd:freshness.observedPeriodEnd,
  observationPeriod:payload.rows[0].observationPeriod,
  retrievedAt:payload.rows[0].retrievedAt,sourceStoredAt:payload.sourceStoredAt,
  sourceVersion:payload.sourceVersion,sourceSha256:payload.sourceSha256,
  observedThrough:payload.observedThrough,d1StoredAt:projection.builtAt,
  d1BodySha256:hash(record.body),historyPoints:payload.rows[0].history.length};
}

export function compareQfrReadbacks(local,d1){
 if(local?.status!=='VALID'||!['VALID','STALE'].includes(d1?.status))return {
  status:'STATE_UNKNOWN',match:null,code:'QFR_LOCAL_OR_D1_UNVERIFIED'};
 const fields=['sourceSha256','observedThrough','retrievedAt','sourceStoredAt'];
 const mismatches=fields.filter(k=>local[k]!==d1[k]);
 return {status:mismatches.length?'MISMATCH':'MATCH',match:mismatches.length===0,
  mismatchedFields:mismatches};
}

function approvedCheckout(dataRoot,config,fileSystem){
 const fixed=path.resolve(dataRoot,'..','projects','zgmini-earnings-history-pc-release');
 const root=(fileSystem.realpathSync.native??fileSystem.realpathSync)(fixed);
 if(!fileSystem.statSync(root).isDirectory())fail('QFR_SOURCE_CHECKOUT_UNVERIFIED');
 const gitBinary=selectR6GitBinary({exists:fileSystem.existsSync});
 if(!gitBinary)fail('QFR_GIT_UNAVAILABLE');
 const git=args=>execFileSync(gitBinary,['--no-optional-locks','-c','core.fsmonitor=false',
  '-c','core.untrackedCache=false','-C',root,...args],{
  encoding:'utf8',timeout:10000,maxBuffer:65536,windowsHide:true,
  env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},
  stdio:['ignore','pipe','ignore']}).trim();
 if(git(['rev-parse','HEAD'])!==config.source)fail('QFR_APPROVED_SOURCE_SHA_MISMATCH');
 for(const p of [...D1_FILES,...SOURCE_FILES]){
  git(['ls-files','--error-unmatch','--',p]);git(['diff','--quiet','HEAD','--',p]);
  const file=path.join(root,...p.split('/')),st=fileSystem.lstatSync(file);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)fail('QFR_SOURCE_FILE_UNVERIFIED');
  const real=(fileSystem.realpathSync.native??fileSystem.realpathSync)(file);
  const relative=path.relative(root,real);
  if(!relative||relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))
   fail('QFR_SOURCE_FILE_UNVERIFIED');
 }
 return root;
}

function readLocalQfr(dataRoot,{fileSystem,openDatabase,analyzeQfrZip}){
 const filename=path.join(dataRoot,'pc-writer','storage','core.sqlite');
 const root=(fileSystem.realpathSync.native??fileSystem.realpathSync)(dataRoot);
 const st=fileSystem.lstatSync(filename);
 if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<100||st.size>2_000_000_000)
  return {status:'STATE_UNKNOWN',code:'QFR_SQLITE_FILE_UNSAFE',sqliteOpened:false};
 const real=(fileSystem.realpathSync.native??fileSystem.realpathSync)(filename);
 const relative=path.relative(root,real);
 if(!relative||relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))
  return {status:'STATE_UNKNOWN',code:'QFR_SQLITE_PATH_UNSAFE',sqliteOpened:false};
 let db;
 try{
  db=openDatabase(filename);
  db.exec('PRAGMA query_only=ON; BEGIN');
  const snapshots=db.prepare(`SELECT snapshot_sha256,as_of,retrieved_at,status,history_mode,
   row_count,latest_observation_date,chunk_hashes_json,provenance_json
   FROM api_history_snapshots_v1 WHERE provider=? AND dataset=?
   ORDER BY retrieved_at DESC LIMIT 20`).all(PROVIDER,DATASET);
  if(!snapshots.length)return {status:'MISSING',snapshots:0,chunks:0,sqliteOpened:true};
  const latest=snapshots[0];
  if(snapshots[1]?.retrieved_at===latest.retrieved_at&&
   snapshots[1]?.snapshot_sha256!==latest.snapshot_sha256)
   return {status:'STATE_UNKNOWN',code:'QFR_SQLITE_LATEST_TIMESTAMP_CONFLICT',
    snapshots:snapshots.length,sqliteOpened:true};
  let hashes;
  try{hashes=JSON.parse(latest.chunk_hashes_json);}catch{return {status:'STATE_UNKNOWN',code:'QFR_SQLITE_CHUNK_LINK_INVALID',sqliteOpened:true};}
  if(!Array.isArray(hashes)||hashes.length!==1||!SHA64.test(hashes[0]))
   return {status:'STATE_UNKNOWN',code:'QFR_SQLITE_CHUNK_LINK_INVALID',sqliteOpened:true};
  const chunk=db.prepare(`SELECT chunk_sha256,first_observation_date,last_observation_date,row_count,
   payload_json FROM api_history_chunks_v1 WHERE provider=? AND dataset=? AND chunk_sha256=? LIMIT 2`)
   .all(PROVIDER,DATASET,hashes[0]);
  if(chunk.length!==1)return {status:'STATE_UNKNOWN',code:'QFR_SQLITE_CHUNK_MISSING_OR_DUPLICATE',sqliteOpened:true};
  const summary=summarizeQfrLocalSnapshot(latest,chunk[0],{analyzeQfrZip});
  db.exec('COMMIT');
  return {...summary,snapshots:snapshots.length,sqliteOpened:true};
 }catch(e){return {status:'STATE_UNKNOWN',code:/^QFR_[A-Z0-9_]+$/.test(e?.code??'')?e.code:'QFR_SQLITE_READ_FAILED',sqliteOpened:!!db};}
 finally{try{db?.close();}catch{}}
}

export async function inspectEarningsQfrSnapshot(dataRoot,{
 fileSystem=fs,openDatabase=(f)=>new DatabaseSync(f,{readOnly:true,timeout:3000}),
 queryFixed=null,fetcher=fetch,now=Date.now
}={}){
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return unknown('QFR_DATA_ROOT_INVALID');
 const nowMs=now();
 if(!Number.isSafeInteger(nowMs)||nowMs<1)return unknown('QFR_CLOCK_INVALID');
 const read=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer','config.json'),{
  fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});
 if(!read.ok)return unknown('QFR_WRITER_CONFIG_MISSING');
 let config;
 try{config=JSON.parse(read.bytes.toString('utf8'));}catch{return unknown('QFR_WRITER_CONFIG_INVALID');}
 if(!SHA40.test(config?.source??'')||!/^[a-f0-9]{32}$/.test(config?.account??'')||
  !UUID.test(config?.core??''))return unknown('QFR_WRITER_CONFIG_UNAPPROVED');
 let root,client,credential,validatePayload,qfrFreshness,analyzeQfrZip;
 try{
  root=approvedCheckout(dataRoot,config,fileSystem);
  const r1=await import(pathToFileURL(path.join(root,SOURCE_FILES[0])).href);
  const worker=await import(pathToFileURL(path.join(root,SOURCE_FILES[1])).href);
  const d1=await import(pathToFileURL(path.join(root,D1_FILES[0])).href);
  ({analyzeQfrZip}=r1);
  ({validateQfrCompanionPayload:validatePayload,qfrCompanionFreshness:qfrFreshness}=worker);
  ({client,credential}=d1);
  if(![analyzeQfrZip,validatePayload,qfrFreshness,client,credential].every(x=>typeof x==='function'))
   return unknown('QFR_APPROVED_EXPORT_UNVERIFIED');
 }catch{return unknown('QFR_APPROVED_MODULE_IMPORT_FAILED');}
 try{
  if(approvedCheckout(dataRoot,config,fileSystem)!==root)
   return unknown('QFR_APPROVED_SOURCE_CHANGED');
  const fresh=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer','config.json'),{
   fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});
  if(!fresh.ok||!fresh.bytes.equals(read.bytes))return unknown('QFR_WRITER_CONFIG_CHANGED');
 }catch{return unknown('QFR_APPROVED_SOURCE_RECHECK_FAILED');}
 const local=readLocalQfr(dataRoot,{fileSystem,openDatabase,analyzeQfrZip});
 let d1;
 try{
  if(queryFixed)d1=await queryFixed();
  else{
   const remote=client(config,()=>credential(root));
   const rows=(await remote.query(config.core,
    'SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=? LIMIT 2',
    [QFR_SNAPSHOT_KEY])).results;
   if(!Array.isArray(rows))d1={status:'STATE_UNKNOWN',code:'QFR_D1_QUERY_INVALID'};
   else if(rows.length===0)d1={status:'MISSING'};
   else if(rows.length!==1)d1={status:'STATE_UNKNOWN',code:'QFR_D1_DUPLICATE'};
   else d1=summarizeQfrD1Row(rows[0],{now:nowMs,validatePayload,qfrFreshness});
  }
 }catch{d1={status:'STATE_UNKNOWN',code:'QFR_D1_QUERY_FAILED'};}
 const match=compareQfrReadbacks(local,d1);
 let publicApi={status:'UNAVAILABLE',httpStatus:null,reason:null,match:null};
 try{
  const response=await fetcher('https://zgmini.kr/api/earnings-recession-census-qfr-margin',{
   method:'GET',redirect:'error',headers:{accept:'application/json','cache-control':'no-cache'},
   signal:AbortSignal.timeout(12000)});
  publicApi.httpStatus=response.status;
  if(!response.ok){let data={};try{data=await response.json();}catch{}
   publicApi.status='UNAVAILABLE';
   publicApi.reason=['OBSERVATION_EXPIRED','SOURCE_RETRIEVAL_EXPIRED',
    'FUTURE_SOURCE_OR_PERIOD','STORED_PROJECTION_PENDING',
    'STORED_PROJECTION_INVALID','PROJECTION_READ_UNAVAILABLE'].includes(data.reason)?data.reason:null;
  }else{
   const bytes=await response.arrayBuffer();
   if(bytes.byteLength>100_000)publicApi.status='INVALID';
   else{
    const data=JSON.parse(Buffer.from(bytes).toString('utf8'));
    const p=data?.payload??data;
    const row=p?.rows?.[0];
    if(!row||!iso(row.retrievedAt)||typeof row.observationPeriod!=='string')
     publicApi.status='INVALID';
    else{
     publicApi.status='READY';
     publicApi.observedThrough=p.observedThrough??row.observationPeriod;
     publicApi.observationPeriod=row.observationPeriod;
     publicApi.retrievedAt=row.retrievedAt;
     publicApi.sourceStoredAt=p.sourceStoredAt??null;
     publicApi.sourceVersion=p.sourceVersion??null;
     publicApi.sourceSha256=p.sourceSha256??null;
     publicApi.match=Boolean(d1?.status==='VALID'||d1?.status==='STALE')&&
      d1.observationPeriod===row.observationPeriod&&d1.observedThrough===publicApi.observedThrough&&
      d1.retrievedAt===row.retrievedAt&&d1.sourceStoredAt===publicApi.sourceStoredAt&&
      d1.sourceVersion===p.sourceVersion&&d1.sourceSha256===p.sourceSha256;
    }
   }
  }
 }catch{publicApi.status='UNAVAILABLE';}
 const good=local.status==='VALID'&&['VALID','STALE'].includes(d1?.status)&&match.status==='MATCH';
 return {status:good?'PASS':'STATE_UNKNOWN',
  code:good?(d1.status==='STALE'?'QFR_D1_ROW_CONFIRMED_STALE':'QFR_SQLITE_D1_MATCHED'):
   match.status==='MISMATCH'?'QFR_SQLITE_D1_MISMATCH':
   match.code??'QFR_EVIDENCE_INCOMPLETE',
  key:QFR_SNAPSHOT_KEY,local,d1,publicApi,match,
  providerCalls:0,d1Writes:0,sqliteWrites:0,operationalWrites:0,
  sqliteOpened:local.sqliteOpened===true};
}
