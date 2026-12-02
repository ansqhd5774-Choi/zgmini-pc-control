// CI failure → existing/new Issue; metadata only, never fetch or publish job logs.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

export const REPO='ansqhd5774-Choi/zgmini-pc-control';
export const WORKFLOWS=Object.freeze(["C996 R5 Readonly Source Checks","ZGMINI PC Secret Scan","ZGMINI Controller Maintenance Source Tests","W05 QFR Publication - Focused Source CI","Issue Lifecycle Eligibility (offline)","ZGMINI Automation Status Readonly Source Tests","ZGMINI CNN Sidecar B Source Contract CI","ZGMINI D05 Readonly Source Tests","ZGMINI 092 Writer B Source and Lineage Tests","SEC Core four-file Writer B approval source tests","ZGMINI W04 DOL Manual Source Tests","SEC Core Structural Insert Contract (source-only)","ZGMINI Agent Handoff PR Evidence CI","Intake focused regression","ZGMINI CI Controller B Submission","ZGMINI CI Native Writer B Receiver Admission"]);
// Public intake accepts only the existing source CI names and their reviewed file paths.
const PUBLIC_REPO_ID=1442936296;
const PUBLIC_WORKFLOW_PATHS=Object.freeze({
  "C996 R5 Readonly Source Checks": ".github/workflows/c996-r5-readonly-source-checks.yml",
  "ZGMINI PC Secret Scan": ".github/workflows/pc-secret-scan.yml",
  "ZGMINI Controller Maintenance Source Tests": ".github/workflows/controller-maintenance-source-tests.yml",
  "W05 QFR Publication - Focused Source CI": ".github/workflows/w05-publication-source-ci.yml",
  "Issue Lifecycle Eligibility (offline)": ".github/workflows/issue-lifecycle-eligibility-ci.yml",
  "ZGMINI Automation Status Readonly Source Tests": ".github/workflows/automation-status-readonly-source-tests.yml",
  "ZGMINI CNN Sidecar B Source Contract CI": ".github/workflows/cnn-sidecar-b-source-ci.yml",
  "ZGMINI D05 Readonly Source Tests": ".github/workflows/controller-d05-source-readonly-tests.yml",
  "ZGMINI 092 Writer B Source and Lineage Tests": ".github/workflows/core092-writer-b-source-ci.yml",
  "SEC Core four-file Writer B approval source tests": ".github/workflows/sec-core-fourfile-writer-b-ci.yml",
  "ZGMINI W04 DOL Manual Source Tests": ".github/workflows/w04-r6-dol-manual-source-tests.yml",
  "SEC Core Structural Insert Contract (source-only)": ".github/workflows/sec-core-structural-insert-test.yml",
  "ZGMINI Agent Handoff PR Evidence CI": ".github/workflows/agent-handoff-pr-evidence.yml",
  "Intake focused regression": ".github/workflows/intake-focused-regression.yml",
  "ZGMINI CI Controller B Submission": ".github/workflows/ci-approval-controller-b.yml",
  "ZGMINI CI Native Writer B Receiver Admission": ".github/workflows/ci-approved-writer-b-once.yml"
});
const exactPublicRepo=r=>r?.id===PUBLIC_REPO_ID&&r.full_name===REPO&&
 r.private===false&&r.owner?.id===327938088;
