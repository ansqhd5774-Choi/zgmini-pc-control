import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {inspectW01PublicReadback} from '../controller/writer-publication-evidence-readonly.mjs';
import {inspectFearGreedArchive} from '../controller/fear-greed-archive-readonly.mjs';
import {
 compareCnnPublicReadback,inspectCnnPublicReadback,CNN_PUBLIC_OPERATION,
 classifyCnnD1ReadFailure,compareCnnCurrentPoint,inspectCnnCurrentPointReadback,
 inspectCnnReferencePointReadback,validCnnReferencePoint,readFixedMarketSnapshotPair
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

// W01 uses this existing fixed public readback CI suite.
function w01Fixture(){
 const date='2026-12-03',storedAt=Date.parse(date+'T10:00:00Z');
 const ids=['1','2','3','4','5','6','7','8','9','10','11','12','13','14','16','18','19','21','22','23','24','25','26','28','29','31','corePce','coreCpi','cpi','inflationExpectations'];
 const body={status:'SUCCESS',asOfDate:date,domains:[{
  id:'inflation',status:'READY',methodologyVersion:'CM_INFLATION_30_V2',
  asOfDate:date,score:50,indicators:ids.map(id=>({id,status:'READY',score:50,private:'NEVER_RETURN'})),
  trend:[{label:'2026-12-02',value:null},{label:date,value:50}],
  scoreComparisons:{week:null,month:null,threeMonth:null,sixMonth:null,year:null}
 }]};
 const row={body:JSON.stringify(body),stored_at:storedAt};
 const hash=createHash('sha256').update(row.body).digest('hex');
 const local={current:row,day:row,resultHash:hash,writer:{
  source:'a'.repeat(40),at:date+'T09:59:00Z',mode:'PUBLISH',
  market:{status:'VERIFIED',storedAt},inflation30:{status:'READY',
   selectedMethodology:'CM_INFLATION_30_V2',selectedAsOfDate:date,missingFactors:[]},
  private:'NEVER_RETURN'},ledger:{status:'VERIFIED',storedAt,bodyHash:hash}};
 return {body,row,local,date};
}
test('W01 public anchor verifies local/current/day/Writer/D1 without returning private fields',async()=>{
 const f=w01Fixture();
 const r=await inspectW01PublicReadback(path.resolve('fixture'),{
  fetchFixed:async()=>f.body,localRead:async(root,day)=>{assert.equal(day,null);return f.local;},
  queryFixed:async(root,day)=>{assert.equal(day,f.date);return {current:f.row,day:f.row};}
 });
 assert.equal(r.status,'PASS');assert.ok(Object.values(r.stages).every(Boolean));
 assert.equal(r.publicPoint.score,50);assert.equal(r.publicPoint.factorCount,30);
 assert.equal(r.publicPoint.trendLast.label,f.date);
 assert.equal(JSON.stringify(r).includes('NEVER_RETURN'),false);
 for(const key of ['factorScores','trend','bodyHash','writer','reasons','source'])
  assert.equal(Object.hasOwn(r.publicPoint,key),false);
 assert.equal(r.operationalWrites+r.providerCalls+r.d1Writes,0);
});
test('W01 unpublished V2, invalid date or duplicate ID never returns private local values',async()=>{
 for(const alter of [
  b=>{b.domains[0].methodologyVersion='CM_INFLATION_30_V1';},
  b=>{b.domains[0].asOfDate='2026-02-30';},
  b=>{b.domains[0].indicators[1].id=b.domains[0].indicators[0].id;},
  b=>{b.domains[0].trend.at(-1).value=49;}
 ]){
  const f=w01Fixture();alter(f.body);let reads=0;
  const r=await inspectW01PublicReadback(path.resolve('fixture'),{
   fetchFixed:async()=>f.body,localRead:async()=>{reads++;return f.local;},
   queryFixed:async()=>{reads++;return {current:f.row,day:f.row};}
  });
  assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.publicPoint,null);assert.equal(reads,3);
  assert.equal(r.localV2StoredVerified,true);assert.equal(r.localV2CalculationLinked,true);
  assert.equal(JSON.stringify(r).includes(f.date),false);
 }
});
test('W01 local proof is independent of remote failure and differing factor scores cannot match',async()=>{
 const f=w01Fixture();f.local.writer.market={status:'LOCAL_STORED'};
 const r=await inspectW01PublicReadback(path.resolve('fixture'),{
  fetchFixed:async()=>f.body,localRead:async()=>f.local,queryFixed:async()=>{throw Error('NEVER_RETURN');}
 });
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.stages.writerLinked,false);
 assert.equal(r.localV2StoredVerified,true);assert.equal(r.localV2CalculationLinked,false);
 assert.equal(r.stages.d1Current,false);assert.equal(JSON.stringify(r).includes('NEVER_RETURN'),false);
 const changed=structuredClone(f.body);changed.domains[0].indicators[0].score=49;
 const q=await inspectW01PublicReadback(path.resolve('fixture'),{
  fetchFixed:async()=>f.body,localRead:async()=>f.local,
  queryFixed:async()=>({current:{...f.row,body:JSON.stringify(changed)},day:f.row})
 });
 assert.equal(q.stages.d1Current,false);assert.equal(q.stages.d1Day,true);
});

