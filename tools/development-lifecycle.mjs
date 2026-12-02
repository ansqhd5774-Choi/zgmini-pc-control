// Advisory branch maintenance and exact standalone diagnostic closure.
// Trusted Main only; never checks out PR code or dispatches PC operations.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {verifyPcJobReceiptPair} from '../controller/issue-lifecycle-review-evidence.mjs';
import {classifyIssueCompletion,approvedDiagnosticCodes} from '../controller/issue-lifecycle-eligibility.mjs';
import {verifyProcessInventoryCompletion} from '../controller/issue-lifecycle-process-evidence.mjs';
export const REPO='ansqhd5774-Choi/zgmini-pc-control';
const OWNER=327938088,REPOSITORY=1442936296;
const fixedRepo=r=>r?.id===REPOSITORY&&r.full_name===REPO&&r.owner?.id===OWNER;
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
export function classifyPullRequest(pr,comparison,checks=[]){
 const allowed=pr?.state==='open'&&pr.base?.ref==='main'&&pr.head?.ref!=='main'&&
  fixedRepo(pr.base?.repo)&&fixedRepo(pr.head?.repo)&&pr.user?.id===OWNER&&sha(pr.head?.sha);
 if(!allowed)return {action:'NONE',reason:'OUTSIDE_SOURCE_PR_SCOPE'};
 const behind=comparison?.behind_by;
 if(!Number.isSafeInteger(behind)||behind<0)return {action:'NONE',reason:'COMPARISON_UNVERIFIED'};
 if(pr.mergeable!==true&&pr.mergeable!==false)return {action:'NONE',reason:'MERGE_METADATA_PENDING_RECONCILE',behind};
 if(pr.mergeable===false)return {action:'NONE',reason:'CONFLICT_FILES_NEED_RESOLUTION',behind};
 if(behind>0&&pr.mergeable===true)return {action:'UPDATE_BRANCH',reason:'PRESERVE_HISTORY_MERGE_MAIN',behind,expectedHead:pr.head.sha};
 if(!Array.isArray(checks))return {action:'NONE',behind,reason:'CI_CHECKS_UNVERIFIED'};
 if(checks.length===0)return {action:'NONE',behind,reason:'CI_CHECKS_NOT_OBSERVED'};
 const green=checks.some(c=>c.status==='completed'&&c.conclusion==='success')&&checks.every(c=>c.status==='completed'&&['success','neutral','skipped'].includes(c.conclusion));
 return {action:'NONE',behind,reason:pr.draft?(green?'READY_CANDIDATE_IMPLEMENTATION_REVIEW':'DRAFT_KEEP'):
  green?'CHECKS_PASS':checks.some(c=>c.status!=='completed')?'CHECKS_RUNNING':'CHECKS_REQUIRE_ATTENTION'};
}
export async function maintainPullRequest(number,api,{apply=true}={}){
 const pr=await api(`pulls/${number}`);
 if(classifyPullRequest(pr,{behind_by:0}).reason==='OUTSIDE_SOURCE_PR_SCOPE')
  return {number,action:'NONE',reason:'OUTSIDE_SOURCE_PR_SCOPE'};
 const comparison=await api(`compare/${pr.base?.sha}...${pr.head?.sha}`);
 let checks=null;
 try{
  const response=await api(`commits/${pr.head?.sha}/check-runs?per_page=100`);
  if(Array.isArray(response?.check_runs)&&
    (response.total_count===undefined||response.total_count===response.check_runs.length))checks=response.check_runs;
 }catch{ /* advisory observation failure must not prevent independent PR review */ }
 const plan=classifyPullRequest(pr,comparison,checks);
 if(!apply||plan.action!=='UPDATE_BRANCH')return {number,...plan};
 // CI observation is advisory; explicit Owner sync relies on repository/HEAD checks.
 const ciObservation=checks===null?'CI_CHECKS_UNVERIFIED':checks.length===0?'CI_CHECKS_NOT_OBSERVED':'CI_CHECKS_OBSERVED';
 const fresh=await api(`pulls/${number}`);
 if(fresh.head?.sha!==plan.expectedHead||fresh.state!=='open')return {number,action:'NONE',reason:'HEAD_CHANGED_REUSE_NEW_EVENT'};
 if(fresh.base?.sha!==pr.base?.sha)return {number,action:'NONE',reason:'BASE_CHANGED_REUSE_NEW_EVENT'};
 const revalidated=classifyPullRequest(fresh,comparison,checks);
 if(revalidated.action!=='UPDATE_BRANCH')return {number,...revalidated,ciObservation};
 try{
  await api(`pulls/${number}/update-branch`,'PUT',{expected_head_sha:plan.expectedHead});
  return {number,...plan,submitted:true,ciObservation,ciForNewHead:'PENDING'};
 }catch{return {number,action:'NONE',reason:'UPDATE_NOT_CONFIRMED_RECONCILE_HEAD',behind:plan.behind};}
}
// An uncertain PATCH is reconciled by exact objective readback, never replayed.
export function verifiedCompletedReadback(original,observed){
 return observed?.number===original.number&&observed.title===original.title&&
  observed.body===original.body&&observed.user?.id===OWNER&&!observed.pull_request&&
  observed.state==='closed'&&observed.state_reason==='completed';
}
export async function closeVerifiedDiagnostic(proof,api){
 const decision=classifyIssueCompletion(proof);
 if(!decision.closeAuthorized)return {closed:false,reason:decision.reason};
 const number=proof.issue.number,fresh=await api(`issues/${number}`);
 if(fresh.number!==number||fresh.title!=='pc-job'||fresh.state!=='open'||fresh.body!==proof.issue.body||
  fresh.user?.id!==OWNER||fresh.pull_request||!fresh.labels?.some(l=>l.name==='pc-job'))
  return {closed:false,reason:'LIVE_OBJECTIVE_CHANGED'};
 try{await api(`issues/${number}`,'PATCH',{state:'closed',state_reason:'completed'});}
 catch{ /* A possibly completed PATCH is reconciled, never repeated. */ }
 const observed=await api(`issues/${number}`);
 const closed=verifiedCompletedReadback(proof.issue,observed);
 return {number,closed,reason:closed?'EXACT_DIAGNOSTIC_COMPLETED':'CLOSE_OUTCOME_UNKNOWN_NO_RETRY'};
}
export async function runDiagnosticLifecycle(runId,api){
 const run=await api(`actions/runs/${runId}`),workflow=await api('actions/workflows/pc-job.yml');
 if(run.workflow_id!==workflow.id||run.event!=='issues'||run.head_branch!=='main'||
  run.run_attempt!==1||run.conclusion!=='success'||run.actor?.id!==OWNER||!fixedRepo(run.repository))
  return {closed:false,reason:'NOT_A_VERIFIED_OWNER_PC_JOB'};
 const artifactCommit=(await api('git/ref/heads/main'))?.object?.sha;
 if(!sha(artifactCommit))return {closed:false,reason:'ARTIFACT_COMMIT_UNVERIFIED'};
 const jobs=await api(`actions/runs/${runId}/jobs?per_page=100`);
 const results=[];
 for(const job of jobs.jobs??[]){
  const seat=job.runner_name?.match(/^zgmini-pc-0([1-6])$/)?.[1];
  if(!seat||job.conclusion!=='success'||!['approved-pc-job','public-approved-a'].includes(job.name)||!job.labels?.includes('zgmini-pc-control'))continue;
  const base=`results/${runId}-1-seat-${seat}`;
  const read=async suffix=>{
   const f=await api(`contents/${base}.${suffix}?ref=${artifactCommit}`);
   if(f.encoding!=='base64'||f.path!==base+'.'+suffix||f.size>131072)throw Error('RECEIPT_SHAPE');
   const bytes=Buffer.from(f.content,'base64');
   const hash=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
   if(hash!==f.sha)throw Error('RECEIPT_BLOB');return bytes.toString('utf8');
  };
  let json,txt,result;
  try{json=await read('json');txt=await read('txt');result=JSON.parse(json);}catch{results.push({closed:false,seat:Number(seat),reason:'VERIFIED_RESULT_PAIR_NOT_AVAILABLE'});continue;}
  if(!approvedDiagnosticCodes.includes(result.operation))continue;
  // Match only the original machine request linked to this exact result.
  const pages=async route=>{
   const rows=[];for(let page=1;page<=20;page++){
    const part=await api(route+`&page=${page}`);if(!Array.isArray(part))throw Error('LIFECYCLE_PAGE_SHAPE');
    rows.push(...part);if(part.length<100)return rows;
   }throw Error('LIFECYCLE_PAGE_COVERAGE_UNVERIFIED');
  };
  const candidates=await pages(`issues?state=open&labels=pc-job&creator=ansqhd5774-Choi&per_page=100`);
  const matching=candidates.filter(i=>{try{return JSON.parse(i.body).requestId===result.requestId;}catch{return false;}});
  if(matching.length!==1){results.push({closed:false,seat:Number(seat),reason:matching.length?'AMBIGUOUS_REQUEST_ID':'ORIGINAL_REQUEST_NOT_OPEN'});continue;}
  const issue=matching[0];
  const comments=await pages(`issues/${issue.number}/comments?per_page=100`);
  const marker=`<!-- zgmini-pc-result:${runId}:1:${seat} -->`;
  const matchingComments=comments.filter(c=>c.user?.id===41898282&&c.user?.login==='github-actions[bot]'&&typeof c.body==='string'&&c.body.startsWith(marker));
  if(matchingComments.length!==1){results.push({number:issue.number,closed:false,reason:matchingComments.length?'AMBIGUOUS_BOT_RECEIPT':'BOT_RECEIPT_NOT_VERIFIED'});continue;}
  const comment=matchingComments[0];
  const pair=verifyPcJobReceiptPair({issue,run,comment,jsonText:json,txtText:txt,attempt:1,seat:Number(seat)});
  if(!pair.verified){results.push({number:issue.number,closed:false,reason:pair.reason});continue;}
  const freshRun=await api(`actions/runs/${runId}`);
  if(freshRun.id!==run.id||freshRun.workflow_id!==workflow.id||freshRun.run_attempt!==1||freshRun.status!=='completed'||freshRun.conclusion!=='success'){results.push({number:issue.number,closed:false,reason:'RUN_STATE_CHANGED'});continue;}
  const request=JSON.parse(issue.body);
  const proof={issue,request,result,evidence:pair.evidence,
   intent:{kind:'SINGLE_READONLY_DIAGNOSTIC',requestId:request.requestId}};
  results.push(await closeVerifiedDiagnostic(proof,api));
 }
 return {results};
}
// Exact, one-shot process inventory receipt reconciliation. No issue is closed
// for maintenance health or partial/unknown state, even when a parent says PASS.
export async function runProcessInventoryLifecycle(runId,api,{expectedIssueNumber=null,apply=true}={}){
 const run=await api('actions/runs/'+runId);
 const workflow=await api('actions/workflows/pc-process-inventory-readonly.yml');
 if(run.workflow_id!==workflow.id||run.event!=='issues'||run.head_branch!=='main'||
   run.run_attempt!==1||run.status!=='completed'||run.conclusion!=='success'||
   run.actor?.id!==OWNER||!fixedRepo(run.repository))
  return {closed:false,reason:'NOT_VERIFIED_PROCESS_RUN'};
 const ref=(await api('git/ref/heads/main'))?.object?.sha;
 if(!sha(ref))return {closed:false,reason:'PINNED_RESULT_COMMIT_MISSING'};
 const list=await api('actions/runs/'+runId+'/jobs?per_page=100');
 const results=[];
 for(const job of list.jobs??[]){
  if(job.name!=='operating-process-snapshot'||job.conclusion!=='success'||
     !/^zgmini-pc-0[1-6]$/.test(job.runner_name||'')||
     !job.labels?.includes('zgmini-pc-control'))continue;
  const base='results/pc-process-inventory-'+runId+'-1-operating';
  const read=async ext=>{
   const f=await api('contents/'+base+'.'+ext+'?ref='+ref);
   if(f.encoding!=='base64'||f.path!==base+'.'+ext||
      !Number.isSafeInteger(f.size)||f.size<1||f.size>131072)
    throw Error('PROCESS_RESULT_SHAPE');
   const data=Buffer.from(f.content,'base64');
   if(data.length!==f.size)throw Error('PROCESS_RESULT_BYTES');
   const hash=createHash('sha1').update(Buffer.from('blob '+data.length+'\0')).update(data).digest('hex');
   if(hash!==f.sha)throw Error('PROCESS_RESULT_HASH');
   return data.toString('utf8');
  };
  let jsonText,txtText,result;
  try{jsonText=await read('json');txtText=await read('txt');result=JSON.parse(jsonText);}
  catch{results.push({closed:false,reason:'VERIFIED_RESULT_PAIR_NOT_AVAILABLE'});continue;}
  if(!Number.isSafeInteger(result.issueNumber)||result.issueNumber<1)continue;
  if(expectedIssueNumber!==null&&result.issueNumber!==expectedIssueNumber){
   results.push({closed:false,reason:'HISTORICAL_ISSUE_MISMATCH'});continue;
  }
  const issue=await api('issues/'+result.issueNumber);
  const comments=[];
  let complete=false;
  for(let page=1;page<=20;page++){
   const batch=await api('issues/'+issue.number+'/comments?per_page=100&page='+page);
   if(!Array.isArray(batch))break;
   comments.push(...batch);
   if(batch.length<100){complete=true;break;}
  }
  if(!complete){results.push({closed:false,reason:'COMMENT_HISTORY_INCOMPLETE'});continue;}
  const marker='<!-- zgmini-pc-process:'+runId+':operating -->';
  const matches=comments.filter(c=>c.user?.id===41898282&&c.user?.login==='github-actions[bot]'&&typeof c.body==='string'&&c.body.startsWith(marker));
  if(matches.length!==1){results.push({issueNumber:issue.number,closed:false,reason:matches.length?'AMBIGUOUS_BOT_RECEIPT':'BOT_RECEIPT_NOT_VERIFIED'});continue;}
  const comment=matches[0];
  const proof=verifyProcessInventoryCompletion({
   issue,run,job,comment,jsonText,txtText,artifactVerified:true
  });
  if(!proof.closeAuthorized){
   results.push({issueNumber:issue.number,closed:false,reason:proof.reason});continue;
  }
  const freshRun=await api('actions/runs/'+runId);
  if(freshRun.workflow_id!==workflow.id||freshRun.run_attempt!==1||
     freshRun.status!=='completed'||freshRun.conclusion!=='success'){
   results.push({issueNumber:issue.number,closed:false,reason:'RUN_STATE_CHANGED'});continue;
  }
  const current=await api('issues/'+issue.number);
  if(current.number!==issue.number||current.state!=='open'||current.title!==issue.title||
     current.body!==issue.body||current.user?.id!==OWNER||current.pull_request){
   results.push({issueNumber:issue.number,closed:false,reason:'OBJECTIVE_CHANGED'});continue;
  }
  if(!apply){
   results.push({issueNumber:issue.number,closed:false,eligible:true,
    reason:'EXACT_HISTORICAL_RECEIPT_ELIGIBLE_DRY_RUN'});continue;
  }
  try{await api('issues/'+issue.number,'PATCH',{state:'closed',state_reason:'completed'});}
  catch{ /* uncertain mutation: reconcile one read, never repeat */ }
  const after=await api('issues/'+issue.number);
  const closed=verifiedCompletedReadback(issue,after);
  results.push({issueNumber:issue.number,closed,
   reason:closed?'EXACT_READONLY_CADENCE_COMPLETED':'CLOSE_RESULT_UNKNOWN_NO_RETRY'});
 }
 return {results};
}
// Reconcile exactly one historical, Owner-origin A receipt. The sole input is a
// preexisting Issue number. Never resend the original PC request or replay a run.
export async function backfillProcessInventoryLifecycle(issueNumber,api,{apply=false}={}){
 if(!Number.isSafeInteger(issueNumber)||issueNumber<1)return {closed:false,reason:'INVALID_ISSUE_NUMBER'};
 const issue=await api('issues/'+issueNumber);
 if(issue.number!==issueNumber||issue.state!=='open'||
    issue.title!=='pc-process-inventory-readonly'||issue.user?.id!==OWNER||
    issue.pull_request)return {closed:false,reason:'ISSUE_OUTSIDE_SCOPE'};
 let request;try{request=JSON.parse(issue.body);}catch{return {closed:false,reason:'REQUEST_INVALID'};}
 if(request?.schema!=='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'||
    request.operation!=='process-inventory-readonly'||
    request.role!=='operating'||request.probe!=='w06-cnn-task-cadence-readonly'||
    typeof request.requestId!=='string'||!request.requestId)
  return {closed:false,reason:'OBJECTIVE_NOT_APPROVED'};
 const ids=new Set(),marker=/^<!-- zgmini-pc-process:([0-9]{1,20}):operating -->/;
 let exhausted=false;
 for(let page=1;page<=20;page++){
  const batch=await api('issues/'+issueNumber+'/comments?per_page=100&page='+page);
  if(!Array.isArray(batch))return {closed:false,reason:'COMMENT_PAGE_UNVERIFIED'};
  for(const comment of batch){
   const hit=comment.user?.id===41898282&&comment.user.login==='github-actions[bot]'&&
      typeof comment.body==='string'?comment.body.match(marker):null;
   if(hit)ids.add(hit[1]);
  }
  if(batch.length<100){exhausted=true;break;}
 }
 if(!exhausted)return {closed:false,reason:'COMMENT_HISTORY_INCOMPLETE'};
 if(ids.size!==1)return {closed:false,reason:ids.size?'AMBIGUOUS_HISTORICAL_RUN':'HISTORICAL_BOT_RECEIPT_MISSING'};
 const [runId]=ids;
 const outcome=await runProcessInventoryLifecycle(runId,api,{expectedIssueNumber:issueNumber,apply});
 return {...outcome,issueNumber,runId,mode:apply?'EXACT_BACKFILL_APPLY':'DRY_RUN'};
}
// Public comment is advisory only: never authorizes closure or execution.
export function classifyIndependentReceiptReview(issue,comments){
 const base={completion:'NOT_ASSESSED',executionAuthorized:false,closeAuthorized:false};
 if(issue?.title!=='pc-independent-job'||issue?.user?.id!==OWNER||
   issue.user.login!=='ansqhd5774-Choi'||!issue.labels?.some(l=>l.name==='pc-independent'))
  return {...base,receiptState:'OUTSIDE_SCOPE'};
 if(!Array.isArray(comments))return {...base,receiptState:'COMMENT_INVENTORY_UNVERIFIED'};
 const marker='<!-- zgmini-independent-job:'+issue.number+' -->';
 const matches=comments.filter(c=>c.user?.id===OWNER&&c.user.login==='ansqhd5774-Choi'&&
  typeof c.body==='string'&&c.body.startsWith(marker+'\n'));
 if(matches.length!==1)return {...base,receiptState:matches.length?'MULTIPLE_RECEIPTS_REVIEW':'NO_MATCHING_PUBLIC_RECEIPT'};
 const lines=matches[0].body.split('\n');
 const status=lines[1]?.match(/^Independent Controller A — (PASS|FAIL|BLOCKED|UNKNOWN|STATE_UNKNOWN|QUEUED)$/)?.[1];
 const prefix='executionRoute=INDEPENDENT_WATCHDOG; issue='+issue.number+'; code=';
 const code=lines[3]?.startsWith(prefix)?lines[3].slice(prefix.length).split(';')[0]:null;
 if(lines.length!==4||lines[2]!==''||!status||!code||!/^[A-Z0-9_]{1,100}$/.test(code))
  return {...base,receiptState:'PUBLIC_RECEIPT_UNVERIFIED'};
 return {...base,receiptState:'PUBLIC_'+status,
  reviewReason:['UNKNOWN','STATE_UNKNOWN'].includes(status)?'RECONCILE_ORIGINAL_LEDGER_NO_REPLAY':
   status==='BLOCKED'?'VERIFY_ORIGINAL_BLOCKER':status==='PASS'?'VERIFY_FULL_OBJECTIVE_EVIDENCE':'REVIEW_ORIGINAL_REQUEST'};
}
// Advisory publication state only; artifact and runtime verification are separate.
const PC_REVIEW_TITLES=new Set(['pc-job','pc-process-inventory-readonly','pc-host-inventory-readonly']);
export function classifyPcReceiptReview(issue,comments){
 const base={completion:'NOT_ASSESSED',executionAuthorized:false,closeAuthorized:false};
 if(!PC_REVIEW_TITLES.has(issue?.title)||issue?.user?.id!==OWNER||issue.user.login!=='ansqhd5774-Choi')
  return {...base,receiptState:'OUTSIDE_SCOPE'};
 if(!Array.isArray(comments))return {...base,receiptState:'COMMENT_INVENTORY_UNVERIFIED'};
 const marker=issue.title==='pc-job'?/^<!-- zgmini-pc-result:([0-9]{1,20}):([1-9][0-9]{0,2}):([1-6]) -->$/:
  issue.title==='pc-process-inventory-readonly'?/^<!-- zgmini-pc-process:([0-9]{1,20}):operating -->$/:
  /^<!-- zgmini-pc-inventory:([0-9]{1,20}):operating -->$/;
 const matches=comments.filter(c=>c.user?.id===41898282&&c.user.login==='github-actions[bot]'&&
  typeof c.body==='string'&&marker.test(c.body.split('\n')[0]));
 if(matches.length!==1)return {...base,receiptState:matches.length?'MULTIPLE_RECEIPTS_REVIEW':'NO_MATCHING_PUBLIC_RECEIPT'};
 const lines=matches[0].body.split('\n'),run=lines[0].match(marker)[1];
 const status=(issue.title==='pc-job'?lines[1]?.match(/^\*\*(PASS|FAIL|BLOCKED|UNKNOWN|STATE_UNKNOWN|PARTIAL) — [A-Z0-9_]+\*\*$/):
  lines[1]?.match(/^(?:Process inventory operating|READONLY HOST INVENTORY operating): (PASS|FAIL|BLOCKED|UNKNOWN|STATE_UNKNOWN|PARTIAL) \/ [A-Z0-9_]+;/))?.[1];
 if(!status)return {...base,receiptState:'PUBLIC_RECEIPT_UNVERIFIED'};
 const summary=issue.title==='pc-job'&&lines.slice(2,5).some(l=>l.startsWith('**전송 범위: SUMMARY_ONLY'));
 return {...base,receiptState:summary?'PUBLIC_SUMMARY_ONLY':'PUBLIC_'+status,
  runId:run,reviewReason:summary?'VERIFY_FULL_OBJECTIVE_EVIDENCE':
   ['UNKNOWN','STATE_UNKNOWN'].includes(status)?'RECONCILE_ORIGINAL_LEDGER_NO_REPLAY':
   status==='PASS'?'VERIFY_FULL_OBJECTIVE_EVIDENCE':'REVIEW_ORIGINAL_REQUEST'};
}
// Read-only inventory; never infer completion from an open Issue or its title.
export async function auditOpenLifecycle(api){
 const readPages=async resource=>{
  const rows=[],seen=new Set();
  for(let page=1;page<=20;page++){
   const batch=await api(resource+'?state=open&per_page=100&page='+page);
   if(!Array.isArray(batch)||batch.length>100)throw Error('AUDIT_PAGE_SHAPE');
   for(const row of batch){
    if(!Number.isSafeInteger(row?.number)||row.number<1||seen.has(row.number))
     throw Error('AUDIT_INVENTORY_DRIFT');
    seen.add(row.number);rows.push(row);
   }
   if(batch.length<100)return rows;
  }
  throw Error('AUDIT_COVERAGE_UNVERIFIED');
 };
 const [issueRows,pulls]=await Promise.all([readPages('issues'),readPages('pulls')]);
 const issuePrs=issueRows.filter(i=>i.pull_request).map(i=>i.number);
 const prNumbers=new Set(pulls.map(p=>p.number));
 if(issuePrs.length!==pulls.length||issuePrs.some(n=>!prNumbers.has(n)))
  throw Error('AUDIT_INVENTORY_DRIFT');
 const issues=[];
 for(const i of issueRows.filter(i=>!i.pull_request)){
  let request=null;try{request=JSON.parse(i.body);}catch{}
  const machine=typeof request?.schema==='string'&&request.schema.startsWith('ZGMINI_')&&
   typeof request.requestId==='string'&&request.requestId.length>0&&typeof request.operation==='string';
  const row={number:i.number,kind:machine?'MACHINE_REQUEST_CANDIDATE':'GENERAL_ISSUE',completion:'NOT_ASSESSED'};
  if(machine&&(i.title==='pc-independent-job'||PC_REVIEW_TITLES.has(i.title))){
   let comments=[];let complete=false;
   try{for(let page=1;page<=20;page++){
    const batch=await api('issues/'+i.number+'/comments?per_page=100&page='+page);
    if(!Array.isArray(batch)||batch.length>100)break;
    comments.push(...batch);if(batch.length<100){complete=true;break;}
   }}catch{}
   Object.assign(row,(i.title==='pc-independent-job'?classifyIndependentReceiptReview:classifyPcReceiptReview)(i,complete?comments:null));
  }
  issues.push(row);
 }
 const prs=[];
 for(const p of pulls)prs.push(await maintainPullRequest(p.number,api,{apply:false}));
 return {repository:REPO,inventoryComplete:true,operationalCompletionVerified:false,
  issueCount:issues.length,pullRequestCount:prs.length,issues,pullRequests:prs};
}
function client(){
 const token=process.env.GITHUB_TOKEN;
 return async(route,method='GET',body)=>{
  if(!token){
   const args=['api',`repos/${REPO}${route?'/'+route:''}`];
   if(method!=='GET')args.push('--method',method,'--input','-');
   return JSON.parse(execFileSync('gh',args,{encoding:'utf8',windowsHide:true,timeout:30000,
    ...(body?{input:JSON.stringify(body)}:{})}));
  }
  const r=await fetch(`https://api.github.com/repos/${REPO}${route?'/'+route:''}`,{method,
   headers:{authorization:`Bearer ${token}`,accept:'application/vnd.github+json','content-type':'application/json'},
   ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error('GITHUB_LIFECYCLE_API_'+r.status);return r.status===204?{}:r.json();
 };
}
export async function main(){
 const api=client(),args=process.argv.slice(2);let result;
 if(args[0]==='--sync'){
  if(process.env.GITHUB_ACTIONS||process.env.GITHUB_TOKEN||!/^\d+$/.test(args[1]??'')||args.length!==2||!Number.isSafeInteger(Number(args[1])))throw Error('OWNER_CLI_SYNC_REQUIRED');
  const identity=JSON.parse(execFileSync('gh',['api','user'],{encoding:'utf8',windowsHide:true,timeout:30000}));
  if(identity.id!==OWNER||!fixedRepo(await api('')))throw Error('OWNER_CLI_IDENTITY');
  result=await maintainPullRequest(Number(args[1]),api);
 }else if(args[0]==='--audit'){
  result=await auditOpenLifecycle(api);
 }else{
  const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
  if(!fixedRepo(event.repository))throw Error('REPOSITORY_IDENTITY');
  if(process.env.GITHUB_EVENT_NAME==='workflow_dispatch'){
   const raw=event.inputs?.issue_number;
   if(event.sender?.id!==OWNER||process.env.GITHUB_REF!=='refs/heads/main'||
      typeof raw!=='string'||!/^[1-9][0-9]{0,7}$/.test(raw))
    throw Error('BACKFILL_DISPATCH_IDENTITY_INVALID');
   result=await backfillProcessInventoryLifecycle(Number(raw),api,{
    apply:event.inputs?.apply==='true'
   });
  }else if(process.env.GITHUB_EVENT_NAME==='workflow_run')result=event.workflow_run?.name==='ZGMINI Operating PC Process Inventory Readonly'?await runProcessInventoryLifecycle(event.workflow_run.id,api):await runDiagnosticLifecycle(event.workflow_run.id,api);
  else if(event.sender?.id===OWNER&&event.pull_request)result=await maintainPullRequest(event.pull_request.number,api,{apply:false});
  else result={action:'NONE',reason:'OUTSIDE_OWNER_EVENT'};
 }
 console.log(JSON.stringify(result));return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{await main();}catch(e){console.log(JSON.stringify({status:'AUTOMATION_BLOCKED',reason:/^[A-Z0-9_]+$/.test(e.message)?e.message:'LIFECYCLE_EVIDENCE_UNAVAILABLE'}));process.exitCode=1;}
}
