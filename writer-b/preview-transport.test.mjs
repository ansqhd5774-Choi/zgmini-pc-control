import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizePreviewRequest,REQUEST_SCHEMA} from './preview-entry.mjs';
import {sanitizePreview} from './preview-report.mjs';
const id='12c40a54-452a-42cd-a01e-2c1a27a46de3';
const chat='2a76ba55-0fbb-4ed7-a07e-e57bf42fe514';
const req={schema:REQUEST_SCHEMA,requestId:id,chatId:chat,
 operation:'pc-writer-insert-preview',
 previewSpecPath:'approvals/writer-previews/infl19-r2.json',
 previewSpecSha256:'a'.repeat(64)};
const event={repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control',private:true},
 sender:{login:'ansqhd5774-Choi'},issue:{number:645,user:{login:'ansqhd5774-Choi'},
  title:'pc-writer-insert-preview',labels:[{name:'pc-writer-insert-preview'}],
  body:JSON.stringify(req)}};
const env={GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',
 GITHUB_EVENT_NAME:'issues',GITHUB_EVENT_ACTION:'opened',
 GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_RUN_ATTEMPT:'1',GITHUB_SHA:'f'.repeat(40)};
test('exact owner-only, issue-opened and manifest-hash request',()=>{
 assert.deepEqual(authorizePreviewRequest(event,env),req);
 assert.throws(()=>authorizePreviewRequest(event,{...env,GITHUB_ACTOR:'outsider'}),
  /WRITER_B_PREVIEW_ISSUE_AUTH_STOP/);
 assert.throws(()=>authorizePreviewRequest({...event,issue:{...event.issue,
  labels:[]}},env),/WRITER_B_PREVIEW_ISSUE_AUTH_STOP/);
 assert.throws(()=>authorizePreviewRequest({...event,issue:{...event.issue,
  body:JSON.stringify({...req,previewSpecSha256:'weak'})}},env),
  /WRITER_B_PREVIEW_REQUEST_STOP/);
});
test('sanitized PASS requires complete read-only SHA evidence',()=>{
 const result={schema:'ZGMINI_WRITER_B_INSERT_PREVIEW_RESULT_V1',
  requestId:id,chatId:chat,issueNumber:645,status:'PASS_READONLY',
  code:'WRITER_B_INSERT_PREVIEW_VERIFIED',filePath:'scripts/pc-writer/run-local.mjs',
  baseHead:'f'.repeat(40),beforeSha256:'a'.repeat(64),
  afterSha256:'b'.repeat(64),taskXmlSha256:'c'.repeat(64),
  insertions:2,pcSourceWrites:0,taskWrites:0,dbWrites:0,d1Writes:0,
  providerCalls:0,untrustedToken:'DO_NOT_COPY'};
 const out=sanitizePreview(result,req,645);
 assert.equal(out.status,'PASS_READONLY');
 assert.equal(Object.hasOwn(out,'untrustedToken'),false);
 assert.equal(sanitizePreview({...result,pcSourceWrites:1},req,645).status,'BLOCKED');
 assert.equal(sanitizePreview({...result,afterSha256:null},req,645).status,'BLOCKED');
 const withDrain=sanitizePreview({...result,coreDrain:{status:'SNAPSHOT',enabled:true,
  state:4,instances:1,relatedProcesses:1,unknownProcessLines:0,
  cycleLockPresent:true,drainReadyIfDisabled:false}},req,645);
 assert.equal(withDrain.coreDrain.instances,1);
 assert.equal(Object.hasOwn(sanitizePreview({...result,
  coreDrain:{status:'SNAPSHOT',commandLine:'secret'}},req,645),'coreDrain'),false);
});

