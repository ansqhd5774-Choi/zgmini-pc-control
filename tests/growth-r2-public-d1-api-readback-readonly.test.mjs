import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {
 inspectGrowthPublicReadback,readGrowthLocal
} from '../controller/growth-r2-public-d1-api-readback-readonly.mjs';

const DAY='2026-12-12';
const STORED=Date.parse(DAY+'T09:10:37.813Z');
const METHOD='GROWTH_R2_G16_CANDIDATE_R1';
const score=52.256758764111694;
function body(overrides={}){
 const growth={
  id:'growth',status:'READY',score,coverage:24,requiredCoverage:24,
  missingFactors:[],methodologyVersion:METHOD,
  indicators:Array.from({length:24},(_,i)=>({id:'G'+String(i+1).padStart(3,'0'),
   status:'READY',score:40+i})),
  trend:[{label:DAY,value:score}],
  ...overrides
 };
 return {status:'SUCCESS',asOfDate:DAY,domains:[growth],modelVersion:'TEST'};
}
const raw=JSON.stringify(body());
const local=()=>({state:'READ',storageDay:DAY,
 current:{body:raw,stored_at:STORED},day:{body:raw,stored_at:STORED}});
const d1=()=>({current:{body:raw,stored_at:STORED},day:{body:raw,stored_at:STORED}});
const api=()=>({state:'READ',httpStatus:200,body:JSON.parse(raw),rawHash:'public-response-hash'});
const fixed=()=>({
 localRead:async()=>local(),
 queryFixed:async(root,day)=>{assert.equal(day,DAY);return d1();},
 fetchFixed:async()=>api()
});

test('same local, D1 and public API current/day snapshots pass without writes',async()=>{
 const r=await inspectGrowthPublicReadback('E:/ZGmini/data',fixed());
 assert.equal(r.status,'PASS');
 assert.equal(r.code,'GROWTH_SQLITE_D1_API_CURRENT_DAY_MATCHED');
 assert.equal(r.snapshotDate,DAY);
 assert.equal(r.score,score);
 assert.equal(r.coverage,24);
 assert.equal(r.indicatorCount,24);
 assert.equal(r.stages.generationCoherent,true);
 assert.deepEqual([r.operationalWrites,r.providerCalls,r.d1Writes,r.automaticRetries],[0,0,0,0]);
 assert.doesNotMatch(JSON.stringify(r),/rawHash|bodySha|Bearer|credential|E:\\\\ZGmini/);
});

test('one-byte D1 current body change is DATA_MISMATCH',async()=>{
 const setup=fixed();
 setup.queryFixed=async()=>({current:{body:JSON.stringify(body({score:score+0.01})),stored_at:STORED},
  day:{body:raw,stored_at:STORED}});
 const r=await inspectGrowthPublicReadback('E:/ZGmini/data',setup);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'DATA_MISMATCH');
 assert.equal(r.stages.d1Current,false);
});

test('different D1 stored_at cannot pass on equal scores and body',async()=>{
 const setup=fixed();
 setup.queryFixed=async()=>({current:{body:raw,stored_at:STORED+1},day:{body:raw,stored_at:STORED}});
 const r=await inspectGrowthPublicReadback('E:/ZGmini/data',setup);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.stages.d1Current,false);
});

test('API body must be the same canonical full public snapshot',async()=>{
 const setup=fixed();
 const altered=body();altered.modelVersion='different';
 setup.fetchFixed=async()=>({state:'READ',httpStatus:200,
  body:altered,rawHash:'other'});
 const r=await inspectGrowthPublicReadback('E:/ZGmini/data',setup);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.stages.apiBody,false);
});

test('API transport failure is classified separately from D1 mismatch',async()=>{
 const setup=fixed();setup.fetchFixed=async()=>({state:'UNAVAILABLE',httpStatus:503,body:null});
 const r=await inspectGrowthPublicReadback('E:/ZGmini/data',setup);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'API_UNAVAILABLE');
 assert.equal(r.apiHttpStatus,503);
 assert.equal(r.stages.d1Current,true);
});

test('missing D1 current/day is not reported as API failure',async()=>{
 const setup=fixed();setup.queryFixed=async()=>({current:null,day:null});
 const r=await inspectGrowthPublicReadback('E:/ZGmini/data',setup);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'D1_ROW_MISSING_OR_INVALID');
});

test('invalid Growth methodology or incomplete 24-factor shape is rejected',async()=>{
 for(const overrides of [
  {methodologyVersion:'OTHER_METHOD'},
  {coverage:23},
  {indicators:Array.from({length:23},(_,i)=>({id:'G'+i,status:'READY',score:50}))},
  {indicators:Array.from({length:24},()=>({id:'DUP',status:'READY',score:50}))}
 ]){
  const invalid=JSON.stringify(body(overrides));
  const setup=fixed();
  setup.localRead=async()=>({state:'READ',storageDay:DAY,
   current:{body:invalid,stored_at:STORED},day:{body:invalid,stored_at:STORED}});
  setup.queryFixed=async()=>({current:{body:invalid,stored_at:STORED},day:{body:invalid,stored_at:STORED}});
  setup.fetchFixed=async()=>({state:'READ',httpStatus:200,body:JSON.parse(invalid)});
  const r=await inspectGrowthPublicReadback('E:/ZGmini/data',setup);
  assert.equal(r.status,'STATE_UNKNOWN');
  assert.equal(r.code,'LOCAL_GROWTH_INVALID');
 }
});

