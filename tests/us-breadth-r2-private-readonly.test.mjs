import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspectUsBreadthR2PrivateReadonly} from '../controller/us-breadth-r2-private-readonly.mjs';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zg-r2-readonly-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const base=path.join(root,'pc-writer','marketparquet-paid');
 fs.mkdirSync(base,{recursive:true});
 return {root,base};
}
function saveReceipt(base,type,date,{valid=true}={}){
 const dir=path.join(base,type);fs.mkdirSync(dir,{recursive:true});
 const bytes=Buffer.from('PAR1xxPAR1');
 const stem=path.join(dir,date+'.parquet');
 const receipt={schema:'ZGMINI_MP_PAID_FILE_V1',plan:valid?'full':'free',
  assetType:type,date,bytes:bytes.length,rows:2,
  priceMode:'SPLIT_ADJUSTED_DAILY_CLOSE',rawPublished:false,
  sha256:hash(bytes),projectionSha256:'a'.repeat(64)};
 fs.writeFileSync(stem,bytes);
 fs.writeFileSync(stem+'.rows.json','{"rows":[]}');
 fs.writeFileSync(stem+'.json',JSON.stringify(receipt));
}
function savePrivate(base,record,{corrupt=false}={}){
 const dir=path.join(base,'derived','us-breadth-r2');
 fs.mkdirSync(dir,{recursive:true});
 const content=Buffer.from(JSON.stringify(record)+'\n');
 const name=record.lastDate+'-'+hash(content)+'.json';
 fs.writeFileSync(path.join(dir,name),corrupt?Buffer.concat([content,Buffer.from('x')]):content);
}
test('missing paid source remains state unknown with zero operations',()=>{
 const r=inspectUsBreadthR2PrivateReadonly(os.tmpdir()+'/zg-r2-absent-source-xyz');
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.providerCalls,0);assert.equal(r.d1Writes,0);
 assert.equal(r.sqliteOpened,false);
});
test('fixed stock and ETF receipt inventory and immutable private hash without source leak',t=>{
 const {root,base}=fixture(t);
 saveReceipt(base,'stock_daily','2026-11-24');
 saveReceipt(base,'stock_daily','2026-11-25');
 saveReceipt(base,'etf_daily','2026-11-25');
 const privateRecord={schema:'ZGMINI_US_PAID_BREADTH_R2_PRIVATE_V1',
  source:'MARKETPARQUET_PAID_SPLIT_ADJUSTED_DAILY',
  priceMode:'SPLIT_ADJUSTED_DAILY_CLOSE',phase:'CONFIRMED',
  publicationAllowed:false,sourceLatestProviderDateVerified:false,
  firstDate:'2026-11-25',lastDate:'2026-11-25',comparedSessions:1,
  fullYearHistory:false,points:[{date:'2026-11-25',
   risingPct:50,unchangedPct:20,fallingPct:30}],
  sourceReceipts:[{date:'2026-11-24',sha256:'a'.repeat(64),projectionSha256:'b'.repeat(64)},
   {date:'2026-11-25',sha256:'c'.repeat(64),projectionSha256:'d'.repeat(64)}],
  credential:'NOT_FOR_PUBLIC'};
 savePrivate(base,privateRecord);
 const r=inspectUsBreadthR2PrivateReadonly(root);
 assert.equal(r.status,'PASS');
 assert.equal(r.stockDaily.receiptDates,2);
 assert.equal(r.stockDaily.latest251FirstDate,'2026-11-24');
 assert.equal(r.stockDaily.selectedMetadataValid,2);
 assert.equal(r.stockDaily.selectedRawFilesPresent,2);
 assert.equal(r.etfDaily.receiptDates,1);
 assert.equal(r.stockDaily.sourceShaReadbackVerified,false);
 assert.equal(r.stockDaily.calendarContinuityVerified,false);
 assert.equal(r.privateOutput.state,'PRIVATE_FILE_SHA_READBACK_VERIFIED');
 assert.equal(r.privateOutput.comparedSessions,1);
 assert.equal(r.privateOutput.publicD1Verified,false);
 assert.doesNotMatch(JSON.stringify(r),/NOT_FOR_PUBLIC|credential|marketparquet-paid/);
 assert.equal(r.providerCalls,0);assert.equal(r.operationalWrites,0);
});
test('corrupt private output cannot be represented as verified',t=>{
 const {root,base}=fixture(t);
 savePrivate(base,{schema:'ZGMINI_US_PAID_BREADTH_R2_PRIVATE_V1',
  firstDate:'2026-11-25',lastDate:'2026-11-25',comparedSessions:1,
  fullYearHistory:false,points:[{date:'2026-11-25'}],
  sourceReceipts:[{},{}]},{corrupt:true});
 const r=inspectUsBreadthR2PrivateReadonly(root);
 assert.equal(r.status,'PASS');
 assert.equal(r.privateOutput.state,'OUTPUT_SHA_MISMATCH');
});
test('invalid paid receipt is counted and no file presence claims source hashes',t=>{
 const {root,base}=fixture(t);
 saveReceipt(base,'stock_daily','2026-11-25',{valid:false});
 const r=inspectUsBreadthR2PrivateReadonly(root);
 assert.equal(r.stockDaily.selectedMetadataValid,0);
 assert.equal(r.stockDaily.selectedInvalidOrMissing,1);
 assert.equal(r.stockDaily.fullHistoryVerified,false);
 assert.equal(r.stockDaily.sourceShaReadbackVerified,false);
});
test('empty but present paid storage does not imply missing provider access',t=>{
 const {root}=fixture(t);
 const r=inspectUsBreadthR2PrivateReadonly(root);
 assert.equal(r.status,'PASS');
 assert.equal(r.stockDaily.state,'DIRECTORY_UNAVAILABLE');
 assert.equal(r.privateOutput.state,'DIRECTORY_UNAVAILABLE');
});

