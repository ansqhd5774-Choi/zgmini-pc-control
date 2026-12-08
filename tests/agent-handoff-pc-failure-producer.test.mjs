import test from 'node:test';
import assert from 'node:assert/strict';
import {assertJobQueueMapping} from './helpers/workflow-job-fields.mjs';
import {readFileSync} from 'node:fs';
import {assertCompletedPcJobEvent, findOriginalIssueNumber, processCompletedPcJob,
  scopedSeatRead,scopedSeatProof,completeHandoffPages,
  conditionalHandoffPageReader,resolveTargetedReceipt,createRunScopedHandoffInventory} from '../agent-handoff/pc-failure-producer.mjs';

const repo = 'ansqhd5774-Choi/zgmini-pc-control';
const source=readFileSync(new URL('../agent-handoff/pc-failure-producer.mjs',import.meta.url),'utf8');
const runId = 42423158559;
const attempt = 1;
const owner = 'ansqhd5774-Choi';
const bot = 'github-actions[bot]';
const request = () => ({schema: 'ZGMINI_PC_JOB_V1', requestId: 'pc-abcd1234-1234',
  chatId: 'chat-1234', operation: 'core-status',
  sourceRepository: 'ansqhd5774-Choi/zgmini', sourceBranch: 'main', sourceSha: 'a'.repeat(40)});
const issue = () => ({repository: repo, number: 1009, user: {login: owner},
  labels: [{name: 'pc-job'}], body: JSON.stringify(request())});
const event = () => ({action: 'completed',
  repository: {full_name: repo, private: true,id:1442936296,owner:{id:327938088}},
  workflow_run: {name: 'ZGMINI PC Job',workflow_id:404502862,event: 'issues',
    actor: {login: owner,id:327938088},head_branch:'main',
    head_sha:'a'.repeat(40),head_repository: {full_name: repo,id:1442936296,owner:{id:327938088}},
    id: runId, run_attempt: attempt,created_at: '2026-11-08T22:00:00Z'}});
const report = (status = 'FAIL') => ({schema: 'ZGMINI_PC_RESULT_V1',
  jobId: `run-${runId}-${attempt}-seat-4`, requestId: request().requestId,
  chatId: request().chatId, seat: 4, controlRepository: repo,
  controlSourceSha: 'b'.repeat(40), sourceRepository: request().sourceRepository,
  sourceBranch: request().sourceBranch, requestedSourceSha: request().sourceSha,
  operation: request().operation, status, code: 'CONTROLLER_IMPORT_FAILED',
  lastPass: 'SOURCE_CHECKED', firstFail: 'RUNTIME_IMPORT', finishedAt: '2026-11-08T23:00:00Z'});
const comments = () => [{user: {login: bot}, body: `<!-- zgmini-pc-result:${runId}:${attempt}:4 -->\nverified`,
  issue_url: `https://api.github.com/repos/${repo}/issues/1009`}];
const textReport = r => Object.entries(r).map(([key, value]) => `${key}=${value}`).join('\r\n') + '\r\n';
const fixture = (status = 'FAIL') => {
  const issues = [];
  let posts = 0;
  let routeCalls = 0;
  const io = {
    readReport: async p => p.endsWith('seat-4.json') ? report(status) : null,
    readReportText: async p => p.endsWith('seat-4.txt') ? textReport(report(status)) : null,
    readComments: async () => comments(),
    readIssue: async n => n === 1009 ? issue() : issues.find(x => x.number === n),
    listHandoffs: async () => ({repository: repo, complete: true, issues: structuredClone(issues)}),
    routeHandoff: async () => ({state: ++routeCalls === 1 ? 'ROUTE_RECORDED' : 'ROUTE_REUSED'}),
    createHandoff: async candidate => {
      posts++;
      const item = {repository: repo, number: 2003, body: candidate.body,
        user: {login: bot}, labels: [{name: 'agent-handoff'}]};
      issues.push(item);
      return item;
    }
  };
  return {io, issues, get posts() { return posts; }, get routeCalls() {return routeCalls;}};
};

const targetedArgs=()=>({requestId:request().requestId,runId,attempt,seat:4});
const scopedSearch=items=>async id=>{
  assert.equal(id,request().requestId);
  return {total_count:items.length,incomplete_results:false,items};
};

test('targeted old-Run receipt uses exact owner request identity and bot marker',async()=>{
  let reads=0;
  const found=await resolveTargetedReceipt(targetedArgs(),{
    searchIssues:scopedSearch([issue()]),
    readIssueComments:async number=>{
      reads++;assert.equal(number,1009);return comments();
    }
  });
  assert.equal(found,1009);assert.equal(reads,1);
  const noBot=comments();noBot[0].user.login=owner;
  assert.equal(await resolveTargetedReceipt(targetedArgs(),{
    searchIssues:scopedSearch([issue()]),
    readIssueComments:async()=>noBot
  }),null);
  assert.equal(await resolveTargetedReceipt(targetedArgs(),{
    searchIssues:scopedSearch([{...issue(),user:{login:'other'}}]),
    readIssueComments:async()=>{throw Error('UNEXPECTED_READ');}
  }),null);
});

