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
  scoreComparisons:{week:0.9,month:-1.2,threeMonth:-9.8,sixMonth:-9.2,year:7.3},
  growthActualHistory:{historyMode:'STORED_DAILY_GROWTH_R2',
   methodologyVersion:'GROWTH_R2_G16_CANDIDATE_R1',asOfDate:DAY,
   points:[{date:DAY,value:52.25}]},
  growthBackcast:{historyMode:'CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT',
   policy:'GROWTH_R2_DAILY_OBSERVATION_REFERENCE_V1',lookAheadSafe:false,
   methodologyVersion:'GROWTH_R2_G16_CANDIDATE_R1',asOfDate:DAY,
   inputSnapshotId:'a'.repeat(64),points}
 };
 return {status:'SUCCESS',asOfDate:DAY,domains:[domain]};
}
function fixture(){
 const body=publicBody(),raw=JSON.stringify(body);
 const row={body:raw,stored_at:STORED_AT};
 const local={current:{...row},day:{...row},storageDay:DAY,sqliteOpened:true};
 const remote={current:{...row},day:{...row}};
 const api={httpStatus:200,body:structuredClone(body),bodyHash:hash(raw),storedAt:ISO};
 return {body,raw,row,local,remote,api};
}
const root='E:/ZGmini/data';
const call=async(f,overrides={})=>inspectGrowthPublicReadback(root,{
 localRead:async()=>structuredClone(f.local),
 queryFixed:async()=>structuredClone(f.remote),
 fetchFixed:async()=>structuredClone(f.api),
 clock:()=>Date.parse('2026-12-12T10:00:00.000Z'),
 ...overrides
});

test('Growth A readback proves local/D1 raw current-day and public Growth projection equality',async()=>{
 const f=fixture(),r=await call(f);
 assert.equal(r.status,'PASS',JSON.stringify(r));assert.equal(r.code,'GROWTH_D1_API_LOCAL_CURRENT_DAY_MATCHED');
 assert.deepEqual(r.checks,{
  localCurrentPresent:true,localDayPresent:true,localCurrentDayMatch:true,
  d1CurrentPresent:true,d1DayPresent:true,d1CurrentMatchesLocal:true,d1DayMatchesLocal:true,
  apiGrowthContractValid:true,apiGrowthMatchesD1Current:true,apiStoredAtMatchesD1:true,
  localGenerationStable:true,publicSnapshotFresh:true
 });
 assert.equal(r.growth.valid,true);assert.equal(r.growth.asOfDate,DAY);assert.equal(r.growth.indicatorCount,24);
 assert.equal(Object.hasOwn(f.body.domains[0],'asOfDate'),false);
 assert.equal(r.growth.actualHistoryCount,1);assert.equal(r.growth.referenceHistoryCount,365);
 assert.equal(r.growth.displayDays,366);assert.equal(r.growth.notPit,true);
 assert.equal(r.operationalWrites,0);assert.equal(r.providerCalls,0);
 assert.equal(r.d1Writes,0);assert.equal(r.automaticRetries,0);
 assert.equal(JSON.stringify(r).includes(f.raw),false);
 assert.equal(JSON.stringify(r).includes(hash(f.raw)),false);
});

test('D1 current body-byte difference is not hidden by equal Growth values',async()=>{
 const f=fixture();f.remote.current.body+=' ';
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_D1_BODY_MISMATCH');
 assert.equal(r.checks.d1CurrentMatchesLocal,false);
 assert.equal(r.operationalWrites,0);assert.equal(r.d1Writes,0);
});

test('D1 dated snapshot difference is independently detected',async()=>{
 const f=fixture();f.remote.day.body=JSON.stringify({...f.body,asOfDate:'2026-12-11'});
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_D1_BODY_MISMATCH');
 assert.equal(r.checks.d1DayMatchesLocal,false);
});

test('public API Growth projection mismatch is distinguished from raw D1 row parity',async()=>{
 const f=fixture();f.api.body.domains[0].interpretation+='; public projection changed';
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_PUBLIC_API_MISMATCH');
 assert.equal(r.checks.d1CurrentMatchesLocal,true);
 assert.equal(r.checks.apiGrowthContractValid,true);
 assert.equal(r.checks.apiGrowthMatchesD1Current,false);
});

test('public API timestamp mismatch is not treated as a same-snapshot match',async()=>{
 const f=fixture();f.api.storedAt='2026-12-12T09:11:00.000Z';
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_PUBLIC_API_MISMATCH');
 assert.equal(r.checks.apiGrowthMatchesD1Current,true);
 assert.equal(r.checks.apiStoredAtMatchesD1,false);
});

test('HTTP unavailable is bounded and never represented as D1 success',async()=>{
 const f=fixture();f.api={httpStatus:503,body:null,bodyHash:null,storedAt:null};
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_PUBLIC_API_UNAVAILABLE');
 assert.equal(r.checks.d1CurrentMatchesLocal,true);
 assert.equal(r.operationalWrites,0);assert.equal(r.automaticRetries,0);
});

test('missing D1 row fails closed',async()=>{
 const f=fixture();f.remote.day=null;
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_D1_SNAPSHOT_MISSING');
});

test('invalid Growth methodology or incomplete feature coverage fails closed',async()=>{
 const f=fixture();f.api.body.domains[0].methodologyVersion='OTHER';
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_PUBLIC_API_DOMAIN_INVALID');
 assert.equal(r.checks.apiGrowthContractValid,false);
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

test('Growth validator requires the complete non-PIT reference and actual history contracts',async()=>{
 const f=fixture();f.local.current.body=JSON.stringify({
  ...f.body,domains:[{...f.body.domains[0],growthBackcast:{...f.body.domains[0].growthBackcast,lookAheadSafe:true}}]
 });
 f.local.day={...f.local.current};
 f.remote={current:{...f.local.current},day:{...f.local.day}};
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'GROWTH_LOCAL_BODY_CONTRACT_INVALID');
});

test('missing one of the five Growth period comparisons fails closed',async()=>{
 const f=fixture();
 const changed=JSON.parse(f.raw);
 delete changed.domains[0].scoreComparisons.year;
 const raw=JSON.stringify(changed);
 f.local.current.body=raw;f.local.day.body=raw;
 f.remote={current:{...f.local.current},day:{...f.local.day}};
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'GROWTH_LOCAL_BODY_CONTRACT_INVALID');
 assert.equal(r.growthValidation.current,'GROWTH_PERIOD_COMPARISON_INVALID');
});

test('trend must terminate at the current Growth score and envelope date',async()=>{
 const f=fixture();
 const changed=JSON.parse(f.raw);
 changed.domains[0].trend[0].value=51;
 const raw=JSON.stringify(changed);
 f.local.current.body=raw;f.local.day.body=raw;
 f.remote={current:{...f.local.current},day:{...f.local.day}};
 const r=await call(f);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.growthValidation.current,'GROWTH_TREND_CURRENT_MISMATCH');
});

