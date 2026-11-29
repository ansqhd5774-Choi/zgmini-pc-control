#!/usr/bin/env node
// Read-only observer of the current Public Intake focused regression workflow.
// This replaces the retired Controller Maintenance Source workflow identity.
// It never grants approval, dispatches work, or accesses self-hosted runners.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const REPO='ansqhd5774-Choi/zgmini-pc-control',REPO_ID=1442936296;
const OWNER='ansqhd5774-Choi',OWNER_ID=327938088;
const INTAKE_WORKFLOW_ID=434245006;
const INTAKE_PATH='.github/workflows/intake-focused-regression.yml';
const INTAKE_WORKFLOW_BLOB='ae4d323bbc97c3d8f0cd7edd1c868b691dc33505';
export const PUBLIC_INTAKE_REGRESSION=Object.freeze({
 id:INTAKE_WORKFLOW_ID,path:INTAKE_PATH,blobSha:INTAKE_WORKFLOW_BLOB
});
const REQUIRED_STEPS=Object.freeze([
 'Run focused source regression',
 'Run existing Controller approval evidence regression',
 'Run maintenance preflight regression',
 'Create regression evidence summary',
 'Upload regression evidence summary'
]);
const isSha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const isId=v=>Number.isSafeInteger(v)&&v>0;
const isPublicRepo=r=>r?.id===REPO_ID&&r.full_name===REPO&&
 r.private===false&&r.owner?.id===OWNER_ID&&r.owner.login===OWNER;
const result=(state,code,extra={})=>Object.freeze({
 schema:'ZGMINI_PUBLIC_INTAKE_REGRESSION_OBSERVATION_V1',state,code,
 sourceOnly:true,approvalVerified:false,canPublish:false,canExecute:false,
 selfHostedAuthorized:false,controllerBAuthorized:false,
 operationalWrites:0,providerCalls:0,d1Writes:0,...extra
});
const validRun=r=>isId(r?.id)&&isId(r.run_attempt)&&
 r.workflow_id===INTAKE_WORKFLOW_ID&&r.path===INTAKE_PATH&&
 r.event==='pull_request'&&isSha(r.head_sha)&&
 r.status==='completed'&&r.conclusion==='success'&&
 isPublicRepo(r.repository)&&r.head_repository?.id===REPO_ID&&
 r.head_repository.full_name===REPO;