test('two different immutable outputs for one date are not arbitrarily selected',t=>{
 const {root,base}=fixture(t);
 const record={schema:'ZGMINI_US_PAID_BREADTH_R2_PRIVATE_V1',
  firstDate:'2026-11-25',lastDate:'2026-11-25',comparedSessions:1,
  fullYearHistory:false,points:[{date:'2026-11-25',risingPct:51}],
  sourceReceipts:[{},{}]};
 savePrivate(base,record);
 savePrivate(base,{...record,points:[{date:'2026-11-25',risingPct:52}]});
 const r=inspectUsBreadthR2PrivateReadonly(root);
 assert.equal(r.privateOutput.state,'PRIVATE_SAME_DATE_AMBIGUOUS');
 assert.equal(r.privateOutput.fileSha256,null);
});

test('existing core-status reader returns fixed Nasdaq outcome without changing stock verdict',t=>{
 const {root,base}=fixture(t),source='a'.repeat(40);
 fs.writeFileSync(path.join(base,'nasdaq-last-run.json'),JSON.stringify({
  schema:'ZGMINI_NASDAQ_ETF_LAST_RUN_V1',at:'2026-12-03T04:55:00.000Z',source,
  backfill:{status:'BUDGET_EXHAUSTED',downloaded:0,missing:720},
  calculation:{status:'ETF_FG_INPUTS_INCOMPLETE',reason:'INPUTS_MISSING',
   missingDates:720,ready:0,d1Writes:0,missingSymbols:{QQQ:720},secret:'NEVER_RETURN_RAW'}
 }));
 const r=inspectUsBreadthR2PrivateReadonly(root,{approvedSourceSha:source});
 assert.equal(r.status,'PASS');
 assert.equal(r.nasdaqLastRun.state,'RECORDED_SOURCE_MATCHED');
 assert.equal(r.nasdaqLastRun.backfill.missing,720);
 assert.equal(r.nasdaqLastRun.calculation.missingDates,720);
 assert.equal(r.nasdaqLastRun.livePublicationVerified,false);
 assert.doesNotMatch(JSON.stringify(r.nasdaqLastRun),/NEVER_RETURN_RAW|missingSymbols|QQQ/);
 assert.equal(r.operationalWrites,0);
});
test('missing or mismatched Nasdaq checkpoint does not gate other work or claim live publication',t=>{
 const {root,base}=fixture(t);
 assert.equal(inspectUsBreadthR2PrivateReadonly(root).nasdaqLastRun.state,'CHECKPOINT_UNAVAILABLE');
 fs.writeFileSync(path.join(base,'nasdaq-last-run.json'),JSON.stringify({
  schema:'ZGMINI_NASDAQ_ETF_LAST_RUN_V1',at:'2026-12-03T04:55:00.000Z',source:'b'.repeat(40),
  backfill:{status:'PRIVATE_SECRET_CODE',code:'PRIVATE_TOKEN',downloaded:41},
  calculation:{status:'ETF_FG_D1_CAS_READBACK_VERIFIED',points:250,d1Writes:1,score:55}
 }));
 const r=inspectUsBreadthR2PrivateReadonly(root,{approvedSourceSha:'a'.repeat(40)});
 assert.equal(r.status,'PASS');
 assert.equal(r.nasdaqLastRun.sourceMatchesApproved,false);
 assert.equal(r.nasdaqLastRun.backfill.status,null);
 assert.equal(r.nasdaqLastRun.backfill.code,null);
 assert.equal(r.nasdaqLastRun.backfill.downloaded,null);
 assert.equal(r.nasdaqLastRun.livePublicationVerified,false);
 assert.equal(r.nasdaqLastRun.calculation.score,undefined);
});

