import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {processCompletedWriterB,findRunReceiptComments,scopedWriterBIncidents} from '../agent-handoff/writer-b-failure-producer.mjs';
import {parseHandoff} from '../agent-handoff/contract.mjs';

const repo = 'ansqhd5774-Choi/zgmini-pc-control';
const owner = 'ansqhd5774-Choi';
const bot = 'github-actions[bot]';
const runId = 42437425077;
const requestId = '9b4e50f9-8674-4894-9c5e-8ba454d6f79d';
const chatId = 'e94b51bd-0c27-4257-b430-c8f69fa6728e';
const sourceSha = 'a'.repeat(40);
const manifestPath = 'approvals/writer-updates/employment-r6-19-file-overlay-20261108-r2.json';
const sha256 = s => createHash('sha256').update(s).digest('hex');
const manifest = () => JSON.stringify({schema: 'ZGMINI_PC_WRITER_SOURCE_B_APPROVAL_V1',
  status: 'APPROVED_B', scope: 'PC_WRITER_APPROVED_FILE_OVERLAY_ONLY',
  runCount: 1, sourceRepository: 'ansqhd5774-Choi/zgmini',
  candidateSourceSha: 'b'.repeat(40)});
const request = () => ({schema: 'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',
  requestId, chatId, operation: 'pc-writer-source-install',
  controlRepository: repo, approvalManifestPath: manifestPath,
  approvalManifestSha256: sha256(manifest())});
const issue = () => ({repository: repo, number: 874, user: {login: owner},
  title: 'pc-writer-source-install', labels: [{name: 'pc-writer-b-install'}],
  body: JSON.stringify(request())});
const event = () => ({action: 'completed',
  repository: {full_name: repo, private: true, id: 1442936296,
    owner: {id: 327938088}},
  workflow_run: {name: 'ZGMINI Approved Writer B Source Overlay Once',
    workflow_id: 409924452, event: 'issues',
    actor: {login: owner, id: 327938088},
    head_repository: {full_name: repo, id: 1442936296,
      owner: {id: 327938088}},
    head_sha: sourceSha, head_branch: 'main', id: runId, run_attempt: 1,
    created_at: '2026-11-08T02:11:00Z'}});
const report = (status = 'WRITER_B_PREFLIGHT_STOP',
  code = 'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP') => ({
  schema: 'ZGMINI_PC_WRITER_SOURCE_B_RESULT_V1', requestId, status, code,
  sourceSha: null, runId: String(runId), retry: 'READ_ONLY_RECONCILE_NO_REEXECUTE'});
const txt = r => `REQUEST_ID=${requestId}\nSTATUS=${r.status}\nCODE=${r.code}\n`+
  `RUN_ID=${runId}\nRETRY=READ_ONLY_RECONCILE_NO_REEXECUTE\n`;
const comment = r => ({user: {login: bot},
  issue_url: `https://api.github.com/repos/${repo}/issues/874`,
  body: `<!-- zgmini-writer-b-install:${requestId} -->\n`+
    `Writer B evidence: **${r.status}** (${r.code})\n`+
    `DELIVERY: RESULT_PAIR_READBACK_VERIFIED\n`+
    `RESULT_CREATED: 2/2; RESULT_READBACK: 2/2\n`+
    `RUN_ID: ${runId}; RETRY: NO_REEXECUTE\n`});

