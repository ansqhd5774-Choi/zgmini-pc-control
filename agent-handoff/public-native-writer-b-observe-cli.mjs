import fs from 'node:fs';
import {observePublicNativeWriterBWithGithub} from './public-native-writer-b-observe-read-ports.mjs';
let result={state:'EVIDENCE_UNVERIFIED'};
try{
 const p=process.env.GITHUB_EVENT_PATH,s=fs.lstatSync(p);
 if(!s.isFile()||s.isSymbolicLink()||s.size<2||s.size>1000000)throw Error('EVENT_INVALID');
 result=await observePublicNativeWriterBWithGithub({event:JSON.parse(fs.readFileSync(p,'utf8'))});
}catch{}
console.log(JSON.stringify({state:result.state,runId:result.runId??null,attempt:result.attempt??null,jobConclusion:result.jobConclusion??null,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0}));
if(!['RUN_OBSERVED_ONLY','RECEIVER_JOB_SKIPPED'].includes(result.state))process.exitCode=1;
