import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateQfrR2Issue,summarizeQfrR2Outcome} from './qfr-r2-sqlite-once.mjs';

const control='ansqhd5774-Choi/zgmini-pc-control';
const product='ansqhd5774-Choi/zgmini';
const sourceSha='05f71e125904e10d9e35663d56f108c1ff98f83b';
const expectedSha='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90';
function event(overrides={}){
 const body={schema:'ZGMINI_QFR_R2_APPEND_ONCE_V1',
  requestId:'qfr-r2-20261216-q3-refresh',sourceRepository:product,
  sourceSha,expectedSourceSha256:expectedSha};
 return {action:'opened',repository:{full_name:control,private:true},
  sender:{login:'ansqhd5774-Choi'},
  issue:{number:77001,title:'qfr-r2-sqlite-append-once',state:'open',
   user:{login:'ansqhd5774-Choi'},labels:[{name:'pc-writer-b-install'}],
   body:JSON.stringify({...body,...overrides})}};
}
function passFixture(overrides={}){
 const preflight={exitCode:0,rows:{
  RESULT:'PASS_QFR_STORAGE_PREFLIGHT_NO_WRITE',MODE:'READ_ONLY_PREFLIGHT',
  SOURCE_SHA256:expectedSha,OBSERVED_THROUGH:'2026-Q3',SQLITE_COMMITTED:'NO',
  PRIOR_CENSUS_SNAPSHOTS:'1',PRIOR_CENSUS_CHUNKS:'1'
 }};
 const apply={exitCode:0,rows:{
  RESULT:'PASS_QFR_SQLITE_APPEND_READBACK',MODE:'MANUALLY_CONFIRMED_APPEND_ONLY',
  EXPECTED_SOURCE_SHA256:expectedSha,SOURCE_SHA256:expectedSha,OBSERVED_THROUGH:'2026-Q3',
  SQLITE_COMMITTED:'YES',RAW_ZIP_ARCHIVED_IN_EXISTING_SQLITE:'YES',
  CHUNKS_INSERTED:'1',SNAPSHOTS_INSERTED:'1'
 }};
 const preview={exitCode:0,rows:{
  RESULT:'PASS_QFR_STORED_READONLY_PREVIEW',MODE:'PC_SQLITE_READ_ONLY_STORED_SOURCE_ONLY',
  SOURCE_HTTP_REQUESTS:'0',D1_WRITES:'0',SCORE_WRITES:'0',WEB_DEPLOYMENTS:'0',
  SOURCE_SHA256:expectedSha,OBSERVED_THROUGH:'2026-Q3',
  SOURCE_RETRIEVED_AT:'2026-12-15T17:29:07.057Z',SOURCE_STORED_AT:'1797355747057',
  SNAPSHOT_SHA256:'c'.repeat(64),MANUFACTURING_AFTER_TAX_MARGIN_PCT:'18.8920731063226',
  PREVIOUS_QUARTER_MARGIN_PCT:'15.296910905034235',
  CHANGE_PERCENTAGE_POINTS:'3.595162201288364',STORED_SNAPSHOTS_VERIFIED:'2'
 }};
 return {preflight,apply,preview,...overrides};
}

test('only the exact owner one-shot QFR R2 request and fixed source pins are admitted',()=>{
 const good=validateQfrR2Issue(event());
 assert.equal(good.issueNumber,77001);
 assert.equal(good.sourceSha,sourceSha);
 assert.equal(good.expectedSourceSha256,expectedSha);
 for(const bad of [
  event({sourceSha:'a'.repeat(40)}),
  event({expectedSourceSha256:'b'.repeat(64)}),
  event({sourceRepository:'attacker/repo'}),
  event({unexpected:'value'}),
  {...event(),sender:{login:'attacker'}},
  {...event(),issue:{...event().issue,labels:[]}},
  {...event(),repository:{full_name:control,private:false}}
 ])assert.throws(()=>validateQfrR2Issue(bad));
});

test('exact R2 append and R3 readback produce a PASS only for the pinned Q3 source',()=>{
 const result=summarizeQfrR2Outcome({...passFixture(),expectedSha256:expectedSha});
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'QFR_R2_APPENDED_AND_R3_VERIFIED');
 assert.equal(result.priorSnapshots,1);
 assert.equal(result.priorChunks,1);
 assert.equal(result.chunksInserted,1);
 assert.equal(result.snapshotsInserted,1);
 assert.equal(result.readback.observedThrough,'2026-Q3');
 assert.equal(result.readback.marginPct,18.8920731063226);
 assert.equal(result.readback.previousQuarterMarginPct,15.296910905034235);
 assert.equal(result.d1Writes,0);
 assert.equal(result.scoreWrites,0);
 assert.equal(result.taskChanges,0);
 assert.equal(result.pageChanges,0);
});

test('wrong source or failed preflight never reaches append success',()=>{
 const f=passFixture();
 f.preflight.rows.SOURCE_SHA256='d'.repeat(64);
 const result=summarizeQfrR2Outcome({...f,expectedSha256:expectedSha});
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.sqliteCommitted,'NO');
});

test('apply uncertainty is never described as committed or retried',()=>{
 const f=passFixture();
 f.apply.rows={RESULT:'FAIL_NO_COMMIT',MODE:'MANUALLY_CONFIRMED_APPEND_ONLY',
  SQLITE_COMMITTED:'NO',ERROR:'QFR_SOURCE_CHANGED_SINCE_PREFLIGHT_NO_WRITE'};
 const result=summarizeQfrR2Outcome({...f,expectedSha256:expectedSha});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'QFR_R2_APPLY_OUTCOME_NOT_VERIFIED');
});

test('workflow uses the existing serialized Windows Writer B lane and exact candidate checkout',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/pc-writer-b-source-once.yml',import.meta.url),'utf8');
 for(const text of [
  "github.event.issue.title == 'qfr-r2-sqlite-append-once'",
  "contains(github.event.issue.labels.*.name, 'pc-writer-b-install')",
  'zgmini-writer-source-b-one-at-a-time',
  "ref: ${{ steps.qfrr2request.outputs.sourceSha }}",
  'qfr-r2-candidate',
  '--validate-request',
  'qfr-r2-sqlite-once-report.mjs'
 ])assert.ok(workflow.includes(text),text);
 assert.match(workflow,/run_attempt == 1/);
 assert.doesNotMatch(workflow,/schedule:/);
});

test('executor is a fixed source-pinned R2/R3 path, not arbitrary shell or D1 publisher',()=>{
 const source=fs.readFileSync(new URL('./qfr-r2-sqlite-once.mjs',import.meta.url),'utf8');
 assert.match(source,/PRODUCT_SHA='05f71e125904e10d9e35663d56f108c1ff98f83b'/);
 assert.match(source,/SOURCE_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90'/);
 assert.match(source,/--confirm-census-qfr-sqlite-append/);
 assert.match(source,/--expected-source-sha256/);
 assert.match(source,/EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY.mjs/);
 assert.doesNotMatch(source,/from ['\"]\.\/d1|client\(|credential\(|wrangler deploy|schtasks/i);
});