function saveDowFixture(base,{status='ETF_FG_D1_CAS_READBACK_VERIFIED',corrupt=false,invalid=false,source='a'.repeat(40)}={}){
 const dates=Array.from({length:753},(_,i)=>new Date(Date.UTC(2024,0,1+i)).toISOString().slice(0,10));
 const record={market:'dow',revision:'DOW_ETF_FG_R1',status:'CANDIDATE',source:'MARKETPARQUET_PAID',
  priceMode:'SPLIT_ADJUSTED_DAILY_CLOSE',publicationAllowed:false,required:753,ready:250,providerCalls:0,d1Writes:0,
  symbols:['DIA','EDOW','DJD','IEF'],missingSymbols:{DIA:0,EDOW:0,DJD:0,IEF:invalid?1:0},
  firstInputDate:dates[0],lastInputDate:dates.at(-1),sourceReceipts:dates.map(date=>({date,sha256:'a'.repeat(64)})),
  points:dates.slice(-250).map(date=>({date,score:24.2})),secret:'DO_NOT_RETURN'};
 const bytes=Buffer.from(JSON.stringify(record)+'\n'),fingerprint=hash(bytes);
 fs.mkdirSync(path.join(base,'derived'),{recursive:true});
 fs.writeFileSync(path.join(base,'derived','dow-etf-r1-'+fingerprint+'.json'),corrupt?Buffer.concat([bytes,Buffer.from('x')]):bytes);
 fs.writeFileSync(path.join(base,'dow-last-run.json'),JSON.stringify({schema:'ZGMINI_DOW_ETF_LAST_RUN_V1',
  source,at:'2026-12-04T00:00:00.000Z',calculation:{status,observationDate:dates.at(-1),points:250,
  d1Writes:status==='ETF_FG_D1_CAS_READBACK_VERIFIED'?1:0,providerCalls:0,
  ...(status==='ETF_FG_D1_CAS_READBACK_VERIFIED'?{sourceFileSha256:fingerprint}:{}),score:24.2}}));
 fs.writeFileSync(path.join(base,'..','local-cycle-last-run.json'),JSON.stringify({at:'2026-12-04T00:01:00.000Z',
  dow:{nonBlocking:true,status,d1Writes:1},credential:'DO_NOT_RETURN'}));
 return fingerprint;
}
test('Dow fixed checkpoint binds immutable file and recorded CAS without claiming raw or live verification',t=>{
 const {root,base}=fixture(t),fingerprint=saveDowFixture(base);
 const r=inspectUsBreadthR2PrivateReadonly(root,{approvedSourceSha:'a'.repeat(40)});
 assert.equal(r.dowLastRun.storedCasReadbackRecorded,true);
 assert.equal(r.dowLastRun.derived.receiptCount,753);
 assert.equal(r.dowLastRun.derived.points,250);
 assert.equal(r.dowLastRun.derived.rawSourceReadbackVerified,false);
 assert.equal(r.dowLastRun.derived.calendarContinuityVerified,false);
 assert.equal(r.dowLastRun.livePublicationVerified,false);
 assert.equal(r.dowCoreOutcome.calculation.status,'ETF_FG_D1_CAS_READBACK_VERIFIED');
 assert.equal(r.dowCoreOutcome.sameRunVerified,false);
 assert.ok(!JSON.stringify(r.dowLastRun).includes(fingerprint));
 assert.doesNotMatch(JSON.stringify([r.dowLastRun,r.dowCoreOutcome]),/DO_NOT_RETURN|credential|sourceFileSha256|"score"/);
 assert.equal(r.operationalWrites,0);assert.equal(r.providerCalls,0);assert.equal(r.d1Writes,0);
});
test('Dow corrupt or invalid output, drift, and preserved-date runs do not prove initial publication',t=>{
 for(const [opts,approved,state] of [
  [{corrupt:true},'a'.repeat(40),'OUTPUT_SHA_MISMATCH'],
  [{invalid:true},'a'.repeat(40),'OUTPUT_CONTRACT_UNVERIFIED'],
  [{},'b'.repeat(40),'PRIVATE_FILE_SHA_READBACK_VERIFIED'],
  [{status:'ETF_FG_EXISTING_DATE_PRESERVED'},'a'.repeat(40),'NOT_BOUND']
 ]){
  const {root,base}=fixture(t);saveDowFixture(base,opts);
  const r=inspectUsBreadthR2PrivateReadonly(root,{approvedSourceSha:approved});
  assert.equal(r.status,'PASS');assert.equal(r.dowLastRun.derived.state,state);
  assert.equal(r.dowLastRun.storedCasReadbackRecorded,false);
  assert.equal(r.nasdaqLastRun.state,'CHECKPOINT_UNAVAILABLE');
 }
});