function publicRunRepositoryIdentity(run){
 return exactPublicRepo(run?.repository)&&exactPublicRepo(run?.head_repository)&&
   goodId(run.workflow_id)&&PUBLIC_WORKFLOW_PATHS[run.name]===run.path;
}
function publicRunIdentity(run){
 return publicRunRepositoryIdentity(run)&&
   goodId(run.actor?.id)&&typeof run.actor.login==='string'&&run.actor.login.trim().length>0&&
   typeof run.head_branch==='string'&&run.head_branch.trim().length>0;
}
async function verifyPublicRun(request,run){
 // Read the exact attempt, not the latest run (a rerun may have started).
 const actual=await request('actions/runs/'+run.id+'/attempts/'+run.run_attempt);
 const nativeWriterB=run.name==='ZGMINI CI Native Writer B Receiver Admission';
 if(!(nativeWriterB?publicRunRepositoryIdentity(actual):publicRunIdentity(actual))||
    (!nativeWriterB&&
     (actual.actor?.id!==run.actor?.id||actual.actor?.login!==run.actor?.login||
      actual.head_branch!==run.head_branch))||
    ['id','run_attempt','workflow_id','path','name','head_sha','event','status','conclusion'].some(k=>actual[k]!==run[k]))
   fail('PUBLIC_RUN_IDENTITY_UNVERIFIED');
 // Native Writer B is a privileged Bot-originated one-shot path. Recheck
 // its actor and Main branch against the exact API attempt, not only webhook.
 if(nativeWriterB&&
    (actual.workflow_id!==431989246||
     actual.path!=='.github/workflows/ci-approved-writer-b-once.yml'||
     actual.event!=='workflow_dispatch'||
     actual.actor?.login!=='github-actions[bot]'||
     actual.actor?.id!==41898282||
     actual.actor?.login!==run.actor?.login||
     actual.actor?.id!==run.actor?.id||
     actual.head_branch!=='main'||actual.head_branch!==run.head_branch))
   fail('PUBLIC_NATIVE_WRITER_RUN_PROVENANCE_UNVERIFIED');
}

const fail=code=>{throw Error('CI_INCIDENT_'+code);};
const goodId=value=>Number.isSafeInteger(value)&&value>0;
const clean=value=>String(value??'').replace(/[^A-Za-z0-9 ._():/\-]/g,' ').trim().slice(0,110);
export const keyFor=(workflow,job,step)=>createHash('sha256')
 .update(JSON.stringify([workflow,job,step])).digest('hex').slice(0,24);
export const markerFor=key=>'<!-- zgmini-ci-failure:'+key+' -->';

// A step locates a failed check; it does not prove the underlying cause.
// Unknown causes stay isolated by Run, Attempt, Job and Step.
export const caseKeyFor=(workflow,job,step,runId,attempt,jobId,stepNumber)=>
 createHash('sha256')
  .update(JSON.stringify([workflow,job,step,runId,attempt,jobId,stepNumber]))
  .digest('hex').slice(0,24);

// Exhaust the exact attempt inventory rather than silently ignoring later jobs.
// GitHub caps per_page at 100. Fail closed if a page is short or inconsistent.
const PAGE_SIZE=100;
const MAX_PAGES=10;
async function verifiedJobsForAttempt(request,run){
 const prefix='actions/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100';
 const first=await request(prefix);
 const total=first?.total_count;
 if(!Number.isSafeInteger(total)||total<0||total>PAGE_SIZE*MAX_PAGES||
    !Array.isArray(first?.jobs)||first.jobs.length!==Math.min(PAGE_SIZE,total))
   fail('JOB_INVENTORY_INCOMPLETE');
 const jobs=[...first.jobs];
 for(let page=2;jobs.length<total&&page<=MAX_PAGES;page++){
  const result=await request(prefix+'&page='+page);
  const expected=Math.min(PAGE_SIZE,total-jobs.length);
  if(result?.total_count!==total||!Array.isArray(result?.jobs)||
     result.jobs.length!==expected)fail('JOB_INVENTORY_INCOMPLETE');
  jobs.push(...result.jobs);
 }
 if(jobs.length!==total)fail('JOB_INVENTORY_INCOMPLETE');
 const identities=jobs.map(j=>j?.id);
 if(identities.some(id=>!goodId(id))||new Set(identities).size!==identities.length)
   fail('JOB_IDENTITY_INVALID');
 return jobs;
}

