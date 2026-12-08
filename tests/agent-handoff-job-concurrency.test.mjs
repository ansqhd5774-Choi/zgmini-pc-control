import test from 'node:test';
import assert from 'node:assert/strict';
import {directFields,jobFields,assertMapping,assertJobQueueMapping} from './helpers/workflow-job-fields.mjs';
import {readFileSync} from 'node:fs';

const workflows = [
  {file:'agent-handoff-proactive-diagnostics.yml',
   job:'newest-first-diagnostic-scanner',
   group:'zgmini-proactive-diagnostics-ledger',
   cron:"9,24,39,54"},
  {file:'agent-handoff-deep-diagnostics.yml',
   job:'handoff-evidence-and-conditional-simulation',
   group:'zgmini-deep-diagnostics-incidents',
   cron:"11,26,41,56"},
  {file:'agent-handoff-queue-board.yml',
   job:'authenticated-readonly-board',
   group:'zgmini-handoff-control-board',
   cron:"8,23,38,53"}
];

const read = file => readFileSync(
  new URL('../.github/workflows/'+file,import.meta.url),'utf8'
).replace(/\r\n/g,'\n');

// Read only direct keys of the existing block-style YAML; do not infer policy from declaration order.
function assertJobQueue(yaml, job, group) {
  const fields = jobFields(yaml, job);
  const queue = directFields(fields.get('concurrency') ?? '', 6);
  assert.equal(queue.get('group'), group);
  assert.equal(queue.get('cancel-in-progress'), 'false');
  assert.equal(queue.get('queue'), 'max');
  const condition = fields.get('if') ?? '';
  for (const marker of [
    "github.repository ==",
    "github.event.repository.private == false",
    "github.event.repository.id == 1442936296",
    "github.event.repository.owner.id == 327938088",
    "ZGMINI_AGENT_HANDOFF_ENABLED"
  ]) assert.ok(condition.includes(marker), 'job condition missing '+marker);
  assert.equal(fields.get('runs-on'), '[self-hosted, Windows, X64, zgmini-pc-control]');
  const permissions = directFields(fields.get('permissions') ?? '', 6);
  const expected = job === 'authenticated-readonly-board'
    ? [['contents','read'],['issues','read'],['pull-requests','read']]
    : [['actions','read'],['contents','read'],['issues','write']];
  assert.deepEqual([...permissions].sort(), expected);
}

