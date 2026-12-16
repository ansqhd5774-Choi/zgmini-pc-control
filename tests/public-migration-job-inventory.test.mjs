import {parseJobBlocks} from '../tools/development-job-inventory.mjs';
import './mixed-public-private-admission.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../.github/workflows/', import.meta.url);
const names = fs.readdirSync(root).filter(name => /\.ya?ml$/i.test(name)).sort();
const read = name => fs.readFileSync(new URL(name, root), 'utf8');
const readSource = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8');
import {resolveRuntimeAuditScope,scopedRuntimeFindings} from '../tools/workflow-action-runtime-inventory.mjs';
const runtimeScope=resolveRuntimeAuditScope();
function scopedRuntimeInventory(inventory){
 const result=scopedRuntimeFindings(inventory,runtimeScope);
 if(result.independent.length) console.log('Independent Action runtime findings (full audit retained): '+JSON.stringify(result.independent));
 return result;
}


test('self-hosted Jobs without Private predicates retain explicit Owner or dependency admission', () => {
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const unguarded = inventory.filter(row =>
    row.selfHosted && row.privacyClass === 'no-private-predicate');
  assert.deepEqual(
    unguarded.map(row => `${row.file}#${row.job}`).sort(),
    [
      'agent-handoff-candidate-selector.yml#authenticated-readonly-board-after-selection',
      'single-operating-pc-readonly.yml#verify-operating-seat'
    ].sort()
  );

  const selector = read('agent-handoff-candidate-selector.yml');
  assert.ok(selector.includes('github.event.repository.id == 1442936296'));
  assert.ok(selector.includes('github.event.repository.owner.id == 327938088'));
  assert.ok(selector.includes("github.actor == 'ansqhd5774-Choi'"));
  assert.ok(selector.includes('needs: verify-and-select-candidates'));
  assert.ok(selector.includes("needs.verify-and-select-candidates.result == 'success'"));
  assert.ok(selector.includes("github.ref == 'refs/heads/main'"));

  const singlePc = read('single-operating-pc-readonly.yml');
  assert.ok(singlePc.includes('on:\n  workflow_dispatch:'));
  assert.ok(singlePc.includes("github.repository_id == '1442936296'"));
  assert.ok(singlePc.includes("github.repository_owner_id == '327938088'"));
  assert.ok(singlePc.includes("github.actor == 'ansqhd5774-Choi'"));
  assert.ok(singlePc.includes("github.ref == 'refs/heads/main'"));
  assert.ok(singlePc.includes('github.run_attempt == 1'));
  assert.ok(!/^  (issues|pull_request|push|schedule):/m.test(singlePc));
});

test('Public self-hosted admission pins immutable Owner or GitHub Bot actor IDs', () => {
  const selector = read('agent-handoff-candidate-selector.yml');
  assert.equal(selector.split('github.actor_id == 327938088').length - 1, 3);

  const board = read('agent-handoff-queue-board.yml');
  assert.equal(board.split('github.actor_id == 327938088').length - 1, 2);

  const intake = read('agent-handoff.yml');
  assert.equal(intake.split('github.actor_id == 327938088').length - 1, 10);


  const nativeWriterB = read('ci-approved-writer-b-once.yml');
  assert.ok(nativeWriterB.includes('github.event.sender.id == 41898282'));
  assert.ok(nativeWriterB.includes("github.actor == 'github-actions[bot]'"));
  assert.ok(nativeWriterB.includes("vars.ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED == 'true'"));
  assert.ok(nativeWriterB.includes("vars.ZGMINI_CI_NATIVE_WRITER_B_EXEC_ENABLED == 'true'"));

  const writerFailureIntake = read('agent-handoff-writer-b-failure-intake.yml');
  const parsedWriterFailureJobs = parseJobBlocks(writerFailureIntake, 'agent-handoff-writer-b-failure-intake.yml')
    .filter(row => [
      'enqueue-verified-writer-b-failures',
      'verify-and-select-after-failure-intake',
      'authenticated-readonly-board-after-selection'
    ].includes(row.job));
  assert.equal(parsedWriterFailureJobs.length, 3);
  assert.ok(parsedWriterFailureJobs.every(row => row.actorId),
    'workflow_run.actor.id must count as immutable Owner actor provenance in every dependent Mixed Job');

  const failureIntake = read('ci-failure-issue-intake.yml');
  assert.ok(failureIntake.includes('github.event.workflow_run.actor.id == 41898282'));
});

test('every remaining Private-only Job has an explicit source-grounded disposition', () => {
  const fixture = JSON.parse(fs.readFileSync(
    new URL('./fixtures/public-migration-private-job-dispositions.json', import.meta.url),
    'utf8'
  ));
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const privateRows = inventory.filter(row => row.privacyClass === 'private-guard-only');
  const actual = privateRows.map(row => `${row.file}#${row.job}`).sort();
  const declared = fixture.dispositions.map(row => `${row.file}#${row.job}`).sort();

  assert.equal(fixture.schema, 'ZGMINI_PUBLIC_MIGRATION_PRIVATE_JOB_DISPOSITION_V1');
  assert.deepEqual(declared, actual);
  assert.equal(new Set(declared).size, declared.length);
  assert.ok(fixture.dispositions.every(row =>
    ['preserve-private', 'preserve-private-and-disabled'].includes(row.action) &&
    typeof row.class === 'string' && row.class.length > 3 &&
    typeof row.evidence === 'string' && row.evidence.length >= 40
  ));

  const publicIntake = read('ci-approval-event-intake.yml');
  assert.ok(publicIntake.includes('observe-public-publication:'));
  assert.ok(publicIntake.includes('runs-on: ubuntu-24.04'));

  const publicShared = read('pc-shared-issue-admission.yml');
  assert.ok(publicShared.includes('public-inspect-known-approval-issue:'));
  assert.ok(publicShared.includes('runs-on: ubuntu-24.04'));

  const pcJob = read('pc-job.yml');
  assert.ok(pcJob.includes('public-approved-a:'));

  const manualB = read('pc-inflation-official-manual-b-once.yml');
  assert.ok(manualB.includes('Do NOT enable until a reviewed B manifest'));
  assert.ok(manualB.includes("vars.ZGMINI_INFLATION_MANUAL_B_ENABLED == 'true'"));

  const publicationB = read('pc-publication-b.yml');
  assert.ok(publicationB.includes('PROPOSAL ONLY'));
  assert.ok(publicationB.includes("vars.ZGMINI_B_PUBLICATION_APPLY_ENABLED == 'true'"));

  for (const row of fixture.dispositions.filter(x =>
    x.class.includes('host-effect') || x.class.includes('publisher-effect') ||
    x.class.includes('data-effect') || x.class.includes('task-effect'))) {
    assert.ok(read(row.file).includes('github.event.repository.private == true'),
      `effect path lost its Private guard: ${row.file}#${row.job}`);
  }
});


test('all 35 Mixed Jobs trace to their actual execution entrypoints and focused tests', () => {
  const fixture = JSON.parse(fs.readFileSync(
    new URL('./fixtures/public-migration-mixed-job-traces.json', import.meta.url), 'utf8'));
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const mixed = inventory.filter(row => row.privacyClass === 'private-plus-public-branch');
  assert.deepEqual(
    fixture.traces.map(row => row.file + '#' + row.job).sort(),
    mixed.map(row => row.file + '#' + row.job).sort(),
    'trace fixture must cover every current Mixed Job exactly once'
  );
  const rawJobs = file => {
    const lines = read(file).split(/\r?\n/);
    const jobsIndex = lines.findIndex(line => /^jobs:\s*$/.test(line));
    const rows = [];
    let current = null;
    for (const line of lines.slice(jobsIndex + 1)) {
      const match = line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
      if (match) {
        if (current) rows.push(current);
        current = {id:match[1], lines:[]};
      } else if (current) {
        if (/^\S/.test(line) && line.trim()) break;
        current.lines.push(line);
      }
    }
    if (current) rows.push(current);
    return rows.map(row => ({id:row.id,block:row.lines.join('\n')}));
  };
  for (const item of fixture.traces) {
    const raw = rawJobs(item.file).find(row => row.id === item.job)?.block ?? '';
    assert.ok(raw, 'missing raw Mixed Job ' + item.file + '#' + item.job);
    const command = raw.replaceAll('\\\\','/').replaceAll('\\','/');
    for (const entry of item.entry) {
      assert.ok(fs.existsSync(new URL('../' + entry, import.meta.url)),
        item.file + '#' + item.job + ': entrypoint source missing: ' + entry);
      const normalized = entry.replaceAll('\\\\','/').replaceAll('\\','/');
      assert.ok(command.includes(normalized) || command.includes(normalized.split('/').at(-1)),
        item.file + '#' + item.job + ': Workflow no longer invokes traced entrypoint ' + entry);
    }
    assert.ok(item.tests.length > 0, item.file + '#' + item.job + ': focused test mapping is empty');
    for (const testFile of item.tests) {
      assert.ok(fs.existsSync(new URL('../' + testFile, import.meta.url)),
        item.file + '#' + item.job + ': mapped focused test missing: ' + testFile);
      const source = fs.readFileSync(new URL('../' + testFile, import.meta.url), 'utf8');
      assert.ok(source.trim().length > 0, item.file + '#' + item.job + ': mapped test is empty');
    }
  }
});

