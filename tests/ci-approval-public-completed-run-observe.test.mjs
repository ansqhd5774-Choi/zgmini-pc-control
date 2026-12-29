import {legacySourceWorkflowBytes} from './helpers/legacy-source-workflow.mjs';
import './ci-native-receiver-contract.test.mjs';
import './ci-native-dispatch.test.mjs';
import './ci-native-publisher-entry.test.mjs';
import './ci-native-receiver-observe.test.mjs';
import './ci-native-writer-b-execute.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {observePublicSourceCompletion,INTAKE_PARTIAL_RECHECK_MS,INTAKE_PARTIAL_MAX_READS} from '../ci-approval/public-completed-run-observe.mjs';
// Reuse the existing hosted source-only step for the shared Native A
// effect-binding regression. No public self-hosted admission or workflow pin changes.
import './ci-native-a-execute.test.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control';
const repository=()=>({id:1442936296,full_name:REPO,private:false,
 owner:{id:327938088,login:'ansqhd5774-Choi'}});
const legacyEvent=()=>({action:'completed',repository:repository(),
 workflow_run:{id:46050000000,run_attempt:1,workflow_id:416355595,
  path:'.github/workflows/controller-maintenance-source-tests.yml',
  event:'pull_request',head_sha:'a'.repeat(40),status:'completed',
  conclusion:'success',repository:repository(),
  head_repository:{id:1442936296,full_name:REPO},
  pull_requests:[{head:{sha:'a'.repeat(40),repo:{id:1442936296}},
   base:{sha:'b'.repeat(40),ref:'main',repo:{id:1442936296}}}]}});
const event=()=>({action:'completed',repository:repository(),
 workflow_run:{id:46060000000,run_attempt:1,workflow_id:434245006,
  path:'.github/workflows/intake-focused-regression.yml',
  event:'pull_request',head_branch:'audit/intake-observer-test',head_sha:'a'.repeat(40),status:'completed',
  conclusion:'success',repository:repository(),
  head_repository:{id:1442936296,full_name:REPO},pull_requests:[]}});
const env=()=>({GITHUB_EVENT_NAME:'workflow_run',GITHUB_REPOSITORY:REPO,
 GITHUB_REF:'refs/heads/main',GITHUB_SHA:'b'.repeat(40),
 RUNNER_ENVIRONMENT:'github-hosted'});

const SOURCE_PATH='.github/workflows/controller-maintenance-source-tests.yml';
const PIN='b6507d1efbd87b44eb1752f4ec6ec43e87260776';
const sourceBytes=legacySourceWorkflowBytes;
const INTAKE_PATH='.github/workflows/intake-focused-regression.yml';
const INTAKE_PIN='bbdb2fc4cf64dfb24e23a0fc53924bdb7979cdb2';
const HISTORICAL_INTAKE_PIN='26a12fa4d5541d9ef84594f9f240a20d453f7097';
const PRIOR_INTAKE_PIN='46e0b03f39892306e68d7ad046f9859ae997acb2';
const PREVIOUS_INTAKE_PIN='eeb9699c18ce94993eb1d407ba1444567f49dec2';
const intakeBytes=readFileSync(new URL('../.github/workflows/intake-focused-regression.yml',import.meta.url));
const stepToRemove="      - name: Run Cline development capability and compatibility regression\n        if: ${{ !cancelled() && steps.checkout.outcome == 'success' && steps.node.outcome == 'success' }}\n        run: node --test --test-concurrency=1 tests/controller-cline-development-approval.test.mjs tests/controller-cline-development-approved-chain.test.mjs tests/controller-cline-development-approved-input.test.mjs tests/controller-cline-development-child-failure-diagnostic.test.mjs tests/controller-cline-development-child.test.mjs tests/controller-cline-development-deadline.test.mjs tests/controller-cline-development-delivery-integration.test.mjs tests/controller-cline-development-delivery-recovery.test.mjs tests/controller-cline-development-engine.test.mjs tests/controller-cline-development-host-binding.test.mjs tests/controller-cline-development-host.test.mjs tests/controller-cline-development-manifest-reader.test.mjs tests/controller-cline-development-private-delivery.test.mjs tests/controller-cline-development-proposal-store.test.mjs tests/controller-cline-development-result-contract.test.mjs tests/controller-cline-development-route.test.mjs tests/controller-cline-development-source-reader.test.mjs tests/controller-cline-development-stage.test.mjs tests/controller-cline-development-stager.test.mjs tests/controller-cline-development-termination.test.mjs tests/controller-cline-development-capability-alignment.test.mjs tests/pc-job-request-client.test.mjs\n";
const intakeWorkflow=()=>({type:'file',path:INTAKE_PATH,encoding:'base64',sha:INTAKE_PIN,
 content:intakeBytes.toString('base64')});
const historicalIntakeBytes=Buffer.from(intakeBytes.toString('utf8').replace("      - name: Run fixed Native 8917 evidence and private delivery regression\n        if: ${{ !cancelled() && steps.checkout.outcome == 'success' && steps.node.outcome == 'success' }}\n        run: node --test controller/native-8917-evidence-readonly.test.mjs controller/native-8917-private-delivery.test.mjs\n",''));
const historicalIntakeWorkflow=()=>({...intakeWorkflow(),sha:HISTORICAL_INTAKE_PIN,content:historicalIntakeBytes.toString('base64')});
const priorIntakeBytes=Buffer.from(historicalIntakeBytes.toString('utf8').replace(stepToRemove,'').replace('\n        id: checkout','').replace('\n        id: node','').replaceAll("        if: ${{ !cancelled() && steps.checkout.outcome == 'success' && steps.node.outcome == 'success' }}\n",''));
const priorIntakeWorkflow=()=>({...intakeWorkflow(),sha:PRIOR_INTAKE_PIN,content:priorIntakeBytes.toString('base64')});
const previousIntakeWorkflow=()=>({ ...intakeWorkflow(),sha:PREVIOUS_INTAKE_PIN,content:Buffer.from(priorIntakeBytes.toString('utf8').replace('a0853c24544627f65ddf259abe73b1d18a591444','49933ea5288caeca8642d1e84afbd3f7d6820020').replace('\n          package-manager-cache: false','').replace('b7c566a772e6b6bfb58ed0dc250532a479d7789f','ea165f8d65b6e75b540449e92b4886f43607fa02')).toString('base64')});
const reviewedWorkflow=()=>({type:'file',path:SOURCE_PATH,encoding:'base64',sha:PIN,
 content:sourceBytes.toString('base64')});
const legacyJobs=e=>({total_count:3,jobs:[
 {id:991,run_id:e.workflow_run.id,name:'public-source-only',status:'completed',
  conclusion:'success',steps:[
   {name:'Verify exact public source-only event origin',status:'completed',conclusion:'success'},
   {name:'Verify public source/runner isolation and deferred B approval',status:'completed',conclusion:'success'}]},
 {id:992,run_id:e.workflow_run.id,name:'source-only',status:'completed',conclusion:'skipped'},
 {id:993,run_id:e.workflow_run.id,name:'successor-windows-powershell-parse',status:'completed',
  conclusion:'success',steps:[
   {name:'Parse activated successor operator packet with Windows PowerShell 5.1',status:'completed',conclusion:'success'}]}
]});
const jobs=e=>({total_count:1,jobs:[{id:991,run_id:e.workflow_run.id,name:'regression',
 status:'completed',conclusion:'success',steps:[
  'Verify single operating PC routing and retired physical-host paths',
  'Run focused source regression',
  'Run existing Controller approval evidence regression',
  'Run maintenance preflight regression',
  'Run independent CAS install, upgrade and Controller B observer regression',
  'Create regression evidence summary',
  'Upload regression evidence summary',
  'Run Cline development capability and compatibility regression',
   'Run fixed Native 8917 evidence and private delivery regression'
  ].map(name=>({name,status:'completed',conclusion:'success'}))}]});
const artifact=e=>({total_count:1,artifacts:[{id:1234,name:'regression-evidence-'+e.workflow_run.id+'-'+e.workflow_run.run_attempt,
 expired:false,workflow_run:{id:e.workflow_run.id,repository_id:1442936296,
 head_repository_id:1442936296,head_sha:e.workflow_run.head_sha}}]});
const pullRequests=e=>[{
 number:77,state:'open',
 head:{ref:e.workflow_run.head_branch,sha:e.workflow_run.head_sha,repo:repository()},
 base:{ref:'main',sha:'b'.repeat(40),repo:repository()},
 user:{id:327938088,login:'ansqhd5774-Choi'}
}];
const proof=e=>({getPullRequests:async branch=>{
 assert.equal(branch,e.workflow_run.head_branch);
 return pullRequests(e);
 },getJobs:async()=>jobs(e),getWorkflow:async()=>intakeWorkflow(),
 getArtifacts:async()=>artifact(e)});


test('public source CI is observed by an independent exact run read, never approved',async()=>{
 const e=event(),seen=[];
 const r=await observePublicSourceCompletion({event:e,env:env(),getRun:async id=>{
  seen.push(id);return structuredClone(e.workflow_run);
 },...proof(e)});
 assert.deepEqual(seen,[e.workflow_run.id]);
 assert.equal(r.state,'OBSERVED_ONLY');
 assert.equal(r.code,'PUBLIC_INTAKE_REGRESSION_OBSERVED');
 assert.equal(r.runId,e.workflow_run.id);
 assert.equal(r.headSha,e.workflow_run.head_sha);
 assert.equal(r.regressionJobId,991);
 assert.equal(r.pullRequestNumber,77);
 assert.equal(r.reviewedWorkflowBlobSha,INTAKE_PIN); assert.equal(r.baseSha,'b'.repeat(40)); assert.equal(r.artifactId,1234);
 for(const key of ['canPublish','canExecute','approvalVerified','selfHostedAuthorized',
  'controllerBAuthorized'])assert.equal(r[key],false,key);
 for(const key of ['operationalWrites','providerCalls','d1Writes'])
  assert.equal(r[key],0,key);
});