function reorderedJobQueue(yaml, job) {
  const lines = yaml.split('\n');
  const jobStart = lines.findIndex(line => line.trimEnd() === '  '+job+':');
  assert.ok(jobStart >= 0, 'fixture job missing');
  let jobEnd = jobStart+1;
  while (jobEnd < lines.length && !/^ {0,2}[^ #\t]/.test(lines[jobEnd])) jobEnd++;
  const range = key => {
    const start = lines.findIndex((line,i) => i > jobStart && i < jobEnd && line.startsWith('    '+key+':'));
    assert.ok(start >= 0, 'fixture field missing '+key);
    let end = start+1;
    while (end < jobEnd && /^ {6,}\S/.test(lines[end])) end++;
    return {start,end};
  };
  const queue = range('concurrency'), condition = range('if');
  const queueLines = lines.slice(queue.start,queue.end);
  const reversed = [queueLines[0],...queueLines.slice(1).reverse()];
  const conditionLines = lines.slice(condition.start,condition.end);
  // Swap independently located fields; neither their order nor adjacency is required.
  const changes = [{...queue,content:conditionLines},{...condition,content:reversed}];
  for (const change of changes.sort((a,b)=>b.start-a.start))
    lines.splice(change.start,change.end-change.start,...change.content);
  return lines.join('\n');
}

function checkQueueRegression(yaml, job, group) {
  assertJobQueue(yaml, job, group);
  const reordered = reorderedJobQueue(yaml, job);
  assertJobQueue(reordered, job, group);
  assert.equal(reorderedJobQueue(reordered, job), yaml, 'fixture must work in both orders');
  const bad = [
    yaml.replace('  '+job+':', '  wrong-job:'),
    yaml.replace('group: '+group, 'group: wrong-group'),
    yaml.replace('cancel-in-progress: false', 'cancel-in-progress: true'),
    yaml.replace('queue: max', 'queue: single'),
    yaml.replace('queue: max', 'queue: max\n      queue: single'),
    yaml.replace('    concurrency:\n', '    env:\n'),
    yaml.replace(/^    if:[^\n]*\n(?:^      .*\n)+/m, '    if: false\n'),
    yaml.replace('      contents: read', '      contents: write'),
    yaml.replace(/^jobs:/m, 'concurrency: global-queue\njobs:')
  ];
  for (const invalid of bad) {
    assert.ok(invalid !== yaml, 'negative fixture must change source');
    assert.throws(()=>assertJobQueue(invalid, job, group));
  }
}

for(const {file,job,group,cron} of workflows){
  test(file+' gates and queues only its actual job',()=>{
    const yaml=read(file);
    checkQueueRegression(yaml, job, group);
    assert.equal((yaml.match(/^      queue: max$/gm)||[]).length,1);
    assert.match(yaml,/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/);
    assert.match(yaml,/ZGMINI_AGENT_HANDOFF_ENABLED/);
    assert.ok(yaml.includes("- cron: '"+cron+" * * * *'"),'existing schedule unchanged');
    assert.doesNotMatch(yaml,/cancel-in-progress: true|runs-on: ubuntu-latest/);
  });
}

function reverseJobMapping(yaml,job,key) {
  const lines=yaml.split('\n');
  const start=lines.findIndex(line=>line.trimEnd()==='  '+job+':');
  assert.ok(start>=0,'fixture job missing');
  let stop=start+1;
  while(stop<lines.length&&!/^ {0,2}[^ #\t]/.test(lines[stop]))stop++;
  const at=lines.findIndex((line,i)=>i>start&&i<stop&&line.trimEnd()==='    '+key+':');
  assert.ok(at>start,'fixture mapping missing');
  let end=at+1;
  while(end<stop&&/^ {6}\S/.test(lines[end]))end++;
  assert.ok(end-at>2,'fixture has fewer than two keys');
  lines.splice(at+1,end-at-1,...lines.slice(at+1,end).reverse());
  return lines.join('\n');
}
test('active intake queue and permission mappings are order independent but remain exact',()=>{
  const queues=[
    ['agent-handoff-pc-failure-intake.yml','enqueue-confirmed-failures','agent-handoff-pc-failure-intake'],
    ['agent-handoff-writer-b-failure-intake.yml','enqueue-verified-writer-b-failures','agent-handoff-writer-b-failure-intake'],
    ['ci-failure-issue-intake.yml','record-verified-failure','ci-failure-issue-intake']
  ];
  for(const [file,job,group] of queues){
    const yaml=read(file),reordered=reverseJobMapping(yaml,job,'concurrency');
    assertJobQueueMapping(yaml,job,group);
    assertJobQueueMapping(reordered,job,group);
    assert.throws(()=>assertJobQueueMapping(reordered.replace('group: '+group,'group: wrong-group'),job,group));
    assert.throws(()=>assertJobQueueMapping(reordered.replace('cancel-in-progress: false','cancel-in-progress: true'),job,group));
  }
  for(const file of ['ci-approved-a-once.yml','ci-approved-writer-b-once.yml']){
    const yaml=read(file),job='verify-native-receiver',reordered=reverseJobMapping(yaml,job,'permissions');
    const check=source=>assertMapping(jobFields(source,job),'permissions',{contents:'read',actions:'read'});
    check(yaml);check(reordered);
    assert.throws(()=>check(reordered.replace('      contents: read','      contents: write')));
  }
});

test('source pushes cannot start redundant diagnostics while owner and 15-minute paths remain',()=>{
  for(const {file} of workflows.slice(0,2)){
    const yaml=read(file);
    assert.doesNotMatch(yaml,/^  push:/m);
    assert.doesNotMatch(yaml,/github\.event_name == 'push'/);
    assert.match(yaml,/^  schedule:/m);
    assert.match(yaml,/^  issues:/m);
    assert.match(yaml,/^  workflow_dispatch:/m);
  }
});

test('Proactive, Deep Diagnostics and Queue Board use independent groups',()=>{
  const names=workflows.map(({file,job})=>
    directFields(jobFields(read(file),job).get('concurrency') ?? '',6).get('group'));
  assert.deepEqual(names,['zgmini-proactive-diagnostics-ledger',
    'zgmini-deep-diagnostics-incidents','zgmini-handoff-control-board']);
  assert.equal(workflows[2].group,'zgmini-handoff-control-board');
});

test('single-PC pooled metadata retains existing triggers and permissions',()=>{
  for(const {file} of workflows){
    const yaml=read(file);
    assert.match(yaml,/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/);
    assert.doesNotMatch(yaml,/\bsecrets\.|\bwrangler\b|\bnpm install\b/);
    assert.ok(yaml.includes('github.repository =='));
    assert.ok(yaml.includes('github.event.repository.private == false'));
    assert.ok(yaml.includes('github.event.repository.id == 1442936296'));
    assert.ok(yaml.includes('github.event.repository.owner.id == 327938088'));
  }
});

test('independent selector and board have no completion trigger; full board follows selection success',()=>{
  const intake=read('agent-handoff.yml');
  const selector=read('agent-handoff-candidate-selector.yml');
  const board=read('agent-handoff-queue-board.yml');
  assert.match(intake,/^  issue_comment:/m);
  assert.doesNotMatch(selector,/^  workflow_run:/m);
  assert.doesNotMatch(selector,/github\.event\.workflow_run/);
  assert.match(selector,/^  workflow_dispatch:/m);
  assert.match(selector,/^  push:/m);
  assert.match(read('agent-handoff-pc-failure-intake.yml'),/workflows: \[ZGMINI PC Job\]/);
  assert.match(read('agent-handoff-writer-b-failure-intake.yml'),/workflows: \[ZGMINI Approved Writer B Source Overlay Once\]/);
  assert.doesNotMatch(board,/^  workflow_run:/m);
  assert.doesNotMatch(board,/github\.event\.workflow_run/);
  assert.match(board,/^  schedule:/m);
  assert.match(board,/^  workflow_dispatch:/m);
  const after=selector.slice(selector.indexOf('  authenticated-readonly-board-after-selection:'));
  assert.match(after,/needs: verify-and-select-candidates/);
  assert.match(after,/needs\.verify-and-select-candidates\.result == 'success'/);
  assert.match(after,/github\.ref == 'refs\/heads\/main'/);
  assertMapping(jobFields(selector,'authenticated-readonly-board-after-selection'),'permissions',{contents:'read',issues:'read','pull-requests':'read'});
  assert.doesNotMatch(after,/issues: write|contents: write|continue-on-error|always\(\)/);
  assertJobQueueMapping(selector,'authenticated-readonly-board-after-selection','zgmini-handoff-control-board');
  assert.equal(after.slice(after.indexOf('    runs-on:')),board.slice(board.indexOf('    runs-on:')));
  // Keep the schedule, explicit owner dispatch and labeled-event fallback.
  for(const file of ['agent-handoff-deep-diagnostics.yml',
    'agent-handoff-proactive-diagnostics.yml']){
    const yaml=read(file);
    assert.doesNotMatch(yaml,/^  workflow_run:/m);
    assert.doesNotMatch(yaml,/github.event.workflow_run/);
    assert.match(yaml,/^  schedule:/m);
    assert.match(yaml,/^  workflow_dispatch:/m);
    assert.match(yaml,/^  issues:/m);
    assert.match(yaml,/types: \[labeled\]/);
  }
  // Source completion remains independently observed by the two producers.
  // All candidate/board followups are now jobs rather than completion Runs.
});

test('009 admits only relevant events and serializes actual issue writers without dropping queued events',()=>{
 const yaml=read('agent-handoff.yml');
 assert.doesNotMatch(yaml,/^concurrency:/m);
 for(const job of ['route-sanitized-incident','record-verified-return','record-work-progress']){
   assertJobQueueMapping(yaml,job,'agent-handoff-${{ github.event.issue.number }}');
 }
 assert.equal((yaml.match(/^      queue: max$/gm)||[]).length,5);
 assert.match(yaml,/github\.event\.action == 'opened'/);
 assert.match(yaml,/github\.event\.action == 'labeled' && github\.event\.label\.name == 'agent-handoff'/);
 assert.doesNotMatch(yaml,/cancel-in-progress: true/);
});


const fixedIntakeRoute = steps => steps.replace('runs-on: [self-hosted, Windows, X64, zgmini-pc-control]', 'runs-on: [self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06]');

test('direct intake selection requires a successful original job, not merely a completed event',()=>{
 const intake=read('agent-handoff.yml');
 const follow=intake.slice(intake.indexOf('  verify-and-select-after-intake:'));
 const selection=follow.slice(0,follow.indexOf('  authenticated-readonly-board-after-selection:'));
 const board=follow.slice(follow.indexOf('  authenticated-readonly-board-after-selection:'));
 assert.match(selection,/needs: \[route-sanitized-incident, record-verified-return, record-work-progress\]/);
 assert.match(selection,/!cancelled\(\) && !failure\(\)/);
 for(const job of ['route-sanitized-incident','record-verified-return','record-work-progress'])
   assert.ok(selection.includes("needs."+job+".result == 'success'"));
 assert.match(selection,/github\.ref == 'refs\/heads\/main'/);
 assert.match(selection,/github\.actor == 'ansqhd5774-Choi'/);
 assert.match(selection,/vars\.ZGMINI_AGENT_HANDOFF_ENABLED == 'true'/);
 assertJobQueueMapping(intake,'verify-and-select-after-intake','zgmini-handoff-candidate-selector');
 assert.match(board,/needs: \[route-sanitized-incident, record-verified-return, record-work-progress, verify-and-select-after-intake\]/);
 assert.match(board,/!cancelled\(\) && !failure\(\)/);
 assert.match(board,/needs\.verify-and-select-after-intake\.result == 'skipped'/);
 for(const job of ['route-sanitized-incident','record-verified-return','record-work-progress']){
   assert.ok(selection.includes("needs."+job+".outputs.selection_reused != 'true'"));
   assert.ok(board.includes("needs."+job+".outputs.selection_reused == 'true'"));
 }
 assert.match(board,/needs\.verify-and-select-after-intake\.result == 'success'/);
   assertMapping(jobFields(intake,'authenticated-readonly-board-after-selection'),'permissions',{contents:'read',issues:'read','pull-requests':'read'});
 assert.doesNotMatch(board,/issues: write|contents: write|always\(\)|continue-on-error/);
   assertJobQueueMapping(intake,'authenticated-readonly-board-after-selection','zgmini-handoff-control-board');
 const source=read('agent-handoff-candidate-selector.yml');
 const sourceSelection=source.slice(source.indexOf('    runs-on:'),source.indexOf('  # Preserve full board readback'));
 assert.equal(selection.slice(selection.indexOf('    runs-on:')),fixedIntakeRoute(sourceSelection));
 assert.equal(board.slice(board.indexOf('    runs-on:')),fixedIntakeRoute(read('agent-handoff-queue-board.yml').slice(read('agent-handoff-queue-board.yml').indexOf('    runs-on:'))));
});


test('PC and Writer B followups require successful independent intake and preserve isolated read/write scopes',()=>{
 const source=read('agent-handoff-candidate-selector.yml');
 const selectionSteps=source.slice(source.indexOf('    runs-on:'),source.indexOf('  # Preserve full board readback'));
 const boardSteps=read('agent-handoff-queue-board.yml').slice(read('agent-handoff-queue-board.yml').indexOf('    runs-on:'));
 for(const [file,job] of [['agent-handoff-pc-failure-intake.yml','enqueue-confirmed-failures'],['agent-handoff-writer-b-failure-intake.yml','enqueue-verified-writer-b-failures']]){
   const yaml=read(file),follow=yaml.slice(yaml.indexOf('  verify-and-select-after-failure-intake:'));
   const selection=follow.slice(0,follow.indexOf('  authenticated-readonly-board-after-selection:'));
   const board=follow.slice(follow.indexOf('  authenticated-readonly-board-after-selection:')).split('  report-public-controller-guard:\n')[0];
   assert.ok(selection.includes('needs: '+job));
   assert.ok(selection.includes("needs."+job+".result == 'success'"));
   assert.match(selection,/vars\.ZGMINI_AGENT_HANDOFF_ENABLED == 'true'/);
   assert.match(selection,/github\.actor == 'ansqhd5774-Choi'/);
   assert.match(selection,/github\.ref == 'refs\/heads\/main'/);
   assertJobQueueMapping(yaml,'verify-and-select-after-failure-intake','zgmini-handoff-candidate-selector');
   assertMapping(jobFields(yaml,'verify-and-select-after-failure-intake'),'permissions',{contents:'read',issues:'write'});
   assert.ok(board.includes('needs: ['+job+', verify-and-select-after-failure-intake]'));
   assert.match(board,/!cancelled\(\) && !failure\(\)/);
   assert.ok(selection.includes("needs."+job+".outputs.selection_reused != 'true'"));
   assert.ok(board.includes("needs."+job+".outputs.selection_reused == 'true'"));
   assert.match(board,/needs\.verify-and-select-after-failure-intake\.result == 'skipped'/);
   assert.match(board,/needs\.verify-and-select-after-failure-intake\.result == 'success'/);
   assertMapping(jobFields(yaml,'authenticated-readonly-board-after-selection'),'permissions',{contents:'read',issues:'read','pull-requests':'read'});
   assert.doesNotMatch(board,/issues: write|contents: write|continue-on-error|always\(\)/);
   assertJobQueueMapping(yaml,'authenticated-readonly-board-after-selection','zgmini-handoff-control-board');
   assert.equal(selection.slice(selection.indexOf('    runs-on:')),fixedIntakeRoute(selectionSteps));
   assert.equal(board.slice(board.indexOf('    runs-on:')).trimEnd(),fixedIntakeRoute(boardSteps).trimEnd());
 }
});


test('no-op proof never blocks the original intake or bypasses a required selection',()=>{
 for(const [file,job] of [['agent-handoff-pc-failure-intake.yml','enqueue-confirmed-failures'],['agent-handoff-writer-b-failure-intake.yml','enqueue-verified-writer-b-failures']]){
  const yaml=read(file),original=yaml.slice(0,yaml.indexOf('  # Keep original intake independent'));
  assert.match(original,/selection_reused: \$\{\{ steps\.selection-noop\.outcome == 'success' && steps\.selection-noop\.outputs\.reusable == 'true' && 'true' \|\| 'false' \}\}/);
  const proof=original.slice(original.indexOf('      - name: Verify all pending selection receipts'));
  assert.match(proof,/id: selection-noop/);
  assert.match(proof,/github\.event_name == 'workflow_run'/);
  assert.match(proof,/vars\.ZGMINI_AGENT_HANDOFF_ENABLED == 'true'/);
  assert.match(proof,/continue-on-error: true/);
  assert.match(proof,/run: node agent-handoff\/queue-dispatcher\.mjs --verify-noop/);
  assert.doesNotMatch(proof,/actions: write|issues: write|pull-requests: write|schedule:/);
  const after=yaml.slice(yaml.indexOf('  authenticated-readonly-board-after-selection:'));
  assert.ok(after.includes("needs."+job+".result == 'success'"));
  assert.match(after,/vars\.ZGMINI_AGENT_HANDOFF_ENABLED == 'true'/);
 }
});


test('direct intake keeps all three optional proofs read-only and falls back on failure',()=>{
 const yaml=read('agent-handoff.yml');
 const original=yaml.slice(0,yaml.indexOf('  # Continue only after'));
 assert.equal((original.match(/id: selection-noop/g)||[]).length,3);
 assert.equal((original.match(/continue-on-error: true/g)||[]).length,3);
 assert.equal((original.match(/run: node agent-handoff\/queue-dispatcher\.mjs --verify-noop/g)||[]).length,3);
 assert.equal((original.match(/steps\.selection-noop\.outcome == 'success' && steps\.selection-noop\.outputs\.reusable == 'true'/g)||[]).length,3);
 assert.equal((original.match(/if: github\.ref == 'refs\/heads\/main'/g)||[]).length,3);
});


test('direct handoff workflow grants only the original permissions to each admitted job',()=>{
 const yaml=read('agent-handoff.yml');
 assert.match(yaml,/^permissions: \{\}$/m);
 const route=yaml.slice(yaml.indexOf('  route-sanitized-incident:'),yaml.indexOf('  record-verified-return:'));
 assertMapping(jobFields(yaml,'route-sanitized-incident'),'permissions',{contents:'read',issues:'write'});
 assert.doesNotMatch(route,/actions: write|contents: write|pull-requests: write/);
});

test('Public intake, progress and return require exact Owner repository and Issue identities',()=>{
 const yaml=read('agent-handoff.yml');
 for(const name of ['route-sanitized-incident','record-verified-return','record-work-progress']){
  const start=yaml.indexOf('  '+name+':\n');
  assert.notEqual(start,-1,name+' job missing');
  const tail=yaml.slice(start+1);
  const next=tail.search(/\n  [a-z][a-z0-9-]*:\n/);
  const block=next<0?tail:tail.slice(0,next);
  for(const required of [
   "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
   'github.event.repository.id == 1442936296',
   'github.event.repository.owner.id == 327938088',
   "github.actor == 'ansqhd5774-Choi'",
   'github.event.issue.user.id == 327938088',
   "vars.ZGMINI_AGENT_HANDOFF_ENABLED == 'true'"
  ]) assert.ok(block.includes(required),name+' missing '+required);
  assert.match(block,/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06\]/);
  assert.doesNotMatch(block,/contents: write|actions: write|pull-requests: write|secrets\./);
 }
});



test('raw JSON schema envelopes alone can wake result and work-progress parsers',()=>{
 const yaml=read('agent-handoff.yml');
 const returnStart=yaml.indexOf('  record-verified-return:\n');
 const progressStart=yaml.indexOf('  record-work-progress:\n');
 const followStart=yaml.indexOf('  verify-and-select-after-intake:\n');
 assert.ok(returnStart>=0&&progressStart>returnStart&&followStart>progressStart);
 const returned=yaml.slice(returnStart,progressStart);
 const progress=yaml.slice(progressStart,followStart);
 assert.match(returned,/startsWith\(github\.event\.comment\.body, '\{'\)/);
 assert.match(progress,/startsWith\(github\.event\.comment\.body, '\{'\)/);
 assert.match(returned,/ZGMINI_AGENT_HANDOFF_RESULT_V1/);
 assert.match(returned,/ZGMINI_AGENT_HANDOFF_DIAGNOSIS_V1/);
 assert.match(progress,/ZGMINI_HANDOFF_WORK_UPDATE_V1/);
 // Human-readable Markdown may mention a schema marker, but must not satisfy
 // the raw-JSON prefix gate and therefore must not start a JSON parser job.
 const markdown='## Actual Owner diagnostic\n\nZGMINI_AGENT_HANDOFF_DIAGNOSIS_V1';
 assert.equal(markdown.startsWith('{'),false);
 const json=JSON.stringify({schema:'ZGMINI_HANDOFF_WORK_UPDATE_V1'});
 assert.equal(json.startsWith('{'),true);
});

test('Public PR Evidence runs on authenticated PR updates without a human approval label',()=>{
 const yaml=read('agent-handoff-pr-evidence.yml');
 for(const required of [
  "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
  'github.event.repository.id == 1442936296',
  'github.event.repository.owner.id == 327938088',
  "github.event.pull_request.base.ref == 'main'",
  "github.event.pull_request.user.login == 'ansqhd5774-Choi'",
  'github.event.pull_request.user.id == 327938088',
  'github.event.pull_request.head.repo.full_name == github.repository',
  'github.event.pull_request.head.repo.id == 1442936296',
  "github.actor == 'ansqhd5774-Choi'",
  'runs-on: windows-latest',
  'contents: read',
  'ref: ${{ github.event.pull_request.head.sha }}',
  'persist-credentials: false'
 ])assert.ok(yaml.includes(required),required);
 assert.match(yaml,/^  pull_request:\s*\n\s*types: \[opened, synchronize, reopened\]/m);
 assert.doesNotMatch(yaml,/github\.event\.label|contains\(github\.event\.pull_request\.labels/);
 assertJobQueueMapping(yaml,'handoff-source-tests','zgmini-handoff-ci-${{ github.event.pull_request.number }}-${{ github.event.pull_request.head.sha }}');
 assert.doesNotMatch(yaml,/self-hosted|zgmini-handoff-ci-isolated|pull_request_target|issues: write|actions: write|secrets\./);
});

test('guard reporter keeps owner gates and GitHub-only existing-run reconciliation',()=>{
 const yaml=read('agent-handoff-pc-failure-intake.yml');
 const parts=yaml.split('  report-public-controller-guard:\n');assert.equal(parts.length,2);
 const job=parts[1];
 for(const gate of ["github.event_name == 'workflow_run'","github.event.repository.private == false","github.event.repository.id == 1442936296","github.event.repository.owner.id == 327938088","github.event.workflow_run.workflow_id == 404502862","github.event.workflow_run.actor.id == 327938088","github.event.workflow_run.actor.login == 'ansqhd5774-Choi'","github.event.workflow_run.head_repository.id == 1442936296","github.event.workflow_run.head_branch == 'main'","github.event.workflow_run.run_attempt == 1","github.event.workflow_run.event == 'issues'","github.event.workflow_run.conclusion == 'failure'","github.ref == 'refs/heads/main'"])assert.ok(job.includes(gate),gate);
 for(const gate of ["github.event_name == 'workflow_dispatch'","inputs.confirmation == 'observe-completed-pc-run'","github.actor_id == 327938088","github.actor == 'ansqhd5774-Choi'"])assert.ok(job.includes(gate),gate);
 assertMapping(jobFields(yaml,'report-public-controller-guard'),'permissions',{contents:'read',actions:'read',issues:'write'});
 assert.match(job,/runs-on: ubuntu-24.04/);assert.match(job,/cancel-in-progress: false/);
 assert.ok(job.includes('group: public-pc-guard-report-${{ github.event.workflow_run.id || inputs.source_run_id }}-${{ github.event.workflow_run.run_attempt || 1 }}'));
 assert.match(job,/run: node agent-handoff\/public-pc-guard-report-cli.mjs/);
 assert.doesNotMatch(job,/needs:|self-hosted|contents: write|actions: write|pull-requests: write|continue-on-error/);
});


test('PR handoff evidence uses Node24 pins and keeps hosted read-only boundaries',()=>{
 const yaml=read('agent-handoff-pr-evidence.yml');
 for(const fixed of [
  'runs-on: windows-latest',
  'permissions:',
  'contents: read',
  'ref: ${{ github.event.pull_request.head.sha }}',
  'persist-credentials: false',
  'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  'actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444',
  "node-version: '22'",
  'package-manager-cache: false'
 ])assert.ok(yaml.includes(fixed),'required: '+fixed);
 for(const forbidden of [
  'actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
  'actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020',
  'self-hosted','contents: write','issues: write'
 ])assert.ok(!yaml.includes(forbidden),'forbidden: '+forbidden);
});

test('two recurring handoff diagnostic workflows use Node24 pinned actions without changing owner guards',()=>{
 for(const file of ['agent-handoff-deep-diagnostics.yml','agent-handoff-proactive-diagnostics.yml']){
  const yaml=read(file);
  assert.equal((yaml.match(/actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/g)||[]).length,1);
  assert.equal((yaml.match(/actions\/setup-node@a0853c24544627f65ddf259abe73b1d18a591444/g)||[]).length,1);
  assert.doesNotMatch(yaml,/actions\/checkout@11d5960a326750d5838078e36cf38b85af677262|actions\/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020/);
  assert.match(yaml,/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/);
  assert.match(yaml,/ref: main/);
  assert.match(yaml,/persist-credentials: false/);
  assert.match(yaml,/node-version: '22'/);
  assert.match(yaml,/ZGMINI_AGENT_HANDOFF_ENABLED/);
  assert.match(yaml,/github.ref == 'refs\/heads\/main'/);
  assert.match(yaml,/issues: write/);
  assert.doesNotMatch(yaml,/contents: write|actions: write|pull-requests: write/);
 }
});

test('PR evidence scope only skips proven report or independent fixture edits',async()=>{
 const {handoffScope,resolveHandoffScope,hasIndependentCoverage}=await import('../tools/handoff-pr-source-scope.mjs');
 const base='a'.repeat(40),head='b'.repeat(40);
 const repo={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'};
 const event={repository:repo,pull_request:{base:{sha:base,ref:'main',repo},head:{sha:head,repo}}};
 const report={filename:'docs/CI_FAILURE_LEDGER_20261129.md',status:'modified'};
 const otherReport={filename:'docs/CI_R1_R2_FINAL_LIST_20261126.md',status:'modified'};
 const proof={status:'ahead',base_commit:{sha:base},merge_base_commit:{sha:base},
  behind_by:0,ahead_by:1,total_commits:1,commits:[{sha:head}],files:[report]};
 assert.equal(handoffScope(proof,base,head),'NOT_APPLICABLE');
 assert.equal(handoffScope({...proof,files:[report,otherReport]},base,head),'NOT_APPLICABLE');
 const independent={filename:'tests/maintenance-preflight-readonly.test.mjs',status:'modified'};
 const {PUBLIC_INTAKE_REGRESSION}=await import('../ci-approval/public-completed-run-observe.mjs');
 const intakeBlob=PUBLIC_INTAKE_REGRESSION.blobSha;
 const windowsBlob='db0c2955376eb1e9710c93d9dde1b0a319a48b51';
 assert.equal(hasIndependentCoverage(intakeBlob,windowsBlob),true);
 assert.equal(hasIndependentCoverage('46e0b03f39892306e68d7ad046f9859ae997acb2',windowsBlob),false);
 assert.equal(hasIndependentCoverage('c'.repeat(40),windowsBlob),false);
 assert.equal(hasIndependentCoverage(intakeBlob,null),false);
 assert.equal(handoffScope({...proof,files:[independent]},base,head),'FULL_EXISTING');
 assert.equal(handoffScope({...proof,files:[independent]},base,head,true),'INDEPENDENT_TEST_ONLY');
 for(const files of [[independent,report],[otherReport,independent,report]]){
  assert.equal(handoffScope({...proof,files},base,head,true),'INDEPENDENT_TEST_ONLY');
  assert.equal(handoffScope({...proof,files},base,head,false),'FULL_EXISTING');
 }
 assert.equal(handoffScope({...proof,files:[independent,report,otherReport,{filename:'tests/engine.test.mjs',status:'modified'}]},base,head,true),'FULL_EXISTING');
 assert.equal(handoffScope({...proof,files:[independent,independent,report]},base,head,true),'FULL_EXISTING');
 assert.equal(await resolveHandoffScope({event,checkoutHead:head,compare:async()=>({...proof,files:[independent]}),independentCoverage:true}),'INDEPENDENT_TEST_ONLY');
 for(const files of [
  [independent,{filename:'tools/maintenance-preflight-readonly.mjs',status:'modified'}],
  [{...independent,status:'added'}],
  [{...independent,status:'removed'}],
  [{...independent,status:'renamed',previous_filename:'tests/engine.test.mjs'}],
  [{filename:'tests/other.test.mjs',status:'modified'}],
  [{filename:'tests/engine.test.mjs',status:'modified'}],
  [{filename:'tests/agent-handoff.test.mjs',status:'modified'}]
 ])assert.equal(handoffScope({...proof,files},base,head,true),'FULL_EXISTING');
 for(const changed of [
  {...proof,files:[]},{...proof,files:[report,report]},
  {...proof,files:[{...report,status:'renamed',previous_filename:'controller/engine.mjs'}]},
  {...proof,files:[{...report,status:'removed'}]},
  {...proof,files:[{...report,status:'added'}]},
  {...proof,files:[report,{filename:'controller/engine.mjs',status:'modified'}]},
  {...proof,files:[{filename:'docs/runtime.md',status:'modified'}]},
  {...proof,files:[{filename:'tools/handoff-pr-source-scope.mjs',status:'modified'}]},
  {...proof,files:[{filename:'.github/workflows/agent-handoff-pr-evidence.yml',status:'modified'}]},
  {...proof,total_commits:101,ahead_by:101},
  {...proof,commits:[]},{...proof,commits:[{sha:base}]},
  {...proof,merge_base_commit:{sha:'c'.repeat(40)}},null
 ])assert.equal(handoffScope(changed,base,head),'FULL_EXISTING');
 assert.equal(await resolveHandoffScope({event,checkoutHead:head,compare:async()=>proof}),'NOT_APPLICABLE');
 let reads=0;
 const coverage=async()=>{reads++;return true;};
 assert.equal(await resolveHandoffScope({event,checkoutHead:head,compare:async()=>proof,independentCoverage:coverage}),'NOT_APPLICABLE');
 assert.equal(await resolveHandoffScope({event,checkoutHead:head,compare:async()=>({...proof,files:[{filename:'tools/example.mjs',status:'modified'}]}),independentCoverage:coverage}),'FULL_EXISTING');
 assert.equal(reads,0);
 assert.equal(await resolveHandoffScope({event,checkoutHead:head,compare:async()=>({...proof,files:[independent]}),independentCoverage:coverage}),'INDEPENDENT_TEST_ONLY');
 assert.equal(reads,1);
 assert.equal(await resolveHandoffScope({event,checkoutHead:head,compare:async()=>({...proof,files:[report,otherReport,independent]}),independentCoverage:coverage}),'INDEPENDENT_TEST_ONLY');
 assert.equal(reads,2);
 assert.equal(await resolveHandoffScope({event,checkoutHead:head,compare:async()=>({...proof,files:[report,independent]}),independentCoverage:false}),'FULL_EXISTING');
 assert.equal(await resolveHandoffScope({event,checkoutHead:head,compare:async()=>({...proof,files:[independent]}),independentCoverage:async()=>{throw Error('offline');}}),'FULL_EXISTING');
 assert.equal(await resolveHandoffScope({event,checkoutHead:base,compare:async()=>proof}),'FULL_EXISTING');
 assert.equal(await resolveHandoffScope({event,checkoutHead:head,compare:async()=>{throw Error('offline');}}),'FULL_EXISTING');
 const yaml=read('agent-handoff-pr-evidence.yml');
 assert.match(yaml,/id: handoff-scope\s*\n\s*continue-on-error: true/);
 assert.equal((yaml.match(/if: steps\.handoff-scope\.outcome != 'success' \|\| \(steps\.handoff-scope\.outputs\.mode != 'NOT_APPLICABLE' && steps\.handoff-scope\.outputs\.mode != 'INDEPENDENT_TEST_ONLY'\)/g)||[]).length,1);
 assert.ok(yaml.includes("if: ${{ !cancelled() && steps.checkout.outcome == 'success' && steps.node.outcome == 'success' && (steps.handoff-scope.outcome != 'success' || (steps.handoff-scope.outputs.mode != 'NOT_APPLICABLE' && steps.handoff-scope.outputs.mode != 'INDEPENDENT_TEST_ONLY')) }}"));
 assert.match(yaml,/NOT_APPLICABLE - only reviewed historical report files changed; no handoff tests executed/);
 assert.match(yaml,/INDEPENDENT_TEST_ONLY - maintenance preflight fixture is covered by its existing source CI; no handoff tests executed/);
 assert.doesNotMatch(yaml,/paths-ignore:|^\s+paths:/m);
});
