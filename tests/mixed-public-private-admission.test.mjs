import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const workflowRoot = new URL('../.github/workflows/', import.meta.url);
const readWorkflow = name => fs.readFileSync(new URL(name, workflowRoot), 'utf8');
const readSource = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const workflowNames = fs.readdirSync(workflowRoot).filter(name => /\.ya?ml$/i.test(name)).sort();

function parseJobs(source, file) {
  const lines = source.split(/\r?\n/);
  const jobsIndex = lines.findIndex(line => /^jobs:\s*$/.test(line));
  if (jobsIndex < 0) return [];
  const jobs = [];
  let current = null;
  for (let i = jobsIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^\S/.test(line) && line.trim()) break;
    const match = line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
    if (match) {
      if (current) jobs.push(current);
      current = { file, id: match[1], lines: [] };
    } else if (current) current.lines.push(line);
  }
  if (current) jobs.push(current);
  return jobs.map(job => {
    const block = job.lines.join('\n');
    const privateTrue = /github\.event\.repository\.private\s*==\s*true/.test(block);
    const publicFalse = /github\.event\.repository\.private\s*==\s*false/.test(block);
    return {
      ...job,
      block,
      mixed: privateTrue && publicFalse,
      runner: block.match(/^\s{4}runs-on:\s*(.+)$/m)?.[1]?.trim() ?? 'UNDECLARED',
      selfHosted: /self-hosted/i.test(block.match(/^\s{4}runs-on:\s*(.+)$/m)?.[1] ?? ''),
    };
  });
}

const allJobs = workflowNames.flatMap(name => parseJobs(readWorkflow(name), name));
const mixed = allJobs.filter(job => job.mixed);
const find = (file, id) => {
  const job = mixed.find(row => row.file === file && row.id === id);
  assert.ok(job, `missing Mixed Job ${file}#${id}`);
  return job;
};

