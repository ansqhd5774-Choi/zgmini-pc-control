import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {inspectFearGreedArchive} from '../controller/fear-greed-archive-readonly.mjs';
import {
 compareCnnPublicReadback,inspectCnnPublicReadback,CNN_PUBLIC_OPERATION,
 classifyCnnD1ReadFailure,compareCnnCurrentPoint,inspectCnnCurrentPointReadback,
 inspectCnnReferencePointReadback,validCnnReferencePoint
} from '../controller/cnn-public-d1-api-readback-readonly.mjs';

const DAY='2026-11-24', AT1=DAY+'T09:42:01.000Z', AT2=DAY+'T10:02:16.000Z';
const CT1=DAY+'T10:00:33.567Z', CT2=DAY+'T10:20:32.434Z';
const O=[{observedAt:AT1,score:16.9172161172161},
 {observedAt:AT2,score:16.4593406593407}];
const C=[{checkedAt:CT1,sourceObservedAt:AT1,score:O[0].score,sourceStoredAt:Date.parse(CT1)},
 {checkedAt:CT2,sourceObservedAt:AT2,score:O[1].score,sourceStoredAt:Date.parse(CT2)}];
const root=path.resolve('E:/ZGmini/data');
const row=(feed,points,stored_at)=>({body:JSON.stringify(feed==='observed'?
 {version:'CNN_OBSERVED_ARCHIVE_R1',date:DAY,observations:points}:
 {version:'CNN_VERIFIED_CHECKS_R1',date:DAY,checks:points}),stored_at});
