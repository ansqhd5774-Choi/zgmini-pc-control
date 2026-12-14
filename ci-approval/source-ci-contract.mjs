import {createHash} from 'node:crypto';
// Historical evidence identity; does not grant execution authority.
export const LEGACY_SOURCE_CI=Object.freeze({id:416355595,path:'.github/workflows/controller-maintenance-source-tests.yml'});
export function matchesLegacySourceCI(run,headSha){
 return typeof headSha==='string'&&/^[a-f0-9]{40}$/.test(headSha)&&Number.isSafeInteger(run?.id)&&run.id>0&&run.workflow_id===LEGACY_SOURCE_CI.id&&run.path===LEGACY_SOURCE_CI.path&&run.event==='pull_request'&&run.status==='completed'&&run.conclusion==='success'&&run.repository?.id===1442936296&&run.repository?.full_name==='ansqhd5774-Choi/zgmini-pc-control'&&run.head_repository?.id===1442936296&&run.head_sha===headSha;
}

export const REGRESSION_EVIDENCE_TEST_FILES=Object.freeze([
 'tests/ci-failure-issue.test.mjs',
 'tests/ci-approval-completed-run-intake.test.mjs',
 'tests/source-ci-contract.test.mjs',
 'tests/ci-approval-public-completed-run-observe.test.mjs',
 'tests/ci-controller-b-activation-readonly.test.mjs',
 'tests/ci-controller-b-public-workflow-pin-handoff.test.mjs',
 'tests/survey-index-checkpoint.test.mjs',
 'tests/survey-index-github-io.test.mjs',
 'tests/maintenance-request.test.mjs',
 'tests/ci-approval-github-ci-evidence.test.mjs',
 'tests/ci-approval-approval-source-integrity.test.mjs',
 'tests/ci-approval-pinned-manifest-scope.test.mjs',
 'tests/ci-approval-controller-candidate-review.test.mjs'
]);
export function computeRegressionTestContractSha256(readFile){
 if(typeof readFile!=='function')throw new TypeError('trusted file reader required');
 const rows=REGRESSION_EVIDENCE_TEST_FILES.map(path=>createHash('sha256').update(readFile(path)).digest('hex')+'  '+path);
 return createHash('sha256').update(rows.join('\n')+'\n').digest('hex');
}
// Candidate contract validation only. Registration and operational trust are separate.
export function matchesCandidateSourceCI(run,headSha,contract){
 if(!contract||!Number.isSafeInteger(contract.id)||contract.id<=0||contract.id===LEGACY_SOURCE_CI.id||typeof contract.path!=='string'||!/^\.github\/workflows\/[a-zA-Z0-9_.-]+\.ya?ml$/.test(contract.path)||contract.path===LEGACY_SOURCE_CI.path)return false;
 return typeof headSha==='string'&&/^[a-f0-9]{40}$/.test(headSha)&&Number.isSafeInteger(run?.id)&&run.id>0&&run.workflow_id===contract.id&&run.path===contract.path&&run.event==='pull_request'&&run.status==='completed'&&run.conclusion==='success'&&run.repository?.id===1442936296&&run.repository?.full_name==='ansqhd5774-Choi/zgmini-pc-control'&&run.head_repository?.id===1442936296&&run.head_sha===headSha;
}

