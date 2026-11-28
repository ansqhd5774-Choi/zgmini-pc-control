import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const operational=read('.github/workflows/pc-er1-dec31-symbol-batch-a.yml');
const offline=read('.github/workflows/pc-er1-dec31-symbol-pair-contract-tests.yml');

test('PC ER1 execution remains restricted to original owner-issued issue event',()=>{
 const trigger=operational.slice(0,operational.indexOf('\npermissions:'));
 assert.match(trigger,/\n  issues:\s*\n\s+types: \[opened\]/);
 assert.doesNotMatch(trigger,/pull_request|push:|workflow_dispatch:/);
 assert.match(operational,/github\.event\.issue\.title == 'pc-er1-dec31-symbol-batch-a-one-shot'/);
 assert.match(operational,/github\.event\.issue\.title == 'pc-er1-dec31-symbol-pair-resume-once'/);
 assert.match(operational,/contains\(github\.event\.issue\.labels\.\*\.name, 'pc-er1-approved'\)/);
 assert.match(operational,/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/);
 assert.doesNotMatch(operational,/pair-contract-tests:|if: github\.event_name == 'pull_request'/);
 assert.match(operational,/issues: write/);
 const header=operational.slice(0,operational.indexOf('\njobs:'));
 assert.match(header,/^permissions:\n  contents: read\s*$/m);
 assert.doesNotMatch(header,/^concurrency:/m);
 for(const job of ['batch','resume-pair']){
  const block=operational.split('  '+job+':\n')[1];
  assert.ok(block);
  assert.match(block,/^\s*# Keep the existing lane for admitted requests only\.\n    concurrency:\n      group: zgmini-er1-dec31-symbol-batch-a-one-shot\n      cancel-in-progress: false\n    if: >-/);
 }
 assert.doesNotMatch(header,/issues:\s*write/);
 const scoped=[...operational.matchAll(/^    permissions:\n      contents: read\n      issues: write\n    runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/gm)];
 assert.equal(scoped.length,2,'both operational upload jobs must be explicitly scoped');
});

test('offline PR verification uses hosted runner, read-only token and credential-free source',()=>{
 const trigger=offline.slice(0,offline.indexOf('\npermissions:'));
 assert.match(trigger,/\n  pull_request:\s*\n\s+branches: \[main\]/);
 assert.doesNotMatch(trigger,/\n  issues:|\n  push:|workflow_dispatch/);
 assert.match(offline,/\npermissions:\s*\n\s+contents: read\s*\n/);
 assert.doesNotMatch(offline,/^\s*(?:issues|pull-requests):\s*write\s*$/m);
 assert.doesNotMatch(offline,/write-all|self-hosted|GITHUB_TOKEN|pc-job|--upload/);
 assert.match(offline,/runs-on: ubuntu-24\.04/);
 assert.match(offline,/persist-credentials: false/);
 assert.match(offline,/node --test er1-dec31-symbol-pair-resume-entry\.test\.mjs tests\/ci-er1-workflow-pr-boundary\.test\.mjs/);
 for(const p of [
  'er1-dec31-symbol-batch-a-entry.mjs',
  'er1-dec31-symbol-pair-resume-entry.test.mjs',
  '.github/workflows/pc-er1-dec31-symbol-batch-a.yml',
  '.github/workflows/pc-er1-dec31-symbol-pair-contract-tests.yml',
  'tests/ci-er1-workflow-pr-boundary.test.mjs'
 ]){
  assert.ok(trigger.includes("      - '"+p+"'"),'missing PR trigger: '+p);
 }
});


test('ER1 offline PR concurrency is isolated by PR and never touches the operational lane',()=>{
 assert.ok(offline.includes('concurrency:\n  group: er1-pair-contract-pr-'+String.fromCharCode(36)+'{{ github.event.pull_request.number }}\n  cancel-in-progress: true'));
 assert.doesNotMatch(operational,/er1-pair-contract-pr-/);
 assert.doesNotMatch(offline,/zgmini-er1-dec31-symbol-batch-a-one-shot/);
});