test('W01 fixed native SQLite reader checks current and real storage-day even without public V2',async()=>{
 const d=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'w01-public-proof-')));
 const fixture=w01Fixture(),home=path.join(d,'pc-writer'),folder=path.join(home,'storage');
 let db;
 try{
  fs.mkdirSync(folder,{recursive:true});
  db=new DatabaseSync(path.join(folder,'core.sqlite'));
  db.exec('CREATE TABLE market_public_snapshots_v1(snapshot_key TEXT PRIMARY KEY,body TEXT NOT NULL,stored_at INTEGER NOT NULL)');
  const put=db.prepare('INSERT INTO market_public_snapshots_v1 VALUES(?,?,?)');
  for(const key of ['current',fixture.date])put.run(key,fixture.row.body,fixture.row.stored_at);
  db.close();db=null;
  fs.writeFileSync(path.join(home,'local-market-result.json'),fixture.row.body);
  fs.writeFileSync(path.join(home,'local-writer-last-run.json'),JSON.stringify(fixture.local.writer));
  fs.writeFileSync(path.join(home,'local-market-ledger.json'),JSON.stringify(fixture.local.ledger));
  const unpublished=await inspectW01PublicReadback(d,{
   fetchFixed:async()=>null,queryFixed:async()=>({current:fixture.row,day:fixture.row})
  });
  assert.equal(unpublished.publicPoint,null);
  assert.equal(unpublished.localV2StoredVerified,true);
  assert.equal(unpublished.localV2CalculationLinked,true);
  assert.equal(JSON.stringify(unpublished).includes(fixture.date),false);
  assert.equal(unpublished.verification.d1.localCurrentMatches,true);
  assert.equal(unpublished.verification.d1.localDayMatches,true);
  const published=await inspectW01PublicReadback(d,{
   fetchFixed:async()=>fixture.body,queryFixed:async()=>({current:fixture.row,day:fixture.row})
  });
  assert.equal(published.status,'PASS');
  assert.equal(published.publicPoint.score,50);
 }finally{db?.close();fs.rmSync(d,{recursive:true,force:true});}
});

