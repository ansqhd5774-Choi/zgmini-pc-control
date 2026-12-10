import {observePcFailure,planGuardObservation,denied,JOBS,KNOWN_JOBS,NOTICE_JOB} from './public-pc-failure-observe.mjs';
import {setTimeout as sleep} from 'node:timers/promises';
const PARTIAL_RECHECK_MS=30000;
const FETCH_TIMEOUT_MS=15000;
const base='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/actions/';
export function createPublicPcReadPorts({token,fetchImpl=fetch,now=()=>performance.now(),wait=sleep}={}){
 if(typeof token!=='string'||!token||typeof fetchImpl!=='function')throw Error('READ_PORT_UNAVAILABLE');
 const deadline=now()+90000;
 const get=async (route,root=base)=>{
  const remaining=Math.floor(deadline-now());
  if(remaining<=0)throw Error('READ_DEADLINE_EXCEEDED');
  const response=await fetchImpl(root+route,{method:'GET',redirect:'error',signal:AbortSignal.timeout(Math.min(FETCH_TIMEOUT_MS,remaining)),headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
  if(!response.ok)throw Error(({401:'API_AUTHENTICATION_FAILED',403:'API_ACCESS_DENIED',404:'API_RESOURCE_NOT_FOUND',429:'API_RATE_LIMITED'})[response.status]??'API_READ_UNAVAILABLE');
  const value=await response.json();
  if(now()>=deadline)throw Error('READ_DEADLINE_EXCEEDED');
  return value;
 };
 const runPath=(id,attempt)=>{if(!Number.isSafeInteger(id)||id<1||attempt!==1)throw Error('RUN_SCOPE_DENIED');return 'runs/'+id+'/attempts/1';};
 return Object.freeze({
  getIssue:number=>{if(!Number.isSafeInteger(number)||number<1)throw Error('ISSUE_SCOPE_DENIED');return get(String(number),'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/');},
  getComments:async number=>{
   if(!Number.isSafeInteger(number)||number<1)throw Error('ISSUE_SCOPE_DENIED');
   const root='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/';
   const all=[],seen=new Set();
   for(let page=1;page<=8;page++){
    const rows=await get(String(number)+'/comments?per_page=100'+(page===1?'':'&page='+page),root);
    if(!Array.isArray(rows)||rows.length>100)throw Error('COMMENTS_INCOMPLETE');
    for(const row of rows){
     if(!Number.isSafeInteger(row?.id)||row.id<1||seen.has(row.id))throw Error('COMMENTS_INCOMPLETE');
     seen.add(row.id);all.push(row);
    }
    if(rows.length<100)return all;
   }
   throw Error('COMMENTS_INCOMPLETE');
  },
  getSourceWorkflow:async sha=>{
   if(!/^[a-f0-9]{40}$/.test(sha))throw Error('SOURCE_SCOPE_DENIED');
   const file=await get('pc-job.yml?ref='+sha,'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/contents/.github/workflows/');
   if(file?.type!=='file'||file.path!=='.github/workflows/pc-job.yml'||file.encoding!=='base64'||typeof file.content!=='string'||file.content.length>250000)throw Error('SOURCE_UNVERIFIED');
   return Buffer.from(file.content,'base64').toString('utf8');
  },
  getWorkflow:path=>{if(path!=='.github/workflows/pc-job.yml')throw Error('WORKFLOW_SCOPE_DENIED');return get('workflows/pc-job.yml');},
  getRun:(id,attempt)=>get(runPath(id,attempt)),
  getJobs:async(id,attempt)=>{
   const route=runPath(id,attempt)+'/jobs?per_page=100';
   for(let reads=1;reads<=2;reads++){
    const j=await get(route);
    const total=j?.total_count, rows=j?.jobs;
    const count=Array.isArray(rows)?rows.length:null;
    if(total===count&&[JOBS.length,KNOWN_JOBS.length].includes(total))return rows;
    // A second GET may recover a partial snapshot of either known contract.
    // Unknown names, duplicates and inventories beyond four remain denied.
    const partial=Number.isSafeInteger(total)&&total>=0&&total<=KNOWN_JOBS.length&&
      count!==null&&count<Math.max(JOBS.length,total)&&count<=total&&
      new Set(rows.map(row=>row?.name)).size===count&&
      rows.every(row=>(total===KNOWN_JOBS.length?KNOWN_JOBS:JOBS).includes(row?.name)&&row.status==='completed'&&
        ['success','failure','cancelled','skipped'].includes(row.conclusion));
    if(reads===1&&partial&&deadline-now()>=PARTIAL_RECHECK_MS+FETCH_TIMEOUT_MS){
     await wait(PARTIAL_RECHECK_MS);
     if(deadline-now()>=FETCH_TIMEOUT_MS)continue;
    }
    throw Object.assign(Error('JOBS_INCOMPLETE'),{
     totalJobCount:Number.isSafeInteger(total)&&total>=0?total:null,
     returnedJobCount:count,jobLookupReads:reads
    });
   }
  }
 });
}
export async function observeWithGithub({event,env=process.env,fetchImpl,now,wait}={}){
 try{
  const ports=createPublicPcReadPorts({token:env.GITHUB_TOKEN,fetchImpl,now,wait});
  const result=await observePcFailure({event,env,...ports});
  if(!['PUBLIC_A_CONTROLLER_GUARD_FAILED','PUBLIC_READONLY_INTAKE_FAILED'].includes(result.state)||result.sourceIssueVerified!==true)return result;
  let observation={state:'OBSERVATION_UNVERIFIED'};
  try{observation=planGuardObservation(result,await ports.getComments(result.sourceIssueCandidate));}catch{}
  let sourceRunContractVerified=false;
  if(observation.state==='OBSERVATION_CANDIDATE'){
   try{sourceRunContractVerified=verifySourceRunContract(await ports.getSourceWorkflow(event.workflow_run.head_sha),Object.hasOwn(result.jobOutcomes,NOTICE_JOB));}catch{}
  }
  return {...result,observation,sourceRunContractVerified};
 }
 catch(error){return denied('READ_PORT_SETUP',error);}
}

// Verify the correlation expression in the immutable source revision, not the current workflow.
// This is corroboration, not historical event payload proof or write authorization.
export function verifySourceRunContract(source,hasNoticeJob=false){
 if(typeof source!=='string')return false;
 const rows=source.split(/\r?\n/);
 const lines=rows.filter(line=>/^run-name\s*:/.test(line));
 const notice=rows.filter(line=>/^  owner-missing-label-notice:\s*$/.test(line));
 return lines.length===1&&lines[0]==="run-name: 'ZGMINI PC Job issue #${{ github.event.issue.number }}'"&&
  notice.length===(hasNoticeJob?1:0);
}

// Separate reporting entry point. Re-observe directly; never accept a caller-supplied plan.
export async function reportGuardObservation({event,env=process.env,fetchImpl=fetch}={}){
 const result=await observeWithGithub({event,env,fetchImpl});
 const p=result.observation;
 if(p?.state!=='OBSERVATION_CANDIDATE'||result.sourceRunContractVerified!==true)return {state:p?.state==='OBSERVATION_PRESENT'?'ALREADY_REPORTED':'REPORT_NOT_ELIGIBLE'};
 const message=result.state==='PUBLIC_READONLY_INTAKE_FAILED'?'PC 요청 접수 실패 — 실행 대기 상태가 아닙니다. STATE: INTAKE_REJECTED. 두 PC Job은 SKIPPED로 종료됐습니다. 현재 요청 검사: '+result.intakeReason+'. 일반 A 요청 제목·라벨은 pc-job이며 본문 계약을 확인합니다.':'BLOCKED — INSTALLED_PUBLIC_A_PIN_VERIFICATION_FAILED. FIRST_FAIL: INSTALLED_CONTROLLER_GUARD. Controller guard failed before host actions.';
 const body=p.marker+'\n'+message+' This is a GitHub workflow observation, not a PC execution receipt. No automatic retry or incident authorization.\nSource run: https://github.com/ansqhd5774-Choi/zgmini-pc-control/actions/runs/'+result.runId;
 try{
  const response=await fetchImpl('https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/'+p.issueNumber+'/comments',{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},body:JSON.stringify({body})});
  if(response.status!==201)return {state:'REPORT_OUTCOME_UNKNOWN'};
  const comment=await response.json();
  return {state:comment?.body===body&&comment.user?.login==='github-actions[bot]'&&Number.isSafeInteger(comment.id)&&comment.id>0?'REPORTED':'REPORT_OUTCOME_UNKNOWN'};
 }catch{return {state:'REPORT_OUTCOME_UNKNOWN'};}
}

// Reconcile an existing completed run through this same GitHub-only observer.
// The owner dispatch authenticates the caller; source identity is fetched again.
// This adapter synthesizes no run evidence and cannot retry a PC operation.
export async function reportPcFailureEvent({event,env=process.env,fetchImpl=fetch}={}){
 if(env.GITHUB_EVENT_NAME==='workflow_run')return reportGuardObservation({event,env,fetchImpl});
 const repo='ansqhd5774-Choi/zgmini-pc-control',owner='ansqhd5774-Choi',id=327938088;
 const input=event?.inputs,number=Number(input?.source_run_id);
 if(env.GITHUB_EVENT_NAME!=='workflow_dispatch'||env.GITHUB_REPOSITORY!==repo||
  env.GITHUB_REF!=='refs/heads/main'||env.GITHUB_WORKFLOW_REF!==repo+'/.github/workflows/agent-handoff-pc-failure-intake.yml@refs/heads/main'||
  env.GITHUB_ACTOR!==owner||String(env.GITHUB_ACTOR_ID)!==String(id)||env.RUNNER_ENVIRONMENT!=='github-hosted'||env.ZGMINI_OBSERVER_RUNNER_ENV!=='github-hosted'||
  event?.repository?.id!==1442936296||event.repository.full_name!==repo||event.repository.private!==false||event.repository.owner?.id!==id||event.repository.owner.login!==owner||event.sender?.id!==id||event.sender.login!==owner||
  input?.confirmation!=='observe-completed-pc-run'||!['preview','apply'].includes(input.mode)||!/^\d{1,16}$/.test(input.source_run_id??'')||!Number.isSafeInteger(number)||number<1)return {state:'REPORT_NOT_ELIGIBLE'};
 try{
  const ports=createPublicPcReadPorts({token:env.GITHUB_TOKEN,fetchImpl});
  const run=await ports.getRun(number,1);
  const source={event:{action:'completed',repository:event.repository,workflow_run:run},env:{...env,GITHUB_EVENT_NAME:'workflow_run'},fetchImpl};
  if(input.mode==='preview'){
   const result=await observeWithGithub(source);
   return {state:result.observation?.state??'REPORT_NOT_ELIGIBLE',sourceState:result.state,pcOperationalWrites:0};
  }
  return reportGuardObservation(source);
 }catch{return {state:'REPORT_OUTCOME_UNKNOWN'};}
}