async function verifiedIssueComments(request,issueNumber){
 const comments=[];
 for(let page=1;page<=MAX_PAGES;page++){
  const path='issues/'+issueNumber+'/comments?per_page=100'+
   (page===1?'':'&page='+page);
  const batch=await request(path);
  if(!Array.isArray(batch)||batch.length>PAGE_SIZE)fail('COMMENTS_UNVERIFIED');
  comments.push(...batch);
  if(batch.length<PAGE_SIZE)return comments;
 }
 fail('COMMENTS_UNVERIFIED');
}

// Historical matches are review candidates, never evidence of a shared root cause.
// Bounded to three latest closed-Issue pages; absence is not proof of no recurrence.
export function recurrenceCandidates(issues,{workflow,job,step},limit=3){
 const field=(body,name)=>{
  const prefix='- '+name+': ';
  return String(body??'').split(/\r?\n/).find(line=>line.startsWith(prefix))?.slice(prefix.length);
 };
 return issues.filter(i=>!i.pull_request&&Number.isSafeInteger(i.number)&&i.number>0&&
   typeof i.body==='string'&&i.body.includes('**CI 실패 관측')&&
   field(i.body,'Workflow')===workflow&&field(i.body,'Job')===job&&
   field(i.body,'Step')===step).slice(0,limit).map(i=>i.number);
}
async function closedCiCandidates(request){
 const issues=[];
 try{
  for(let page=1;page<=3;page++){
   const batch=await request('issues?state=closed&per_page=100&page='+page);
   if(!Array.isArray(batch)||batch.length>100)throw Error('INVALID_CLOSED_ISSUE_PAGE');
   issues.push(...batch);
   if(batch.length<100)return {issues,scope:'BOUNDED_CLOSED_ISSUES'};
  }
  return {issues,scope:'BOUNDED_CLOSED_ISSUES'};
 }catch{
  // Never block the original failure intake because historical matching is unavailable.
  return {issues:[],scope:'HISTORY_UNAVAILABLE'};
 }
}