function fixture(initial = report()) {
  const state = {report: initial, original: issue(), comments: [comment(initial)],
    manifest: manifest(), missing: null, created: [],
    waitComments: [], waitPost: 0, waitRead: 0, waitList: 0,
    calls: {comments: 0, file: [], list: 0, create: 0, route: 0, readIssue: []},
    failAfterPost: false, failBeforePost: false, tamperReadback: false};
  const io = {
    getSourceJobs: async()=>[{name:'writer-source-approved-b',steps:[
      {name:'Create-only sanitized result and originating Issue comment',conclusion:'success'}]}],
    readComments: async since => {
      state.calls.comments++;
      assert.equal(since, '2026-11-08T02:11:00Z');
      return state.comments;
    },
    readIssue: async number => {
      state.calls.readIssue.push(number);
      if (number === 874) return state.original;
      const created = state.created.find(x => x.number === number);
      if (!created) throw new Error('UNEXPECTED_ISSUE_READ');
      return state.tamperReadback ? {...created, body: '{}'} : created;
    },
    readFile: async (filePath, ref, maxBytes) => {
      state.calls.file.push({filePath, ref, maxBytes});
      if (filePath === state.missing) return null;
      if (filePath === manifestPath) return {path: filePath, ref,
        content: state.manifest};
      if (filePath === `results/writer-b-source-install-${requestId}.json`)
        return {path: filePath, ref, content: JSON.stringify(state.report)};
      if (filePath === `results/writer-b-source-install-${requestId}.txt`)
        return {path: filePath, ref, content: txt(state.report)};
      throw new Error('UNEXPECTED_FILE_READ');
    },
    listHandoffs: async () => {
      state.calls.list++;
      return {repository: repo, complete: true, issues: state.created};
    },
    routeHandoff: async () => ({state: ++state.calls.route === 1 ? 'ROUTE_RECORDED' : 'ROUTE_REUSED'}),
    createHandoff: async prepared => {
      state.calls.create++;
      if (state.failBeforePost) throw new Error('POST_LOST');
      const created = {number: 1100, repository: repo, user: {login: bot},
        labels: [{name: 'agent-handoff'}], body: prepared.body};
      state.created.push(created);
      if (state.failAfterPost) throw new Error('POST_ACK_LOST');
      return {number: created.number};
    },
    listResourceWaitComments: async () => {
      state.waitList++;
      return state.waitComments;
    },
    createResourceWaitComment: async body => {
      state.waitPost++;
      const item={id:7201,body,user:{login:bot},
        issue_url:`https://api.github.com/repos/${repo}/issues/68`};
      state.waitComments.push(item);
      return {id:item.id};
    },
    readResourceWaitComment: async id => {
      state.waitRead++;
      return state.waitComments.find(x=>x.id===id);
    },
  };
  return {state, io};
}

test('confirmed #874-shaped failure produces one bot-read-back verified handoff', async () => {
  const {io, state} = fixture();
  const actual = await processCompletedWriterB(event(), io);
  assert.equal(actual.state, 'ISSUE_CREATED_VERIFIED');
  assert.equal(actual.verifiedResults, 1);
  assert.equal(actual.confirmedFailures, 1);
  assert.equal(actual.newIssues, 1);
  assert.equal(actual.routesRecorded, 1);
  assert.equal(state.calls.route, 1);
  assert.equal(actual.pcOperationalWrites, 0);
  assert.equal(actual.automaticPcRetries, 0);
  assert.equal(state.calls.create, 1);
  assert.equal(state.calls.list, 1);
  const handoff = parseHandoff(state.created[0].body);
  assert.equal(handoff.origin.issueNumber, 874);
  assert.equal(handoff.failure.kind, 'COMMON_WRITER');
  assert.equal(handoff.failure.code, 'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP');
  assert.equal(handoff.failure.lastPass, 'NOT_RECORDED');
  assert.deepEqual(state.calls.file.map(x => [x.ref, x.maxBytes]),
    [['main', 65536], ['main', 65536], [sourceSha, 131072]]);
});

test('same run is idempotent: on repeat no second Issue POST', async () => {
  const {io, state} = fixture();
  await processCompletedWriterB(event(), io);
  const again = await processCompletedWriterB(event(), io);
  assert.equal(again.state, 'REUSED_EXISTING');
  assert.equal(again.reusedIssues, 1);
  assert.equal(again.routesReused, 1);
  assert.equal(state.calls.route, 2);
  assert.equal(state.calls.create, 1);
});

test('closed historic Writer B Incident deduplicates without a new pending route',async()=>{
  const {io,state}=fixture();
  await processCompletedWriterB(event(),io);
  state.created[0].state='closed';
  const again=await processCompletedWriterB(event(),io);
  assert.equal(again.state,'REUSED_CLOSED_EXISTING');
  assert.equal(again.reusedIssues,1);
  assert.equal(again.routesRecorded,0);
  assert.equal(again.routesReused,0);
  assert.equal(state.calls.create,1);
  assert.equal(state.calls.route,1);
  assert.equal(state.created[0].state,'closed');
});

test('lost incident POST acknowledgement after coordinator closure does not route',async()=>{
  const {io,state}=fixture();
  state.failAfterPost=true;
  const prior=io.createHandoff;
  io.createHandoff=async prepared=>{
    try{return await prior(prepared);}
    finally{if(state.created.length)state.created[0].state='closed';}
  };
  const outcome=await processCompletedWriterB(event(),io);
  assert.equal(outcome.state,'POST_RECONCILED_CLOSED_EXISTING');
  assert.equal(outcome.reusedIssues,1);
  assert.equal(outcome.routesRecorded,0);
  assert.equal(outcome.routesReused,0);
  assert.equal(state.calls.create,1);
  assert.equal(state.calls.route,0);
});