for(const [name,change] of [
 ['foreign repository',({e})=>e.repository.id++],
 ['private repository',({e})=>e.repository.private=true],
 ['foreign owner',({e})=>e.repository.owner.id++],
 ['foreign sender repository',({e})=>e.workflow_run.repository.id++],
 ['forked run',({e})=>e.workflow_run.head_repository.id++],
 ['failed run',({e})=>e.workflow_run.conclusion='failure'],
 ['cancelled run',({e})=>e.workflow_run.status='cancelled'],
 ['non-PR run',({e})=>e.workflow_run.event='push'],
 ['different source workflow',({e})=>e.workflow_run.workflow_id=2],
 ['different workflow path',({e})=>e.workflow_run.path='other.yml'],
 ['invalid head SHA',({e})=>e.workflow_run.head_sha='main'],
 ['unbound attempt',({e})=>e.workflow_run.run_attempt=0],
 ['request action',({e})=>e.action='requested'],
 ['non-main observer',({v})=>v.GITHUB_REF='refs/heads/topic'],
 ['wrong event type',({v})=>v.GITHUB_EVENT_NAME='push'],
 ['self-hosted context',({v})=>v.RUNNER_ENVIRONMENT='self-hosted'],
 ['different CI repository',({v})=>v.GITHUB_REPOSITORY='attacker/repo'],
 ['missing observer checkout SHA',({v})=>v.GITHUB_SHA=''],
]){
 test(name+' is not allowed to read run or submit',async()=>{
  const e=event(),v=env();change({e,v});let reads=0;
  const r=await observePublicSourceCompletion({event:e,env:v,getRun:async()=>{reads++;return {};}});
  assert.equal(r.state,'IGNORED');assert.equal(reads,0);
  assert.equal(r.canPublish,false);assert.equal(r.canExecute,false);
 });
}

for(const [name,change] of [
 ['run ID mismatch',r=>r.id++],
 ['attempt mismatch',r=>r.run_attempt++],
 ['head mismatch',r=>r.head_sha='c'.repeat(40)],
 ['head branch mismatch',r=>r.head_branch='other-branch'],
 ['source workflow mismatch',r=>r.workflow_id=9],
 ['run repository switched to private',r=>r.repository.private=true],
 ['run now failed',r=>r.conclusion='failure']
]){
 test(name+' fails closed after authenticated read',async()=>{
  const e=event(),run=structuredClone(e.workflow_run);change(run);
  const r=await observePublicSourceCompletion({event:e,env:env(),getRun:async()=>run,
   ...proof(e)});
  assert.equal(r.state,'EVIDENCE_MISSING');
  assert.equal(r.code,'PUBLIC_INTAKE_REGRESSION_API_MISMATCH');
  assert.equal(r.canPublish,false);assert.equal(r.canExecute,false);
 });
}

test('missing/failed authenticated read is neither approval nor execution',async()=>{
 const e=event();
 const missing=await observePublicSourceCompletion({event:e,env:env()});
 assert.equal(missing.code,'PUBLIC_INTAKE_REGRESSION_READ_PORT_MISSING');
 const {getPullRequests:_omitted,...otherPorts}=proof(e);
 const noPRPort=await observePublicSourceCompletion({event:e,env:env(),getRun:async()=>e.workflow_run,...otherPorts});
 assert.equal(noPRPort.code,'PUBLIC_INTAKE_REGRESSION_READ_PORT_MISSING');
 const broken=await observePublicSourceCompletion({event:e,env:env(),getRun:async()=>{
  throw Error('token or network unavailable');
 },...proof(e)});
 assert.equal(broken.code,'PUBLIC_INTAKE_REGRESSION_API_READ_FAILED');
 assert.equal(broken.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(broken),/token or network unavailable/);
});


test('success without the authenticated job or workflow read cannot count',async()=>{
 const e=event();
 for(const x of [
  {getRun:async()=>e.workflow_run,getPullRequests:async()=>pullRequests(e),getWorkflow:async()=>intakeWorkflow(),getJobs:async()=>jobs(e)},
  {getRun:async()=>e.workflow_run,getPullRequests:async()=>pullRequests(e),getWorkflow:async()=>intakeWorkflow(),getArtifacts:async()=>artifact(e)}
 ]){
  const r=await observePublicSourceCompletion({event:e,env:env(),...x});
  assert.equal(r.code,'PUBLIC_INTAKE_REGRESSION_READ_PORT_MISSING');
 }
});

for(const [name,mutate] of [
 ['missing job',x=>{x.jobs=[];x.total_count=0;}],
 ['truncated first page',x=>{x.total_count=2;}],
 ['unexpected extra job',x=>{x.jobs.push({...x.jobs[0],id:992,name:'unreviewed-extra-job'});x.total_count=2;}],
 ['duplicate regression job',x=>{x.jobs.push({...x.jobs[0],id:993});x.total_count=2;}],
 ['wrong job name',x=>{x.jobs[0].name='source-only';}],
 ['failed job',x=>{x.jobs[0].conclusion='failure';}],
 ['wrong run binding',x=>{x.jobs[0].run_id++;}],
 ['missing required step',x=>{x.jobs[0].steps.pop();}],
 ['failed required step',x=>{x.jobs[0].steps[0].conclusion='failure';}],
 ['duplicate required step',x=>{x.jobs[0].steps.push({...x.jobs[0].steps[0]});}]
]){
 test(name+' cannot become Public Intake regression proof',async()=>{
  const e=event(),j=jobs(e);mutate(j);
  const r=await observePublicSourceCompletion({event:e,env:env(),
   getRun:async()=>e.workflow_run,getPullRequests:async()=>pullRequests(e),getJobs:async()=>j,getWorkflow:async()=>intakeWorkflow(),getArtifacts:async()=>artifact(e)});
  assert.equal(r.code,'PUBLIC_INTAKE_REGRESSION_JOB_EVIDENCE_UNVERIFIED');
  assert.equal(r.canPublish,false);assert.equal(r.canExecute,false);
 });
}

for(const [name,change] of [
 ['wrong trusted blob',x=>{x.sha='f'.repeat(40);}],
 ['modified workflow bytes',x=>{x.content=Buffer.from('fake').toString('base64');}],
 ['missing bytes',x=>{delete x.content;}],
 ['wrong path',x=>{x.path='other.yml';}],
 ['wrong encoding',x=>{x.encoding='utf-8';}]
]){
 test(name+' cannot promote PR-edited workflow',async()=>{
  const e=event(),f=intakeWorkflow();change(f);
  const r=await observePublicSourceCompletion({event:e,env:env(),
   getRun:async()=>e.workflow_run,getPullRequests:async()=>pullRequests(e),getJobs:async()=>jobs(e),
   getWorkflow:async()=>f,getArtifacts:async()=>artifact(e)});
  assert.equal(r.code,'PUBLIC_INTAKE_REGRESSION_WORKFLOW_BLOB_UNVERIFIED');
  assert.equal(r.canPublish,false);assert.equal(r.canExecute,false);
 });
}

test('actual immutable main workflow bytes equal the reviewed pinned Git blob',async()=>{
 const {createHash}=await import('node:crypto');
 const h=createHash('sha1').update(Buffer.from('blob '+intakeBytes.length))
  .update(Buffer.from([0])).update(intakeBytes).digest('hex');
 assert.equal(h,INTAKE_PIN);
});

test('retired source observer is no longer subscribed; existing push gate remains',()=>{
 const y=readFileSync(new URL('./fixtures/retired-two-pc/workflows/ci-approval-controller-b.yml',import.meta.url),'utf8');
 assert.doesNotMatch(y,/workflow_run:|observe-public-source:|416355595/);
 assert.match(y,/github\.event_name == 'push'/);
 assert.match(y,/vars\.ZGMINI_CI_CONTROLLER_B_ENABLED == 'true'/);
 assert.match(y,/vars\.ZGMINI_CI_CONTROLLER_B_PUBLIC_EFFECT_APPROVED == 'true'/);
});

