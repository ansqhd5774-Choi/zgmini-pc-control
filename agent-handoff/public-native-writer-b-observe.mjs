const REPO='ansqhd5774-Choi/zgmini-pc-control',RID=1442936296,OWNER=327938088,BOT=41898282;
const PATH='.github/workflows/ci-approved-writer-b-once.yml',NAME='ZGMINI CI Native Writer B Receiver Admission';
const exactRepo=r=>r?.id===RID&&r.full_name===REPO&&r.private===false&&r.owner?.id===OWNER;
const denied=()=>({state:'EVIDENCE_UNVERIFIED',incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0});
export async function observePublicNativeWriterB({event,env,getWorkflow,getRun,getJobs}={}){
 const r=event?.workflow_run;
 if(event?.action!=='completed'||!exactRepo(event.repository)||!exactRepo(r?.repository)||
 env?.GITHUB_REPOSITORY!==REPO||env.GITHUB_EVENT_NAME!=='workflow_run'||
 env.GITHUB_REF!=='refs/heads/main'||env.ZGMINI_OBSERVER_RUNNER_ENV!=='github-hosted'||
 r.name!==NAME||r.path!==PATH||r.event!=='workflow_dispatch'||r.status!=='completed'||
 r.run_attempt!==1||r.actor?.id!==BOT||r.actor?.login!=='github-actions[bot]'||
 r.head_repository?.id!==RID||r.head_branch!=='main'||!/^[a-f0-9]{40}$/.test(r.head_sha??'')||
 !Number.isSafeInteger(r.id)||r.id<1||!Number.isSafeInteger(r.workflow_id)||r.workflow_id<1||
 typeof getWorkflow!=='function'||typeof getRun!=='function'||typeof getJobs!=='function')return denied();
 try{
  const w=await getWorkflow(PATH);
  if(w?.id!==r.workflow_id||w.path!==PATH||w.name!==NAME||w.state!=='active')return denied();
  const a=await getRun(r.id,1);
  if(!exactRepo(a?.repository)||a.actor?.id!==BOT||a.actor?.login!=='github-actions[bot]'||
   ['id','workflow_id','path','name','event','status','conclusion','run_attempt','head_sha','head_branch'].some(k=>a[k]!==r[k]))return denied();
  const jobs=await getJobs(r.id,1);
  if(!Array.isArray(jobs)||jobs.length!==1||jobs[0]?.name!=='verify-native-receiver')return denied();
  const job=jobs[0];
  if(!['success','failure','cancelled','skipped'].includes(job.conclusion))return denied();
  return {state:job.conclusion==='skipped'?'RECEIVER_JOB_SKIPPED':'RUN_OBSERVED_ONLY',runId:r.id,attempt:1,jobConclusion:job.conclusion,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0};
 }catch{return denied();}
}
