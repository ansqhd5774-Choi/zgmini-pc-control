import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {
 summarizeQfrLocalSnapshot,summarizeQfrD1Row,compareQfrReadbacks,QFR_SNAPSHOT_KEY
} from '../controller/earnings-qfr-snapshot-readonly.mjs';

const digest=x=>createHash('sha256').update(x).digest('hex');
const history=[
 {period:'2025-Q3',value:12.1},
 {period:'2025-Q4',value:13.2},
 {period:'2026-Q1',value:14.1},
 {period:'2026-Q2',value:14.9},
 {period:'2026-Q3',value:15.6}
];
function localFixture(){
 const zip=Buffer.from('fixed-fixture-qfr-zip'),sourceSha256=digest(zip);
 const retrievedAt='2026-12-07T15:00:00.000Z';
 const dataUpdatedOn='DEC 07 2026';
 const raw={contract:'EARNINGS_CENSUS_QFR_MFG_RAW_ZIP_V1',
  sourceURL:'https://www.census.gov/econ_getzippedfile/?programCode=QFR',
  sourceSha256,rawZipBase64:zip.toString('base64'),history,
  observedThrough:'2026-Q3',adjustment:'NOT_SEASONALLY_ADJUSTED'};
 const payloadJson=JSON.stringify(raw),chunkSha=digest(payloadJson);
 const snapshotSha=digest(JSON.stringify({contract:raw.contract,provider:'CENSUS',
  dataset:'QFR_MFG_US_NSA_AFTER_TAX_MARGIN',chunkSha256:chunkSha}));
 const provenance={contract:raw.contract,authority:'U.S. Census Bureau',
  program:'Quarterly Financial Report',sourceURL:raw.sourceURL,sourceSha256,
  archiveFormat:'OFFICIAL_ZIP_BASE64_IN_CHUNK',sourceDataUpdatedOn:dataUpdatedOn,
  sourceRetrievedAt:retrievedAt,dataTypes:{sales:'101',afterTaxProfit:'115'},
  category:'MFG',geo:'US',isAdj:'0',etIdx:'0',frequency:'QUARTERLY',
  unit:'MILLIONS_USD_RAW_AND_PERCENT_DERIVED',officialVintageId:null,
  derivedMarginMethod:'AFTER_TAX_PROFIT_DIVIDED_BY_NET_SALES',
  independentSourceCount:1,scoreInput:false,sourceAttribution:'U.S. Census Bureau QFR'};
 const snapshot={snapshot_sha256:snapshotSha,as_of:'2026-12-07',retrieved_at:retrievedAt,
  status:'READY_DIRECT_CENSUS_QFR',history_mode:'CURRENT_RETRIEVAL_NOT_PIT',
  row_count:5,latest_observation_date:'2026-Q3',chunk_hashes_json:JSON.stringify([chunkSha]),
  provenance_json:JSON.stringify(provenance)};
 const chunk={chunk_sha256:chunkSha,first_observation_date:'2025-Q3',
  last_observation_date:'2026-Q3',row_count:5,payload_json:payloadJson};
 return {snapshot,chunk,sourceSha256,retrievedAt,dataUpdatedOn};
}
function d1Fixture({period='2026-Q3',retrievedAt='2026-12-07T15:00:00.000Z'}={}){
 const sourceStoredAt=Date.parse(retrievedAt),sourceVersion='a'.repeat(64),
  sourceSha256='b'.repeat(64),previousPeriod=period==='2026-Q3'?'2026-Q2':'2026-Q1';
 const payload={schemaVersion:'earnings-companion-c-qfr-r1-v1',status:'READY',
  sourceVersion,sourceSha256,sourceStoredAt,generatedAt:new Date(sourceStoredAt+1000).toISOString(),
  historicalMode:'CURRENT_RETRIEVAL_NOT_PIT',observedThrough:period,
  coverage:{configured:1,ready:1,independentSources:1},
  rows:[{indicatorId:'census_qfr_manufacturing_after_tax_margin_nsa',
   name:'미국 제조업 세후이익률',category:'PROFITABILITY',kind:'DERIVED',
   provider:'CENSUS',publisher:'U.S. Census Bureau',
   dataset:'QFR_MFG_US_NSA_AFTER_TAX_MARGIN',
   sourceURL:'https://www.census.gov/econ_getzippedfile/?programCode=QFR',
   frequency:'QUARTERLY',adjustment:'NSA',unit:'PERCENT',value:15.6,
   previousValue:14.1,change:1.5,changeUnit:'PERCENTAGE_POINTS',
   observationPeriod:period,previousPeriod,retrievedAt,releaseDate:null,officialVintageId:null,
   method:'AFTER_TAX_PROFIT_DIVIDED_BY_NET_SALES',status:'READY',
   history:history.slice(-5).map(x=>({period:x.period,value:x.value}))}]};
 const builtAt=sourceStoredAt+2000;
 const envelope={payload,projection:{status:'READY',builtAt,sourceStoredAt,sourceVersion,
  expectedSourceStoredAt:sourceStoredAt,expectedSourceVersion:sourceVersion}};
 return {record:{body:JSON.stringify(envelope),stored_at:builtAt},
  payload,sourceVersion,sourceSha256};
}
const validatePayload=p=>p;
const qfrFreshness=(row,{now})=>{
 const end=new Date(Date.UTC(Number(row.observationPeriod.slice(0,4)),
  Number(row.observationPeriod.slice(-1))*3-2,1));
 const retrieved=Date.parse(row.retrievedAt);
 const reason=now-retrieved>=165*86400000?'SOURCE_RETRIEVAL_EXPIRED':
  now-end.getTime()>=165*86400000?'OBSERVATION_EXPIRED':null;
 return {status:reason?'STALE':'FRESH',reason,observedPeriodEnd:end.toISOString()};
};

