import fs from 'node:fs';import path from 'node:path';import {execFile} from 'node:child_process';import {promisify} from 'node:util';
const run=promisify(execFile),root=path.join(process.env.TEMP,'zgmini-failure-return-audit-20261217');
const all=['zgmini-pc-control','zgmini'].flatMap(repo=>JSON.parse(fs.readFileSync(path.join(root,repo+'-runs.json'))));
const tasks=all.flatMap(r=>Array.from({length:Math.max(0,r.attempt-1)},(_,i)=>({...r,attempt:i+1})));
const output=[];let cursor=0;
await Promise.all(Array.from({length:4},async()=>{while(cursor<tasks.length){const t=tasks[cursor++];try{const {stdout}=await run('gh',['api','--hostname','github.com',`repos/ansqhd5774-Choi/${t.repo}/actions/runs/${t.id}/attempts/${t.attempt}`],{encoding:'utf8',maxBuffer:4*1024*1024,timeout:30000,windowsHide:true});const r=JSON.parse(stdout);output.push({...t,status:r.status,conclusion:r.conclusion,sha:r.head_sha,createdAt:r.created_at,updatedAt:r.updated_at});}catch{output.push({...t,status:'ATTEMPT_UNAVAILABLE',conclusion:null});}}}));
fs.writeFileSync(path.join(root,'prior-attempts.json'),JSON.stringify(output));console.log(JSON.stringify({priorAttempts:output.length,unavailable:output.filter(x=>x.status==='ATTEMPT_UNAVAILABLE').length}));