import {createHash as nativeHash} from 'node:crypto';
import {inspectPublicNativeACandidate,inspectPublicNativeWriterBCandidate} from '../ci-approval/public-native-a-candidate.mjs';
const nativeDigest=b=>nativeHash('sha256').update(b).digest('hex');
const nativeBlob=b=>nativeHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const nativeFile=(path,b)=>({type:'file',path,encoding:'base64',sha:nativeBlob(b),content:b.toString('base64')});
function nativeFixture(){
 const e=legacyEvent(),run=e.workflow_run,source=reviewedWorkflow(),jobProof=legacyJobs(e);
 const receiverPath='.github/workflows/ci-approved-a-once.yml';
 const receiver=nativeFile(receiverPath,readFileSync(new URL('../'+receiverPath,import.meta.url)));
 const adapterPath='ci-approval/native-a-execute.mjs';
 const adapter=readFileSync(new URL('../'+adapterPath,import.meta.url));
 const approvalBytes=Buffer.from(JSON.stringify({controlRepository:REPO,
  sourceRepository:'ansqhd5774-Choi/zgmini',mutationsEnabled:false,
  seats:6,allowedActors:['ansqhd5774-Choi'],operations:{'core-status':{grade:'A',resource:'light'}}}));
 const requestBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_JOB_V1',
  requestId:'pc-test-public-native-a',chatId:'chat-test-native-a',operation:'core-status',
  sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40)}));
 const policy={schema:'ZGMINI_CI_NATIVE_DISPATCH_V1',effect:'A_READONLY',
  repositoryVisibility:'public',enabled:true,nativeAExecutionEnabled:true,
  nativeAOperation:'core-status',nativeAAdapterSha256:nativeDigest(adapter),
  installedControllerSha:'c'.repeat(40),sourceRunMode:'EVENT_COMPLETION_V1',
  sourceAttempt:1,sourceWorkflowId:run.workflow_id,sourceHeadSha:run.head_sha,
  sourceWorkflowPath:SOURCE_PATH,sourceWorkflowBlobSha:source.sha,
  receiverWorkflowPath:receiverPath,receiverWorkflowBlobSha:receiver.sha,
  policyRevision:'e'.repeat(40),businessApprovalSha256:nativeDigest(approvalBytes),
  approvedRequestSha256:nativeDigest(requestBytes)};
 const scope={policy,approvalBytes,requestBytes};
 const proof={schema:'ZGMINI_CI_NATIVE_B_INSTALLED_PROOF_V1',effect:'A_READONLY',
  policy:structuredClone(policy),nativePolicySha256:nativeDigest(Buffer.from(JSON.stringify(policy))),
  installationRequestId:'pc-update-12345678-1234-4234-8234-123456789abc',
  installationReceiptPath:'results/maintenance-pc-update-12345678-1234-4234-8234-123456789abc.json',
  actualControllerSha:policy.installedControllerSha};
 const receipt={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId:proof.installationRequestId,
  actualControllerSha:proof.actualControllerSha,targetControllerSha:proof.actualControllerSha,
  status:'SUCCEEDED',protectedStateUnchanged:true,ciNativeEffect:proof.effect,
  ciNativePolicySha256:proof.nativePolicySha256};
 const receiptBytes=Buffer.from(JSON.stringify(receipt));
 proof.installationReceiptSha256=nativeDigest(receiptBytes);
 let writes=0;
 const ports={readNativeScope:async effect=>{assert.equal(effect,'A_READONLY');return scope},
  readNativeInstalledProof:async effect=>{assert.equal(effect,'A_READONLY');return proof},
  getRun:async(id,attempt)=>{assert.equal(id,run.id);assert.equal(attempt,1);return run},
  getJobs:async(id,attempt)=>{assert.equal(id,run.id);assert.equal(attempt,1);return jobProof},
  getWorkflow:async(path,ref)=>{if(path===SOURCE_PATH){assert.equal(ref,policy.sourceHeadSha);return source}
   assert.equal(path,receiverPath);assert.equal(ref,'main');return receiver},
  getControlFile:async(path,ref)=>{
   if(path==='config/operations.json'){assert.equal(ref,policy.installedControllerSha);return nativeFile(path,approvalBytes)}
   assert.equal(ref,policy.policyRevision);
   if(path===adapterPath)return nativeFile(path,adapter);
   assert.equal(path,receiverPath);return receiver;
  },
  getJson:async route=>{assert.equal(route,'contents/'+proof.installationReceiptPath+'?ref=main');
   return nativeFile(proof.installationReceiptPath,receiptBytes)},
  dispatchWorkflow:async()=>{writes++;throw Error('unexpected dispatch')},
  saveReceipt:async()=>{writes++;throw Error('unexpected write')}};
 return {sourceRunId:run.id,ports,scope,proof,run,jobProof,source,receiver,writes:()=>writes};
}
function assertNoNativeAuthority(x,r){
 for(const k of ['canPublish','canExecute','canInstall','selfHostedAuthorized'])
  assert.equal(r[k],false,k);
 assert.equal(r.operationalWrites,0);assert.equal(x.writes(),0);
 assert.doesNotMatch(JSON.stringify(r),/pc-update-|pc-test-public-native-a|installationReceiptPath/);
}
test('Public Native A exact independent evidence remains candidate only',async()=>{
 const x=nativeFixture(),r=await inspectPublicNativeACandidate(x);
 assert.equal(r.state,'CANDIDATE_ONLY');assert.equal(r.code,'PUBLIC_NATIVE_A_EXACT_EVIDENCE_MATCH');
 assertNoNativeAuthority(x,r);
});
for(const [name,mutate,code] of [
 ['private grant',x=>{x.scope.policy.repositoryVisibility='private'},'PUBLIC_NATIVE_A_SCOPE_DENIED'],
 ['Writer grant',x=>{x.scope.policy.effect='B_WRITER_SOURCE'},'PUBLIC_NATIVE_A_SCOPE_DENIED'],
 ['disabled grant',x=>{x.scope.policy.enabled=false},'PUBLIC_NATIVE_A_SCOPE_DENIED'],
 ['injected fixed run',x=>{x.scope.policy.sourceRunId=x.sourceRunId},'PUBLIC_NATIVE_A_SCOPE_DENIED'],
 ['request drift',x=>{x.scope.requestBytes=Buffer.from('{}')},'PUBLIC_NATIVE_A_BYTES_DRIFT'],
 ['approval drift',x=>{x.scope.approvalBytes=Buffer.from('{}')},'PUBLIC_NATIVE_A_BYTES_DRIFT'],
 ['operation mismatch',x=>{x.scope.policy.nativeAOperation='runner-smoke'},'PUBLIC_NATIVE_A_FIXED_OPERATION_DENIED'],
 ['attested policy drift',x=>{x.proof.policy.nativeAAdapterSha256='f'.repeat(64)},'PUBLIC_NATIVE_A_INSTALLED_PROOF_MISMATCH'],
 ['wrong installed Controller',x=>{x.proof.actualControllerSha='f'.repeat(40)},'PUBLIC_NATIVE_A_INSTALLED_PROOF_MISMATCH'],
 ['foreign receipt path',x=>{x.proof.installationReceiptPath='results/other.json'},'PUBLIC_NATIVE_A_INSTALLED_PROOF_MISMATCH'],
 ['missing receipt',x=>{x.ports.getJson=async()=>{throw Error('missing')}},'PUBLIC_NATIVE_A_INSTALLATION_RECEIPT_UNVERIFIED'],
 ['receipt bytes drift',x=>{x.ports.getJson=async()=>nativeFile(x.proof.installationReceiptPath,Buffer.from('{}'))},'PUBLIC_NATIVE_A_INSTALLATION_RECEIPT_UNVERIFIED'],
 ['wrong attempt',x=>{x.run.run_attempt=2},'PUBLIC_NATIVE_A_SOURCE_RUN_MISMATCH'],
 ['wrong source SHA',x=>{x.run.head_sha='f'.repeat(40)},'PUBLIC_NATIVE_A_SOURCE_RUN_MISMATCH'],
 ['skipped public job',x=>{x.jobProof.jobs[0].conclusion='skipped'},'PUBLIC_NATIVE_A_SOURCE_EVIDENCE_UNVERIFIED'],
 ['foreign source repository',x=>{x.run.head_repository.id++},'PUBLIC_NATIVE_A_SOURCE_EVIDENCE_UNVERIFIED'],
 ['source bytes changed',x=>{x.source.content=Buffer.from('fake').toString('base64')},'PUBLIC_NATIVE_A_SOURCE_EVIDENCE_UNVERIFIED'],
 ['receiver bytes changed',x=>{x.receiver.content=Buffer.from('fake').toString('base64')},'PUBLIC_NATIVE_A_RECEIVER_PIN_UNVERIFIED'],
 ['missing immutable control reader',x=>{delete x.ports.getControlFile},'PUBLIC_NATIVE_A_CONTROL_READ_PORT_UNAVAILABLE'],
 ...['config/operations.json','ci-approval/native-a-execute.mjs','.github/workflows/ci-approved-a-once.yml'].map(path=>['immutable control drift '+path,x=>{const get=x.ports.getControlFile;x.ports.getControlFile=async(p,ref)=>p===path?nativeFile(p,Buffer.from('changed')):get(p,ref)},'PUBLIC_NATIVE_A_CONTROL_BYTES_UNVERIFIED']),
 ['missing installed scope',x=>{x.ports.readNativeScope=async()=>{throw Error('not installed')}},'PUBLIC_NATIVE_A_INSTALLED_SCOPE_UNAVAILABLE']
])test('Public Native A rejects '+name,async()=>{
 const x=nativeFixture();mutate(x);const r=await inspectPublicNativeACandidate(x);
 assert.equal(r.code,code);assert.notEqual(r.state,'CANDIDATE_ONLY');assertNoNativeAuthority(x,r);
});

