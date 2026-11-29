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

 // Receipt shape alone is not authenticated provenance or installation proof.
export function classifyWriterBReceipt({comments,runId,issueNumber,botId}={}){
 if(!Number.isSafeInteger(runId)||runId<1||!Number.isSafeInteger(issueNumber)||issueNumber<1||
 !Number.isSafeInteger(botId)||botId<1||!Array.isArray(comments)||comments.length>500)return outcome('EVIDENCE_UNVERIFIED');
 const origin='https://api.github.com/repos/'+REPO+'/issues/'+issueNumber;
 const rejection='<!-- zgmini-writer-b-request-rejected:'+runId+' -->\nWriter B request: **REJECTED_BEFORE_PC** (WRITER_B_REQUEST_CONTRACT_STOP)\nPC_INSTALL: NOT_EXECUTED; RESULT_PAIR: NOT_CREATED_INVALID_REQUEST\nRUN_ID: '+runId+'; RETRY: NO_REEXECUTE\n';
 const candidates=comments.filter(c=>c?.user?.login==='github-actions[bot]'&&c.user.id===botId&&c.user.type==='Bot'&&c.issue_url===origin&&typeof c.body==='string'&&c.body.length<=4096&&c.body.split('\n').includes('RUN_ID: '+runId+'; RETRY: NO_REEXECUTE')&&(/^<!-- zgmini-writer-b-install:[a-f0-9-]{36} -->\n/.test(c.body)||c.body.startsWith('<!-- zgmini-writer-b-request-rejected:')));
 if(candidates.length!==1)return outcome('EVIDENCE_UNVERIFIED');
 const body=candidates[0].body;
 if(body===rejection)return outcome('REJECTION_RECEIPT_OBSERVED');
 if(!/^<!-- zgmini-writer-b-install:[a-f0-9-]{36} -->\n/.test(body)||!body.includes('DELIVERY: RESULT_PAIR_READBACK_VERIFIED\n')||!/^RESULT_CREATED: [0-2]\/2; RESULT_READBACK: 2\/2$/m.test(body))return outcome('EVIDENCE_UNVERIFIED');
 return outcome('RESULT_PAIR_VERIFICATION_REQUIRED');
}
