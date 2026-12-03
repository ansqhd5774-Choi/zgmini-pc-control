import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {inspectWriterPublicationEvidence,readER1LocalOutput,projectW05SavedSidecars,projectInflation30,inspectW01PublicReadback}
 from '../controller/writer-publication-evidence-readonly.mjs';
const fixture=()=>{
 const d=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'er1-meta-')));
 fs.mkdirSync(path.join(d,'pc-writer'));return{d,write:(p,o)=>fs.writeFileSync(
  path.join(d,'pc-writer',p),JSON.stringify(o)),close:()=>fs.rmSync(d,{recursive:true,force:true})};
};
test('ER1 writer months are whitelisted and global D1 VERIFIED is not per-feed proof',()=>{
 const f=fixture();try{
  f.write('local-writer-last-run.json',{at:'2026-11-08T00:00:00Z',source:'a'.repeat(40),
   mode:'PUBLISH',status:'VERIFIED',privateRaw:'SECRET',er1Future:{status:'UPDATED',
    months:[{month:'2026-11',status:'READY_OUTPUT',sqliteDays:16,privateDays:14,
     scoreableIssuers:123,rawEps:'SECRET'}]},failures:[]});
  f.write('local-publication-ledger.json',{status:'VERIFIED',source:'a'.repeat(40),
   at:Date.parse('2026-11-08T00:01:00Z'),secret:'SECRET'});
  const r=inspectWriterPublicationEvidence(f.d);
  assert.equal(r.status,'PASS');assert.equal(r.er1Future.months[0].sqliteDays,16);
  assert.equal(r.globalLedgerVerified,true);
  assert.equal(r.localOutputVerified,false);assert.equal(r.d1.productionVerified,false);
  assert.equal(r.output.bodySha256,null);assert.equal(r.sqliteOpened,false);
  assert.equal(JSON.stringify(r).includes('SECRET'),false);
 }finally{f.close();}
});
test('missing ledger gives metadata but does not claim publish success',()=>{
 const f=fixture();try{
  f.write('local-writer-last-run.json',{source:'a'.repeat(40),status:'VERIFIED',
   er1Future:{months:[{month:'2026-11',status:'UNCHANGED'}]}});
  const r=inspectWriterPublicationEvidence(f.d);
  assert.equal(r.status,'PASS');assert.equal(r.ledger.state,'MISSING');
  assert.equal(r.er1Future.months[0].sqliteDays,null);
  assert.equal(r.globalLedgerVerified,false);
 }finally{f.close();}
});
test('fixed ER1 SQLite output hash and stored_at can be read without modifying DB',()=>{
 const f=fixture();try{
  const dir=path.join(f.d,'pc-writer','storage');fs.mkdirSync(dir);
  const filename=path.join(dir,'core.sqlite');const db=new DatabaseSync(filename);
  db.exec('CREATE TABLE public_feed_snapshots_v1 (kind TEXT,feed_key TEXT,snapshot_key TEXT,stored_at INTEGER,body TEXT)');
  const body='{"published":42,"secret":"PRIVATE_NOT_RETURNED"}';
  db.prepare('INSERT INTO public_feed_snapshots_v1 VALUES (?,?,?,?,?)').run(
   'output','market-calendar:earnings-er1-score-2026-11-public',
   'current',1794100000000,body);
  db.close();
  const original=fs.readFileSync(filename);const before=fs.statSync(filename);
  const r=readER1LocalOutput(f.d);
  assert.equal(r.state,'READ');assert.equal(r.storedAt,1794100000000);
  assert.equal(r.bodySha256,createHash('sha256').update(body).digest('hex'));
  assert.equal(JSON.stringify(r).includes('PRIVATE_NOT_RETURNED'),false);
  assert.equal(fs.readFileSync(filename).equals(original),true);
  assert.equal(fs.statSync(filename).mtimeMs,before.mtimeMs);
 }finally{f.close();}
});
test('does not claim local output success when SQLite key absent',()=>{
 const f=fixture();try{
  const dir=path.join(f.d,'pc-writer','storage');fs.mkdirSync(dir);
  const db=new DatabaseSync(path.join(dir,'core.sqlite'));
  db.exec('CREATE TABLE public_feed_snapshots_v1 (kind TEXT,feed_key TEXT,snapshot_key TEXT,stored_at INTEGER,body TEXT)');
  db.close();
  const r=readER1LocalOutput(f.d);
  assert.equal(r.state,'NOT_FOUND');assert.equal(r.bodySha256,undefined);
 }finally{f.close();}
});
test('WAL-backed local output reader adds no DB, WAL or SHM write in fixture',()=>{
 const f=fixture();let writer;
 try{
  const dir=path.join(f.d,'pc-writer','storage');fs.mkdirSync(dir);
  const filename=path.join(dir,'core.sqlite');writer=new DatabaseSync(filename);
  writer.exec('PRAGMA journal_mode=WAL');
  writer.exec('CREATE TABLE public_feed_snapshots_v1 (kind TEXT,feed_key TEXT,snapshot_key TEXT,stored_at INTEGER,body TEXT)');
  writer.prepare('INSERT INTO public_feed_snapshots_v1 VALUES (?,?,?,?,?)').run(
   'output','market-calendar:earnings-er1-score-2026-11-public','current',1794100000000,'{"score":97}');
  const files=[filename,filename+'-wal',filename+'-shm'];
  const before=files.map(p=>fs.existsSync(p)?{size:fs.statSync(p).size,
   mtimeMs:fs.statSync(p).mtimeMs}:null);
  const r=readER1LocalOutput(f.d);
  assert.equal(r.state,'READ');
  const after=files.map(p=>fs.existsSync(p)?{size:fs.statSync(p).size,
   mtimeMs:fs.statSync(p).mtimeMs}:null);
  assert.deepEqual(after,before);
 }finally{writer?.close();f.close();}
});

