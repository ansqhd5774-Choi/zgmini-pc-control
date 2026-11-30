import {parseJobBlocks} from '../tools/development-job-inventory.mjs';
import './mixed-public-private-admission.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../.github/workflows/', import.meta.url);
const names = fs.readdirSync(root).filter(name => /\.ya?ml$/i.test(name)).sort();
const read = name => fs.readFileSync(new URL(name, root), 'utf8');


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
    workflowFiles: 81, topLevelJobs: 101, privateTrueOccurrences: 55,
    affectedJobs: 51, privateOnlyJobs: 16, hybridPrivatePublicJobs: 35,
    publicGuardJobs: 31, noPrivatePredicateJobs: 19, selfHostedJobs: 54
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
  assert.equal(names.length, 81, 'current Main workflow file count changed; re-audit all current workflows');
  assert.equal(inventory.length, 101, 'current Main top-level Job count changed; re-audit all current Jobs');
  assert.equal(summary.publicGuardJobs, 31, 'Public-only guard count changed; review the full inventory');
  assert.equal(summary.noPrivatePredicateJobs, 19, 'no-Private-predicate count changed; review the full inventory');
  assert.equal(summary.selfHostedJobs, 54, 'self-hosted Job count changed; review the full inventory');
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
  assert.equal(lines.length, 101, 'canonical Main matrix must contain one row per current Job');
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