test('successful Writer B and uncertain result do not enqueue', async () => {
  for (const [status, code] of [
    ['WRITER_B_INSTALLED_VERIFIED', 'WRITER_B_INSTALL_VERIFIED'],
    ['WRITER_B_STATE_UNKNOWN', 'WRITER_B_RESULT_UNVERIFIED_STOP']]) {
    const {io, state} = fixture(report(status, code));
    const result = await processCompletedWriterB(event(), io);
    assert.equal(result.state, 'NOT_ELIGIBLE');
    assert.equal(state.calls.create, 0);
    assert.equal(state.calls.list, 0);
  }
});

test('approval setup STOP is reported for review without generating a repair Issue', async () => {
  const {io, state} = fixture(report('WRITER_B_SETUP_STOP',
    'WRITER_B_APPROVAL_PATH_STOP'));
  const result = await processCompletedWriterB(event(), io);
  assert.equal(result.state, 'SETUP_REVIEW_REQUIRED');
  assert.equal(result.reportStatus, 'WRITER_B_SETUP_STOP');
  assert.equal(result.confirmedFailures, 0);
  assert.equal(state.calls.create, 0);
  assert.equal(state.calls.list, 0);
});

test('a verified clean shared-resource deferral stays out of the repair queue', async () => {
  const {io,state} = fixture(report('WRITER_B_PREFLIGHT_STOP',
    'WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED'));
  const result = await processCompletedWriterB(event(), io);
  assert.equal(result.state, 'WAIT_RECORDED');
  assert.equal(result.resourceKey, 'writer-source');
  assert.match(result.waitId, /^resource-wait-/);
  assert.equal(result.automaticPcRetries, 0);
  assert.equal(state.calls.create, 0);
  assert.equal(state.calls.list, 0);
  assert.equal(state.waitPost, 1);
  assert.equal(state.waitRead, 1);
  const again = await processCompletedWriterB(event(), io);
  assert.equal(again.state, 'WAIT_REUSED');
  assert.equal(state.waitPost, 1);
});

test('completed but skipped irrelevant Issue has no Writer B receipt', async () => {
  const {io, state} = fixture();
  state.comments = [];
  const result = await processCompletedWriterB(event(), io);
  assert.equal(result.state, 'NO_VERIFIED_WRITER_B_RECEIPT');
  assert.equal(result.newIssues, 0);
  assert.equal(state.calls.file.length, 0);
});

test('failed source workflow without a Writer B receipt is visible, never silent NO_WORK', async () => {
  for (const conclusion of ['failure', 'timed_out']) {
    const {io, state} = fixture();
    state.comments = [];
    const e = event();
    e.workflow_run.conclusion = conclusion;
    await assert.rejects(() => processCompletedWriterB(e, io),
      /WRITER_B_HANDOFF_PRODUCER_FAILED_RUN_RECEIPT_ABSENT/);
    assert.equal(state.calls.create, 0);
    assert.equal(state.calls.file.length, 0);
    assert.equal(state.calls.route, 0);
  }
});

test('unrelated skipped source workflow with no receipt remains benign', async () => {
  const {io, state} = fixture();
  state.comments = [];
  const e = event();
  e.workflow_run.conclusion = 'skipped';
  const result = await processCompletedWriterB(e, io);
  assert.equal(result.state, 'NO_VERIFIED_WRITER_B_RECEIPT');
  assert.equal(result.newIssues, 0);
  assert.equal(state.calls.file.length, 0);
  assert.equal(state.calls.create, 0);
});

const rejectedComment = () => ({user:{login:bot},
  issue_url:`https://api.github.com/repos/${repo}/issues/874`,
  body:`<!-- zgmini-writer-b-request-rejected:${runId} -->\n` +
    'Writer B request: **REJECTED_BEFORE_PC** (WRITER_B_REQUEST_CONTRACT_STOP)\n' +
    'PC_INSTALL: NOT_EXECUTED; RESULT_PAIR: NOT_CREATED_INVALID_REQUEST\n' +
    `RUN_ID: ${runId}; RETRY: NO_REEXECUTE\n`});