function exactIntakeJobProof(data,runId){
 if(!data||data.total_count!==1||!Array.isArray(data.jobs)||data.jobs.length!==1)
  return false;
 const matches=data.jobs.filter(j=>j?.name==='regression');
 if(matches.length!==1)return false;
 const [job]=matches;
 if(!isId(job.id)||job.run_id!==runId||job.status!=='completed'||
    job.conclusion!=='success'||!Array.isArray(job.steps))return false;
 for(const name of REQUIRED_STEPS){
  const steps=job.steps.filter(x=>x?.name===name);
  if(steps.length!==1||steps[0].status!=='completed'||steps[0].conclusion!=='success')
   return false;
 }
 return true;
}
export function exactReviewedIntakeWorkflow(file){
 if(file?.type!=='file'||file.path!==INTAKE_PATH||file.encoding!=='base64'||
    file.sha!==INTAKE_WORKFLOW_BLOB||typeof file.content!=='string'||
    file.content.length>200000)return false;
 const bytes=Buffer.from(file.content,'base64');
 if(bytes.length<1||bytes.length>120000)return false;
 const gitBlob=createHash('sha1')
  .update(Buffer.from('blob '+bytes.length)).update(Buffer.from([0]))
  .update(bytes).digest('hex');
 return gitBlob===INTAKE_WORKFLOW_BLOB;
}
export function inspectPublicSourceRunEvidence({run,jobs,workflow}={}){
 if(!validRun(run))
  return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_API_MISMATCH');
 if(!exactIntakeJobProof(jobs,run.id))
  return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_JOB_EVIDENCE_UNVERIFIED');
 if(!exactReviewedIntakeWorkflow(workflow))
  return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_WORKFLOW_BLOB_UNVERIFIED');
 const job=jobs.jobs.find(j=>j.name==='regression');
 return result('OBSERVED_ONLY','PUBLIC_INTAKE_REGRESSION_OBSERVED', {
  runId:run.id,attempt:run.run_attempt,headSha:run.head_sha,
  workflowId:INTAKE_WORKFLOW_ID,regressionJobId:job.id,
  reviewedWorkflowBlobSha:INTAKE_WORKFLOW_BLOB
 });
}
export async function observePublicSourceCompletion({event,env,getRun,getJobs,getWorkflow}={}){
 if(env?.GITHUB_EVENT_NAME!=='workflow_run'||
    env.GITHUB_REPOSITORY!==REPO||env.GITHUB_REF!=='refs/heads/main'||
    env.RUNNER_ENVIRONMENT!=='github-hosted'||!isSha(env.GITHUB_SHA)||
    event?.action!=='completed'||!isPublicRepo(event.repository)||
    !validRun(event.workflow_run))
  return result('IGNORED','PUBLIC_INTAKE_REGRESSION_EVENT_NOT_ELIGIBLE');
 if(typeof getRun!=='function'||typeof getJobs!=='function'||typeof getWorkflow!=='function')
  return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_READ_PORT_MISSING');
 const expected=event.workflow_run;
 try{
  const run=await getRun(expected.id);
  if(!validRun(run)||run.id!==expected.id||
     run.run_attempt!==expected.run_attempt||run.head_sha!==expected.head_sha)
   return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_API_MISMATCH');
  const [jobs,workflow]=await Promise.all([
   getJobs(run.id,run.run_attempt),getWorkflow(INTAKE_PATH,run.head_sha)
  ]);
  return inspectPublicSourceRunEvidence({run,jobs,workflow});
 }catch{return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_API_READ_FAILED');}
}
export async function runPublicSourceCompletion(env=process.env){
 let event;
 try{
  const loc=env.GITHUB_EVENT_PATH;
  if(typeof loc!=='string'||!loc)throw Error('NO_EVENT');
  const stat=fs.lstatSync(loc);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size<2||stat.size>1_000_000)
   throw Error('EVENT_FORMAT');
  event=JSON.parse(fs.readFileSync(loc,'utf8'));
 }catch{return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_EVENT_FILE_UNAVAILABLE');}
 const token=env.GITHUB_TOKEN;
 if(typeof token!=='string'||!token||token.length>2048)
  return result('EVIDENCE_MISSING','PUBLIC_INTAKE_REGRESSION_READ_TOKEN_UNAVAILABLE');
 const fetchJson=async route=>{
  const reply=await fetch('https://api.github.com/repos/'+REPO+'/'+route,{
   method:'GET',signal:AbortSignal.timeout(15000),
   headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,
    'X-GitHub-Api-Version':'2022-11-28'}});
  if(!reply.ok)throw Error('GITHUB_READ_FAILED');
  const body=await reply.text();
  if(body.length>400000)throw Error('GITHUB_READ_SIZE');
  return JSON.parse(body);
 };
 return observePublicSourceCompletion({event,env,
  getRun:async id=>{
   if(!isId(id))throw Error('RUN_ID_DENIED');
   return fetchJson('actions/runs/'+id);
  },
  getJobs:async(id,attempt)=>{
   if(!isId(id)||!isId(attempt))throw Error('JOB_LOOKUP_ID_DENIED');
   return fetchJson('actions/runs/'+id+'/attempts/'+attempt+'/jobs?per_page=100');
  },
  getWorkflow:async(path,revision)=>{
   if(path!==INTAKE_PATH||!isSha(revision))throw Error('WORKFLOW_LOOKUP_DENIED');
   return fetchJson('contents/'+path+'?ref='+revision);
  }
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const outcome=await runPublicSourceCompletion();
 process.stdout.write(JSON.stringify(outcome)+'\n');
 if(outcome.state!=='OBSERVED_ONLY')process.exitCode=1;
}
