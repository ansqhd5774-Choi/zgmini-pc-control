// Hosted-only failure receipt for the exact WP06 process inventory observation.
// Fails closed. A checkout/Runner interruption is not a completed PC observation.
import {readFileSync} from 'node:fs';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const OWNER=327938088,REPO_ID=1442936296,BOT=41898282;
const WF_ID=415184550,WF_PATH='.github/workflows/pc-process-inventory-readonly.yml';
const LEGACY_REQUEST='52590000-4cba-4f29-9da1-202612020002';
const REQUEST_UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const OBSERVE='Collect read-only runtime process snapshot on existing operating PC';
const MARKER='zgmini-process-inventory-unstarted';
const checkRepo=r=>r?.id===REPO_ID&&r?.full_name===REPO&&r?.owner?.id===OWNER&&r?.private===false;
const validRun=r=>r?.workflow_id===WF_ID&&r?.path===WF_PATH&&
 r?.name==='ZGMINI Operating PC Process Inventory Readonly'&&
 r?.event==='issues'&&r?.run_attempt===1&&r?.status==='completed'&&
 r?.conclusion==='failure'&&r?.head_branch==='main'&&r?.actor?.id===OWNER&&
 checkRepo(r.repository)&&checkRepo(r.head_repository);
const ignored=reason=>({state:'IGNORED',reason});
export async function reportUnstartedWP06Inventory({event,api}){
 const r=event?.workflow_run;
 if(event?.action!=='completed'||!checkRepo(event.repository)||!validRun(r)||
    !Number.isSafeInteger(r.id)||r.id<1)
  return ignored('RUN_IDENTITY_UNVERIFIED');
 const current=await api('actions/runs/'+r.id+'/attempts/1');
 if(!validRun(current)||current.id!==r.id||current.head_sha!==r.head_sha)
  return ignored('RUN_READBACK_MISMATCH');
 const jobs=await api('actions/runs/'+r.id+'/attempts/1/jobs?per_page=100');
 if(!Array.isArray(jobs?.jobs)||jobs.total_count!==jobs.jobs.length)
  return ignored('JOB_INVENTORY_INCOMPLETE');
 // Preserve the historical one-job contract and the exact new hosted status jobs.
 // Unknown or duplicate jobs must not be interpreted as an unstarted PC observation.
 const names=jobs.jobs.map(j=>j?.name).sort().join(',');
 if(names!=='operating-process-snapshot'&&
    names!=='acknowledge-request,operating-process-snapshot,report-execution-status')
  return ignored('JOB_INVENTORY_INCOMPLETE');
 const job=jobs.jobs.find(j=>j.name==='operating-process-snapshot');
 const steps=job?.steps;
 const observe=steps?.filter(s=>s.name===OBSERVE);
 if(job.name!=='operating-process-snapshot'||job.conclusion!=='failure'||
    job.status!=='completed'||!Array.isArray(steps)||observe?.length!==1||
    !['pending','skipped'].includes(observe[0].status)&&
    !['skipped'].includes(observe[0].conclusion)||
    steps.some(s=>s.name===OBSERVE&&s.conclusion==='success'))
  return ignored('OBSERVATION_MAY_HAVE_EXECUTED');
 // A workflow_run payload has no issue number: recover exactly from the
 // verified run's original issues event, not from guessed recent issue IDs.
 const issueMatch=String(current.display_title||'').match(/^ZGMINI Operating Process Inventory issue #([1-9]\d{0,8})$/);
 // Legacy #5298 predates the run-name addition. Its original ID and source
 // commit are pinned; never infer legacy attribution by nearby timestamps.
 const legacy=current.id===46734900640&&
  current.head_sha==='9bad7cf147ff47dc7e188c9daeee6507c55f2e99';
 const issueNumber=issueMatch?Number(issueMatch[1]):legacy?5298:null;
 if(!Number.isSafeInteger(issueNumber)||issueNumber<1||
    (legacy&&issueMatch&&issueNumber!==5298))
  return ignored('RUN_ISSUE_NUMBER_UNVERIFIED');
 const issue=await api('issues/'+issueNumber);
 if(issue?.number!==issueNumber||issue?.state!=='open'||issue?.title!=='pc-process-inventory-readonly'||
    issue?.user?.id!==OWNER||issue.pull_request)return ignored('ISSUE_IDENTITY_UNVERIFIED');
 let request;
 try{request=JSON.parse(issue.body)}catch{return ignored('REQUEST_INVALID')}
 if(request?.schema!=='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'||
    request?.operation!=='process-inventory-readonly'||request?.role!=='operating'||
    request?.probe!=='wp06-5259-maintenance-status-readonly'||
    !REQUEST_UUID.test(request?.requestId??'')||
    (legacy&&request.requestId!==LEGACY_REQUEST)||
    Object.keys(request).sort().join(',')!=='operation,probe,requestId,role,schema')
  return ignored('REQUEST_NOT_EXACT_WP06');
 if(!r.created_at||!issue.created_at||
    Math.abs(Date.parse(r.created_at)-Date.parse(issue.created_at))>180000)
  return ignored('ORIGINAL_EVENT_TIME_UNVERIFIED');
 const mark='<!-- '+MARKER+':'+r.id+':1:'+issueNumber+' -->';
 let found=false,end=false;
 for(let page=1;page<=20;page++){
  const history=await api('issues/'+issueNumber+'/comments?per_page=100&page='+page);
  if(!Array.isArray(history))return ignored('COMMENT_HISTORY_UNVERIFIED');
  if(history.some(c=>c.user?.id===BOT&&c.body?.startsWith(mark)))found=true;
  if(history.length<100){end=true;break;}
 }
 if(!end)return ignored('COMMENT_HISTORY_INCOMPLETE');
 if(found)return {state:'REUSED',issueNumber};
 const message=mark+'\n'+
  '**BLOCKED — PROCESS_INVENTORY_OBSERVATION_NOT_STARTED**\n\n'+
  'Exact Owner issue #'+issueNumber+' read-only WP06 inventory run '+r.id+
  ' (attempt 1) failed before the Controller observation step started. '+
  'The original backup-byte observation and sanitized result upload are not verified. '+
  'The interruption cause is UNKNOWN from Run/Job metadata; inspect original job logs when available. '+
  'Do not treat this as backup PASS, recovery authorization, or a completed postcheck. '+
  'No Controller/B execution or lease changes were requested.';
 const posted=await api('issues/'+issueNumber+'/comments',{method:'POST',body:{body:message}});
 if(!Number.isSafeInteger(posted?.id))return {state:'UNKNOWN_NO_RETRY',issueNumber};
 const readback=await api('issues/comments/'+posted.id);
 return {state:readback?.user?.id===BOT&&readback?.body===message?'RECORDED':'UNKNOWN_NO_RETRY',issueNumber};
}
async function github(route,{method='GET',body}={}){
 const token=process.env.GITHUB_TOKEN;
 if(!token)throw Error('TOKEN_UNAVAILABLE');
 const rsp=await fetch('https://api.github.com/repos/'+REPO+'/'+route,{
  method,redirect:'error',headers:{Authorization:'Bearer '+token,
   Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',
   ...(body?{'Content-Type':'application/json'}:{})},
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
 if(!rsp.ok)throw Error('GITHUB_API_'+rsp.status);
 return rsp.json();
}
if(process.argv[1]?.endsWith('process-inventory-unstarted-receipt.mjs')){
 const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 reportUnstartedWP06Inventory({event,api:github})
  .then(x=>console.log(JSON.stringify(x)))
  .catch(()=>{console.log('UNSTARTED_OBSERVATION_INTAKE_UNVERIFIED');process.exitCode=1;});
}