test('local SQLite QFR snapshot verifies source ZIP hash, replay metadata and lineage',()=>{
 const x=localFixture();
 const result=summarizeQfrLocalSnapshot(x.snapshot,x.chunk,{
  analyzeQfrZip:()=>({sourceSha256:x.sourceSha256,history,observedThrough:'2026-Q3',
   adjustment:'NOT_SEASONALLY_ADJUSTED',dataUpdatedOn:x.dataUpdatedOn})
 });
 assert.equal(result.status,'VALID');
 assert.equal(result.observedThrough,'2026-Q3');
 assert.equal(result.retrievedAt,x.retrievedAt);
 assert.equal(result.historyPoints,5);
 assert.equal(QFR_SNAPSHOT_KEY,'detail:earnings-recession-indicators:census-qfr-mfg-margin:v1');
});

test('local snapshot rejects altered chunk bytes, ZIP hash and mismatched dates',()=>{
 const x=localFixture();
 assert.equal(summarizeQfrLocalSnapshot(x.snapshot,{...x.chunk,payload_json:'{}'},
  {analyzeQfrZip:()=>({})}).code,'QFR_LOCAL_CHUNK_INVALID');
 const raw=JSON.parse(x.chunk.payload_json);raw.rawZipBase64=Buffer.from('tampered').toString('base64');
 const payloadJson=JSON.stringify(raw),chunkSha=digest(payloadJson);
 const snapshot={...x.snapshot,chunk_hashes_json:JSON.stringify([chunkSha]),
  snapshot_sha256:digest(JSON.stringify({contract:raw.contract,provider:'CENSUS',
   dataset:'QFR_MFG_US_NSA_AFTER_TAX_MARGIN',chunkSha256:chunkSha}))};
 const bad={...x.chunk,chunk_sha256:chunkSha,payload_json:payloadJson};
 assert.equal(summarizeQfrLocalSnapshot(snapshot,bad,{analyzeQfrZip:()=>({})}).code,
  'QFR_LOCAL_ZIP_HASH_MISMATCH');
});

test('D1 Q2 row is classified OBSERVATION_EXPIRED while retrieval remains inside 165 days',()=>{
 const x=d1Fixture({period:'2026-Q2',retrievedAt:'2026-10-27T14:52:13.108Z'});
 const now=Date.parse('2026-12-15T16:05:06.800Z');
 const result=summarizeQfrD1Row(x.record,{now,validatePayload,qfrFreshness});
 assert.equal(result.status,'STALE');
 assert.equal(result.freshnessReason,'OBSERVATION_EXPIRED');
 assert.equal(result.retrievedAt,'2026-10-27T14:52:13.108Z');
});

test('D1 Q3 row released and retrieved on Dec 7 remains FRESH on Dec 16',()=>{
 const x=d1Fixture();
 const result=summarizeQfrD1Row(x.record,{now:Date.parse('2026-12-16T00:00:00.000Z'),
  validatePayload,qfrFreshness});
 assert.equal(result.status,'VALID');
 assert.equal(result.observationPeriod,'2026-Q3');
 assert.equal(result.sourceVersion,x.sourceVersion);
});

test('SQLite and D1 match only on exact source SHA, observation period and retrieval timestamp',()=>{
 const local=localFixture(),d1=d1Fixture();
 const l={status:'VALID',sourceSha256:local.sourceSha256,observedThrough:'2026-Q3',
  retrievedAt:local.retrievedAt,sourceStoredAt:Date.parse(local.retrievedAt)};
 const right={status:'VALID',sourceSha256:local.sourceSha256,observedThrough:'2026-Q3',
  retrievedAt:local.retrievedAt,sourceStoredAt:Date.parse(local.retrievedAt)};
 assert.deepEqual(compareQfrReadbacks(l,right),{status:'MATCH',match:true,mismatchedFields:[]});
 assert.equal(compareQfrReadbacks(l,{...right,observedThrough:'2026-Q2'}).status,'MISMATCH');
});
