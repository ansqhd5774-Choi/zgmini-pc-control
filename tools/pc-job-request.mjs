// Canonical existing A-request client. Local validation never grants authority.
import fs from 'node:fs';
import {PUBLIC_READBACK_OPERATION} from '../controller/public-readback-request-contract.mjs';
import {createHash} from 'node:crypto';
import {CLINE_DEVELOPMENT_CAPABILITIES as caps, validateDevelopmentRequest} from '../controller/cline-development-request-contract.mjs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {validatePreimageApproval} from '../controller/preimage-manifest-contract.mjs';
import {assessPublicPcJobCandidate} from './public-pc-job-candidate.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',owner={login:'ansqhd5774-Choi',id:327938088};
// Local preflight only: never grants execution authority.
export function validateRequiredStages(requiredStages){
 if(!Array.isArray(requiredStages)||requiredStages.length===0||requiredStages.some(s=>s!=='proposal'))throw Error('DEVELOPMENT_CAPABILITY_UNSUPPORTED');
}
export function validateProposalPreparation(request, bytes, requiredStages=['proposal']){
 validateRequiredStages(requiredStages);
 if(!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>65536)throw Error('DEVELOPMENT_MANIFEST_BYTES');
 if(createHash('sha256').update(bytes).digest('hex')!==request.developmentManifestSha256)throw Error('DEVELOPMENT_MANIFEST_HASH');
 let m;
 try{m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw Error('DEVELOPMENT_MANIFEST_JSON');}
 if(m?.schema!=='ZGMINI_CLINE_APPROVAL_V1'||m.status!=='APPROVED'||m.scope!=='PROPOSAL_ONLY'||Object.keys(m).length!==5)throw Error('DEVELOPMENT_MANIFEST_SCOPE');
 const q=m.request;
 if(q?.requestId!==request.requestId||q.sourceRepository!==request.sourceRepository||q.sourceSha!==request.sourceSha||q.targetBranch!==request.sourceBranch)throw Error('DEVELOPMENT_MANIFEST_BINDING');
 const result=validateDevelopmentRequest(q,m.spec);
 if(result.status!=='CONTRACT_VALID')throw Error(result.errorCode);
 return {state:'PROPOSAL_PREPARED_NOT_EXECUTED',capabilities:caps};
}
export function buildPcJobIssue(request,{requiredStages=['proposal']}={}){
 if(request.operation===caps.operation)validateRequiredStages(requiredStages);
 const issue={number:1,title:'pc-job',state:'open',user:owner,labels:[{name:'pc-job'}],body:JSON.stringify(request)};
 const review=assessPublicPcJobCandidate({event:{action:'opened',sender:owner,repository:{id:1442936296,full_name:repo,private:false,visibility:'public',owner},issue},env:{GITHUB_REPOSITORY:repo,GITHUB_EVENT_NAME:'issues',RUNNER_ENVIRONMENT:'github-hosted',GITHUB_ACTOR:owner.login,GITHUB_SHA:'0'.repeat(40)}});
 if(review.status!=='CANDIDATE_ONLY')throw Error(review.code+(review.contractReason?':'+review.contractReason:''));
 return {repository:repo,title:'pc-job',labels:['pc-job'],body:issue.body};
}
export function classifyPcJobRun(run,jobs){
 if(!run||!Array.isArray(jobs))return 'STATE_UNKNOWN';
 if(run.status!=='completed')return jobs.some(j=>['approved-pc-job','public-approved-a'].includes(j.name)&&j.status==='in_progress')?'PC_JOB_RUNNING':run.status==='queued'?'WORKFLOW_QUEUED':'WORKFLOW_RUNNING';
 const host=jobs.filter(j=>['approved-pc-job','public-approved-a'].includes(j.name));
 if(host.length!==2)return 'STATE_UNKNOWN';
 if(host.every(j=>j.conclusion==='skipped'))return jobs.some(j=>j.name==='public-readonly-intake'&&j.conclusion==='failure')?'INTAKE_REJECTED':'NOT_STARTED';
 return run.conclusion==='success'?'WORKFLOW_COMPLETED_RESULT_REQUIRED':'WORKFLOW_FAILED_RESULT_REQUIRED';
}
const github=(route,method='GET',body)=>JSON.parse(execFileSync('gh',['api',route,'--method',method,...(body?['--input','-']:[])],{input:body?JSON.stringify(body):undefined,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:4000000,stdio:['pipe','pipe','pipe']}));
export function submitPcJob(request,{api=github,requiredStages=['proposal']}={}){
 const payload=buildPcJobIssue(request,{requiredStages}),user=api('user','GET');
 if(user.id!==owner.id||user.login!==owner.login)throw Error('REQUEST_CLIENT_OWNER_DENIED');
 const found=api('search/issues?q='+encodeURIComponent('repo:'+repo+' is:issue in:body "'+request.requestId+'"')+'&per_page=100','GET');
 if(found.incomplete_results!==false||!Number.isSafeInteger(found.total_count)||!Array.isArray(found.items)||found.total_count!==found.items.length)throw Error('REQUEST_LOOKUP_UNVERIFIED');
 if(found.total_count)return {state:'EXISTING_REQUEST_REVIEW_REQUIRED',issueNumbers:found.items.map(x=>x.number),automaticRetries:0};
 if(request.operation===PUBLIC_READBACK_OPERATION){
  const data=api('repos/'+repo+'/contents/'+request.readbackSpecPath+'?ref=main','GET');
  if(data?.type!=='file'||data.path!==request.readbackSpecPath||data.encoding!=='base64'||typeof data.content!=='string'||data.content.length>24000)throw Error('PUBLIC_READBACK_CLIENT_SPEC_UNVERIFIED');
  const encoded=data.content.replace(/\s/g,''),bytes=Buffer.from(encoded,'base64');
  if(bytes.toString('base64')!==encoded||bytes.length>16384||createHash('sha256').update(bytes).digest('hex')!==request.readbackSpecSha256)throw Error('PUBLIC_READBACK_CLIENT_SPEC_UNVERIFIED');
 }
 if(Object.hasOwn(request,'preimageManifestPath')){
  const manifestPath=request.preimageManifestPath;
  const segments=manifestPath.split('/').map(encodeURIComponent).join('/');
  let data;
  try{data=api('repos/'+repo+'/contents/'+segments+'?ref=main','GET');}
  catch{throw Error('REQUEST_PREIMAGE_MANIFEST_FETCH_STOP');}
  if(data?.type!=='file'||data.path!==manifestPath||data.encoding!=='base64'||
     typeof data.content!=='string'||data.content.length>24000)
   throw Error('REQUEST_PREIMAGE_MANIFEST_FETCH_STOP');
  const encoded=data.content.replace(/\s/g,'');
  const bytes=Buffer.from(encoded,'base64');
  if(bytes.toString('base64')!==encoded)throw Error('REQUEST_PREIMAGE_MANIFEST_FETCH_STOP');
  // Reuse the runtime contract on exact remote bytes. This is not execution authority;
  // installed staging still validates the actual event SHA independently.
  validatePreimageApproval(bytes,{expectedSha256:request.preimageManifestSha256,manifestPath});
 }
 if(request.operation===caps.operation){
  const path=request.developmentManifestPath;
  const data=api('repos/'+repo+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref=main','GET');
  if(data?.type!=='file'||data.path!==path||data.encoding!=='base64'||typeof data.content!=='string'||data.content.length>100000)throw Error('DEVELOPMENT_MANIFEST_FETCH_STOP');
  const encoded=data.content.replace(/\s/g,'');
  const bytes=Buffer.from(encoded,'base64');
  if(bytes.toString('base64')!==encoded)throw Error('DEVELOPMENT_MANIFEST_FETCH_STOP');
  validateProposalPreparation(request,bytes,requiredStages);
 }
 try{const created=api('repos/'+repo+'/issues','POST',{title:payload.title,labels:payload.labels,body:payload.body});
  if(!Number.isSafeInteger(created.number)||created.number<1||created.title!==payload.title||created.body!==payload.body||created.user?.id!==owner.id||!created.labels?.some(x=>x.name==='pc-job'))return {state:'SUBMISSION_STATE_UNKNOWN',automaticRetries:0};
  return {state:'SUBMITTED_NOT_EXECUTED',issueNumber:created.number,url:'https://github.com/'+repo+'/issues/'+created.number,automaticRetries:0};
 }catch{return {state:'SUBMISSION_STATE_UNKNOWN',automaticRetries:0};}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [mode,arg,stageFlag,stageValue,...extra]=process.argv.slice(2);
  if(mode==='--status'&&/^[1-9][0-9]{0,8}$/.test(arg??'')){
   const n=Number(arg),issue=github('repos/'+repo+'/issues/'+n);
   if(issue.user?.id!==owner.id||issue.pull_request)throw Error('REQUEST_CLIENT_ISSUE_DENIED');
   const list=github('repos/'+repo+'/actions/workflows/pc-job.yml/runs?event=issues&branch=main&per_page=100');
   const run=list.workflow_runs?.filter(x=>x.display_title==='ZGMINI PC Job issue #'+n).sort((a,b)=>b.id-a.id)[0];
   const jobs=run?github('repos/'+repo+'/actions/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100'):null;
   console.log(JSON.stringify({issueNumber:n,runId:run?.id??null,state:jobs&&jobs.total_count===jobs.jobs?.length?classifyPcJobRun(run,jobs.jobs):'STATE_UNKNOWN',scope:'LATEST_100_WORKFLOW_RUNS',runtimeResultVerified:false}));
  }else{
   if(!['--prepare','--submit'].includes(mode)||!arg)throw Error('REQUEST_CLIENT_USAGE');
   const s=fs.lstatSync(arg);if(!s.isFile()||s.isSymbolicLink()||s.size<2||s.size>16384)throw Error('REQUEST_CLIENT_INPUT_DENIED');
   const request=JSON.parse(fs.readFileSync(arg,'utf8').replace(/^\uFEFF/,''));
   if(extra.length||(stageFlag!==undefined&&(stageFlag!=='--required-stages'||!stageValue||request.operation!==caps.operation)))throw Error('REQUEST_CLIENT_USAGE');
   const requiredStages=stageValue===undefined?['proposal']:stageValue.split(',');
   console.log(JSON.stringify(mode==='--prepare'?buildPcJobIssue(request,{requiredStages}):submitPcJob(request,{requiredStages})));
  }
 }catch(error){const code=/^[A-Z0-9_:]+$/.test(error.message)?error.message:'REQUEST_CLIENT_FAILED';console.log(JSON.stringify({state:'STOP',code,automaticRetries:0}));process.exitCode=1;}
}