function fixture(){
 const local={status:'PASS',sqliteOpened:true,local:{
  status:'READ',currentPublic:{status:'verified',observedAt:AT2,score:O[1].score},
  original:{recentDates:[{date:DAY,count:2,lastAt:AT2}]},
  checks:{recentDates:[{date:DAY,count:2,lastAt:CT2}]}
 }};
 const rows={observed:row('observed',O,Date.parse(CT2)),checks:row('checks',C,Date.parse(CT2))};
 local.local.exactCnnDay={date:DAY,rows:Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,{bodySha256:createHash('sha256').update(v.body).digest('hex'),storedAt:v.stored_at}]))};
 const replies=Object.fromEntries(['1D','1W'].map(period=>[period,{httpStatus:200,body:{
  status:'READY',period,range:{start:'2026-11-16',end:DAY},points:O,
  checkedPoints:C.map(({checkedAt,sourceObservedAt,score})=>({checkedAt,sourceObservedAt,score}))
 }}]));
 return {local,rows,replies};
}
test('fixed operation is A-grade registered, no hidden provider/write permission',()=>{
 const config=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 assert.equal(config.operations[CNN_PUBLIC_OPERATION].grade,'A');
 assert.equal(config.operations[CNN_PUBLIC_OPERATION].resource,'light');
 assert.equal(config.mutationsEnabled,false);
});
test('real same-day PC counts and last times match D1 and both public 1D/1W API sets',()=>{
 const f=fixture(),result=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'CNN_SQLITE_D1_API_1D_1W_MATCHED');
 assert.equal(result.d1.observedCount,2);
 assert.equal(result.d1.checkedCount,2);
 assert.equal(result.sameDayMatched,true);
 assert.equal(result.publicPeriodsMatched,true);
 assert.equal(result.operationalWrites,0);
 assert.equal(result.providerCalls,0);
 assert.equal(result.d1Writes,0);
 assert.doesNotMatch(JSON.stringify(result),/sourceStoredAt|PRIVATE_SECRET|raw_body/);
});
test('read-only inspector accepts bounded fixed query mock and fixed API period',async()=>{
 const f=fixture(),seen=[];
 const result=await inspectCnnPublicReadback(root,{
  localProbe:()=>f.local,
  queryFixed:async day=>{seen.push(day);return f.rows;},
  fetchFixed:async period=>{seen.push(period);return f.replies[period];},
  clock:()=>Date.parse(DAY+'T10:45:00.000Z')
 });
 assert.equal(result.status,'PASS');assert.deepEqual(seen,[DAY,'1D','1W']);
});
test('missing D1 does not get reclassified as a provider failure',()=>{
 const f=fixture();f.rows.checks=null;
 const result=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.d1.status,'MISSING_OR_LAG');
 assert.equal(result.sameDayMatched,false);
});
test('source observation score mismatch is not hidden by matching counts',()=>{
 const f=fixture(),modified=[...O];modified[1]={...modified[1],score:17};
 f.rows.observed=row('observed',modified,Date.parse(CT2));
 const result=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(result.sameDayMatched,false);assert.equal(result.d1.status,'MISMATCH');
});
test('verified checks do not count as new CNN observedAt records',()=>{
 const f=fixture();
 f.local.local.original.recentDates[0].count=1;
 const result=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(result.d1.status,'MISMATCH');
 assert.equal(result.local.observedCount,1);
 assert.equal(result.local.checkedCount,2);
});
test('invalid verified check sourceStoredAt is refused',()=>{
 const f=fixture(),bad=C.map(x=>({...x}));bad[1].sourceStoredAt=Date.parse(CT2)+1000;
 f.rows.checks=row('checks',bad,Date.parse(CT2));
 const result=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(result.d1.status,'INVALID');
});
test('duplicates with same observation timestamp are invalid',()=>{
 const f=fixture();
 f.rows.observed=row('observed',[O[0],O[0]],Date.parse(CT2));
 const result=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(result.d1.status,'INVALID');
});
test('1D API missing latest source point fails even if D1 matched',()=>{
 const f=fixture();
 f.replies['1D'].body.points=[O[0]];
 const result=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(result.sameDayMatched,true);
 assert.equal(result.publicPeriodsMatched,false);
 assert.equal(result.api.periods['1D'].observedMatch,false);
 assert.equal(result.api.periods['1W'].status,'MATCHED');
});
test('1W API stale range cannot pass by returning matching points',()=>{
 const f=fixture();
 f.replies['1W'].body.range.end='2026-11-23';
 const result=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(result.api.periods['1W'].status,'MISMATCH_OR_UNVERIFIED');
 assert.equal(result.status,'STATE_UNKNOWN');
});
test('API outage never masquerades as bad D1 content',()=>{
 const f=fixture();f.replies['1D']={httpStatus:null,body:null};
 const result=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(result.d1.status,'MATCHED');
 assert.equal(result.api.periods['1D'].status,'UNAVAILABLE');
});
test('local data missing date stops before remote read',async()=>{
 const f=fixture();f.local.local.checks.recentDates=[];let calls=0;
 const result=await inspectCnnPublicReadback(root,{
  localProbe:()=>f.local,
  queryFixed:async()=>{calls++;return f.rows;},fetchFixed:async period=>f.replies[period],
  clock:()=>Date.parse(DAY+'T10:40:00.000Z')
 });
 assert.equal(result.code,'CNN_LOCAL_DAY_INCOMPLETE');assert.equal(calls,0);
});
test('old source cannot be validated as a current 1D point',async()=>{
 const f=fixture();let calls=0;
 const result=await inspectCnnPublicReadback(root,{
  localProbe:()=>f.local,
  queryFixed:async()=>{calls++;return f.rows;},
  clock:()=>Date.parse('2026-12-01T10:00:00.000Z')
 });
 assert.equal(result.code,'CNN_CURRENT_STALE_FOR_1D');
 assert.equal(calls,0);
});
test('invalid root and D1 errors retain evidence boundaries and no network',async()=>{
 let calls=0;let result=await inspectCnnPublicReadback(null,{localProbe:()=>{calls++;}});
 assert.equal(result.code,'CNN_DATA_ROOT_INVALID');assert.equal(calls,0);
 const f=fixture();result=await inspectCnnPublicReadback(root,{
  localProbe:()=>f.local,queryFixed:async()=>{throw Error('NO CREDENTIAL');},
  clock:()=>Date.parse(DAY+'T10:40:00.000Z')
 });
 assert.equal(result.code,'CNN_APPROVED_D1_READ_UNVERIFIED');
 assert.equal(result.status,'STATE_UNKNOWN');assert.equal(result.d1Writes,0);
 assert.equal(result.failurePhase,'UNCLASSIFIED');
 assert.equal(result.safeError,undefined);
});