// Candidate-only readiness must reject an A policy no existing seat can execute.
for(const [name,seats] of [['missing',undefined],['zero',0],['negative',-1],['fractional',1.5],['string','6']]){
 test('Public Native A rejects '+name+' seat count under exact re-attestation',async()=>{
  const x=nativeFixture(),p=x.scope.policy,local=JSON.parse(x.scope.approvalBytes);
  if(seats===undefined)delete local.seats;else local.seats=seats;
  x.scope.approvalBytes=Buffer.from(JSON.stringify(local));
  p.businessApprovalSha256=nativeDigest(x.scope.approvalBytes);
  x.proof.policy=structuredClone(p);
  x.proof.nativePolicySha256=nativeDigest(Buffer.from(JSON.stringify(p)));
  const receiptBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',
   requestId:x.proof.installationRequestId,actualControllerSha:p.installedControllerSha,
   targetControllerSha:p.installedControllerSha,status:'SUCCEEDED',protectedStateUnchanged:true,
   ciNativeEffect:p.effect,ciNativePolicySha256:x.proof.nativePolicySha256}));
  x.proof.installationReceiptSha256=nativeDigest(receiptBytes);
  x.ports.getJson=async()=>nativeFile(x.proof.installationReceiptPath,receiptBytes);
  const r=await inspectPublicNativeACandidate(x);
  assert.equal(r.code,'PUBLIC_NATIVE_A_FIXED_OPERATION_DENIED');assertNoNativeAuthority(x,r);
 });
}

function writerFixture(){
 const x=nativeFixture(),p=x.scope.policy;
 const manifest=JSON.parse(readFileSync(new URL('../approvals/writer-updates/w05-r304-maintenance-window-20261119.json',import.meta.url)));
 delete manifest.coreMaintenance;
 const receiverPath='.github/workflows/ci-approved-writer-b-once.yml';
 const receiver=nativeFile(receiverPath,readFileSync(new URL('../'+receiverPath,import.meta.url)));
 const adapterPath='ci-approval/native-writer-b-execute.mjs';
 const adapter=readFileSync(new URL('../'+adapterPath,import.meta.url));
 const manifestPath='approvals/writer-updates/w05-r304-maintenance-window-20261119.json';
 function bind(){
  x.scope.approvalBytes=Buffer.from(JSON.stringify(manifest));
  p.businessApprovalSha256=nativeDigest(x.scope.approvalBytes);
  x.scope.requestBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',
   requestId:'12345678-1234-4234-8234-123456789abc',chatId:'12345678-1234-4234-8234-123456789abd',
   operation:'pc-writer-source-install',controlRepository:REPO,approvalManifestPath:manifestPath,
   approvalManifestSha256:p.businessApprovalSha256}));
  p.approvedRequestSha256=nativeDigest(x.scope.requestBytes);
  x.proof.policy=structuredClone(p);
  x.proof.nativePolicySha256=nativeDigest(Buffer.from(JSON.stringify(p)));
  const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',
   requestId:x.proof.installationRequestId,actualControllerSha:x.proof.actualControllerSha,
   targetControllerSha:x.proof.actualControllerSha,status:'SUCCEEDED',protectedStateUnchanged:true,
   ciNativeEffect:p.effect,ciNativePolicySha256:x.proof.nativePolicySha256}));
  x.proof.installationReceiptSha256=nativeDigest(bytes);
  x.ports.getJson=async()=>nativeFile(x.proof.installationReceiptPath,bytes);
 }
 Object.assign(p,{effect:'B_WRITER_SOURCE',nativeWriterBExecutionEnabled:true,
  nativeWriterBControlSha:'a'.repeat(40),nativeWriterBAdapterSha256:nativeDigest(adapter),
  receiverWorkflowPath:receiverPath,receiverWorkflowBlobSha:receiver.sha});
 delete p.nativeAExecutionEnabled;delete p.nativeAAdapterSha256;delete p.nativeAOperation;
 x.proof.effect=p.effect;
 x.ports.readNativeScope=async effect=>{assert.equal(effect,'B_WRITER_SOURCE');return x.scope};
 x.ports.readNativeInstalledProof=async effect=>{assert.equal(effect,'B_WRITER_SOURCE');return x.proof};
 x.ports.getWorkflow=async(path,ref)=>{if(path===SOURCE_PATH){assert.equal(ref,p.sourceHeadSha);return x.source}
  assert.equal(path,receiverPath);assert.equal(ref,'main');return receiver};
 x.ports.getControlFile=async(path,ref)=>{
  assert.equal(ref,p.nativeWriterBControlSha);
  if(path===manifestPath)return nativeFile(path,x.scope.approvalBytes);
  if(path===adapterPath)return nativeFile(path,adapter);
  assert.equal(path,receiverPath);return receiver;
 };
 bind();return {...x,manifest,bind,writerReceiver:receiver};
}
test('Public Native Writer B exact evidence remains candidate only',async()=>{
 const x=writerFixture(),r=await inspectPublicNativeWriterBCandidate(x);
 assert.equal(r.state,'CANDIDATE_ONLY');assert.equal(r.code,'PUBLIC_NATIVE_WRITER_B_EXACT_EVIDENCE_MATCH');
 assertNoNativeAuthority(x,r);
});
for(const [name,mutate,code] of [
 ['A grant',x=>{x.scope.policy.effect='A_READONLY'},'SCOPE_DENIED'],
 ['private grant',x=>{x.scope.policy.repositoryVisibility='private'},'SCOPE_DENIED'],
 ['missing execution opt-in',x=>{delete x.scope.policy.nativeWriterBExecutionEnabled},'SCOPE_DENIED'],
 ['missing control pin',x=>{delete x.scope.policy.nativeWriterBControlSha},'SCOPE_DENIED'],
 ['approval drift',x=>{x.scope.approvalBytes=Buffer.from('{}')},'BYTES_DRIFT'],
 ['extended maintenance',x=>{x.manifest.coreMaintenance='PAUSE_NEW_STARTS_DRAIN_360S_V1';x.bind()},'FIXED_OPERATION_DENIED'],
 ['provider scope',x=>{x.manifest.allowProviderCalls=true;x.bind()},'FIXED_OPERATION_DENIED'],
 ['DB scope',x=>{x.manifest.allowDbChanges=true;x.bind()},'FIXED_OPERATION_DENIED'],
 ['task change scope',x=>{x.manifest.allowTaskDefinitionChanges=true;x.bind()},'FIXED_OPERATION_DENIED'],
 ['wrong proof effect',x=>{x.proof.effect='A_READONLY'},'INSTALLED_PROOF_MISMATCH'],
 ['wrong installed SHA',x=>{x.proof.actualControllerSha='f'.repeat(40)},'INSTALLED_PROOF_MISMATCH'],
 ['receipt drift',x=>{x.ports.getJson=async()=>nativeFile(x.proof.installationReceiptPath,Buffer.from('{}'))},'INSTALLATION_RECEIPT_UNVERIFIED'],
 ['second source attempt',x=>{x.run.run_attempt=2},'SOURCE_RUN_MISMATCH'],
 ['skipped source job',x=>{x.jobProof.jobs[0].conclusion='skipped'},'SOURCE_EVIDENCE_UNVERIFIED'],
 ['receiver bytes drift',x=>{x.writerReceiver.content=Buffer.from('fake').toString('base64')},'RECEIVER_PIN_UNVERIFIED'],
 ['missing immutable control reader',x=>{delete x.ports.getControlFile},'CONTROL_READ_PORT_UNAVAILABLE'],
 ...['approvals/writer-updates/w05-r304-maintenance-window-20261119.json','ci-approval/native-writer-b-execute.mjs','.github/workflows/ci-approved-writer-b-once.yml'].map(path=>['immutable control drift '+path,x=>{const get=x.ports.getControlFile;x.ports.getControlFile=async(p,ref)=>p===path?nativeFile(p,Buffer.from('changed')):get(p,ref)},'CONTROL_BYTES_UNVERIFIED'])
])test('Public Native Writer B rejects '+name,async()=>{
 const x=writerFixture();mutate(x);const r=await inspectPublicNativeWriterBCandidate(x);
 assert.equal(r.code,'PUBLIC_NATIVE_WRITER_B_'+code);assert.notEqual(r.state,'CANDIDATE_ONLY');
 assertNoNativeAuthority(x,r);
});

// Execute the real receiver snapshot regressions in the existing hosted source suite.
import './ci-native-receiver-observe.test.mjs';
import './ci-native-publisher-entry.test.mjs';

import {observePublicPublication} from '../ci-approval/public-publication-observe.mjs';
const publicationEvent=()=>({repository:repository(),ref:'refs/heads/main',forced:false,deleted:false,before:'a'.repeat(40),after:'b'.repeat(40)});
const publicationEnv=()=>({...env(),GITHUB_EVENT_NAME:'push'});
test('public publication observer reads only exact repository and diff',async()=>{
 const e=publicationEvent(),calls=[];
 const result=await observePublicPublication({event:e,env:publicationEnv(),getJson:async route=>{
 calls.push(route);if(!route)return repository();
 return {status:'ahead',behind_by:0,base_commit:{sha:e.before},merge_base_commit:{sha:e.before},files:[]};
 }});
 assert.equal(result.state,'IGNORED');assert.equal(result.canPublish,false);assert.equal(result.canExecute,false);
 assert.deepEqual(calls,['','compare/'+e.before+'...'+e.after]);
});
test('public publication observer rejects forged identity and host before API',async()=>{
 for(const change of [(e,v)=>e.repository.id++, (e,v)=>e.repository.owner.id++,
 (e,v)=>v.RUNNER_ENVIRONMENT='self-hosted',(e,v)=>v.GITHUB_SHA='c'.repeat(40),
 (e,v)=>v.GITHUB_REF='refs/heads/other']){
 const e=publicationEvent(),v=publicationEnv();change(e,v);let reads=0;
 const result=await observePublicPublication({event:e,env:v,getJson:async()=>{reads++;return repository();}});
 assert.equal(result.state,'EVIDENCE_MISSING');assert.equal(reads,0);
 }
});
test('public publication observer fails closed on live repository mismatch',async()=>{
 const result=await observePublicPublication({event:publicationEvent(),env:publicationEnv(),
 getJson:async()=>({...repository(),private:true})});
 assert.equal(result.state,'EVIDENCE_MISSING');assert.equal(result.canExecute,false);
});


