import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const workflow = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)),
  '../.github/workflows/agent-handoff-pr-evidence.yml'), 'utf8').replace(/\r\n/g, '\n');

test('workflow assertions tolerate Windows CRLF checkout without changing source', () => {
  const windowsWorkflow = workflow.replace(/\n/g, '\r\n');
  assert.equal(windowsWorkflow.replace(/\r\n/g, '\n'), workflow);
});

test('new handoff CI is PR-only, owner-label gated, and cannot run on push or schedule', () => {
  assert.match(workflow, /^on:\n  pull_request:\n    types: \[labeled\]/m);
  assert.match(workflow, /pull_request\.user\.login == 'ansqhd5774-Choi'/);
  assert.match(workflow, /pull_request\.head\.repo\.full_name == github\.repository/);
  assert.match(workflow, /pull_request\.base\.ref == 'main'/);
  assert.match(workflow, /contains\(github\.event\.pull_request\.labels\.\*\.name, 'agent-handoff-ci'\)/);
  assert.match(workflow, /github\.event\.label\.name == 'agent-handoff-ci'/);
  assert.match(workflow, /github\.event\.action == 'labeled'/);
  assert.doesNotMatch(workflow, /types: \[[^\]]*synchronize|github\.event\.action == 'synchronize'|types: \[opened|reopened/);
  assert.doesNotMatch(workflow, /(^|\n)\s*(push|schedule|workflow_dispatch|pull_request_target):/);
});

test('new handoff CI runs on ephemeral hosted Windows with read-only exact-head checkout', () => {
  assert.match(workflow, /permissions:\n  contents: read/);
  assert.match(workflow, /ref: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/);
  assert.match(workflow, /persist-credentials: false/);
  assert.match(workflow, /actions\/checkout@11d5960a326750d5838078e36cf38b85af677262/);
  assert.match(workflow, /actions\/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020/);
  assert.doesNotMatch(workflow, /uses: actions\/(checkout|setup-node)@v\d/);
  assert.match(workflow, /run: node --test --test-concurrency=1 "tests\/agent-handoff\*\.test\.mjs"/);
  assert.match(workflow, /runs-on: windows-latest/);
  assert.doesNotMatch(workflow, /self-hosted|zgmini-handoff-ci-isolated/);
  assert.match(workflow, /github\.repository == 'ansqhd5774-Choi\/zgmini-pc-control'/);
  assert.match(workflow, /github\.event\.repository\.id == 1442936296/);
  assert.match(workflow, /github\.event\.repository\.owner\.id == 327938088/);
  assert.match(workflow, /github\.event\.pull_request\.user\.id == 327938088/);
  assert.match(workflow, /github\.event\.pull_request\.head\.repo\.id == 1442936296/);
  assert.match(workflow, /github\.actor == 'ansqhd5774-Choi'/);
  assert.match(workflow, /defaults:\s*\n\s+run:\s*\n\s+shell: cmd/);
  assert.match(workflow, /timeout-minutes: 5/);
  // Only admitted jobs enter the queue. Every manually reviewed PR HEAD
  // retains its own non-cancelled execution evidence.
  assert.doesNotMatch(workflow, /^concurrency:\s*$/m);
  assert.match(workflow,
    /jobs:\n  handoff-source-tests:\n(?:    #[^\n]*\n)*    concurrency:\n      group: zgmini-handoff-ci-\$\{\{ github\.event\.pull_request\.number \}\}-\$\{\{ github\.event\.pull_request\.head\.sha \}\}\n      cancel-in-progress: false\n      queue: max/);
  assert.doesNotMatch(workflow,/cancel-in-progress: true/);
  assert.doesNotMatch(workflow, /runs-on: ubuntu-latest|zgmini-pc-control\]|node\.exe|\$\{\{\s*secrets\.|issues: write|actions: write/);
  assert.doesNotMatch(workflow, /^(?:\s*)(?:artifact|cache|schedule):/m);
});

test('CI preserves manual SHA review rather than auto-testing synchronize or branch pushes',()=>{
  const source=workflow;
  assert.match(source,/types: \[labeled\]/);
  assert.match(source,/github\.event\.action == 'labeled'/);
  assert.match(source,/github\.event\.label\.name == 'agent-handoff-ci'/);
  assert.doesNotMatch(source,/types: \[[^\]]*(synchronize|opened|reopened)/);
  const job=source.slice(source.indexOf('jobs:\n  handoff-source-tests:'));
  const queueIndex=job.indexOf('    concurrency:\n');
  const ifIndex=job.indexOf('    if: >-\n');
  assert.ok(queueIndex>=0 && queueIndex<ifIndex);
  assert.equal((source.match(/^      queue: max$/gm)||[]).length,1);
});
