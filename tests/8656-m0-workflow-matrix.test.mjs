import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root = new URL('../docs/plans/', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
test('M0 inventory and evidence index have exact repository-qualified coverage', () => {
  const matrix = read('8656-m0-workflow-matrix.md');
  const inventory = [...matrix.matchAll(/^\| (zgmini|control) \/ [^|]+ \| ([^|]+\.yml) \|/gm)].map(m=>m[1]+'/'+m[2]);
  assert.equal(inventory.length,112);
  assert.equal(new Set(inventory).size,112);
  const core = ['development-lifecycle','ci-approval-event-intake','ci-approved-writer-b-once','pc-job'].map(n=>'control/'+n+'.yml');
  const evidence = [...core];
  const links = [...matrix.matchAll(/\]\((8656-m0-job-evidence-[\w-]+\.json)\)/g)].map(m=>m[1]);
  assert.equal(links.length,14);
  for(const link of links){
    const data=JSON.parse(read(link));
    for(const row of data.rows){
      assert.match(row.blob,/^[a-f0-9]{40}$/);
      assert.ok(row.lines?.length || row.sourceExcerpt?.length);
      evidence.push((row.repository?.endsWith('/zgmini')?'zgmini':'control')+'/'+row.file);
    }
  }
  assert.equal(evidence.length,112);
  assert.equal(new Set(evidence).size,112);
  assert.deepEqual(evidence.sort(),inventory.sort());
});

import {extractWorkflowEvidence} from '../tools/8656-workflow-job-evidence.mjs';
import {readdirSync} from 'node:fs';
test('job overrides, inheritance, multiline commands and events retain source evidence',()=>{
 const source = 'on:\n  workflow_run:\n    workflows: [Build]\n    types: [completed]\npermissions:\n  contents: read\njobs:\n  first:\n    runs-on: ubuntu-24.04\n    steps:\n      - run: |\n          echo first\n          echo second\n  second:\n    permissions: {}\n    runs-on: ubuntu-24.04\n    steps:\n      - run: echo third\n';
 const result=extractWorkflowEvidence(source,'fixture.yml');
 assert.equal(result.rows.length,2);
 assert.equal(result.rows[0].permissionOrigin,'workflow');
 assert.match(result.rows[0].permissionSource,/contents: read/);
 assert.equal(result.rows[1].permissionOrigin,'job');
 assert.match(result.rows[1].permissionSource,/permissions: \{\}/);
 assert.match(result.rows[0].jobSource,/echo first\n          echo second/);
 assert.match(result.eventSource,/workflow_run/);
 assert.equal(extractWorkflowEvidence(source.replace('permissions:\n  contents: read\n',''),'fixture.yml').rows[0].permissionOrigin,'repository-default-unresolved');
});
test('extract evidence from every current Controller workflow',()=>{
 const dir=new URL('../.github/workflows/',import.meta.url);
 const files=readdirSync(dir).filter(n=>/\.ya?ml$/.test(n));
 assert.ok(files.length>=100);
 for(const file of files){
   const result=extractWorkflowEvidence(readFileSync(new URL(file,dir),'utf8'),file);
   assert.ok(result.rows.length,file);
   for(const row of result.rows){
     assert.ok(row.jobSource.includes(row.job+':'),file);
     assert.ok(row.eventSource,file);
     assert.ok(['job','workflow','repository-default-unresolved'].includes(row.permissionOrigin),file);
   }
 }
});

import {createHash} from 'node:crypto';
test('extract all twelve pinned public zgmini workflow blobs', {timeout:120000}, async()=>{
 const rows=['01','02'].flatMap(n=>JSON.parse(read('8656-m0-job-evidence-zgmini-'+n+'.json')).rows);
 assert.equal(rows.length,12);
 for(const row of rows){
   const fixtures=JSON.parse(read('8656-zgmini-workflow-fixtures.json'));
   assert.equal(fixtures.length,12);
   const fixture=fixtures.find(f=>f.file===row.file&&f.sha===row.blob);
   assert.ok(fixture,row.file);
   const bytes=Buffer.from(fixture.source,'utf8');
   assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),row.blob,row.file);
   const result=extractWorkflowEvidence(bytes.toString('utf8'),row.file);
   assert.ok(result.rows.length,row.file);
   for(const job of result.rows){assert.ok(job.eventSource,row.file);assert.ok(job.jobSource,row.file);}
 }
});