test('D1 failure phases and safe codes are finite; exception secrets never leave PC',()=>{
 const hidden=Object.assign(new Error('Bearer confidential-credential'),{cnnPhase:'D1_SELECT'});
 assert.deepEqual(classifyCnnD1ReadFailure(hidden),{failurePhase:'D1_SELECT'});
 const safe=Object.assign(new Error('D1_AUTH_RESOLUTION_FAILED'),{
  cnnPhase:'D1_SELECT',cnnSafeCode:'D1_AUTH_RESOLUTION_FAILED'
 });
 assert.deepEqual(classifyCnnD1ReadFailure(safe),{
  failurePhase:'D1_SELECT',safeError:'D1_AUTH_RESOLUTION_FAILED'
 });
 const invalid=Object.assign(new Error('https://example.test/?token=private'),{
  cnnPhase:'UNTRUSTED_PHASE',cnnSafeCode:'token=private'
 });
 assert.deepEqual(classifyCnnD1ReadFailure(invalid),{failurePhase:'UNCLASSIFIED'});
});

test('fixed D1 read failure retains safe stage in final result but no raw message',async()=>{
 const f=fixture();
 const result=await inspectCnnPublicReadback(root,{
  localProbe:()=>f.local,
  queryFixed:async()=>{throw Object.assign(new Error('D1_HTTP_403'),{cnnPhase:'D1_SELECT'});},
  clock:()=>Date.parse(DAY+'T10:40:00.000Z')
 });
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'CNN_APPROVED_D1_READ_UNVERIFIED');
 assert.equal(result.failurePhase,'D1_SELECT');
 assert.equal(result.safeError,'D1_HTTP_403');
 assert.equal(result.sqliteOpened,true);
 assert.equal(result.providerCalls,0);
 assert.equal(result.d1Writes,0);
});

