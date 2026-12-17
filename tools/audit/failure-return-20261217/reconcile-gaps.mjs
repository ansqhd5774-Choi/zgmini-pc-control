import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
const root=path.join(process.env.TEMP,'zgmini-failure-return-audit-20261217'),progress=JSON.parse(fs.readFileSync(path.join(root,'progress.json'))),results=[];
for(const gap of progress.errors.filter(e=>e.expected!==undefined)){
 const entries=[];let total;
 for(let p=1;p<=Math.ceil((gap.expected+10)/50);p++){
  const endpoint=`repos/ansqhd5774-Choi/${gap.repo}/actions/runs?per_page=50&created=${gap.start}..${gap.end}&page=${p}`;
  const r=JSON.parse(execFileSync('gh',['api','--hostname','github.com',endpoint],{encoding:'utf8',maxBuffer:16*1024*1024,windowsHide:true,timeout:30000}));
  total=r.total_count;entries.push(...r.workflow_runs);if(entries.length>=total)break;
 }
 const unique=[...new Map(entries.map(r=>[r.id,r])).values()];
 const file=path.join(root,gap.repo+'-runs.json'),original=JSON.parse(fs.readFileSync(file));
 const known=new Set(original.map(r=>r.id));const added=unique.filter(r=>!known.has(r.id)).map(r=>({repo:gap.repo,id:r.id,attempt:r.run_attempt,status:r.status,conclusion:r.conclusion,sha:r.head_sha,createdAt:r.created_at,updatedAt:r.updated_at,event:r.event,path:r.path,url:r.html_url}));
 fs.writeFileSync(file,JSON.stringify([...original,...added]));
 results.push({...gap,recheckedExpected:total,recheckedUnique:unique.length,added:added.length,resolved:unique.length===total});
}
fs.writeFileSync(path.join(root,'reconciliation.json'),JSON.stringify(results));console.log(JSON.stringify(results));