test('all 16 Private-only Jobs trace to their actual host entrypoint and a focused regression test', () => {
  const trace = [
    {file:'ci-approval-event-intake.yml',job:'observe-source-completion',entry:['ci-approval/completed-run-intake.mjs'],tests:['ci-approval-completed-run-intake.test.mjs']},
    {file:'ci-approved-a-once.yml',job:'verify-native-receiver',entry:['ci-approval\\native-receiver-observe.mjs','ci-approval\\native-a-execute.mjs'],tests:['ci-native-receiver-contract.test.mjs','ci-native-receiver-observe.test.mjs','ci-native-a-execute.test.mjs']},
    {file:'cnn-sidecar-b-once.yml',job:'cnn-sidecar-approved-onefile',entry:['sidecar-b\\preflight.mjs','sidecar-b\\entry.mjs'],tests:['cnn-sidecar-source-split.test.mjs']},
    {file:'pc-approved-runtime-b-once.yml',job:'approved-runtime-b',entry:['direct-writer-b\\configured-source-pin.mjs','direct-writer-b\\report.mjs'],tests:['direct-writer-b-bea-native-source-once.test.mjs']},
    {file:'pc-approved-runtime-b-once.yml',job:'r47-cmd-onefile-b',entry:['task-cmd-b\\source-pin.mjs','task-cmd-b\\windows-adapter.mjs'],tests:['r47-cmd-approval-intake.test.mjs','r47-cmd-onefile-cas.test.mjs','r47-cmd-windows-boundary.test.mjs']},
    {file:'pc-approved-runtime-b-once.yml',job:'w05-r304-service-bls-once',entry:['w05-r304-service-b\\once.mjs','w05-r304-service-b\\report.mjs'],tests:['w05-r304-report-recovery.test.mjs']},
    {file:'pc-employment-r6-registered-data-once.yml',job:'r6-registered-b',entry:['r6-registered-data-b\\operation.mjs','r6-registered-data-b\\report.mjs'],tests:['employment-r6-controller-integration.test.mjs','r6-candidate-isolated-recovery.test.mjs']},
    {file:'pc-er1-nov-forecast-publish.yml',job:'saved-forecast-publish',entry:['er1-nov-forecast-publish-entry.mjs'],tests:['er1-nov-forecast-publish-entry.test.mjs','er1-nov-forecast-b-core.test.mjs']},
    {file:'pc-inflation-official-manual-b-once.yml',job:'inflation-official-manual-b',entry:['inflation-manual-b\\windows-adapter.mjs'],tests:['inflation-19-inventory-b-once.test.mjs'],disabledOnly:true},
    {file:'pc-job.yml',job:'approved-pc-job',entry:['controller\\entry.mjs','controller\\preimage-manifest-stager.mjs'],tests:['pc-job-late-label-intake.test.mjs']},
    {file:'pc-publication-b.yml',job:'approved-publication-b',entry:['tools\\publication-preflight.mjs','tools\\publication-executor.mjs'],tests:['publication-preflight.test.mjs','publication-executor.test.mjs','publication-contract.test.mjs'],disabledOnly:true},
    {file:'pc-shared-issue-admission.yml',job:'inspect-known-approval-issue',entry:['shared-resource\\issue-admission-report.mjs'],tests:['shared-resource-issue-admission.test.mjs','shared-resource-lifecycle.test.mjs']},
    {file:'pc-theme-r54-evidence-once.yml',job:'r54-raw-evidence-once',entry:['r54-evidence-once\\entry.mjs'],tests:['theme-r54-evidence-once.test.mjs','r54-b-one-shot-command.test.mjs']},
    {file:'pc-watchdog-b-upgrade-once.yml',job:'watchdog-b-approved-only',entry:['watchdog-b\\upgrade.mjs','watchdog-b\\report.mjs'],tests:['watchdog-b-upgrade.test.mjs','watchdog-protected-drift.test.mjs']},
    {file:'pc-watchdog-guardian-activate-once.yml',job:'guardian-watchdog-activation-b',entry:['watchdog-b\\guardian-activation.mjs'],tests:['watchdog-guardian-activation.test.mjs','watchdog-guardian-r6-activation.test.mjs']},
    {file:'pc-writer-b-source-once.yml',job:'writer-source-approved-b',entry:['writer-b\\preflight.mjs','writer-b\\windows-adapter.mjs'],tests:['writer-b-shared-25-regression.test.mjs','w03-r179-stored-handoff.test.mjs','w05-r304-report-recovery.test.mjs']}
  ];
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const rawJobs = file => {
    const lines = read(file).split(/\r?\n/);
    const jobsIndex = lines.findIndex(line => /^jobs:\s*$/.test(line));
    const rows = [];
    let current = null;
    for (const line of lines.slice(jobsIndex + 1)) {
      const match = line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
      if (match) {
        if (current) rows.push(current);
        current = { id: match[1], lines: [] };
      } else if (current) {
        if (/^\S/.test(line) && line.trim()) break;
        current.lines.push(line);
      }
    }
    if (current) rows.push(current);
    return rows.map(row => ({ id: row.id, block: row.lines.join('\n') }));
  };
  const actualPrivate = inventory.filter(row => row.privacyClass === 'private-guard-only');
  assert.deepEqual(
    trace.map(x => x.file + '#' + x.job).sort(),
    actualPrivate.map(x => x.file + '#' + x.job).sort(),
    'every and only Private-only Job must have a concrete source/test trace'
  );
  for (const item of trace) {
    const row = inventory.find(x => x.file === item.file && x.job === item.job);
    assert.ok(row, 'missing ' + item.file + '#' + item.job);
    const workflowJobs = rawJobs(item.file);
    const raw = workflowJobs.find(x => x.id === item.job)?.block ?? '';
    assert.ok(raw, 'could not extract raw Job block for ' + item.file + '#' + item.job);
    assert.equal(row.selfHosted, true, item.file + '#' + item.job + ' must remain an explicit host-local Job');
    assert.match(raw, /github\.event\.repository\.private\s*==\s*true/,
      item.file + '#' + item.job + ' must retain the Private-only boundary');
    assert.doesNotMatch(raw, /github\.event\.repository\.private\s*==\s*false/,
      item.file + '#' + item.job + ' must not silently become Mixed');
    for (const fragment of item.entry) {
      assert.ok(raw.includes(fragment),
        item.file + '#' + item.job + ' no longer invokes expected entrypoint fragment ' + fragment);
    }
    for (const testFile of item.tests) {
      assert.ok(fs.existsSync(new URL('./' + testFile, import.meta.url)),
        item.file + '#' + item.job + ' regression test is missing: ' + testFile);
    }
    if (item.disabledOnly) {
      assert.match(raw, /vars\.[A-Z0-9_]+_ENABLED\s*==\s*'true'/,
        item.file + '#' + item.job + ' disabled candidate must keep a separate activation switch');
    }
    const downstream = workflowJobs.filter(other => other.id !== item.job &&
      new RegExp('\\bneeds:\\s*(?:\\[[^\\]]*\\b' + item.job + '\\b[^\\]]*\\]|' + item.job + '\\b)').test(other.block));
    assert.deepEqual(downstream, [],
      item.file + '#' + item.job + ' must not become an upstream prerequisite for another Job');
  }
});


test('public Owner QFR one-shot B is an exact, isolated public-guard effect',()=>{
 const workflow=read('qfr-r2-public-b-once.yml');
 const jobs=parseJobBlocks(workflow,'qfr-r2-public-b-once.yml');
 assert.equal(jobs.length,1);
 const job=jobs[0];
 assert.equal(job.job,'qfr-r2-public-sqlite-once');
 assert.equal(job.privacyClass,'public-guard');
 assert.equal(job.selfHosted,true);
 assert.equal(job.fixedRepo,true);
 assert.equal(job.fixedOwner,true);
 assert.equal(job.actorId,true);
 for(const pin of [
  "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
  'github.event.repository.id == 1442936296','github.event.repository.owner.id == 327938088',
  'github.event.repository.private == false','github.actor_id == 327938088',
  'github.event.sender.id == 327938088','github.event.issue.user.id == 327938088',
  "github.event.action == 'opened'","github.ref == 'refs/heads/main'",
  'github.run_attempt == 1','github.event.issue.pull_request == null',
  "github.event.issue.title == 'qfr-r2-public-sqlite-append-once'",
  "contains(github.event.issue.labels.*.name, 'pc-writer-b-install')",
  'qfr-r2-public-sqlite-one-at-a-time','cancel-in-progress: false'
 ])assert.ok(workflow.includes(pin),pin);
 assert.doesNotMatch(workflow,/workflow_dispatch:|schedule:|pull_request:|pull_request_target:|^  push:/m);
 assert.doesNotMatch(workflow,/github.event.repository.private == true/);
 const priorPrivateWriter=read('pc-writer-b-source-once.yml');
 assert.match(priorPrivateWriter,/github.event.repository.private == true/);
 const priorPublication=read('pc-publication-b.yml');
 assert.match(priorPublication,/PROPOSAL ONLY/);
 assert.match(priorPublication,/github.event.repository.private == true/);
});

