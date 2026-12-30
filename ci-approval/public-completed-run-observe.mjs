#!/usr/bin/env node
// Read-only observer of the current Public Intake focused regression workflow.
// This replaces the retired Controller Maintenance Source workflow identity.
// It never grants approval, dispatches work, or accesses self-hosted runners.
import fs from 'node:fs';
import {setTimeout as sleep} from 'node:timers/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const REPO='ansqhd5774-Choi/zgmini-pc-control',REPO_ID=1442936296;
const OWNER='ansqhd5774-Choi',OWNER_ID=327938088;
const INTAKE_WORKFLOW_ID=434245006;
const INTAKE_PATH='.github/workflows/intake-focused-regression.yml';
const INTAKE_WORKFLOW_BLOB='bbdb2fc4cf64dfb24e23a0fc53924bdb7979cdb2';
const REVIEWED_INTAKE_BLOBS=Object.freeze([INTAKE_WORKFLOW_BLOB,'26a12fa4d5541d9ef84594f9f240a20d453f7097','46e0b03f39892306e68d7ad046f9859ae997acb2','eeb9699c18ce94993eb1d407ba1444567f49dec2']);
// Current reviewed revision is also the companion source coverage identity.
// Historical observer acceptance alone does not establish current test coverage.
export const PUBLIC_INTAKE_REGRESSION=Object.freeze({
 id:INTAKE_WORKFLOW_ID,path:INTAKE_PATH,blobSha:INTAKE_WORKFLOW_BLOB
});
const REQUIRED_STEPS=Object.freeze([
 'Verify single operating PC routing and retired physical-host paths',
 'Run focused source regression',
 'Run existing Controller approval evidence regression',
 'Run maintenance preflight regression',
 'Run independent CAS install, upgrade and Controller B observer regression',
 'Create regression evidence summary',
 'Upload regression evidence summary',
 'Run Cline development capability and compatibility regression'
]);
const requiredStepsFor=blob=>blob===INTAKE_WORKFLOW_BLOB? [...REQUIRED_STEPS,'Run fixed Native 8917 evidence and private delivery regression']:REQUIRED_STEPS;
const isSha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const isId=v=>Number.isSafeInteger(v)&&v>0;
const isBranch=v=>typeof v==='string'&&v.length<=255&&/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(v)&&!v.includes('..')&&!v.includes('//');
const isPublicRepo=r=>r?.id===REPO_ID&&r.full_name===REPO&&
 r.private===false&&r.owner?.id===OWNER_ID&&r.owner.login===OWNER;
const result=(state,code,extra={})=>Object.freeze({
 schema:'ZGMINI_PUBLIC_INTAKE_REGRESSION_OBSERVATION_V1',state,code,
 sourceOnly:true,approvalVerified:false,canPublish:false,canExecute:false,
 selfHostedAuthorized:false,controllerBAuthorized:false,
 operationalWrites:0,providerCalls:0,d1Writes:0,...extra
});
const validRunIdentity=r=>isId(r?.id)&&isId(r.run_attempt)&&
 r.workflow_id===INTAKE_WORKFLOW_ID&&r.path===INTAKE_PATH&&
 r.event==='pull_request'&&isSha(r.head_sha)&&isBranch(r.head_branch)&&
 isPublicRepo(r.repository)&&r.head_repository?.id===REPO_ID&&
 r.head_repository.full_name===REPO;
const validRun=r=>validRunIdentity(r)&&r.status==='completed'&&r.conclusion==='success';

