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


test('A/B/C policy has no contradictory second Owner flag for bounded Controller B admission',()=>{
  const policy=fs.readFileSync(new URL('../docs/operations/abc-automatic-approval-policy.md',import.meta.url),'utf8');
  assert.match(policy,/generic `existingOwnerApprovedManifest` Boolean is not a required second approval/i);
  assert.match(policy,/bounded Controller B Receiver independently denies each required fact/i);
  assert.doesNotMatch(policy,/The B classifier's `existingOwnerApprovedManifest` is intentionally mandatory/i);
  assert.match(policy,/authenticated installed-Publisher one-effect grant/i);
  assert.match(policy,/durable one-shot effect claim/i);
});

test('self-hosted Jobs without Private predicates retain explicit Owner or dependency admission', () => {
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const unguarded = inventory.filter(row =>
    row.selfHosted && row.privacyClass === 'no-private-predicate');
  assert.deepEqual(
    unguarded.map(row => `${row.file}#${row.job}`).sort(),
    [
      'agent-handoff-candidate-selector.yml#authenticated-readonly-board-after-selection',
      'single-operating-pc-readonly.yml#verify-operating-seat',
      'independent-cas-main-candidate-preflight.yml#operator-preflight'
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
  assert.deepEqual(fixture.baseline, {
    workflowFiles: 82, topLevelJobs: 104, privateTrueOccurrences: 55,
    affectedJobs: 51, privateOnlyJobs: 16, hybridPrivatePublicJobs: 35,
    publicGuardJobs: 32, noPrivatePredicateJobs: 21, selfHostedJobs: 55
  });
  assert.deepEqual(declared, actual);
  assert.equal(new Set(declared).size, declared.length);
  assert.equal(fixture.dispositions.length, 16);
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
  assert.deepEqual(fixture.baseline, {workflowFiles:82,topLevelJobs:104,mixedJobs:35});
  assert.equal(fixture.traces.length, 35);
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
  assert.equal(trace.length, 16);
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


test('all 55 self-hosted Jobs retain bounded trigger, runner and dependency entry boundaries', () => {
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const selfHosted = inventory.filter(row => row.selfHosted);
  assert.equal(selfHosted.length, 55, 'self-hosted Job set changed; re-audit all entry paths');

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
      if(exact4938SeatRoute){
        assert.match(job.block,/runs-on:\s*\$\{\{/,
          file + '#' + row.job + ': exact #4938 routing must remain expression-gated');
        assert.ok(job.block.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\",\"zgmini-seat-06\"]')"),
          file + '#' + row.job + ': #4938 must route to the single operating seat');
        assert.ok(job.block.includes("fromJSON('[\"self-hosted\",\"Windows\",\"X64\",\"zgmini-pc-control\"]')"),
          file + '#' + row.job + ': other probes must retain the standard operating runner family');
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
            /github\.run_attempt\s*==\s*1/.test(job.block)) ||
          (file === 'independent-cas-main-candidate-preflight.yml' &&
            row.job === 'operator-preflight' &&
            /needs:\s*gate/.test(job.block) &&
            /needs\.gate\.outputs\.eligible\s*==\s*'true'/.test(job.block)),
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
      if (file === 'independent-cas-main-candidate-preflight.yml') {
        const gate = raw.find(candidate => candidate.id === 'gate');
        const operator = raw.find(candidate => candidate.id === 'operator-preflight');
        assert.ok(gate && operator, 'Candidate Preflight must have gate and operating jobs');
        for (const fact of [
          "github.event.repository.id == 1442936296",
          "github.event.repository.owner.id == 327938088",
          "github.event.repository.private == false",
          "github.event.workflow_run.name == 'Independent CAS Main Candidate Publisher'",
          "github.event.workflow_run.event == 'workflow_run'",
          "github.event.workflow_run.head_branch == 'main'",
          "github.event.workflow_run.status == 'completed'",
          "github.event.workflow_run.conclusion == 'success'",
          "github.event.workflow_run.repository.id == 1442936296",
          "github.event.workflow_run.head_repository.id == 1442936296",
          "github.run_attempt == 1"
        ]) assert.ok(gate.block.includes(fact), 'Candidate gate missing fixed provenance: ' + fact);
        assert.match(operator.block, /needs:\s*gate/);
        assert.match(operator.block, /needs\.gate\.outputs\.eligible\s*==\s*'true'/);
        assert.match(operator.block, /runs-on:\s*\[self-hosted,\s*Windows,\s*X64,\s*zgmini-pc-control\]/);
      }
      for (const row of parsed) {
        const job = raw.find(candidate => candidate.id === row.job);
        if (file === 'independent-cas-main-candidate-preflight.yml' && row.job === 'operator-preflight') {
          // The hosted gate verifies the exact Publisher completion and Owner policy.
          // The only self-hosted Job is downstream of that gate and has no separate event identity.
          continue;
        }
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
  assert.equal(names.length, 82, 'current Main workflow file count changed; re-audit all current workflows');
  assert.equal(inventory.length, 104, 'current Main top-level Job count changed; re-audit all current Jobs');
  assert.equal(summary.publicGuardJobs, 32, 'Public-only guard count changed; review the full inventory');
  assert.equal(summary.noPrivatePredicateJobs, 21, 'no-Private-predicate count changed; review the full inventory');
  assert.equal(summary.selfHostedJobs, 55, 'self-hosted Job count changed; review the full inventory');
  assert.ok(names.length > 0 && names.every(name=>parseJobBlocks(read(name),name).length>0), 'every actual workflow must have parsed Jobs');
  assert.equal(new Set(inventory.map(row=>row.file+'::'+row.job)).size,inventory.length,'every actual Job must be unique');
  assert.equal(privateFiles.size, 39, 'affected workflow count changed; review all affected files');
  assert.equal(rawPrivateMatches, 55, 'private predicate count changed; review all affected Jobs');
  assert.equal(parsedPrivateMatches, rawPrivateMatches,
    'a Private predicate exists outside a parsed top-level Job block');
  assert.equal(privateRows.length, 51,
    'affected Job count changed; review per-Job Private predicate duplication');
  assert.equal(privateRows.filter(row => row.privacyClass === 'private-guard-only').length, 16);
  assert.equal(privateRows.filter(row => row.privacyClass === 'private-plus-public-branch').length, 35);
  assert.ok(inventory.every(row => row.runner !== 'UNDECLARED'),
    'every Job must declare a runner');
});

test('development admission matrix matches every current Main workflow Job', () => {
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
  assert.equal(lines.length, 104, 'canonical Main matrix must contain one row per current Job');
  assert.deepEqual(duplicate, [], 'matrix Job entries must be unique');
  assert.deepEqual(missing, [], 'every current Main Job must have a matrix row');
  assert.deepEqual(extra, [], 'matrix must not contain retired or unknown Job rows');
  assert.deepEqual(mismatches, [], 'matrix runner and Private classification must match the current source');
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

test('Native Writer B semantic review preserves approval/readiness separation', () => {
  const semantic = fs.readFileSync(new URL('../docs/operations/DEVELOPMENT_ADMISSION_SEMANTIC_REVIEW.md', import.meta.url), 'utf8');
  const classifier = fs.readFileSync(new URL('../ci-approval/abc-auto-approval.mjs', import.meta.url), 'utf8');
  const observer = fs.readFileSync(new URL('../ci-approval/native-receiver-observe.mjs', import.meta.url), 'utf8');
  const approvalTests = fs.readFileSync(new URL('./abc-auto-approval.test.mjs', import.meta.url), 'utf8');
  const observerTests = fs.readFileSync(new URL('./ci-native-receiver-observe.test.mjs', import.meta.url), 'utf8');

  assert.match(classifier, /const authorization=yes\(x\.existingOwnerApprovedManifest\)\|\|yes\(x\.preauthorizedEffectPolicy\)/);
  assert.match(classifier, /exactRequest','exactEffect','exactTarget','sourceHashMatch','policyMatch','oneShot/);
  assert.match(classifier, /B_READINESS=Object\.freeze\(\['lockLeasePass','backupPass','receiptDurable'\]\)/);
  assert.match(observer, /canExecute:false,canInstall:false,canPublish:false,executionAuthorized:false/);
  assert.match(observer, /operationalWrites:0/);
  assert.match(approvalTests, /B execution readiness is independent and remains fail-closed/);
  assert.match(observerTests, /policy-backed automatic approval separately from operational readiness/);
  assert.match(semantic, /Native Writer B approval and execution readiness are separate/);
  assert.match(semantic, /CONTRACT_MATCH_ONLY/);
  assert.match(semantic, /do not treat.*AUTO_APPROVE.*authorization/i);
});

test('inventory documentation summary matches the current Main 82/104 admission counts', () => {
  const inventory = fs.readFileSync(new URL('../docs/operations/DEVELOPMENT_ADMISSION_JOB_INVENTORY.md', import.meta.url), 'utf8');
  const semantic = fs.readFileSync(new URL('../docs/operations/DEVELOPMENT_ADMISSION_SEMANTIC_REVIEW.md', import.meta.url), 'utf8');
  assert.ok(inventory.includes('Audited Main commit: `1739ed98a08e678be0d643a3c6ce7483fc0e611c`'));
  assert.ok(inventory.includes('104 Job rows across all 82 current workflow files'));
  assert.ok(inventory.includes('| No `repository.private` predicate | 21 |'));
  assert.ok(inventory.includes('| Public guard | 32 |'));
  assert.ok(inventory.includes('| **Total** | **104** |'));
  assert.ok(inventory.includes('104 rows are listed.'));
  assert.ok(inventory.includes('Jobs with no `repository.private == true` predicate: **53**'));
  assert.ok(semantic.includes('Exact current Main baseline: `1739ed98a08e678be0d643a3c6ce7483fc0e611c`'));
  assert.ok(semantic.includes('Public-only guard Jobs: **32**; Jobs without either Private predicate: **21**'));
  assert.ok(semantic.includes('Total Jobs without `repository.private == true`: **53**'));
  assert.ok(semantic.includes('Self-hosted Jobs: **55**'));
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