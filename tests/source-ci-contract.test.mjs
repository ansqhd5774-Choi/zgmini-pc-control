import test from 'node:test';
import assert from 'node:assert/strict';
import {LEGACY_SOURCE_CI,matchesLegacySourceCI,matchesCandidateSourceCI,verifyCandidateSourceEvidence,readCandidateSourceEvidence,createCandidateEvidencePorts} from '../ci-approval/source-ci-contract.mjs';
const head='a'.repeat(40);
const run={id:1,workflow_id:LEGACY_SOURCE_CI.id,path:LEGACY_SOURCE_CI.path,event:'pull_request',status:'completed',conclusion:'success',repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control'},head_repository:{id:1442936296},head_sha:head};
test('exact historical evidence',()=>assert.equal(matchesLegacySourceCI(run,head),true));
for(const [key,value] of Object.entries({id:0,workflow_id:42,path:'other.yml',event:'push',status:'queued',conclusion:'failure',head_repository:{id:42},repository:{id:42},head_sha:'b'.repeat(40)}))test('reject '+key,()=>assert.equal(matchesLegacySourceCI({...run,[key]:value},head),false));
test('reject absent run',()=>assert.equal(matchesLegacySourceCI(null,head),false));
test('reject malformed head',()=>assert.equal(matchesLegacySourceCI(run,'bad'),false));

const candidate={id:42,path:'.github/workflows/candidate.yml'};
const candidateRun={...run,workflow_id:candidate.id,path:candidate.path};
test('candidate identity matches without granting authority',()=>assert.equal(matchesCandidateSourceCI(candidateRun,head,candidate),true));
test('missing candidate contract fails closed',()=>assert.equal(matchesCandidateSourceCI(candidateRun,head,null),false));
test('legacy cannot be registered as candidate',()=>assert.equal(matchesCandidateSourceCI(run,head,LEGACY_SOURCE_CI),false));
test('candidate rejects wrong head',()=>assert.equal(matchesCandidateSourceCI(candidateRun,'b'.repeat(40),candidate),false));
test('candidate rejects wrong path',()=>assert.equal(matchesCandidateSourceCI({...candidateRun,path:'other.yml'},head,candidate),false));

import {createHash} from 'node:crypto';
const workflowBytes=Buffer.from('reviewed workflow');
const evidence={run:{...candidateRun,run_attempt:1},headSha:head,contract:{...candidate,workflowSha256:createHash('sha256').update(workflowBytes).digest('hex'),requiredJobs:[{name:'regression',steps:['test']}]},workflowBytes,jobs:[{name:'regression',run_id:1,run_attempt:1,status:'completed',conclusion:'success',steps:[{name:'test',status:'completed',conclusion:'success'}]}]};
test('candidate exact evidence',()=>assert.equal(verifyCandidateSourceEvidence(evidence),true));
for(const [name,change] of Object.entries({wrongBytes:{workflowBytes:Buffer.from('other')},missingJob:{jobs:[]},duplicateJob:{jobs:[...evidence.jobs,...evidence.jobs]},wrongAttempt:{jobs:[{...evidence.jobs[0],run_attempt:2}]},failedStep:{jobs:[{...evidence.jobs[0],steps:[{name:'test',status:'completed',conclusion:'failure'}]}]},missingContract:{contract:null}}))test('reject '+name,()=>assert.equal(verifyCandidateSourceEvidence({...evidence,...change}),false));

const ports={runId:1,headSha:head,contract:evidence.contract,readRun:async()=>evidence.run,readAttemptJobs:async()=>({total_count:1,jobs:evidence.jobs}),readWorkflowBytes:async()=>workflowBytes};
test('adapter reads exact evidence',async()=>assert.equal(await readCandidateSourceEvidence(ports),true));
test('adapter rejects incomplete pagination',async()=>assert.equal(await readCandidateSourceEvidence({...ports,readAttemptJobs:async()=>({total_count:2,jobs:evidence.jobs})}),false));
test('adapter rejects API failure',async()=>assert.equal(await readCandidateSourceEvidence({...ports,readRun:async()=>{throw Error('API')}}),false));
test('adapter rejects changed attempt',async()=>{let n=0;assert.equal(await readCandidateSourceEvidence({...ports,readRun:async()=>({...evidence.run,run_attempt:++n})}),false)});

test('API adapter reads exact attempt and immutable source',async()=>{const routes=[];const p=createCandidateEvidencePorts(async route=>{routes.push(route);if(route==='actions/runs/1')return evidence.run;if(route==='actions/runs/1/attempts/1/jobs?per_page=100&page=1')return {total_count:1,jobs:evidence.jobs};if(route==='contents/'+candidate.path+'?ref='+head)return {type:'file',path:candidate.path,encoding:'base64',content:workflowBytes.toString('base64'),sha:createHash('sha1').update(Buffer.from('blob '+workflowBytes.length+'\0')).update(workflowBytes).digest('hex')};throw Error('unexpected route');});assert.equal(await readCandidateSourceEvidence({runId:1,headSha:head,contract:evidence.contract,...p}),true);assert.equal(routes.length,4);});
test('API adapter rejects arbitrary paths',async()=>{const p=createCandidateEvidencePorts(async()=>{throw Error('unexpected call')});await assert.rejects(p.readWorkflowBytes('../secret',head),/invalid source/);});
test('API adapter rejects incomplete pagination',async()=>{const p=createCandidateEvidencePorts(async()=>({total_count:2,jobs:[]}));await assert.rejects(p.readAttemptJobs(1,1),/incomplete jobs/);});

 test('shared historical lookup preserves exact head and rejects malformed input',async()=>{
 const {legacySourceRunsRoute}=await import('../ci-approval/source-ci-contract.mjs');
 const head='a'.repeat(40);
 assert.equal(legacySourceRunsRoute(head),'actions/workflows/416355595/runs?head_sha='+head+'&event=pull_request&status=success&per_page=100');
 for(const invalid of [null,undefined,'main',head+'&page=2','A'.repeat(40)])assert.throws(()=>legacySourceRunsRoute(invalid));
 });

test('candidate lookup uses explicit workflow identity without granting authority',async()=>{
 const {candidateSourceRunsRoute}=await import('../ci-approval/source-ci-contract.mjs');
 const head='a'.repeat(40);
 assert.equal(candidateSourceRunsRoute(head,{id:434245006}),'actions/workflows/434245006/runs?head_sha='+head+'&event=pull_request&status=success&per_page=100');
 for(const id of [416355595,0,-1,'434245006',undefined])assert.throws(()=>candidateSourceRunsRoute(head,{id}));
});

test('candidate discovery verifies exact evidence through read-only API',async()=>{
 const {discoverCandidateSourceEvidence,candidateSourceRunsRoute}=await import('../ci-approval/source-ci-contract.mjs');
 const routes=[];
 const getJson=async route=>{
  routes.push(route);
  if(route===candidateSourceRunsRoute(head,evidence.contract))return {workflow_runs:[evidence.run]};
  if(route==='actions/runs/1')return evidence.run;
  if(route==='actions/runs/1/attempts/1/jobs?per_page=100&page=1')return {total_count:1,jobs:evidence.jobs};
  if(route==='contents/'+candidate.path+'?ref='+head)return {type:'file',path:candidate.path,encoding:'base64',content:workflowBytes.toString('base64'),sha:createHash('sha1').update(Buffer.from('blob '+workflowBytes.length+'\0')).update(workflowBytes).digest('hex')};
  throw Error('unexpected route');
 };
 assert.deepEqual(await discoverCandidateSourceEvidence({headSha:head,contract:evidence.contract,getJson}),{runId:1,headSha:head,workflowId:42});
 assert.equal(routes.length,5);
 assert.equal(await discoverCandidateSourceEvidence({headSha:head,contract:{...evidence.contract,workflowSha256:'0'.repeat(64)},getJson}),null);
});

test('candidate workflow identity is anchored by exact run HEAD and verified Git blob bytes',async()=>{
 const {REVIEWED_CANDIDATE_SOURCE_CI:c}=await import('../ci-approval/source-ci-contract.mjs');
 assert.equal(c.id,434245006);
 assert.equal(c.path,'.github/workflows/intake-focused-regression.yml');
 assert.equal('workflowSha256' in c,false);
 assert.ok(Object.isFrozen(c.requiredJobs[0].steps));
});

import {classifySourceChangeImpact} from '../ci-approval/source-ci-contract.mjs';
test('documentation-only changes avoid redundant source CI but retain immutable pins',()=>{
 const x=classifySourceChangeImpact(['README.md','docs/operations.md','LICENSE']);
 assert.equal(x.impact,'documentation');assert.equal(x.requiresSourceCI,false);assert.equal(x.requiresApprovalReview,false);
});
test('workflow, source, config, runtime text and unknown changes require source CI',()=>{
 for(const path of ['controller/engine.mjs','config/operations.json','.github/workflows/build.yml','scripts/release.sh','package.json','prompts/system.md','fixtures/expected.txt','templates/release.mdx','policy/notes.rst']){
  const x=classifySourceChangeImpact([path]);assert.equal(x.impact,'executable-or-policy');assert.equal(x.requiresSourceCI,true);assert.equal(x.requiresApprovalReview,true);
 }
});
test('runtime Markdown and text outside the documentation boundary are not documentation-only',()=>{
 for(const path of ['prompts/system.md','policy/access.md','templates/release.mdx','fixtures/expected.txt','config/help.rst']){
  const x=classifySourceChangeImpact([path]);assert.equal(x.impact,'executable-or-policy');assert.equal(x.requiresSourceCI,true);assert.equal(x.requiresApprovalReview,true);
 }
});
test('empty and unsafe paths fail closed',()=>{
 for(const paths of [[],null,['../secret'],['/tmp/x']]){const x=classifySourceChangeImpact(paths);assert.equal(x.valid,false);assert.equal(x.requiresSourceCI,true);assert.equal(x.requiresApprovalReview,true);}
});

test('focused regression workflow always runs on pull requests until docs-only evidence has a separate resolver contract',async()=>{
 const {readFileSync}=await import('node:fs');
 const workflow=readFileSync(new URL('../.github/workflows/intake-focused-regression.yml',import.meta.url),'utf8');
 assert.ok(workflow.includes('pull_request:'));assert.ok(!workflow.includes('paths-ignore:'));

 assert.ok(!workflow.includes('controller/**'));
 assert.ok(!workflow.includes('config/**'));
 assert.ok(!workflow.includes('.github/workflows/**'));
 assert.match(workflow,/workflow_dispatch:/);
});

import {verifyRegressionArtifactEvidence} from '../ci-approval/source-ci-contract.mjs';
const artifactNow=Date.parse('2026-11-29T12:00:00Z');
const artifactRun={id:77,run_attempt:1,head_sha:'a'.repeat(40),workflow_id:434245006,status:'completed',conclusion:'success',repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control'}};
const artifactSummary={schema:'zgmini.regression-evidence.v1',repository:'ansqhd5774-Choi/zgmini-pc-control',commit:artifactRun.head_sha,runId:77,runAttempt:1,testContractSha256:'b'.repeat(64),conclusion:'success'};
const artifactMeta={id:99,name:'regression-evidence-77-1',expired:false,expires_at:'2026-12-29T00:00:00Z',workflow_run:{id:77,head_sha:artifactRun.head_sha}};
const artifactArgs={summary:artifactSummary,artifact:artifactMeta,run:artifactRun,repository:artifactSummary.repository,headSha:artifactRun.head_sha,testContractSha256:artifactSummary.testContractSha256,now:artifactNow};
test('regression artifact is reusable only for exact successful run, head and contract',()=>assert.equal(verifyRegressionArtifactEvidence(artifactArgs),true));
for(const [name,change] of Object.entries({
 expired:{artifact:{...artifactMeta,expired:true}},
 wrongArtifact:{artifact:{...artifactMeta,name:'regression-evidence-76-1'}},
 wrongRun:{summary:{...artifactSummary,runId:76}},
 wrongAttempt:{summary:{...artifactSummary,runAttempt:2}},
 wrongHead:{summary:{...artifactSummary,commit:'c'.repeat(40)}},
 wrongContract:{summary:{...artifactSummary,testContractSha256:'d'.repeat(64)}},
 failedRun:{run:{...artifactRun,conclusion:'failure'}},
 wrongRepository:{summary:{...artifactSummary,repository:'someone/else'}},
 missingExpiry:{artifact:{id:99,name:artifactMeta.name,expired:false}},
 expiredTimestamp:{artifact:{...artifactMeta,expires_at:'2026-11-29T11:59:59Z'}}
}))test('reject artifact '+name,()=>assert.equal(verifyRegressionArtifactEvidence({...artifactArgs,...change}),false));

test('regression evidence serializes run identity as JSON numbers',async()=>{
 const {readFileSync}=await import('node:fs');
 const workflow=readFileSync(new URL('../.github/workflows/intake-focused-regression.yml',import.meta.url),'utf8');
 assert.match(workflow,/runId:Number\(process\.env\.GITHUB_RUN_ID\)/);
 assert.match(workflow,/runAttempt:Number\(process\.env\.GITHUB_RUN_ATTEMPT\)/);
});

test('regression test contract digest has one authoritative file list',async()=>{
 const {REGRESSION_EVIDENCE_TEST_FILES,computeRegressionTestContractSha256}=await import('../ci-approval/source-ci-contract.mjs');
 assert.equal(REGRESSION_EVIDENCE_TEST_FILES.length,11);
 assert.equal(new Set(REGRESSION_EVIDENCE_TEST_FILES).size,11);
 const digest=computeRegressionTestContractSha256(path=>Buffer.from('fixture:'+path));
 assert.match(digest,/^[a-f0-9]{64}$/);
 assert.equal(computeRegressionTestContractSha256(path=>Buffer.from('fixture:'+path)),digest);
});
test('artifact metadata must bind exact run HEAD, not merely Run ID',()=>{
 assert.equal(verifyRegressionArtifactEvidence({...artifactArgs,artifact:{...artifactMeta,workflow_run:{id:77,head_sha:'c'.repeat(40)}}}),false);
 assert.equal(verifyRegressionArtifactEvidence({...artifactArgs,artifact:{...artifactMeta,workflow_run:{id:77,head_sha:artifactRun.head_sha}}}),true);
});

test('reviewed workflow uses verified Git blob bytes without a manually duplicated SHA pin',async()=>{
 const {REVIEWED_CANDIDATE_SOURCE_CI:c,verifyCandidateSourceEvidence}=await import('../ci-approval/source-ci-contract.mjs');
 const bytes=Buffer.from('workflow from immutable commit');
 Object.defineProperty(bytes,'gitBlobVerified',{value:true});
 const x={...evidence,run:{...evidence.run,workflow_id:c.id,path:c.path},contract:{...c,requiredJobs:evidence.contract.requiredJobs},workflowBytes:bytes};
 assert.equal('workflowSha256' in c,false);
 assert.equal(verifyCandidateSourceEvidence(x),true);
 assert.equal(verifyCandidateSourceEvidence({...x,workflowBytes:Buffer.from('unverified') }),false);
});

test('read-and-verify artifact adapter binds downloaded summary to authoritative GitHub run and artifact',async()=>{
 const {readAndVerifyRegressionArtifactEvidence}=await import('../ci-approval/source-ci-contract.mjs');
 const calls=[];
 const ports={
  runId:77,headSha:artifactRun.head_sha,repository:artifactSummary.repository,now:artifactNow,
  readRun:async id=>(calls.push(['run',id]),artifactRun),
  readArtifact:async(id,attempt)=>(calls.push(['artifact',id,attempt]),{...artifactMeta,workflow_run:{id:77,head_sha:artifactRun.head_sha}}),
  readSummary:async id=>(calls.push(['summary',id]),artifactSummary),
  readTestContractSha256:async sha=>(calls.push(['contract',sha]),artifactSummary.testContractSha256)
 };
 assert.equal(await readAndVerifyRegressionArtifactEvidence(ports),true);
 assert.deepEqual(calls.map(x=>x[0]),['run','artifact','contract','summary']);
 assert.equal(await readAndVerifyRegressionArtifactEvidence({...ports,readSummary:async()=>({...artifactSummary,commit:'c'.repeat(40)})}),false);
 assert.equal(await readAndVerifyRegressionArtifactEvidence({...ports,readArtifact:async()=>({...artifactMeta,workflow_run:{id:77,head_sha:'c'.repeat(40)}})}),false);
});

test('reusable evidence discovery selects only newest exact-head run with fully verified artifact',async()=>{
 const {discoverReusableRegressionArtifactEvidence}=await import('../ci-approval/source-ci-contract.mjs');
 const older={...artifactRun,id:76,head_sha:artifactRun.head_sha};
 const wrong={...artifactRun,id:78,head_sha:'c'.repeat(40)};
 const calls=[];
 const result=await discoverReusableRegressionArtifactEvidence({
  headSha:artifactRun.head_sha,repository:artifactSummary.repository,now:artifactNow,
  listRuns:async()=>({workflow_runs:[older,wrong,artifactRun]}),
  readRun:async id=>(calls.push(id),{...artifactRun,id}),
  readArtifact:async id=>({...artifactMeta,id:99+id,name:'regression-evidence-'+id+'-1',workflow_run:{id,head_sha:artifactRun.head_sha}}),
  readSummary:async()=>artifactSummary,
  readTestContractSha256:async()=>artifactSummary.testContractSha256
 });
 assert.deepEqual(result,{runId:77,headSha:artifactRun.head_sha,repository:artifactSummary.repository,workflowId:artifactRun.workflow_id,reusable:true});
 assert.deepEqual(calls,[77]);
});
test('reusable evidence discovery fails closed on incomplete run listing',async()=>{
 const {discoverReusableRegressionArtifactEvidence}=await import('../ci-approval/source-ci-contract.mjs');
 assert.equal(await discoverReusableRegressionArtifactEvidence({headSha:artifactRun.head_sha,listRuns:async()=>({workflow_runs:null})}),null);
});

// #7716: exercise the scoped W05 readonly parity contract in the existing source CI.
import './w05-build-active-version-parity.test.mjs';

// #7716 fixed original Drain/receiver read-only evidence regression.
import './w05-7716-fixed-drain-ledger.test.mjs';

// #7735: blocked Drain archive plans never authorize writes.
import './controller-7735-stage-archive-preflight.test.mjs';

// #7735 original failed Stage source/approval hash is readonly.
import './controller-7735-stage-content-readonly.test.mjs';

// #7735 original backlog windows and immutable bytes.
import './controller-7735-backlog-byte-readonly.test.mjs';

// #7735 journaled archive transaction; injectable adapter, no operational effects.
import './controller-7735-archive-transaction.test.mjs';

// #7735 Windows Owner-only fixed original Drain prepare; no mutations.
import './controller-7735-owner-prepare-readonly.test.mjs';

// #7735 pinned source backup and backlog archive IO: Owner-CAS fail closed.
import './controller-7735-fixed-archive-io.test.mjs';

// #7735 independent desktop Owner admission, reserved CAS and durable ordered journal.
import './controller-7735-owner-reservation.test.mjs';

// #7735 Owner recovery and exclusive shared install lease cross-CAS.
import './controller-7735-shared-owner-lease.test.mjs';

// #7716 W05 bounded read-only parity diagnostic projection.
import './w05-parity-public-diagnostic.test.mjs';

// #7716 exact one-file W05 diagnostic B overlay contract.
import './w05-parity-selective-install-7716.test.mjs';