test('public Owner QFR R4 preflight is read-only, exact-source and separate from publication B',()=>{
 const workflow=read('qfr-r4-public-preflight-once.yml');
 const jobs=parseJobBlocks(workflow,'qfr-r4-public-preflight-once.yml');
 assert.equal(jobs.length,1);
 const job=jobs[0];
 assert.equal(job.job,'qfr-r4-public-preflight');
 assert.equal(job.privacyClass,'public-guard');
 assert.equal(job.selfHosted,true);
 assert.equal(job.fixedRepo,true);
 assert.equal(job.fixedOwner,true);
 assert.equal(job.actorId,true);
 for(const pin of [
  "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
  'github.event.repository.id == 1442936296',
  'github.event.repository.owner.id == 327938088',
  'github.event.repository.private == false',
  'github.actor_id == 327938088',
  'github.event.sender.id == 327938088',
  'github.event.issue.user.id == 327938088',
  "github.event.action == 'opened'",
  "github.ref == 'refs/heads/main'",
  'github.run_attempt == 1',
  'github.event.issue.pull_request == null',
  "github.event.issue.title == 'qfr-r4-public-d1-preflight-once'",
  "contains(github.event.issue.labels.*.name, 'pc-writer-b-install')",
  'qfr-r4-public-readonly-preflight-one-at-a-time',
  'cancel-in-progress: false',
  '--validate-request',
  'ZGMINI_EARNINGS_C_OPERATIONAL_ROOT',
  "GITHUB_TOKEN: ${{ github.token }}"
 ])assert.ok(workflow.includes(pin),pin);
 assert.doesNotMatch(workflow,/workflow_dispatch:|schedule:|pull_request:|pull_request_target:|^  push:/m);
 assert.doesNotMatch(workflow,/--apply|confirm-census-qfr-d1-write|contents: write/);
 const source=readSource('qfr-r4-public-preflight/execute.mjs');
 assert.match(source,/EARNINGS_CENSUS_QFR_R4_D1_ONCE\.mjs/);
 assert.match(source,/\,\s*'--dry-run'\]/);
 assert.match(source,/D1_QUERIES!=='0'/);
 assert.match(source,/D1_WRITES!=='0'/);
 assert.match(source,/QFR_R4_SNAPSHOT_SOURCE_DRIFT/);
 assert.match(source,/QFR_R4_SOURCE_STORED_AT_DRIFT/);
 const oldR2=read('qfr-r2-public-b-once.yml');
 assert.match(oldR2,/github.event.issue.title == 'qfr-r2-public-sqlite-append-once'/);
 const publication=read('pc-publication-b.yml');
 assert.match(publication,/PROPOSAL ONLY/);
 assert.match(publication,/github.event.repository.private == true/);
});


test('public Owner QFR D1 publication is a separate exact-manifest public B effect',()=>{
 const workflow=read('qfr-r4-publication-b-once.yml');
 const jobs=parseJobBlocks(workflow,'qfr-r4-publication-b-once.yml');
 assert.equal(jobs.length,1);
 const job=jobs[0];
 assert.equal(job.job,'public-qfr-publication-b');
 assert.equal(job.privacyClass,'public-guard');
 assert.equal(job.selfHosted,true);
 assert.equal(job.fixedRepo,true);
 assert.equal(job.fixedOwner,true);
 assert.equal(job.actorId,true);
 for(const pin of [
  "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
  'github.event.repository.id == 1442936296',
  'github.event.repository.owner.id == 327938088',
  'github.event.repository.private == false',
  'github.actor_id == 327938088',
  'github.event.sender.id == 327938088',
  'github.event.issue.user.id == 327938088',
  "github.event.action == 'opened'",
  "github.ref == 'refs/heads/main'",
  'github.run_attempt == 1',
  'github.event.issue.pull_request == null',
  "github.event.issue.title == 'qfr-r4-publication-once'",
  "contains(github.event.issue.labels.*.name, 'pc-publication')",
  'ZGMINI_PUBLICATION_PUBLIC_QFR_ONLY',
  'zgmini-pc-publication-b-single-lane',
  'cancel-in-progress: false',
  'publication-preflight.mjs','publication-executor.mjs',
  'fetch-depth: 0','persist-credentials: false'
 ])assert.ok(workflow.includes(pin),pin);
 assert.doesNotMatch(workflow,/workflow_dispatch:|schedule:|pull_request:|pull_request_target:|^  push:/m);
 assert.doesNotMatch(workflow,/github.event.repository.private == true/);
 const prior=read('pc-publication-b.yml');
 assert.match(prior,/github.event.repository.private == true/);
 assert.match(prior,/PROPOSAL ONLY/);
 const contract=readSource('tools/publication-contract.mjs');
 assert.match(contract,/publicQfrOnly===true&&privateRepository===false/);
 assert.match(contract,/request.operation==='census-qfr-margin-once'/);
 assert.match(contract,/qfrSource/);
 const admission=readSource('tools/publication-preflight.mjs');
 assert.match(admission,/admitPublicQfrPublication/);
 assert.match(admission,/QFR 2026-Q3 단일 D1 게시 B급 승인 요청/);
 const executor=readSource('tools/publication-executor.mjs');
 const contract=readSource('tools/publication-contract.mjs');
 assert.match(contract,/PUBLICATION_QFR_APPROVED_SOURCE_MISMATCH/);
 assert.match(executor,/validateQfrApprovedSource/);
 assert.match(executor,/admitPublicQfrPublication/);
});