import {verifyCompletedRun,advanceCheckpoint} from '../tools/8656-event-state.mjs';
test('M1 completed run rejects foreign, stale, failed and non-PR evidence',()=>{
 const expected={repositoryId:1442936296,workflowId:1,runId:2,attempt:1,pr:8659,headSha:'a'.repeat(40)};
 const observed={...expected,status:'completed',conclusion:'success',event:'pull_request'};
 assert.equal(verifyCompletedRun(expected,observed),true);
 for(const change of [{repositoryId:2},{workflowId:2},{runId:3},{attempt:2},{pr:1},{headSha:'b'.repeat(40)},{conclusion:'failure'},{event:'push'},{status:'in_progress'}]) assert.equal(verifyCompletedRun(expected,{...observed,...change}),false);
});
test('M1 advisory checkpoint rejects skipped stages and repeated evidence',()=>{
 const start={stage:'SOURCE_READY',seen:[]};
 const next=advanceCheckpoint(start,'CI_PENDING','source:1');
 assert.equal(next.status,'ADVISORY_ONLY');
 assert.equal(advanceCheckpoint(next.checkpoint,'CI_VERIFIED','source:1').status,'DUPLICATE');
 assert.throws(()=>advanceCheckpoint(start,'APPROVAL_VERIFIED','other'),/INVALID_TRANSITION/);
 assert.deepEqual(start.seen,[]);
});

import {verifyDualApproval} from '../tools/8656-approval-checkpoint.mjs';
test('M1 dual approval fails closed without verified owner scope',async()=>{
 await assert.rejects(verifyDualApproval({getJson:async()=>[],installedSourceSha:'a'.repeat(40),targetSha:'b'.repeat(40),workflowId:1,workflowBlobSha:'c'.repeat(40)}),/CI_OWNER_SUBMISSION_SCOPE_UNVERIFIED/);
});

import { manifestFingerprint } from '../tools/maintenance-contract.mjs';
const sha256 = (text) => createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex');

const INSTALLED_SHA = '1'.repeat(40);
const TARGET_SHA = '2'.repeat(40);
const MAIN_SHA = '3'.repeat(40);
const OTHER_SHA = '4'.repeat(40);

