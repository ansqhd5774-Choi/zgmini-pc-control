import fs from 'node:fs';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
const run=promisify(execFile), root=path.join(process.env.TEMP,'zgmini-failure-return-audit-20261217');
fs.mkdirSync(root,{recursive:true});
const cutoffFile=path.join(root,'cutoff.json');
if(!fs.existsSync(cutoffFile))fs.writeFileSync(cutoffFile,JSON.stringify({cutoff:new Date().toISOString()}));
const {cutoff}=JSON.parse(fs.readFileSync(cutoffFile));
let calls=0,hits=0;const errors=[];const progress=()=>fs.writeFileSync(path.join(root,'progress.json'),JSON.stringify({cutoff,calls,hits,errors,at:new Date().toISOString()}));
async function api(endpoint){
 const key=createHash('sha256').update(endpoint).digest('hex'),file=path.join(root,key+'.json');
 if(fs.existsSync(file)){hits++;return JSON.parse(fs.readFileSync(file));}
 if(calls>=2000)throw Object.assign(Error('AUDIT_BUDGET_REACHED'),{code:'AUDIT_BUDGET_REACHED',endpoint});
 calls++;progress();
 let stdout;try{({stdout}=await run('gh',['api','--hostname','github.com',endpoint],{encoding:'utf8',windowsHide:true,maxBuffer:32*1024*1024,timeout:60000}));}
 catch(error){const status=String(error.stderr??'').match(/HTTP (\d{3})/)?.[1]??null;throw Object.assign(Error('AUDIT_API_READ_FAILED'),{code:'AUDIT_API_READ_FAILED',httpStatus:status,endpoint});}
 const data=JSON.parse(stdout);fs.writeFileSync(file,JSON.stringify(data));return data;
}
async function parallel(items,fn,n=5){let index=0;const outputs=[];await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(index<items.length){const i=index++;try{outputs[i]=await fn(items[i]);}catch(e){errors.push({item:items[i],code:e.code??'COLLECTION_FAILED',endpoint:e.endpoint??null,httpStatus:e.httpStatus??null});progress();}}}));return outputs.flat().filter(Boolean);}
async function pages(endpoint){
 const first=await api(endpoint+'&page=1');const output=[...first];let start=2;
 if(first.length<100)return output;
 while(true){const batch=await parallel(Array.from({length:5},(_,i)=>start+i),p=>api(endpoint+'&page='+p));output.push(...batch);if(batch.length<500)return output;start+=5;}
}
const safe=v=>typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_:-]{0,99}$/.test(v)?v:null;
function projectComment(c,repo){
 const body=c.body??'',codes=new Set();
 for(const m of body.matchAll(/(?:code\s*[=:]\s*["']?|\bCODE:\s*|failureCode["']?\s*:\s*["'])([A-Z][A-Z0-9_]{2,90})/g))codes.add(m[1]);
 const research=body.match(/RESEARCH_RESULT:\s*(\{[^\n]*\})/);
 let summary=null;try{const r=JSON.parse(research?.[1]);summary={failureCode:safe(r.failureCode),diagnosticCode:safe(r.diagnosticCode),completed:r.completed===true,sourceSha:/^[a-f0-9]{40}$/.test(r.sourceSha)?r.sourceSha:null,checks:Array.isArray(r.checks)?r.checks.length:null};}catch{}
 return {repo,issue:Number(c.issue_url.split('/').pop()),id:c.id,at:c.created_at,updatedAt:c.updated_at,codes:[...codes],research:summary,
  failureMention:/\b(?:FAIL|FAILED|FAILURE|BLOCKED|CANCELLED|TIMED_OUT|STATE_UNKNOWN|RESULT_REDACTED|RESEARCH_FUNCTION_FAILED)\b/.test(body),
  returnIncomplete:/returnContract[^\n]{0,50}INCOMPLETE/.test(body),
  url:c.html_url};
}
async function runs(repo,start,end,status){
 const endpoint=`repos/ansqhd5774-Choi/${repo}/actions/runs?per_page=100&status=${status}&created=${start}..${end}`;
 const first=await api(endpoint+'&page=1');
 if(first.total_count>1000){const mid=Math.floor((Date.parse(start)+Date.parse(end))/2000)*1000;if(mid<=Date.parse(start))throw Error('UNSPLITTABLE');
  const a=await runs(repo,start,new Date(mid).toISOString().replace('.000',''),status);
  const b=await runs(repo,new Date(mid+1000).toISOString().replace('.000',''),end,status);return [...a,...b];}
 const extra=await parallel(Array.from({length:Math.max(0,Math.ceil(first.total_count/100)-1)},(_,i)=>i+2),p=>api(endpoint+'&page='+p),3);
 const all=[...first.workflow_runs,...extra.flatMap(x=>x.workflow_runs??[])];
 if(all.length!==first.total_count)errors.push({repo,start,end,status,expected:first.total_count,actual:all.length});
 return all.map(r=>({repo,id:r.id,attempt:r.run_attempt,status:r.status,conclusion:r.conclusion,sha:r.head_sha,createdAt:r.created_at,updatedAt:r.updated_at,event:r.event,path:r.path,url:r.html_url}));
}
const repos=[['zgmini-pc-control','2026-11-02T00:00:00Z'],['zgmini','2026-09-30T00:00:00Z']];
await parallel(repos,async([repo,start])=>{
 const issues=await pages(`repos/ansqhd5774-Choi/${repo}/issues?state=all&sort=created&direction=asc&per_page=100`);
 const projected=issues.filter(i=>i.created_at<=cutoff).map(i=>{let b;try{b=JSON.parse(i.body);}catch{}return {repo,number:i.number,pr:!!i.pull_request,state:i.state,createdAt:i.created_at,comments:i.comments,url:i.html_url,
  operation:safe(b?.operation),schema:safe(b?.schema),requestId:typeof b?.requestId==='string'&&/^(?:pc-[a-z0-9-]{5,76}|[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/.test(b.requestId)?b.requestId:null,requestIdValidUuid:typeof b?.requestId==='string'?/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(b.requestId):null,
  requestIdHash:typeof b?.requestId==='string'?createHash('sha256').update(b.requestId).digest('hex'):null};});
 fs.writeFileSync(path.join(root,repo+'-issues.json'),JSON.stringify(projected));progress();
 const comments=await pages(`repos/ansqhd5774-Choi/${repo}/issues/comments?per_page=100`);
 fs.writeFileSync(path.join(root,repo+'-comments.json'),JSON.stringify(comments.filter(c=>c.created_at<=cutoff).map(c=>projectComment(c,repo))));progress();
 const items=[];
 // Success/neutral metadata is needed to discover earlier failed retry attempts.
 // Skipped workflows are not classified as failures merely for not executing.
 for(const status of ['failure','cancelled','timed_out','startup_failure','action_required','stale','success','neutral'])
  items.push(...await runs(repo,start,cutoff.replace(/\.\d{3}Z$/,'Z'),status));
 const unique=[...new Map(items.map(r=>[r.id,r])).values()];
 fs.writeFileSync(path.join(root,repo+'-runs.json'),JSON.stringify(unique));progress();
 return repo;
},2);
progress();console.log(JSON.stringify({root,calls,hits,errors,cutoff}));