import {preflightPublicBPush} from '../ci-approval/completed-run-intake.mjs';
test('Public B preflight excludes only verified non-target pushes',async()=>{
 const before='a'.repeat(40),after='b'.repeat(40);
 const e={repository:repository(),ref:'refs/heads/main',before,after,forced:false,deleted:false};
 const diff=files=>({status:'ahead',behind_by:0,base_commit:{sha:before},merge_base_commit:{sha:before},files});
 const run=(files,event=e)=>preflightPublicBPush(event,{getJson:async route=>route===''?repository():diff(files)});
 assert.equal((await run([{filename:'controller/entry.mjs',status:'modified'}])).state,'IGNORED');
 for(const status of ['added','modified','removed','renamed']){
  const f={filename:'approvals/controller-updates/'+after+'.json',status,previous_filename:'old.json'};
  const result=await run([f]);assert.equal(result.state,'CANDIDATE');assert.equal(result.canExecute,false);
 }
 assert.equal((await run([{filename:'docs/old.json',previous_filename:'approvals/controller-updates/'+after+'.json',status:'renamed'}])).state,'CANDIDATE');
 assert.equal((await run(Array.from({length:300},()=>({filename:'docs/a',status:'modified'})))).state,'EVIDENCE_MISSING');
 assert.equal((await run([{filename:'docs/a',status:'renamed'}])).state,'EVIDENCE_MISSING');
 assert.equal((await run([], {...e,forced:true})).state,'EVIDENCE_MISSING');
 assert.equal((await preflightPublicBPush(e,{getJson:async()=>{throw Error('offline')}})).state,'EVIDENCE_MISSING');
});

test('public completion observer subscribes only to the current Intake regression workflow',()=>{
 const y=readFileSync(new URL('../.github/workflows/public-intake-regression-observer.yml',import.meta.url),'utf8');
 assert.match(y,/workflow_run:/);
 assert.match(y,/Intake focused regression/);
 assert.match(y,/workflow_id == 434245006/);
 assert.match(y,/github\.event\.workflow_run\.event == 'pull_request'/);
 assert.doesNotMatch(y,/workflow_run\.pull_requests/);
 assert.match(y,/runs-on: ubuntu-24\.04/);
 assert.match(y,/contents: read/);
 assert.match(y,/actions: read/);
 assert.match(y,/pull-requests: read/);
 assert.doesNotMatch(y,/self-hosted|workflow_dispatch|issues: write|pull-requests: write/);
});


test('Public Intake observer resolves PR binding independently from empty workflow_run pull_requests',async()=>{
 const e=event(),run=structuredClone(e.workflow_run);
 const out=await observePublicSourceCompletion({event:e,env:env(),getRun:async()=>run,...proof(e)});
 assert.equal(out.state,'OBSERVED_ONLY');
 assert.equal(out.pullRequestNumber,77);
 assert.equal(out.baseSha,'b'.repeat(40));
 assert.equal(out.canExecute,false);
 assert.equal(out.operationalWrites,0);
});
for(const [name,change] of [
 ['no associated PR',prs=>prs.splice(0)],
 ['duplicate exact PR',prs=>prs.push(structuredClone(prs[0]))],
 ['wrong head branch',prs=>{prs[0].head.ref='other-branch';}],
 ['wrong head SHA',prs=>{prs[0].head.sha='c'.repeat(40);}],
 ['forked head repository',prs=>{prs[0].head.repo.id++;}],
 ['foreign head repository name',prs=>{prs[0].head.repo.full_name='other/repo';}],
 ['non-Main base',prs=>{prs[0].base.ref='feature';}],
 ['foreign base repository',prs=>{prs[0].base.repo.id++;}],
 ['invalid base SHA',prs=>{prs[0].base.sha='main';}],
 ['branch reused by multiple PRs',prs=>prs.push({...structuredClone(prs[0]),number:78})]
]){
 test('Public Intake observer rejects '+name+' from authenticated PR association',async()=>{
  const e=event(),prs=pullRequests(e);change(prs);
  const out=await observePublicSourceCompletion({event:e,env:env(),
   getRun:async()=>structuredClone(e.workflow_run),...proof(e),
   getPullRequests:async branch=>{assert.equal(branch,e.workflow_run.head_branch);return prs;}});
  assert.equal(out.state,'EVIDENCE_MISSING');
  assert.equal(out.code,'PUBLIC_INTAKE_REGRESSION_PR_BINDING_UNVERIFIED');
  assert.equal(out.canExecute,false);
  assert.equal(out.operationalWrites,0);
 });
}
test('Public Intake workflow Job gate does not depend on embedded pull_requests',()=>{
 const y=readFileSync(new URL('../.github/workflows/public-intake-regression-observer.yml',import.meta.url),'utf8');
 assert.match(y,/pull-requests: read/);
 assert.doesNotMatch(y,/workflow_run\.pull_requests/);
 assert.match(y,/github\.event\.workflow_run\.head_repository\.id == 1442936296/);
});

test('Public Intake observer rejects absent, expired or misbound run artifacts',async()=>{
 const e=event();
 const variants=[
  {total_count:0,artifacts:[]},
  {total_count:1,artifacts:[{...artifact(e).artifacts[0],expired:true}]},
  {total_count:1,artifacts:[{...artifact(e).artifacts[0],workflow_run:{...artifact(e).artifacts[0].workflow_run,head_sha:'c'.repeat(40)}}]}
 ];
 for(const artifacts of variants){
  const out=await observePublicSourceCompletion({event:e,env:env(),
   getRun:async()=>structuredClone(e.workflow_run),...proof(e),
   getArtifacts:async()=>artifacts});
  assert.equal(out.state,'EVIDENCE_MISSING');
  assert.equal(out.code,'PUBLIC_INTAKE_REGRESSION_ARTIFACT_UNVERIFIED');
  assert.equal(out.canExecute,false);
 }
});

test('Public Intake observer requires both PR head and base workflow pins',async()=>{
 const e=event(),file=intakeWorkflow();
 const out=await observePublicSourceCompletion({event:e,env:env(),
  getRun:async()=>structuredClone(e.workflow_run),...proof(e),
  getWorkflow:async(path,revision)=>revision==='b'.repeat(40)?{...file,sha:'f'.repeat(40)}:file});
 assert.equal(out.state,'EVIDENCE_MISSING');
 assert.equal(out.code,'PUBLIC_INTAKE_REGRESSION_WORKFLOW_BLOB_UNVERIFIED');
});

import {diagnosePullRequestBinding} from '../ci-approval/public-completed-run-observe.mjs';
const incident5136=JSON.parse(readFileSync(new URL('./fixtures/intake-observer-5136.json',import.meta.url)));
test('historical incident keeps missing event evidence explicit and binds the actual completed source run with current REST evidence',()=>{
 assert.equal(incident5136.failedObserverRun.originalEventPayloadAvailable,false);
 const r=diagnosePullRequestBinding(incident5136.relatedSourceRun,incident5136.currentPullRequests);
 assert.equal(r.binding.number,5125);assert.equal(r.binding.headSha,incident5136.relatedSourceRun.head_sha);
});
for(const [reason,change]of [['NO_MATCH',prs=>prs.splice(0)],['MULTIPLE_MATCHES',prs=>prs.push(structuredClone(prs.find(p=>p.number===5125)))],['HEAD_MISMATCH',prs=>prs.forEach(p=>p.head.sha='f'.repeat(40))],['BASE_MISMATCH',prs=>prs.forEach(p=>p.base.ref='other')],['QUERY_LIMIT',prs=>{while(prs.length<100)prs.push(structuredClone(prs[0]));}]])test('PR binding reports bounded '+reason+' without authorizing an effect',()=>{
 const run=structuredClone(incident5136.relatedSourceRun),prs=structuredClone(incident5136.currentPullRequests);change(prs);const r=diagnosePullRequestBinding(run,prs);assert.equal(r.binding,null);assert.equal(r.diagnostic.reason,reason);assert.ok(r.diagnostic.candidates.length<=20);assert.doesNotMatch(JSON.stringify(r.diagnostic),/api\.github|token|authorization/i);
});
test('trusted Run PR snapshot retains the exact historical SHA after the REST PR head advances',()=>{
 const e=event(),prs=pullRequests(e),run=structuredClone(e.workflow_run);run.pull_requests=[structuredClone(prs[0])];prs[0].head.sha='c'.repeat(40);
 const r=diagnosePullRequestBinding(run,prs);assert.equal(r.binding.headSha,e.workflow_run.head_sha);assert.equal(r.binding.baseSha,'b'.repeat(40));
 prs[0].head.repo.id=1;assert.equal(diagnosePullRequestBinding(run,prs).binding,null);
});
test('commit-associated REST fallback resolves an empty branch query while retaining exact run and repository binding',async()=>{
 const e=event();let calls=0;const out=await observePublicSourceCompletion({event:e,env:env(),getRun:async()=>e.workflow_run,...proof(e),getPullRequests:async()=>[],getAssociatedPullRequests:async sha=>{calls++;assert.equal(sha,e.workflow_run.head_sha);return pullRequests(e);}});
 assert.equal(out.state,'OBSERVED_ONLY');assert.equal(calls,1);assert.equal(out.canExecute,false);assert.equal(out.canPublish,false);
});

 test('reviewed Node24 head and previous base are observed without authorization',async()=>{
 const e=event();
 const out=await observePublicSourceCompletion({event:e,env:env(),getRun:async()=>structuredClone(e.workflow_run),...proof(e),getWorkflow:async(path,revision)=>revision==='b'.repeat(40)?previousIntakeWorkflow():intakeWorkflow()});
 assert.equal(out.state,'OBSERVED_ONLY');
 assert.equal(out.reviewedWorkflowBlobSha,INTAKE_PIN);
 assert.equal(out.reviewedBaseWorkflowBlobSha,PREVIOUS_INTAKE_PIN);
 assert.equal(out.canExecute,false);assert.equal(out.canPublish,false);assert.equal(out.approvalVerified,false);
 });