test('all 58 self-hosted Jobs retain bounded trigger, runner and dependency entry boundaries', () => {
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const selfHosted = inventory.filter(row => row.selfHosted);

  const parseRawJobs = file => {
    const lines = read(file).split(/\r?\n/);
    const jobsIndex = lines.findIndex(line => /^jobs:\s*$/.test(line));
    const result = [];
    let current = null;
    for (const line of lines.slice(jobsIndex + 1)) {
      const match = line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
      if (match) {
        if (current) result.push(current);
        current = { id: match[1], lines: [] };
      } else if (current) {
        if (/^\S/.test(line) && line.trim()) break;
        current.lines.push(line);
      }
    }
    if (current) result.push(current);
    return result.map(row => ({ id: row.id, block: row.lines.join('\n') }));
  };

  const files = [...new Set(selfHosted.map(row => row.file))];
  for (const file of files) {
    const workflow = read(file);
    const events = workflow.split(/^jobs:\s*$/m)[0] ?? '';
    assert.doesNotMatch(events, /^  pull_request(?:_target)?:/m,
      file + ': pull requests must not directly dispatch self-hosted work');
    assert.doesNotMatch(events, /pull_request_target/,
      file + ': pull_request_target is not permitted for self-hosted workflows');

    const raw = parseRawJobs(file);
    const rawIds = new Set(raw.map(row => row.id));
    const parsed = selfHosted.filter(row => row.file === file);
    for (const row of parsed) {
      const job = raw.find(candidate => candidate.id === row.job);
      assert.ok(job, file + '#' + row.job + ': raw job block must exist');
      const exact4938SeatRoute=file==='pc-process-inventory-readonly.yml'&&
        row.job==='operating-process-snapshot'&&
        job.block.includes("w04-4938-maintenance-status-readonly");
      const exact6128SeatRoute=file==='pc-independent-cas-refresh-preflight.yml'&&
        row.job==='refresh-preimage-readonly'&&
        job.block.includes('current-bundle-refresh-preimage-readonly')&&
        job.block.includes('zgmini-seat-04');
      if(exact4938SeatRoute){
        assert.match(job.block,/runs-on:\s*\$\{\{/,
          file + '#' + row.job + ': exact #4938 routing must remain expression-gated');
        assert.ok(job.block.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\",\"zgmini-seat-06\"]')"),
          file + '#' + row.job + ': #4938 must route to the single operating seat');
        assert.ok(job.block.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\"]')"),
          file + '#' + row.job + ': other probes must retain the standard operating runner family');
      }else if(exact6128SeatRoute){
        assert.match(job.block,/runs-on:\s*\$\{\{/,
          file + '#' + row.job + ': current-bundle preimage routing must remain expression-gated');
        assert.ok(job.block.includes('current-bundle-refresh-preimage-readonly'),
          file + '#' + row.job + ': only the current-bundle operation may receive the seat pin');
        assert.ok(job.block.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\",\"zgmini-seat-04\"]')"),
          file + '#' + row.job + ': #6128 preimage must route to PC-04');
        assert.ok(job.block.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\"]')"),
          file + '#' + row.job + ': all other preflight operations must retain the standard runner family');
      }else{
        assert.match(row.runner, /^\[self-hosted,\s*Windows,\s*X64,\s*zgmini-pc-control(?:,|\])/,
          file + '#' + row.job + ': runner must remain on the single approved Windows host label family');
      }

      const privateTrue = /github\.event\.repository\.private\s*==\s*true/.test(job.block);
      const publicFalse = /github\.event\.repository\.private\s*==\s*false/.test(job.block);
      if (row.privacyClass === 'private-guard-only') {
        assert.equal(privateTrue, true, file + '#' + row.job + ': Private-only effect guard missing');
        assert.equal(publicFalse, false, file + '#' + row.job + ': Private-only Job must not silently become Mixed');
      } else if (row.privacyClass === 'private-plus-public-branch') {
        assert.equal(privateTrue, true, file + '#' + row.job + ': Mixed Private branch missing');
        assert.equal(publicFalse, true, file + '#' + row.job + ': Mixed Public branch missing');
        if (file === 'ci-approved-writer-b-once.yml' && row.job === 'verify-native-receiver') {
          assert.match(job.block, /github\.event\.sender\.id\s*==\s*41898282/,
            file + '#' + row.job + ': Native receiver must pin GitHub Actions Bot ID');
          assert.match(job.block, /github\.actor\s*==\s*'github-actions\[bot\]'/,
            file + '#' + row.job + ': Native receiver must require Bot actor login');
          assert.match(job.block, /ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED\s*==\s*'true'/);
          assert.match(job.block, /ZGMINI_CI_NATIVE_WRITER_B_EXEC_ENABLED\s*==\s*'true'/);
        } else {
          assert.match(job.block, /github\.(?:actor_id|event\.sender\.id|event\.issue\.user\.id|event\.workflow_run\.actor\.id)\s*==\s*327938088/,
            file + '#' + row.job + ': Public branch must pin immutable Owner provenance');
        }
      } else if (row.privacyClass === 'public-guard') {
        assert.equal(publicFalse, true, file + '#' + row.job + ': Public-only guard missing');
        if (file === 'ci-approved-writer-b-once.yml' && row.job === 'verify-native-receiver') {
          assert.match(job.block, /github\.event\.sender\.id\s*==\s*41898282/,
            file + '#' + row.job + ': Native receiver must pin GitHub Actions Bot ID');
          assert.match(job.block, /github\.actor\s*==\s*'github-actions\[bot\]'/,
            file + '#' + row.job + ': Native receiver must require Bot actor login');
          assert.match(job.block, /ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED\s*==\s*'true'/);
          assert.match(job.block, /ZGMINI_CI_NATIVE_WRITER_B_EXEC_ENABLED\s*==\s*'true'/);
        } else {
          assert.match(job.block, /github\.(?:actor_id|event\.sender\.id|event\.issue\.user\.id)\s*==\s*327938088/,
            file + '#' + row.job + ': Public-only host effect must pin immutable Owner provenance');
        }
      } else {
        assert.equal(row.privacyClass, 'no-private-predicate');
        assert.ok(
          (file === 'agent-handoff-candidate-selector.yml' &&
            row.job === 'authenticated-readonly-board-after-selection' &&
            /needs:\s*verify-and-select-candidates/.test(job.block) &&
            /needs\.verify-and-select-candidates\.result\s*==\s*'success'/.test(job.block)) ||
          (file === 'single-operating-pc-readonly.yml' &&
            row.job === 'verify-operating-seat' &&
            /workflow_dispatch/.test(events) &&
            /github\.ref\s*==\s*'refs\/heads\/main'/.test(job.block) &&
            /github\.run_attempt\s*==\s*1/.test(job.block)),
          file + '#' + row.job + ': unguarded self-hosted job must remain an explicitly reviewed dependency/seat-only exception'
        );
      }

      const needsLine = job.block.match(/^\s{4}needs:\s*(.+)$/m)?.[1] ?? '';
      if (needsLine) {
        const dependencies = [...needsLine.matchAll(/[A-Za-z][A-Za-z0-9_-]*/g)]
          .map(match => match[0]).filter(name => name !== 'needs');
        assert.ok(dependencies.length > 0, file + '#' + row.job + ': needs must declare dependencies');
        for (const dependency of dependencies) {
          assert.ok(rawIds.has(dependency),
            file + '#' + row.job + ': needs references missing Job ' + dependency);
        }
      }
    }

    if (/^  workflow_run:/m.test(events)) {
      assert.match(events, /types:\s*\[completed\]/,
        file + ': workflow_run must be completion-only');
      for (const row of parsed) {
        const job = raw.find(candidate => candidate.id === row.job);
        assert.match(job.block, /github\.event\.workflow_run\.workflow_id\s*==\s*\d+/,
          file + '#' + row.job + ': source workflow ID must be fixed');
        assert.match(job.block, /github\.event\.workflow_run\.actor\.id\s*==\s*327938088/,
          file + '#' + row.job + ': source run Owner actor ID must be fixed');
        assert.match(job.block, /github\.event\.workflow_run\.head_repository\.id\s*==\s*1442936296/,
          file + '#' + row.job + ': source head repository ID must be fixed');
        const sourceAttemptGate = /github\.event\.workflow_run\.run_attempt\s*==\s*1/.test(job.block);
        if (sourceAttemptGate) {
          assert.match(job.block, /github\.event\.workflow_run\.run_attempt\s*==\s*1/);
        } else if (file === 'agent-handoff-pc-failure-intake.yml') {
          // Metadata-only PC failure intake binds evidence to the exact Run+Attempt.
          // A separate Owner-confirmed workflow_dispatch reconciliation is supported.
          const producer = readSource('agent-handoff/pc-failure-producer.mjs');
          assert.match(producer, /run\.run_attempt < 1 \|\| run\.run_attempt > 999/);
          assert.ok(fs.existsSync(new URL('./agent-handoff-pc-failure-producer.test.mjs', import.meta.url)));
          if (row.job !== 'enqueue-confirmed-failures') {
            const needs = job.block.match(/^\s{4}needs:\s*(.+)$/m)?.[1] ?? '';
            assert.match(needs, /enqueue-confirmed-failures/,
              file + '#' + row.job + ': downstream must inherit the exact-run verified intake result');
          }
        } else if (file === 'agent-handoff-writer-b-failure-intake.yml') {
          // Downstream Jobs inherit the initial Job's attempt-1 gate by needs.
          const first = raw.find(candidate => candidate.id === 'enqueue-verified-writer-b-failures');
          assert.ok(first);
          assert.match(first.block, /github\.event\.workflow_run\.run_attempt\s*==\s*1/);
          if (row.job !== 'enqueue-verified-writer-b-failures') {
            const needs = job.block.match(/^\s{4}needs:\s*(.+)$/m)?.[1] ?? '';
            assert.match(needs, /enqueue-verified-writer-b-failures/,
              file + '#' + row.job + ': downstream must inherit the attempt-1 admission dependency');
          }
        } else {
          assert.fail(file + '#' + row.job + ': workflow_run admission needs an explicit or inherited attempt policy');
        }
      }
    }
  }
});

test('current Main migration baseline includes every workflow and every top-level Job', () => {
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const privateRows = inventory.filter(row => row.privacyClass === 'private-guard-only' ||
    row.privacyClass === 'private-plus-public-branch');
  const privateFiles = new Set(privateRows.map(row => row.file));
  const rawPrivateMatches = names.reduce((sum, name) =>
    sum + (read(name).match(/github\.event\.repository\.private\s*==\s*true/g) ?? []).length, 0);
  const parsedPrivateMatches = inventory.reduce((sum, row) =>
    sum + row.privateTrueOccurrences, 0);
  const summary = {
    workflowFiles: names.length,
    topLevelJobs: inventory.length,
    filesWithPrivateTrue: privateFiles.size,
    privateTrueOccurrences: rawPrivateMatches,
    privateGuardJobs: privateRows.length,
    selfHostedJobs: inventory.filter(row => row.selfHosted).length,
    privateOnlySelfHostedJobs: privateRows.filter(row =>
      row.selfHosted && row.privacyClass === 'private-guard-only').length,
    mixedPrivatePublicOwnerJobs: inventory.filter(row =>
      row.privacyClass === 'private-plus-public-branch').length,
    publicGuardJobs: inventory.filter(row => row.privacyClass === 'public-guard').length,
    noPrivatePredicateJobs: inventory.filter(row =>
      row.privacyClass === 'no-private-predicate').length
  };
  console.log('PUBLIC_MIGRATION_JOB_INVENTORY=' + JSON.stringify({summary, inventory}));
  assert.ok(names.length > 0 && names.every(name=>parseJobBlocks(read(name),name).length>0), 'every actual workflow must have parsed Jobs');
  assert.equal(new Set(inventory.map(row=>row.file+'::'+row.job)).size,inventory.length,'every actual Job must be unique');
  assert.equal(parsedPrivateMatches, rawPrivateMatches,
    'a Private predicate exists outside a parsed top-level Job block');
  assert.ok(inventory.every(row => row.runner !== 'UNDECLARED'),
    'every Job must declare a runner');
});

