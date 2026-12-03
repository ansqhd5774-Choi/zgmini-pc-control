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