test('targeted receipt rejects incomplete search, ambiguous owner and duplicate bot receipt',async()=>{
  const args=targetedArgs();
  await assert.rejects(resolveTargetedReceipt(args,{
    searchIssues:async()=>({total_count:1,incomplete_results:true,items:[issue()]}),
    readIssueComments:async()=>comments()
  }),/TARGETED_SEARCH_INCOMPLETE/);
  await assert.rejects(resolveTargetedReceipt(args,{
    searchIssues:scopedSearch([issue(),{...issue(),number:1010}]),
    readIssueComments:async()=>comments()
  }),/TARGETED_ORIGINAL_ISSUE_AMBIGUOUS/);
  await assert.rejects(resolveTargetedReceipt(args,{
    searchIssues:scopedSearch([issue()]),
    readIssueComments:async()=>[...comments(),...comments()]
  }),/DUPLICATE_RECEIPTS/);
  await assert.rejects(resolveTargetedReceipt({...args,requestId:'unauthorized token!'},{
    searchIssues:scopedSearch([issue()]),readIssueComments:async()=>comments()
  }),/TARGETED_RECEIPT_INPUT_INVALID/);
});

test('old Run global comment limit falls back to verified targeted receipt, no duplicate route',async()=>{
  const f=fixture();let searches=0,reads=0;
  f.io.readComments=async()=>{
    throw Error('PC_HANDOFF_PRODUCER_COMMENT_INVENTORY_LIMIT');
  };
  f.io.readTargetedReceipt=async args=>{
    searches++;
    return resolveTargetedReceipt(args,{
      searchIssues:scopedSearch([issue()]),
      readIssueComments:async number=>{
        reads++;assert.equal(number,1009);return comments();
      }
    });
  };
  const first=await processCompletedPcJob(event(),f.io);
  assert.equal(first.state,'SCAN_COMPLETED');
  assert.equal(first.newIssues,1);assert.equal(first.missingReceipts,0);
  assert.equal(searches,1);assert.equal(reads,1);
  assert.equal(f.posts,1);
  const repeated=await processCompletedPcJob(event(),f.io);
  assert.equal(repeated.newIssues,0);assert.equal(repeated.reusedIssues,1);
  assert.equal(f.posts,1);
});

test('old Run with unverified targeted receipt fails closed before writing',async()=>{
  const f=fixture();
  f.io.readComments=async()=>{
    throw Error('PC_HANDOFF_PRODUCER_COMMENT_INVENTORY_LIMIT');
  };
  f.io.readTargetedReceipt=()=>resolveTargetedReceipt(targetedArgs(),{
    searchIssues:async()=>({incomplete_results:true,total_count:1,items:[issue()]}),
    readIssueComments:async()=>comments()
  });
  await assert.rejects(processCompletedPcJob(event(),f.io),/TARGETED_SEARCH_INCOMPLETE/);
  assert.equal(f.posts,0);
});

test('completed six-seat run emits exactly one sanitized handoff for one confirmed FAIL', async () => {
  const f = fixture();
  const result = await processCompletedPcJob(event(), f.io);
  assert.equal(result.state, 'SCAN_COMPLETED');
  assert.equal(result.reportsObserved, 1);
  assert.equal(result.confirmedFailures, 1);
  assert.equal(result.newIssues, 1);
  assert.equal(result.routesRecorded, 1);
  assert.equal(f.routeCalls, 1);
  assert.equal(result.pcOperationalWrites, 0);
  assert.equal(result.automaticPcRetries, 0);
  assert.equal(f.posts, 1);
  assert.equal(f.issues.length, 1);
  assert.doesNotMatch(f.issues[0].body, /GITHUB_TOKEN|rawPayload|password/);
  const repeated = await processCompletedPcJob(event(), f.io);
  assert.equal(repeated.reusedIssues, 1);
  assert.equal(repeated.routesReused, 1);
  assert.equal(f.routeCalls, 2);
  assert.equal(repeated.newIssues, 0);
  assert.equal(f.posts, 1);
});

test('closed PC failure Incident deduplicates without resurrecting a route',async()=>{
  const f=fixture();
  await processCompletedPcJob(event(),f.io);
  f.issues[0].state='closed';
  const again=await processCompletedPcJob(event(),f.io);
  assert.equal(again.reusedIssues,1);
  assert.equal(again.newIssues,0);
  assert.equal(again.routesReused,0);
  assert.equal(again.routesRecorded,0);
  assert.equal(f.posts,1);
  assert.equal(f.routeCalls,1);
  assert.equal(f.issues[0].state,'closed');
});

test('PC failure without the immutable TXT pair stays pending and never posts', async () => {
  const f = fixture();
  f.io.readReportText = async () => null;
  const outcome = await processCompletedPcJob(event(), f.io);
  assert.equal(outcome.state, 'PARTIAL_FAILURE_EVIDENCE_PENDING');
  assert.equal(outcome.failureProofPending, 1);
  assert.equal(outcome.confirmedFailures, 0);
  assert.equal(f.posts, 0);
  assert.equal(f.routeCalls, 0);
});

