import fs from 'node:fs';
import {observePublicNativeWriterBWithGithub} from './public-native-writer-b-observe-read-ports.mjs';
let result={state:'EVIDENCE_UNVERIFIED'};
try{
 const p=process.env.GITHUB_EVENT_PATH,s=fs.lstatSync(p);
 if(!s.isFile()||s.isSymbolicLink()||s.size<2||s.size>1000000)throw Error('EVENT_INVALID');
 result=await observePublicNativeWriterBWithGithub({event:JSON.parse(fs.readFileSync(p,'utf8'))});
}catch{}
console.log(JSON.stringify({
 state:result.state,runId:result.runId??null,attempt:result.attempt??null,
 jobConclusion:result.jobConclusion??null,artifactState:result.artifactState??'UNVERIFIED',
 artifactId:result.artifactId??null,artifactName:result.artifactName??null,
 artifactSizeBytes:result.artifactSizeBytes??null,
 artifactContentVerified:false,installationVerified:false,
 incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0
}));
if(!['RUN_OBSERVED_ARTIFACT_PRESENT','RUN_OBSERVED_ARTIFACT_MISSING','RECEIVER_JOB_SKIPPED','RECEIVER_JOB_SKIPPED_ARTIFACT_PRESENT'].includes(result.state))process.exitCode=1;