function exactIntakeJobProof(data,runId,blob){
 if(!data||data.total_count!==1||!Array.isArray(data.jobs)||data.jobs.length!==1)
  return false;
 const matches=data.jobs.filter(j=>j?.name==='regression');
 if(matches.length!==1)return false;
 const [job]=matches;
 if(!isId(job.id)||job.run_id!==runId||job.status!=='completed'||
    job.conclusion!=='success'||!Array.isArray(job.steps))return false;
 for(const name of requiredStepsFor(blob)){
  const steps=job.steps.filter(x=>x?.name===name);
  if(steps.length!==1||steps[0].status!=='completed'||steps[0].conclusion!=='success')
   return false;
 }
 return true;
}
// A partial read is not proof. Only a coherent subset of the expected
// successful inventory permits bounded additional identical reads.
function diagnoseIntakeJobRead(data,runId,blob){
 const requiredSteps=requiredStepsFor(blob);
 const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 const total=count(data?.total_count),rows=Array.isArray(data?.jobs)?data.jobs:null;
 const diagnostic={reason:'INVENTORY_INVALID',totalJobCount:total,returnedJobCount:rows?.length??null,verifiedRequiredSteps:0,requiredSteps:requiredSteps.length};
 if(!rows||total===null||total>1||rows.length>total)return diagnostic;
 if(rows.length===0)return {...diagnostic,reason:'INVENTORY_INCOMPLETE'};
 const job=rows[0];
 if(total!==1||job?.name!=='regression'||!isId(job.id)||job.run_id!==runId||job.status!=='completed'||job.conclusion!=='success'||!Array.isArray(job.steps))
  return {...diagnostic,reason:'JOB_CONTRACT_INVALID'};
 // A completed successful run can be returned before every step's
 // status/conclusion has converged. Only an exact, nonterminal step
 // with no conclusion is eligible for another read. Explicit negative
 // conclusions, duplicate steps and unknown status values stay invalid.
 let pending=null;
 const statusValues=['queued','in_progress','pending','waiting','requested','completed'];
 const conclusionValues=['success','failure','cancelled','skipped','neutral','timed_out','action_required','stale','startup_failure'];
 for(const [index,name] of requiredSteps.entries()){
  const matching=job.steps.filter(step=>step?.name===name);
  if(matching.length>1)return {...diagnostic,reason:'REQUIRED_STEP_INVALID',stepOrdinal:index+1,stepProblem:'DUPLICATE'};
  if(matching.length===0)continue;
  const step=matching[0];
  if(step.status==='completed'&&step.conclusion==='success'){
   diagnostic.verifiedRequiredSteps++;continue;
  }
  const detail={stepOrdinal:index+1,stepStatus:statusValues.includes(step.status)?step.status:null,
   stepConclusion:conclusionValues.includes(step.conclusion)?step.conclusion:null};
  if(statusValues.includes(step.status)&&(step.conclusion===null||step.conclusion===undefined)){
   pending??=detail;continue;
  }
  return {...diagnostic,reason:'REQUIRED_STEP_INVALID',...detail};
 }
 if(pending)return {...diagnostic,reason:'REQUIRED_STEP_STATUS_INCOMPLETE',...pending};
 return {...diagnostic,reason:diagnostic.verifiedRequiredSteps===requiredSteps.length?'MATCH':'REQUIRED_STEPS_INCOMPLETE'};
}
// The live 46956225641 observation still had pending step metadata after
// its first delayed recheck. Permit a final read ONLY for that condition.
// Do not extend the retry cap for missing inventories or terminal failures.
export const INTAKE_PARTIAL_RECHECK_MS=30000;
export const INTAKE_PARTIAL_MAX_READS=3;
const INTAKE_OBSERVATION_BUDGET_MS=120000;
const INTAKE_FETCH_TIMEOUT_MS=15000;
async function readIntakeJobs(getJobs,id,attempt,waitForPartialJobs,maxReads=INTAKE_PARTIAL_MAX_READS,blob){
 let jobs=await getJobs(id,attempt),reads=1,budgetExhausted=false;
 let diagnostic=diagnoseIntakeJobRead(jobs,id,blob);
 while(reads<maxReads){
  const retry=reads===1
   ?['INVENTORY_INCOMPLETE','REQUIRED_STEPS_INCOMPLETE','REQUIRED_STEP_STATUS_INCOMPLETE'].includes(diagnostic.reason)
   :diagnostic.reason==='REQUIRED_STEP_STATUS_INCOMPLETE';
  if(!retry)break;
  if(typeof waitForPartialJobs==='function'&&await waitForPartialJobs(INTAKE_PARTIAL_RECHECK_MS)===false){
   budgetExhausted=true;break;
  }
  jobs=await getJobs(id,attempt);reads++;
  diagnostic=diagnoseIntakeJobRead(jobs,id,blob);
 }
 return {jobs,diagnostic:{...diagnostic,reads,...(budgetExhausted?{recheckBudgetExhausted:true}:{})}};
}
export function exactReviewedIntakeWorkflow(file){
 if(file?.type!=='file'||file.path!==INTAKE_PATH||file.encoding!=='base64'||
    !REVIEWED_INTAKE_BLOBS.includes(file.sha)||typeof file.content!=='string'||
    file.content.length>200000)return false;
 const bytes=Buffer.from(file.content,'base64');
 if(bytes.length<1||bytes.length>120000)return false;
 const gitBlob=createHash('sha1')
  .update(Buffer.from('blob '+bytes.length)).update(Buffer.from([0]))
  .update(bytes).digest('hex');
 return gitBlob===file.sha;
}
// Historical Source-CI proof contract retained for installed Native A/Writer
// candidate evaluators. It is not a live event subscription and cannot authorize
// execution; the retired workflow identity remains historical-only.
const LEGACY_SOURCE_WORKFLOW_ID=416355595;
const LEGACY_SOURCE_PATH='.github/workflows/controller-maintenance-source-tests.yml';
const LEGACY_SOURCE_BLOB='b6507d1efbd87b44eb1752f4ec6ec43e87260776';
export const PUBLIC_SOURCE_CI=Object.freeze({
 id:LEGACY_SOURCE_WORKFLOW_ID,path:LEGACY_SOURCE_PATH,blobSha:LEGACY_SOURCE_BLOB
});
function validLegacyRun(r){
 return isId(r?.id)&&isId(r.run_attempt)&&r.workflow_id===LEGACY_SOURCE_WORKFLOW_ID&&
  r.path===LEGACY_SOURCE_PATH&&r.event==='pull_request'&&isSha(r.head_sha)&&
  r.status==='completed'&&r.conclusion==='success'&&isPublicRepo(r.repository)&&
  r.head_repository?.id===REPO_ID&&r.head_repository.full_name===REPO;
}
function exactLegacyJobs(data,runId){
 if(!data||data.total_count!==3||!Array.isArray(data.jobs)||data.jobs.length!==3)return false;
 const pub=data.jobs.filter(j=>j?.name==='public-source-only');
 const priv=data.jobs.filter(j=>j?.name==='source-only');
 const parser=data.jobs.filter(j=>j?.name==='successor-windows-powershell-parse');
 if(pub.length!==1||priv.length!==1||parser.length!==1)return false;
 const [job]=pub,[privateJob]=priv,[parserJob]=parser;
 if(!isId(job.id)||job.run_id!==runId||job.status!=='completed'||job.conclusion!=='success'||
    !Array.isArray(job.steps)||!isId(privateJob.id)||privateJob.run_id!==runId||
    privateJob.status!=='completed'||privateJob.conclusion!=='skipped'||
    !isId(parserJob.id)||parserJob.run_id!==runId||parserJob.status!=='completed'||
    parserJob.conclusion!=='success'||!Array.isArray(parserJob.steps))return false;
 for(const name of [
  'Verify exact public source-only event origin',
  'Verify public source/runner isolation and deferred B approval'
 ]){
  const steps=job.steps.filter(x=>x?.name===name);
  if(steps.length!==1||steps[0].status!=='completed'||steps[0].conclusion!=='success')return false;
 }
 const parse=parserJob.steps.filter(x=>x?.name==='Parse activated successor operator packet with Windows PowerShell 5.1');
 return parse.length===1&&parse[0].status==='completed'&&parse[0].conclusion==='success';
}
function exactLegacyWorkflow(file){
 if(file?.type!=='file'||file.path!==LEGACY_SOURCE_PATH||file.encoding!=='base64'||
    file.sha!==LEGACY_SOURCE_BLOB||typeof file.content!=='string'||file.content.length>200000)return false;
 const bytes=Buffer.from(file.content,'base64');
 if(bytes.length<1||bytes.length>120000)return false;
 const blob=createHash('sha1').update(Buffer.from('blob '+bytes.length)).update(Buffer.from([0])).update(bytes).digest('hex');
 return blob===LEGACY_SOURCE_BLOB;
}
// Compatibility for historical source previews; verifies the retired exact
// blob only and confers no live approval or dispatch authority.
export const exactReviewedWorkflowBlob=exactLegacyWorkflow;
export function inspectPublicSourceRunEvidence({run,jobs,workflow}={}){
 if(!validLegacyRun(run))return result('EVIDENCE_MISSING','PUBLIC_CI_COMPLETION_API_MISMATCH');
 if(!exactLegacyJobs(jobs,run.id))return result('EVIDENCE_MISSING','PUBLIC_CI_COMPLETION_JOB_EVIDENCE_UNVERIFIED');
 if(!exactLegacyWorkflow(workflow))return result('EVIDENCE_MISSING','PUBLIC_CI_COMPLETION_WORKFLOW_BLOB_UNVERIFIED');
 return Object.freeze({
  schema:'ZGMINI_CI_PUBLIC_SOURCE_COMPLETION_READONLY_V1',
  state:'OBSERVED_ONLY',code:'PUBLIC_CI_COMPLETION_SOURCE_OBSERVED',
  sourceOnly:true,approvalVerified:false,canPublish:false,canExecute:false,
  selfHostedAuthorized:false,controllerBAuthorized:false,operationalWrites:0,
  providerCalls:0,d1Writes:0,runId:run.id,attempt:run.run_attempt,
  headSha:run.head_sha,workflowId:LEGACY_SOURCE_WORKFLOW_ID,
  sourceJobId:jobs.jobs.find(j=>j.name==='public-source-only').id,
  reviewedWorkflowBlobSha:LEGACY_SOURCE_BLOB
 });
}
export function diagnosePullRequestBinding(run,pullRequests){
 const diagnostic={reason:'NO_MATCH',candidateCount:Array.isArray(pullRequests)?pullRequests.length:0,candidates:[]};
 if(!isBranch(run?.head_branch)||!Array.isArray(pullRequests)||!pullRequests.length)return {binding:null,diagnostic};
 if(pullRequests.length>=100){diagnostic.reason='QUERY_LIMIT';return {binding:null,diagnostic};}
 const rows=pullRequests.map(pr=>{
  const head=pr?.head,base=pr?.base;
  const snapshots=Array.isArray(run.pull_requests)?run.pull_requests.filter(x=>x?.number===pr?.number):[];
  const snap=snapshots.length===1?snapshots[0]:null;
  const snapshotMatch=Boolean(snap&&snap.head?.sha===run.head_sha&&snap.head?.ref===run.head_branch&&
   snap.head?.repo?.id===REPO_ID&&snap.base?.ref==='main'&&isSha(snap.base.sha)&&snap.base?.repo?.id===REPO_ID);
  return {pr,snap,snapshotMatch,fields:{number:isId(pr?.number)?pr.number:null,
   stateValid:['open','closed'].includes(pr?.state),headRefMatch:head?.ref===run.head_branch,
   headShaMatch:head?.sha===run.head_sha,headRepositoryMatch:head?.repo?.id===REPO_ID&&head.repo.full_name===REPO,
   baseRefMatch:base?.ref==='main',baseShaValid:isSha(base?.sha),baseRepositoryMatch:base?.repo?.id===REPO_ID&&base.repo.full_name===REPO,
   runSnapshotMatch:snapshotMatch}};
 });
 diagnostic.candidates=rows.slice(0,20).map(x=>x.fields);
 const headMatches=rows.filter(({fields:f,snapshotMatch})=>f.number!==null&&f.stateValid&&f.headRefMatch&&f.headRepositoryMatch&&(f.headShaMatch||snapshotMatch));
 const matches=headMatches.filter(({fields:f})=>f.baseRefMatch&&f.baseShaValid&&f.baseRepositoryMatch);
 if(matches.length!==1){diagnostic.reason=matches.length>1?'MULTIPLE_MATCHES':headMatches.length?'BASE_MISMATCH':'HEAD_MISMATCH';return {binding:null,diagnostic};}
 const {pr,snap,snapshotMatch}=matches[0];diagnostic.reason='MATCH';
 return {binding:{number:pr.number,headSha:run.head_sha,baseSha:snapshotMatch?snap.base.sha:pr.base.sha,headRef:pr.head.ref},diagnostic};
}
function exactPullRequestBinding(run,pullRequests){return diagnosePullRequestBinding(run,pullRequests).binding;}
function exactArtifactProof(data,run){
 if(!data||!Array.isArray(data.artifacts)||data.total_count!==data.artifacts.length)return null;
 const name='regression-evidence-'+run.id+'-'+run.run_attempt;
 const matches=data.artifacts.filter(a=>a?.name===name);
 if(matches.length!==1)return null;
 const a=matches[0],wr=a.workflow_run;
 if(!isId(a.id)||a.expired!==false||wr?.id!==run.id||wr.repository_id!==REPO_ID||
    wr.head_repository_id!==REPO_ID||wr.head_sha!==run.head_sha)return null;
 return {id:a.id,name:a.name};
}
export function inspectPublicIntakeRegressionEvidence({run,pullRequests,jobs,workflows,artifacts}={}){
 if(!validRun(run))return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_API_MISMATCH');
 const {binding,diagnostic}=diagnosePullRequestBinding(run,pullRequests);
 if(!binding)return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_PR_BINDING_UNVERIFIED',{prBinding:diagnostic});
 if(!exactIntakeJobProof(jobs,run.id,workflows?.head?.sha))return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_JOB_EVIDENCE_UNVERIFIED');
 if(!workflows||!exactReviewedIntakeWorkflow(workflows.head)||
    !exactReviewedIntakeWorkflow(workflows.base))
  return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_WORKFLOW_BLOB_UNVERIFIED');
 const artifact=exactArtifactProof(artifacts,run);
 if(!artifact)return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_ARTIFACT_UNVERIFIED');
 const job=jobs.jobs.find(j=>j.name==='regression');
 return result('OBSERVED_ONLY','PUBLIC_INTAKE_REGRESSION_OBSERVED',{
  runId:run.id,attempt:run.run_attempt,headSha:run.head_sha,baseSha:binding.baseSha,
  pullRequestNumber:binding.number,workflowId:INTAKE_WORKFLOW_ID,regressionJobId:job.id,
  reviewedWorkflowBlobSha:workflows.head.sha,reviewedBaseWorkflowBlobSha:workflows.base.sha,artifactId:artifact.id,artifactName:artifact.name
 });
}
// A merged PR can have a completed older run without an immutable PR
// snapshot. Do not invent its historical base or report it as observed.
// This optional disposition is read-only and requires independently verified
// replacement evidence; every uncertainty preserves the original failure.
async function supersededObservation({run,pullRequests,associated,getPullRequests,getCompare,getSuccessorRuns,getRun,getJobs,getWorkflow,getArtifacts,waitForSuccessor}){
 let stage='ELIGIBILITY';
 const fail=()=>({diagnostic:{stage}});
 try{
  if(!Array.isArray(run.pull_requests)||run.pull_requests.length!==0||
     !Array.isArray(pullRequests)||pullRequests.length!==1||
     !Array.isArray(associated)||associated.length!==1||
     typeof getCompare!=='function'||typeof getSuccessorRuns!=='function')return fail();
  stage='PR_BINDING';
  const [pr]=pullRequests,[other]=associated;
  const eligibleLifecycle=p=> (p?.state==='open'&&p.merged_at==null)||
   (p?.state==='closed'&&typeof p.merged_at==='string'&&Number.isFinite(Date.parse(p.merged_at))&&isSha(p.merge_commit_sha));
  const eligible=p=>isId(p?.number)&&eligibleLifecycle(p)&&
   p.head?.ref===run.head_branch&&isSha(p.head.sha)&&p.head.sha!==run.head_sha&&
   p.head.repo?.id===REPO_ID&&p.head.repo.full_name===REPO&&
   p.base?.ref==='main'&&isSha(p.base.sha)&&p.base.repo?.id===REPO_ID&&p.base.repo.full_name===REPO;
  const sameBinding=(a,b)=>eligible(a)&&eligible(b)&&a.number===b.number&&
   a.state===b.state&&a.head.sha===b.head.sha&&a.base.sha===b.base.sha&&
   a.merged_at===b.merged_at&&a.merge_commit_sha===b.merge_commit_sha;
  if(!sameBinding(pr,other))return fail();
  const head=pr.head.sha,old=run.head_sha;
  stage='ANCESTRY';
  const ancestry=await getCompare(old,head);
  if(ancestry?.status!=='ahead'||ancestry.base_commit?.sha!==old||
     ancestry.merge_base_commit?.sha!==old||ancestry.behind_by!==0||
     !Number.isSafeInteger(ancestry.total_commits)||ancestry.total_commits<1||
     ancestry.total_commits>100||ancestry.ahead_by!==ancestry.total_commits||
     !Array.isArray(ancestry.commits)||ancestry.commits.length!==ancestry.total_commits||
     ancestry.commits.at(-1)?.sha!==head)return fail();
  stage='SUCCESSOR_LIST';
  const completeListing=x=>Array.isArray(x?.workflow_runs)&&x.total_count===x.workflow_runs.length&&x.total_count<100;
  const oldTime=Date.parse(run.created_at);
  if(!Number.isFinite(oldTime))return fail();
  const scoped=x=>validRunIdentity(x)&&x.head_sha===head&&x.head_branch===run.head_branch&&
   x.id!==run.id&&Date.parse(x.created_at)>oldTime;
  const select=x=>x.workflow_runs.filter(y=>scoped(y)&&validRun(y))
   .sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id)[0];
  const listing=await getSuccessorRuns(head);
  if(!completeListing(listing))return fail();
  let chosen=select(listing);
  if(!chosen){
   const pending=listing.workflow_runs.filter(x=>scoped(x)&&
    ['queued','in_progress','pending','requested','waiting'].includes(x.status)&&x.conclusion===null);
   if(pending.length!==1||typeof waitForSuccessor!=='function')return fail();
   stage='SUCCESSOR_PENDING';
   if(await waitForSuccessor(15000,4)!==true){stage='BUDGET';return fail();}
   stage='SUCCESSOR_LIST';
   const next=await getSuccessorRuns(head);
   if(!completeListing(next))return fail();
   chosen=select(next);
   stage='SUCCESSOR_PENDING';
   if(!chosen)return fail();
   stage='SUCCESSOR_IDENTITY';
   if(chosen.id!==pending[0].id||chosen.run_attempt!==pending[0].run_attempt||
      chosen.created_at!==pending[0].created_at)return fail();
  }
  stage='SUCCESSOR_IDENTITY';
  const replacement=await getRun(chosen.id);
  if(!validRun(replacement)||replacement.id!==chosen.id||
     replacement.run_attempt!==chosen.run_attempt||replacement.head_sha!==head||
     replacement.head_branch!==run.head_branch||replacement.created_at!==chosen.created_at)return fail();
  stage='SUCCESSOR_BINDING';
  const binding=exactPullRequestBinding(replacement,[pr]);
  if(!binding||binding.number!==pr.number)return fail();
  stage='API_READ';
  const headWorkflow=await getWorkflow(INTAKE_PATH,binding.headSha);
  const [jobRead,baseWorkflow,artifacts]=await Promise.all([
   readIntakeJobs(getJobs,replacement.id,replacement.run_attempt,async ms=>typeof waitForSuccessor==='function'&&await waitForSuccessor(ms,2)===true,2,headWorkflow?.sha),
   getWorkflow(INTAKE_PATH,binding.baseSha),getArtifacts(replacement.id)
  ]);
  const proof=inspectPublicIntakeRegressionEvidence({run:replacement,pullRequests:[pr],jobs:jobRead.jobs,
   workflows:{head:headWorkflow,base:baseWorkflow},artifacts});
  if(proof.state!=='OBSERVED_ONLY'){
   stage=jobRead.diagnostic.recheckBudgetExhausted?'BUDGET':
    ({PUBLIC_INTAKE_REGRESSION_JOB_EVIDENCE_UNVERIFIED:'SUCCESSOR_JOB',
      PUBLIC_INTAKE_REGRESSION_WORKFLOW_BLOB_UNVERIFIED:'SUCCESSOR_WORKFLOW',
      PUBLIC_INTAKE_REGRESSION_ARTIFACT_UNVERIFIED:'SUCCESSOR_ARTIFACT'}[proof.code]??'SUCCESSOR_BINDING');
   return fail();
  }
  // An open PR can advance while the successor proof is being read. Recheck
  // its binding once; never treat this advisory disposition as authority.
  if(pr.state==='open'){
   stage='PR_RECHECK';
   const latest=await getPullRequests(run.head_branch);
   if(!Array.isArray(latest)||latest.length!==1||!sameBinding(pr,latest[0]))return fail();
  }
  return {proof:{pullRequestNumber:pr.number,historicalEvidenceVerified:false,replacementPrState:pr.state,
   replacementRun:{runId:proof.runId,attempt:proof.attempt,headSha:proof.headSha,
    regressionJobId:proof.regressionJobId,artifactId:proof.artifactId}}};
 }catch{stage='API_READ';return fail();}
}
export async function observePublicSourceCompletion({event,env,getRun,getPullRequests,getAssociatedPullRequests,getJobs,getWorkflow,getArtifacts,getCompare,getSuccessorRuns,waitForPartialJobs,waitForSuccessor}={}){
 if(env?.GITHUB_EVENT_NAME!=='workflow_run'||
    env.GITHUB_REPOSITORY!==REPO||env.GITHUB_REF!=='refs/heads/main'||
    env.RUNNER_ENVIRONMENT!=='github-hosted'||!isSha(env.GITHUB_SHA)||
    event?.action!=='completed'||!isPublicRepo(event.repository)||
    !validRun(event.workflow_run))
  return result('IGNORED','PUBLIC_INTAKE_REGRESSION_EVENT_NOT_ELIGIBLE');
 if(typeof getRun!=='function'||typeof getPullRequests!=='function'||typeof getJobs!=='function'||typeof getWorkflow!=='function'||typeof getArtifacts!=='function')
  return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_READ_PORT_MISSING');
 const expected=event.workflow_run;
 // Only expose source identifiers after independent authenticated API readback.
 // They locate evidence; they never constitute successful observation or authority.
 let sourceIdentity={};
 try{
  const run=await getRun(expected.id);
  if(!validRun(run)||run.id!==expected.id||
     run.run_attempt!==expected.run_attempt||run.head_sha!==expected.head_sha||
     run.head_branch!==expected.head_branch)
   return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_API_MISMATCH');
  sourceIdentity={sourceRun:{runId:run.id,attempt:run.run_attempt,headSha:run.head_sha,workflowId:run.workflow_id}};
  let pullRequests=await getPullRequests(run.head_branch);
  let inspected=diagnosePullRequestBinding(run,pullRequests);
  let associated;
  if(!inspected.binding&&['NO_MATCH','HEAD_MISMATCH'].includes(inspected.diagnostic.reason)&&typeof getAssociatedPullRequests==='function'){
   associated=await getAssociatedPullRequests(run.head_sha);
   const extra=diagnosePullRequestBinding(run,associated);
   if(extra.binding){pullRequests=associated;inspected=extra;}
   else inspected.diagnostic.commitAssociation={reason:extra.diagnostic.reason,candidateCount:extra.diagnostic.candidateCount};
  }
  const binding=inspected.binding;
  if(!binding){
   const diagnostic=inspected.diagnostic;
   if(diagnostic.reason==='HEAD_MISMATCH'&&diagnostic.commitAssociation?.reason==='HEAD_MISMATCH'){
    const superseded=await supersededObservation({run,pullRequests,associated,getPullRequests,getCompare,getSuccessorRuns,
     getRun,getJobs,getWorkflow,getArtifacts,waitForSuccessor});
    if(superseded.proof)return result('SUPERSEDED_UNOBSERVED','PUBLIC_INTAKE_REGRESSION_SUPERSEDED_UNOBSERVED',
     {...sourceIdentity,prBinding:diagnostic,...superseded.proof});
    return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_PR_BINDING_UNVERIFIED',{...sourceIdentity,prBinding:diagnostic,supersession:superseded.diagnostic});
   }
   return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_PR_BINDING_UNVERIFIED',{...sourceIdentity,prBinding:diagnostic});
  }
  const headWorkflow=await getWorkflow(INTAKE_PATH,binding.headSha);
  const [jobRead,baseWorkflow,artifacts]=await Promise.all([
   readIntakeJobs(getJobs,run.id,run.run_attempt,waitForPartialJobs,INTAKE_PARTIAL_MAX_READS,headWorkflow?.sha),
   getWorkflow(INTAKE_PATH,binding.baseSha),getArtifacts(run.id)
  ]);
  const observation=inspectPublicIntakeRegressionEvidence({run,pullRequests,jobs:jobRead.jobs,
   workflows:{head:headWorkflow,base:baseWorkflow},artifacts});
  return observation.state==='EVIDENCE_MISSING'
   ?Object.freeze({...observation,...sourceIdentity,...(observation.code==='PUBLIC_INTAKE_REGRESSION_JOB_EVIDENCE_UNVERIFIED'?{jobEvidence:jobRead.diagnostic}:{})}):observation;
 }catch{return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_API_READ_FAILED',sourceIdentity);}
}
export async function runPublicSourceCompletion(env=process.env){
 const deadline=performance.now()+INTAKE_OBSERVATION_BUDGET_MS;
 let event;
 try{
  const loc=env.GITHUB_EVENT_PATH;
  if(typeof loc!=='string'||!loc)throw Error('NO_EVENT');
  const stat=fs.lstatSync(loc);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size<2||stat.size>1_000_000)
   throw Error('EVENT_FORMAT');
  event=JSON.parse(fs.readFileSync(loc,'utf8'));
 }catch{return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_EVENT_FILE_UNAVAILABLE');}
 const token=env.GITHUB_TOKEN;
 if(typeof token!=='string'||!token||token.length>2048)
  return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_READ_TOKEN_UNAVAILABLE');
 const fetchJson=async route=>{
  const remaining=Math.floor(deadline-performance.now());
  if(remaining<=0)throw Error('OBSERVATION_BUDGET');
  const reply=await fetch('https://api.github.com/repos/'+REPO+'/'+route,{
   method:'GET',signal:AbortSignal.timeout(Math.min(INTAKE_FETCH_TIMEOUT_MS,remaining)),
   headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,
    'X-GitHub-Api-Version':'2022-11-28'}});
  if(!reply.ok)throw Error('GITHUB_READ_FAILED');
  const body=await reply.text();
  if(body.length>400000)throw Error('GITHUB_READ_SIZE');
  return JSON.parse(body);
 };
 return observePublicSourceCompletion({event,env,
  waitForSuccessor:async(ms,reserve)=>{
   if(performance.now()+ms+reserve*INTAKE_FETCH_TIMEOUT_MS>deadline)return false;
   await sleep(ms);
   return performance.now()+reserve*INTAKE_FETCH_TIMEOUT_MS<=deadline;
  },
  waitForPartialJobs:async ms=>{
   if(performance.now()+ms+INTAKE_FETCH_TIMEOUT_MS>deadline)return false;
   await sleep(ms);return true;
  },
  getRun:async id=>{
   if(!isId(id))throw Error('RUN_ID_DENIED');
   return fetchJson('actions/runs/'+id);
  },
  getPullRequests:async branch=>{
   if(!isBranch(branch))throw Error('PULL_REQUEST_BRANCH_DENIED');
   return fetchJson('pulls?head='+encodeURIComponent(OWNER+':'+branch)+'&state=all&per_page=100');
  },
  getJobs:async(id,attempt)=>{
   if(!isId(id)||!isId(attempt))throw Error('JOB_LOOKUP_ID_DENIED');
   return fetchJson('actions/runs/'+id+'/attempts/'+attempt+'/jobs?per_page=100');
  },
  getWorkflow:async(path,revision)=>{
   if(path!==INTAKE_PATH||!isSha(revision))throw Error('WORKFLOW_LOOKUP_DENIED');
   return fetchJson('contents/'+path+'?ref='+revision);
  },
  getAssociatedPullRequests:async revision=>{
   if(!isSha(revision))throw Error('COMMIT_LOOKUP_DENIED');
   return fetchJson('commits/'+revision+'/pulls?per_page=100');
  },
  getCompare:async(old,head)=>{
   if(!isSha(old)||!isSha(head)||old===head)throw Error('COMPARE_LOOKUP_DENIED');
   return fetchJson('compare/'+old+'...'+head+'?per_page=100');
  },
  getSuccessorRuns:async head=>{
   if(!isSha(head))throw Error('SUCCESSOR_LOOKUP_DENIED');
   return fetchJson('actions/runs?head_sha='+head+'&event=pull_request&per_page=100');
  },
  getArtifacts:async id=>{
   if(!isId(id))throw Error('ARTIFACT_LOOKUP_ID_DENIED');
   return fetchJson('actions/runs/'+id+'/artifacts?per_page=100');
  }
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const outcome=await runPublicSourceCompletion();
 process.stdout.write(JSON.stringify(outcome)+'\n');
 if(!['OBSERVED_ONLY','SUPERSEDED_UNOBSERVED'].includes(outcome.state))process.exitCode=1;
}
