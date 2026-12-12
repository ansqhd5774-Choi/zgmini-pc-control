import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {readGrowthLocalSnapshots,inspectGrowthPublicReadback} from '../controller/growth-r2-d1-api-readback-readonly.mjs';

const day='2026-12-12';
const stored=Date.parse('2026-12-12T09:10:37.813Z');
const method='GROWTH_R2_G16_CANDIDATE_R1';
const inputSnapshotId='a'.repeat(64);
const features=[
 ['G010','Census M3'],['G011','Census M3'],['G012','Census M3'],['G013','Census M3'],
 ['G014','Census M3'],['G015','Census M3'],['G016','Census M3'],['G017','Census M3 derived'],
 ['G018','Census M3 derived'],['G019','Federal Reserve G.17'],['G020','Federal Reserve G.17'],
 ['G021','Federal Reserve G.17'],['G022','Federal Reserve G.17'],['G023','Federal Reserve G.17'],
 ['G024','Federal Reserve G.17'],['G035','BLS CES'],['G036','BLS CES'],['G040','BLS CES'],
 ['G042','BLS CES'],['G043','BLS CES'],['G044','BLS CES'],['G060','Census BFS'],
 ['G061','Census BFS'],['G062','Census BFS']
];
const dateAt=(base,offset)=>new Date(Date.parse(base+'T00:00:00Z')+offset*86400000).toISOString().slice(0,10);
function body(){
 const start='2025-12-12';
 const referencePoints=Array.from({length:365},(_,i)=>({
  date:dateAt(start,i),value:51.2,status:'READY'
 }));
 const actualPoints=Array.from({length:52},(_,i)=>({
  date:dateAt(day,(i-51)*7),value:i===51?52.256758764111694:50+i*.04
 }));
 const trend=Array.from({length:12},(_,i)=>({
  label:dateAt('2025-12-12',i*30),value:51+i*.03
 }));
 trend.push({label:day,value:52.256758764111694});
 return {
  status:'SUCCESS',asOfDate:day,updatedAt:'2026-12-12T09:10:37.813Z',
  domains:[
   {id:'growth',status:'READY',score:52.256758764111694,coverage:24,requiredCoverage:24,
    missingFactors:[],methodologyVersion:method,freshness:'STORED_D1_HISTORY_ONLY',
    inputSnapshotId,interpretation:'Growth R2: 24/24 stored feature history -> expanding percentile -> approved W2 weights; no missing reweight',
    indicators:features.map(([id,source])=>({
     id,status:'READY',score:52.256758764111694,
     observationDate:'2026-11-30',availableAt:'2026-12-01T12:00:00.000Z',source
    })),
    trend,
    growthBackcast:{historyMode:'CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT',
     policy:'GROWTH_R2_DAILY_OBSERVATION_REFERENCE_V1',lookAheadSafe:false,
     methodologyVersion:method,asOfDate:day,inputSnapshotId,points:referencePoints},
    growthActualHistory:{historyMode:'STORED_DAILY_GROWTH_R2',
     methodologyVersion:method,asOfDate:day,points:actualPoints}
   },
   {id:'consumption',status:'READY',score:60,asOfDate:day,revision:1}
  ]
 };
}
const row=(bodyValue=body())=>({stored_at:stored,body:JSON.stringify(bodyValue)});
const fixture=()=>{
 const b=body(),local={state:'READ',day,current:row(b),dated:row(b)};
 return {b,local,remote:{current:row(b),day:row(b)}};
};
const run=(f,{remote=f.remote,api=f.b,local=f.local}={})=>
 inspectGrowthPublicReadback('/fixed/pc-writer',{
  localRead:async()=>local,
  queryFixed:async requestedDay=>{assert.equal(requestedDay,day);return remote;},
  fetchFixed:async()=>({httpStatus:200,body:api,snapshotAt:new Date(stored).toISOString()})
 });
