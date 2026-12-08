import fs from 'node:fs';
import {reportPcFailureEvent} from './public-pc-failure-read-ports.mjs';
let state='REPORT_INPUT_UNVERIFIED';
try {
 const p=process.env.GITHUB_EVENT_PATH;
 const s=fs.lstatSync(p);
 if(!s.isFile()||s.isSymbolicLink()||s.size<2||s.size>1000000)throw Error('EVENT_INVALID');
 const event=JSON.parse(fs.readFileSync(p,'utf8'));
 state=(await reportPcFailureEvent({event})).state;
}catch{}
console.log(JSON.stringify({reportState:state,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0}));
if(!['REPORTED','ALREADY_REPORTED','REPORT_NOT_ELIGIBLE','OBSERVATION_CANDIDATE','OBSERVATION_PRESENT'].includes(state))process.exitCode=1;
