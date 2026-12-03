// Historical two-PC workflow assertions use immutable fixtures; current topology is tested in single-operating-pc.test.mjs.
import {historicalWorkflowUrl} from './helpers/historical-workflow-url.mjs';
import './ci-controller-b-host-state-readonly.test.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assertJobQueueMapping} from './helpers/workflow-job-fields.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {assessPublicSourceCi,runPublicSourceCiGuard} from '../tools/public-source-ci-guard.mjs';
// Reuse immutable Public source CI; no workflow byte change or Windows B dispatch.
// Retain the old V1/V2 source guards alongside the new V2-to-V3 successor.
import '../writer-b/preview-transport.test.mjs';
import '../r54-readiness-once/entry.test.mjs';
import '../sidecar-b/contract.test.mjs';
import '../sidecar-b/w06-r3-operating-approval.test.mjs';
import '../sidecar-b/w06-r3-sevenmin-approval.test.mjs';
import '../sidecar-b/w06-v2-to-v3-pin-only.test.mjs';
// Reuse the existing immutable GitHub-hosted source CI for the V2 live preimage read.
import '../sidecar-b/operating-probe.test.mjs';
// Public W06 independent Windows preimage path is READONLY, never an install.
import '../sidecar-b/public-v3-independent-preimage-readonly.test.mjs';
// Public B new operator remains disabled until separately approved exact effect.
import '../sidecar-b/public-v3-independent-owner-b-once.test.mjs';
// Exact approved Controller audit two-file B source-only regression.
import './controller-audit-public-b-operator-once.test.mjs';
import './controller-audit-lineage-public-b-operator-once.test.mjs';
// Fixed S6 journal regression on GitHub-hosted source only; no Windows access.
import './controller-s6-4069-public-a.test.mjs';
// Completed #3650 lifecycle and historical upload contract; injected source-only fixtures.
import './report-recovery-3650-once.test.mjs';
// Reuse existing lifecycle checks in Public hosted CI; no pinned YAML edits.
import './retired-one-shots-20261120.test.mjs';
import '../infl19-d1-publish-candidate/inflation19-delta-b-contract.test.mjs';
import './ci-failure-issue.test.mjs';
import './process-inventory-unstarted-receipt.test.mjs';
// WP06 #5259 exact prior-source backup proof remains an active hosted regression.
import './installed-recovery-readiness-5259.test.mjs';
import './public-a-pin-failure-receipt.test.mjs';
import '../inflation19-gas-refresh-b/gas-refresh.test.mjs';
import '../inflation19-gas-refresh-b/receiver.test.mjs';
import './er1-nov30-batch20-one-shot-entry.test.mjs';
import './er1-nov30-batch20-recovery-entry.test.mjs';
import './er1-nov30-actual-pilot-entry.test.mjs';

const repo='ansqhd5774-Choi/zgmini-pc-control', id=1442936296;
const owner='ansqhd5774-Choi', ownerId=327938088;
const sha='a'.repeat(40);
const good=()=>({
  env:{GITHUB_EVENT_NAME:'pull_request',GITHUB_REPOSITORY:repo,
    RUNNER_ENVIRONMENT:'github-hosted',GITHUB_SHA:'c'.repeat(40)},
  event:{action:'synchronize',number:42,
    repository:{id,full_name:repo,private:false,visibility:'public',
      owner:{id:ownerId,login:owner}},
    pull_request:{number:42,user:{id:ownerId,login:owner},
      head:{sha,repo:{id,full_name:repo}},
      base:{ref:'main',sha:'b'.repeat(40),repo:{id,full_name:repo}}}}
});

const deny=(sample,code)=>{
 const out=assessPublicSourceCi(sample);
 assert.equal(out.status,'BLOCKED');assert.equal(out.code,code);
 assert.equal(out.executionAuthorized,false);
 assert.equal(out.operationalWrites,0);
};