test('earlier precise observed score mismatch fails even if D1 and API agree',()=>{
 const f=fixture(),bad=O.map(x=>({...x}));bad[0].score+=0.00000001;
 f.rows.observed=row('observed',bad,Date.parse(CT2));
 for(const p of ['1D','1W'])f.replies[p].body.points=bad;
 const r=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.sameDayMatched,false);assert.equal(r.publicPeriodsMatched,true);
});
test('earlier verified-check score mismatch cannot pass through matching remote API',()=>{
 const f=fixture(),bad=C.map(x=>({...x}));bad[0].score+=0.00000001;
 f.rows.checks=row('checks',bad,Date.parse(CT2));
 for(const p of ['1D','1W'])f.replies[p].body.checkedPoints=bad;
 const r=compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY});assert.equal(r.sameDayMatched,false);
});
test('missing exact local day evidence and mismatched current source never pass',()=>{
 for(const change of [f=>delete f.local.local.exactCnnDay,f=>{f.local.local.currentPublic.observedAt=AT1;}]){
  const f=fixture();change(f);assert.equal(compareCnnPublicReadback(f.local,f.rows,f.replies,{day:DAY}).status,'STATE_UNKNOWN');
 }
});
test('actual SQLite read-only snapshot supplies exact digest without returning raw body',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'w06-exact-'));let db;
 try{
  const dir=path.join(root,'pc-writer','storage');fs.mkdirSync(dir,{recursive:true});db=new DatabaseSync(path.join(dir,'core.sqlite'));
  db.exec('CREATE TABLE public_feed_snapshots_v1(kind TEXT,feed_key TEXT,snapshot_key TEXT,stored_at INTEGER,body TEXT); CREATE TABLE market_public_snapshots_v1(snapshot_key TEXT,stored_at INTEGER,body TEXT)');
  const ins=db.prepare('INSERT INTO public_feed_snapshots_v1 VALUES(?,?,?,?,?)');const f=fixture();
  ins.run('output','fear-greed','current',Date.parse(CT2),JSON.stringify(f.local.local.currentPublic));
  ins.run('output','fear-greed-observed',DAY,f.rows.observed.stored_at,f.rows.observed.body);
  ins.run('output','fear-greed-verified-checks',DAY,f.rows.checks.stored_at,f.rows.checks.body);db.close();db=null;
  const local=inspectFearGreedArchive(root,{exactCnnDay:true});assert.deepEqual(local.local.exactCnnDay,f.local.local.exactCnnDay);
  assert.equal(compareCnnPublicReadback(local,f.rows,f.replies,{day:DAY}).status,'PASS');
  assert.equal(Object.hasOwn(local.local.exactCnnDay.rows.observed,'body'),false);
  assert.equal(Object.hasOwn(inspectFearGreedArchive(root).local,'exactCnnDay'),false);
 }finally{db?.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('direct current point verifies all stores without checks or unrelated data; no private values returned',async()=>{
 const f=fixture(),current={status:'verified',...O[1]};
 const rows={current:{body:JSON.stringify({...current,private:'PRIVATE_VALUE'})},
  observed:f.rows.observed};
 const replies={current:{httpStatus:200,body:current}};
 for(const period of ['1D','1W'])replies[period]={httpStatus:200,body:{
  ...f.replies[period].body,version:'CNN_OBSERVED_ARCHIVE_R1',sampled:false,totalObservedPoints:2}};
 const result=await inspectCnnCurrentPointReadback(root,{
  localRead:(r,d)=>{assert.equal(d,DAY);return rows},
  queryFixed:async d=>{assert.equal(d,DAY);return rows},
  fetchFixed:async p=>replies[p]});
 assert.equal(result.status,'PASS');
 assert.deepEqual(result.publicPoint,O[1]);
 assert.ok(Object.values(result.stages).every(x=>x===true));
 assert.equal(result.providerCalls+result.d1Writes+result.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE_VALUE/);
 const bad={...rows,current:{body:JSON.stringify({...current,score:20})}};
 assert.equal(compareCnnCurrentPoint(bad,rows,replies).stages.localCurrent,false);
 assert.equal(compareCnnCurrentPoint(bad,rows,replies).status,'STATE_UNKNOWN');
 const missing=compareCnnCurrentPoint(rows,null,replies);
 assert.equal(missing.stages.d1Current,null);
 assert.equal(missing.stages.oneDay,true);
 assert.equal(missing.status,'STATE_UNKNOWN');
 replies['1D'].body={...replies['1D'].body,points:[O[1]],totalObservedPoints:1};
 assert.equal(compareCnnCurrentPoint(rows,rows,replies).stages.oneDay,false);
});

test('UI reference archived point joins both stores and public periods even after current advances',async()=>{
 const f=fixture();const ref=O[0],seen=[];
 const replies=Object.fromEntries(['1D','1W'].map(period=>[period,{httpStatus:200,body:{
  ...f.replies[period].body,version:'CNN_OBSERVED_ARCHIVE_R1',sampled:false,totalObservedPoints:2}}]));
 const result=await inspectCnnReferencePointReadback(root,ref,{
  localRead:(r,d)=>{assert.equal(d,DAY);seen.push('local');return f.rows;},
  queryFixed:async d=>{assert.equal(d,DAY);seen.push('D1');return f.rows;},
  fetchFixed:async p=>replies[p]});
 assert.equal(result.code,'CNN_REFERENCE_ARCHIVES_MATCHED');
 assert.deepEqual(result.publicPoint,ref);
 assert.deepEqual(Object.values(result.stages),[true,true,true,true]);
 assert.deepEqual(seen,['local','D1']);
 assert.equal(result.operationalWrites+result.providerCalls+result.d1Writes,0);
 assert.equal(Object.hasOwn(result.stages,'localCurrent'),false);
 const changed={...f.rows,observed:row('observed',[{...ref,score:ref.score+0.00000001},O[1]],Date.parse(CT2))};
 const mismatch=await inspectCnnReferencePointReadback(root,ref,{
  localRead:()=>changed,queryFixed:async()=>f.rows,fetchFixed:async p=>replies[p]});
 assert.equal(mismatch.status,'STATE_UNKNOWN');assert.equal(mismatch.stages.localArchive,false);
 replies['1D'].body={...replies['1D'].body,points:[O[1]],totalObservedPoints:1};
 let privateReads=0;
 const missing=await inspectCnnReferencePointReadback(root,ref,{
  localRead:()=>{privateReads++;},queryFixed:async()=>{privateReads++;},fetchFixed:async p=>replies[p]});
 assert.equal(missing.code,'CNN_REFERENCE_PUBLIC_UNVERIFIED');assert.equal(missing.publicPoint,null);
 assert.equal(missing.stages.localArchive,null);assert.equal(privateReads,0);
 for(const invalid of [{...ref,score:'1'},{...ref,path:'x'},{...ref,observedAt:'2026-11-24'},null])
  assert.equal(validCnnReferencePoint(invalid),false);
});
