const REPO='ansqhd5774-Choi/zgmini-pc-control';
const repoId=1442936296, ownerId=327938088;
const exactRepo=r=>r?.id===repoId&&r.full_name===REPO&&r.private===false&&r.owner?.id===ownerId;
const denied=()=>({state:'EVIDENCE_UNVERIFIED',pcOperationalWrites:0,automaticPcRetries:0});
export async function observePcFailure({event,env,getRun}={}){
 const r=event?.workflow_run;
 if(event?.action!=='completed'||!exactRepo(event.repository)||
 env?.GITHUB_REPOSITORY!==REPO||env.GITHUB_EVENT_NAME!=='workflow_run'||
 env.GITHUB_REF!=='refs/heads/main'||env.RUNNER_ENVIRONMENT!=='github-hosted'||
 !Number.isSafeInteger(r?.id)||r.id<=0||!Number.isSafeInteger(r.run_attempt)||r.run_attempt<1||
 r.name!=='ZGMINI PC Job'||r.path!=='.github/workflows/pc-job.yml'||
 r.event!=='issues'||r.status!=='completed'||r.actor?.id!==ownerId||
 r.head_repository?.id!==repoId||!exactRepo(r.repository)||
 !/^[a-f0-9]{40}$/.test(r.head_sha??'')||typeof getRun!=='function')return denied();
 try{
 const a=await getRun(r.id,r.run_attempt);
 if(!exactRepo(a?.repository)||a.head_repository?.id!==repoId||a.actor?.id!==ownerId||
 ['id','run_attempt','workflow_id','name','path','event','status','conclusion','head_sha'].some(k=>a[k]!==r[k]))return denied();
 return {state:'RUN_OBSERVED_ONLY',runId:r.id,attempt:r.run_attempt,pcOperationalWrites:0,automaticPcRetries:0};
 }catch{return denied();}
}