test('local current/day must be the same stored generation',async()=>{
 const second=JSON.stringify(body({score:score-1}));
 const setup=fixed();
 setup.localRead=async()=>({state:'READ',storageDay:DAY,
  current:{body:raw,stored_at:STORED},day:{body:second,stored_at:STORED}});
 const r=await inspectGrowthPublicReadback('E:/ZGmini/data',setup);
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.stages.localPair,false);
});

test('one observed SQLite generation change permits exactly one bounded full read repeat',async()=>{
 const a=local(),b=local(),bBody=JSON.stringify(body({score:score-1}));
 b.current={body:bBody,stored_at:STORED};b.day={...b.current};
 const snapshots=[a,b,b,b];let reads=0,queries=0,fetches=0;
 const r=await inspectGrowthPublicReadback('E:/ZGmini/data',{
  localRead:async()=>snapshots[Math.min(reads++,snapshots.length-1)],
  queryFixed:async()=>{queries++;return queries===1?d1():{
   current:{body:bBody,stored_at:STORED},day:{body:bBody,stored_at:STORED}};},
  fetchFixed:async()=>{fetches++;return fetches===1?api():{state:'READ',httpStatus:200,body:JSON.parse(bBody)};}
 });
 assert.equal(r.generation.attempts,2);
 assert.equal(r.generation.changed,true);
 assert.equal(r.generation.coherent,true);
 assert.equal(r.status,'PASS');
 assert.equal(queries,2);
 assert.equal(fetches,2);
});

test('continued generation changes fail closed after at most one repeat',async()=>{
 const variants=[local(),local(),local(),local()];
 for(let i=0;i<variants.length;i++){
  const b=body({score:score+i*0.001}),text=JSON.stringify(b);
  variants[i]={state:'READ',storageDay:DAY,current:{body:text,stored_at:STORED+i},
   day:{body:text,stored_at:STORED+i}};
 }
 let reads=0,queries=0,fetches=0;
 const r=await inspectGrowthPublicReadback('E:/ZGmini/data',{
  localRead:async()=>variants[Math.min(reads++,3)],
  queryFixed:async()=>{queries++;return d1();},
  fetchFixed:async()=>{fetches++;return api();}
 });
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'GENERATION_MISMATCH');
 assert.equal(r.generation.attempts,2);
 assert.equal(queries,2);
 assert.equal(fetches,2);
});

test('real SQLite local reader uses read-only fixed current/day query and returns no writes',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'growth-readback-'));
 const filename=path.join(root,'pc-writer','storage','core.sqlite');
 fs.mkdirSync(path.dirname(filename),{recursive:true});
 let db;
 try{
  db=new DatabaseSync(filename);
  db.exec('CREATE TABLE market_public_snapshots_v1(snapshot_key TEXT PRIMARY KEY,body TEXT,stored_at INTEGER)');
  const insert=db.prepare('INSERT INTO market_public_snapshots_v1 VALUES(?,?,?)');
  insert.run('current',raw,STORED);insert.run(DAY,raw,STORED);db.close();db=null;
  const before=fs.statSync(filename).size;
  const got=readGrowthLocal(root);
  const after=fs.statSync(filename).size;
  assert.equal(got.state,'READ');
  assert.equal(got.storageDay,DAY);
  assert.equal(got.current.body,raw);
  assert.equal(got.day.body,raw);
  assert.equal(before,after);
 }finally{db?.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('bad public status, future snapshot date, or trend mismatch fails validation',async()=>{
 const variants=[
  {...body(),status:'PARTIAL'},
  {...body(),asOfDate:'2026-12-13'},
  body({trend:[{label:'2026-12-11',value:score}]}),
  body({trend:[{label:DAY,value:score-0.01}]})
 ];
 for(const invalidBody of variants){
  const invalid=JSON.stringify(invalidBody),setup=fixed();
  setup.localRead=async()=>({state:'READ',storageDay:DAY,current:{body:invalid,stored_at:STORED},day:{body:invalid,stored_at:STORED}});
  setup.queryFixed=async()=>({current:{body:invalid,stored_at:STORED},day:{body:invalid,stored_at:STORED}});
  const r=await inspectGrowthPublicReadback('E:/ZGmini/data',setup);
  assert.equal(r.status,'STATE_UNKNOWN');
  assert.equal(r.code,'LOCAL_GROWTH_INVALID');
 }
});

test('calendar dates require real YYYY-MM-DD values and reject rollover dates',async()=>{
 for(const invalidDay of ['2026-02-30','2026-2-3','2027-01-01']){
  const invalid=JSON.stringify({...body(),asOfDate:invalidDay});
  const setup=fixed();
  setup.localRead=async()=>({state:'READ',storageDay:DAY,
   current:{body:invalid,stored_at:STORED},day:{body:invalid,stored_at:STORED}});
  const r=await inspectGrowthPublicReadback('E:/ZGmini/data',setup);
  assert.equal(r.status,'STATE_UNKNOWN');
  assert.equal(r.code,'LOCAL_GROWTH_INVALID');
 }
});
