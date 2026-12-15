import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
 validateQfrRequestEvent,parseQfrResultTxt,validateQfrPreflight,
 validateQfrAppend,validateQfrR3Readback,writeQfrCheckoutOutputs
} from './execute.mjs';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const PRODUCT='ansqhd5774-Choi/zgmini';
const SOURCE_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90';
const PRODUCT_SHA='de5bfda89812d1b75e9112c68e81d23dafa3d9d2';
const REQUEST_ID='8d22f7c0-7034-4ae4-a0ac-202612160001';
const env={
 GITHUB_REPOSITORY:CONTROL,GITHUB_REF:'refs/heads/main',
 GITHUB_WORKFLOW_REF:CONTROL+'/.github/workflows/qfr-r2-public-b-once.yml@refs/heads/main',
 GITHUB_RUN_ATTEMPT:'1'
};
function issueEvent(overrides={}){
 const body={
  schema:'ZGMINI_QFR_PUBLIC_R2_B_V1',requestId:REQUEST_ID,
  operation:'qfr-r2-sqlite-append-once',sourceRepository:PRODUCT,
  sourceSha:PRODUCT_SHA,expectedSourceSha256:SOURCE_SHA,
  confirmation:'QFR_R2_APPEND_TO_PC_SQLITE_ONLY'
 };
 return {
  action:'opened',
  repository:{id:1442936296,full_name:CONTROL,private:false,owner:{id:327938088,login:'ansqhd5774-Choi'}},
  sender:{id:327938088,login:'ansqhd5774-Choi'},
  issue:{number:78123,state:'open',title:'qfr-r2-public-sqlite-append-once',
   user:{id:327938088,login:'ansqhd5774-Choi'},pull_request:null,
   labels:[{name:'pc-writer-b-install'}],body:JSON.stringify({...body,...overrides})}
 };
}
const preflightRows={
 RESULT:'PASS_QFR_STORAGE_PREFLIGHT_NO_WRITE',MODE:'READ_ONLY_PREFLIGHT',
 SOURCE_SHA256:SOURCE_SHA,OBSERVED_THROUGH:'2026-Q3',
 SQLITE_COMMITTED:'NO',PRIOR_CENSUS_SNAPSHOTS:'1',PRIOR_CENSUS_CHUNKS:'1',
 D1_WRITES:'0',WEB_DEPLOYMENTS:'0',SCORE_WRITES:'0'
};
const applyRows={
 RESULT:'PASS_QFR_SQLITE_APPEND_READBACK',MODE:'MANUALLY_CONFIRMED_APPEND_ONLY',
 EXPECTED_SOURCE_SHA256:SOURCE_SHA,SOURCE_SHA256:SOURCE_SHA,
 OBSERVED_THROUGH:'2026-Q3',SQLITE_COMMITTED:'YES',
 RAW_ZIP_ARCHIVED_IN_EXISTING_SQLITE:'YES',
 PRIOR_CENSUS_SNAPSHOTS:'1',PRIOR_CENSUS_CHUNKS:'1',
 CHUNKS_INSERTED:'1',SNAPSHOTS_INSERTED:'1',
 D1_WRITES:'0',WEB_DEPLOYMENTS:'0',SCORE_WRITES:'0',
 SQLITE_DELETIONS_OR_REPLACEMENTS:'0',SCHEMA_MIGRATIONS:'0'
};
const history=[
 {period:'2025-Q3',afterTaxProfitMarginPct:12.207306261622787},
 {period:'2025-Q4',afterTaxProfitMarginPct:11.255141981958497},
 {period:'2026-Q1',afterTaxProfitMarginPct:13.847044432776318},
 {period:'2026-Q2',afterTaxProfitMarginPct:15.296910905034235},
 {period:'2026-Q3',afterTaxProfitMarginPct:18.8920731063226}
];
const r3Rows={
 RESULT:'PASS_QFR_STORED_READONLY_PREVIEW',MODE:'PC_SQLITE_READ_ONLY_STORED_SOURCE_ONLY',
 SOURCE_HTTP_REQUESTS:'0',PC_SQLITE_WRITES:'0',D1_WRITES:'0',
 SCORE_WRITES:'0',WEB_DEPLOYMENTS:'0',SOURCE_SHA256:SOURCE_SHA,
 OBSERVED_THROUGH:'2026-Q3',SNAPSHOT_SHA256:'c'.repeat(64),
 STORED_SNAPSHOTS_VERIFIED:'2',LATEST_QUARTER_VERSIONS:'1',
 SOURCE_STORED_AT:'1797355747057',SOURCE_RETRIEVED_AT:'2026-12-15T17:29:07.057Z',
 SOURCE_DATA_UPDATED_ON:'Monday, 07-Dec-26 09:05:06 EST',
 PREVIOUS_QUARTER_MARGIN_PCT:'15.296910905034235',
 MANUFACTURING_AFTER_TAX_MARGIN_PCT:'18.8920731063226',
 CHANGE_PERCENTAGE_POINTS:'3.595162201288364',HISTORY_JSON:JSON.stringify(history)
};

