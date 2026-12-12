import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectGrowthPublicReadback} from '../controller/growth-public-d1-api-readback-readonly.mjs';

const DAY='2026-12-12';
const STORED_AT=Date.parse('2026-12-12T09:10:37.813Z');
const ISO=new Date(STORED_AT).toISOString();
const hash=text=>createHash('sha256').update(text,'utf8').digest('hex');
function publicBody(){
 const start=new Date('2025-12-12T00:00:00.000Z');
 const points=Array.from({length:365},(_,i)=>({
  date:new Date(start.getTime()+i*86400000).toISOString().slice(0,10),
  value:48+(i%9),status:'READY'
 }));
 const factors=[
  ['G010','Census M3'],['G011','Census M3'],['G012','Census M3'],['G013','Census M3'],
  ['G014','Census M3'],['G015','Census M3'],['G016','Census M3'],
  ['G017','Census M3 derived'],['G018','Census M3 derived'],
  ['G019','Federal Reserve G.17'],['G020','Federal Reserve G.17'],
  ['G021','Federal Reserve G.17'],['G022','Federal Reserve G.17'],
  ['G023','Federal Reserve G.17'],['G024','Federal Reserve G.17'],
  ['G035','BLS CES'],['G036','BLS CES'],['G040','BLS CES'],['G042','BLS CES'],
  ['G043','BLS CES'],['G044','BLS CES'],
  ['G060','Census BFS'],['G061','Census BFS'],['G062','Census BFS']
 ];
 const indicators=factors.map(([id,source])=>({
  id,status:'READY',score:52.25,source,observationDate:'2026-11-30',
  availableAt:'2026-12-01T12:00:00.000Z'
 }));
 const domain={
  id:'growth',status:'READY',methodologyVersion:'GROWTH_R2_G16_CANDIDATE_R1',
  freshness:'STORED_D1_HISTORY_ONLY',score:52.25,missingFactors:[],
  inputSnapshotId:'a'.repeat(64),
  interpretation:'Growth R2: 24/24 stored feature history -> expanding percentile -> approved W2 weights; no missing reweight',
  indicators,trend:[{label:DAY,value:52.25}],
  growthBackcast:{historyMode:'CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT',
   policy:'GROWTH_R2_DAILY_OBSERVATION_REFERENCE_V1',lookAheadSafe:false,
   methodologyVersion:'GROWTH_R2_G16_CANDIDATE_R1',asOfDate:DAY,
   inputSnapshotId:'a'.repeat(64),points}
 };
 return {status:'SUCCESS',asOfDate:DAY,domains:[domain]};
}
function fixture(){
 const publicValue=publicBody(),publicRaw=JSON.stringify(publicValue);
 const localValue=structuredClone(publicValue);
 localValue.domains[0].growthActualHistory={historyMode:'STORED_DAILY_GROWTH_R2',
  methodologyVersion:'GROWTH_R2_G16_CANDIDATE_R1',asOfDate:DAY,
  points:[{date:DAY,value:52.25}]};
 const localRaw=JSON.stringify(localValue),localRow={body:localRaw,stored_at:STORED_AT};
 const publicRow={body:publicRaw,stored_at:STORED_AT};
 const local={current:{...localRow},day:{...localRow},storageDay:DAY,sqliteOpened:true};
 const remote={current:{...publicRow},day:{...publicRow}};
 const api={httpStatus:200,body:structuredClone(publicValue),bodyHash:hash(publicRaw),storedAt:ISO};
 return {publicValue,publicRaw,localValue,localRaw,localRow,publicRow,local,remote,api};
}
const root='E:/ZGmini/data';
const call=async(f,overrides={})=>inspectGrowthPublicReadback(root,{
 localRead:async()=>structuredClone(f.local),
 queryFixed:async()=>structuredClone(f.remote),
 fetchFixed:async()=>structuredClone(f.api),
 clock:()=>Date.parse('2026-12-12T10:00:00.000Z'),
 ...overrides
});

test('Growth A readback verifies local actual history plus D1 current/day and public projection parity',async()=>{
 const f=fixture(),r=await call(f);
 assert.equal(r.status,'PASS',JSON.stringify(r));
 assert.equal(r.code,'GROWTH_D1_API_LOCAL_PUBLIC_PROJECTION_MATCHED');
 assert.deepEqual(r.checks,{
  localCurrentPresent:true,localDayPresent:true,localGrowthValid:true,localActualHistoryValid:true,
  localCurrentDayRawMatch:true,d1CurrentPresent:true,d1DayPresent:true,d1CurrentDayRawMatch:true,
  d1CurrentGrowthValid:true,d1DayGrowthValid:true,d1CurrentMatchesLocalPublicProjection:true,
  d1DayMatchesLocalPublicProjection:true,apiGrowthValid:true,apiGrowthMatchesD1Current:true,
  apiStoredAtMatchesD1:true,publicSnapshotFresh:true,localGenerationStable:true
 });
 assert.equal(r.growth.valid,true);assert.equal(r.growth.indicatorCount,24);
 assert.equal(r.growth.actualHistoryCount,1);assert.equal(r.growth.referenceHistoryCount,365);
 assert.equal(r.growth.displayDays,366);assert.equal(r.growth.notPit,true);
 assert.equal(r.rawParity.localCurrentEqualsD1Current,false);
 assert.equal(r.rawParity.localDayEqualsD1Day,false);
 assert.equal(r.rawParity.apiBytesEqualD1Current,true);
 assert.equal(r.operationalWrites,0);assert.equal(r.providerCalls,0);
 assert.equal(r.d1Writes,0);assert.equal(r.automaticRetries,0);
 assert.equal(JSON.stringify(r).includes(f.localRaw),false);
 assert.equal(JSON.stringify(r).includes(hash(f.localRaw)),false);
 assert.equal(JSON.stringify(r).includes(hash(f.publicRaw)),false);
});

