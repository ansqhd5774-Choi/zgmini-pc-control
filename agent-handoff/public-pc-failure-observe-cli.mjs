import fs from 'node:fs';
import {observeWithGithub} from './public-pc-failure-read-ports.mjs';
let result={state:'EVIDENCE_UNVERIFIED',pcOperationalWrites:0,automaticPcRetries:0};
try{
 const p=process.env.GITHUB_EVENT_PATH;
 const s=fs.lstatSync(p);
 if(!s.isFile()||s.isSymbolicLink()||s.size<2||s.size>1000000)throw Error('EVENT_INVALID');
 result=await observeWithGithub({event:JSON.parse(fs.readFileSync(p,'utf8'))});
}catch{}
console.log(JSON.stringify({state:result.state,pcOperationalWrites:0,automaticPcRetries:0}));
if(result.state!=='RUN_OBSERVED_ONLY')process.exitCode=1;