test('observer retains authenticated source identity for obsolete HEAD diagnostics without accepting it',async()=>{
 const e=event(),run=structuredClone(e.workflow_run),prs=pullRequests(e);
 prs[0].head.sha='c'.repeat(40);
 const expected={runId:run.id,attempt:run.run_attempt,headSha:run.head_sha,workflowId:run.workflow_id};
 let evidenceReads=0;
 const r=await observePublicSourceCompletion({event:e,env:env(),...proof(e),
  getRun:async()=>run,getPullRequests:async()=>prs,getAssociatedPullRequests:async()=>prs,
  getJobs:async()=>{evidenceReads++;},getWorkflow:async()=>{evidenceReads++;},getArtifacts:async()=>{evidenceReads++;}});
 assert.equal(r.state,'EVIDENCE_MISSING');
 assert.equal(r.code,'PUBLIC_INTAKE_REGRESSION_PR_BINDING_UNVERIFIED');
 assert.deepEqual(r.sourceRun,expected);
 assert.equal(r.prBinding.reason,'HEAD_MISMATCH');
 assert.equal(r.prBinding.commitAssociation.reason,'HEAD_MISMATCH');
 assert.equal(evidenceReads,0);
 assert.equal(r.canExecute,false);assert.equal(r.canPublish,false);assert.equal(r.controllerBAuthorized,false);
 assert.equal(r.operationalWrites,0);
 assert.equal(r.artifactId,undefined);assert.equal(r.baseSha,undefined);
});

test('observer failure identity is unavailable until the independent Run matches',async()=>{
 const e=event();
 for(const getRun of [async()=>({...e.workflow_run,run_attempt:2}),async()=>{throw Error('offline');}]){
  const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun});
  assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.sourceRun,undefined);
  assert.equal(out.canExecute,false);
 }
});

test('verified source identity survives later missing evidence and read failures only as diagnostics',async()=>{
 const e=event(),run=structuredClone(e.workflow_run);
 for(const ports of [
  {getArtifacts:async()=>({total_count:0,artifacts:[]})},
  {getPullRequests:async()=>{throw Error('offline');}},
  {getJobs:async()=>{throw Error('offline');}}
 ]){
  const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>run,...ports});
  assert.equal(out.state,'EVIDENCE_MISSING');
  assert.deepEqual(out.sourceRun,{runId:run.id,attempt:run.run_attempt,headSha:run.head_sha,workflowId:run.workflow_id});
  assert.equal(out.canExecute,false);assert.equal(out.canPublish,false);assert.equal(out.operationalWrites,0);
  assert.equal(out.artifactId,undefined);
 }
 const success=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>run});
 assert.equal(success.state,'OBSERVED_ONLY');assert.equal(success.sourceRun,undefined);
 assert.equal(success.runId,run.id);assert.equal(success.canExecute,false);
});

// #5391: use the real ordering/identity shape seen in #5361 (the failed
// observer's original webhook is unavailable). All API ports here are fixtures.
function supersededFixture(){
 const e=event(),run=structuredClone(e.workflow_run);
 run.id=46908806928;run.head_sha='a5b581cd4fd965352becb4c870b36bf3e4739060';
 run.head_branch='codex/w06-reader-install-manifest-20261202';
 run.created_at='2026-12-02T14:57:58Z';e.workflow_run=structuredClone(run);
 const pr=pullRequests(e)[0];pr.number=5361;pr.state='closed';
 pr.merged_at='2026-12-02T15:03:26Z';pr.merge_commit_sha='1571812bcd22eea560421dc396671466ed8e089f';
 pr.head.sha='96ebc09fbc49af170e7641c75dd8aa1a341ba04a';pr.base.sha='f7ecfc76521d806fb462ca9e72e5295081f8fefb';
 const replacement={...run,id:46908998812,head_sha:pr.head.sha,created_at:'2026-12-02T14:58:56Z'};
 const successorEvent={workflow_run:replacement};
 const association=structuredClone(pr);
 const ancestry={status:'ahead',base_commit:{sha:run.head_sha},merge_base_commit:{sha:run.head_sha},behind_by:0,ahead_by:1,total_commits:1,commits:[{sha:replacement.head_sha}]};
 const listing={total_count:1,workflow_runs:[structuredClone(replacement)]};
 const j=jobs(successorEvent),a=artifact(successorEvent);j.jobs[0].id=143558964781;a.artifacts[0].id=15619355447;
 const calls=[];
 const ports={event:e,env:env(),getRun:async id=>{calls.push('run:'+id);return id===run.id?run:replacement;},
  getPullRequests:async()=>[pr],getAssociatedPullRequests:async()=>[association],
  getCompare:async(old,head)=>{calls.push('compare');assert.equal(old,run.head_sha);assert.equal(head,pr.head.sha);return ancestry;},
  getSuccessorRuns:async head=>{calls.push('successors');assert.equal(head,pr.head.sha);return listing;},
  getJobs:async(id,attempt)=>{calls.push('jobs:'+id);assert.equal(id,replacement.id);assert.equal(attempt,replacement.run_attempt);return j;},
  getWorkflow:async(path,sha)=>{assert.equal(path,INTAKE_PATH);assert.ok([pr.head.sha,pr.base.sha].includes(sha));return intakeWorkflow();},
  getArtifacts:async id=>{assert.equal(id,replacement.id);return a;}};
 return {ports,run,pr,association,ancestry,listing,replacement,j,a,calls};
}
test('merged PR supersession is a distinct non-authoritative disposition, not historical PASS',async()=>{
 const x=supersededFixture(),out=await observePublicSourceCompletion(x.ports);
 assert.equal(out.state,'SUPERSEDED_UNOBSERVED');
 assert.equal(out.code,'PUBLIC_INTAKE_REGRESSION_SUPERSEDED_UNOBSERVED');
 assert.equal(out.historicalEvidenceVerified,false);assert.equal(out.sourceRun.runId,x.run.id);
 assert.equal(out.sourceRun.headSha,x.run.head_sha);
 assert.deepEqual(out.replacementRun,{runId:x.replacement.id,attempt:1,headSha:x.replacement.head_sha,regressionJobId:143558964781,artifactId:15619355447});
 assert.equal(out.artifactId,undefined);assert.equal(out.baseSha,undefined);assert.equal(out.runId,undefined);
 assert.deepEqual(x.calls,['run:'+x.run.id,'compare','successors','run:'+x.replacement.id,'jobs:'+x.replacement.id]);
 for(const k of ['canExecute','canPublish','approvalVerified','selfHostedAuthorized','controllerBAuthorized'])assert.equal(out[k],false);
 for(const k of ['operationalWrites','providerCalls','d1Writes'])assert.equal(out[k],0);
});
for(const [name,mutate] of [
 ['open PR with contradictory merged timestamp',x=>{x.pr.state='open';x.association.state='open';}],
 ['unmerged PR',x=>{x.pr.merged_at=null;x.association.merged_at=null;}],
 ['wrong association',x=>{x.association.number++;}],
 ['foreign repository',x=>{x.association.head.repo.id++;}],
 ['diverged ancestry',x=>{x.ancestry.status='diverged';x.ancestry.behind_by=1;}],
 ['truncated ancestry',x=>{x.ancestry.commits=[];}],
 ['missing successor',x=>{x.listing.total_count=0;x.listing.workflow_runs=[];}],
 ['incomplete successor listing',x=>{x.listing.total_count=2;}],
 ['old successor creation',x=>{x.listing.workflow_runs[0].created_at=x.run.created_at;}],
 ['successor attempt drift',x=>{x.replacement.run_attempt++;}],
 ['successor HEAD drift',x=>{x.replacement.head_sha='f'.repeat(40);}],
 ['successor job failure',x=>{x.j.jobs[0].conclusion='failure';}],
 ['successor required step skipped',x=>{x.j.jobs[0].steps[3].conclusion='skipped';}],
 ['successor artifact expired',x=>{x.a.artifacts[0].expired=true;}],
 ['successor workflow drift',x=>{x.ports.getWorkflow=async()=>({...intakeWorkflow(),sha:'f'.repeat(40)});}],
 ['optional read fails',x=>{x.ports.getCompare=async()=>{throw Error('offline');};}],
 ['optional port absent',x=>{delete x.ports.getSuccessorRuns;}]
])test('supersession keeps missing historical evidence on '+name,async()=>{
 const x=supersededFixture();mutate(x);const out=await observePublicSourceCompletion(x.ports);
 assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.code,'PUBLIC_INTAKE_REGRESSION_PR_BINDING_UNVERIFIED');
 assert.equal(out.sourceRun.runId,x.run.id);assert.equal(out.replacementRun,undefined);
 assert.equal(out.canExecute,false);assert.equal(out.canPublish,false);assert.equal(out.operationalWrites,0);
});
test('ordinary exact HEAD observation does not perform supersession reads',async()=>{
 const e=event();let reads=0;
 const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,
  getCompare:async()=>{reads++;throw Error('unnecessary');},getSuccessorRuns:async()=>{reads++;throw Error('unnecessary');}});
 assert.equal(out.state,'OBSERVED_ONLY');assert.equal(reads,0);
});