function makeRepoFixture({
  parents = [TARGET_SHA, INSTALLED_SHA],
  diffPaths = ['controller/operations.mjs'],
  targetFiles = {
    'controller/entry.mjs': "import { run } from './operations.mjs';\nexport { run };\n",
    'controller/operations.mjs': "import { check } from './helper.mjs';\nexport function run(){ return check(); }\n",
    'controller/helper.mjs': 'export function check(){ return true; }\n',
    'controller/a.mjs': 'export const a = 1;\n',
    'controller/b.mjs': 'export const b = 2;\n',
    'config/operations.json': '{"operations":{}}\n',
  },
  allowFileHashes,
  manifestPath = `approvals/controller-updates/${TARGET_SHA}.json`,
  manifestOverrides = {},
  approvalRef = `https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/${MAIN_SHA}`,
  pinOverride,
  readPullRequest = null,
  readPinAtRef = null,
} = {}) {
  const files = targetFiles;
  const opBytes = Buffer.from(files['controller/operations.mjs'] ?? '', 'utf8');
  const allowFiles = allowFileHashes ?? [
    { path: 'controller/operations.mjs', sha256: sha256(files['controller/operations.mjs'] ?? '') },
  ];

  const checksManifestSha = allowFiles.length <= 32
    ? manifestFingerprint(allowFiles).sha256
    : 'a'.repeat(64);
  const manifest = {
    schema: 'ZGMINI_PC_UPDATE_V1',
    installedSha: INSTALLED_SHA,
    targetSha: TARGET_SHA,
    allowFiles,
    purpose: 'pc-controller-heavy-readonly',
    approval: { grade: 'B', scope: 'PC_CONTROL_HEAVY_READONLY_UPDATE', ref: approvalRef },
    checks: { targetSha: TARGET_SHA, status: 'PASS', manifestSha256: checksManifestSha },
    backup: {
      strategy: 'VERSIONED_SNAPSHOT',
      rollback: { kind: 'RESTORE_INSTALLED_SHA', sha: INSTALLED_SHA },
    },
    postOperation: 'core-status',
    postSourceBranch: 'main',
    postSourceSha: MAIN_SHA,
    controllerOnlyInstall: true,
    selectiveSource: {
      schema: 'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',
      branch: 'codex/test-overlay',
      mainSha: MAIN_SHA,
      customPaths: ['controller/operations.mjs'],
    },
    ...manifestOverrides,
  };
  const pinPath = `approvals/controller-selective-targets/${TARGET_SHA}.json`;
  const defaultPin = {
    schema: 'ZGMINI_CONTROLLER_SELECTIVE_PIN_V1',
    installedSha: manifest.installedSha,
    targetSha: manifest.targetSha,
    sourceMainSha: manifest.selectiveSource?.mainSha ?? MAIN_SHA,
    targetBranch: manifest.selectiveSource?.branch ?? 'codex/test-overlay',
    customPaths: manifest.selectiveSource?.customPaths ?? ['controller/operations.mjs'],
    allowFiles: manifest.allowFiles,
    approvalRef: manifest.approval?.ref ?? approvalRef,
  };
  const readRepoFile = (rel) => {
    if (rel !== pinPath) throw new Error(`Missing repo file ${rel}`);
    if (pinOverride === null) throw new Error('ENOENT');
    return JSON.stringify(pinOverride ?? defaultPin);
  };

  const git = (args, opts = {}) => {
    const cmd = args[0];
    if (cmd === 'cat-file' && args[1] === '-t') {
      return 'commit\n';
    }
    if (cmd === 'merge-base' && args[1] === '--is-ancestor') {
      return '';
    }
    if (cmd === 'rev-list' && args[1] === '--parents') {
      return `${parents.join(' ')}\n`;
    }
    if (cmd === 'diff' && args[1] === '--name-only') {
      return `${diffPaths.join('\n')}\n`;
    }
    if (cmd === 'ls-tree') {
      return `${Object.keys(files).join('\n')}\n`;
    }
    if (cmd === 'show') {
      const spec = args[1];
      const prefix = `${TARGET_SHA}:`;
      if (!spec.startsWith(prefix)) throw new Error(`Unknown commit in spec ${spec}`);
      const rel = spec.slice(prefix.length);
      if (!(rel in files)) throw new Error(`Missing file ${rel}`);
      return opts.encoding === null ? Buffer.from(files[rel], 'utf8') : files[rel];
    }
    throw new Error(`Unexpected git args: ${args.join(' ')}`);
  };

  const gitBuffer = (args) => git(args, { encoding: null });
  return { manifestPath, manifest, git, gitBuffer, readRepoFile, readPullRequest, readPinAtRef, opBytes };
}


