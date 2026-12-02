const REPO='ansqhd5774-Choi/zgmini-pc-control', RID=1442936296, OWNER=327938088;
const PATH='.github/workflows/pc-writer-b-source-once.yml', NAME='ZGMINI Approved Writer B Source Overlay Once';
const repo=r=>r?.id===RID&&r.full_name===REPO&&r.private===false&&r.owner?.id===OWNER&&r.owner?.login==='ansqhd5774-Choi';
const outcome=state=>({state,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0});
export async function observePublicWriterB({event,env,getWorkflow,getRun,getJobs}={}){
 const r=event?.workflow_run;
 if(event?.action!=='completed'||!repo(event.repository)||!repo(r?.repository)||
 env?.GITHUB_REPOSITORY!==REPO||env.GITHUB_EVENT_NAME!=='workflow_run'||env.GITHUB_REF!=='refs/heads/main'||env.ZGMINI_OBSERVER_RUNNER_ENV!=='github-hosted'||
 r.name!==NAME||r.path!==PATH||r.event!=='issues'||r.status!=='completed'||r.run_attempt!==1||
 r.actor?.id!==OWNER||r.actor?.login!=='ansqhd5774-Choi'||!repo(r.head_repository)||r.head_branch!=='main'||!(/^[a-f0-9]{40}$/).test(r.head_sha??'')||
 !Number.isSafeInteger(r.id)||r.id<1||!Number.isSafeInteger(r.workflow_id)||r.workflow_id<1)return outcome('EVIDENCE_UNVERIFIED');
 try{
 const w=await getWorkflow(PATH);
 if(w?.id!==r.workflow_id||w.path!==PATH||w.name!==NAME||w.state!=='active')return outcome('EVIDENCE_UNVERIFIED');
 const a=await getRun(r.id,1);
 if(!repo(a?.repository)||!repo(a.head_repository)||a.actor?.id!==OWNER||a.actor?.login!=='ansqhd5774-Choi'||a.head_branch!=='main'||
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

import {createHash} from 'node:crypto';
// Byte consistency only: caller must independently authenticate origin and readback.
export function verifyWriterBPublicPair({requestId,runId,manifestSha256,manifestBytes,jsonBytes,txtBytes}={}){
 const bad=()=>outcome('EVIDENCE_UNVERIFIED');
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestId??'')||
 !Number.isSafeInteger(runId)||runId<1||!(/^[a-f0-9]{64}$/).test(manifestSha256??'')||
 [[manifestBytes,131072],[jsonBytes,65536],[txtBytes,65536]].some(([v,max])=>typeof v!=='string'||Buffer.byteLength(v)>max||!v.length))return bad();
 try{
 if(createHash('sha256').update(manifestBytes).digest('hex')!==manifestSha256)return bad();
 const m=JSON.parse(manifestBytes),j=JSON.parse(jsonBytes);
 if(m.schema!=='ZGMINI_PC_WRITER_SOURCE_B_APPROVAL_V1'||m.status!=='APPROVED_B'||m.scope!=='PC_WRITER_APPROVED_FILE_OVERLAY_ONLY'||m.runCount!==1||m.sourceRepository!=='ansqhd5774-Choi/zgmini'||!(/^[a-f0-9]{40}$/).test(m.candidateSourceSha??''))return bad();
 if(j.schema!=='ZGMINI_PC_WRITER_SOURCE_B_RESULT_V1'||j.requestId!==requestId||j.runId!==String(runId)||j.retry!=='READ_ONLY_RECONCILE_NO_REEXECUTE'||!/^WRITER_B_[A-Z0-9_]{1,70}$/.test(j.code??'')||!['WRITER_B_PREFLIGHT_STOP','WRITER_B_INSTALL_STOP_RESTORED','WRITER_B_RECOVERY_REQUIRED','WRITER_B_INSTALLED_VERIFIED','WRITER_B_STATE_UNKNOWN','WRITER_B_SETUP_STOP'].includes(j.status))return bad();
 for(const [k,v] of [['REQUEST_ID',requestId],['RUN_ID',String(runId)],['STATUS',j.status],['CODE',j.code],['RETRY',j.retry]]){
 const lines=txtBytes.split(/\r?\n/).filter(l=>l.startsWith(k+'='));
 if(lines.length!==1||lines[0]!==k+'='+v)return bad();
 }
 return outcome('PAIR_CONSISTENT_PROVENANCE_REQUIRED');
 }catch{return bad();}
}