test('PC failure without a configured TXT reader stops before posting', async () => {
  const f = fixture();
  delete f.io.readReportText;
  await assert.rejects(processCompletedPcJob(event(), f.io), /FAILURE_TEXT_READER_MISSING/);
  assert.equal(f.posts, 0);
});

test('mismatched and duplicate TXT failure fields stop before incident creation', async () => {
  for (const modify of [
    txt => txt.replace('status=FAIL', 'status=PASS'),
    txt => txt.replace('requestId=' + request().requestId, 'requestId=pc-other-id'),
    txt => txt.replace('firstFail=RUNTIME_IMPORT', 'firstFail=OTHER'),
    txt => txt + 'code=CONTROLLER_IMPORT_FAILED\r\n'
  ]) {
    const f = fixture();
    f.io.readReportText = async () => modify(textReport(report()));
    const out=await processCompletedPcJob(event(),f.io);
    assert.equal(out.state,'PARTIAL_SEAT_PROOF_UNVERIFIED');
    assert.deepEqual(out.seatProofProblems,[{seat:4,phase:'FAILURE_RESULT_PAIR',
      reason:'SEAT_PROOF_UNVERIFIED'}]);
    assert.equal(f.posts, 0);
    assert.equal(f.routeCalls, 0);
  }
});

test('RUNTIME_FAILED with a verified JSON/TXT pair routes once', async () => {
  const f = fixture('RUNTIME_FAILED');
  const outcome = await processCompletedPcJob(event(), f.io);
  assert.equal(outcome.newIssues, 1);
  assert.equal(outcome.routesRecorded, 1);
  assert.equal(outcome.failureProofPending, 0);
});

test('STATE_UNKNOWN, BLOCKED and PASS are non-eligible and never generate Issues', async () => {
  for (const state of ['STATE_UNKNOWN', 'BLOCKED', 'PASS']) {
    const f = fixture(state);
    const outcome = await processCompletedPcJob(event(), f.io);
    assert.equal(outcome.confirmedFailures, 0);
    assert.equal(outcome.newIssues, 0);
    assert.equal(f.posts, 0);
  }
});

test('deliberate failure-proof and timeout-proof FAIL reports do not stop intake', async () => {
  for (const operation of ['failure-proof', 'timeout-proof']) {
    const f = fixture();
    f.io.readReport = async p => p.endsWith('seat-4.json') ?
      {...report('FAIL'), operation} : null;
    const originalReadIssue = f.io.readIssue;
    f.io.readIssue = async n => n === 1009 ?
      {...issue(), body: JSON.stringify({...request(), operation})} : originalReadIssue(n);
    const outcome = await processCompletedPcJob(event(), f.io);
    assert.equal(outcome.state, 'SCAN_COMPLETED');
    assert.equal(outcome.confirmedFailures, 0);
    assert.equal(outcome.newIssues, 0);
    assert.equal(f.posts, 0);
  }
});

test('a fixture-labelled result cannot hide a genuine owner operation mismatch', async () => {
  for (const operation of ['failure-proof', 'timeout-proof']) {
    const f = fixture();
    f.io.readReport = async p => p.endsWith('seat-4.json') ?
      {...report('FAIL'), operation} : null;
    const out=await processCompletedPcJob(event(),f.io);
    assert.equal(out.state,'PARTIAL_SEAT_PROOF_UNVERIFIED');
    assert.equal(out.seatProofUnverified,1);
    assert.equal(f.posts, 0);
  }
});

test('a completed pc-job without a published JSON is unknown, not successful intake', async () => {
  const f = fixture(); f.io.readReport = async () => null;
  const outcome = await processCompletedPcJob(event(), f.io);
  assert.equal(outcome.state, 'NO_PUBLISHED_RESULTS');
  assert.equal(outcome.reportsObserved, 0);
  assert.equal(outcome.newIssues, 0);
  assert.equal(f.posts, 0);
});

test('cancelled parent PC run without report is review-only, not a second failed intake', async () => {
  const f = fixture(); f.io.readReport = async () => null;
  const cancelled = event(); cancelled.workflow_run.conclusion = 'cancelled';
  const result = await processCompletedPcJob(cancelled, f.io);
  assert.equal(result.state, 'UPSTREAM_CANCELLED_NO_REPORT');
  assert.equal(result.requiresOwnerReview, true);
  assert.equal(result.pcRuntimeVerified, false);
  assert.equal(result.reportsObserved, 0);
  assert.equal(result.confirmedFailures, 0);
  assert.equal(result.newIssues, 0);
  assert.equal(f.posts, 0);
  assert.equal(f.routeCalls, 0);
});

