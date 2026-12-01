import {observePcFailure,planGuardObservation} from './public-pc-failure-observe.mjs';
const base='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/actions/';
export function createPublicPcReadPorts({token,fetchImpl=fetch}={}){
 if(typeof token!=='string'||!token||typeof fetchImpl!=='function')throw Error('READ_PORT_UNAVAILABLE');
 const get=async (route,root=base)=>{
  const response=await fetchImpl(root+route,{method:'GET',redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
  if(!response.ok)throw Error('READ_UNAVAILABLE');
  return response.json();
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
  return {...result,observation};
 }
 catch{return {state:'EVIDENCE_UNVERIFIED',pcOperationalWrites:0,automaticPcRetries:0,incidentAuthorized:false};}
}