test('development admission matrix reports snapshot drift without blocking hosted source development', () => {
  const matrix = fs.readFileSync(new URL('../docs/operations/DEVELOPMENT_ADMISSION_JOB_INVENTORY.md', import.meta.url), 'utf8');
  const lines = matrix.split(/\r?\n/).filter(line => line.startsWith('| `') && line.includes('| `'));
  const entries = new Map();
  const duplicate = [];
  for (const line of lines) {
    const columns = line.split('|');
    const file = columns[1]?.trim().replaceAll('`', '');
    const job = columns[2]?.trim().replaceAll('`', '');
    const runner = columns[3]?.trim().replaceAll('`', '');
    const privacy = columns[4]?.trim();
    const key = file + '::' + job;
    if (!file || !job || entries.has(key)) duplicate.push(key);
    entries.set(key, { runner, privacy });
  }
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const source = new Map(inventory.map(row => [path.basename(row.file) + '::' + row.job, row]));
  const missing = [...source.keys()].filter(key => !entries.has(key));
  const extra = [...entries.keys()].filter(key => !source.has(key));
  const mismatches = [];
  for (const [key, row] of source) {
    const recorded = entries.get(key);
    if (!recorded) continue;
    const expected = row.privacyClass === 'private-guard-only' ? 'true-only'
      : row.privacyClass === 'private-plus-public-branch' ? 'mixed'
      : row.privacyClass === 'public-guard' ? 'false-only' : 'none';
    const inheritedBoard = key === 'agent-handoff-candidate-selector.yml::authenticated-readonly-board-after-selection';
    if (recorded.privacy !== expected && !(inheritedBoard && recorded.privacy === 'inherited via needs'))
      mismatches.push({ key, expected, actual: recorded.privacy });
    if (recorded.runner.startsWith('[self-hosted') !== row.selfHosted)
      mismatches.push({ key, expectedSelfHosted: row.selfHosted, actualRunner: recorded.runner });
  }
  const result = { workflowFiles: names.length, jobs: inventory.length, matrixRows: lines.length, duplicate, missing, extra, mismatches };
  console.log('DEVELOPMENT_ADMISSION_MATRIX_AUDIT=' + JSON.stringify(result));
  assert.deepEqual(duplicate, [], 'matrix Job entries must be unique');
  // Markdown is advisory; live source boundary and trace assertions above remain mandatory.
  if (missing.length || extra.length || mismatches.length)
    console.warn('DEVELOPMENT_ADMISSION_SNAPSHOT_DRIFT: regenerate inventory documentation');
});

test('Public Migration inventory audit admits Owner PR and explicit Main-only manual dispatch separately', () => {
  const workflow = read('public-migration-job-inventory-audit.yml');
  const gate = workflow.split(/^    if: >-\s*$/m)[1]?.split(/^    runs-on:/m)[0] ?? '';
  assert.match(workflow, /^  workflow_dispatch:\s*$/m);
  assert.match(gate, /github\.repository == 'ansqhd5774-Choi\/zgmini-pc-control'/);
  assert.match(gate, /github\.event\.repository\.private == false/);
  assert.match(gate, /github\.event\.repository\.id == 1442936296/);
  assert.match(gate, /github\.event\.repository\.owner\.id == 327938088/);
  assert.match(gate, /github\.actor_id == 327938088/);
  assert.match(gate, /github\.event_name == 'pull_request'/);
  assert.match(gate, /github\.event\.pull_request\.head\.repo\.id == 1442936296/);
  assert.match(gate, /github\.event\.pull_request\.user\.id == 327938088/);
  assert.match(gate, /github\.event\.pull_request\.base\.ref == 'main'/);
  assert.match(gate, /github\.event_name == 'workflow_dispatch'/);
  assert.match(gate, /github\.repository_id == '1442936296'/);
  assert.match(gate, /github\.repository_owner_id == '327938088'/);
  assert.match(gate, /github\.ref == 'refs\/heads\/main'/);
  assert.match(gate, /github\.run_attempt == 1/);
  assert.match(workflow, /runs-on:\s*ubuntu-24\.04/);
  assert.doesNotMatch(gate, /pull_request\.head\.repo\.id[^\n]*\n[^)]*workflow_dispatch/);
});

test('Public Event Negative Contract CI stays hosted-only and read-only', () => {
  const workflow = read('public-event-negative-contract-ci.yml');
  assert.match(workflow, /runs-on:\s*ubuntu-24\.04/);
  assert.match(workflow, /permissions:\s*\n\s+contents:\s*read/);
  assert.match(workflow, /persist-credentials:\s*false/);
  assert.match(workflow, /ref:\s*\$\{\{\s*github\.event\.pull_request\.head\.sha\s*\|\|\s*github\.sha\s*\}\}/);
  assert.doesNotMatch(workflow, /self-hosted|pull_request_target|secrets\.|contents:\s*write|actions:\s*write/);
});

test('Native Writer B observer keeps authority with the existing executor',()=>{
 const observer=readSource('ci-approval/native-receiver-observe.mjs');
 assert.match(observer,/canExecute:false,canInstall:false,canPublish:false,executionAuthorized:false/);
 assert.match(observer,/operationalWrites:0/);
 assert.doesNotMatch(observer,/abc-auto-approval|automaticApprovalDecision|diagnoseBAutomaticExecutionReadiness/);
});

test('inventory documentation identifies its advisory source snapshot', () => {
  const inventory = fs.readFileSync(new URL('../docs/operations/DEVELOPMENT_ADMISSION_JOB_INVENTORY.md', import.meta.url), 'utf8');
  assert.match(inventory, /Counts and generated rows are an advisory source snapshot/);
});

test('semantic review audited Main SHA matches the canonical inventory baseline', () => {
  const semantic = fs.readFileSync(new URL('../docs/operations/DEVELOPMENT_ADMISSION_SEMANTIC_REVIEW.md', import.meta.url), 'utf8');
  const inventory = fs.readFileSync(new URL('../docs/operations/DEVELOPMENT_ADMISSION_JOB_INVENTORY.md', import.meta.url), 'utf8');
  const semanticSha = semantic.match(/^Audited Main commit: `([0-9a-f]{40})`$/m)?.[1];
  const inventorySha = inventory.match(/^Audited Main commit: `([0-9a-f]{40})`$/m)?.[1];
  assert.ok(semanticSha, 'semantic review must declare its audited Main SHA');
  assert.equal(semanticSha, inventorySha, 'semantic and canonical inventory baselines must not drift');
});

