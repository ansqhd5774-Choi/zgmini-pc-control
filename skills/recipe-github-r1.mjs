// Existing authenticated gh CLI, fixed GET endpoints only. No dispatch or token handling.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,renameSync,mkdtempSync,rmSync,lstatSync,realpathSync} from 'node:fs';
import path from 'node:path';
import {executeRecipe} from './recipe-execution-r1.mjs';
const SHA=/^[a-f0-9]{40}$/;
const REPOS=new Set(['ansqhd5774-Choi/zgmini','ansqhd5774-Choi/zgmini-pc-control']);
const id='GH-PR-FILES-SHA-R1';
const safePath=p=>typeof p==='string'&&p.length<=512&&p.split('/').every(s=>s&&s!=='.'&&s!=='..'&&!/[\x00-\x1f\\]/.test(s));
const valid=x=>REPOS.has(x?.repository)&&Number.isSafeInteger(x.prNumber)&&x.prNumber>0&&SHA.test(x.expectedMergeSha??'');
const fail=(failureClass='LOGIC_OR_ENV_ERROR')=>({status:'FAIL',failureClass});
export function existingGhGet(endpoint){
 return JSON.parse(execFileSync('gh',['api','--hostname','github.com','--method','GET',endpoint],{encoding:'utf8',timeout:20000,maxBuffer:8*1024*1024,windowsHide:true,stdio:['ignore','pipe','ignore']}));
}
export function createPrFilesAdapter({get=existingGhGet}={}){
 const counters={apiCalls:0};
 const read=async endpoint=>{counters.apiCalls++;return get(endpoint);};
 return {effectClass:'READ_ONLY',parallelSafe:false,counters,
 async run(x){
  if(!valid(x))return fail('INPUT_FORMAT_ERROR');
  const root='repos/'+x.repository,pr=root+'/pulls/'+x.prNumber;
  const p=await read(pr);
  if(p?.merged!==true||p.merge_commit_sha!==x.expectedMergeSha||!Number.isInteger(p.changed_files)||p.changed_files<1||p.changed_files>100)return fail();
  const f=await read(pr+'/files?per_page=100&page=1');
  if(!Array.isArray(f)||f.length!==p.changed_files||new Set(f.map(v=>v.filename)).size!==f.length||f.some(v=>!safePath(v.filename)||!SHA.test(v.sha??'')||!['added','modified'].includes(v.status)))return fail();
  const files=[];
  for(const v of f){
   const a=await read(root+'/contents/'+v.filename.split('/').map(encodeURIComponent).join('/')+'?ref='+x.expectedMergeSha);
   if(a?.type!=='file'||a.path!==v.filename||a.sha!==v.sha)return fail();
   files.push({path:v.filename,status:v.status,blobSha:v.sha,mergeBlobSha:a.sha,match:true});
  }
  return {status:'PASS',keyOutput:{merged:true,mergeCommitSha:x.expectedMergeSha,changedFiles:p.changed_files,files,complete:true}};
 },
 // Durable local receipt is not independently authenticated; validate live before reuse.
 async reuse(old,x){
  if(!valid(x))return false;
  const o=old.keyOutput;
  if(o?.complete!==true||o.merged!==true||o.mergeCommitSha!==x.expectedMergeSha||!Array.isArray(o.files)||o.files.length!==o.changedFiles||o.files.length<1||o.files.length>100||new Set(o.files.map(v=>v.path)).size!==o.files.length||!o.files.every(v=>safePath(v.path)&&['added','modified'].includes(v.status)&&SHA.test(v.blobSha??'')&&v.blobSha===v.mergeBlobSha&&v.match===true))return false;
  // Immutable commit is pinned. Fresh PR binding and complete file-list equality
  // avoid trusting a fabricated/stale checkpoint. Blob reads can then be reused
  // only if receipt is from caller's trusted local storage (see documentation).
  const pr='repos/'+x.repository+'/pulls/'+x.prNumber,p=await read(pr);
  if(p?.merged!==true||p.merge_commit_sha!==x.expectedMergeSha||p.changed_files!==o.changedFiles)return false;
  const f=await read(pr+'/files?per_page=100&page=1');
  return Array.isArray(f)&&f.length===o.changedFiles&&f.every(v=>o.files.some(w=>w.path===v.filename&&w.status===v.status&&w.blobSha===v.sha))&&new Set(f.map(v=>v.filename)).size===f.length;
 }};
}
export function checkpointStore(directory){
 // Caller-owned private, existing directory; no shared or production path.
 const dir=realpathSync(directory);
 if(dir!==path.resolve(directory)||!lstatSync(dir).isDirectory())throw Error('UNTRUSTED_CHECKPOINT_DIRECTORY');
 const file=path.join(dir,'checkpoint.json');
 const verify=()=>{if(realpathSync(dir)!==dir||!lstatSync(dir).isDirectory())throw Error('UNTRUSTED_CHECKPOINT_DIRECTORY');};
 function load(){verify();try{const s=lstatSync(file);if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.size>1024*1024)throw Error('UNTRUSTED_CHECKPOINT');return JSON.parse(readFileSync(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
 function save(value){verify();const bytes=JSON.stringify(value)+'\n';if(Buffer.byteLength(bytes)>1024*1024)throw Error('CHECKPOINT_TOO_LARGE');const temp=mkdtempSync(path.join(dir,'.checkpoint-'));try{const p=path.join(temp,'data');writeFileSync(p,bytes,{flag:'wx',mode:0o600,flush:true});renameSync(p,file);}finally{rmSync(temp,{recursive:true,force:true});}}
 return {load,save};
}
export async function auditMergedPr({index,inputs,store,get}){
 const adapter=createPrFilesAdapter({get});
 const recipe={schema:'ZGMINI_SHARED_SKILL_EXECUTION_R1',id:'merged-pr-audit-r1',steps:[{stepId:'audit',skillId:id,dependsOn:[],bindings:Object.fromEntries(['repository','prNumber','expectedMergeSha'].map(key=>[key,{from:'input',key}])),keyOutput:['merged','mergeCommitSha','changedFiles','files','complete']}]};
 const result=await executeRecipe({recipe,index,inputs,adapters:{[id]:adapter},checkpoint:store.load(),save:store.save});
 return {...result,githubApiCalls:adapter.counters.apiCalls};
}