test('public same-repo owner PR on GitHub-hosted is source-only',()=>{
 const result=assessPublicSourceCi(good());
 assert.equal(result.status,'PASS');
 assert.equal(result.code,'PUBLIC_SOURCE_CI_ONLY');
 assert.equal(result.selfHostedAuthorized,false);
 assert.equal(result.controllerBAuthorized,false);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.operationalWrites,0);
});

test('private, missing metadata, spoofed owner or repository identity are rejected',()=>{
 for(const patch of [
   s=>{s.event.repository.private=true;},
   s=>{s.event.repository.visibility='private';},
   s=>{s.event.repository.id=1;},
   s=>{s.event.repository.full_name='someone/fork';},
   s=>{s.event.repository.owner.id=123;},
   s=>{delete s.event.repository.owner;},
   s=>{delete s.event.repository;},
 ]){const s=good();patch(s);deny(s,'PUBLIC_CI_REPOSITORY_MISMATCH');}
});

test('untrusted Runner or job event can never gain public CI admission',()=>{
 for(const patch of [
   s=>{s.env.RUNNER_ENVIRONMENT='self-hosted';},
   s=>{s.env.GITHUB_EVENT_NAME='workflow_dispatch';},
   s=>{s.env.GITHUB_REPOSITORY='other/repo';},
   s=>{s.env.GITHUB_SHA='not-a-sha';},
   s=>{delete s.env.RUNNER_ENVIRONMENT;},
 ]){const s=good();patch(s);deny(s,'PUBLIC_CI_HOST_OR_EVENT_UNTRUSTED');}
});

test('untrusted fork, author, workflow action or PR commit is rejected',()=>{
 for(const patch of [
   s=>{s.event.action='labeled';},
   s=>{s.event.pull_request.user.login='attacker';},
   s=>{s.event.pull_request.user.id=5;},
   s=>{s.event.pull_request.head.repo.id=9;},
   s=>{s.event.pull_request.base.repo.full_name='other/fork';},
   s=>{s.event.pull_request.base.ref='development';},
   s=>{s.event.pull_request.head.sha='b'.repeat(40);},
   s=>{s.event.pull_request.number=33;},
   s=>{delete s.event.pull_request;},
 ]){const s=good();patch(s);deny(s,'PUBLIC_CI_PR_ORIGIN_UNTRUSTED');}
});

test('fixed source-CI gate rejects malformed and missing event files',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-public-ci-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const file=path.join(root,'event.json');
 const s=good();
 assert.equal(runPublicSourceCiGuard(s.env).code,'PUBLIC_CI_EVENT_FILE_UNAVAILABLE');
 fs.writeFileSync(file,'invalid json');
 assert.equal(runPublicSourceCiGuard({...s.env,GITHUB_EVENT_PATH:file}).code,
   'PUBLIC_CI_EVENT_FILE_INVALID');
 fs.writeFileSync(file,JSON.stringify(s.event));
 assert.equal(runPublicSourceCiGuard({...s.env,GITHUB_EVENT_PATH:file}).status,'PASS');
});

// Exact approval pin acceptance belongs to the existing hosted source CI;
// this does not invoke any Windows operator or grant an operational lease.
test('W06 V3 operator pins owner merged effect #4289 and reviewed source #4293',()=>{
 const op=fs.readFileSync(new URL('../sidecar-b/public-v3-independent-owner-b-once.mjs',import.meta.url),'utf8');
 const manifest=JSON.parse(fs.readFileSync(new URL('../approvals/sidecar-b/w06-cnn-v2-to-v3-20261128.json',import.meta.url),'utf8'));
 assert.match(op,/const APPROVAL_PR=4289;/);
 assert.match(op,/const APPROVAL_MERGE='1c0e8b2e3b032548548b42df535dc060a40ff64c';/);
 assert.match(op,/const REVIEWED_SOURCE_PR=4293;/);
 assert.equal(manifest.status,'APPROVED_B');
 assert.equal(manifest.schema,'ZGMINI_CNN_SIDECAR_ONEFILE_B_V3');
 assert.equal(manifest.beforeSha256,'eb3c43bf8fba6ea4e51f3e84b77f9ec13000db9d9e38077ffd914950d7080b6b');
 assert.equal(manifest.afterSha256,'894411dea16462c4ee305f7ec80102d81662063f5f76c8a8384f04977e860ac3');
 assert.equal(manifest.runCount,1);
 for(const key of ['allowProviderCalls','allowDbChanges','allowD1Writes','allowTaskChanges'])assert.equal(manifest[key],false);
});

