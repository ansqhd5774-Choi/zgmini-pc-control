import fs from 'node:fs';
import {observeWithGithub,reportGuardObservation} from './public-pc-failure-read-ports.mjs';
let result={state:'EVIDENCE_UNVERIFIED',pcOperationalWrites:0,automaticPcRetries:0,incidentAuthorized:false};
try{
 const p=process.env.GITHUB_EVENT_PATH;
 const s=fs.lstatSync(p);
 if(!s.isFile()||s.isSymbolicLink()||s.size<2||s.size>1000000)throw Error('EVENT_INVALID');
 const event=JSON.parse(fs.readFileSync(p,'utf8'));
 if(process.env.ZGMINI_GUARD_REPORT_ENABLED==='true'){
  const report=await reportGuardObservation({event});
  console.log(JSON.stringify({reportState:report.state,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0}));
  if(report.state==='REPORT_OUTCOME_UNKNOWN')process.exitCode=1;
 }else result=await observeWithGithub({event});
}catch{}
console.log(JSON.stringify({state:result.state,runId:result.runId??null,sourceIssueCandidate:result.sourceIssueCandidate??null,sourceIssueVerified:result.sourceIssueVerified===true,sourceRunContractVerified:result.sourceRunContractVerified===true,observationState:result.observation?.state??null,attempt:result.attempt??null,jobOutcomes:result.jobOutcomes??null,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0}));
if(process.env.ZGMINI_GUARD_REPORT_ENABLED!=='true'&&!['SOURCE_JOBS_ALL_SKIPPED','PUBLIC_READONLY_ONLY','PUBLIC_A_JOB_RAN','SOURCE_JOB_MIXED_OUTCOME','SOURCE_JOB_FAILURE_OR_CANCELLED','PUBLIC_A_CONTROLLER_GUARD_FAILED'].includes(result.state))process.exitCode=1;
