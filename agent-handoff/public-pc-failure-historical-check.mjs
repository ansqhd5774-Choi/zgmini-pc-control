// Read-only historical metadata check. Never represents a workflow_run event or PC receipt.
import {createPublicPcReadPorts} from './public-pc-failure-read-ports.mjs';
import {observePcFailure,denied,} from './public-pc-failure-observe.mjs';
const id=46762306322;
const expectedSha='86607b461e17f55554e474d5ab4e8405826f5ef3';
let stage='READ_PORT_SETUP',result;
try {
 const ports=createPublicPcReadPorts({token:process.env.GITHUB_TOKEN});
 stage='RUN_LOOKUP';
 const run=await ports.getRun(id,1);
 stage='RUN_IDENTITY';
 if(run?.id!==id||run.head_sha!==expectedSha||run.workflow_id!==404502862||run.conclusion!=='skipped')throw Error('HISTORICAL_RUN_MISMATCH');
 // Construct a test fixture from actual REST metadata, not an authenticated event.
 // Only the pure observer is invoked; no reporting or operational write entry point.
 result=await observePcFailure({
  event:{action:'completed',repository:run.repository,workflow_run:run},
  env:{GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',GITHUB_EVENT_NAME:'workflow_run',GITHUB_REF:'refs/heads/main',ZGMINI_OBSERVER_RUNNER_ENV:'github-hosted'},
  getRun:ports.getRun,getWorkflow:ports.getWorkflow,getJobs:ports.getJobs
 });
}catch(error){result=denied(stage,error);}
console.log(JSON.stringify({mode:'HISTORICAL_REST_REGRESSION_ONLY',originalRunId:id,state:result.state,failureStage:result.failureStage??null,failureCode:result.failureCode??null,workflowIdentityMismatch:Array.isArray(result.workflowIdentityMismatch)?['ID','PATH','NAME','STATE'].filter(field=>result.workflowIdentityMismatch.includes(field)):null,jobOutcomes:result.jobOutcomes??null,originalEventVerified:false,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0}));
if(result.state!=='SOURCE_JOBS_ALL_SKIPPED'||result.runId!==id||result.incidentAuthorized!==false||result.pcOperationalWrites!==0||result.automaticPcRetries!==0)process.exitCode=1;