export async function triage({event,repository=REPO,request}){
 if(typeof request!=='function')fail('IO_MISSING');
 const run=event?.workflow_run;
 if(event?.action!=='completed'||event.repository?.full_name!==REPO||
    typeof event.repository.private!=='boolean'||
    repository!==REPO||!run||!WORKFLOWS.includes(run.name)||
    !(['pull_request','push','workflow_dispatch'].includes(run.event) ||
      (run.event==='workflow_run'&&run.name==='ZGMINI CI Controller B Submission'))||
    run.head_repository?.full_name!==REPO||
    run.status!=='completed'||!['failure','timed_out'].includes(run.conclusion))
  return {state:'IGNORED'};
 if(run.name==='ZGMINI CI Native Writer B Receiver Admission'&&
    (run.workflow_id!==431989246||
     run.path!=='.github/workflows/ci-approved-writer-b-once.yml'||
     run.event!=='workflow_dispatch'||
     run.actor?.login!=='github-actions[bot]'||run.actor?.id!==41898282||
     run.head_branch!=='main'||run.head_repository?.id!==PUBLIC_REPO_ID||
     run.head_repository?.full_name!==REPO))
  return {state:'IGNORED'};
 if(!goodId(run.id)||!goodId(run.run_attempt)||
    !/^[a-f0-9]{40}$/.test(run.head_sha??''))fail('RUN_IDENTITY_INVALID');
 if(event.repository.private===false){
  if(!exactPublicRepo(event.repository)||!publicRunIdentity(run))return {state:'IGNORED'};
  await verifyPublicRun(request,run);
 }
 const jobs=await verifiedJobsForAttempt(request,run);
 const broken=jobs.filter(j=>['failure','timed_out'].includes(j.conclusion))
   .sort((a,b)=>String(a.name).localeCompare(String(b.name))||a.id-b.id);
 if(broken.some(j=>!goodId(j.id)))fail('JOB_IDENTITY_INVALID');
 const cases=[];
 for(const job of broken){
  const steps=Array.isArray(job.steps)?job.steps:[];
  const failedSteps=steps.map((step,index)=>({step,index}))
   .filter(({step})=>['failure','timed_out'].includes(step?.conclusion));
  if(!failedSteps.length)failedSteps.push({step:null,index:-1});
  for(const {step,index} of failedSteps){
   const jobName=clean(job.name||'FAILED_JOB_UNNAMED');
   const stepName=clean(step?.name||
    (job.conclusion==='timed_out'?'JOB_TIMEOUT':'FAILURE_STEP_UNVERIFIED'));
   const stepNumber=step?.number??(index<0?0:index+1);
   if(!Number.isSafeInteger(stepNumber)||stepNumber<0)fail('STEP_IDENTITY_INVALID');
   cases.push({job,jobName,stepName,stepNumber,
    key:caseKeyFor(run.name,jobName,stepName,run.id,run.run_attempt,job.id,stepNumber),
    legacyMarker:markerFor(keyFor(run.name,jobName,stepName))});
  }
 }
 if(!cases.length)cases.push({job:{id:0},jobName:'WORKFLOW_LEVEL_FAILURE',
  stepName:'FAILURE_STEP_UNVERIFIED',stepNumber:0,
  key:caseKeyFor(run.name,'WORKFLOW_LEVEL_FAILURE','FAILURE_STEP_UNVERIFIED',run.id,run.run_attempt,0,0),
  legacyMarker:markerFor(keyFor(run.name,'WORKFLOW_LEVEL_FAILURE','FAILURE_STEP_UNVERIFIED'))});
 const openIssues=[];
 for(let page=1;page<=10;page++){
  const list=await request('issues?state=open&per_page=100&page='+page);
  if(!Array.isArray(list))fail('ISSUE_INVENTORY_INVALID');
  openIssues.push(...list.filter(i=>!i.pull_request&&typeof i.body==='string'&&
    i.user?.login==='github-actions[bot]'));
  if(list.length<100)break;
  if(page===10)fail('ISSUE_INVENTORY_INCOMPLETE');
 }
 let closedHistory;
 const results=[];
 for(const incident of cases){
  const marker=markerFor(incident.key);
  const receipt='<!-- zgmini-ci-run:'+run.id+':'+run.run_attempt+
    ':job:'+incident.job.id+':step:'+incident.stepNumber+' -->';
  const runUrl='https://github.com/'+REPO+'/actions/runs/'+run.id;
  const legacy=openIssues.find(i=>i.body.includes(incident.legacyMarker));
  const evidence=[receipt,'**CI 실패 관측 (원인 미확정, 실행별 독립 사건)**',
   '- Workflow: '+clean(run.name),'- Job: '+incident.jobName,
   '- Job ID: '+incident.job.id,'- Step: '+incident.stepName,
   '- Step number: '+incident.stepNumber,'- Conclusion: '+run.conclusion,
   '- Run: '+runUrl,'- Attempt: '+run.run_attempt,
   '- HEAD: '+String.fromCharCode(96)+run.head_sha+String.fromCharCode(96),
   '- 분류: 실행·Job·Step 위치만 확인됨. 동일 근본 원인으로 추정하거나 로그를 게시하지 않음.'
  ].join('\n');
  const matches=openIssues.filter(i=>i.body.includes(marker));
  if(matches.length>1)fail('DUPLICATE_INCIDENT_ISSUES');
  if(matches.length){
   const found=matches[0];
   if(found.body.includes(receipt)){
    results.push({state:'REUSED',issue:found.number});continue;
   }
   const comments=await verifiedIssueComments(request,found.number);
   if(comments.some(c=>c.body?.includes(receipt))){
    results.push({state:'REUSED',issue:found.number});continue;
   }
   const posted=await request('issues/'+found.number+'/comments',
    {method:'POST',body:{body:evidence}});
   if(!goodId(posted?.id))fail('ISSUE_COMMENT_RESULT_UNKNOWN');
   const confirmed=await request('issues/comments/'+posted.id);
   if(confirmed?.id!==posted.id||typeof confirmed.body!=='string'||
      !confirmed.body.includes(receipt)||!confirmed.body.includes(runUrl))
     fail('ISSUE_COMMENT_READBACK');
   results.push({state:'COMMENTED',issue:found.number});continue;
  }
  const title='[CI] '+clean(run.name)+' / '+incident.jobName+' / '+incident.stepName+
   ' / Run '+run.id+' Attempt '+run.run_attempt;
  const crossLink=legacy?'\n이전 Step 묶음 이력: #'+legacy.number+
    ' (동일 원인이라는 뜻이 아님).':'';
  if(!closedHistory)closedHistory=await closedCiCandidates(request);
  // A replay of a previously resolved exact attempt is not a new failure.
  // Only an authenticated bot Issue carrying BOTH identity markers qualifies.
  // Closed history remains bounded/advisory; unrelated or unverified history
  // must never prevent a genuinely new failure from being recorded.
  const resolved=closedHistory.issues.filter(i=>!i.pull_request&&
   i.user?.login==='github-actions[bot]'&&goodId(i.number)&&
   typeof i.body==='string'&&i.body.includes(marker)&&i.body.includes(receipt));
  if(resolved.length>1)fail('DUPLICATE_INCIDENT_ISSUES');
  if(resolved.length===1){
   results.push({state:'REUSED',issue:resolved[0].number});continue;
  }
  const related=recurrenceCandidates(closedHistory.issues,{
   workflow:clean(run.name),job:incident.jobName,step:incident.stepName});
  const recurrenceNote='\n- 이전 종결 CI 관측 후보 ('+
   closedHistory.scope+'): '+(related.length?related.map(n=>'#'+n).join(', '):'확인되지 않음')+
   '\n- 재발 판정: 미확인 — Workflow/Job/Step 동일성은 근본 원인 일치 증거가 아님.';

  const created=await request('issues',{method:'POST',
   body:{title,body:[marker,evidence,crossLink,recurrenceNote,
    '\n근본 원인이 확인되기 전에는 다른 Run과 합치지 않으며 자동 재실행·자동 종료하지 않습니다.'].join('\n')}});
  if(!goodId(created?.number))fail('ISSUE_CREATE_RESULT_UNKNOWN');
  const check=await request('issues/'+created.number);
  if(check?.number!==created.number||!check?.body?.includes(marker))fail('ISSUE_CREATE_READBACK');
  openIssues.push({number:created.number,body:check.body,user:{login:'github-actions[bot]'}});
  results.push({state:'CREATED',issue:created.number});
 }
 return results.length===1?results[0]:{state:'MULTIPLE_INCIDENTS',incidents:results};
}

export async function main(env=process.env,fetcher=fetch){
 if(env.GITHUB_REPOSITORY!==REPO||env.GITHUB_EVENT_NAME!=='workflow_run')fail('EVENT_SCOPE');
 if(!env.GITHUB_TOKEN||!env.GITHUB_EVENT_PATH)fail('AUTH_OR_EVENT_MISSING');
 const event=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
 const request=async(resource,{method='GET',body}={})=>{
  const response=await fetcher('https://api.github.com/repos/'+REPO+'/'+resource,{
   method,headers:{accept:'application/vnd.github+json',
    authorization:'Bearer '+env.GITHUB_TOKEN,
    'x-github-api-version':'2022-11-28','content-type':'application/json'},
   body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(18000)});
  if(!response.ok)fail('GITHUB_HTTP_'+response.status);
  return response.json();
 };
 const result=await triage({event,request});
 console.log(JSON.stringify(result));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 main().catch(e=>{console.error(e.message);process.exitCode=1;});