import './controller-s6-4069-b-approval.test.mjs';

import './controller-s6-4069-owner-install.test.mjs';

// All archived YAMLs are evidence, never GitHub event subscriptions.
test('all archived workflow fixtures remain outside the live workflow directory',()=>{
 const archive=new URL('./fixtures/retired-workflows/',import.meta.url);
 const active=new URL('../.github/workflows/',import.meta.url);
 const names=fs.readdirSync(archive).filter(name=>/\.ya?ml$/i.test(name));
 assert.ok(names.length>0);
 for(const name of names)assert.equal(fs.existsSync(new URL(name,active)),false,name);
});

// A completed-event subscription is necessary for failure intake; only
// admitted failure jobs may reserve its serialized write lane.
test('CI failure intake keeps its writer queue inside the admitted job',()=>{
 const yml=fs.readFileSync(new URL('../.github/workflows/ci-failure-issue-intake.yml',import.meta.url),'utf8');
 assert.equal(yml.split('\n').filter(line=>line==='concurrency:').length,0);
 assertJobQueueMapping(yml,'record-verified-failure','ci-failure-issue-intake');
});

// Keep existing private read-only admission and resource groups intact; unrelated
// issue events must not occupy or replace the pending diagnostic job.
test('Inflation read-only workflows serialize only admitted diagnostic jobs',()=>{
 const cases=[
  [
    "pc-inflation19-public-diff-readonly-once.yml",
    "compare",
    "zgmini-inflation19-pc-public-diff-readonly",
    "pc-inflation19-pc-public-diff-readonly-once"
  ],
  [
    "pc-inflation19-public-preview-readonly-once.yml",
    "inflation19_preview",
    "zgmini-inflation19-public-preview-readonly",
    "pc-inflation19-public-preview-readonly-once"
  ],
  [
    "pc-inflation19-public-runtime-readonly-once.yml",
    "verify",
    "zgmini-inflation19-public-runtime-readonly",
    "pc-inflation19-public-runtime-readonly-once"
  ],
  [
    "pc-inflation19-writer-source-a.yml",
    "read-only-source-identity",
    "inflation19-writer-source-a-single-lane",
    "pc-inflation19-writer-source-inventory-a"
  ],
  [
    "pc-inflation-19-inventory-b-once.yml",
    "inflation19",
    "zgmini-inflation19-private-inventory",
    "pc-inflation-19-inventory-readonly-once"
  ]
];
 for(const [name,job,group,title] of cases){
  const yml=fs.readFileSync(historicalWorkflowUrl(name),'utf8').replace(/\r\n/g,'\n');
  assert.equal(yml.split('\n').filter(line=>line==='concurrency:').length,0,name);
  assert.ok(yml.includes('  '+job+':\n    # Reserve the existing single lane only for admitted read-only requests.\n    concurrency:\n      group: '+group+'\n      cancel-in-progress: false\n    if: >-'),name);
  assert.ok(yml.includes("github.event.repository.private == true"),name);
  assert.ok(yml.includes("github.actor == 'ansqhd5774-Choi'"),name);
  assert.ok(yml.includes("github.event.issue.title == '"+title+"'"),name);
  assert.ok(yml.includes('runs-on: [self-hosted, Windows, X64, zgmini-pc-control]'),name);
  assert.equal(yml.includes('workflow_dispatch:'),false,name);
 }
});