test('only the exact public Owner, Main workflow and pinned QFR append request is admitted',()=>{
 const request=validateQfrRequestEvent(issueEvent(),env);
 assert.equal(request.issueNumber,78123);
 assert.equal(request.sourceSha,PRODUCT_SHA);
 assert.equal(request.expectedSourceSha256,SOURCE_SHA);
 for(const event of [
  {...issueEvent(),sender:{id:1,login:'other'}},
  {...issueEvent(),repository:{...issueEvent().repository,private:true}},
  {...issueEvent(),issue:{...issueEvent().issue,user:{id:2,login:'other'}}},
  {...issueEvent(),issue:{...issueEvent().issue,labels:[]}},
  {...issueEvent(),issue:{...issueEvent().issue,title:'pc-writer-source-install'}},
  {...issueEvent(),action:'labeled'},
  issueEvent({sourceSha:'a'.repeat(40)}),
  issueEvent({expectedSourceSha256:'b'.repeat(64)}),
  issueEvent({sourceRepository:'attacker/repo'}),
  issueEvent({confirmation:'ALLOW_ANY_COMMAND'}),
  issueEvent({extra:'unrecognized'})
 ])assert.throws(()=>validateQfrRequestEvent(event,env));
 assert.throws(()=>validateQfrRequestEvent(issueEvent(),{...env,GITHUB_REF:'refs/heads/feature'}));
 assert.throws(()=>validateQfrRequestEvent(issueEvent(),{...env,GITHUB_RUN_ATTEMPT:'2'}));
 assert.throws(()=>validateQfrRequestEvent(issueEvent(),{...env,
  GITHUB_WORKFLOW_REF:CONTROL+'/.github/workflows/other.yml@refs/heads/main'}));
});

test('request validation writes only the fixed checkout SHA to the workflow output',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'qfr-public-b-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const out=path.join(dir,'github-output.txt');
 const request=writeQfrCheckoutOutputs(issueEvent(),{...env,GITHUB_OUTPUT:out});
 assert.equal(request.sourceSha,PRODUCT_SHA);
 assert.equal(fs.readFileSync(out,'utf8'),'sourceSha='+PRODUCT_SHA+'\nrequestId='+REQUEST_ID+'\n');
});

test('R2 read-only preflight requires original single snapshot and exact Q3 source',()=>{
 assert.equal(validateQfrPreflight(preflightRows),true);
 for(const bad of [
  {...preflightRows,SOURCE_SHA256:'d'.repeat(64)},
  {...preflightRows,OBSERVED_THROUGH:'2026-Q2'},
  {...preflightRows,PRIOR_CENSUS_SNAPSHOTS:'2'},
  {...preflightRows,SQLITE_COMMITTED:'YES'},
  {...preflightRows,D1_WRITES:'1'}
 ])assert.throws(()=>validateQfrPreflight(bad));
});

test('R2 append is accepted only for the exact current ZIP SHA and append-only one-chunk receipt',()=>{
 assert.equal(validateQfrAppend(applyRows),true);
 for(const bad of [
  {...applyRows,SOURCE_SHA256:'e'.repeat(64)},
  {...applyRows,EXPECTED_SOURCE_SHA256:'e'.repeat(64)},
  {...applyRows,SQLITE_COMMITTED:'NO'},
  {...applyRows,CHUNKS_INSERTED:'2'},
  {...applyRows,RAW_ZIP_ARCHIVED_IN_EXISTING_SQLITE:'NO'},
  {...applyRows,D1_WRITES:'1'},
  {...applyRows,SQLITE_DELETIONS_OR_REPLACEMENTS:'1'}
 ])assert.throws(()=>validateQfrAppend(bad));
});

