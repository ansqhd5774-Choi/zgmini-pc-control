import {createHash} from 'node:crypto';
// Historical evidence identity; does not grant execution authority.
export const LEGACY_SOURCE_CI=Object.freeze({id:416355595,path:'.github/workflows/controller-maintenance-source-tests.yml'});
export function matchesLegacySourceCI(run,headSha){
 return typeof headSha==='string'&&/^[a-f0-9]{40}$/.test(headSha)&&Number.isSafeInteger(run?.id)&&run.id>0&&run.workflow_id===LEGACY_SOURCE_CI.id&&run.path===LEGACY_SOURCE_CI.path&&run.event==='pull_request'&&run.status==='completed'&&run.conclusion==='success'&&run.repository?.id===1442936296&&run.repository?.full_name==='ansqhd5774-Choi/zgmini-pc-control'&&run.head_repository?.id===1442936296&&run.head_sha===headSha;
}

// Candidate contract validation only. Registration and operational trust are separate.
export function matchesCandidateSourceCI(run,headSha,contract){
 if(!contract||!Number.isSafeInteger(contract.id)||contract.id<=0||contract.id===LEGACY_SOURCE_CI.id||typeof contract.path!=='string'||!/^\.github\/workflows\/[a-zA-Z0-9_.-]+\.ya?ml$/.test(contract.path)||contract.path===LEGACY_SOURCE_CI.path)return false;
 return typeof headSha==='string'&&/^[a-f0-9]{40}$/.test(headSha)&&Number.isSafeInteger(run?.id)&&run.id>0&&run.workflow_id===contract.id&&run.path===contract.path&&run.event==='pull_request'&&run.status==='completed'&&run.conclusion==='success'&&run.repository?.id===1442936296&&run.repository?.full_name==='ansqhd5774-Choi/zgmini-pc-control'&&run.head_repository?.id===1442936296&&run.head_sha===headSha;
}

// Pure candidate evidence check. Callers must independently fetch exact run-attempt jobs and source bytes at the reviewed revision.
export function verifyCandidateSourceEvidence({run,headSha,contract,workflowBytes,jobs}={}){
 if(!matchesCandidateSourceCI(run,headSha,contract)||!Buffer.isBuffer(workflowBytes)||!/^[a-f0-9]{64}$/.test(contract.workflowSha256??'')||createHash('sha256').update(workflowBytes).digest('hex')!==contract.workflowSha256||!Number.isSafeInteger(run.run_attempt)||run.run_attempt<1||!Array.isArray(jobs)||!Array.isArray(contract.requiredJobs)||!contract.requiredJobs.length)return false;
 const names=new Set();
 for(const required of contract.requiredJobs){
  if(typeof required?.name!=='string'||!required.name||names.has(required.name)||!Array.isArray(required.steps)||!required.steps.length||new Set(required.steps).size!==required.steps.length)return false;
  names.add(required.name);
  const matching=jobs.filter(j=>j?.name===required.name);
  if(matching.length!==1)return false;
  const j=matching[0];
  if(j.run_id!==run.id||j.run_attempt!==run.run_attempt||j.status!=='completed'||j.conclusion!=='success'||!Array.isArray(j.steps))return false;
  for(const name of required.steps){if(typeof name!=='string'||!name)return false;const steps=j.steps.filter(x=>x?.name===name);if(steps.length!==1||steps[0].status!=='completed'||steps[0].conclusion!=='success')return false;}
 }
 return true;
}

// Read-only adapter. No operational caller is enabled by this function.
export async function readCandidateSourceEvidence({runId,headSha,contract,readRun,readAttemptJobs,readWorkflowBytes}={}){
 if(!Number.isSafeInteger(runId)||runId<=0||typeof readRun!=='function'||typeof readAttemptJobs!=='function'||typeof readWorkflowBytes!=='function')return false;
 try{
  const run=await readRun(runId);
  if(run?.id!==runId||!matchesCandidateSourceCI(run,headSha,contract)||!Number.isSafeInteger(run.run_attempt)||run.run_attempt<1)return false;
  const [listing,workflowBytes]=await Promise.all([readAttemptJobs(runId,run.run_attempt),readWorkflowBytes(contract.path,headSha)]);
  if(!Array.isArray(listing?.jobs)||listing.total_count!==listing.jobs.length)return false;
  if(!verifyCandidateSourceEvidence({run,headSha,contract,workflowBytes,jobs:listing.jobs}))return false;
  const current=await readRun(runId);
  return current?.id===runId&&current.run_attempt===run.run_attempt&&matchesCandidateSourceCI(current,headSha,contract);
 }catch{return false;}
}