// Preserve the shared batch/pair lane and every original admission condition.
test('ER1 queues are scoped to admitted jobs with original lane names',()=>{
 const cases=[
  [
    "pc-er1-nov-forecast-publish.yml",
    "zgmini-er1-nov-forecast-publish-b",
    [
      [
        "saved-forecast-publish",
        "pc-er1-nov-forecast-publish"
      ]
    ]
  ],
  [
    "pc-er1-nov-forecast-shadow.yml",
    "zgmini-er1-nov-forecast-shadow",
    [
      [
        "saved-forecast-shadow",
        "pc-er1-nov-forecast-shadow"
      ]
    ]
  ],
  [
    "pc-er1-nov30-capture.yml",
    "zgmini-er1-nov30-one-shot",
    [
      [
        "capture",
        "pc-er1-nov30-capture-one-shot"
      ]
    ]
  ],
  [
    "pc-er1-nov30-full.yml",
    "zgmini-er1-nov30-full-b",
    [
      [
        "november-full",
        "pc-er1-nov30-full"
      ]
    ]
  ],
  [
    "pc-er1-nov30-saved-actual-audit.yml",
    "zgmini-er1-nov30-saved-audit",
    [
      [
        "saved-audit",
        "pc-er1-nov30-saved-actual-audit"
      ]
    ]
  ],
  [
    "pc-er1-dec31-symbol-batch-a.yml",
    "zgmini-er1-dec31-symbol-batch-a-one-shot",
    [
      [
        "batch",
        "pc-er1-dec31-symbol-batch-a-one-shot"
      ],
      [
        "resume-pair",
        "pc-er1-dec31-symbol-pair-resume-once"
      ]
    ]
  ]
];
 for(const [name,group,jobs] of cases){
  const yml=fs.readFileSync(historicalWorkflowUrl(name),'utf8').replace(/\r\n/g,'\n');
  assert.equal(yml.split('\n').filter(line=>line==='concurrency:').length,0,name);
  assert.equal(yml.split('    concurrency:\n').length-1,jobs.length,name);
  for(const [job,title] of jobs){
   const block=yml.split('  '+job+':\n')[1];
   assert.ok(block,name+':'+job);
   assert.ok(block.startsWith('    # Keep the existing lane for admitted requests only.\n    concurrency:\n      group: '+group+'\n      cancel-in-progress: false\n    if: >-'),name+':'+job);
   const guard=block.split('    runs-on:')[0];
   for(const condition of ["github.event.repository.private == true","github.actor == 'ansqhd5774-Choi'","github.event.issue.user.login == 'ansqhd5774-Choi'","github.event.issue.title == '"+title+"'","contains(github.event.issue.labels.*.name, 'pc-er1-approved')"])assert.ok(guard.includes(condition),name+':'+job+':'+condition);
  }
  assert.ok(yml.includes('runs-on: [self-hosted, Windows, X64, zgmini-pc-control]'),name);
  assert.ok(!yml.includes('workflow_dispatch:'),name);
 }
});

// Reuse existing effect/issue locks only after admission; no authority changes.
test('Common publication and approval admission lanes belong to admitted jobs',()=>{
 const cases=[
  [
    "pc-publication-b.yml",
    "approved-publication-b",
    "zgmini-pc-publication-b-single-lane",
    false
  ],
  [
    "pc-shared-issue-admission.yml",
    "inspect-known-approval-issue",
    "zgmini-shared-admission-${{ github.event.issue.number }}",
    true
  ],
  [
    "pc-approved-runtime-a-once.yml",
    "read-approved-runtime",
    "zgmini-approved-runtime-a-${{ github.event.issue.number }}",
    false
  ]
];
 for(const [name,job,group,queue] of cases){
  const yml=fs.readFileSync(historicalWorkflowUrl(name),'utf8').replace(/\r\n/g,'\n');
  assert.equal(yml.split('\n').filter(line=>line==='concurrency:').length,0,name);
  const block=yml.split('  '+job+':\n')[1];
  assert.ok(block,name);
  assert.ok(block.startsWith('    # Reserve the existing lane only for admitted requests.\n    concurrency:\n      group: '+group+'\n      cancel-in-progress: false\n'+(queue?'      queue: max\n':'')),name);
  assert.ok(block.includes("github.event.repository.private == true"),name);
  assert.ok(block.includes("github.actor == 'ansqhd5774-Choi'"),name);
  assert.ok(!yml.includes('workflow_dispatch:'),name);
 }
});
import './publication-preflight.test.mjs';
import './publication-executor.test.mjs';
import './shared-resource-issue-admission.test.mjs';
import './shared-resource-controller-independent.test.mjs';