test('D1 current and dated rows must be byte-identical for one as-of day',async()=>{
 const f=fixture();f.remote.current.body+=' ';
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_D1_CURRENT_DAY_RAW_MISMATCH');
 assert.equal(r.checks.d1CurrentDayRawMatch,false);
 assert.equal(r.operationalWrites,0);assert.equal(r.d1Writes,0);
});

test('D1 dated snapshot with a different as-of date fails closed',async()=>{
 const f=fixture();f.remote.day.body=JSON.stringify({...f.publicValue,asOfDate:'2026-12-11'});
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_D1_CURRENT_DAY_RAW_MISMATCH');
});

test('D1 current/day public projection must match the local Growth projection',async()=>{
 const f=fixture();
 const changed=structuredClone(f.publicValue);
 changed.domains[0].interpretation+='; changed projection';
 f.remote={current:{body:JSON.stringify(changed),stored_at:STORED_AT},day:{body:JSON.stringify(changed),stored_at:STORED_AT}};
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_D1_PUBLIC_PROJECTION_MISMATCH');
 assert.equal(r.checks.d1CurrentGrowthValid,true);
 assert.equal(r.checks.d1CurrentMatchesLocalPublicProjection,false);
});

test('public API Growth projection mismatch is distinguished from D1 row parity',async()=>{
 const f=fixture();f.api.body.domains[0].interpretation+='; api changed';
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_PUBLIC_API_MISMATCH');
 assert.equal(r.checks.d1CurrentMatchesLocalPublicProjection,true);
 assert.equal(r.checks.apiGrowthValid,true);
 assert.equal(r.checks.apiGrowthMatchesD1Current,false);
});

test('public API timestamp mismatch is not treated as a same-snapshot match',async()=>{
 const f=fixture();f.api.storedAt='2026-12-12T09:11:00.000Z';
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_PUBLIC_API_MISMATCH');
 assert.equal(r.checks.apiGrowthMatchesD1Current,true);
 assert.equal(r.checks.apiStoredAtMatchesD1,false);
});

test('API JSON serialization may differ while the Growth projection and snapshot time match',async()=>{
 const f=fixture();f.api.bodyHash=hash(f.publicRaw+' ');
 const r=await call(f);
 assert.equal(r.status,'PASS',JSON.stringify(r));
 assert.equal(r.rawParity.apiBytesEqualD1Current,false);
 assert.equal(r.checks.apiGrowthMatchesD1Current,true);
});

test('HTTP unavailable is bounded and never represented as D1 success',async()=>{
 const f=fixture();f.api={httpStatus:503,body:null,bodyHash:null,storedAt:null};
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_PUBLIC_API_UNAVAILABLE');
 assert.equal(r.checks.d1CurrentMatchesLocalPublicProjection,true);
 assert.equal(r.operationalWrites,0);assert.equal(r.automaticRetries,0);
});

test('missing D1 row fails closed',async()=>{
 const f=fixture();f.remote.day=null;
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_D1_SNAPSHOT_MISSING');
});

test('invalid Growth methodology fails closed',async()=>{
 const f=fixture();f.api.body.domains[0].methodologyVersion='OTHER';
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_PUBLIC_API_DOMAIN_INVALID');
 assert.equal(r.checks.apiGrowthValid,false);
});

test('a local generation change during the read is STATE_UNKNOWN, with no retries',async()=>{
 const f=fixture();let count=0;
 const localRead=async()=>{count++;const x=structuredClone(f.local);if(count>1)x.current.body+=' ';return x;};
 const r=await call(f,{localRead});
 assert.equal(count,2);assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'OBSERVATION_GENERATION_CHANGED');
 assert.equal(r.checks.localGenerationStable,false);
 assert.equal(r.automaticRetries,0);
});

test('Growth local verifier requires actual history and rejects a PIT-unsafe backcast',async()=>{
 const f=fixture();f.local.current.body=JSON.stringify({
  ...f.localValue,domains:[{...f.localValue.domains[0],
   growthBackcast:{...f.localValue.domains[0].growthBackcast,lookAheadSafe:true}}]
 });
 f.local.day={...f.local.current};
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_LOCAL_BODY_CONTRACT_INVALID');
});
