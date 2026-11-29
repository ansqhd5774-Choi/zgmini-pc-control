const REPO='ansqhd5774-Choi/zgmini-pc-control';
const repoId=1442936296, ownerId=327938088;
const exactRepo=r=>r?.id===repoId&&r.full_name===REPO&&r.private===false&&r.owner?.id===ownerId;
const denied=()=>({state:'EVIDENCE_UNVERIFIED',pcOperationalWrites:0,automaticPcRetries:0});
export async function observePcFailure({event,env,getRun,getWorkflow}={}){
 const r=event?.workflow_run;
 if(event?.action!=='completed'||!exactRepo(event.repository)||
 env?.GITHUB_REPOSITORY!==REPO||env.GITHUB_EVENT_NAME!=='workflow_run'||
 env.GITHUB_REF!=='refs/heads/main'||env.ZGMINI_OBSERVER_RUNNER_ENV!=='github-hosted'||
 !Number.isSafeInteger(r?.id)||r.id<=0||!Number.isSafeInteger(r.run_attempt)||r.run_attempt<1||
 r.name!=='ZGMINI PC Job'||r.path!=='.github/workflows/pc-job.yml'||
 r.event!=='issues'||r.status!=='completed'||r.actor?.id!==ownerId||
 r.head_repository?.id!==repoId||!exactRepo(r.repository)||
 !/^[a-f0-9]{40}$/.test(r.head_sha??'')||typeof getRun!=='function'||typeof getWorkflow!=='function'||!Number.isSafeInteger(r.workflow_id)||r.workflow_id<1)return denied();
 try{
 const w=await getWorkflow('.github/workflows/pc-job.yml');
 if(w?.id!==r.workflow_id||w.path!==r.path||w.name!==r.name||w.state!=='active')return denied();
 const a=await getRun(r.id,r.run_attempt);
 if(!exactRepo(a?.repository)||a.head_repository?.id!==repoId||a.actor?.id!==ownerId||
 ['id','run_attempt','workflow_id','name','path','event','status','conclusion','head_sha'].some(k=>a[k]!==r[k]))return denied();
 return {state:'RUN_OBSERVED_ONLY',runId:r.id,attempt:r.run_attempt,pcOperationalWrites:0,automaticPcRetries:0};
 }catch{return denied();}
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
