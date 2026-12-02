// Fail-closed, GitHub-hosted issue receipt for a missing installed Public A
// verifier pin. Never execute the original PC job, read local PC files,
// decode job logs or claim that a historical postcheck succeeded.
import {readFileSync} from 'node:fs';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const REPO_ID=1442936296, OWNER_ID=327938088, BOT_ID=41898282;
const WF_ID=404502862, WF_PATH='.github/workflows/pc-job.yml';
const RUN_NAME=/^ZGMINI PC Job issue #([1-9]\d{0,8})$/;
const POST_TITLE=/^PC Update (pc-update-[a-f0-9-]{36}) postcheck$/;
const GUARD='Verify pinned installed Public A Controller before all host actions';
const EXECUTE='Execute fixed host allowlist entry';
const UPLOAD='Upload sanitized TXT JSON and issue result';
export const MARKER_PREFIX='zgmini-public-a-pin-failure';
const ignored=reason=>({state:'IGNORED',reason});
const validRepo=r=>r?.id===REPO_ID&&r?.full_name===REPO&&r?.owner?.id===OWNER_ID&&r?.private===false;
const verifiedRun=r=>
 r?.workflow_id===WF_ID&&r?.path===WF_PATH&&r?.event==='issues'&&
 r?.run_attempt===1&&r?.status==='completed'&&r?.conclusion==='failure'&&
 r?.head_branch==='main'&&r?.actor?.id===OWNER_ID&&
 validRepo(r.repository)&&validRepo(r.head_repository);
const parseTitle=t=>{
 const m=typeof t==='string'?t.match(RUN_NAME):null;
 return m?Number(m[1]):null;
};
export async function reconcilePublicAPinFailure({event,api}){
 const e=event?.workflow_run;
 if(event?.action!=='completed'||!validRepo(event.repository)||
  !verifiedRun(e)||!Number.isSafeInteger(e.id)||e.id<1)
  return ignored('UNTRUSTED_WORKFLOW_RUN');
 const issueNumber=parseTitle(e.display_title||e.name);
 if(!issueNumber)return ignored('NOT_EXACT_ISSUE_RUN');
 // Never trust a workflow_run payload alone when granting issues:write.
 const current=await api('actions/runs/'+e.id+'/attempts/1');
 if(!verifiedRun(current)||current.id!==e.id||
    parseTitle(current.display_title||current.name)!==issueNumber)
  return ignored('RUN_READBACK_MISMATCH');
 const jobs=await api('actions/runs/'+e.id+'/attempts/1/jobs?per_page=100');
 if(!Array.isArray(jobs?.jobs)||jobs.total_count!==jobs.jobs.length||
    jobs.total_count<1||jobs.total_count>100)
  return ignored('JOB_INVENTORY_INCOMPLETE');
 const seen=jobs.jobs.filter(j=>j.name==='public-approved-a');
 if(seen.length!==1)return ignored('PUBLIC_A_JOB_NOT_UNIQUE');
 const job=seen[0];
 const guard=(job.steps||[]).filter(s=>s.name===GUARD);
 const execute=(job.steps||[]).filter(s=>s.name===EXECUTE);
 const upload=(job.steps||[]).filter(s=>s.name===UPLOAD);
 if(job.conclusion!=='failure'||job.status!=='completed'||
    guard.length!==1||guard[0].conclusion!=='failure'||
    execute.length!==1||execute[0].conclusion!=='skipped'||
    upload.length!==1||upload[0].conclusion!=='skipped')
  return ignored('NOT_GUARD_ONLY_FAILURE');
 const issue=await api('issues/'+issueNumber);
 if(issue?.number!==issueNumber||issue?.state!=='open'||
    issue?.title?.match(POST_TITLE)===null||
    issue?.user?.id!==OWNER_ID||issue?.pull_request||
    !issue?.labels?.some(x=>x.name==='pc-job'))return ignored('ISSUE_NOT_EXACT_POSTCHECK');
 const original=issue.title.match(POST_TITLE)[1];
 let request;
 try{request=JSON.parse(issue.body);}catch{return ignored('INVALID_REQUEST');}
 if(request?.schema!=='ZGMINI_PC_JOB_V1'||
    request?.requestId!==original+'-postcheck'||
    request?.operation!=='core-status'||
    request?.sourceRepository!=='ansqhd5774-Choi/zgmini'||
    request?.sourceBranch!=='main')return ignored('REQUEST_NOT_POSTCHECK');
 const mark='<!-- '+MARKER_PREFIX+':'+e.id+':1:'+issueNumber+' -->';
 let found=false,ended=false;
 for(let page=1;page<=20;page++){
  const c=await api('issues/'+issueNumber+'/comments?per_page=100&page='+page);
  if(!Array.isArray(c))return ignored('COMMENTS_UNAVAILABLE');
  if(c.some(x=>x.body?.startsWith(mark)&&x.user?.id===BOT_ID))found=true;
  if(c.length<100){ended=true;break;}
 }
 if(!ended)return ignored('COMMENTS_INCOMPLETE');
 if(found)return {state:'REUSED',issueNumber};
 const body=mark+'\n'+
   '**BLOCKED — INSTALLED_PUBLIC_A_PIN_VERIFICATION_FAILED**\n\n'+
   'Original run '+e.id+' (attempt 1): the installed Public A Controller verification step failed. '+
   'The allowlisted operation and result upload were **skipped**; this is not a completed postcheck. '+
   'No B installation was retried. Verify the current pinned source and installed files independently. '+
   'Preserve the original UNKNOWN/RECOVERY_REQUIRED ledger and lease pending approved reconciliation.';
 const posted=await api('issues/'+issueNumber+'/comments',{method:'POST',body:{body}});
 if(!Number.isSafeInteger(posted?.id))return {state:'UNKNOWN_NO_RETRY',issueNumber};
 const readback=await api('issues/comments/'+posted.id);
 return {state:readback?.body===body&&readback?.user?.id===BOT_ID?'RECORDED':'UNKNOWN_NO_RETRY',issueNumber};
}
async function githubApi(route,{method='GET',body}={}){
 const token=process.env.GITHUB_TOKEN;
 if(!token)throw Error('GITHUB_TOKEN_UNAVAILABLE');
 const url='https://api.github.com/repos/'+REPO+'/'+route;
 const r=await fetch(url,{method,redirect:'error',headers:{
  Authorization:'Bearer '+token,Accept:'application/vnd.github+json',
  'X-GitHub-Api-Version':'2022-11-28',
  ...(body?{'Content-Type':'application/json'}:{})
 },body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('GITHUB_API_'+r.status);
 return r.json();
}
if(process.argv[1]?.endsWith('public-a-pin-failure-receipt.mjs')){
 const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 reconcilePublicAPinFailure({event,api:githubApi})
  .then(x=>console.log(JSON.stringify(x)))
  .catch(()=>{console.log('PUBLIC_A_FAILURE_INTAKE_UNVERIFIED');process.exitCode=1;});
}