test('verified pre-PC admission rejection is safe, not a missing result failure', async () => {
  for (const conclusion of ['success','failure']) {
    const {io,state}=fixture();
    state.comments=[rejectedComment()];
    const e=event();e.workflow_run.conclusion=conclusion;
    const result=await processCompletedWriterB(e,io);
    assert.equal(result.state,'REJECTED_BEFORE_PC');
    assert.equal(result.newIssues,0);
    assert.equal(result.confirmedFailures,0);
    assert.equal(state.calls.file.length,0);
    assert.equal(state.calls.create,0);
    assert.equal(state.calls.route,0);
  }
});

test('successful source job without either verified reporter receipt fails closed',async()=>{
  const {io,state}=fixture();
  state.comments=[];
  const e=event();e.workflow_run.conclusion='success';
  await assert.rejects(processCompletedWriterB(e,io),
    /WRITER_B_HANDOFF_PRODUCER_SUCCESSFUL_RUN_RECEIPT_ABSENT/);
  assert.equal(state.calls.create,0);
  assert.equal(state.calls.route,0);
});

test('forged, malformed or duplicate rejection cannot mask failed source run',async()=>{
  for(const modify of [
    c=>{c.user.login='untrusted-user';},
    c=>{c.issue_url='https://api.github.com/repos/other/repo/issues/874';},
    c=>{c.body=c.body.replace('PC_INSTALL: NOT_EXECUTED','PC_INSTALL: DONE');},
    c=>{c.body=c.body.replace(`RUN_ID: ${runId}`, 'RUN_ID: 1');},
  ]){
    const {io,state}=fixture();state.comments=[rejectedComment()];
    modify(state.comments[0]);
    const e=event();e.workflow_run.conclusion='failure';
    await assert.rejects(processCompletedWriterB(e,io),
      /WRITER_B_HANDOFF_PRODUCER_FAILED_RUN_RECEIPT_ABSENT/);
    assert.equal(state.calls.create,0);
  }
  const {io,state}=fixture();
  state.comments=[rejectedComment(),rejectedComment()];
  const e=event();e.workflow_run.conclusion='failure';
  await assert.rejects(processCompletedWriterB(e,io),
    /WRITER_B_HANDOFF_PRODUCER_REJECTION_RECEIPT_DUPLICATE/);
  assert.equal(state.calls.create,0);
});

test('verified failed source workflow keeps normal evidence-based routing', async () => {
  const {io, state} = fixture();
  const e = event();
  e.workflow_run.conclusion = 'failure';
  const result = await processCompletedWriterB(e, io);
  assert.equal(result.state, 'ISSUE_CREATED_VERIFIED');
  assert.equal(result.confirmedFailures, 1);
  assert.equal(state.calls.route, 1);
  assert.equal(result.automaticPcRetries, 0);
});

test('wrong actor, workflow or repeated attempt never reaches GitHub I/O', async () => {
  const {io, state} = fixture();
  for (const modify of [
    e => { e.workflow_run.name = 'ZGMINI PC Job'; },
    e => { e.workflow_run.actor.login = 'attacker'; },
    e => { e.workflow_run.run_attempt = 2; }]) {
    const e = event(); modify(e);
    await assert.rejects(() => processCompletedWriterB(e, io), /EVENT_NOT_ALLOWED/);
  }
  assert.equal(state.calls.comments, 0);
});

test('missing result or manifest, duplicate bot receipt and altered origin fail closed', async () => {
  for (const mutate of [
    s => { s.missing = `results/writer-b-source-install-${requestId}.json`; },
    s => { s.missing = `results/writer-b-source-install-${requestId}.txt`; },
    s => { s.missing = manifestPath; },
    s => { s.comments.push(s.comments[0]); },
    s => { s.original.user.login = bot; },
    s => { s.original.body = JSON.stringify({...request(),
      approvalManifestPath: '../untrusted.json'}); },
    s => { s.manifest = '{}'; }
  ]) {
    const {io, state} = fixture(); mutate(state);
    await assert.rejects(() => processCompletedWriterB(event(), io),
      /EVIDENCE_PAIR_INCOMPLETE|RECEIPT_DUPLICATE_STOP|ORIGIN_NOT_AUTHORIZED|ORIGIN_MANIFEST_PATH_INVALID|MANIFEST_SHA_MISMATCH_STOP/);
    assert.equal(state.calls.create, 0);
  }
});