function writeMonthlyFixture(f,{month='2027-04',body='{"score":97}',
 storedAt=1800000000000,readbackBody=body,readbackStoredAt=storedAt,
 writerMode='PUBLISH',writerStatus='VERIFIED',ledgerSource='a'.repeat(40),
 readbackStatus='MATCHED',ledgerStatus='VERIFIED'}={}){
 const dir=path.join(f.d,'pc-writer','storage');fs.mkdirSync(dir);
 const db=new DatabaseSync(path.join(dir,'core.sqlite'));
 db.exec('CREATE TABLE public_feed_snapshots_v1 (kind TEXT,feed_key TEXT,snapshot_key TEXT,stored_at INTEGER,body TEXT)');
 const key=`market-calendar:earnings-er1-score-${month}-public`;
 db.prepare('INSERT INTO public_feed_snapshots_v1 VALUES (?,?,?,?,?)').run('output',key,'current',storedAt,body);
 db.close();
 f.write('local-writer-last-run.json',{at:'2027-04-01T00:00:00.000Z',source:'a'.repeat(40),
  mode:writerMode,status:writerStatus,er1Future:{months:[{month,status:'READY_OUTPUT'}]}});
 f.write('local-publication-ledger.json',{source:ledgerSource,status:ledgerStatus,
  at:Date.parse('2027-04-01T00:02:00.000Z'),er1FeedReadbacks:[{
   key,status:readbackStatus,localStoredAt:storedAt,localBodySha256:createHash('sha256').update(body).digest('hex'),
   d1StoredAt:readbackStoredAt,d1BodySha256:readbackBody===null?null:createHash('sha256').update(readbackBody).digest('hex'),
   observedAt:'2027-04-01T00:01:00.000Z',sensitiveRaw:'DO_NOT_ECHO',
  }]});
 return key;
}

test('future monthly output is dynamically selected and exact Writer D1 ledger verifies',()=>{
 const f=fixture();try{
  const key=writeMonthlyFixture(f);
  const r=inspectWriterPublicationEvidence(f.d);
  assert.equal(r.status,'PASS');assert.equal(r.output.key,key);
  assert.equal(r.d1.perKeyReadback,'VERIFIED');
  assert.equal(r.d1.matchedToLocal,true);
  assert.equal(r.d1.productionVerified,false);
  assert.equal(r.d1.publicApiUiVerified,false);
  assert.equal(r.d1.evidenceState,'VERIFIED');
  assert.equal(r.d1.verificationScope,'AT_WRITER_PUBLISH_TIME');
  assert.equal(JSON.stringify(r).includes('DO_NOT_ECHO'),false);
 }finally{f.close();}
});

test('same D1 timestamp but different body SHA is never matched',()=>{
 const f=fixture();try{
  writeMonthlyFixture(f,{readbackBody:'{"score":85}',readbackStatus:'BODY_MISMATCH'});
  const r=inspectWriterPublicationEvidence(f.d);
  assert.equal(r.d1.perKeyReadback,'BODY_MISMATCH');
  assert.equal(r.d1.productionVerified,false);
  assert.equal(r.d1.evidenceState,'UNMATCHED');
 }finally{f.close();}
});

test('old matching evidence cannot become current proof after a DRY_RUN',()=>{
 const f=fixture();try{
  writeMonthlyFixture(f,{writerMode:'DRY_RUN'});
  const r=inspectWriterPublicationEvidence(f.d);
  assert.equal(r.d1.perKeyReadback,'MATCHED');
  assert.equal(r.d1.productionVerified,false);
  assert.equal(r.d1.evidenceState,'STALE');
 }finally{f.close();}
});