test('W01 distinguishes previous method, comparison contract and Writer calculation checks without emitting private values',async()=>{
 const f=w01Fixture(),old=structuredClone(f.body);
 old.domains[0].methodologyVersion='CM_INFLATION_30_V1';
 const current={...f.row,body:JSON.stringify(old)};
 const local={...f.local,current,day:current,resultHash:createHash('sha256').update(current.body).digest('hex'),configuredSource:f.local.writer.source,
  writer:{...f.local.writer,market:{status:'LOCAL_STORED'}}};
 let d1Reads=0;
 const r=await inspectW01PublicReadback(root,{
  fetchFixed:async()=>old,localRead:async()=>local,
  queryFixed:async(_,day)=>{d1Reads++;assert.equal(day,f.date);return {current,day:current};}
 });
 assert.equal(r.publicPoint,null);assert.equal(r.localV2StoredVerified,false);
 assert.equal(r.verification.localCurrent.versionMatched,false);
 assert.equal(r.verification.localStorage.rowBytesMatch,true);
 assert.equal(r.verification.localStorage.resultFileMatches,true);
 assert.equal(r.verification.localStorage.snapshotStorageDayMatches,true);
 assert.equal(r.verification.localCurrent.factorsValid,true);
 assert.equal(r.verification.api.versionMatched,false);
 assert.equal(r.verification.writer.calculationReadyV2,true);
 assert.equal(r.verification.writer.localOutputRecorded,true);
 assert.equal(r.verification.writer.configuredSourceMatches,true);
 assert.equal(r.verification.writer.sameSnapshotTimestamp,false);
 assert.equal(r.verification.d1.current.versionMatched,false);assert.equal(d1Reads,1);
 assert.equal(JSON.stringify(r).includes(f.date),false);
 assert.equal(JSON.stringify(r).includes('NEVER_RETURN'),false);
 const malformed=structuredClone(f.body);delete malformed.domains[0].scoreComparisons;
 const q=await inspectW01PublicReadback(root,{
  fetchFixed:async()=>malformed,localRead:async()=>f.local,queryFixed:async()=>({current:f.row,day:f.row})
 });
 assert.equal(q.verification.api.versionMatched,true);
 assert.equal(q.verification.api.comparisonsValid,false);
 assert.equal(q.localV2StoredVerified,true);
 assert.equal(q.verification.d1.localCurrentMatches,true);
});

function w01GenerationFixture({minutes=0,history,score=50}={}){
 const f=w01Fixture(),storedAt=f.row.stored_at+minutes*60000;
 if(history!==undefined)f.body.domains[0].inflationBackcast=history;
 f.body.domains[0].score=score;f.body.domains[0].trend.at(-1).value=score;
 f.row={body:JSON.stringify(f.body),stored_at:storedAt};
 const bodyHash=createHash('sha256').update(f.row.body).digest('hex');
 f.local={...f.local,current:f.row,day:f.row,resultHash:bodyHash,
  configuredSource:f.local.writer.source,
  writer:{...f.local.writer,at:new Date(storedAt-1000).toISOString(),
   market:{status:'VERIFIED',storedAt}},
  ledger:{status:'VERIFIED',storedAt,bodyHash}};
 return f;
}
const w01Pair=f=>({current:f.row,day:f.row});
const runW01=(f,overrides={})=>inspectW01PublicReadback(root,{
 localRead:async()=>f.local,fetchFixed:async()=>f.body,queryFixed:async()=>w01Pair(f),...overrides
});
const w01History=()=>({historyMode:'CURRENT_VINTAGE_OBSERVATION_PERIOD_NOT_PIT',
 lookAheadSafe:false,methodologyVersion:'CM_INFLATION_30_V2',asOfDate:'2026-12-03',
 calculatedAt:'2026-12-03T09:00:00.000Z',policy:'W01_BACKCAST_PARTIAL_R1',
 points:[{label:'2025-12-03',value:0,coverage:100,missingFactors:[]},
  {label:'2026-12-01',value:20,coverage:91,missingFactors:['22','23','28']},
  {label:'2026-12-02',value:null,coverage:null,missingFactors:[]}]});
