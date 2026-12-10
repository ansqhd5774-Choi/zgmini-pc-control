const REPO='ansqhd5774-Choi/zgmini-pc-control';
const repoId=1442936296, ownerId=327938088, ownerLogin='ansqhd5774-Choi';
const WORKFLOW_NAME='ZGMINI PC Job';
const exactRunName=r=>{
 if(r?.name===WORKFLOW_NAME)return true;
 if(typeof r?.name!=='string'||r.name!==r.display_title)return false;
 const match=/^ZGMINI PC Job issue #([1-9][0-9]*)$/.exec(r.name);
 return match!==null&&Number.isSafeInteger(Number(match[1]));
};
// Preserve exact legacy three-job observations and admit only the named fourth
// reporting job introduced by the missing-label notice. No arbitrary expansion.
export const JOBS=Object.freeze(['approved-pc-job','public-approved-a','public-readonly-intake']);
export const NOTICE_JOB='owner-missing-label-notice';
export const KNOWN_JOBS=Object.freeze([...JOBS,NOTICE_JOB]);
export function exactJobInventory(jobs){
 if(!Array.isArray(jobs))return false;
 const expected=jobs.length===JOBS.length?JOBS:jobs.length===KNOWN_JOBS.length?KNOWN_JOBS:null;
 return expected!==null&&new Set(jobs.map(j=>j?.name)).size===expected.length&&
  expected.every(name=>jobs.some(j=>j?.name===name&&j.status==='completed'&&['success','failure','cancelled','skipped'].includes(j.conclusion)));
}
const exactRepo=r=>r?.id===repoId&&r.full_name===REPO&&r.private===false&&r.owner?.id===ownerId&&r.owner?.login===ownerLogin;
const failureStages=new Set(['EVENT_VALIDATION','WORKFLOW_LOOKUP','WORKFLOW_IDENTITY','RUN_LOOKUP','RUN_IDENTITY','JOB_LOOKUP','JOB_CONTRACT','READ_PORT_SETUP','EVENT_READ']);
const failureCodes=new Set(['API_AUTHENTICATION_FAILED','API_ACCESS_DENIED','API_RESOURCE_NOT_FOUND','API_RATE_LIMITED','API_READ_UNAVAILABLE','READ_DEADLINE_EXCEEDED','READ_PORT_UNAVAILABLE','JOBS_INCOMPLETE']);
export const denied=(stage,error)=>({state:'EVIDENCE_UNVERIFIED',failureStage:failureStages.has(stage)?stage:'UNKNOWN',failureCode:failureCodes.has(error?.message)?error.message:'EVIDENCE_UNVERIFIED',pcOperationalWrites:0,automaticPcRetries:0,incidentAuthorized:false});
export async function observePcFailure({event,env,getRun,getWorkflow,getJobs,getIssue}={}){
 const r=event?.workflow_run;
 if(event?.action!=='completed'||!exactRepo(event.repository)||
 env?.GITHUB_REPOSITORY!==REPO||env.GITHUB_EVENT_NAME!=='workflow_run'||
 env.GITHUB_REF!=='refs/heads/main'||env.ZGMINI_OBSERVER_RUNNER_ENV!=='github-hosted'||
 !Number.isSafeInteger(r?.id)||r.id<=0||!Number.isSafeInteger(r.run_attempt)||r.run_attempt!==1||
 !exactRunName(r)||r.path!=='.github/workflows/pc-job.yml'||
 r.event!=='issues'||r.status!=='completed'||r.head_branch!=='main'||
 r.actor?.id!==ownerId||r.actor?.login!==ownerLogin||
 !exactRepo(r.head_repository)||r.head_repository?.id!==repoId||!exactRepo(r.repository)||
 !/^[a-f0-9]{40}$/.test(r.head_sha??'')||typeof getRun!=='function'||
 typeof getWorkflow!=='function'||typeof getJobs!=='function'||
 !Number.isSafeInteger(r.workflow_id)||r.workflow_id<1)return denied('EVENT_VALIDATION');
 let stage='WORKFLOW_LOOKUP',runIdentityVerified=false;
 try{
  const w=await getWorkflow('.github/workflows/pc-job.yml');
  stage='WORKFLOW_IDENTITY';
  const workflowIdentityMismatch=[];
  if(w?.id!==r.workflow_id)workflowIdentityMismatch.push('ID');
  if(w?.path!==r.path)workflowIdentityMismatch.push('PATH');
  if(w?.name!==WORKFLOW_NAME)workflowIdentityMismatch.push('NAME');
  if(w?.state!=='active')workflowIdentityMismatch.push('STATE');
  if(workflowIdentityMismatch.length)return {...denied(stage),workflowIdentityMismatch};
  stage='RUN_LOOKUP';
  const a=await getRun(r.id,1);
  stage='RUN_IDENTITY';
  if(!exactRepo(a?.repository)||!exactRepo(a.head_repository)||
   a.actor?.id!==ownerId||a.actor?.login!==ownerLogin||a.head_branch!=='main'||
   !exactRunName(a)||(a.name!==r.name&&a.display_title!==r.display_title)||
   (a.name!==WORKFLOW_NAME||r.name!==WORKFLOW_NAME)&&a.display_title!==r.display_title||
   ['id','run_attempt','workflow_id','path','event','status','conclusion','head_sha','head_branch'].some(k=>a[k]!==r[k]))return denied(stage);
  runIdentityVerified=true;
  stage='JOB_LOOKUP';
  const jobs=await getJobs(r.id,1);
  stage='JOB_CONTRACT';
  if(!exactJobInventory(jobs))return {...denied(stage),runId:r.id,attempt:1};
  const outcomes=Object.fromEntries(jobs.map(j=>[j.name,j.conclusion]));
  const noticeInactive=outcomes[NOTICE_JOB]===undefined||outcomes[NOTICE_JOB]==='skipped';
  let state='SOURCE_JOB_MIXED_OUTCOME';
  if(jobs.every(j=>j.conclusion==='skipped'))state='SOURCE_JOBS_ALL_SKIPPED';
  else if(outcomes['public-readonly-intake']==='success'&&outcomes['public-approved-a']==='skipped'&&outcomes['approved-pc-job']==='skipped')state='PUBLIC_READONLY_ONLY';
  else if(outcomes['public-approved-a']==='success')state='PUBLIC_A_JOB_RAN';
  else if(jobs.some(j=>['failure','cancelled'].includes(j.conclusion)))state='SOURCE_JOB_FAILURE_OR_CANCELLED';
  const publicJob=jobs.find(j=>j.name==='public-approved-a');
  const guardSteps=Array.isArray(publicJob.steps)?publicJob.steps.filter(s=>s?.name==='Verify pinned installed Public A Controller before all host actions'):[];
  const guardBlocked=noticeInactive&&publicJob.conclusion==='failure'&&guardSteps.length===1&&guardSteps[0].status==='completed'&&guardSteps[0].conclusion==='failure';
  const intakeBlocked=noticeInactive&&outcomes['public-readonly-intake']==='failure'&&outcomes['public-approved-a']==='skipped'&&outcomes['approved-pc-job']==='skipped';
  if(guardBlocked)state='PUBLIC_A_CONTROLLER_GUARD_FAILED';
  else if(intakeBlocked)state='PUBLIC_READONLY_INTAKE_FAILED';
  // GitHub-generated run title is a correlation hint, not write authorization.
  const titleMatch=typeof r.display_title==='string'&&r.display_title===a.display_title
    ? /^ZGMINI PC Job issue #([1-9][0-9]*)$/.exec(r.display_title):null;
  const candidate=titleMatch?Number(titleMatch[1]):null;
  const sourceIssueCandidate=Number.isSafeInteger(candidate)&&candidate>0?candidate:null;
  let sourceIssueVerified=false,intakeReason=null;
  if((guardBlocked||intakeBlocked)&&sourceIssueCandidate!==null&&typeof getIssue==='function'){
   try{
    const issue=await getIssue(sourceIssueCandidate);
    if(intakeBlocked)intakeReason=issue?.title!=='pc-job'&&!/^PC Update pc-[a-z0-9][a-z0-9-]{7,75} postcheck$/.test(issue?.title??'')?'TITLE_MISMATCH':'CONTRACT_CHECK_FAILED';
    sourceIssueVerified=issue?.number===sourceIssueCandidate&&
      issue.repository_url==='https://api.github.com/repos/'+REPO&&
      issue.user?.id===ownerId&&issue.user?.login===ownerLogin&&
      !issue.pull_request&&
      (intakeBlocked||issue.title==='pc-job'||(typeof issue.title==='string'&&issue.title.startsWith('PC Update pc-')&&issue.title.endsWith(' postcheck')))&&
      Array.isArray(issue.labels)&&issue.labels.some(l=>l?.name==='pc-job')&&
      Number.isFinite(Date.parse(issue.created_at))&&Number.isFinite(Date.parse(a.created_at))&&
      Date.parse(issue.created_at)<=Date.parse(a.created_at);
   }catch{}
  }
  return {state,...(intakeReason?{intakeReason}:{}),sourceIssueCandidate,sourceIssueVerified,runId:r.id,attempt:1,jobOutcomes:outcomes,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0};
 }catch(error){
  const result=denied(stage,error);
  if(!runIdentityVerified)return result;
  const identity={runId:r.id,attempt:1};
  if(stage!=='JOB_LOOKUP'||result.failureCode!=='JOBS_INCOMPLETE')return {...result,...identity};
  const count=value=>Number.isSafeInteger(value)&&value>=0?value:null;
  return {...result,...identity,totalJobCount:count(error.totalJobCount),returnedJobCount:count(error.returnedJobCount),jobLookupReads:[1,2].includes(error.jobLookupReads)?error.jobLookupReads:null};
 }
}