test('mismatched source or preserved remote newer is not verified',()=>{
 for(const options of [
  {ledgerSource:'b'.repeat(40)},
  {readbackStoredAt:1800000000001,readbackStatus:'REMOTE_NEWER_PRESERVED'}]){
  const f=fixture();try{
   writeMonthlyFixture(f,options);
   const r=inspectWriterPublicationEvidence(f.d);
   assert.equal(r.d1.matchedToLocal,false);
  }finally{f.close();}
 }
});

test('unrelated output failure does not veto this exact ER1 D1 readback',()=>{
 const f=fixture();try{
  writeMonthlyFixture(f,{writerStatus:'VERIFIED_WITH_GAPS',ledgerStatus:'PARTIAL'});
  const r=inspectWriterPublicationEvidence(f.d);
  assert.equal(r.globalLedgerVerified,false);
  assert.equal(r.d1.perKeyReadback,'VERIFIED');
  assert.equal(r.d1.matchedToLocal,true);
  assert.equal(r.d1.productionVerified,false);
 }finally{f.close();}
});

test('spoofed metadata status MATCHED without identical stored_at and SHA is rejected',()=>{
 const f=fixture();try{
  writeMonthlyFixture(f,{readbackBody:'{"score":85}',readbackStatus:'MATCHED'});
  const r=inspectWriterPublicationEvidence(f.d);
  assert.equal(r.d1.perKeyReadback,'MATCHED');
  assert.equal(r.d1.productionVerified,false);
  assert.equal(r.d1.evidenceState,'STALE');
 }finally{f.close();}
});


test('W05 fixed three-key receipts expose only last Writer readback metadata',()=>{
 const f=fixture();try{
  const base={at:'2026-11-24T05:15:46.993Z',source:'a'.repeat(40),
   mode:'PUBLISH',status:'VERIFIED',secret:'NEVER_EXPOSE_WRITER_PRIVATE',
   w05SavedSidecars:{
    wpsfd42:{key:'detail:earnings-recession-indicators:bls-wpsfd42:v1',
     status:'READBACK_VERIFIED',sourceVersion:'1'.repeat(64),
     sourceStoredAt:1795351641253,publishedAt:1795500000123,raw:'SECRET_WPS'},
    qfr:{key:'detail:earnings-recession-indicators:census-qfr-mfg-margin:v1',
     status:'ALREADY_STORED',sourceVersion:'2'.repeat(64),
     sourceStoredAt:1793112733108,publishedAt:1795500000123},
    bea:{status:'SKIPPED_SOURCE_STALE',raw:'SECRET_BEA'},
    attacker:{key:'other',secret:'SECRET_UNRELATED'},
   },failures:[]};
  f.write('local-writer-last-run.json',base);
  const r=inspectWriterPublicationEvidence(f.d);
  assert.equal(r.status,'PASS');
  assert.deepEqual(Object.keys(r.w05Sidecars.keys),['wpsfd42','qfr','bea']);
  assert.equal(r.w05Sidecars.writerSource,'a'.repeat(40));
  assert.equal(r.w05Sidecars.keys.wpsfd42.readbackAtWriter,true);
  assert.equal(r.w05Sidecars.keys.qfr.readbackAtWriter,true);
  assert.equal(r.w05Sidecars.keys.bea.evidence,'SKIPPED');
  assert.equal(r.w05Sidecars.keys.bea.readbackAtWriter,false);
  assert.equal(r.w05Sidecars.publicApiUiVerified,false);
  assert.equal(r.w05Sidecars.productionVerified,false);
  assert.equal(JSON.stringify(r).includes('SECRET'),false);
  assert.equal(JSON.stringify(r).includes('NEVER_EXPOSE'),false);
 }finally{f.close();}
});
test('W05 receipt rejects DRY_RUN, wrong key and invalid provenance',()=>{
 const key='detail:earnings-recession-indicators:bls-wpsfd42:v1';
 const row={key,status:'READBACK_VERIFIED',sourceVersion:'f'.repeat(64),
  sourceStoredAt:1795351641253};
 const raw={source:'a'.repeat(40),at:'2026-11-24T05:15:46Z',mode:'PUBLISH',
  status:'VERIFIED',w05SavedSidecars:{wpsfd42:row}};
 assert.equal(projectW05SavedSidecars({...raw,mode:'DRY_RUN'})
  .keys.wpsfd42.readbackAtWriter,false);
 assert.equal(projectW05SavedSidecars({...raw,w05SavedSidecars:{
  wpsfd42:{...row,key:'unrelated'}}}).keys.wpsfd42.readbackAtWriter,false);
 assert.equal(projectW05SavedSidecars({...raw,w05SavedSidecars:{
  wpsfd42:{...row,sourceVersion:'not-a-hash'}}}).keys.wpsfd42.readbackAtWriter,false);
 assert.equal(projectW05SavedSidecars({...raw,at:null})
  .keys.wpsfd42.readbackAtWriter,false);
});
test('W05 per-key failure survives a globally VERIFIED_WITH_GAPS Writer run',()=>{
 const f=fixture();try{
  f.write('local-writer-last-run.json',{
   source:'a'.repeat(40),at:'2026-11-24T05:20:00Z',mode:'PUBLISH',
   status:'VERIFIED_WITH_GAPS',failures:[
    {id:'w05-saved-sidecar:bea',reason:'W05_SAVED_REMOTE_READBACK_MISSING',
     debugSecret:'PRIVATE_BEA_PAYLOAD'},
    {id:'other-secret',reason:'PRIVATE_UNRELATED'},
   ],w05SavedSidecars:{},
  });
  const r=inspectWriterPublicationEvidence(f.d);
  assert.equal(r.w05Sidecars.keys.bea.evidence,'WRITER_FAILED');
  assert.equal(r.w05Sidecars.keys.bea.failureReason,
   'W05_SAVED_REMOTE_READBACK_MISSING');
  assert.equal(r.w05Sidecars.keys.qfr.evidence,'NOT_RECORDED');
  assert.equal(JSON.stringify(r).includes('PRIVATE_'),false);
 }finally{f.close();}
});

