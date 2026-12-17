import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {CAPACITY_SQL,PAGE_SQL} from '../controller/cnn-archive-parity-readonly.mjs';
import {verifyArchiveFromFile} from '../controller/cnn-archive-sqlite-readonly.mjs';

const row=(day,stamp=100,score=20)=>({snapshot_key:day,stored_at:stamp,body:JSON.stringify({version:'CNN_OBSERVED_ARCHIVE_R1',date:day,observations:[{observedAt:day+'T00:00:00.000Z',score}]})});
const rows=Array.from({length:6},(_,i)=>row('2026-12-'+String(i+10)));
function temp(t){
 const dir=mkdtempSync(join(tmpdir(),'cnn-2060-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 return join(dir,'archive.sqlite');
}
function seed(path,wal=false){
 const db=new DatabaseSync(path);
 try{
  if(wal)db.exec('PRAGMA journal_mode=WAL');
  db.exec('CREATE TABLE public_feed_snapshots_v1(kind TEXT,feed_key TEXT,snapshot_key TEXT,body TEXT,stored_at INTEGER,PRIMARY KEY(kind,feed_key,snapshot_key))');
  const put=db.prepare('INSERT INTO public_feed_snapshots_v1 VALUES(?,?,?,?,?)');
  for(const r of rows)put.run('output','fear-greed-observed',r.snapshot_key,r.body,r.stored_at);
  put.run('output','other-feed','2026-12-09','{}',100);
 }finally{db.close();}
}
function mockD1(remote=rows,{capacity,onPage}={}){
 const calls=[];
 const d1Client={query:async(core,sql,args)=>{
  assert.equal(core,'fixture');calls.push(sql);
  if(sql===CAPACITY_SQL){
   assert.deepEqual(args,[]);
   const sizes=remote.map(r=>Buffer.byteLength(r.body));
   return {results:[capacity??{row_count:remote.length,total_bytes:sizes.reduce((a,b)=>a+b,0),max_bytes:Math.max(0,...sizes)}]};
  }
  assert.equal(sql,PAGE_SQL);
  const [cursor,size]=args;
  assert.equal(size,5);
  if(onPage)onPage();
  return {results:remote.filter(r=>r.snapshot_key>cursor).slice(0,size)};
 }};
 return {d1Client,calls};
}

test('2060 file adapter matches complete multipage archive without modifying database',async t=>{
 const sqlitePath=temp(t);seed(sqlitePath);
 const before=readFileSync(sqlitePath);
 const {d1Client,calls}=mockD1();
 const result=await verifyArchiveFromFile({sqlitePath,d1Client,core:'fixture'});
 assert.equal(result.status,'PASS');
 assert.deepEqual(result.counts,{matched:6,backlog:0,newer:0,mismatch:0,remoteOnly:0});
 assert.equal(result.localSnapshot,'SINGLE_READ_TRANSACTION');
 assert.equal(result.remoteSnapshot,'NON_ATOMIC');
 assert.equal(result.localCapacity.rowCount,6);
 assert.equal(result.remoteCapacity.rowCount,6);
 assert.equal(result.d1Writes,0);
 assert.equal(result.operationalWrites,0);
 assert.deepEqual(calls,[CAPACITY_SQL,PAGE_SQL,PAGE_SQL,PAGE_SQL,PAGE_SQL]);
 assert.deepEqual(readFileSync(sqlitePath),before);
});

test('2060 missing database returns UNKNOWN and is not created',async t=>{
 const sqlitePath=temp(t);
 const {d1Client,calls}=mockD1();
 assert.equal((await verifyArchiveFromFile({sqlitePath,d1Client,core:'fixture'})).status,'UNKNOWN');
 assert.equal(existsSync(sqlitePath),false);
 assert.equal(calls.length,0);
});

test('2060 file adapter preserves remote newer classification and local bytes',async t=>{
 const sqlitePath=temp(t);seed(sqlitePath);
 const before=readFileSync(sqlitePath);
 const {d1Client}=mockD1([row(rows[0].snapshot_key,101),...rows.slice(1)]);
 const result=await verifyArchiveFromFile({sqlitePath,d1Client,core:'fixture'});
 assert.equal(result.status,'RECONCILE_REQUIRED');
 assert.equal(result.counts.newer,1);
 assert.deepEqual(readFileSync(sqlitePath),before);
});

test('2060 file adapter stops at capacity limit before page reads',async t=>{
 const sqlitePath=temp(t);seed(sqlitePath);
 const before=readFileSync(sqlitePath);
 const {d1Client,calls}=mockD1(rows,{capacity:{row_count:500,total_bytes:1000,max_bytes:100}});
 const result=await verifyArchiveFromFile({sqlitePath,d1Client,core:'fixture'});
 assert.equal(result.status,'LIMIT_EXCEEDED');
 assert.deepEqual(calls,[CAPACITY_SQL]);
 assert.deepEqual(readFileSync(sqlitePath),before);
});

test('2060 file adapter fails closed during D1 read and returns no private error',async t=>{
 const sqlitePath=temp(t);seed(sqlitePath);
 const before=readFileSync(sqlitePath);
 const {d1Client}=mockD1(rows,{onPage:()=>{throw Error('synthetic private failure');}});
 const result=await verifyArchiveFromFile({sqlitePath,d1Client,core:'fixture'});
 assert.equal(result.status,'UNKNOWN');
 assert.equal(JSON.stringify(result).includes('synthetic private failure'),false);
 assert.deepEqual(readFileSync(sqlitePath),before);
});

test('2060 local SQLite transaction pins both scans during concurrent fixture WAL write',async t=>{
 const sqlitePath=temp(t);seed(sqlitePath,true);
 const writer=new DatabaseSync(sqlitePath);
 try{
  let updated=false;
  const {d1Client}=mockD1(rows,{onPage:()=>{
   if(updated)return;
   updated=true;
   writer.prepare("UPDATE public_feed_snapshots_v1 SET stored_at=101 WHERE kind='output' AND feed_key='fear-greed-observed' AND snapshot_key=?").run(rows[0].snapshot_key);
  }});
  const result=await verifyArchiveFromFile({sqlitePath,d1Client,core:'fixture'});
  assert.equal(updated,true);
  assert.equal(result.status,'PASS');
  assert.equal(result.counts.matched,6);
  assert.equal(writer.prepare("SELECT stored_at FROM public_feed_snapshots_v1 WHERE feed_key='fear-greed-observed' AND snapshot_key=?").get(rows[0].snapshot_key).stored_at,101);
  const fresh=await verifyArchiveFromFile({sqlitePath,d1Client:mockD1().d1Client,core:'fixture'});
  assert.equal(fresh.status,'BACKLOG');
 }finally{writer.close();}
});

import {mapCnnArchiveResult} from '../controller/cnn-public-d1-api-readback-readonly.mjs';
import {publicTechnicalCode} from '../controller/core-source-context.mjs';
for(const [raw,status] of Object.entries({PASS:'PASS',MISMATCH:'FAIL',INVALID:'FAIL',BACKLOG:'STATE_UNKNOWN',RECONCILE_REQUIRED:'STATE_UNKNOWN',REMOTE_ONLY:'STATE_UNKNOWN',PENDING:'STATE_UNKNOWN',LIMIT_EXCEEDED:'BLOCKED',UNKNOWN:'STATE_UNKNOWN'})){
 test('archive result public technical code '+raw,()=>{
  const result=mapCnnArchiveResult({status:raw});
  assert.equal(result.status,status);assert.equal(result.code,'CNN_ARCHIVE_PARITY_'+raw);assert.equal(publicTechnicalCode(result.code),result.code);assert.equal(result.operationalWrites,0);
 });
}

import {validateRequest,publicPcReportProjection} from '../controller/common.mjs';
import {readFileSync as readPolicyFile} from 'node:fs';
test('archive operation fixed request contract rejects extra SQL and unapproved operation',()=>{
 const policy=JSON.parse(readPolicyFile(new URL('../config/operations.json',import.meta.url),'utf8'));
 const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-2060-archive-test',chatId:'test2060',operation:'cnn-archive-parity-readonly',sourceRepository:policy.sourceRepository,sourceBranch:'main',sourceSha:'a'.repeat(40)};
 assert.deepEqual(validateRequest(request,policy),request);
 assert.throws(()=>validateRequest({...request,sql:'DELETE FROM x'},policy));
 assert.throws(()=>validateRequest({...request,operation:'cnn-archive-unapproved'},policy));
});
test('archive public receipt retains all nine standard verdict codes',()=>{
 for(const raw of ['PASS','MISMATCH','INVALID','BACKLOG','RECONCILE_REQUIRED','REMOTE_ONLY','PENDING','LIMIT_EXCEEDED','UNKNOWN']){
  const result=mapCnnArchiveResult({status:raw});
  const receipt=publicPcReportProjection({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-1',requestId:'pc-2060-archive-test',operation:'cnn-archive-parity-readonly',seat:1,status:result.status,code:result.code,result});
  assert.equal(receipt.status,result.status);assert.equal(receipt.code,result.code);
 }
});

import {inspect as inspectArchiveSamples} from '../controller/cnn-archive-parity-readonly.mjs';
for(const [side,attempt,phase] of [['local',1,'LOCAL_FIRST_SCAN'],['remote',1,'REMOTE_FIRST_SCAN'],['local',2,'LOCAL_SECOND_SCAN'],['remote',2,'REMOTE_SECOND_SCAN']]){
 test('archive failure phase '+phase,async()=>{
  const calls={local:0,remote:0};
  const read=key=>async()=>{if(++calls[key]===attempt&&key===side)throw Error('private fixture failure');return rows;};
  const result=mapCnnArchiveResult(await inspectArchiveSamples(read('local'),read('remote')));
  assert.equal(result.diagnostic.phase,phase);assert.equal(result.diagnostic.code,'CNN_ARCHIVE_READ_FAILED');
  const receipt=publicPcReportProjection({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-1',requestId:'pc-2060-archive-test',operation:'cnn-archive-parity-readonly',seat:1,status:result.status,code:result.code,result});
  assert.equal(receipt.result.diagnostic.phase,phase);assert.equal(receipt.result.diagnostic.code,'CNN_ARCHIVE_READ_FAILED');assert.equal(JSON.stringify(receipt).includes('private fixture failure'),false);
 });
}
test('archive changed sample returns explicit phase',async()=>{
 let n=0;const result=await inspectArchiveSamples(async()=>rows,async()=>++n===1?rows:[row(rows[0].snapshot_key,101),...rows.slice(1)]);
 assert.equal(result.status,'UNKNOWN');assert.equal(result.diagnostic.phase,'SAMPLE_CHANGED');
});

import {archiveFileIdentity} from '../controller/cnn-archive-sqlite-readonly.mjs';
import {mkdirSync,symlinkSync} from 'node:fs';
import {dirname} from 'node:path';
test('archive path identity rejects outside root before D1 access',async t=>{
 const sqlitePath=temp(t);seed(sqlitePath);const root=join(dirname(sqlitePath),'approved');mkdirSync(root);
 const {d1Client,calls}=mockD1();const result=await verifyArchiveFromFile({sqlitePath,verifiedRoot:root,d1Client,core:'fixture'});
 assert.equal(result.status,'UNKNOWN');assert.equal(result.diagnostic.phase,'SQLITE_PATH_CHECK');assert.equal(calls.length,0);
});
test('archive path identity accepts fixed regular file and rejects relative path',t=>{
 const sqlitePath=temp(t);seed(sqlitePath);assert.ok(archiveFileIdentity(sqlitePath,dirname(sqlitePath)).ino>0n);
 assert.throws(()=>archiveFileIdentity('core.sqlite',dirname(sqlitePath)));
});
test('archive path identity rejects symbolic link',t=>{
 const sqlitePath=temp(t);seed(sqlitePath);const link=join(dirname(sqlitePath),'link.sqlite');
 try{symlinkSync(sqlitePath,link,'file');}catch(e){if(e.code==='EPERM'||e.code==='EACCES'){t.skip('symlink privilege unavailable');return;}throw e;}
 assert.throws(()=>archiveFileIdentity(link,dirname(sqlitePath)));
});