test('ambiguous Issue POST outcome reconciles once, never retries', async () => {
  const first = fixture(); first.state.failAfterPost = true;
  const recovered = await processCompletedWriterB(event(), first.io);
  assert.equal(recovered.state, 'POST_RECONCILED');
  assert.equal(first.state.calls.list, 2);
  assert.equal(first.state.calls.create, 1);
  assert.equal(first.state.calls.route, 1);
  const second = fixture(); second.state.failBeforePost = true;
  await assert.rejects(() => processCompletedWriterB(event(), second.io),
    /POST_OUTCOME_UNKNOWN/);
  assert.equal(second.state.calls.list, 2);
  assert.equal(second.state.calls.create, 1);
});

test('a created Issue is not accepted without exact authenticated readback', async () => {
  const {io, state} = fixture(); state.tamperReadback = true;
  await assert.rejects(() => processCompletedWriterB(event(), io),
    /CREATE_READBACK_STOP/);
  assert.equal(state.calls.create, 1);
});

test('route failure prevents Writer B intake completion and never retries the installer', async () => {
  const {io, state} = fixture();
  io.routeHandoff = async () => { throw new Error('HANDOFF_BOT_DIRECT_ROUTE_COMMENT_READBACK_STOP'); };
  await assert.rejects(processCompletedWriterB(event(), io), /COMMENT_READBACK_STOP/);
  assert.equal(state.calls.create, 1);
  assert.equal(state.calls.route, 0);
});

test('unrelated Writer B source operations do not scan comments or create incidents',async()=>{
  const {io,state}=fixture();
  io.getSourceJobs=async()=>[{name:'writer-source-approved-b',conclusion:'success',steps:[
    {name:'Create-only sanitized result and originating Issue comment',conclusion:'skipped'}]}];
  const e=event();e.workflow_run.conclusion='success';
  const actual=await processCompletedWriterB(e,io);
  assert.equal(actual.state,'UNRELATED_SOURCE_OPERATION');
  assert.equal(state.calls.comments,0);
  assert.equal(state.calls.create,0);
});
test('unverified source job provenance does not create incident',async()=>{
  const {io,state}=fixture();
  io.getSourceJobs=async()=>[];
  await assert.rejects(processCompletedWriterB(event(),io),/SOURCE_JOBS_UNVERIFIED/);
  assert.equal(state.calls.comments,0);
  assert.equal(state.calls.create,0);
});

test('failed source checkout with skipped reporter is not silently unrelated',async()=>{
  const {io,state}=fixture();
  io.getSourceJobs=async()=>[{name:'writer-source-approved-b',conclusion:'failure',steps:[
    {name:'Create-only sanitized result and originating Issue comment',conclusion:'skipped'}]}];
  const e=event();e.workflow_run.conclusion='failure';
  const result=await processCompletedWriterB(e,io);
  assert.equal(result.state,'SOURCE_REPORT_STATE_UNKNOWN');
  assert.equal(state.calls.comments,0);
  assert.equal(state.calls.create,0);
});

test('Run ID lookup ignores unlimited unrelated repository comments',async()=>{
  const candidate={number:874,title:'pc-writer-source-install',
    labels:[{name:'pc-writer-b-install'}]};
  let called=0;
  const rows=await findRunReceiptComments(runId,{
    searchIssues:async id=>{
      assert.equal(id,runId);
      return {incomplete_results:false,total_count:1,items:[candidate]};
    },
    readIssueComments:async n=>{
      assert.equal(n,874);called++;
      return [comment(report()),{body:'unrelated',user:{login:owner}}];
    }
  });
  assert.equal(called,1);
  assert.equal(rows.length,1);
  assert.equal(rows[0].user.login,bot);
});
test('Run ID discovery refuses incomplete search without creating evidence',async()=>{
  await assert.rejects(findRunReceiptComments(runId,{
    searchIssues:async()=>({incomplete_results:true,total_count:0,items:[]}),
    readIssueComments:async()=>{throw Error('must not read');}
  }),/RECEIPT_SEARCH_INCOMPLETE/);
});

test('source receipt is found in bounded recent comments while search indexing lags',async()=>{
  let direct=0;
  const out=await findRunReceiptComments(runId,{
    searchIssues:async()=>({incomplete_results:false,total_count:0,items:[]}),
    readRecentComments:async()=>[comment(report()),{body:'unrelated'}],
    readIssueComments:async n=>{assert.equal(n,874);direct++;return [comment(report())];}
  });
  assert.equal(direct,1);
  assert.equal(out.length,1);
});