test('W01 projection separates calculation result from selected previous release',()=>{
 const cases=[
  [{status:'READY',selectedMethodology:'CM_INFLATION_30_V2',selectedAsOfDate:'2026-12-03',missingFactors:[],reasons:{}},'READY','CM_INFLATION_30_V2',[]],
  [{status:'PARTIAL',selectedMethodology:'CM_INFLATION_30_V1',selectedAsOfDate:'2026-12-01',missingFactors:['28'],reasons:{'28':'ALIGNED_YOY_OR_REFERENCE_UNAVAILABLE'}},'PARTIAL','CM_INFLATION_30_V1',['28']],
  [{status:'CALCULATION_FAILED'},'CALCULATION_FAILED',null,null],
 ];
 for(const [d,status,method,ids] of cases){
  const r=projectInflation30({inflation30:d});
  assert.equal(r.status,status);assert.equal(r.methodologyVersion,method);
  assert.deepEqual(r.missingFactors,ids);
  assert.equal(r.evidenceScope,'WRITER_CALCULATION_REPORT_ONLY');
  assert.equal(Object.hasOwn(r,'localOutputVerified'),false);
 }
 assert.deepEqual(projectInflation30({}),{status:'NOT_OBSERVED'});
});
test('W01 projection filters malformed fields and does not echo arbitrary data',()=>{
 const r=projectInflation30({inflation30:{status:'PRIVATE_SECRET',selectedMethodology:'PRIVATE_SECRET',
  selectedAsOfDate:'2026-02-30',missingFactors:['28'],reasons:{'28':'PRIVATE_SECRET'}}});
 assert.equal(r.status,'UNKNOWN');assert.equal(r.methodologyVersion,null);
 assert.equal(r.asOfDate,null);assert.deepEqual(r.reasons,{'28':null});
 assert.equal(JSON.stringify(r).includes('PRIVATE_SECRET'),false);
 for(const ids of [['28','28'],['PRIVATE_SECRET'],Array(31).fill('28')]){
  assert.equal(projectInflation30({inflation30:{missingFactors:ids}}).missingFactors,null);
 }
});
test('W01 states leave ER1 and W05 output, ledger and operation verdict unchanged',()=>{
 const f=fixture();try{
  writeMonthlyFixture(f,{writerStatus:'VERIFIED_WITH_GAPS',ledgerStatus:'PARTIAL'});
  const filename=path.join(f.d,'pc-writer','local-writer-last-run.json');
  const base=JSON.parse(fs.readFileSync(filename,'utf8'));
  const without=inspectWriterPublicationEvidence(f.d);
  for(const inflation30 of [null,{}, {status:'READY',selectedMethodology:'CM_INFLATION_30_V2',
   selectedAsOfDate:'2027-04-01',missingFactors:[]},
   {status:'PARTIAL',missingFactors:['28']},{status:'CALCULATION_FAILED'}]){
   f.write('local-writer-last-run.json',{...base,inflation30});
   const withW01=inspectWriterPublicationEvidence(f.d);
   for(const key of ['status','code','writer','er1Future','ledger','w05Sidecars',
    'output','d1','localOutputVerified','globalLedgerVerified','providerCalls','d1Writes','operationalWrites'])
    assert.deepEqual(withW01[key],without[key],key);
  }
 }finally{f.close();}
});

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
  fetchFixed:async()=>f.body,localRead:async(root,day)=>{assert.equal(day,f.date);return f.local;},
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
  assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.publicPoint,null);assert.equal(reads,1);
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