test('partial current Intake job inventory and required steps permit one exact read recovery only',async()=>{
 const e=event();
 for(const initial of [{total_count:0,jobs:[]},{total_count:1,jobs:[]},(()=>{const j=jobs(e);j.jobs[0].steps.pop();return j;})()]){
  const calls=[];
  const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,
   getJobs:async(id,attempt)=>{calls.push([id,attempt]);return calls.length===1?initial:jobs(e);}});
  assert.deepEqual(calls,[[e.workflow_run.id,1],[e.workflow_run.id,1]]);
  assert.equal(out.state,'OBSERVED_ONLY');assert.equal(out.canExecute,false);assert.equal(out.operationalWrites,0);
 }
});
test('persistent incomplete current Intake jobs remain unverified with safe diagnostics',async()=>{
 const e=event(),j=jobs(e);j.jobs[0].steps.pop();j.privateFixture='not-for-output';
 let calls=0;
 const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,getJobs:async()=>{calls++;return j;}});
 assert.equal(calls,2);assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.sourceRun.runId,e.workflow_run.id);
 assert.deepEqual(out.jobEvidence,{reason:'REQUIRED_STEPS_INCOMPLETE',totalJobCount:1,returnedJobCount:1,verifiedRequiredSteps:8,requiredSteps:9,reads:2});
 assert.equal(out.canPublish,false);assert.equal(out.operationalWrites,0);assert.ok(!JSON.stringify(out).includes('not-for-output'));
});
test('invalid current Intake job contracts and API errors are never retried',async()=>{
 const e=event();
 for(const mutate of [j=>j.total_count=2,j=>j.jobs[0].run_id++,j=>j.jobs[0].name='other',j=>j.jobs[0].steps[0].conclusion='failure',j=>j.jobs[0].steps.push({...j.jobs[0].steps[0]})]){
  const j=jobs(e);mutate(j);let calls=0;
  const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,getJobs:async()=>{calls++;return j;}});
  assert.equal(calls,1);assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.jobEvidence.reads,1);assert.equal(out.canExecute,false);
 }
 let calls=0;
 const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,getJobs:async()=>{calls++;throw Error('offline');}});
 assert.equal(calls,1);assert.equal(out.code,'PUBLIC_INTAKE_REGRESSION_API_READ_FAILED');assert.equal(out.sourceRun.runId,e.workflow_run.id);
});

test('known pending step metadata can converge through one identical GET',async()=>{
 const e=event();
 for(const status of ['queued','in_progress','pending','waiting','requested','completed']){
  const j=jobs(e);Object.assign(j.jobs[0].steps[1],{status,conclusion:null});const calls=[];
  const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,
   getJobs:async(id,attempt)=>{calls.push([id,attempt]);return calls.length===1?j:jobs(e);}});
  assert.deepEqual(calls,[[e.workflow_run.id,1],[e.workflow_run.id,1]]);
  assert.equal(out.state,'OBSERVED_ONLY');assert.equal(out.canExecute,false);assert.equal(out.operationalWrites,0);
 }
});
test('persistent pending step retains safe ordinal and enum diagnostics without granting proof',async()=>{
 const e=event(),j=jobs(e);Object.assign(j.jobs[0].steps[1],{status:'in_progress',conclusion:null,secret:'fixture-secret'});let calls=0;
 const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,getJobs:async()=>{calls++;return j;}});
 assert.equal(calls,3);assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.jobEvidence.reason,'REQUIRED_STEP_STATUS_INCOMPLETE');
 assert.equal(out.jobEvidence.stepOrdinal,2);assert.equal(out.jobEvidence.stepStatus,'in_progress');assert.equal(out.jobEvidence.stepConclusion,null);
 assert.equal(out.jobEvidence.verifiedRequiredSteps,8);assert.equal(out.jobEvidence.reads,3);assert.equal(out.canPublish,false);assert.ok(!JSON.stringify(out).includes('fixture-secret'));
});
test('a pending step never masks a later explicit negative or duplicate required step',async()=>{
 const e=event();
 for(const mutate of [j=>{j.jobs[0].steps[3].conclusion='failure';},j=>{j.jobs[0].steps.push({...j.jobs[0].steps[4]});},j=>{Object.assign(j.jobs[0].steps[3],{status:'unknown-sensitive-status',conclusion:null});},j=>{j.jobs[0].steps[3].conclusion='skipped';},j=>{j.jobs[0].steps[3].conclusion='cancelled';}]){
  const j=jobs(e);Object.assign(j.jobs[0].steps[1],{status:'in_progress',conclusion:null});mutate(j);let calls=0;
  const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,getJobs:async()=>{calls++;return j;}});
  assert.equal(calls,1);assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.jobEvidence.reason,'REQUIRED_STEP_INVALID');
  assert.equal(out.canExecute,false);assert.equal(out.operationalWrites,0);assert.ok(!JSON.stringify(out).includes('unknown-sensitive-status'));
 }
});

test('observed partial completed-run metadata waits before the sole repeated GET',async()=>{
 const e=event(),j=jobs(e),calls=[];
 // The live 46954276916 diagnostic reported ordinal 1 pending/null,
 // three verified required steps of eight, and two unsuccessful immediate reads.
 for(const index of [0,1,2,3])Object.assign(j.jobs[0].steps[index],{status:'pending',conclusion:null});
 let reads=0;
 const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,
  getJobs:async(id,attempt)=>{calls.push(['GET',id,attempt]);return ++reads===1?j:jobs(e);},
  waitForPartialJobs:async ms=>{calls.push(['wait',ms]);}});
 assert.equal(INTAKE_PARTIAL_RECHECK_MS,30000);
 assert.deepEqual(calls,[['GET',e.workflow_run.id,1],['wait',30000],['GET',e.workflow_run.id,1]]);
 assert.equal(out.state,'OBSERVED_ONLY');assert.equal(out.canExecute,false);assert.equal(out.operationalWrites,0);
});
test('complete or terminal-invalid current Intake evidence never waits',async()=>{
 const e=event();
 for(const invalid of [false,true]){
  const j=jobs(e);if(invalid)j.jobs[0].steps[0].conclusion='failure';let reads=0,waits=0;
  const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,
   getJobs:async()=>{reads++;return j;},waitForPartialJobs:async()=>{waits++;}});
  assert.equal(reads,1);assert.equal(waits,0);assert.equal(out.state,invalid?'EVIDENCE_MISSING':'OBSERVED_ONLY');
 }
});
test('persistent pending metadata stays unverified after two bounded intervals',async()=>{
 const e=event(),j=jobs(e);j.jobs[0].steps[0].status='pending';j.jobs[0].steps[0].conclusion=null;
 let reads=0,waits=0;
 const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,
  getJobs:async()=>{reads++;return j;},waitForPartialJobs:async ms=>{assert.equal(ms,30000);waits++;}});
 assert.equal(reads,3);assert.equal(waits,2);assert.equal(out.state,'EVIDENCE_MISSING');
 assert.equal(out.jobEvidence.reason,'REQUIRED_STEP_STATUS_INCOMPLETE');assert.equal(out.canPublish,false);
});

test('live post-delay pending pattern receives only one final exact read',async()=>{
 const e=event(),j=jobs(e),calls=[];
 // The live 46956225641 final response had ordinal 2 in_progress/null and five verified steps.
 for(const i of [1,4])Object.assign(j.jobs[0].steps[i],{status:'in_progress',conclusion:null});
 let reads=0;
 const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,
  getJobs:async(id,attempt)=>{calls.push(['GET',id,attempt]);return ++reads<3?j:jobs(e);},
  waitForPartialJobs:async ms=>{calls.push(['wait',ms]);return true;}});
 assert.equal(INTAKE_PARTIAL_MAX_READS,3);
 assert.deepEqual(calls,[['GET',e.workflow_run.id,1],['wait',30000],['GET',e.workflow_run.id,1],['wait',30000],['GET',e.workflow_run.id,1]]);
 assert.equal(out.state,'OBSERVED_ONLY');assert.equal(out.operationalWrites,0);assert.equal(out.canExecute,false);
});
test('a terminal invalid or missing inventory on the second read does not receive a third read',async()=>{
 const e=event(),pending=jobs(e);Object.assign(pending.jobs[0].steps[1],{status:'pending',conclusion:null});
 for(const second of [{total_count:0,jobs:[]},(()=>{const j=jobs(e);j.jobs[0].steps[1].conclusion='failure';return j;})()]){
  let reads=0,waits=0;
  const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,
   getJobs:async()=>++reads===1?pending:second,waitForPartialJobs:async()=>{waits++;return true;}});
  assert.equal(reads,2);assert.equal(waits,1);assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.canPublish,false);
 }
});
test('partial recheck budget exhaustion preserves missing evidence and skips the final GET',async()=>{
 const e=event(),pending=jobs(e);Object.assign(pending.jobs[0].steps[1],{status:'pending',conclusion:null});
 let reads=0,waits=0;
 const out=await observePublicSourceCompletion({event:e,env:env(),...proof(e),getRun:async()=>e.workflow_run,
  getJobs:async()=>{reads++;return pending;},waitForPartialJobs:async()=>++waits===1});
 assert.equal(reads,2);assert.equal(waits,2);assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.jobEvidence.recheckBudgetExhausted,true);
 assert.equal(out.jobEvidence.reads,2);assert.equal(out.operationalWrites,0);
});