test('cancelled PC run with published failure proof is not falsely suppressed', async () => {
  const f = fixture();
  const cancelled = event(); cancelled.workflow_run.conclusion = 'cancelled';
  const result = await processCompletedPcJob(cancelled, f.io);
  assert.equal(result.confirmedFailures, 1);
  assert.equal(result.newIssues, 1);
  assert.equal(result.state, 'SCAN_COMPLETED');
});

test('missing bot receipt remains pending without speculative issue creation', async () => {
  const f = fixture(); f.io.readComments = async () => [];
  const outcome = await processCompletedPcJob(event(), f.io);
  assert.equal(outcome.state, 'PARTIAL_RECEIPT_PENDING');
  assert.equal(outcome.missingReceipts, 1);
  assert.equal(f.posts, 0);
});

test('Public Owner completed PC Job event is accepted only with exact immutable provenance IDs',()=>{
  const publicEvent=event();
  publicEvent.repository.private=false;
  assert.deepEqual(assertCompletedPcJobEvent(publicEvent),
    {runId,attempt,since:'2026-11-08T22:00:00Z'});
  const badCases=[
    e=>e.repository.id=99,
    e=>e.repository.owner.id=99,
    e=>e.workflow_run.actor.id=99,
    e=>e.workflow_run.head_repository.id=99,
    e=>e.workflow_run.head_repository.owner.id=99,
    e=>e.workflow_run.workflow_id=99,
    e=>e.workflow_run.head_branch='feature',
    e=>e.workflow_run.head_sha='bad'
  ];
  for(const mutate of badCases){
    const bad=structuredClone(publicEvent);mutate(bad);
    assert.throws(()=>assertCompletedPcJobEvent(bad),/EVENT_NOT_ALLOWED/);
  }
});
test('Public PC failure intake Jobs retain numeric Owner and source-run provenance gates',()=>{
  const yaml=readFileSync(new URL('../.github/workflows/agent-handoff-pc-failure-intake.yml',import.meta.url),'utf8');
  const lines=yaml.split(/\r?\n/),blocks={};let active=false,current=null;
  for(const line of lines){
    if(line==='jobs:'){active=true;continue;}
    if(active&&/^\S/.test(line)&&line.trim())break;
    const job=line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
    if(job){current=job[1];blocks[current]=[line];continue;}
    if(active&&current)blocks[current].push(line);
  }
  const required=[
    "github.event.repository.id == 1442936296",
    "github.event.repository.owner.id == 327938088",
    "github.event.workflow_run.workflow_id == 404502862",
    "github.event.workflow_run.actor.id == 327938088",
    "github.event.workflow_run.head_repository.id == 1442936296",
    "github.event.workflow_run.head_repository.owner.id == 327938088",
    "github.event.workflow_run.head_branch == 'main'"
  ];
  for(const name of ['enqueue-confirmed-failures','verify-and-select-after-failure-intake','authenticated-readonly-board-after-selection']){
    assert.ok(blocks[name],name);
    const block=blocks[name].join('\n');
    for(const gate of required)assert.ok(block.includes(gate),name+': '+gate);
  }
  for(const gate of ['run?.workflow_id === 404502862','run?.actor?.id === 327938088',
    'run?.head_repository?.id === 1442936296','run?.head_repository?.owner?.id === 327938088',
    "run?.head_branch === 'main'"])
    assert.ok(source.includes(gate),'internal PC producer must independently require '+gate);
});

test('event identity and receipt origin spoofing stop', async () => {
  for (const modify of [
    e => { e.workflow_run.actor.login = 'attacker'; },
    e => { e.workflow_run.name = 'other'; },
    e => { e.repository.private = false; e.workflow_run.actor.id = 99; },
    e => { e.workflow_run.head_repository.full_name = 'other/repo'; }
  ]) {
    const candidate = event(); modify(candidate);
    assert.throws(() => assertCompletedPcJobEvent(candidate), /EVENT_NOT_ALLOWED/);
  }
  assert.equal(findOriginalIssueNumber(comments(), {runId, attempt, seat: 4}), 1009);
  const forged = comments(); forged[0].user.login = owner;
  assert.equal(findOriginalIssueNumber(forged, {runId, attempt, seat: 4}), null);
  assert.throws(() => findOriginalIssueNumber([...comments(), ...comments()],
    {runId, attempt, seat: 4}), /DUPLICATE_RECEIPTS/);
});

test('report/source/provenance drift stops before posting', async () => {
  const f = fixture();
  f.io.readReport = async p => p.endsWith('seat-4.json') ?
    {...report(), sourceBranch: 'unapproved'} : null;
  const out=await processCompletedPcJob(event(),f.io);
  assert.equal(out.state,'PARTIAL_SEAT_PROOF_UNVERIFIED');
  assert.equal(out.seatProofUnverified,1);
  assert.equal(f.posts, 0);
});

