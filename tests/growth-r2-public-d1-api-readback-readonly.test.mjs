import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {
 compareGrowthR2PublicReadback,inspectGrowthR2PublicReadback
} from '../controller/growth-r2-public-d1-api-readback-readonly.mjs';

const DAY='2026-12-12';
const STORED_AT=Date.parse(DAY+'T09:10:37.813Z');
const ISO=new Date(STORED_AT).toISOString();
const score=52.256758764111694;
const sha=value=>createHash('sha256').update(value,'utf8').digest('hex');

function body(value=score){
 const indicators=Array.from({length:24},(_,i)=>({
  id:'G'+String(i+1).padStart(3,'0'),status:'READY',score:50,
  source:'TEST_SOURCE_'+i,observationDate:'2026-12-11',
  availableAt:'2026-12-12T08:00:00.000Z'
 }));
 const domain={
  id:'growth',inputSnapshotId:'a'.repeat(64),status:'READY',score:value,
  methodologyVersion:'GROWTH_R2_G16_CANDIDATE_R1',
  freshness:'STORED_D1_HISTORY_ONLY',
  interpretation:'Growth R2: 24/24 stored feature history -> expanding percentile -> approved W2 weights; no missing reweight',
  missingFactors:[],indicators,
  trend:[{label:DAY,value}],
  scoreComparisons:{week:0.9,month:-1.2,threeMonth:-9.8,sixMonth:-9.2,year:7.3},
  growthBackcast:{
   historyMode:'CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT',
   policy:'GROWTH_R2_DAILY_OBSERVATION_REFERENCE_V1',lookAheadSafe:false,
   methodologyVersion:'GROWTH_R2_G16_CANDIDATE_R1',asOfDate:DAY,
   inputSnapshotId:'a'.repeat(64),
   points:[{date:'2026-12-11',value:51,status:'READY'}]
  },
  growthActualHistory:{
   historyMode:'STORED_DAILY_GROWTH_R2',
   methodologyVersion:'GROWTH_R2_G16_CANDIDATE_R1',asOfDate:DAY,
   points:[{date:DAY,value}]
  }
 };
 return {status:'SUCCESS',asOfDate:DAY,domains:[domain]};
}
function row(data,storedAt=STORED_AT){
 return {body:JSON.stringify(data),stored_at:storedAt};
}
function fixture(){
 const localBody=body(),current=row(localBody),day=row(localBody);
 const local={current,day,dayKey:DAY};
 const d1={current:{...current},day:{...day}};
 const api={httpStatus:200,snapshotAt:ISO,body:structuredClone(localBody),
  bodySha256:sha(JSON.stringify(localBody))};
 return {local,d1,api};
}
test('same local, D1 current/day and public Growth API projection pass exact hash parity',()=>{
 const f=fixture(),r=compareGrowthR2PublicReadback(f.local,f.d1,f.api);
 assert.equal(r.status,'PASS');
 assert.equal(r.code,'GROWTH_R2_D1_API_CURRENT_DAY_MATCHED');
 assert.deepEqual(Object.values(r.stages),Array(10).fill(true));
 assert.equal(r.local.currentBodySha256,r.d1.currentBodySha256);
 assert.equal(r.local.dayBodySha256,r.d1.dayBodySha256);
 assert.equal(r.api.growthProjectionMatchesD1AndLocal,true);
 assert.equal(r.api.score,score);
 assert.equal(r.providerCalls,0);assert.equal(r.d1Writes,0);assert.equal(r.operationalWrites,0);
 assert.equal(JSON.stringify(r).includes('TEST_SOURCE_0'),false);
});
test('D1 current body mismatch is reported without promoting a pass',()=>{
 const f=fixture();f.d1.current={...f.d1.current,body:f.d1.current.body+' '};
 const r=compareGrowthR2PublicReadback(f.local,f.d1,f.api);
 assert.equal(r.status,'MISMATCH');
 assert.equal(r.stages.d1Current,false);
 assert.equal(r.stages.d1Day,true);
});
test('D1 dated body mismatch is reported separately from current',()=>{
 const f=fixture();f.d1.day={...f.d1.day,body:JSON.stringify(body(score-0.1))};
 const r=compareGrowthR2PublicReadback(f.local,f.d1,f.api);
 assert.equal(r.status,'MISMATCH');
 assert.equal(r.stages.d1Current,true);
 assert.equal(r.stages.d1Day,false);
});
test('public API Growth projection mismatch cannot pass when D1 and local match',()=>{
 const f=fixture();f.api.body=body(score-0.1);
 const r=compareGrowthR2PublicReadback(f.local,f.d1,f.api);
 assert.equal(r.status,'MISMATCH');
 assert.equal(r.stages.d1Current,true);
 assert.equal(r.stages.d1Day,true);
 assert.equal(r.stages.apiHttp,true);
 assert.equal(r.stages.apiGrowthProjection,false);
});
test('public API timestamp mismatch is not treated as same publication generation',()=>{
 const f=fixture();f.api.snapshotAt='2026-12-12T09:11:00.000Z';
 const r=compareGrowthR2PublicReadback(f.local,f.d1,f.api);
 assert.equal(r.status,'MISMATCH');
 assert.equal(r.stages.apiTimestamp,false);
});
test('HTTP unavailable remains STATE_UNKNOWN and does not infer a service failure',()=>{
 const f=fixture();f.api={httpStatus:503,reasonCode:'PUBLIC_GET_UNAVAILABLE'};
 const r=compareGrowthR2PublicReadback(f.local,f.d1,f.api);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'GROWTH_R2_PUBLIC_API_UNAVAILABLE');
});
test('local generation change between reads cannot be reported as a match',()=>{
 const f=fixture();
 const changed={...f.local,current:row(body(score+0.1)),day:row(body(score+0.1))};
 const calls=[];
 const result=inspectGrowthR2PublicReadback('C:/fixed/data',{
  localRead:async()=>{calls.push(1);return calls.length===1?f.local:changed;},
  queryFixed:async()=>f.d1,
  fetchFixed:async()=>f.api
 });
 return result.then(r=>{
  assert.equal(r.status,'STATE_UNKNOWN');
  assert.equal(r.code,'GROWTH_R2_LOCAL_GENERATION_CHANGED');
  assert.equal(r.stages.generationStable,false);
  assert.equal(calls.length,2);
 });
});
test('invalid Growth R2 contract is not accepted as public parity evidence',()=>{
 const f=fixture();const malformed=body();malformed.domains[0].indicators.pop();
 f.local.current=row(malformed);f.local.day=row(malformed);
 const r=compareGrowthR2PublicReadback(f.local,f.d1,f.api);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'GROWTH_R2_LOCAL_SHAPE_UNVERIFIED');
});
test('real SQLite read opens fixed current/day rows read-only and leaves bytes unchanged',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'growth-r2-readback-'));
 const dir=path.join(root,'pc-writer','storage');
 fs.mkdirSync(dir,{recursive:true});
 const filename=path.join(dir,'core.sqlite');
 let db;
 try{
  db=new DatabaseSync(filename);
  db.exec('CREATE TABLE market_public_snapshots_v1(snapshot_key TEXT PRIMARY KEY,body TEXT NOT NULL,stored_at INTEGER NOT NULL)');
  const f=fixture(),insert=db.prepare('INSERT INTO market_public_snapshots_v1 VALUES(?,?,?)');
  insert.run('current',f.local.current.body,STORED_AT);
  insert.run(DAY,f.local.day.body,STORED_AT);
  db.close();db=null;
  const before=sha(fs.readFileSync(filename).toString('base64'));
  const result=await inspectGrowthR2PublicReadback(root,{
   queryFixed:async()=>f.d1,fetchFixed:async()=>f.api
  });
  const after=sha(fs.readFileSync(filename).toString('base64'));
  assert.equal(result.status,'PASS');
  assert.equal(before,after);
 }finally{
  db?.close();fs.rmSync(root,{recursive:true,force:true});
 }
});