// Public summaries are observations, never sufficient incident evidence.
export function classifyPublicPcSummary(report,{runId,attempt,seat}={}){
 const base={incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0};
 if(!Number.isSafeInteger(runId)||runId<1||!Number.isSafeInteger(attempt)||attempt<1||
 !Number.isSafeInteger(seat)||seat<1||seat>6||
 report?.schema!=='ZGMINI_PC_RESULT_V1'||report.jobId!==`run-${runId}-${attempt}-seat-${seat}`||
 report.seat!==seat||report.reportTransfer?.status!=='SUMMARY_ONLY'||
 report.reportTransfer?.code!=='PUBLIC_REPOSITORY_REDACTED'||
 report.code!=='PUBLIC_RESULT_CODE_REDACTED'||
 !['PASS','FAIL','RUNTIME_FAILED','BLOCKED','STATE_UNKNOWN'].includes(report.status))
 return {...base,state:'EVIDENCE_UNVERIFIED'};
 return {...base,state:'PUBLIC_SUMMARY_ONLY',requiresFullEvidence:true};
}

// Observation only: never substitute this marker for a PC execution receipt.
export function planGuardObservation(report,comments){
 const n=report?.sourceIssueCandidate,id=report?.runId;
 if(!['PUBLIC_A_CONTROLLER_GUARD_FAILED','PUBLIC_READONLY_INTAKE_FAILED'].includes(report?.state)||report.sourceIssueVerified!==true||
 !Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(id)||id<1||report.attempt!==1||
 !Array.isArray(comments)||comments.length>=800)return {state:'OBSERVATION_UNVERIFIED'};
 const marker='<!-- '+(report.state==='PUBLIC_READONLY_INTAKE_FAILED'?'zgmini-pc-intake-observation:':'zgmini-pc-guard-observation:')+id+':1 -->';
 const matches=comments.filter(c=>typeof c?.body==='string'&&c.body.split('\n')[0]===marker);
 if(matches.length)return {state:matches.length===1&&matches[0].user?.login==='github-actions[bot]'?'OBSERVATION_PRESENT':'OBSERVATION_CONFLICT'};
 return {state:'OBSERVATION_CANDIDATE',issueNumber:n,marker,writeAuthorized:false};
}