test('anchor failure diagnostics are private, bounded, and strictly validated',()=>{
 const base={schema:'ZGMINI_WRITER_B_INSERT_PREVIEW_RESULT_V1',
  requestId:id,chatId:chat,issueNumber:645,status:'BLOCKED',
  code:'WRITER_B_INSERT_ANCHOR_MATCH_STOP',
  beforeSha256:'a'.repeat(64),baseHead:'f'.repeat(40),
  filePath:'scripts/pc-writer/alpaca-incremental.mjs',
  anchorEvidence:[{index:0,exactCount:1,trimmedCount:1},
   {index:1,exactCount:0,trimmedCount:1}],
  pcSourceWrites:0,taskWrites:0,dbWrites:0,d1Writes:0,providerCalls:0,
  untrustedToken:'DO_NOT_COPY'};
 const safe=sanitizePreview(base,req,645);
 assert.equal(safe.status,'BLOCKED');
 assert.equal(safe.anchorEvidence[1].trimmedCount,1);
 assert.equal(Object.hasOwn(safe,'untrustedToken'),false);
 assert.equal(Object.hasOwn(sanitizePreview({...base,
  anchorEvidence:[{index:0,exactCount:999,trimmedCount:1}]},req,645),
  'anchorEvidence'),false);
 assert.equal(Object.hasOwn(sanitizePreview({...base,pcSourceWrites:1},req,645),
  'anchorEvidence'),false);
});

test('R54 report accepts the exact two shared modules and rejects nearby paths',()=>{
 const original={schema:'ZGMINI_WRITER_B_INSERT_PREVIEW_RESULT_V1',
  requestId:id,chatId:chat,issueNumber:645,status:'PASS_READONLY',
  code:'WRITER_B_INSERT_PREVIEW_VERIFIED',
  baseHead:'f'.repeat(40),beforeSha256:'a'.repeat(64),
  afterSha256:'b'.repeat(64),taskXmlSha256:'c'.repeat(64),
  insertions:2,pcSourceWrites:0,taskWrites:0,dbWrites:0,d1Writes:0,providerCalls:0};
 for(const filePath of [
  'lib/market-score/composite-model-r1.mjs',
  'worker/market-operational-store.mjs',
  'scripts/pc-writer/run-local.mjs',
 ]){
  assert.equal(sanitizePreview({...original,filePath},req,645).status,'PASS_READONLY',filePath);
  const failed={...original,filePath,status:'BLOCKED',code:'WRITER_B_INSERT_ANCHOR_MATCH_STOP',
   anchorEvidence:[{index:0,exactCount:0,trimmedCount:1}]};
  assert.equal(sanitizePreview(failed,req,645).anchorEvidence?.length,1,filePath);
 }
 for(const filePath of [
  'lib/market-score/domain-adapter-r1.mjs',
  'worker/market-score-r1.mjs',
  'lib/../worker/market-operational-store.mjs',
 ]){
  assert.equal(sanitizePreview({...original,filePath},req,645).status,'BLOCKED',filePath);
  const failed={...original,filePath,status:'BLOCKED',code:'WRITER_B_INSERT_ANCHOR_MATCH_STOP',
   anchorEvidence:[{index:0,exactCount:0,trimmedCount:1}]};
  assert.equal(Object.hasOwn(sanitizePreview(failed,req,645),'anchorEvidence'),false,filePath);
 }
});


test('generic Writer insert preview A checkout is Node24 with unchanged read-only Owner scope',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/pc-writer-insert-preview-once.yml',import.meta.url),'utf8');
 assert.equal((workflow.match(/actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/g)||[]).length,1);
 assert.doesNotMatch(workflow,/actions\/checkout@11d5960a326750d5838078e36cf38b85af677262/);
 for(const fixed of [
  'types: [opened]',
  "github.event.issue.title == 'pc-writer-insert-preview'",
  "contains(github.event.issue.labels.*.name, 'pc-writer-insert-preview')",
  "github.event.action == 'opened'",
  "github.actor == 'ansqhd5774-Choi'",
  "github.event.repository.owner.id == 327938088",
  "github.run_attempt == 1",
  'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
  'ref: ${{ github.sha }}',
  'path: writer-preview-control',
  'persist-credentials: false',
  'Inspect exact PC source without mutation',
  'Recover sanitized read-only JSON TXT'
 ])assert.ok(workflow.includes(fixed),'original Owner/read-only contract: '+fixed);
 assert.doesNotMatch(workflow,/workflow_dispatch:|pull_request:|schedule:/);
});
