import fs from 'node:fs';
import {denied} from './public-pc-failure-observe.mjs';
import {observeWithGithub} from './public-pc-failure-read-ports.mjs';
let result=denied('EVENT_READ');
try{
 const p=process.env.GITHUB_EVENT_PATH;
 const s=fs.lstatSync(p);
 if(!s.isFile()||s.isSymbolicLink()||s.size<2||s.size>1000000)throw Error('EVENT_INVALID');
 result=await observeWithGithub({event:JSON.parse(fs.readFileSync(p,'utf8'))});
}catch{}
console.log(JSON.stringify({state:result.state,intakeReason:result.intakeReason??null,failureStage:result.failureStage??null,failureCode:result.failureCode??null,workflowIdentityMismatch:Array.isArray(result.workflowIdentityMismatch)?['ID','PATH','NAME','STATE'].filter(field=>result.workflowIdentityMismatch.includes(field)):null,runId:result.runId??null,sourceIssueCandidate:result.sourceIssueCandidate??null,sourceIssueVerified:result.sourceIssueVerified===true,sourceRunContractVerified:result.sourceRunContractVerified===true,observationState:result.observation?.state??null,attempt:result.attempt??null,jobOutcomes:result.jobOutcomes??null,totalJobCount:result.totalJobCount??null,returnedJobCount:result.returnedJobCount??null,jobLookupReads:result.jobLookupReads??null,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0}));
if(!['SOURCE_JOBS_ALL_SKIPPED','PUBLIC_READONLY_ONLY','PUBLIC_A_JOB_RAN','SOURCE_JOB_MIXED_OUTCOME','SOURCE_JOB_FAILURE_OR_CANCELLED','PUBLIC_A_CONTROLLER_GUARD_FAILED','PUBLIC_READONLY_INTAKE_FAILED'].includes(result.state))process.exitCode=1;
