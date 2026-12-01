import {observePcFailure,planGuardObservation} from './public-pc-failure-observe.mjs';
const base='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/actions/';
export function createPublicPcReadPorts({token,fetchImpl=fetch,now=()=>performance.now()}={}){
 if(typeof token!=='string'||!token||typeof fetchImpl!=='function')throw Error('READ_PORT_UNAVAILABLE');
 const deadline=now()+90000;
 const get=async (route,root=base)=>{
  const remaining=Math.floor(deadline-now());
  if(remaining<=0)throw Error('READ_DEADLINE_EXCEEDED');
  const response=await fetchImpl(root+route,{method:'GET',redirect:'error',signal:AbortSignal.timeout(Math.min(15000,remaining)),headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
  if(!response.ok)throw Error('READ_UNAVAILABLE');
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
  getJobs:async(id,attempt)=>{const j=await get(runPath(id,attempt)+'/jobs?per_page=100');if(j.total_count!==3||!Array.isArray(j.jobs)||j.jobs.length!==3)throw Error('JOBS_INCOMPLETE');return j.jobs;}
 });
}
export async function observeWithGithub({event,env=process.env,fetchImpl}={}){
 try{
  const ports=createPublicPcReadPorts({token:env.GITHUB_TOKEN,fetchImpl});
  const result=await observePcFailure({event,env,...ports});
  if(result.state!=='PUBLIC_A_CONTROLLER_GUARD_FAILED'||result.sourceIssueVerified!==true)return result;
  let observation={state:'OBSERVATION_UNVERIFIED'};
  try{observation=planGuardObservation(result,await ports.getComments(result.sourceIssueCandidate));}catch{}
  let sourceRunContractVerified=false;
  if(observation.state==='OBSERVATION_CANDIDATE'){
   try{sourceRunContractVerified=verifySourceRunContract(await ports.getSourceWorkflow(event.workflow_run.head_sha));}catch{}
  }
  return {...result,observation,sourceRunContractVerified};
 }
 catch{return {state:'EVIDENCE_UNVERIFIED',pcOperationalWrites:0,automaticPcRetries:0,incidentAuthorized:false};}
}

// Verify the correlation expression in the immutable source revision, not the current workflow.
// This is corroboration, not historical event payload proof or write authorization.
export function verifySourceRunContract(source){
 if(typeof source!=='string')return false;
 const lines=source.split(/\r?\n/).filter(line=>/^run-name\s*:/.test(line));
 return lines.length===1&&lines[0]==="run-name: 'ZGMINI PC Job issue #${{ github.event.issue.number }}'";
}