function dualFixture({missing=false,wrongOwner=false,badSource=false}={}){
 const preflight=makeRepoFixture(badSource?{allowFileHashes:[{path:'controller/operations.mjs',sha256:'0'.repeat(64)}]}:{});
 const manifestBytes=Buffer.from(JSON.stringify(preflight.manifest));
 const handoff='5'.repeat(40), workflowBlobSha='6'.repeat(40);
 const repo='ansqhd5774-Choi/zgmini-pc-control';
 const file='approvals/maintenance-handoffs/'+handoff+'.json';
 const owner={id:327938088,login:'ansqhd5774-Choi',type:'User'};
 const bytes=Buffer.from(JSON.stringify({
 schema:'ZGMINI_MAINTENANCE_HANDOFF_V2',transition:'SEVEN_TO_SEVEN',approved:true,
 installedSha:INSTALLED_SHA,targetSha:handoff,scope:'STOPPED_RECEIVER_IN_PLACE_ONLY',
 files:Object.fromEntries(['maintenance-contract.mjs','maintenance-apply.mjs','maintenance-agent.mjs','maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs','source-bundle-register.mjs','bootstrap-maintenance.mjs','handoff-maintenance.mjs'].map(n=>['tools/'+n,'a'.repeat(64)])),
 publisherApprovalRef:'https://github.com/'+repo+'/pull/123',
 ciControllerBPolicy:{schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',enabled:true,workflowId:7,workflowBlobSha,workflowPath:'.github/workflows/ci-approval-controller-b.yml',repositoryVisibility:'public',installedSha:INSTALLED_SHA,targetSha:TARGET_SHA,manifestSha256:createHash('sha256').update(manifestBytes).digest('hex')}
 }));
 const blob={type:'file',path:file,encoding:'base64',content:bytes.toString('base64'),sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};
 const getJson=async p=>{
 if(p==='contents/approvals/maintenance-handoffs?ref=main')return missing?[]:[blob];
 if(p==='contents/'+file+'?ref=main'||p==='contents/'+file+'?ref='+MAIN_SHA)return blob;
 if(p==='pulls/123')return {number:123,merged:true,user:owner,merged_by:wrongOwner?{...owner,id:1}:owner,merge_commit_sha:MAIN_SHA,base:{ref:'main',repo:{full_name:repo}},head:{repo:{full_name:repo}}};
 throw Error('unexpected fixture request');
 };
 return {getJson,installedSourceSha:INSTALLED_SHA,targetSha:TARGET_SHA,workflowId:7,workflowBlobSha,manifestBytes,preflight};
}
test('M1 positive dual approval invokes real scope and preflight validators',async()=>{
 const result=await verifyDualApproval(dualFixture());
 assert.equal(result.approvalPrNumber,123);
 assert.equal(result.targetSha,TARGET_SHA);
 assert.equal(result.executionAuthorized,false);
 assert.ok(Object.isFrozen(result));
});
test('M1 rejects missing owner approval and foreign merging actor',async()=>{
 for(const options of [{missing:true},{wrongOwner:true}])await assert.rejects(verifyDualApproval(dualFixture(options)),/CI_OWNER_SUBMISSION_SCOPE_UNVERIFIED/);
});
test('M1 rejects tampered manifest bytes',async()=>{
 const fx=dualFixture();fx.manifestBytes=Buffer.concat([fx.manifestBytes,Buffer.from(' ')]);
 await assert.rejects(verifyDualApproval(fx),/APPROVAL_PIN_MISMATCH/);
});
test('M1 rejects valid owner scope with failed actual source preflight',async()=>{
 await assert.rejects(verifyDualApproval(dualFixture({badSource:true})),{code:'APPROVAL_MANIFEST_HASH_MISMATCH'});
});

import {verifyFreshRunTransition} from '../tools/8656-event-state.mjs';
test('M1 independent current PR read blocks stale HEAD and duplicate run transition',async()=>{
 const expected={repositoryId:1442936296,workflowId:7,runId:123,attempt:1,pr:8659,headSha:TARGET_SHA};
 const observed={...expected,status:'completed',conclusion:'success',event:'pull_request'};
 const current={stage:'CI_PENDING',seen:[]};
 const pr={repositoryId:expected.repositoryId,number:expected.pr,headSha:TARGET_SHA,state:'open'};
 let reads=0;
 const readCurrentPr=async(repo,number)=>{assert.equal(repo,expected.repositoryId);assert.equal(number,expected.pr);reads++;return pr;};
 const first=await verifyFreshRunTransition({expected,observed,current,readCurrentPr});
 assert.equal(first.status,'ADVISORY_ONLY');
 const second=await verifyFreshRunTransition({expected,observed,current:first.checkpoint,readCurrentPr});
 assert.equal(second.status,'DUPLICATE');
 assert.deepEqual(second.checkpoint,first.checkpoint);
 assert.equal(reads,2);
 for(const change of [{headSha:OTHER_SHA},{repositoryId:1},{number:1},{state:'closed'}]){
 await assert.rejects(verifyFreshRunTransition({expected,observed,current,readCurrentPr:async()=>({...pr,...change})}),/STALE_PR_HEAD/);
 }
 await assert.rejects(verifyFreshRunTransition({expected,observed:{...observed,repositoryId:1},current,readCurrentPr}),/RUN_EVIDENCE_INVALID/);
 assert.deepEqual(current.seen,[]);
});
