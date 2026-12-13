import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './public-migration-job-inventory.test.mjs';
// #6933: run SEC Writer read-only projection and integration checks in existing CI.
import '../controller/company-sec-evidence-projection.test.mjs';
import '../controller/company-sec-evidence-integration-6933.test.mjs';
const root=new URL('../',import.meta.url);
const read=n=>fs.readFileSync(new URL('.github/workflows/'+n,root),'utf8').replaceAll('\r','');
const retired=['ci-approval-controller-b.yml','ci-native-auto-publish.yml','cnn-sidecar-b-source-ci.yml','w04-r6-dol-manual-source-tests.yml','w05-publication-source-ci.yml','w06-task-create-b-source-ci.yml'];
test('live workflows have no physical isolated-PC routing',()=>{
 for(const n of fs.readdirSync(new URL('.github/workflows/',root))){
  assert.doesNotMatch(read(n),/zgmini-handoff-ci-isolated|zgmini-handoff-ci-spare-01|DESKTOP-N62L0NG/,n);
 }
 for(const n of retired)assert.equal(fs.existsSync(new URL('.github/workflows/'+n,root)),false,n);
});
test('metadata uses existing operating seat without PR candidate execution or new permissions',()=>{
 for(const n of fs.readdirSync(new URL('.github/workflows/',root)).filter(n=>/^agent-handoff/.test(n)&&!['agent-handoff-pr-evidence.yml'].includes(n))){
  const y=read(n);const pooled=['agent-handoff-proactive-diagnostics.yml','agent-handoff-deep-diagnostics.yml','agent-handoff-queue-board.yml','agent-handoff-candidate-selector.yml'].includes(n);
  if(pooled)assert.match(y,/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/,n);
  else assert.match(y,/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control, zgmini-seat-06\]/,n);
  assert.doesNotMatch(y,/^  pull_request(?:_target)?:|pull_request\.head\.sha|secrets\./m,n);
  assert.match(y,/cancel-in-progress: false/,n);assert.match(y,/persist-credentials: false/,n);
 }
});
test('physical handoff inventory jobs are gone and operating inventory survives',()=>{
 for(const n of ['pc-host-inventory-readonly.yml','pc-process-inventory-readonly.yml']){
  const y=read(n);
  // Status-only hosted jobs may precede the operating job. Its existence,
  // not its YAML declaration order, is the single-PC routing invariant.
  assert.match(y,/^jobs:$/m,n);
  const operatingJob=n==='pc-host-inventory-readonly.yml'?'operating-pc-inventory':'operating-process-snapshot';
  assert.ok(y.split('\n').includes('  '+operatingJob+':'),n);
  assert.doesNotMatch(y,/^  (?:handoff-|public-controller-b|ci-receipt|.*source-tests)|pull_request:/m);
  assert.match(y,/github\.actor == 'ansqhd5774-Choi'/);assert.match(y,/github\.run_attempt == 1/);
 }
});
test('single-PC runtime proof is owner/main gated and makes no operational changes',()=>{
 const y=read('single-operating-pc-readonly.yml');
 for(const pin of ["github.repository_id == '1442936296'","github.repository_owner_id == '327938088'","github.actor == 'ansqhd5774-Choi'","github.ref == 'refs/heads/main'",'github.run_attempt == 1',"[Environment]::MachineName.ToUpperInvariant()","$actualHost -ne 'PC'","ZGMINI_JOB_RUNNER: ${{ runner.name }}","$env:ZGMINI_JOB_RUNNER -ne 'zgmini-pc-06'"])assert.ok(y.includes(pin),pin);
 assert.doesNotMatch(y,/\$env:(?:COMPUTERNAME|RUNNER_NAME)\b/);
 assert.doesNotMatch(y,/uses:|: write|GITHUB_TOKEN|workflow_dispatch\.inputs|Invoke-WebRequest|Set-Content|Start-Process/);
 assert.match(y,/operationalWrites = 0/);
});