test('semantic review disposition covers all mixed and Private-only Jobs', () => {
  const semantic = fs.readFileSync(new URL('../docs/operations/DEVELOPMENT_ADMISSION_SEMANTIC_REVIEW.md', import.meta.url), 'utf8');
  const mixed = semantic.split('## A. 35 Mixed Private/Public Jobs')[1]?.split('## B. 16 Private-only self-hosted Jobs')[0] ?? '';
  const privateOnly = semantic.split('## B. 16 Private-only self-hosted Jobs')[1]?.split('## C. Cross-cutting decision')[0] ?? '';
  const mixedRows = mixed.split(/\r?\n/).filter(line => line.startsWith('| `'));
  const privateRows = privateOnly.split(/\r?\n/).filter(line => line.startsWith('| `'));
  assert.equal(mixedRows.length, 35, 'every mixed Public/Private Job needs a semantic disposition');
  assert.equal(privateRows.length, 16, 'every Private-only Job needs an explicit retained-effect reason');
  assert.match(semantic, /No mixed Job reviewed here was identified as a global general-development gate/);
});
test('Public admission negative-test coverage report names verified suites and unresolved gates', () => {
  const report = fs.readFileSync(new URL('../docs/operations/PUBLIC_ADMISSION_NEGATIVE_TEST_COVERAGE.md', import.meta.url), 'utf8');
  for (const required of [
    'tests/agent-handoff.test.mjs',
    'tests/agent-handoff-pc-failure-producer.test.mjs',
    'tests/agent-handoff-writer-b-failure-producer.test.mjs',
    'tests/agent-handoff-queue-board.test.mjs',
    'tests/agent-handoff-deep-diagnostics.test.mjs',
    'tests/agent-handoff-proactive-diagnostics.test.mjs',
    'tests/ci-failure-issue.test.mjs',
    'tests/ci-native-writer-b-execute.test.mjs',
    'tests/pc-process-inventory-readonly.test.mjs',
    'tests/pc-host-inventory-readonly.test.mjs',
    'tests/pc-volume-identity-readonly.test.mjs',
    'tests/inflation-19-inventory-b-once.test.mjs',
    'tests/inflation19-runtime-readonly.test.mjs',
    'tests/er1-dec31-entry.test.mjs',
    'tests/er1-nov30-entry.test.mjs',
    'tests/er1-nov30-forecast-shadow.test.mjs',
    'inflation19-public-preview-b-once.test.mjs'
  ]) assert.ok(report.includes(required), 'negative-test coverage report missing ' + required);
  assert.match(report, /Per-Job negative parity is not yet proven/);
  assert.match(report, /Required Checks, required approval count, bypass actors/);
});
test('Approved Runtime B keeps three exact authenticated one-shot jobs and five immutable Node24 checkouts', () => {
  const yml = read('pc-approved-runtime-b-once.yml');
  assert.equal((yml.match(/actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/g) || []).length, 5);
  assert.ok(!yml.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'));
  assert.equal((yml.match(/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/g) || []).length, 3);
  assert.equal((yml.match(/group: zgmini-writer-source-b-one-at-a-time/g) || []).length, 3);
  assert.equal((yml.match(/queue: max/g) || []).length, 3);
  assert.equal((yml.match(/cancel-in-progress: false/g) || []).length, 3);
  for (const required of [
    'approved-runtime-b:', 'r47-cmd-onefile-b:', 'w05-r304-service-bls-once:',
    'github.event.repository.private == true',
    "github.actor == 'ansqhd5774-Choi'",
    'github.run_attempt == 1',
    'ref: ${{ github.sha }}',
    'ref: ${{ steps.configured.outputs.sourceSha }}',
    'ref: ${{ steps.pin.outputs.sourceSha }}',
    'candidateCheckoutRequired',
    "steps.candidate.outcome == 'success'",
    'persist-credentials: false',
    'issues: write',
    'contents: write',
  ]) assert.ok(yml.includes(required), 'source/authority contract missing: ' + required);
  for (const forbidden of ['workflow_dispatch:', 'pull_request:', 'schedule:'])
    assert.ok(!yml.includes(forbidden), 'operation trigger broadened: ' + forbidden);
});

test('Writer B source once retains private Owner guards and exact candidate pins on Node24 checkout', () => {
  const yml = read('pc-writer-b-source-once.yml');
  const expectedCheckout = 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1';
  assert.equal(yml.split(expectedCheckout).length - 1, 7);
  assert.ok(!yml.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'));
  for (const required of [
    "github.event.repository.private == true",
    "github.actor == 'ansqhd5774-Choi'",
    "github.event.issue.user.login == 'ansqhd5774-Choi'",
    "github.event.action == 'opened'",
    "github.run_attempt == 1",
    "contains(github.event.issue.labels.*.name, 'pc-writer-b-install')",
    'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
    'group: zgmini-writer-source-b-one-at-a-time',
    'queue: max',
    'cancel-in-progress: false',
    'ref: ${{ github.sha }}',
    'ref: ${{ steps.manifest.outputs.candidateSourceSha }}',
    'ref: ${{ steps.w06taskapprove.outputs.candidateSourceSha }}',
    'ref: ${{ steps.w03gmhmanualpreflight.outputs.candidateSourceSha }}',
    'ref: ${{ steps.w03gmhscorepreflight.outputs.candidateSourceSha }}',
    'ref: ${{ steps.w03gmhd1auth.outputs.candidateSourceSha }}',
    'ref: ${{ steps.w03gmhtimepreflight.outputs.candidateSourceSha }}',
    'persist-credentials: false',
    'steps.candidate.outcome == \'success\'',
  ]) assert.ok(yml.includes(required), 'Writer B authority/source contract missing: ' + required);
  for (const forbidden of ['workflow_dispatch:', 'pull_request:', 'schedule:'])
    assert.ok(!yml.includes(forbidden), 'Writer B runtime trigger broadened: ' + forbidden);
});

test('ER1 December 40-call and pair-only recovery preserve exact source SHA and two one-shot lanes on Node24 checkout', () => {
  const yml=read('pc-er1-dec31-symbol-batch-a.yml');
  assert.equal(yml.split('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1').length - 1,4);
  assert.ok(!yml.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'));
  assert.equal(yml.split('runs-on: [self-hosted, Windows, X64, zgmini-pc-control]').length - 1,2);
  assert.equal(yml.split('group: zgmini-er1-dec31-symbol-batch-a-one-shot').length - 1,2);
  assert.equal(yml.split('cancel-in-progress: false').length - 1,2);
  assert.equal(yml.split('ref: ${{ github.sha }}').length - 1,2);
  assert.equal(yml.split('persist-credentials: false').length - 1,4);
  for (const required of [
    "github.event.repository.private == true",
    "github.event.repository.private == false",
    "github.event.repository.id == 1442936296",
    "github.event.repository.owner.id == 327938088",
    "github.ref == 'refs/heads/main'",
    "github.event.issue.user.id == 327938088",
    "github.actor == 'ansqhd5774-Choi'",
    "contains(github.event.issue.labels.*.name, 'pc-er1-approved')",
    "'pc-er1-dec31-symbol-batch-a-one-shot'",
    "'pc-er1-dec31-symbol-pair-resume-once'",
    'ref: 55014d3c76ac1071dbe369c0a7fe72bd94ed0c5a',
    'ref: e9895abee60bc74e30380372143daf10cb3333ee',
    'issues: write',
    '--pair-resume',
    '--upload-pair'
  ]) assert.ok(yml.includes(required), 'ER1 source/authority contract missing: ' + required);
  for(const forbidden of ['workflow_dispatch:', 'pull_request:', 'schedule:'])
    assert.ok(!yml.includes(forbidden), 'ER1 operational trigger broadened: ' + forbidden);
});

test('Inflation19 three read-only PC jobs use five Node24 checkouts without broadening Owner triggers', () => {
  const cases = [
    ['pc-inflation19-public-diff-readonly-once.yml', 2, 'compare:', 'zgmini-inflation19-pc-public-diff-readonly', 'pc-inflation19-pc-public-diff-readonly-once', 5],
    ['pc-inflation19-public-preview-readonly-once.yml', 2, 'inflation19_preview:', 'zgmini-inflation19-public-preview-readonly', 'pc-inflation19-public-preview-readonly-once', 4],
    ['pc-inflation19-public-runtime-readonly-once.yml', 1, 'verify:', 'zgmini-inflation19-public-runtime-readonly', 'pc-inflation19-public-runtime-readonly-once', 3],
  ];
  for(const [file, pins, job, group, issue, minutes] of cases) {
    const yml=read(file);
    assert.equal(yml.split('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1').length - 1,pins,file);
    assert.ok(!yml.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'),file);
    for(const required of [
      'types: [opened]', 'contents: read', 'issues: write',
      job, 'group: '+group, 'cancel-in-progress: false',
      'github.event.repository.private == true',
      'github.event.repository.private == false',
      'github.event.repository.id == 1442936296',
      'github.event.repository.owner.id == 327938088',
      "github.ref == 'refs/heads/main'",
      "github.actor == 'ansqhd5774-Choi'",
      "github.event.issue.title == '"+issue+"'",
      'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
      'timeout-minutes: '+minutes,
      'ref: ${{ github.sha }}',
      'persist-credentials: false',
    ]) assert.ok(yml.includes(required), file+' source/event contract missing: '+required);
    assert.ok(!yml.includes('workflow_dispatch:'),file+' manual dispatch broadened');
    assert.ok(!yml.includes('pull_request:'),file+' PR operational event broadened');
    assert.ok(!yml.includes('schedule:'),file+' cron operational event broadened');
  }
  for(const n of cases.slice(0,2).map(x=>x[0])) {
    const yml=read(n);
    assert.ok(yml.includes('repository: ansqhd5774-Choi/zgmini'));
    assert.ok(yml.includes('ref: 480ff36b9431d563b9836f44f093c3f606b7ddf7'));
  }
  assert.ok(read(cases[2][0]).includes('zero writes'));
});

test('five ER1 November single-purpose PC workflows use ten immutable Node24 checkouts and retain distinct sources', () => {
  const contracts=[
    ['pc-er1-nov30-full.yml','november-full:','pc-er1-nov30-full','zgmini-er1-nov30-full-b','a6dd77d19ccfcb79ddcdd0b4a6f495ec3888e24a',15,true],
    ['pc-er1-nov30-capture.yml','capture:','pc-er1-nov30-capture-one-shot','zgmini-er1-nov30-one-shot','11a971cb5d3514c2d1e1798def58465fb8a74035',8,true],
    ['pc-er1-nov-forecast-shadow.yml','saved-forecast-shadow:','pc-er1-nov-forecast-shadow','zgmini-er1-nov-forecast-shadow','457fc8fe146e8a7a212ee0a68475945082ce30fb',5,true],
    ['pc-er1-nov-forecast-publish.yml','saved-forecast-publish:','pc-er1-nov-forecast-publish','zgmini-er1-nov-forecast-publish-b','b49293460e86901e0a04effca7945dcd5a2c4318',5,false],
    ['pc-er1-nov30-saved-actual-audit.yml','saved-audit:','pc-er1-nov30-saved-actual-audit','zgmini-er1-nov30-saved-audit','a6dd77d19ccfcb79ddcdd0b4a6f495ec3888e24a',5,true],
  ];
  for(const [filename,job,title,group,sourceSha,timeout,publicEnabled] of contracts){
    const yml=read(filename);
    assert.equal(yml.split('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1').length-1,2,filename);
    assert.ok(!yml.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'),filename);
    for(const item of [
      'types: [opened]', 'contents: read','issues: write',job,
      'group: '+group,'cancel-in-progress: false',
      'github.event.repository.private == true',
      "github.actor == 'ansqhd5774-Choi'",
      "github.event.issue.user.login == 'ansqhd5774-Choi'",
      "github.event.issue.title == '"+title+"'",
      "contains(github.event.issue.labels.*.name, 'pc-er1-approved')",
      'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
      'timeout-minutes: '+timeout,
      'ref: ${{ github.sha }}',
      'ref: '+sourceSha,
      'persist-credentials: false'
    ]) assert.ok(yml.includes(item),filename+' missing '+item);
    assert.equal(yml.split('persist-credentials: false').length-1,2);
    if(publicEnabled){
      for(const item of [
        'github.event.repository.private == false',
        'github.event.repository.id == 1442936296',
        'github.event.repository.owner.id == 327938088',
        'github.ref == \'refs/heads/main\''
      ]) assert.ok(yml.includes(item),filename+' missing public guard '+item);
    }else{
      assert.ok(!yml.includes('github.event.repository.private == false'));
    }
    for(const forbidden of ['workflow_dispatch:','pull_request:','schedule:'])
      assert.ok(!yml.includes(forbidden),filename+' unexpected trigger '+forbidden);
  }
});

test('Inflation19 and Watchdog jobs pin Node24 checkout without broadening effect or admission', () => {
  const contracts = [
    ['pc-watchdog-guardian-activate-once.yml','guardian-watchdog-activation-b:','zgmini-watchdog-b-one-at-a-time','pc-watchdog-guardian-activate',true],
    ['pc-watchdog-b-upgrade-once.yml','watchdog-b-approved-only:','zgmini-watchdog-b-one-at-a-time','pc-watchdog-b-upgrade',true],
    ['pc-inflation-19-inventory-b-once.yml','inflation19:','zgmini-inflation19-private-inventory','pc-inflation-19-inventory-readonly-once',false],
    ['pc-inflation19-writer-source-a.yml','read-only-source-identity:','inflation19-writer-source-a-single-lane','pc-inflation19-writer-source-inventory-a',false],
    ['pc-inflation-official-manual-b-once.yml','inflation-official-manual-b:','zgmini-writer-source-b-one-at-a-time','pc-inflation-official-manual-once',true],
  ];
  for (const [file,job,group,title,privateOnly] of contracts) {
    const yml = read(file);
    assert.equal(yml.split('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1').length - 1,1,file);
    assert.ok(!yml.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'),file);
    for (const required of [
      'types: [opened]',job,'group: '+group,'cancel-in-progress: false',
      'github.event.repository.private == true',
      "github.actor == 'ansqhd5774-Choi'",
      "github.event.issue.title == '"+title+"'",
      'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
      'ref: ${{ github.sha }}',
      'persist-credentials: false',
      'issues: write'
    ]) assert.ok(yml.includes(required),file+' contract missing '+required);
    if (privateOnly) {
      assert.ok(!yml.includes('github.event.repository.private == false'),file+' private-only widened');
      assert.ok(yml.includes('github.run_attempt == 1'),file+' one-shot attempt removed');
    } else {
      for (const required of [
        'github.event.repository.private == false',
        'github.event.repository.id == 1442936296',
        'github.event.repository.owner.id == 327938088',
        "github.ref == 'refs/heads/main'"
      ]) assert.ok(yml.includes(required),file+' public identity missing '+required);
    }
    for (const forbidden of ['workflow_dispatch:','pull_request:','schedule:'])
      assert.ok(!yml.includes(forbidden),file+' trigger expanded '+forbidden);
  }
  const guardian = read(contracts[0][0]);
  const upgrade = read(contracts[1][0]);
  assert.ok(guardian.includes('watchdog-b\\guardian-activation.mjs'));
  assert.ok(upgrade.includes('watchdog-b\\upgrade.mjs'));
  assert.ok(upgrade.includes('pc-watchdog-protected-drift-readonly'));
  assert.ok(upgrade.includes('pc-watchdog-activation-first-fail-readonly'));
  assert.ok(upgrade.includes('pc-watchdog-handoff-status-readonly'));
  const manual = read(contracts[4][0]);
  assert.ok(manual.includes("vars.ZGMINI_INFLATION_MANUAL_B_ENABLED == 'true'"));
  assert.ok(manual.includes('queue: max'));
  assert.ok(manual.includes('inflation-manual-b\\windows-adapter.mjs'));
});

test('R54 raw evidence preserves two exact Node24 checkout refs and private read-only authentication', () => {
  const yml = read('pc-theme-r54-evidence-once.yml');
  assert.equal(yml.split('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1').length-1,2);
  assert.ok(!yml.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'));
  for(const required of [
    'types: [opened]', 'contents: read', 'issues: write',
    'group: zgmini-theme-r54-evidence-${{ github.event.issue.number }}',
    'cancel-in-progress: false',
    'github.event.repository.private == true',
    "github.actor == 'ansqhd5774-Choi'",
    "github.event.issue.title == 'pc-theme-r54-evidence-readonly-once'",
    "!contains(github.event.issue.labels.*.name, 'pc-job')",
    "!contains(github.event.issue.labels.*.name, 'pc-maintenance')",
    'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
    'timeout-minutes: 4',
    'ref: ${{ github.sha }}',
    'ref: 77c6cc43a2450f34a7cfe81f39040807e727f1cf',
    'persist-credentials: false',
    'clean: true',
    'fetch-depth: 1',
    'r54-evidence-once'
  ]) assert.ok(yml.includes(required), 'R54 evidence contract missing: '+required);
  assert.equal(yml.split('persist-credentials: false').length-1,2);
  for(const forbidden of ['workflow_dispatch:', 'pull_request:', 'schedule:', 'github.event.repository.private == false'])
    assert.ok(!yml.includes(forbidden), 'R54 evidence private-only or issue-only restriction changed: '+forbidden);
});

test('CNN Sidecar B keeps private exact-source preflight and one-file CAS on two Node24 checkouts',()=>{
 const yml=read('cnn-sidecar-b-once.yml');
 assert.equal(yml.split('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1').length-1,2);
 assert.ok(!yml.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'));
 for(const required of [
   'types: [opened]',
   "github.event.repository.private == true",
   "github.event.action == 'opened'",
   "github.actor == 'ansqhd5774-Choi'",
   "github.event.sender.login == 'ansqhd5774-Choi'",
   "github.event.issue.user.login == 'ansqhd5774-Choi'",
   "github.event.issue.title == 'cnn-sidecar-onefile-b-install'",
   "contains(github.event.issue.labels.*.name, 'pc-writer-b-install')",
   'github.run_attempt == 1',
   'group: zgmini-writer-source-b-one-at-a-time',
   'cancel-in-progress: false',
   'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
   'ref: ${{ github.sha }}',
   'fetch-depth: 0',
   'ref: ${{ steps.approval.outputs.candidateSourceSha }}',
   "if: steps.approval.outcome == 'success'",
   "if: steps.candidate.outcome == 'success'",
   'sidecar-b\\preflight.mjs',
   'sidecar-b\\entry.mjs',
   'sidecar-b\\report.mjs',
 ]) assert.ok(yml.includes(required),'CNN Sidecar source/effect guard missing: '+required);
 assert.equal(yml.split('persist-credentials: false').length-1,2);
 for(const forbidden of ['workflow_dispatch:','pull_request:','schedule:','github.event.repository.private == false'])
   assert.ok(!yml.includes(forbidden),'Private one-shot trigger widened: '+forbidden);
});

test('Employment R6 exact private one-shot B retains Owner admission and immutable Node24 control checkout',()=>{
 const yml=read('pc-employment-r6-registered-data-once.yml');
 assert.equal(yml.split('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1').length-1,1);
 assert.ok(!yml.includes('actions/checkout@11d5960a326750d5838078e36cf38b85af677262'));
 for(const required of [
   'types: [opened]',
   'contents: write',
   'issues: write',
   "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
   "github.event.action == 'opened'",
   "github.event.repository.private == true",
   "github.actor == 'ansqhd5774-Choi'",
   "github.event.sender.login == 'ansqhd5774-Choi'",
   "github.event.issue.user.login == 'ansqhd5774-Choi'",
   "github.event.issue.title == 'pc-employment-r6-registered-data-once'",
   "contains(github.event.issue.labels.*.name, 'pc-writer-b-install')",
   'github.run_attempt == 1',
   'group: zgmini-writer-source-b-one-at-a-time',
   'queue: max',
   'cancel-in-progress: false',
   'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
   'ref: ${{ github.sha }}',
   'persist-credentials: false',
   "if: steps.control.outcome == 'success'",
   'r6-registered-data-b\\operation.mjs',
   'r6-registered-data-b\\report.mjs',
   'R6_B_EFFECT_OUTCOME: ${{ steps.effect.outcome }}'
 ]) assert.ok(yml.includes(required),'Employment R6 one-shot/receipt contract missing: '+required);
 for(const forbidden of ['workflow_dispatch:', 'pull_request:', 'schedule:', 'github.event.repository.private == false'])
   assert.ok(!yml.includes(forbidden),'Employment R6 private-only job trigger widened: '+forbidden);
});

test('all active GitHub workflows reject reviewed legacy Node20 checkout/setup-node SHA regressions', async () => {
  const {inventoryWorkflowActions,scanWorkflowActionReferences}=await import('../tools/workflow-action-runtime-inventory.mjs');
  const summary=scopedRuntimeInventory(inventoryWorkflowActions(root));
  assert.equal(summary.files,names.length);
  assert.ok(summary.references>0,'action audit must actually scan workflow uses entries');
  assert.deepEqual(summary.blocked.map(x=>x.file+':'+x.line+' '+x.reference),[],
    'obsolete Node20 Action pin reintroduced in active Workflow');
  assert.deepEqual(summary.unsafe.map(x=>x.file+':'+x.line+' '+x.status),[],
    'unparsed or dynamically selected Action bypasses audited runtime pin');
  const rows=scanWorkflowActionReferences(
    [
      'steps:',
      '  - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
      '  - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020',
      '  - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # reviewed',
      '  - uses: vendor/custom@v4',
      '  - uses: ./local-action',
      '  # - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
      '  - uses: actions/upload-artifact@1234567890123456789012345678901234567890',
    ].join('\r\n'),'synthetic.yml');
  assert.deepEqual(rows.map(x=>x.status),[
    'BLOCKED_KNOWN_NODE20_PIN',
    'BLOCKED_KNOWN_NODE20_PIN',
    'REVIEWED_NODE24_PIN',
    'MUTABLE_PIN_AND_RUNTIME_UNVERIFIED',
    'NOT_JAVASCRIPT_ACTION_MANIFEST_VERIFIED',
    'RUNTIME_METADATA_UNVERIFIED'
  ]);
  assert.equal(rows[0].line,2);
  assert.equal(rows[5].line,8);
  assert.equal(summary.needsReview.every(x=>x.status!=='REVIEWED_NODE24_PIN'),true);
});

test('Action runtime inventory fails closed for folded, malformed and expression uses references', async()=>{
 const {scanWorkflowActionReferences,classifyActionReference}=await import('../tools/workflow-action-runtime-inventory.mjs');
 const checks=[
   ['  - uses: >-', 'UNRESOLVED_ACTION_REFERENCE'],
   ['  - uses: |', 'UNRESOLVED_ACTION_REFERENCE'],
   ['  - uses: actions/checkout@', 'MUTABLE_PIN_AND_RUNTIME_UNVERIFIED'],
   ['  - uses: actions/checkout@${{ github.sha }}', 'UNPARSEABLE_USES_REVIEW_REQUIRED'],
   ['    uses: ${{ needs.preflight.outputs.action }}', 'UNPARSEABLE_USES_REVIEW_REQUIRED'],
   ['  - uses: "actions/checkout@11d5960a326750d5838078e36cf38b85af677262"', 'BLOCKED_KNOWN_NODE20_PIN'],
 ];
 for(const [line,expected] of checks){
   const rows=scanWorkflowActionReferences('jobs:\n'+line,'fixture.yml');
   assert.equal(rows.length,1,'uses reference must not disappear: '+line);
   assert.equal(rows[0].status,expected,'unexpected classification for '+line);
 }
 assert.equal(classifyActionReference('actions/checkout@v4').status,'MUTABLE_PIN_AND_RUNTIME_UNVERIFIED');
});

test('upload-artifact pinned action.yml Node20 ref is blocked and node24 pin retains existing report paths', async()=>{
 const {classifyActionReference,inventoryWorkflowActions}=await import('../tools/workflow-action-runtime-inventory.mjs');
 assert.equal(classifyActionReference('actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02').status,'BLOCKED_KNOWN_NODE20_PIN');
 assert.equal(classifyActionReference('actions/upload-artifact@b7c566a772e6b6bfb58ed0dc250532a479d7789f').status,'REVIEWED_NODE24_PIN');
 for(const file of ['ci-approved-a-once.yml','ci-approved-writer-b-once.yml']){
   const yml=read(file);
   assert.equal(yml.split('actions/upload-artifact@b7c566a772e6b6bfb58ed0dc250532a479d7789f').length-1,1,file);
   assert.ok(!yml.includes('actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02'),file);
   assert.ok(yml.includes('if: always()')||yml.includes('if: success()'),file+' original evidence conditional missing');
   assert.ok(yml.includes('name: zgmini-ci-native-'),file+' artifact naming boundary missing');
   assert.ok(yml.includes('persist-credentials: false'),file);
 }
 const all=scopedRuntimeInventory(inventoryWorkflowActions(root));
 assert.equal(all.blocked.length,0,'known pinned upstream node20 Javascript actions remain');
});

test('checkout v4 Node20 SHA blocked and v5 pin preserves affected workflow guards',async()=>{
 const {classifyActionReference,inventoryWorkflowActions}=await import('../tools/workflow-action-runtime-inventory.mjs');
 assert.equal(classifyActionReference('actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683').status,'BLOCKED_KNOWN_NODE20_PIN');
 assert.equal(classifyActionReference('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1').status,'REVIEWED_NODE24_PIN');
 for (const [file,count] of [['group-d-ledger-source-tests.yml',1],['independent-cas-source-tests.yml',2],['pc-publication-b.yml',2]]) {
   const yml=read(file);
   assert.equal(yml.split('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1').length-1,count,file);
   assert.ok(!yml.includes('actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683'),file);
   assert.equal(yml.split('persist-credentials: false').length-1,count,file+' credential suppression changed');
 }
 const pub=read('pc-publication-b.yml');
 for (const required of [
   'github.event.repository.private == true',
   "github.actor == 'ansqhd5774-Choi'",
   'group: zgmini-pc-publication-b-single-lane',
   'cancel-in-progress: false',
   "vars.ZGMINI_B_PUBLICATION_APPLY_ENABLED == 'true'",
   'ref: $'+'{{ steps.publication.outputs.publisherSha }}',
   'fetch-depth: 0',
   'clean: false',
   'publication-preflight.mjs',
   'publication-executor.mjs'
 ]) assert.ok(pub.includes(required),'private B publication guard changed: '+required);
 assert.equal(pub.split('clean: false').length-1,2);
 assert.ok(!pub.includes('github.event.repository.private == false'));
 const actionInventory=scopedRuntimeInventory(inventoryWorkflowActions(root));
 assert.equal(actionInventory.blocked.length,0);
 assert.deepEqual(actionInventory.needsReview.map(x=>x.file+':'+x.line+' '+x.reference),[],
   'every active remote action must have verified exact upstream runtime metadata');
});

test('runtime scope isolates only proven independent PR findings and retains full audit',async()=>{
 const {runtimeAuditScope,scopedRuntimeFindings,resolveRuntimeAuditScope}=await import('../tools/workflow-action-runtime-inventory.mjs');
 const a={file:'a.yml',status:'BLOCKED_KNOWN_NODE20_PIN'},b={file:'b.yml',status:'RUNTIME_METADATA_UNVERIFIED'};
 const inv={blocked:[a],unsafe:[a],needsReview:[a,b],rows:[a,b]};
 assert.deepEqual(scopedRuntimeFindings(inv,runtimeAuditScope(['.github/workflows/b.yml'])).needsReview,[b]);
 assert.deepEqual(scopedRuntimeFindings(inv,runtimeAuditScope(['.github/workflows/a.yml'])).blocked,[a]);
 assert.deepEqual(scopedRuntimeFindings(inv,runtimeAuditScope(['docs/CI_FAILURE_LEDGER_20261129.md'])).independent,[a,b]);
 for(const files of [[],['tools/workflow-action-runtime-inventory.mjs'],['tests/public-migration-job-inventory.test.mjs'],['tests/single-operating-pc.test.mjs'],['.github/actions/shared/action.yml'],['package.json'],['nested/action.yml'],['.github/workflows/nested/a.yml'],['../escape.mjs']]){
  assert.equal(runtimeAuditScope(files),null);
  assert.deepEqual(scopedRuntimeFindings(inv,runtimeAuditScope(files)).needsReview,[a,b]);
 }
 for(const files of [['docs/unknown.md'],['tools/new-feature.mjs'],['tests/new-feature.test.mjs'],['controller/new-feature.mjs','docs/new-feature.md']]){
  assert.deepEqual([...runtimeAuditScope(files)],[]);
  assert.deepEqual(scopedRuntimeFindings(inv,runtimeAuditScope(files)).independent,[a,b]);
 }
 assert.deepEqual([...runtimeAuditScope(['.github/workflows/a.yml','tools/shared.mjs'])],['a.yml']);
 const reusable={...inv,rows:[...inv.rows,
  {file:'caller.yml',reference:'./.github/workflows/intermediate.yml'},
  {file:'intermediate.yml',reference:'./.github/workflows/a.yml'},
  {file:'a.yml',reference:'./.github/workflows/caller.yml'}]};
 const scoped=scopedRuntimeFindings(reusable,runtimeAuditScope(['.github/workflows/caller.yml']));
 assert.deepEqual(scoped.blocked,[a]);assert.deepEqual(scoped.independent,[b]);
 const base='a'.repeat(40),head='b'.repeat(40),merge='c'.repeat(40),repo={id:1442936296};
 const env={GITHUB_ACTIONS:'true',GITHUB_EVENT_NAME:'pull_request',GITHUB_WORKFLOW:'Intake focused regression',GITHUB_JOB:'regression',GITHUB_SHA:merge,GITHUB_EVENT_PATH:'event.json'};
 const event={repository:repo,pull_request:{base:{sha:base,ref:'main',repo},head:{sha:head,repo}}};
 const git=args=>args[0]==='rev-parse'?merge:args[0]==='rev-list'?[merge,base,head].join(' '):args[0]==='diff'?'.github/workflows/b.yml\0':(()=>{throw Error('unexpected git')})();
 assert.deepEqual([...resolveRuntimeAuditScope({env,readEvent:()=>event,git})],['b.yml']);
 assert.equal(resolveRuntimeAuditScope({env:{...env,GITHUB_WORKFLOW:'Public Migration Job Inventory Audit'},readEvent:()=>event,git}),null);
 assert.equal(resolveRuntimeAuditScope({env:{...env,GITHUB_EVENT_NAME:'workflow_dispatch'},readEvent:()=>event,git}),null);
 assert.equal(resolveRuntimeAuditScope({env,readEvent:()=>event,git:()=>{throw Error('missing history')}}),null);
 assert.equal(resolveRuntimeAuditScope({env,readEvent:()=>event,git:args=>args[0]==='rev-list'?[merge,head,base].join(' '):git(args)}),null);
 assert.equal(resolveRuntimeAuditScope({env,readEvent:()=>event,git:args=>args[0]==='diff'?'truncated':git(args)}),null);
});