test('R3 readback independently verifies the saved Q3 raw source and five quarter history',()=>{
 const result=validateQfrR3Readback(r3Rows);
 assert.equal(result.observedThrough,'2026-Q3');
 assert.equal(result.storedSnapshotsVerified,2);
 assert.equal(result.q2MarginPct,15.296910905034235);
 assert.equal(result.q3MarginPct,18.8920731063226);
 assert.equal(result.sourceSha256,SOURCE_SHA);
 for(const bad of [
  {...r3Rows,SOURCE_SHA256:'f'.repeat(64)},
  {...r3Rows,OBSERVED_THROUGH:'2026-Q2'},
  {...r3Rows,STORED_SNAPSHOTS_VERIFIED:'1'},
  {...r3Rows,D1_WRITES:'1'},
  {...r3Rows,PC_SQLITE_WRITES:'1'},
  {...r3Rows,HISTORY_JSON:'[]'},
  {...r3Rows,CHANGE_PERCENTAGE_POINTS:'0'}
 ])assert.throws(()=>validateQfrR3Readback(bad));
});

test('fixed log parser rejects duplicate fields and oversized evidence',()=>{
 assert.throws(()=>parseQfrResultTxt('RESULT=PASS\nRESULT=FAIL\n'));
 assert.throws(()=>parseQfrResultTxt('X='+('a'.repeat(33000))));
 assert.equal(parseQfrResultTxt('RESULT=PASS\nMODE=READ_ONLY\n').RESULT,'PASS');
});

test('public QFR B workflow is a single Owner-gated issue operation and does not alter existing B paths',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/qfr-r2-public-b-once.yml',import.meta.url),'utf8');
 for(const pin of [
  "github.event.repository.id == 1442936296","github.event.repository.owner.id == 327938088",
  'github.event.repository.private == false',"github.actor_id == 327938088",
  "github.event.sender.id == 327938088","github.event.issue.user.id == 327938088",
  "github.event.action == 'opened'","github.ref == 'refs/heads/main'",
  "github.run_attempt == 1","github.event.issue.pull_request == null",
  "github.event.issue.title == 'qfr-r2-public-sqlite-append-once'",
  "contains(github.event.issue.labels.*.name, 'pc-writer-b-install')",
  'zgmini-pc-control','zgmini-pc-control','qfr-r2-public-sqlite-one-at-a-time',
  'qfr-candidate','persist-credentials: false','--validate-request','issues: write','contents: read'
 ])assert.ok(workflow.includes(pin),pin);
 assert.match(workflow,/cancel-in-progress: false/);
 assert.doesNotMatch(workflow,/workflow_dispatch:|schedule:|pull_request:|pull_request_target:|^  push:/m);
 assert.equal((workflow.match(/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/g)||[]).length,1);
 const old=fs.readFileSync(new URL('../.github/workflows/pc-writer-b-source-once.yml',import.meta.url),'utf8');
 assert.match(old,/github\.event\.repository\.private == true/);
 const publication=fs.readFileSync(new URL('../.github/workflows/pc-publication-b.yml',import.meta.url),'utf8');
 assert.match(publication,/PROPOSAL ONLY/);
 assert.match(publication,/github\.event\.repository\.private == true/);
});

test('public executor pins exact product source and fixed R2/R3 programs without D1 or arbitrary commands',()=>{
 const source=fs.readFileSync(new URL('./execute.mjs',import.meta.url),'utf8');
 assert.match(source,/PRODUCT_SHA='de5bfda89812d1b75e9112c68e81d23dafa3d9d2'/);
 assert.match(source,/SOURCE_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90'/);
 assert.match(source,/EARNINGS_CENSUS_QFR_R2_SQLITE_APPEND\.mjs/);
 assert.match(source,/--confirm-census-qfr-sqlite-append/);
 assert.match(source,/--expected-source-sha256/);
 assert.match(source,/EARNINGS_CENSUS_QFR_R3_STORED_PREVIEW_READONLY\.mjs/);
 assert.match(source,/ZGMINI_PC_HOME:DB_ROOT/);
 assert.doesNotMatch(source,/wrangler deploy|CF_API_TOKEN|child_process.*shell:\s*true/);
 assert.doesNotMatch(source,/D1_QUERIES\s*:\s*[1-9]|D1_WRITES\s*:\s*[1-9]/);
});