// Reuse the existing hosted fixture harness without changing pinned workflow bytes.
import './agent-handoff-job-concurrency.test.mjs';
import './agent-handoff-queue-selector.test.mjs';


test('Watchdog upgrade and activation retain one shared lane only for admitted jobs',()=>{
 for(const [name,job] of [['pc-watchdog-b-upgrade-once.yml','watchdog-b-approved-only'],['pc-watchdog-guardian-activate-once.yml','guardian-watchdog-activation-b']]){
  const yml=fs.readFileSync(historicalWorkflowUrl(name),'utf8').replace(/\r\n/g,'\n');
  assert.doesNotMatch(yml,/^concurrency:/m);
  const block=yml.split('  '+job+':\n')[1];
  assert.ok(block,name);
  assert.match(block,/^    # Preserve one shared Watchdog lane, only after the job is admitted\.\n    concurrency:\n      group: zgmini-watchdog-b-one-at-a-time\n      cancel-in-progress: false\n    if: >-/);
  assert.equal((yml.match(/group: zgmini-watchdog-b-one-at-a-time/g)||[]).length,1);
  for(const guard of ["github.event.repository.private == true","github.actor == 'ansqhd5774-Choi'","github.event.sender.login == 'ansqhd5774-Choi'","github.event.issue.user.login == 'ansqhd5774-Choi'","contains(github.event.issue.labels.*.name, 'pc-maintenance')","github.run_attempt == 1"])assert.ok(block.includes(guard),guard);
  assert.ok(!yml.includes('workflow_dispatch:'));
 }
});

test('Host inventory PRs do not share an empty Issue queue and source tests have no write permission',()=>{
 const yml=fs.readFileSync(new URL('./fixtures/retired-two-pc/workflows/pc-host-inventory-readonly.yml',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 assert.ok(yml.includes("group: pc-host-inventory-${{ github.event.issue.number || format('pr-{0}', github.event.pull_request.number) }}"));
 assert.match(yml,/^permissions: \{\}$/m);
 const source=yml.split('  inventory-source-tests:\n')[1].split('  operating-pc-inventory:\n')[0];
 assert.match(source,/^    permissions:\n      contents: read\n    if: >-/);
 assert.doesNotMatch(source,/contents: write|issues: write/);
 for(const job of ['operating-pc-inventory','handoff-pc-inventory','operating-c996-volume-identity','handoff-c996-winpe-vm-firmware']){
   const block=yml.split('  '+job+':\n')[1];
   assert.match(block,/^    permissions:\n      contents: write\n      issues: write\n    if: >-/);
 }
});

// Exercise the exact closed-receipt replay contract in the existing hosted suite.
import './ci-failure-issue-replay.test.mjs';


test('offline issue lifecycle fixtures isolate PR supersession from manual dispatch',()=>{
 const yml=fs.readFileSync(new URL('../.github/workflows/issue-lifecycle-eligibility-ci.yml',import.meta.url),'utf8');
 assert.ok(yml.includes("group: issue-lifecycle-fixtures-"+String.fromCharCode(36)+"{{ github.event_name == 'pull_request' && format('pr-{0}', github.event.pull_request.number) || format('manual-{0}', github.run_id) }}"));
 assert.ok(yml.includes("cancel-in-progress: "+String.fromCharCode(36)+"{{ github.event_name == 'pull_request' }}"));
 assert.match(yml,/^  workflow_dispatch:/m);
 assert.match(yml,/^  contents: read$/m);
 assert.doesNotMatch(yml,/self-hosted|issues: write/);
});

test('failure intake excludes ineligible events and public repository mismatches before runner allocation',()=>{
 const yml=fs.readFileSync(new URL('../.github/workflows/ci-failure-issue-intake.yml',import.meta.url),'utf8');
 const guard=yml.split('    if: >-\n')[1].split('    runs-on:')[0];
 for(const event of ['pull_request','push','workflow_dispatch'])assert.ok(guard.includes("github.event.workflow_run.event == '"+event+"'"));
 for(const condition of ["github.event.workflow_run.status == 'completed'","github.event.workflow_run.repository.id == 1442936296","github.event.workflow_run.repository.full_name == github.repository","github.event.workflow_run.repository.private == false","github.event.workflow_run.head_repository.id == 1442936296","github.event.workflow_run.head_repository.private == false","github.event.repository.private == true ||"])
  assert.ok(guard.includes(condition),condition);
 assertJobQueueMapping(yml,'record-verified-failure','ci-failure-issue-intake');
});


test('SEC source-only checks supersede stale PRs without sharing a lane or retaining credentials',()=>{
 const cases=[['sec-core-fourfile-writer-b-ci.yml','sec-core-fourfile-pr','node --test tests/sec-core-fourfile-b-approval.test.mjs tests/sec-core-structural-insertion.test.mjs'],['sec-core-structural-insert-test.yml','sec-core-structural-pr','node --test tests/sec-core-structural-insertion.test.mjs']];
 for(const [file,lane,command] of cases){
  const yml=fs.readFileSync(historicalWorkflowUrl(file),'utf8');
  assert.ok(yml.includes('concurrency:\n  group: '+lane+'-'+String.fromCharCode(36)+'{{ github.event.pull_request.number }}\n  cancel-in-progress: true'));
  assert.match(yml,/^  contents: read$/m);
  assert.match(yml,/^  pull_request:/m);
  assert.doesNotMatch(yml,/^  (issues|push|workflow_dispatch|schedule):/m);
  assert.match(yml,/persist-credentials: false/);
  assert.ok(yml.includes(command));
  assert.doesNotMatch(yml,/self-hosted|issues: write/);
 }
});


test('independent source checks run after actual preparation while retaining hard failures',()=>{
 const cases=[['controller-d05-source-readonly-tests.yml',1,false],['w04-r6-dol-manual-source-tests.yml',9,true],['w05-publication-source-ci.yml',4,false],['pc-process-inventory-readonly.yml',5,false]];
 for(const [file,count,host] of cases){
  const all=fs.readFileSync(historicalWorkflowUrl(file),'utf8');
  const yml=file==='pc-process-inventory-readonly.yml'?all.split('  operating-process-snapshot:')[0]:all;
  const steps=yml.split(/(?=^      - name: )/m).filter(s=>/^        run: node --(?:test|check)\b/m.test(s));
  assert.equal(steps.length,count,file);
  const guard="!cancelled() && steps.checkout.outcome == 'success' && steps.node_setup.outcome == 'success'"+(host?" && steps.isolated_host.outcome == 'success'":"");
  for(const step of steps){
   const optional=step.includes("Check C operator service account preflight")?" && hashFiles('tests/ci-controller-b-c-operator-readonly.test.mjs') != ''":'';
   assert.ok(step.includes('        if: '+String.fromCharCode(36)+'{{ '+guard+optional+' }}'),file+':'+step.split('\n')[0]);
  }
  assert.match(yml,/id: checkout\n/);assert.match(yml,/id: node_setup\n/);
  if(host)assert.ok(yml.indexOf('id: isolated_host')<yml.indexOf(steps[0]),file);
  assert.doesNotMatch(yml,/continue-on-error:\s*true/);
 }
 const w05=fs.readFileSync(new URL('./fixtures/retired-two-pc/workflows/w05-publication-source-ci.yml',import.meta.url),'utf8');
 for(const command of ['node --check w05-r304-service-b/once.mjs','node --check w05-r304-service-b/report.mjs','node --test w05-r304-service-b/contract.test.mjs'])assert.ok(w05.includes('        run: '+command));
});

// Exercise the existing diagnostic suites, including real injected lost-ACK paths,
// on the existing Public source-only host without changing its pinned workflow.
import './agent-handoff-proactive-diagnostics.test.mjs';
import './agent-handoff-deep-diagnostics.test.mjs';

// Exercise the shared PC/Writer B direct-route readback contract on hosted CI.
import './agent-handoff-bot-direct-route.test.mjs';

import './agent-handoff-pc-failure-producer.test.mjs';
import './shared-resource-wait-ledger.test.mjs';


test('approved runtime A inventory checkout uses Node24 pin while retaining read-only issue scope',()=>{
 const yaml=fs.readFileSync(new URL('../.github/workflows/pc-approved-runtime-a-once.yml',import.meta.url),'utf8');
 assert.equal((yaml.match(/actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/g)||[]).length,1);
 assert.doesNotMatch(yaml,/actions\/checkout@11d5960a326750d5838078e36cf38b85af677262/);
 for(const fixed of [
  "types: [opened]",
  "github.event.issue.title == 'pc-approved-runtime-a'",
  "github.actor == 'ansqhd5774-Choi'",
  "github.event.repository.owner.id == 327938088",
  "github.run_attempt == 1",
  "runs-on: [self-hosted, Windows, X64, zgmini-pc-control]",
  "ref: ${{ github.sha }}",
  "repository: ansqhd5774-Choi/zgmini-pc-control",
  "path: approved-a-control",
  "persist-credentials: false",
  "Read fixed approved A profiles without PC writes",
  "Create-only sanitized JSON and TXT with readback"
 ])assert.ok(yaml.includes(fixed),'missing unchanged scope: '+fixed);
 assert.doesNotMatch(yaml,/workflow_dispatch:|pull_request:|schedule:/);
});

test('R54 raw evidence readonly pair uses Node24 checkouts and immutable adapter ref',()=>{
 const y=fs.readFileSync(new URL('../.github/workflows/pc-theme-r54-evidence-once.yml',import.meta.url),'utf8');
 assert.equal((y.match(/actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/g)||[]).length,2);
 assert.doesNotMatch(y,/actions\/checkout@11d5960a326750d5838078e36cf38b85af677262/);
 for(const fixed of [
  'types: [opened]',
  "github.event.repository.private == true",
  "github.actor == 'ansqhd5774-Choi'",
  "github.event.issue.title == 'pc-theme-r54-evidence-readonly-once'",
  "!contains(github.event.issue.labels.*.name, 'pc-job')",
  "!contains(github.event.issue.labels.*.name, 'pc-maintenance')",
  'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
  'ref: ${{ github.sha }}',
  'ref: 77c6cc43a2450f34a7cfe81f39040807e727f1cf',
  'path: r54-adapter',
  'persist-credentials: false',
  'Inspect fixed bounded raw manifests and R54 logs without writes',
  'Return issue-bound sanitized TXT and JSON metadata'
 ])assert.ok(y.includes(fixed),'original private readback boundary: '+fixed);
 assert.doesNotMatch(y,/workflow_dispatch:|pull_request:|schedule:/);
});

test('employment R6 exact B receiver retains single-use protected scope with Node24 checkout',()=>{
 const y=fs.readFileSync(new URL('../.github/workflows/pc-employment-r6-registered-data-once.yml',import.meta.url),'utf8');
 assert.equal((y.match(/actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/g)||[]).length,1);
 assert.doesNotMatch(y,/actions\/checkout@11d5960a326750d5838078e36cf38b85af677262/);
 for(const fixed of [
  'types: [opened]',
  "github.event.repository.private == true",
  "github.event.issue.title == 'pc-employment-r6-registered-data-once'",
  "contains(github.event.issue.labels.*.name, 'pc-writer-b-install')",
  "github.actor == 'ansqhd5774-Choi'",
  "github.run_attempt == 1",
  'group: zgmini-writer-source-b-one-at-a-time',
  'runs-on: [self-hosted, Windows, X64, zgmini-pc-control]',
  'ref: ${{ github.sha }}',
  'path: r6-registered-control',
  'persist-credentials: false',
  'Run owner-approved exact R6 collection and existing publisher',
  'Return create-only sanitized evidence pair and origin comment'
 ])assert.ok(y.includes(fixed),'unchanged approved R6 B contract: '+fixed);
 assert.doesNotMatch(y,/workflow_dispatch:|pull_request:|schedule:/);
});

test('WP06 installed-recovery and failed Public A receipt source edits cannot bypass hosted CI',()=>{
 const yaml=fs.readFileSync(new URL('../.github/workflows/public-event-negative-contract-ci.yml',import.meta.url),'utf8');
 const pull=yaml.split('  pull_request:')[1]?.split('  push:')[0];
 const push=yaml.split('  push:')[1]?.split('permissions:')[0];
 assert.ok(pull&&push,'both PR and Main push must be admitted');
 const watched=[
  'controller/installed-recovery-readiness-5259.mjs',
  'tests/installed-recovery-readiness-5259.test.mjs',
  'tools/pc-process-inventory-readonly.mjs',
  'scripts/public-a-pin-failure-receipt.mjs',
  'tests/public-a-pin-failure-receipt.test.mjs',
 ];
 for(const path of watched){
  const entry="      - '"+path+"'";
  assert.ok(pull.includes(entry),'pull_request missing '+path);
  assert.ok(push.includes(entry),'push missing '+path);
  assert.equal(yaml.split(entry).length-1,2,'exact trigger parity for '+path);
 }
 assert.ok(yaml.includes('run: node --test --test-concurrency=1 tests/public-source-ci-guard.test.mjs'));
 assert.ok(yaml.includes("run: node --test --test-concurrency=1 tests/pc-job-late-label-intake.test.mjs"));
 assert.ok(yaml.includes('persist-credentials: false'));
 assert.doesNotMatch(yaml,/workflow_dispatch:|schedule:|self-hosted/);
});

test('Public Event Negative contracts preserve independent results and mandatory failures',()=>{
 const source=fs.readFileSync(new URL('../.github/workflows/public-event-negative-contract-ci.yml',import.meta.url),'utf8');
 const steps=source.split(/(?=^      - name: )/m).filter(s=>/^        run: node --test --test-concurrency=1 /m.test(s));
 const expected=[
  'Verify public fork and source admission contracts',
  'Verify Owner identity and fixed PC A admission',
  'Verify handoff queue source/run provenance and dependent board admission',
  'Verify diagnostic Owner actor-ID admission',
  'Verify immutable Owner approval and completed-run observer',
  'Verify external fork, bot origin, wrong workflow and stale-attempt rejection',
  'Verify PC and Writer failure receipt provenance without replay',
  'Verify fixed read-only host and volume identity scope'
 ];
 assert.deepEqual(steps.map(s=>s.split('\n')[0].trim().slice('- name: '.length)),expected);
 const guard="!cancelled() && steps.checkout.outcome == 'success' && steps.node_setup.outcome == 'success'";
 for(const step of steps)assert.ok(step.includes('        if: '+String.fromCharCode(36)+'{{ '+guard+' }}'),step.split('\n')[0]);
 assert.match(source,/id: checkout\n/);assert.match(source,/id: node_setup\n/);
 assert.doesNotMatch(source,/continue-on-error:\s*true/);
});
