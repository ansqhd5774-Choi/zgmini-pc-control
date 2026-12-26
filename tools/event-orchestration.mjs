import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {setTimeout as sleep} from 'node:timers/promises';
import {authenticateContinuousJob,continueJob,marker} from '../orchestration/continuous-job.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control';
const fail=code=>{throw Object.assign(Error(code),{code});};
export function createGithubOrchestrationPorts({token=process.env.GITHUB_TOKEN,fetchImpl=fetch,run=execFileSync,environment=process.env}={}){
 const api=async(route,method='GET',body)=>{
  if(!token)fail('ORCHESTRATION_AUTH_UNAVAILABLE');
  const r=await fetchImpl(`https://api.github.com/repos/${repo}/${route}`,{method,redirect:'error',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(25000)});
  if(!r.ok)throw Object.assign(Error('GITHUB_HTTP_'+r.status),{code:'GITHUB_HTTP_'+r.status,status:r.status});
  return r.status===204?null:r.json();
 };
 const content=async(p,ref)=>{
  if(!/^(?:approvals\/orchestration\/[1-9][0-9]*\.json|approvals\/controller-updates\/[a-f0-9]{40}\.json|results\/maintenance-[a-z0-9-]+\.json|\.github\/workflows\/event-orchestration\.yml)$/.test(p)||!(ref==='main'||/^[a-f0-9]{40}$/.test(ref)))fail('ORCHESTRATION_READ_SCOPE_DENIED');
  const f=await api(`contents/${p}?ref=${ref}`);
  if(f.type!=='file'||f.encoding!=='base64'||typeof f.content!=='string')fail('ORCHESTRATION_BLOB_UNVERIFIED');
  const b=Buffer.from(f.content.replace(/\s/g,''),'base64');
  if(createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex')!==f.sha)fail('ORCHESTRATION_BLOB_HASH_MISMATCH');
  return {bytes:b,sha:f.sha};
 };
 const bytes=async(p,r)=>(await content(p,r)).bytes;
 const trustedWorkflow=async()=>{
  if(environment.GITHUB_REPOSITORY!==repo||environment.GITHUB_REF!=='refs/heads/main'&&environment.GITHUB_EVENT_NAME!=='workflow_run'||!/^[a-f0-9]{40}$/.test(environment.GITHUB_WORKFLOW_SHA??''))fail('ORCHESTRATION_WORKFLOW_CONTEXT_DENIED');
  return (await content('.github/workflows/event-orchestration.yml',environment.GITHUB_WORKFLOW_SHA)).sha;
 };
 const discover=async()=>{
  try{const rows=await api('contents/approvals/orchestration?ref=main');const ids=rows.filter(r=>r.type==='file'&&/^[1-9][0-9]*\.json$/.test(r.name)).map(r=>r.name.slice(0,-5));const states=await Promise.all(ids.map(id=>api('issues/'+id)));return ids.filter((id,i)=>states[i].state==='open');}
  catch(e){if(e.status===404)return [];throw e;}
 };
 const publish=async receipt=>{
  const prefix=marker(receipt.issue),body=prefix+'\n```json\n'+JSON.stringify(receipt,null,2)+'\n```';
  if(body.length>60000)fail('ORCHESTRATION_LEDGER_TOO_LARGE');
  const matches=[];
  for(let p=1;p<=20;p++){
   const rows=await api(`issues/${receipt.issue}/comments?per_page=100&page=${p}`);
   matches.push(...rows.filter(c=>c.body?.startsWith(prefix)&&[41898282,327938088].includes(c.user?.id)));
   if(rows.length<100)break;if(p===20)fail('ORCHESTRATION_LEDGER_DISCOVERY_INCOMPLETE');
  }
  if(matches.length>1)fail('ORCHESTRATION_LEDGER_AMBIGUOUS');
  if(matches[0]?.body===body)return;
  const written=matches[0]?await api(`issues/comments/${matches[0].id}`,'PATCH',{body}):await api(`issues/${receipt.issue}/comments`,'POST',{body});
  const verified=await api(`issues/comments/${written.id}`);
  if(verified.body!==body||![41898282,327938088].includes(verified.user?.id))fail('ORCHESTRATION_LEDGER_READBACK_UNVERIFIED');
 };
 return {get:api,bytes,content,discover,trustedWorkflow,publish,
  merge:async(n,head)=>{const r=await api(`pulls/${n}/merge`,'PUT',{sha:head,merge_method:'merge'});if(!r.merged)fail('SOURCE_MERGE_NOT_VERIFIED');},
  activate:n=>api(`issues/${n}`,'PATCH',{title:'pc-controller-update',labels:['pc-maintenance','pc-independent']}),
  close:n=>api(`issues/${n}`,'PATCH',{state:'closed',state_reason:'completed'}),
  buildSource:async j=>{
   const {collectChangedFiles,verifyRelativeClosure}=await import('../orchestration/dependency-and-effect-builder.mjs');
   const git=args=>run('git',['-c','core.fsmonitor=false','--no-optional-locks',...args],{encoding:null,maxBuffer:32*1024*1024,timeout:60000,windowsHide:true,stdio:['ignore','pipe','pipe']});
   git(['fetch','--no-tags','origin',j.source.baseSha,j.source.headSha]);
   const files=collectChangedFiles({base:j.source.baseSha,target:j.source.headSha,gitBuffer:git});
   const imports=await verifyRelativeClosure({files,readTarget:p=>git(['show',j.source.headSha+':'+p])});
   const result={schema:'ZGMINI_ORCHESTRATION_SOURCE_MANIFEST_V1',sourceSha:j.source.headSha,baseSha:j.source.baseSha,files,imports};
   if(j.installation.files!==undefined){
    const {installedSha,targetSha}=j.installation;
    git(['fetch','--no-tags','origin',installedSha,targetSha]);
    const installFiles=collectChangedFiles({base:installedSha,target:targetSha,gitBuffer:git});
    const readTarget=p=>git(['show',targetSha+':'+p]);
    const {relativeModuleReferences}=await import('../writer-b/import-availability.mjs');
    const reachable=new Set();
    function visit(p){
     if(reachable.has(p))return;
     if(reachable.size>=1024)fail('INSTALLATION_DEPENDENCY_LIMIT');
     reachable.add(p);
     for(const dep of relativeModuleReferences(p,readTarget(p)))visit(dep);
    }
    for(const f of files)visit(f.path);
    for(const f of installFiles){
     if(!reachable.has(f.path))fail('INSTALLATION_DEPENDENCY_UNRELATED');
     if(!files.some(source=>source.path===f.path)){
      if(f.change!=='A'||f.beforeSha256!==null)fail('INSTALLATION_DEPENDENCY_NOT_ABSENT');
      const prior=git(['ls-tree','-z',installedSha,'--',f.path]);
      if(prior.length!==0)fail('INSTALLATION_DEPENDENCY_NOT_ABSENT');
     }
     if(!readTarget(f.path).equals(git(['show',j.source.headSha+':'+f.path])))fail('INSTALLATION_SOURCE_BYTES_MISMATCH');
    }
    const installImports=await verifyRelativeClosure({files:installFiles,readTarget});
    result.installation={installedSha,targetSha,files:installFiles,imports:installImports,dependenciesVerified:true};
   }
   return result;
  }};
}
export async function runContinuousJob(id,ports,{maxPolls=1,delayMs=15000,wait=sleep}={}){
 if(!/^[1-9][0-9]*$/.test(String(id)))fail('JOB_ID_INVALID');
 const raw=await ports.bytes(`approvals/orchestration/${id}.json`,'main'),j=JSON.parse(raw);
 if(String(j.issue)!==String(id))fail('JOB_ID_MISMATCH');
 await authenticateContinuousJob(j,raw,{...ports,workflowBlobSha:await ports.trustedWorkflow()});
 let result;
 for(let n=0;n<maxPolls;n++){
  if(!(await ports.bytes(`approvals/orchestration/${id}.json`,'main')).equals(raw))fail('JOB_APPROVAL_CHANGED');
  result=await continueJob(j,ports);
  if(result.status!=='RUNNING')return result;
  if(n+1<maxPolls)await wait(delayMs);
 }
 return {...result,observationWindowEnded:true,awaitingEvent:true,automaticEffectRetries:0};
}
async function main(){
 const [mode,arg]=process.argv.slice(2),ports=createGithubOrchestrationPorts();
 if(mode==='discover')return ports.discover();
 if(mode==='run')return runContinuousJob(arg,ports);
 fail('ORCHESTRATION_USAGE');
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 main().then(r=>{console.log(JSON.stringify(r));if(['FAILED','BLOCKED'].includes(r.status))process.exitCode=1;}).catch(e=>{console.log(JSON.stringify({status:'BLOCKED',code:/^[A-Z][A-Z0-9_]{1,95}$/.test(e.code??'')?e.code:'ORCHESTRATION_ENTRY_UNVERIFIED',automaticEffectRetries:0}));process.exitCode=1;});
}
