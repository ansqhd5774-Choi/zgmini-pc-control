import fs from 'node:fs';
import {observeWriterBWithGithub} from './public-writer-b-read-ports.mjs';
let result={state:'EVIDENCE_UNVERIFIED'};
try{
 const p=process.env.GITHUB_EVENT_PATH,s=fs.lstatSync(p);
 if(!s.isFile()||s.isSymbolicLink()||s.size<2||s.size>1000000)throw Error('EVENT_INVALID');
 result=await observeWriterBWithGithub({event:JSON.parse(fs.readFileSync(p,'utf8'))});
}catch{}
console.log(JSON.stringify({state:result.state,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0}));
if(!['SOURCE_JOB_SKIPPED','RECEIPT_VERIFICATION_REQUIRED'].includes(result.state))process.exitCode=1;
