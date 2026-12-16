// Existing Node CI evidence only. No workflow execution or Writer changes.
import {existingGhGet,createPrFilesAdapter} from './recipe-github-r1.mjs';
import {executeRecipe} from './recipe-execution-r1.mjs';
const repo='ansqhd5774-Choi/zgmini',workflow='.github/workflows/node.js.yml';
const SHA=/^[a-f0-9]{40}$/;
const required=['Provider connection regression tests','Regression tests','PC publication recovery tests'];
const positive=n=>Number.isSafeInteger(n)&&n>0;
const fail=(failureClass='LOGIC_OR_ENV_ERROR')=>({status:'FAIL',failureClass});
const ciId='GH-WRITER-SOURCE-TEST-R1',prId='GH-PR-FILES-SHA-R1';
export function createWriterCiAdapter({get=existingGhGet}={}){
 const counters={apiCalls:0};
 const read=async p=>{counters.apiCalls++;return get(p);};
 return {effectClass:'READ_ONLY',parallelSafe:false,counters,async run(x){
  if(x?.repository!==repo||!SHA.test(x.targetSha??'')||!positive(x.runId)||!positive(x.jobId)||!Array.isArray(x.requiredSteps)||x.requiredSteps.length!==required.length||!required.every(n=>x.requiredSteps.includes(n)))return fail('INPUT_FORMAT_ERROR');
  const root='repos/'+repo;
  const run=await read(root+'/actions/runs/'+x.runId);
  if(run?.id!==x.runId||run.head_sha!==x.targetSha||run.path!==workflow||run.status!=='completed'||run.conclusion!=='success'||!positive(run.run_attempt))return fail();
  const job=await read(root+'/actions/jobs/'+x.jobId);
  if(job?.id!==x.jobId||job.run_id!==x.runId||job.run_attempt!==run.run_attempt||job.head_sha!==x.targetSha||job.name!=='check'||job.status!=='completed'||job.conclusion!=='success'||!Array.isArray(job.steps))return fail();
  const steps=required.map(name=>job.steps.filter(s=>s.name===name));
  if(steps.some(s=>s.length!==1||s[0].status!=='completed'||s[0].conclusion!=='success'))return fail();
  const checks=await read(root+'/commits/'+x.targetSha+'/check-runs?per_page=100');
  const match=checks?.check_runs?.filter(c=>c.id===x.jobId&&c.head_sha===x.targetSha&&c.name===job.name&&c.app?.slug==='github-actions'&&c.status==='completed'&&c.conclusion==='success'&&c.details_url==='https://github.com/'+repo+'/actions/runs/'+x.runId+'/job/'+x.jobId);
  if(!Array.isArray(match)||match.length!==1)return fail();
  const f=await read(root+'/contents/'+workflow+'?ref='+x.targetSha);
  if(f?.type!=='file'||f.path!==workflow||!SHA.test(f.sha??''))return fail();
  return {status:'PASS',keyOutput:{exactTestedSha:x.targetSha,testResults:{jobConclusion:'success',steps:required.map(name=>({name,conclusion:'success'}))},workflowBlob:f.sha,scopeVerified:true}};
 }};
}
// Candidate CI and merge may differ (squash). Do not imply CI tested merge SHA.
// Explicit independent identities and exact PR head binding are required.
export async function auditWriterSource({index,inputs,store,get=existingGhGet}){
 if(inputs?.repository!==repo||!positive(inputs.prNumber)||!SHA.test(inputs.expectedMergeSha??'')||!SHA.test(inputs.targetSha??''))throw Error('INVALID_WRITER_AUDIT_INPUT');
 const p=createPrFilesAdapter({get}),c=createWriterCiAdapter({get});
 const original=p.run;
 let bindingCalls=0;
 p.run=async x=>{
  bindingCalls++;
  const pr=await get('repos/'+repo+'/pulls/'+x.prNumber);
  if(pr?.head?.sha!==inputs.targetSha||pr?.head?.repo?.full_name!==repo)return fail();
  return original(x);
 };
 const oldReuse=p.reuse;
 p.reuse=async (old,x)=>{
  bindingCalls++;
  const pr=await get('repos/'+repo+'/pulls/'+x.prNumber);
  return pr?.head?.sha===inputs.targetSha&&pr?.head?.repo?.full_name===repo&&await oldReuse(old,x);
 };
 const bind=keys=>Object.fromEntries(keys.map(key=>[key,{from:'input',key}]));
 const recipe={schema:'ZGMINI_SHARED_SKILL_EXECUTION_R1',id:'writer-source-audit-r1',steps:[
  {stepId:'pr',skillId:prId,dependsOn:[],bindings:bind(['repository','prNumber','expectedMergeSha']),keyOutput:['merged','mergeCommitSha','changedFiles','files','complete']},
  {stepId:'ci',skillId:ciId,dependsOn:['pr'],bindings:bind(['repository','targetSha','runId','jobId','requiredSteps']),keyOutput:['exactTestedSha','testResults','workflowBlob','scopeVerified']}
 ]};
 const result=await executeRecipe({recipe,index,inputs,adapters:{[prId]:p,[ciId]:c},checkpoint:store.load(),save:store.save});
 return {...result,githubApiCalls:p.counters.apiCalls+c.counters.apiCalls+bindingCalls};
}
