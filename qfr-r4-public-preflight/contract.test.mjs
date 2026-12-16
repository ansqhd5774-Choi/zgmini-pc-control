import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
 validateQfrR4Request,parseQfrR4Text,validateQfrR4Preflight
} from './execute.mjs';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const PRODUCT='ansqhd5774-Choi/zgmini';
const REQUEST_ID='7f8478b4-a638-4d66-88f0-20261216a232';
const PRODUCT_SHA='de5bfda89812d1b75e9112c68e81d23dafa3d9d2';
const ZIP_SHA='b2cfcf3c75561c4df5aaf597aa5a3dd736734069fa08189bbf61d76c0ceb9a90';
const SNAPSHOT_SHA='310d555fbd43277cabcba993f69eacfe95829ff2ae30f9c1fe46f291f0a308ee';
const env={
 GITHUB_REPOSITORY:CONTROL,GITHUB_REF:'refs/heads/main',
 GITHUB_WORKFLOW_REF:CONTROL+'/.github/workflows/qfr-r4-public-preflight-once.yml@refs/heads/main',
 GITHUB_RUN_ATTEMPT:'1'
};
function makeEvent(overrides={}){
 const body={
  schema:'ZGMINI_QFR_R4_PREFLIGHT_V1',requestId:REQUEST_ID,
  operation:'qfr-r4-d1-readonly-preflight',sourceRepository:PRODUCT,
  sourceSha:PRODUCT_SHA,confirmation:'QFR_R4_PREFLIGHT_NO_D1_ACCESS'
 };
 return {action:'opened',
  repository:{id:1442936296,full_name:CONTROL,private:false,owner:{id:327938088,login:'ansqhd5774-Choi'}},
  sender:{id:327938088,login:'ansqhd5774-Choi'},
  issue:{number:78124,state:'open',title:'qfr-r4-public-d1-preflight-once',
   user:{id:327938088,login:'ansqhd5774-Choi'},pull_request:null,
   labels:[{name:'pc-writer-b-install'}],body:JSON.stringify({...body,...overrides})}
 };
}
const good={
 MODE:'READ_ONLY_PREFLIGHT',RESULT:'PASS_QFR_D1_PREFLIGHT_NO_REMOTE_ACCESS',
 SOURCE_GATES:'PASS',SOURCE_HTTP_REQUESTS:'0',PC_SQLITE_WRITES:'0',
 D1_QUERIES:'0',D1_WRITES:'0',EXISTING_BLS_D1_KEY_WRITES:'0',
 EXISTING_BEA_D1_KEY_WRITES:'0',E1_R4_SCORE_WRITES:'0',
 SCHEDULER_CHANGED:'NO',WORKER_DEPLOYED:'NO',PUBLIC_GET_VERIFIED:'NO',
 CONFIG_WRITES:'0',CONFIG_SOURCE_MATCH:'YES',
 PUBLISHER_SHA:'a'.repeat(40),OPERATIONAL_SHA:'b'.repeat(40),
 RAW_ZIP_SHA256:ZIP_SHA,SOURCE_VERSION:SNAPSHOT_SHA,
 SOURCE_STORED_AT:'1797362659837',PROJECTION_SHA256:'c'.repeat(64),
 SOURCE_FRESHNESS:'FRESH',OBSERVED_THROUGH:'2026-Q3',
 STORED_SNAPSHOTS_VERIFIED:'2',ROW_COUNT:'1',
 MANUFACTURING_AFTER_TAX_MARGIN_PCT:'18.8920731063226'
};
test('only exact Owner Main issue, product commit, request UUID and no-D1 operation is admitted',()=>{
 const r=validateQfrR4Request(makeEvent(),env);
 assert.equal(r.issueNumber,78124);assert.equal(r.sourceSha,PRODUCT_SHA);
 assert.equal(r.expectedZipSha256,ZIP_SHA);
 for(const e of [
  {...makeEvent(),action:'labeled'},
  {...makeEvent(),sender:{id:5,login:'other'}},
  {...makeEvent(),repository:{...makeEvent().repository,private:true}},
  {...makeEvent(),issue:{...makeEvent().issue,user:{id:5,login:'other'}}},
  {...makeEvent(),issue:{...makeEvent().issue,title:'pc-publication'}},
  {...makeEvent(),issue:{...makeEvent().issue,labels:[]}},
  makeEvent({sourceSha:'e'.repeat(40)}),
  makeEvent({sourceRepository:'attacker/repo'}),
  makeEvent({confirmation:'ALLOW_D1_WRITE'}),
  makeEvent({extra:'unexpected'})
 ])assert.throws(()=>validateQfrR4Request(e,env));
 assert.throws(()=>validateQfrR4Request(makeEvent(),{...env,GITHUB_RUN_ATTEMPT:'2'}));
 assert.throws(()=>validateQfrR4Request(makeEvent(),{...env,GITHUB_REF:'refs/heads/topic'}));
 assert.throws(()=>validateQfrR4Request(makeEvent(),{...env,
  GITHUB_WORKFLOW_REF:CONTROL+'/.github/workflows/pc-publication-b.yml@refs/heads/main'}));
});
test('R4 read-only preflight verifies exact Q3 ZIP, stored snapshot, dual-source and zero-write receipt',()=>{
 const v=validateQfrR4Preflight(good,{zipSha256:ZIP_SHA,snapshotSha256:SNAPSHOT_SHA,sourceStoredAt:1797362659837});
 assert.equal(v.observedThrough,'2026-Q3');
 assert.equal(v.marginPct,18.8920731063226);
 assert.equal(v.publisherSha,'a'.repeat(40));assert.equal(v.operationalSha,'b'.repeat(40));
 assert.equal(v.sourceVersion,SNAPSHOT_SHA);assert.equal(v.sourceStoredAt,1797362659837);
});
test('R4 preflight rejects wrong source, stale data, any remote access or adjacent mutations',()=>{
 for(const bad of [
  {...good,RAW_ZIP_SHA256:'d'.repeat(64)},
  {...good,SOURCE_VERSION:'d'.repeat(64)},
  {...good,SOURCE_STORED_AT:'1797362659838'},
  {...good,SOURCE_FRESHNESS:'STALE'},
  {...good,OBSERVED_THROUGH:'2026-Q2'},
  {...good,D1_QUERIES:'1'},
  {...good,D1_WRITES:'1'},
  {...good,PC_SQLITE_WRITES:'1'},
  {...good,SOURCE_HTTP_REQUESTS:'1'},
  {...good,E1_R4_SCORE_WRITES:'1'},
  {...good,WORKER_DEPLOYED:'YES'},
  {...good,CONFIG_SOURCE_MATCH:'NO'},
  {...good,RESULT:'PASS_QFR_D1_EXACT_READBACK'}
 ])assert.throws(()=>validateQfrR4Preflight(bad,{zipSha256:ZIP_SHA,snapshotSha256:SNAPSHOT_SHA,sourceStoredAt:1797362659837}));
});
test('bounded result parser rejects duplicate keys and oversized evidence',()=>{
 assert.throws(()=>parseQfrR4Text('RESULT=PASS\nRESULT=FAIL\n'));
 assert.throws(()=>parseQfrR4Text('X='+('x'.repeat(33000))));
 assert.equal(parseQfrR4Text('RESULT=PASS\nMODE=READ_ONLY\n').RESULT,'PASS');
});
test('R4 executor is fixed to one QFR dry-run and cannot call the D1 apply path',()=>{
 const source=fs.readFileSync(new URL('./execute.mjs',import.meta.url),'utf8');
 const workflow=fs.readFileSync(new URL('../.github/workflows/qfr-r4-public-preflight-once.yml',import.meta.url),'utf8');
 const sourceCheckout=workflow.slice(workflow.indexOf('Checkout exact approved QFR product Main source'));
 assert.ok(sourceCheckout.includes('fetch-depth: 0'));
 assert.ok(!sourceCheckout.includes('fetch-depth: 1'));
 assert.match(source,/PRODUCT_SHA='de5bfda89812d1b75e9112c68e81d23dafa3d9d2'/);
 assert.match(source,/function requestShaForPublisher\(scriptDir\)/);
 assert.match(source,/ZGMINI_PUBLICATION_APPROVED_PUBLISHER_SHA:requestShaForPublisher\(scriptDir\)/);
 assert.match(source,/EARNINGS_CENSUS_QFR_R4_D1_ONCE\.mjs/);
 assert.match(source,/\,\s*'--dry-run'\]/);
 assert.doesNotMatch(source,/--apply|confirm-census-qfr-d1-write|client\(/);
});