test('all 35 Mixed Jobs keep an explicit Private path and a separately constrained Public path', () => {
  assert.equal(mixed.length, 35, 'review every new or removed Mixed Job before changing the audited set');
  assert.equal(mixed.filter(job => job.selfHosted).length, 34);
  assert.equal(mixed.filter(job => !job.selfHosted).length, 1);

  for (const job of mixed) {
    const workflow = readWorkflow(job.file);
    const eventSection = workflow.split(/^jobs:\s*$/m)[0];
    assert.match(job.block, /github\.event\.repository\.private\s*==\s*true/, `${job.file}#${job.id}: private path`);
    assert.match(job.block, /github\.event\.repository\.private\s*==\s*false/, `${job.file}#${job.id}: public path`);
    assert.doesNotMatch(eventSection, /^  pull_request(?:_target)?:/m, `${job.file}: no PR event may directly enter a Mixed Job`);
    assert.doesNotMatch(job.block, /pull_request_target/, `${job.file}#${job.id}: no pull_request_target bypass`);
    assert.notEqual(job.runner, 'UNDECLARED', `${job.file}#${job.id}: runner must be explicit`);

    const runLines = job.lines.filter(line => /^\s{8}run:/.test(line)).join('\n');
    assert.doesNotMatch(runLines, /\$\{\{\s*github\.event\.(?:issue|comment)\.(?:body|title)/,
      `${job.file}#${job.id}: user-supplied Issue text must not become shell source`);
  }
});

test('33 Owner-origin Public branches pin repository, Owner and immutable actor identity in the Job gate', () => {
  const special = new Set([
    'ci-approved-writer-b-once.yml#verify-native-receiver',
    'ci-failure-issue-intake.yml#record-verified-failure',
  ]);
  const ownerRows = mixed.filter(job => !special.has(`${job.file}#${job.id}`));
  assert.equal(ownerRows.length, 33);
  for (const job of ownerRows) {
    assert.match(job.block, /github\.event\.repository\.id\s*==\s*1442936296/,
      `${job.file}#${job.id}: fixed repository ID`);
    assert.match(job.block, /github\.event\.repository\.owner\.id\s*==\s*327938088/,
      `${job.file}#${job.id}: fixed Owner ID`);
    assert.match(job.block, /(?:github\.actor_id|github\.event\.sender\.id|github\.event\.issue\.user\.id|github\.event\.workflow_run\.actor\.id)\s*==\s*327938088/,
      `${job.file}#${job.id}: immutable Owner actor/sender/Issue/workflow-run identity`);
  }
});

test('Native Writer B Mixed Public branch is Bot-origin, dual-opt-in, pinned and non-authorizing until preflight', () => {
  const job = find('ci-approved-writer-b-once.yml', 'verify-native-receiver');
  assert.match(job.block, /github\.event\.sender\.id\s*==\s*41898282/);
  assert.match(job.block, /github\.actor\s*==\s*'github-actions\[bot\]'/);
  assert.match(job.block, /ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED\s*==\s*'true'/);
  assert.match(job.block, /ZGMINI_CI_NATIVE_WRITER_B_EXEC_ENABLED\s*==\s*'true'/);

  const observer = readSource('ci-approval/native-receiver-observe.mjs');
  assert.match(observer, /event\.sender\?\.id!==41898282/);
  assert.match(observer, /event\.sender\.type!=='Bot'/);
  assert.match(observer, /publicWriterEventOptIn\(effect,env,event\.repository\.private\)/);
  assert.match(readSource('writer-b/contract.mjs'), /manifest\.runCount===1/);
  assert.match(readSource('ci-approval/native-receiver-contract.mjs'), /sourceRun\.run_attempt!==policy\.sourceAttempt/);
  assert.match(observer, /canExecute:false,canInstall:false,canPublish:false/);
  assert.match(observer, /executionAuthorized:false/);

  const executor = readSource('ci-approval/native-writer-b-execute.mjs');
  assert.match(executor, /authorizeWriterBNative/);
  assert.match(executor, /performWriterBInstall/);
  assert.match(executor, /if\(mode==='--preflight'\)/);
  assert.match(executor, /need\(mode==='--preflight'\|\|mode==='--execute'/);
  assert.ok(executor.indexOf("if(mode==='--preflight')") < executor.indexOf('performWriterBInstall('),
    'native Writer B installer must remain after the preflight-only early return');
});

test('Public CI failure intake is a hosted metadata-only Bot observer with an exact allowlist', () => {
  const job = find('ci-failure-issue-intake.yml', 'record-verified-failure');
  assert.match(job.block, /runs-on:\s*ubuntu-24\.04/);
  assert.match(job.block, /scripts\/ci-failure-issue\.mjs/);
  const source = readSource('scripts/ci-failure-issue.mjs');
  assert.match(source, /const WORKFLOWS=Object\.freeze/);
  assert.match(source, /PUBLIC_WORKFLOW_PATHS=Object\.freeze/);
  assert.match(source, /function publicRunIdentity\(run\)/);
  assert.match(source, /const exactPublicRepo=r=>/);
  assert.match(source, /run\.actor\?\.id!==41898282/);
  assert.match(source, /event\.repository\.private===false/);
  assert.match(source, /workflow_id/);
  assert.match(source, /'id','run_attempt','workflow_id'/);
  assert.match(source, /never fetch or publish job logs/);
});

test('Handoff Mixed routes revalidate Owner/source provenance inside their invoked validators', () => {
  const contract = readSource('agent-handoff/contract.mjs');
  assert.match(contract, /repository\.private===false/);
  assert.match(contract, /repository\.id===1442936296/);
  assert.match(contract, /repository\.owner\?\.id===327938088/);
  assert.match(contract, /issue\.user\.id===327938088/);

  const selector = readSource('agent-handoff/queue-dispatcher.mjs');
  assert.match(selector, /SOURCE_WORKFLOWS/);
  assert.match(selector, /workflow_run\?\.conclusion !== 'success'/);
  assert.match(selector, /workflow_run\?\.actor\?\.login !== HANDOFF_OWNER/);

  const board = readSource('agent-handoff/queue-board-runner.mjs');
  assert.match(board, /validateDirectIntakeFollowup/);
  assert.match(board, /validateFailureIntakeFollowup/);
  assert.match(board, /GITHUB_REF!=='refs\/heads\/main'/);
  assert.match(board, /run\.run_attempt/);

  const pcFailure = readSource('agent-handoff/pc-failure-producer.mjs');
  assert.match(pcFailure, /run\?\.workflow_id === 404502862/);
  assert.match(pcFailure, /run\?\.actor\?\.id === 327938088/);
  assert.match(pcFailure, /run\?\.head_repository\?\.id === 1442936296/);

  const writerFailure = readSource('agent-handoff/writer-b-failure-producer.mjs');
  assert.match(writerFailure, /assertCompletedWriterBEvent/);
  assert.match(writerFailure, /const MANIFEST_PATH =/);
  assert.match(writerFailure, /MANIFEST_PATH\.test/);
});

test('Mixed Job inventory and semantic review remain the same 35 source rows', () => {
  const semantic = readSource('docs/operations/DEVELOPMENT_ADMISSION_SEMANTIC_REVIEW.md');
  const mixedSection = semantic.split('## A. 35 Mixed Private/Public Jobs')[1]?.split('## B. 16 Private-only self-hosted Jobs')[0] ?? '';
  const rows = mixedSection.split(/\r?\n/).filter(line => line.startsWith('| `'));
  const currentKeys = mixed.map(job => `${job.file} / ${job.id}`).sort();
  const documentKeys = rows.map(line => line.split('|')[1]?.trim().replaceAll('`', '')).sort();
  assert.equal(documentKeys.length, 35);
  assert.deepEqual(documentKeys, currentKeys);
});