test('lost POST response reconciles existing issue and never blindly posts twice', async () => {
  const f = fixture();
  const create = f.io.createHandoff;
  f.io.createHandoff = async candidate => { await create(candidate); throw new Error('response lost'); };
  const outcome = await processCompletedPcJob(event(), f.io);
  assert.equal(outcome.reusedIssues, 1);
  assert.equal(outcome.routesRecorded, 1);
  assert.equal(outcome.newIssues, 0);
  assert.equal(f.posts, 1);
});

test('failed readback stops instead of claiming enqueue success', async () => {
  const f = fixture();
  const read = f.io.readIssue;
  f.io.readIssue = async n => n === 2003 ? {...await read(n), body: '{}'} : read(n);
  await assert.rejects(processCompletedPcJob(event(), f.io), /CREATE_READBACK_STOP/);
  assert.equal(f.posts, 1);
});

test('the new workflow remains opt-in, single-writer and self-hosted', () => {
  const yaml = readFileSync(new URL('../.github/workflows/agent-handoff-pc-failure-intake.yml',
    import.meta.url), 'utf8').replace(/\r\n/g,'\n');
  assert.match(yaml, /workflow_run:\s*\n\s*workflows: \[ZGMINI PC Job\]/);
  assert.match(yaml, /types: \[completed\]/);
  assert.match(yaml, /vars\.ZGMINI_PC_HANDOFF_INTAKE_ENABLED == 'true'/);
  assert.match(yaml, /github\.event\.workflow_run\.conclusion != 'skipped'/);
  assert.doesNotMatch(yaml, /if: >-\s*\n\s*false &&/);
  // The shared writer lane must be entered only after the job is admitted.
  // Upstream runs rejected by if must not queue behind a real writer.
  assert.equal(yaml.includes('\nconcurrency:\n'),false,
    'skipped workflow events must not acquire a global lane');
  assertJobQueueMapping(yaml,'enqueue-confirmed-failures','agent-handoff-pc-failure-intake');
  assert.equal((yaml.match(/^      group: agent-handoff-pc-failure-intake$/gm)||[]).length,1);
  assert.match(yaml, /group: agent-handoff-pc-failure-intake/);
  assert.match(yaml, /queue: max/);
  assert.match(yaml, /cancel-in-progress: false/);
  assert.match(yaml, /runs-on: \[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06\]/);
  // A workflow_run replay must not execute the original trigger SHA.
  assert.match(yaml, /- uses: actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1\s*\n\s*with:\s*\n(?:\s*#[^\n]*\n)*\s*ref: main\s*\n\s*persist-credentials: false/);

  assert.match(yaml, /run: node agent-handoff\/pc-failure-producer\.mjs/);
  assert.match(yaml, /uses: actions\/setup-node@a0853c24544627f65ddf259abe73b1d18a591444/);
  assert.doesNotMatch(yaml, /runs-on: ubuntu-latest|E:\\\\ZGmini\\\\runtime\\\\node\.exe/);
});

test('missing route handler or failed route readback stops completion after intake', async () => {
  const missing = fixture(); delete missing.io.routeHandoff;
  await assert.rejects(processCompletedPcJob(event(), missing.io), /ROUTE_NOT_CONFIGURED/);
  assert.equal(missing.posts, 1);
  const fail = fixture();
  fail.io.routeHandoff = async () => { throw new Error('HANDOFF_BOT_DIRECT_ROUTE_COMMENT_READBACK_STOP'); };
  await assert.rejects(processCompletedPcJob(event(), fail.io), /COMMENT_READBACK_STOP/);
  assert.equal(fail.posts, 1);
});

test('transient JSON GET on Seat 2 does not block verified Seat 4 failure',async()=>{
  const f=fixture(),original=f.io.readReport;
  f.io.readReport=async p=>{
    if(p.endsWith('seat-2.json'))
      throw Error('PC_HANDOFF_PRODUCER_GITHUB_HTTP_503');
    return original(p);
  };
  const output=await processCompletedPcJob(event(),f.io);
  assert.equal(output.state,'PARTIAL_SEAT_READ_PENDING');
  assert.equal(output.seatReadPending,1);
  assert.deepEqual(output.seatReadProblems,[{seat:2,phase:'RESULT_JSON',
    reason:'TRANSIENT_GITHUB_READ_UNAVAILABLE'}]);
  assert.equal(output.newIssues,1);
  assert.equal(output.routesRecorded,1);
  assert.equal(f.posts,1);
  assert.equal(output.pcOperationalWrites,0);
  assert.equal(output.automaticPcRetries,0);
});

test('transient origin Issue or TXT GET defers only affected Seat',async()=>{
  for(const phase of ['ORIGIN_ISSUE','RESULT_TXT']){
    const f=fixture();
    if(phase==='ORIGIN_ISSUE'){
      const original=f.io.readIssue;
      f.io.readIssue=async n=>{
        if(n===1009)throw Error('PC_HANDOFF_PRODUCER_GITHUB_HTTP_502');
        return original(n);
      };
    }else{
      f.io.readReportText=async()=>{const e=Error('network timeout');e.name='TimeoutError';throw e;};
    }
    const out=await processCompletedPcJob(event(),f.io);
    assert.equal(out.state,'PARTIAL_SEAT_READ_PENDING');
    assert.equal(out.seatReadPending,1);
    assert.equal(out.seatReadProblems[0].phase,phase);
    assert.equal(out.newIssues,0);
    assert.equal(f.posts,0);
  }
});

test('temporary failure reading all JSON reports never becomes NO_PUBLISHED_RESULTS',async()=>{
  const f=fixture();
  f.io.readReport=async()=>{throw Error('PC_HANDOFF_PRODUCER_GITHUB_HTTP_503');};
  const out=await processCompletedPcJob(event(),f.io);
  assert.equal(out.reportsObserved,0);
  assert.equal(out.state,'PARTIAL_SEAT_READ_PENDING');
  assert.equal(out.seatReadPending,6);
  assert.equal(out.newIssues,0);
});

test('global auth, malformed proof and write failures remain strict hard stops',async()=>{
  const f=fixture();
  f.io.readReport=async()=>{throw Error('PC_HANDOFF_PRODUCER_GITHUB_HTTP_403');};
  await assert.rejects(processCompletedPcJob(event(),f.io),/GITHUB_HTTP_403/);
  const invalid=fixture();
  invalid.io.readReport=async()=>{throw SyntaxError('invalid JSON evidence');};
  await assert.rejects(processCompletedPcJob(event(),invalid.io),/invalid JSON evidence/);
  const callbacks=[];
  await assert.rejects(()=>scopedSeatRead(4,'ORIGIN_ISSUE',async()=>{
    throw Error('PC_HANDOFF_PRODUCER_GITHUB_HTTP_401');
  },x=>callbacks.push(x)),/GITHUB_HTTP_401/);
  assert.deepEqual(callbacks,[]);
  const write=fixture();
  write.io.createHandoff=async()=>{throw Error('write outcome unknown');};
  await assert.rejects(processCompletedPcJob(event(),write.io),/POST_OUTCOME_UNKNOWN/);
});

test('raw network failures are sanitized and untrusted request errors are not suppressed',async()=>{
  const observed=[];
  const e=new TypeError('fetch failed: sensitive input');
  const out=await scopedSeatRead(2,'RESULT_JSON',async()=>{throw e;},x=>observed.push(x));
  assert.deepEqual(out,{ready:false});
  assert.deepEqual(observed,[{seat:2,phase:'RESULT_JSON',
    reason:'TRANSIENT_GITHUB_READ_UNAVAILABLE'}]);
  assert.equal(JSON.stringify(observed).includes('sensitive input'),false);
  await assert.rejects(()=>scopedSeatRead(2,'RESULT_JSON',async()=>{
    throw Error('PC_HANDOFF_PRODUCER_GITHUB_HTTP_400');
  },()=>{}),/GITHUB_HTTP_400/);
  await assert.rejects(()=>scopedSeatRead(2,'RESULT_JSON',async()=>{
    throw new TypeError('Cannot read properties of undefined');
  },()=>{}),/Cannot read properties/);
});

test('transient shared receipt inventory failure on Seat 2 does not block Seat 4',async()=>{
  const f=fixture(),original=f.io.readReport,originalRead=f.io.readComments;
  f.io.readReport=async p=>p.endsWith('seat-2.json')
    ? {...report(),seat:2,jobId:`run-${runId}-1-seat-2`}
    : original(p);
  let calls=0;
  f.io.readComments=async since=>{
    calls++;
    if(calls===1)throw Error('PC_HANDOFF_PRODUCER_GITHUB_HTTP_503');
    return originalRead(since);
  };
  const out=await processCompletedPcJob(event(),f.io);
  assert.equal(out.seatReadPending,1);
  assert.deepEqual(out.seatReadProblems,[{seat:2,phase:'RECEIPT_INVENTORY',
    reason:'TRANSIENT_GITHUB_READ_UNAVAILABLE'}]);
  assert.equal(out.newIssues,1);
  assert.equal(out.routesRecorded,1);
  assert.equal(out.state,'PARTIAL_SEAT_READ_PENDING');
  assert.equal(calls,2);
  assert.equal(f.posts,1);
});

test('incomplete shared receipt inventory is never treated as an empty list',async()=>{
  const f=fixture();
  f.io.readComments=async()=>Array.from({length:501},()=>comments()[0]);
  await assert.rejects(processCompletedPcJob(event(),f.io),/COMMENT_INVENTORY_INCOMPLETE/);
  assert.equal(f.posts,0);
});

test('corrupt Seat 2 proof cannot block independently authenticated Seat 4',async()=>{
  const f=fixture();
  const original=f.io.readReport;
  const source=report();
  f.io.readReport=async p=>p.endsWith('seat-2.json')
    ?{...source,seat:2,jobId:`run-${runId}-1-seat-2`,
      sourceBranch:'unexpected-source'}:original(p);
  const oldComments=f.io.readComments;
  f.io.readComments=async()=>[
    {user:{login:bot},body:`<!-- zgmini-pc-result:${runId}:1:2 -->\nverified`,
      issue_url:`https://api.github.com/repos/${repo}/issues/1009`},
    ...(await oldComments())
  ];
  const out=await processCompletedPcJob(event(),f.io);
  assert.equal(out.state,'PARTIAL_SEAT_PROOF_UNVERIFIED');
  assert.deepEqual(out.seatProofProblems,[{seat:2,phase:'FAILURE_IDENTITY',
    reason:'SEAT_PROOF_UNVERIFIED'}]);
  assert.equal(out.newIssues,1);
  assert.equal(out.routesRecorded,1);
  assert.equal(f.posts,1);
  assert.equal(out.pcOperationalWrites,0);
});

test('unrecognized proof or programming errors are not silently quarantined',()=>{
  const problems=[];
  assert.throws(()=>scopedSeatProof(4,'FAILURE_IDENTITY',()=>{
    throw TypeError('unexpected code defect');
  },x=>problems.push(x)),/unexpected code defect/);
  assert.deepEqual(problems,[]);
});

test('handoff scan accepts 650 verified issues and reaches actual final page',async()=>{
  const pages=Array.from({length:6},(_,i)=>Array.from({length:100},(_,j)=>({number:i*100+j+1})));
  pages.push(Array.from({length:50},(_,j)=>({number:601+j})));
  const calls=[];
  const rows=await completeHandoffPages(async page=>{
    calls.push(page);return pages[page-1];
  });
  assert.equal(rows.length,650);
  assert.deepEqual(calls,[1,2,3,4,5,6,7]);
});

test('full final handoff page is incomplete, not proof of no duplicate',async()=>{
  let calls=0;
  await assert.rejects(()=>completeHandoffPages(async()=>{
    calls++;return Array.from({length:100},(_,j)=>({number:j+1}));
  },6),/HANDOFF_INVENTORY_LIMIT/);
  assert.equal(calls,6);
  await assert.rejects(()=>completeHandoffPages(async()=>({items:[]}),3),
    /HANDOFF_INVENTORY_INVALID/);
});

test('ETag validates each page on every scan without stale or unverified reuse',async()=>{
  const calls=[], data=[{number:1}];let phase=0;
  const reader=conditionalHandoffPageReader(async(page,etag)=>{
    calls.push({page,etag});
    if(phase===0)return {status:200,etag:'"v1"',rows:structuredClone(data)};
    if(phase===1)return {status:304};
    return {status:200,etag:'"v2"',rows:[...data,{number:2}]};
  });
  assert.equal((await completeHandoffPages(reader)).length,1);
  phase=1;
  assert.equal((await completeHandoffPages(reader)).length,1);
  phase=2;
  assert.equal((await completeHandoffPages(reader)).length,2);
  assert.deepEqual(calls.map(c=>c.etag),[null,'"v1"','"v1"']);
  const unsafe=conditionalHandoffPageReader(async()=>({status:304}));
  await assert.rejects(()=>unsafe(1),/HANDOFF_CACHE_304_WITHOUT_PROOF/);
  const refused=conditionalHandoffPageReader(async()=>{throw Error('GITHUB_HTTP_403');});
  await assert.rejects(()=>refused(1),/GITHUB_HTTP_403/);
});


test('run-scoped handoff inventory reuses only a validated snapshot and exact receipts',async()=>{
 let loads=0;
 const cache=createRunScopedHandoffInventory(async()=>{
  loads++;return {repository:repo,complete:true,issues:[]};
 });
 assert.deepEqual(await cache.list(),{repository:repo,complete:true,issues:[]});
 assert.deepEqual(await cache.list(),{repository:repo,complete:true,issues:[]});
 assert.equal(loads,1);
 const created={repository:repo,number:2003,user:{login:bot},body:'exact authenticated body',labels:[{name:'agent-handoff'}]};
 cache.record(created);
 assert.deepEqual((await cache.list()).issues,[created]);
 assert.throws(()=>cache.record(created),/HANDOFF_CACHE_DUPLICATE/);
 assert.throws(()=>cache.record({...created,user:{login:owner},number:2004}),/HANDOFF_CACHE_RECEIPT_INVALID/);
 cache.invalidate();
 assert.deepEqual((await cache.list()).issues,[]);
 assert.equal(loads,2);
 cache.record(created);
 assert.equal((await cache.list()).issues.length,1);
});

test('PC producer wires one per-run inventory through seat dedup and bot routing',()=>{
 assert.match(source,/const handoffInventory=createRunScopedHandoffInventory\(/);
 assert.match(source,/const listHandoffs=handoffInventory\.list/);
 assert.match(source,/const recordHandoff=handoffInventory\.record/);
 assert.match(source,/const invalidateHandoffs=handoffInventory\.invalidate/);
 assert.match(source,/listHandoffs,recordHandoff,invalidateHandoffs/);
 assert.match(source,/listHandoffs,\s*listIssueComments/);
});
test('ambiguous POST invalidates local handoff snapshot before authoritative reconciliation',async()=>{
 const f=fixture();let listCalls=0;
 const list=f.io.listHandoffs,create=f.io.createHandoff;
 const cache=createRunScopedHandoffInventory(async()=>{listCalls++;return list()});
 f.io.createHandoff=async candidate=>{await create(candidate);throw Error('ACK_LOST')};
 let invalidations=0;
 const io={...f.io,listHandoffs:cache.list,recordHandoff:()=>assert.fail('uncertain POST cannot seed cache'),invalidateHandoffs:()=>{invalidations++;cache.invalidate()}};
 // The reconciliation must fetch a new complete snapshot after a lost ACK.
 await processCompletedPcJob(event(),io);
 assert.equal(invalidations,1);assert.equal(listCalls,2);assert.equal(f.posts,1);
});

test('PC failure intake accepts the exact configured per-issue display name without selecting origin from it',async()=>{
  const e=event(); e.repository.private=false;
  e.workflow_run.name='ZGMINI PC Job issue #5375';
  assert.deepEqual(assertCompletedPcJobEvent(e),{runId,attempt,since:e.workflow_run.created_at});
  // The display number intentionally differs from the authenticated receipt.
  // Existing report and bot receipt, not the display name, select the origin.
  const f=fixture('SUCCEEDED');
  const out=await processCompletedPcJob(e,f.io);
  assert.equal(out.reportsObserved,1);
  assert.equal(out.confirmedFailures,0);
  assert.equal(f.posts,0);
  assert.equal(f.routeCalls,0);
  assert.equal(out.pcOperationalWrites,0);
  assert.equal(out.automaticPcRetries,0);
});
test('PC failure intake rejects malformed display names and preserves existing origin guards',()=>{
  for(const name of ['ZGMINI PC Job issue #0','ZGMINI PC Job issue #01','ZGMINI PC Job issue #9007199254740992','ZGMINI PC Job issue #5375\n','ZGMINI PC Job issue #5375 extra','ZGMINI PC Job issue #-1','ZGMINI PC Job issue #1.5','other',null]){
    const e=event();e.repository.private=false;e.workflow_run.name=name;
    assert.throws(()=>assertCompletedPcJobEvent(e),/EVENT_NOT_ALLOWED/);
  }
  for(const mutate of [
    e=>e.repository.id++,
    e=>e.workflow_run.workflow_id++,
    e=>e.workflow_run.actor.id++,
    e=>e.workflow_run.head_repository.id++,
    e=>e.workflow_run.head_branch='other',
    e=>e.workflow_run.event='push'
  ]){
    const e=event();e.repository.private=false;e.workflow_run.name='ZGMINI PC Job issue #5375';mutate(e);
    assert.throws(()=>assertCompletedPcJobEvent(e),/EVENT_NOT_ALLOWED/);
  }
});


test('public redacted failure remains denied with bounded summary evidence reason',async()=>{
  const e=event();e.repository.private=false;
  const f=fixture();
  const full=report();
  const summary={schema:full.schema,jobId:full.jobId,requestId:full.requestId,
    operation:full.operation,seat:full.seat,status:'FAIL',code:'PUBLIC_RESULT_CODE_REDACTED',
    actualExecutionSha:'b'.repeat(40),
    reportTransfer:{status:'SUMMARY_ONLY',code:'PUBLIC_REPOSITORY_REDACTED'}};
  f.io.readReport=async p=>p.endsWith('seat-4.json')?summary:null;
  const out=await processCompletedPcJob(e,f.io);
  assert.equal(out.state,'PARTIAL_SEAT_PROOF_UNVERIFIED');
  assert.deepEqual(out.seatProofProblems,[{seat:4,phase:'FAILURE_IDENTITY',
    reason:'PUBLIC_SUMMARY_FULL_PROOF_UNAVAILABLE'}]);
  assert.equal(out.confirmedFailures,0);
  assert.equal(f.posts,0);assert.equal(f.routeCalls,0);
  assert.equal(out.pcOperationalWrites,0);assert.equal(out.automaticPcRetries,0);
  for(const changed of [{jobId:'wrong'},{seat:5},{code:'OTHER'},
    {reportTransfer:{status:'SUMMARY_ONLY',code:'OTHER'}},{chatId:'unexpected'}]){
    f.io.readReport=async p=>p.endsWith('seat-4.json')?{...summary,...changed}:null;
    const denied=await processCompletedPcJob(e,f.io);
    assert.equal(denied.state,'PARTIAL_SEAT_PROOF_UNVERIFIED');
    assert.equal(denied.seatProofProblems[0].reason,'SEAT_PROOF_UNVERIFIED');
    assert.equal(f.posts,0);assert.equal(f.routeCalls,0);
  }
  f.io.readReport=async p=>p.endsWith('seat-4.json')?summary:null;
  const privateDenied=await processCompletedPcJob(event(),f.io);
  assert.equal(privateDenied.seatProofProblems[0].reason,'SEAT_PROOF_UNVERIFIED');
  assert.equal(f.posts,0);
});