// Pure candidate evidence check. Callers must independently fetch exact run-attempt jobs and source bytes at the reviewed revision.
export function verifyCandidateSourceEvidence({run,headSha,contract,workflowBytes,jobs}={}){
 if(!matchesCandidateSourceCI(run,headSha,contract)||!Buffer.isBuffer(workflowBytes)||workflowBytes.length===0||(typeof contract.workflowSha256==='string'?(createHash('sha256').update(workflowBytes).digest('hex')!==contract.workflowSha256):(workflowBytes.gitBlobVerified!==true))||!Number.isSafeInteger(run.run_attempt)||run.run_attempt<1||!Array.isArray(jobs)||!Array.isArray(contract.requiredJobs)||!contract.requiredJobs.length)return false;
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

// Repository-relative GET routes only; caller supplies authenticated read-only transport.
export function createCandidateEvidencePorts(getJson){
 if(typeof getJson!=='function')throw new TypeError('read-only transport required');
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 return Object.freeze({
  readRun:async id=>{if(!positive(id))throw Error('invalid run');return getJson('actions/runs/'+id);},
  readAttemptJobs:async(id,attempt)=>{
   if(!positive(id)||!positive(attempt))throw Error('invalid attempt');
   const jobs=[];let total;
   for(let page=1;page<=100;page++){
    const x=await getJson('actions/runs/'+id+'/attempts/'+attempt+'/jobs?per_page=100&page='+page);
    if(!Number.isSafeInteger(x?.total_count)||x.total_count<0||!Array.isArray(x.jobs)||(total!==undefined&&total!==x.total_count))throw Error('incomplete jobs');
    total=x.total_count;jobs.push(...x.jobs);
    if(jobs.length===total)return {total_count:total,jobs};
    if(!x.jobs.length||jobs.length>total)throw Error('incomplete jobs');
   }throw Error('pagination limit');
  },
  readWorkflowBytes:async(path,sha)=>{
   if(typeof path!=='string'||!/^\.github\/workflows\/[a-zA-Z0-9_.-]+\.ya?ml$/.test(path)||!/^[a-f0-9]{40}$/.test(sha))throw Error('invalid source');
   const x=await getJson('contents/'+path+'?ref='+sha);
   if(x?.type!=='file'||x.path!==path||x.encoding!=='base64'||typeof x.content!=='string'||!/^[a-f0-9]{40}$/.test(x.sha??''))throw Error('invalid source response');
   const bytes=Buffer.from(x.content,'base64');
   if(createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex')!==x.sha)throw Error('source blob mismatch');
   Object.defineProperty(bytes,'gitBlobVerified',{value:true});
   return bytes;
  }
 });
}

// Shared historical lookup route; does not promote a candidate CI to operational trust.
export function legacySourceRunsRoute(headSha){
 if(typeof headSha!=='string'||!/^[a-f0-9]{40}$/.test(headSha))throw Error('invalid source head');
 return 'actions/workflows/'+LEGACY_SOURCE_CI.id+'/runs?head_sha='+headSha+'&event=pull_request&status=success&per_page=100';
}

// Candidate discovery is read-only; the contract is supplied by a trusted caller.
export function candidateSourceRunsRoute(headSha,contract){
 if(typeof headSha!=='string'||!/^[a-f0-9]{40}$/.test(headSha)||!Number.isSafeInteger(contract?.id)||contract.id<=0||contract.id===LEGACY_SOURCE_CI.id)throw Error('invalid candidate source');
 return 'actions/workflows/'+contract.id+'/runs?head_sha='+headSha+'&event=pull_request&status=success&per_page=100';
}

// Read-only discovery and verification; never an operational authorization.
export async function discoverCandidateSourceEvidence({headSha,contract,getJson}={}){
 try{
  const ports=createCandidateEvidencePorts(getJson);
  const listing=await getJson(candidateSourceRunsRoute(headSha,contract));
  if(!Array.isArray(listing?.workflow_runs))return null;
  const runs=listing.workflow_runs.filter(r=>matchesCandidateSourceCI(r,headSha,contract)).sort((a,b)=>b.id-a.id);
  for(const run of runs){if(await readCandidateSourceEvidence({runId:run.id,headSha,contract,...ports}))return Object.freeze({runId:run.id,headSha,workflowId:contract.id});}
  return null;
 }catch{return null;}
}

// Reviewed candidate identity; registration alone does not authorize effects.
export const REVIEWED_CANDIDATE_SOURCE_CI=Object.freeze({id:434245006,path:'.github/workflows/intake-focused-regression.yml',requiredJobs:Object.freeze([Object.freeze({name:'regression',steps:Object.freeze(['Run focused source regression','Run existing Controller approval evidence regression'])})])});


// Classify changed paths for CI selection only. This never waives immutable
// source pins or approval checks; unknown paths conservatively require source CI.
export function classifySourceChangeImpact(paths){
 if(!Array.isArray(paths)||!paths.length||paths.some(p=>typeof p!=='string'||!p||p.startsWith('/')||p.split('/').includes('..')))return Object.freeze({valid:false,impact:'unknown',requiresSourceCI:true,requiresApprovalReview:true});
 const isDoc=p=>p==='README'||p.startsWith('README.')||p.startsWith('docs/');
 const isMetadata=p=>p==='LICENSE'||p.startsWith('LICENSE.')||p==='NOTICE'||p.startsWith('NOTICE.')||(/^\.github\/(ISSUE_TEMPLATE|PULL_REQUEST_TEMPLATE)\/.+\.md$/i.test(p));
 const docsOnly=paths.every(p=>isDoc(p)||isMetadata(p));
 return Object.freeze({valid:true,impact:docsOnly?'documentation':'executable-or-policy',requiresSourceCI:!docsOnly,requiresApprovalReview:!docsOnly,changedPaths:paths.length});
}


// Validate a downloaded regression summary against GitHub's authoritative run
// and artifact metadata. This is test evidence only, never an approval.
export function verifyRegressionArtifactEvidence({summary,artifact,run,repository,headSha,testContractSha256,now=Date.now()}={}){
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
 const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 if(!summary||!artifact||!run||typeof repository!=='string'||!repository)return false;
 if(summary.schema!=='zgmini.regression-evidence.v1'||summary.repository!==repository||run.repository?.full_name!==repository)return false;
 if(!Number.isSafeInteger(summary.runId)||summary.runId<=0||summary.runId!==run.id||!Number.isSafeInteger(summary.runAttempt)||summary.runAttempt<=0||summary.runAttempt!==run.run_attempt)return false;
 if(!sha(summary.commit)||summary.commit!==run.head_sha||!sha(headSha)||headSha!==run.head_sha)return false;
 if(!digest(summary.testContractSha256)||summary.testContractSha256!==testContractSha256||!digest(testContractSha256))return false;
 if(summary.conclusion!=='success'||run.status!=='completed'||run.conclusion!=='success')return false;
 if(artifact.expired!==false||artifact.name!=='regression-evidence-'+run.id+'-'+run.run_attempt||artifact.workflow_run?.id!==run.id||artifact.workflow_run?.head_sha!==run.head_sha)return false;
 if(!Number.isSafeInteger(artifact.id)||artifact.id<=0)return false;
 if(!Number.isFinite(now)||!Number.isFinite(Date.parse(artifact.expires_at??''))||Date.parse(artifact.expires_at)<=now)return false;
 return true;
}

export async function readAndVerifyRegressionArtifactEvidence({runId,headSha,repository='ansqhd5774-Choi/zgmini-pc-control',readRun,readArtifact,readSummary,readTestContractSha256,now=Date.now()}={}){
 if(!Number.isSafeInteger(runId)||runId<=0||typeof readRun!=='function'||typeof readArtifact!=='function'||typeof readSummary!=='function'||typeof readTestContractSha256!=='function')return false;
 try{
  const run=await readRun(runId);
  if(run?.id!==runId||run.repository?.full_name!==repository||run.head_sha!==headSha)return false;
  const [artifact,testContractSha256]=await Promise.all([readArtifact(runId,run.run_attempt),readTestContractSha256(headSha)]);
  if(!artifact||artifact.workflow_run?.id!==runId||artifact.workflow_run?.head_sha!==headSha)return false;
  const summary=await readSummary(artifact.id);
  return verifyRegressionArtifactEvidence({summary,artifact,run,repository,headSha,testContractSha256,now});
 }catch{return false;}
}

export async function discoverReusableRegressionArtifactEvidence({headSha,repository='ansqhd5774-Choi/zgmini-pc-control',workflowId=434245006,listRuns,readRun,readArtifact,readSummary,readTestContractSha256,now=Date.now()}={}){
 if(typeof headSha!=='string'||!/^[a-f0-9]{40}$/.test(headSha)||typeof listRuns!=='function')return null;
 try{
  const listing=await listRuns(headSha);
  if(!Array.isArray(listing?.workflow_runs))return null;
  const candidates=listing.workflow_runs.filter(x=>x?.head_sha===headSha&&x?.repository?.full_name===repository&&x?.workflow_id===workflowId&&x?.status==='completed'&&x?.conclusion==='success'&&Number.isSafeInteger(x.id)&&x.id>0).sort((a,b)=>b.id-a.id);
  for(const candidate of candidates){
   const valid=await readAndVerifyRegressionArtifactEvidence({runId:candidate.id,headSha,repository,readRun,readArtifact,readSummary,readTestContractSha256,now});
   if(valid)return Object.freeze({runId:candidate.id,headSha,repository,workflowId:candidate.workflow_id,reusable:true});
  }
  return null;
 }catch{return null;}
}