test('W01 one coherent attempt preserves original PASS with no optional history',async()=>{
 const f=w01GenerationFixture();let local=0,api=0,d1=0;
 const r=await runW01(f,{localRead:async()=>{local++;return f.local;},
  fetchFixed:async()=>{api++;return f.body;},queryFixed:async()=>{d1++;return w01Pair(f);}});
 assert.deepEqual([local,api,d1],[2,1,1]);
 assert.equal(r.status,'PASS');assert.equal(r.currentStatus,'PASS');
 assert.equal(r.history.status,'NOT_APPLICABLE');assert.equal(r.observation.coherent,true);
 assert.equal(r.reasonCode,'MATCHED');
});
test('W01 generation transition retries exactly once and retains first evidence',async()=>{
 const a=w01GenerationFixture(),b=w01GenerationFixture({minutes:1,score:51});
 let l=0,api=0,d1=0;
 const r=await runW01(a,{localRead:async()=>++l===1?a.local:b.local,
  fetchFixed:async()=>++api===1?a.body:b.body,
  queryFixed:async()=>{d1++;return w01Pair(b);}});
 assert.deepEqual([l,api,d1],[4,2,2]);
 assert.equal(r.status,'PASS');assert.equal(r.publicPoint.score,51);
 assert.equal(r.observation.attempts,2);assert.equal(r.observation.generationChanged,true);
 assert.equal(r.observation.first.status,'STATE_UNKNOWN');
 assert.equal(r.observation.first.stages.d1Current,false);
});
test('W01 ongoing transitions cannot turn a provisional PASS into acceptance or poll forever',async()=>{
 const a=w01GenerationFixture(),b=w01GenerationFixture({minutes:1}),c=w01GenerationFixture({minutes:2});
 let l=0,api=0,d1=0;
 const r=await runW01(a,{localRead:async()=>[a,b,b,c][l++].local,
  fetchFixed:async()=>{api++;return a.body;},
  queryFixed:async()=>w01Pair(++d1===1?a:b)});
 assert.deepEqual([l,api,d1],[4,2,2]);assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.currentStatus,'STATE_UNKNOWN');assert.equal(r.observation.coherent,false);
 assert.equal(r.reasonCode,'OBSERVATION_GENERATION_CHANGED');
});
test('W01 stable mismatch and missing end observation never retry on mere uncertainty',async()=>{
 const a=w01GenerationFixture(),b=w01GenerationFixture({score:51});
 let l=0,api=0,d1=0;
 const r=await runW01(a,{localRead:async()=>{l++;return a.local;},fetchFixed:async()=>{api++;return a.body;},
  queryFixed:async()=>{d1++;return w01Pair(b);}});
 assert.deepEqual([l,api,d1],[2,1,1]);assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.reasonCode,'DATA_MISMATCH');
 l=0;const q=await runW01(a,{localRead:async()=>++l===1?a.local:null});
 assert.equal(l,2);assert.equal(q.status,'STATE_UNKNOWN');assert.equal(q.reasonCode,'EVIDENCE_UNAVAILABLE');
});
test('W01 preserves earlier valid source and classifies API content mismatch without assuming stale',async()=>{
 const f=w01GenerationFixture(),g=w01GenerationFixture({score:51});
 f.local.configuredSource='b'.repeat(40);
 const previous=await runW01(f);assert.equal(previous.status,'PASS');assert.equal(previous.reasonCode,'MATCHED_PREVIOUS_SOURCE');
 const mismatch=await runW01(f,{fetchFixed:async()=>g.body});
 assert.equal(mismatch.reasonCode,'API_CONTENT_MISMATCH');assert.equal(mismatch.status,'STATE_UNKNOWN');
});
test('W01 history is independently validated, optional legacy data accepted, no private points returned',async()=>{
 const f=w01GenerationFixture({history:w01History()});
 const r=await runW01(f);
 assert.equal(r.status,'PASS');assert.equal(r.history.status,'PASS');
 assert.equal(r.history.pointCount,3);assert.equal(r.history.finiteCount,2);
 assert.equal(r.history.displayFinite,3);assert.equal(r.history.displaySlots,366);
 assert.equal(r.history.displayComplete,false);assert.equal(r.history.coverageValid,true);
 assert.equal(JSON.stringify(r).includes('NEVER_RETURN'),false);
 assert.equal(JSON.stringify(r).includes('2025-12-03'),false);
 assert.equal(Object.hasOwn(r.publicPoint,'inflationBackcast'),false);
 const legacy=w01History();delete legacy.policy;
 assert.equal((await runW01(w01GenerationFixture({history:legacy}))).status,'PASS');
 const ordered=w01History();ordered.points[1].missingFactors.reverse();
 const q=await runW01(f,{fetchFixed:async()=>w01GenerationFixture({history:ordered}).body});
 assert.equal(q.status,'PASS');
});
test('W01 history-only corruption is not a current-score failure',async()=>{
 const f=w01GenerationFixture({history:w01History()});
 const invalid=[
  h=>{h.points[1].coverage=99;},h=>{h.points[1].missingFactors=['22','22'];},
  h=>{h.points[0].value=-1;},h=>{h.points[2].coverage=100;},
  h=>{h.points[1].label=h.points[0].label;},h=>{h.policy='UNKNOWN';},
  h=>{h.lookAheadSafe=true;},h=>{h.points[1].label='2026-02-30';},
  h=>{h.calculatedAt='2026-12-02T09:00:00.000Z';},
  h=>{h.points[0].value=1;},h=>{h.points.pop();}
 ];
 for(const mutate of invalid){
  const h=w01History();mutate(h);const other=w01GenerationFixture({history:h});
  const r=await runW01(f,{queryFixed:async()=>w01Pair(other)});
  assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.currentStatus,'PASS');
  assert.equal(r.history.status,'STATE_UNKNOWN');assert.equal(r.reasonCode,'HISTORY_NOT_FULLY_MATCHED');
  assert.equal(r.observation.attempts,1);
 }
});
test('W01 actual stored zero and missing optional backcast are not replaced or silently equated',async()=>{
 const h=w01History();h.points.splice(1,0,{label:'2026-11-26',value:45,coverage:100,missingFactors:[]});
 const f=w01GenerationFixture({history:h});f.body.domains[0].trend.unshift({label:'2026-11-26',value:0});
 const g=w01GenerationFixture({history:h});
 // Match the actual stored point across each store, then verify finite union.
 const row={...f.row,body:JSON.stringify(f.body)},hash=createHash('sha256').update(row.body).digest('hex');
 f.row=row;Object.assign(f.local,{current:row,day:row,resultHash:hash,ledger:{...f.local.ledger,bodyHash:hash}});
 const r=await runW01(f);assert.equal(r.status,'PASS');assert.equal(r.history.displayFinite,4);assert.equal(r.history.displayComparisons.week,50);
 assert.equal(r.publicPoint.comparisons.week,null);
 const absent=await runW01(g,{fetchFixed:async()=>w01GenerationFixture().body});
 assert.equal(absent.status,'STATE_UNKNOWN');assert.equal(absent.history.status,'STATE_UNKNOWN');
});
test('W01 fixed D1 pair uses one bound SELECT, rejects extra/duplicate keys, preserves missing rows',async()=>{
 const f=w01Fixture(),db=new DatabaseSync(':memory:');let calls=0;
 try{
  db.exec('CREATE TABLE market_public_snapshots_v1(snapshot_key TEXT PRIMARY KEY,body TEXT NOT NULL,stored_at INTEGER NOT NULL)');
  const put=db.prepare('INSERT INTO market_public_snapshots_v1 VALUES(?,?,?)');put.run('current',f.row.body,f.row.stored_at);put.run(f.date,f.row.body,f.row.stored_at);
  const query=async(sql,params)=>{calls++;assert.deepEqual(params,['current',f.date]);return {results:db.prepare(sql).all(...params)};};
  assert.deepEqual(await readFixedMarketSnapshotPair(query,f.date),w01Pair(f));assert.equal(calls,1);
  db.prepare('DELETE FROM market_public_snapshots_v1 WHERE snapshot_key=?').run(f.date);
  assert.deepEqual(await readFixedMarketSnapshotPair(query,f.date),{current:f.row,day:null});assert.equal(calls,2);
  await assert.rejects(readFixedMarketSnapshotPair(query,"2026-02-30"),/MARKET_DAY_INVALID/);assert.equal(calls,2);
  for(const results of [[{snapshot_key:'current'},{snapshot_key:'current'}],[{snapshot_key:'extra'}],[{},{},{}]]){
   await assert.rejects(readFixedMarketSnapshotPair(async()=>({results}),f.date),/MARKET_D1_READ_SHAPE/);
  }
 }finally{db.close();}
});
test('W01 exact Writer timestamp permits a real UTC midnight boundary',async()=>{
 const f=w01GenerationFixture({minutes:-600});f.local.writer.at='2026-12-02T23:59:59.000Z';
 assert.equal((await runW01(f)).status,'PASS');
});
