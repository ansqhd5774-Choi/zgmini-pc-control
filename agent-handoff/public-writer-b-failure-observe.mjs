const REPO='ansqhd5774-Choi/zgmini-pc-control', RID=1442936296, OWNER=327938088;
const PATH='.github/workflows/pc-writer-b-source-once.yml', NAME='ZGMINI Approved Writer B Source Overlay Once';
const repo=r=>r?.id===RID&&r.full_name===REPO&&r.private===false&&r.owner?.id===OWNER;
const outcome=state=>({state,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0});
export async function observePublicWriterB({event,env,getWorkflow,getRun,getJobs}={}){
 const r=event?.workflow_run;
 if(event?.action!=='completed'||!repo(event.repository)||!repo(r?.repository)||
 env?.GITHUB_REPOSITORY!==REPO||env.GITHUB_EVENT_NAME!=='workflow_run'||env.GITHUB_REF!=='refs/heads/main'||env.RUNNER_ENVIRONMENT!=='github-hosted'||
 r.name!==NAME||r.path!==PATH||r.event!=='issues'||r.status!=='completed'||r.run_attempt!==1||
 r.actor?.id!==OWNER||r.head_repository?.id!==RID||r.head_branch!=='main'||!(/^[a-f0-9]{40}$/).test(r.head_sha??'')||
 !Number.isSafeInteger(r.id)||r.id<1||!Number.isSafeInteger(r.workflow_id)||r.workflow_id<1)return outcome('EVIDENCE_UNVERIFIED');
 try{
 const w=await getWorkflow(PATH);
 if(w?.id!==r.workflow_id||w.path!==PATH||w.name!==NAME||w.state!=='active')return outcome('EVIDENCE_UNVERIFIED');
 const a=await getRun(r.id,1);
 if(!repo(a?.repository)||a.actor?.id!==OWNER||a.head_repository?.id!==RID||
 ['id','workflow_id','path','name','event','status','conclusion','run_attempt','head_sha','head_branch'].some(k=>a[k]!==r[k]))return outcome('EVIDENCE_UNVERIFIED');
 const jobs=await getJobs(r.id,1);
 if(!Array.isArray(jobs)||jobs.length!==1||jobs[0]?.name!=='writer-source-approved-b')return outcome('EVIDENCE_UNVERIFIED');
 const j=jobs[0];
 if(j.conclusion==='skipped')return outcome('SOURCE_JOB_SKIPPED');
 const steps=j.steps?.filter(s=>s.name==='Create-only sanitized result and originating Issue comment');
 if(steps?.length!==1)return outcome('EVIDENCE_UNVERIFIED');
 if(steps[0].conclusion==='skipped')return outcome('REPORTER_SKIPPED_UNVERIFIED');
 if(!['success','failure','cancelled'].includes(steps[0].conclusion))return outcome('EVIDENCE_UNVERIFIED');
 return outcome('RECEIPT_VERIFICATION_REQUIRED');
 }catch{return outcome('EVIDENCE_UNVERIFIED');}
}
