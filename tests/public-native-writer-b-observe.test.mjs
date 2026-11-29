import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observePublicNativeWriterB} from '../agent-handoff/public-native-writer-b-observe.mjs';
import {createPublicNativeWriterBReadPorts,observePublicNativeWriterBWithGithub} from '../agent-handoff/public-native-writer-b-observe-read-ports.mjs';
const repo={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:{id:327938088,login:'ansqhd5774-Choi'}};
const fixture=()=>{const run={id:991,workflow_id:777,name:'ZGMINI CI Native Writer B Receiver Admission',path:'.github/workflows/ci-approved-writer-b-once.yml',event:'workflow_dispatch',status:'completed',conclusion:'failure',run_attempt:1,head_sha:'a'.repeat(40),head_branch:'main',actor:{id:41898282,login:'github-actions[bot]'},repository:structuredClone(repo),head_repository:structuredClone(repo)};return {event:{action:'completed',repository:structuredClone(repo),workflow_run:structuredClone(run)},env:{GITHUB_REPOSITORY:repo.full_name,GITHUB_EVENT_NAME:'workflow_run',GITHUB_REF:'refs/heads/main',ZGMINI_OBSERVER_RUNNER_ENV:'github-hosted'},getWorkflow:async()=>({id:777,path:run.path,name:run.name,state:'active'}),getRun:async()=>structuredClone(run),getJobs:async()=>[{name:'verify-native-receiver',conclusion:'failure'}],getArtifacts:async()=>({total_count:1,artifacts:[{id:555,name:'zgmini-ci-native-writer-b-991-1',size_in_bytes:900,expired:false,created_at:'2026-11-29T12:00:00Z'}]})};};
test('exact public receiver run and matching artifact metadata are observed only',async()=>{const r=await observePublicNativeWriterB(fixture());assert.equal(r.state,'RUN_OBSERVED_ARTIFACT_PRESENT');assert.equal(r.artifactId,555);assert.equal(r.artifactState,'PRESENT_METADATA_ONLY');assert.equal(r.artifactContentVerified,false);assert.equal(r.installationVerified,false);assert.equal(r.incidentAuthorized,false);assert.equal(r.pcOperationalWrites,0)});
test('missing artifact is distinct from a failed receiver job',async()=>{const x=fixture();x.getArtifacts=async()=>({total_count:0,artifacts:[]});const r=await observePublicNativeWriterB(x);assert.equal(r.state,'RUN_OBSERVED_ARTIFACT_MISSING');assert.equal(r.jobConclusion,'failure');assert.equal(r.artifactState,'MISSING')});
test('skipped receiver job is distinguished with and without an artifact',async()=>{const x=fixture();x.getJobs=async()=>[{name:'verify-native-receiver',conclusion:'skipped'}];assert.equal((await observePublicNativeWriterB({...x,getArtifacts:async()=>({total_count:0,artifacts:[]})})).state,'RECEIVER_JOB_SKIPPED');assert.equal((await observePublicNativeWriterB(x)).state,'RECEIVER_JOB_SKIPPED_ARTIFACT_PRESENT')});
test('artifact inventory, name, expiry and size are exact and fail closed',async()=>{for(const inventory of [{total_count:2,artifacts:[{},{}]},{total_count:1,artifacts:[{id:555,name:'other',size_in_bytes:900,expired:false,created_at:'2026-11-29T12:00:00Z'}]},{total_count:1,artifacts:[{id:555,name:'zgmini-ci-native-writer-b-991-1',size_in_bytes:0,expired:false,created_at:'2026-11-29T12:00:00Z'}]},{total_count:1,artifacts:[{id:555,name:'zgmini-ci-native-writer-b-991-1',size_in_bytes:900,expired:true,created_at:'2026-11-29T12:00:00Z'}]}])assert.equal((await observePublicNativeWriterB({...fixture(),getArtifacts:async()=>inventory})).state,'EVIDENCE_UNVERIFIED')});
test('wrong event, actor, repository, branch, attempt, workflow or environment fails closed before reads',async()=>{for(const mutate of [x=>x.event.workflow_run.event='issues',x=>x.event.workflow_run.actor.id=327938088,x=>x.event.workflow_run.actor.login='attacker',x=>x.event.workflow_run.head_repository.id++,x=>x.event.workflow_run.head_repository.full_name='attacker/fork',x=>x.event.workflow_run.head_repository.private=true,x=>x.event.workflow_run.head_repository.owner.login='attacker',x=>x.event.workflow_run.repository.owner.login='attacker',x=>x.event.workflow_run.head_branch='feature',x=>x.event.workflow_run.run_attempt=2,x=>x.event.workflow_run.path='other.yml',x=>x.env.ZGMINI_OBSERVER_RUNNER_ENV='self-hosted',x=>x.event.repository.private=true]){const x=fixture();mutate(x);let reads=0;const r=await observePublicNativeWriterB({...x,getWorkflow:async()=>{reads++;return x.getWorkflow();}});assert.equal(r.state,'EVIDENCE_UNVERIFIED');assert.equal(reads,0)}});
test('independent live run mismatch fails closed',async()=>{for(const change of [r=>{r.head_sha='b'.repeat(40)},r=>{r.head_branch='feature'},r=>{r.actor.login='attacker'},r=>{r.head_repository.private=true},r=>{r.head_repository.full_name='attacker/fork'}]){const x=fixture(),run=await x.getRun();change(run);assert.equal((await observePublicNativeWriterB({...x,getRun:async()=>run})).state,'EVIDENCE_UNVERIFIED')}});
test('adapter is GET-only, fixed-path scoped and reads artifact metadata',async()=>{const x=fixture(),calls=[];const r=await observePublicNativeWriterBWithGithub({event:x.event,env:{...x.env,GITHUB_TOKEN:'fixture'},fetchImpl:async(url,o)=>{calls.push(url);assert.equal(o.method,'GET');assert.equal(o.redirect,'error');return {ok:true,json:async()=>url.endsWith('ci-approved-writer-b-once.yml')?await x.getWorkflow():url.endsWith('/jobs?per_page=100')?{total_count:1,jobs:await x.getJobs()}:url.endsWith('/artifacts?per_page=100')?await x.getArtifacts():await x.getRun()}}});assert.equal(r.state,'RUN_OBSERVED_ARTIFACT_PRESENT');assert.equal(calls.length,4);assert.ok(calls[3].endsWith('/actions/runs/991/artifacts?per_page=100'));const p=createPublicNativeWriterBReadPorts({token:'x',fetchImpl:async()=>({ok:true,json:async()=>({total_count:2,jobs:[]})})});await assert.rejects(p.getJobs(991,1),/JOBS_INCOMPLETE/);assert.throws(()=>p.getRun(991,2),/RUN_SCOPE_DENIED/)});

test('Native Writer B workflow_run gate requires exact public repository, bot, branch and first attempt',()=>{
 const yml=readFileSync(new URL('../.github/workflows/public-native-writer-b-run-observation.yml',import.meta.url),'utf8');
 for(const required of [
  'github.event.repository.id == 1442936296',
  'github.event.repository.owner.id == 327938088',
  'github.event.workflow_run.repository.id == 1442936296',
  'github.event.workflow_run.repository.full_name == github.repository',
  'github.event.workflow_run.repository.private == false',
  'github.event.workflow_run.head_repository.full_name == github.repository',
  'github.event.workflow_run.head_repository.private == false',
  'github.event.workflow_run.actor.id == 41898282',
  "github.event.workflow_run.actor.login == 'github-actions[bot]'",
  "github.event.workflow_run.event == 'workflow_dispatch'",
  'github.event.workflow_run.run_attempt == 1',
  "github.event.workflow_run.head_branch == 'main'",
  "github.ref == 'refs/heads/main'",
  'actions: read','contents: read'
 ]) assert.ok(yml.includes(required),required);
 assert.doesNotMatch(yml,/contents: write|issues: write|self-hosted|workflow_dispatch:/);
});