test('request-scoped incident inventory ignores unlimited unrelated history',async()=>{
  const {io,state}=fixture();
  await processCompletedWriterB(event(),io);
  const old=state.created[0];
  const createdAt='2026-11-08T02:11:00Z';
  const prepared={state:'READY_TO_ENQUEUE',body:old.body};
  let reads=0;
  const rows=await scopedWriterBIncidents(prepared,createdAt,{
    searchIssues:async()=>({incomplete_results:false,total_count:1,items:[old]}),
    listRecentIssues:async()=>Array.from({length:30},(_,i)=>({
      number:i+2000,created_at:createdAt,body:'{}'
    })),
    readIssue:async id=>{reads++;assert.equal(id,old.number);return old;}
  });
  assert.equal(rows.complete,true);
  assert.equal(rows.issues.length,1);
  assert.equal(reads,1);
});
test('request-scoped inventory handles GitHub search lag with direct recent issue',async()=>{
  const {io,state}=fixture();
  await processCompletedWriterB(event(),io);
  const old=state.created[0];
  const prepared={state:'READY_TO_ENQUEUE',body:old.body};
  const out=await scopedWriterBIncidents(prepared,'2026-11-08T02:11:00Z',{
    searchIssues:async()=>({incomplete_results:false,total_count:0,items:[]}),
    listRecentIssues:async()=>[{...old,created_at:'2026-11-08T02:12:00Z'}],
    readIssue:async()=>old
  });
  assert.equal(out.issues.length,1);
});
test('uncovered recent incident window refuses duplicate-unsafe creation',async()=>{
  const {io,state}=fixture();
  await processCompletedWriterB(event(),io);
  const prepared={state:'READY_TO_ENQUEUE',body:state.created[0].body};
  await assert.rejects(scopedWriterBIncidents(prepared,'2026-11-08T02:11:00Z',{
    searchIssues:async()=>({incomplete_results:false,total_count:0,items:[]}),
    listRecentIssues:async()=>Array.from({length:100},(_,i)=>({
      number:i+1,created_at:'2026-11-08T02:12:00Z',body:'{}'
    })),
    readIssue:async()=>{throw Error('unexpected');}
  }),/RECENT_WINDOW_INCOMPLETE/);
});

test('Public Writer B failure intake Jobs retain numeric Owner and source-run provenance gates',()=>{
  const yaml=readFileSync(new URL('../.github/workflows/agent-handoff-writer-b-failure-intake.yml',import.meta.url),'utf8');
  const validator=readFileSync(new URL('../agent-handoff/writer-b-result-to-incident.mjs',import.meta.url),'utf8');
  const lines=yaml.split(/\r?\n/),blocks={};let active=false,current=null;
  for(const line of lines){
    if(line==='jobs:'){active=true;continue;}
    if(active&&/^\S/.test(line)&&line.trim())break;
    const job=line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
    if(job){current=job[1];blocks[current]=[line];continue;}
    if(active&&current)blocks[current].push(line);
  }
  const common=[
    "github.event.repository.id == 1442936296",
    "github.event.repository.owner.id == 327938088",
    "github.event.workflow_run.workflow_id == 409924452",
    "github.event.workflow_run.actor.id == 327938088",
    "github.event.workflow_run.head_repository.id == 1442936296",
    "github.event.workflow_run.head_repository.owner.id == 327938088",
    "github.event.workflow_run.head_branch == 'main'"
  ];
  const writerEnqueue=blocks['enqueue-verified-writer-b-failures'].join('\n');
  assert.ok(writerEnqueue);
  for(const gate of [...common,"github.event.workflow_run.run_attempt == 1"])
    assert.ok(writerEnqueue.includes(gate),'enqueue Writer B: '+gate);
  const select=blocks['verify-and-select-after-failure-intake'].join('\n');
  assert.ok(select.includes('needs: enqueue-verified-writer-b-failures'));
  assert.ok(select.includes("needs.enqueue-verified-writer-b-failures.result == 'success'"));
  const board=blocks['authenticated-readonly-board-after-selection'].join('\n');
  assert.ok(board.includes('needs: [enqueue-verified-writer-b-failures, verify-and-select-after-failure-intake]'));
  assert.ok(board.includes("needs.verify-and-select-after-failure-intake.result == 'success'"));
  for(const gate of ['run?.workflow_id === 409924452','run?.actor?.id === 327938088',
    'run?.head_repository?.id === 1442936296','run?.head_repository?.owner?.id === 327938088',
    "run?.head_branch === 'main'",'run.run_attempt !== 1'])
    assert.ok(validator.includes(gate),'internal Writer B validator must independently require '+gate);
});