test('Growth exact SQLite current/day, D1 current/day and public API parity PASS',async()=>{
 const f=fixture(),r=await run(f);
 assert.equal(r.status,'PASS');
 assert.equal(r.code,'GROWTH_R2_SQLITE_D1_API_MATCHED');
 assert.equal(r.local.score,52.256758764111694);
 assert.equal(r.local.indicatorCount,24);
 assert.equal(r.local.actualHistoryDays,52);
 assert.equal(r.local.referenceHistoryDays,365);
 assert.equal(r.d1.currentBodyHashMatched,true);
 assert.equal(r.d1.dayBodyHashMatched,true);
 assert.equal(r.api.bodyMatchedD1,true);
 assert.equal(r.api.snapshotAtMatched,true);
 assert.equal(r.providerCalls,0);
 assert.equal(r.d1Writes,0);
 assert.equal(r.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(r),/inputSnapshotId|growthBackcast|growthActualHistory|GROWTH_01/);
});
test('different D1 current body does not inherit SQLite or API PASS',async()=>{
 const f=fixture(),remote={...f.remote};
 const changed=body();changed.domains.find(x=>x.id==='consumption').revision=2;
 remote.current=row(changed);
 const r=await run(f,{remote});
 assert.equal(r.status,'PARTIAL');
 assert.equal(r.code,'GROWTH_R2_D1_LOCAL_MISMATCH');
 assert.equal(r.d1.currentMatched,false);
 assert.equal(r.d1.dayMatched,true);
});
test('allowed non-Growth public overlay does not break Growth domain parity',async()=>{
 const f=fixture(),api=body();
 api.domains.find(x=>x.id==='consumption').revision=2;
 const r=await run(f,{api});
 assert.equal(r.status,'PASS');
 assert.equal(r.d1.status,'VERIFIED');
 assert.equal(r.api.bodyMatchedD1,true);
 assert.equal(r.api.snapshotAtMatched,true);
});
test('public API Growth domain mismatch is detected even when score remains READY',async()=>{
 const f=fixture(),api=body();
 api.domains.find(x=>x.id==='growth').growthActualHistory.points[0].value+=0.5;
 const r=await run(f,{api});
 assert.equal(r.status,'PARTIAL');
 assert.equal(r.code,'GROWTH_R2_API_D1_MISMATCH');
 assert.equal(r.d1.status,'VERIFIED');
 assert.equal(r.api.bodyMatchedD1,false);
});
test('missing 24th indicator blocks verification before D1 or public GET',async()=>{
 const f=fixture();f.b.domains[0].indicators.pop();
 let accesses=0;
 const r=await inspectGrowthPublicReadback('/fixed/pc-writer',{
  localRead:async()=>({state:'READ',day,current:row(f.b),dated:row(f.b)}),
  queryFixed:async()=>{accesses++;return f.remote;},
  fetchFixed:async()=>{accesses++;return {httpStatus:200,body:f.b};}
 });
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'GROWTH_LOCAL_CURRENT_INVALID');
 assert.equal(accesses,0);
});
test('local current/day must be the same snapshot before D1 can pass',async()=>{
 const f=fixture(),local={...f.local,dated:row(body())};
 const different=body();different.domains.find(x=>x.id==='consumption').revision=9;
 local.dated=row(different);
 const r=await run(f,{local});
 assert.equal(r.status,'PARTIAL');
 assert.equal(r.d1.localCurrentDayMatched,false);
});
test('D1 missing day and public API unavailable remain distinct from local validity',async()=>{
 const f=fixture();
 const r=await inspectGrowthPublicReadback('/fixed/pc-writer',{
  localRead:async()=>f.local,
  queryFixed:async()=>({current:f.remote.current,day:null}),
  fetchFixed:async()=>({httpStatus:503,body:null})
 });
 assert.equal(r.status,'PARTIAL');
 assert.equal(r.local.status,'VERIFIED');
 assert.equal(r.d1.dayMatched,false);
 assert.equal(r.api.status,'UNAVAILABLE');
});
test('dedicated operation is A-grade and does not reuse the W01 probe',()=>{
 const config=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 const operations=fs.readFileSync(new URL('../controller/operations.mjs',import.meta.url),'utf8');
 assert.deepEqual(config.operations['growth-r2-d1-api-readback-readonly'],
  {grade:'A',timeoutSeconds:90,resource:'light'});
 assert.match(operations,/inspectGrowthPublicReadback\(dataRoot\)/);
 assert.doesNotMatch(operations,/w01-public-v2-readonly.*growth-r2-d1-api-readback-readonly/s);
});

test('read-only SQLite reader selects exact current/day inside a read transaction',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'growth-r2-readonly-'));
 const storage=path.join(root,'pc-writer','storage');
 fs.mkdirSync(storage,{recursive:true});
 const filename=path.join(storage,'core.sqlite'),db=new DatabaseSync(filename);
 try{
  db.exec('CREATE TABLE market_public_snapshots_v1 (snapshot_key TEXT PRIMARY KEY,body TEXT NOT NULL,stored_at INTEGER NOT NULL)');
  const insert=db.prepare('INSERT INTO market_public_snapshots_v1(snapshot_key,body,stored_at) VALUES(?,?,?)');
  insert.run('current',JSON.stringify(body()),stored);
  insert.run(day,JSON.stringify(body()),stored);
 }finally{db.close();}
 const before=fs.readFileSync(filename);
 const result=readGrowthLocalSnapshots(root);
 const after=fs.readFileSync(filename);
 assert.equal(result.state,'READ');
 assert.equal(result.day,day);
 assert.equal(result.current.stored_at,stored);
 assert.equal(result.dated.stored_at,stored);
 assert.deepEqual(after,before);
 fs.rmSync(root,{recursive:true,force:true});
});

test('wrong G16 feature identity or weighted score cannot verify',async()=>{
 const f=fixture();
 f.b.domains[0].indicators[0].id='G999';
 let calls=0;
 const invalidId=await inspectGrowthPublicReadback('/fixed/pc-writer',{
  localRead:async()=>({state:'READ',day,current:row(f.b),dated:row(f.b)}),
  queryFixed:async()=>{calls++;return f.remote;},
  fetchFixed:async()=>{calls++;return {httpStatus:200,body:f.b};}
 });
 assert.equal(invalidId.code,'GROWTH_LOCAL_CURRENT_INVALID');
 assert.equal(calls,0);
 const g=fixture();g.b.domains[0].indicators[0].score=60;
 const invalidWeight=await inspectGrowthPublicReadback('/fixed/pc-writer',{
  localRead:async()=>({state:'READ',day,current:row(g.b),dated:row(g.b)}),
  queryFixed:async()=>{calls++;return g.remote;},
  fetchFixed:async()=>{calls++;return {httpStatus:200,body:g.b};}
 });
 assert.equal(invalidWeight.code,'GROWTH_LOCAL_CURRENT_INVALID');
 assert.equal(calls,0);
});

test('public API snapshot header must match D1 current stored_at',async()=>{
 const f=fixture();
 const r=await inspectGrowthPublicReadback('/fixed/pc-writer',{
  localRead:async()=>f.local,
  queryFixed:async()=>f.remote,
  fetchFixed:async()=>({httpStatus:200,body:f.b,snapshotAt:'2026-12-12T09:11:37.813Z'})
 });
 assert.equal(r.status,'PARTIAL');
 assert.equal(r.d1.status,'VERIFIED');
 assert.equal(r.api.bodyMatchedD1,true);
 assert.equal(r.api.snapshotAtMatched,false);
});
