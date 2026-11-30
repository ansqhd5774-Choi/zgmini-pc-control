// Advisory branch maintenance and exact standalone diagnostic closure.
// Trusted Main only; never checks out PR code or dispatches PC operations.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {verifyPcJobReceiptPair} from '../controller/issue-lifecycle-review-evidence.mjs';
import {classifyIssueCompletion,approvedDiagnosticCodes} from '../controller/issue-lifecycle-eligibility.mjs';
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
 if(pr.mergeable===false)return {action:'NONE',reason:behind===0?
  'MERGE_METADATA_PENDING_RECONCILE':'CONFLICT_FILES_NEED_RESOLUTION',behind};
 if(behind>0&&pr.mergeable===true)return {action:'UPDATE_BRANCH',reason:'PRESERVE_HISTORY_MERGE_MAIN',behind,expectedHead:pr.head.sha};
 const green=checks.length>0&&checks.every(c=>c.status==='completed'&&['success','neutral','skipped'].includes(c.conclusion));
 return {action:'NONE',behind,reason:pr.draft?(green?'READY_CANDIDATE_IMPLEMENTATION_REVIEW':'DRAFT_KEEP'):
  green?'CHECKS_PASS':checks.some(c=>c.status!=='completed')?'CHECKS_RUNNING':'CHECKS_REQUIRE_ATTENTION'};
}
export async function maintainPullRequest(number,api,{apply=true}={}){
 const pr=await api(`pulls/${number}`);
 if(classifyPullRequest(pr,{behind_by:0}).reason==='OUTSIDE_SOURCE_PR_SCOPE')
  return {number,action:'NONE',reason:'OUTSIDE_SOURCE_PR_SCOPE'};
 const comparison=await api(`compare/${pr.base?.sha}...${pr.head?.sha}`);
 const checks=await api(`commits/${pr.head?.sha}/check-runs?per_page=100`);
 const plan=classifyPullRequest(pr,comparison,checks.check_runs??[]);
 if(!apply||plan.action!=='UPDATE_BRANCH')return {number,...plan};
 const fresh=await api(`pulls/${number}`);
 if(fresh.head?.sha!==plan.expectedHead||fresh.state!=='open')return {number,action:'NONE',reason:'HEAD_CHANGED_REUSE_NEW_EVENT'};
 try{
  await api(`pulls/${number}/update-branch`,'PUT',{expected_head_sha:plan.expectedHead});
  return {number,...plan,submitted:true,ciForNewHead:'PENDING'};
 }catch{return {number,action:'NONE',reason:'UPDATE_NOT_CONFIRMED_RECONCILE_HEAD',behind:plan.behind};}
}
export async function closeVerifiedDiagnostic(proof,api){
 const decision=classifyIssueCompletion(proof);
 if(!decision.closeAuthorized)return {closed:false,reason:decision.reason};
 const number=proof.issue.number,fresh=await api(`issues/${number}`);
 if(fresh.title!=='pc-job'||fresh.state!=='open'||fresh.body!==proof.issue.body||
  fresh.user?.id!==OWNER||fresh.pull_request||!fresh.labels?.some(l=>l.name==='pc-job'))
  return {closed:false,reason:'LIVE_OBJECTIVE_CHANGED'};
 try{await api(`issues/${number}`,'PATCH',{state:'closed',state_reason:'completed'});}
 catch{ /* A possibly completed PATCH is reconciled, never repeated. */ }
 const observed=await api(`issues/${number}`);
 return {number,closed:observed.state==='closed'&&observed.body===proof.issue.body,
  reason:observed.state==='closed'?'EXACT_DIAGNOSTIC_COMPLETED':'CLOSE_OUTCOME_UNKNOWN_NO_RETRY'};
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
  try{json=await read('json');txt=await read('txt');result=JSON.parse(json);}catch{continue;}
  if(!approvedDiagnosticCodes.includes(result.operation))continue;
  // Match only the original machine request linked to this exact result.
  const pages=async route=>{
   const rows=[];for(let page=1;page<=20;page++){
    const part=await api(route+`&page=${page}`);if(!Array.isArray(part))throw Error('LIFECYCLE_PAGE_SHAPE');
    rows.push(...part);if(part.length<100)return rows;
   }throw Error('LIFECYCLE_PAGE_COVERAGE_UNVERIFIED');
  };
  const candidates=await pages(`issues?state=open&labels=pc-job&creator=ansqhd5774-Choi&per_page=100`);
  const issue=candidates.find(i=>{try{return JSON.parse(i.body).requestId===result.requestId;}catch{return false;}});
  if(!issue)continue;
  const comments=await pages(`issues/${issue.number}/comments?per_page=100`);
  const marker=`<!-- zgmini-pc-result:${runId}:1:${seat} -->`;
  const comment=comments.find(c=>c.user?.id===41898282&&c.user.login==='github-actions[bot]'&&c.body?.includes(marker)&&c.body.includes(json)&&c.body.includes(txt));
  const pair=verifyPcJobReceiptPair({issue,run,comment,jsonText:json,txtText:txt,attempt:1,seat:Number(seat)});
  if(!pair.verified)continue;
  const freshRun=await api(`actions/runs/${runId}`);
  if(freshRun.run_attempt!==1||freshRun.status!=='completed'||freshRun.conclusion!=='success')continue;
  const request=JSON.parse(issue.body);
  const proof={issue,request,result,evidence:pair.evidence,
   intent:{autoCloseEnabled:true,kind:'SINGLE_READONLY_DIAGNOSTIC',requestId:request.requestId,
    objectiveSatisfied:true,approvedByIndependentPolicy:true}};
  results.push(await closeVerifiedDiagnostic(proof,api));
 }
 return {results};
}
function client(){
 const token=process.env.GITHUB_TOKEN;
 return async(route,method='GET',body)=>{
  if(!token){
   const args=['api',`repos/${REPO}/${route}`];
   if(method!=='GET')args.push('--method',method,'--input','-');
   return JSON.parse(execFileSync('gh',args,{encoding:'utf8',windowsHide:true,timeout:30000,
    ...(body?{input:JSON.stringify(body)}:{})}));
  }
  const r=await fetch(`https://api.github.com/repos/${REPO}/${route}`,{method,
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
  const rows=await api('pulls?state=open&per_page=100');result=[];
  for(const p of rows)result.push(await maintainPullRequest(p.number,api,{apply:false}));
 }else{
  const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
  if(!fixedRepo(event.repository))throw Error('REPOSITORY_IDENTITY');
  if(process.env.GITHUB_EVENT_NAME==='workflow_run')result=await runDiagnosticLifecycle(event.workflow_run.id,api);
  else if(event.sender?.id===OWNER&&event.pull_request)result=await maintainPullRequest(event.pull_request.number,api,{apply:false});
  else result={action:'NONE',reason:'OUTSIDE_OWNER_EVENT'};
 }
 console.log(JSON.stringify(result));return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{await main();}catch(e){console.log(JSON.stringify({status:'AUTOMATION_BLOCKED',reason:/^[A-Z0-9_]+$/.test(e.message)?e.message:'LIFECYCLE_EVIDENCE_UNAVAILABLE'}));process.exitCode=1;}
}