test('independent Intake suites collect failures without issuing success evidence',async()=>{
 const y=intakeBytes.toString('utf8');
 const condition="if: ${{ !cancelled() && steps.checkout.outcome == 'success' && steps.node.outcome == 'success' }}";
 for(const name of ["Run focused source regression","Run existing Controller approval evidence regression","Run maintenance preflight regression","Run independent CAS install, upgrade and Controller B observer regression"])assert.ok(y.includes('      - name: '+name+'\n        '+condition+'\n'));
 for(const name of ['Create regression evidence summary','Upload regression evidence summary'])assert.ok(y.includes('      - name: '+name+'\n        if: success()\n'));
 assert.doesNotMatch(y,/continue-on-error:/);
 const {exactReviewedIntakeWorkflow}=await import('../ci-approval/public-completed-run-observe.mjs');
 assert.equal(exactReviewedIntakeWorkflow(historicalIntakeWorkflow()),true);
  assert.equal(exactReviewedIntakeWorkflow(priorIntakeWorkflow()),true);
 assert.equal(exactReviewedIntakeWorkflow(previousIntakeWorkflow()),true);
});

function openSupersededFixture(){
 const x=supersededFixture();
 for(const p of [x.pr,x.association]){
  p.state='open';p.merged_at=null;p.merge_commit_sha=null;
 }
 return x;
}
test('#5479 open PR exact successor is advisory only, historical proof stays unverified',async()=>{
 const x=openSupersededFixture();let reads=0;
 x.ports.getPullRequests=async()=>{reads++;return [structuredClone(x.pr)];};
 const out=await observePublicSourceCompletion(x.ports);
 assert.equal(out.state,'SUPERSEDED_UNOBSERVED');
 assert.equal(out.replacementPrState,'open');assert.equal(out.historicalEvidenceVerified,false);
 assert.equal(out.sourceRun.headSha,x.run.head_sha);
 assert.equal(out.replacementRun.headSha,x.replacement.head_sha);
 assert.equal(out.artifactId,undefined);assert.equal(out.runId,undefined);assert.equal(reads,2);
 for(const k of ['canExecute','canPublish','approvalVerified','selfHostedAuthorized','controllerBAuthorized'])assert.equal(out[k],false);
 for(const k of ['operationalWrites','providerCalls','d1Writes'])assert.equal(out[k],0);
});
for(const [name,mutate] of [
 ['state disagreement',x=>{x.association.state='closed';}],
 ['base disagreement',x=>{x.association.base.sha='f'.repeat(40);}],
 ['foreign repository',x=>{x.association.head.repo.id++;}],
 ['wrong PR',x=>{x.association.number++;}],
 ['diverged',x=>{x.ancestry.status='diverged';}],
 ['no successor',x=>{x.listing.total_count=0;x.listing.workflow_runs=[];}],
 ['attempt drift',x=>{x.replacement.run_attempt++;}],
 ['failed successor',x=>{x.j.jobs[0].conclusion='failure';}],
 ['missing artifact',x=>{x.a.total_count=0;x.a.artifacts=[];}],
 ['unreviewed workflow',x=>{x.ports.getWorkflow=async()=>({...intakeWorkflow(),sha:'f'.repeat(40)});}],
 ['head advances during verification',x=>{let reads=0;x.ports.getPullRequests=async()=>{const p=structuredClone(x.pr);if(++reads>1)p.head.sha='f'.repeat(40);return [p];};}],
 ['PR closes during verification',x=>{let reads=0;x.ports.getPullRequests=async()=>{const p=structuredClone(x.pr);if(++reads>1)p.state='closed';return [p];};}]
])test('#5479 open PR refuses '+name,async()=>{
 const x=openSupersededFixture();mutate(x);
 const out=await observePublicSourceCompletion(x.ports);
 assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.replacementRun,undefined);
 assert.equal(out.sourceRun.runId,x.run.id);
 assert.equal(out.canExecute,false);assert.equal(out.canPublish,false);assert.equal(out.operationalWrites,0);
});


test('#6390 pending exact successor converges after one bounded re-list',async()=>{
 const x=openSupersededFixture();let reads=0,waits=0;
 x.ports.getSuccessorRuns=async()=>++reads===1?{total_count:1,workflow_runs:[{...x.replacement,status:'in_progress',conclusion:null}]}:x.listing;
 x.ports.waitForSuccessor=async(ms,reserve)=>{assert.equal(ms,15000);assert.equal(reserve,4);waits++;return true;};
 const out=await observePublicSourceCompletion(x.ports);
 assert.equal(out.state,'SUPERSEDED_UNOBSERVED');assert.equal(out.historicalEvidenceVerified,false);
 assert.equal(reads,2);assert.equal(waits,1);assert.equal(out.canExecute,false);assert.equal(out.operationalWrites,0);
});
for(const [name,mutate,stage,expectedReads] of [
 ['persistent pending',x=>({...x.replacement,status:'in_progress',conclusion:null}),'SUCCESSOR_PENDING',2],
 ['terminal failure',x=>({...x.replacement,conclusion:'failure'}),'SUCCESSOR_PENDING',2],
 ['attempt drift',x=>({...x.replacement,run_attempt:2}),'SUCCESSOR_IDENTITY',2],
 ['run drift',x=>({...x.replacement,id:x.replacement.id+1}),'SUCCESSOR_IDENTITY',2],
 ['budget denied',x=>x.replacement,'BUDGET',1]
])test('#6390 bounded successor refuses '+name,async()=>{
 const x=openSupersededFixture();let reads=0,waits=0;
 x.ports.getSuccessorRuns=async()=>({total_count:1,workflow_runs:[++reads===1?{...x.replacement,status:'queued',conclusion:null}:mutate(x)]});
 x.ports.waitForSuccessor=async()=>{waits++;return name!=='budget denied';};
 const out=await observePublicSourceCompletion(x.ports);
 assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.supersession.stage,stage);
 assert.equal(reads,expectedReads);assert.equal(waits,1);assert.equal(out.replacementRun,undefined);assert.equal(out.canExecute,false);
});
for(const [name,rows,total] of [
 ['empty',x=>[],0],
 ['truncated',x=>[x.replacement],2],
 ['multiple pending',x=>[{...x.replacement,status:'queued',conclusion:null},{...x.replacement,id:x.replacement.id+1,status:'queued',conclusion:null}],2],
 ['foreign',x=>[{...x.replacement,workflow_id:1,status:'queued',conclusion:null}],1],
 ['terminal',x=>[{...x.replacement,conclusion:'failure'}],1]
])test('#6390 no wait for '+name,async()=>{
 const x=openSupersededFixture();let waits=0;
 x.ports.getSuccessorRuns=async()=>({total_count:total,workflow_runs:rows(x)});
 x.ports.waitForSuccessor=async()=>{waits++;return true;};
 const out=await observePublicSourceCompletion(x.ports);
 assert.equal(out.state,'EVIDENCE_MISSING');assert.equal(out.supersession.stage,'SUCCESSOR_LIST');assert.equal(waits,0);
});
for(const persistent of [false,true])test('#6390 successor partial job bounded recheck persistent='+persistent,async()=>{
 const x=openSupersededFixture();let reads=0,waits=0;
 const pending=structuredClone(x.j);pending.jobs[0].steps[3].status='in_progress';pending.jobs[0].steps[3].conclusion=null;
 x.ports.getJobs=async()=>++reads===1||persistent?pending:x.j;
 x.ports.waitForSuccessor=async(ms,reserve)=>{assert.equal(ms,30000);assert.equal(reserve,2);waits++;return true;};
 const out=await observePublicSourceCompletion(x.ports);
 assert.equal(reads,2);assert.equal(waits,1);
 assert.equal(out.state,persistent?'EVIDENCE_MISSING':'SUPERSEDED_UNOBSERVED');
 if(persistent)assert.equal(out.supersession.stage,'SUCCESSOR_JOB');
 assert.equal(out.canExecute,false);assert.equal(out.canPublish,false);assert.equal(out.operationalWrites,0);
});

test('Native 8917 step is mandatory only for the new reviewed blob',async()=>{
 const e=event();
 for(const mode of ['missing','failure','duplicate']){
  const j=jobs(e),steps=j.jobs[0].steps,index=steps.findIndex(x=>x.name==='Run fixed Native 8917 evidence and private delivery regression');
  assert.ok(index>=0);
  if(mode==='missing')steps.splice(index,1);else if(mode==='failure')steps[index].conclusion='failure';else steps.push({...steps[index]});
  const out=await observePublicSourceCompletion({event:e,env:env(),getRun:async()=>e.workflow_run,...proof(e),getJobs:async()=>j});
  assert.equal(out.code,'PUBLIC_INTAKE_REGRESSION_JOB_EVIDENCE_UNVERIFIED');
 }
 const j=jobs(e);j.jobs[0].steps.pop();
 const out=await observePublicSourceCompletion({event:e,env:env(),getRun:async()=>e.workflow_run,...proof(e),getJobs:async()=>j,getWorkflow:async()=>historicalIntakeWorkflow()});
 assert.equal(out.state,'OBSERVED_ONLY');
});
