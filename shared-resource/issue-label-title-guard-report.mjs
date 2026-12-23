import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {evaluateIssueLabelTitle,formatMismatch,MARKER} from './issue-label-title-guard.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control',OWNER=327938088;
export async function report({event,env,api}){
 const i=event?.issue;
 if(env.GITHUB_REPOSITORY!==REPO||event?.repository?.full_name!==REPO||
 event.repository.id!==1442936296||event.repository.owner?.id!==OWNER||
 env.GITHUB_ACTOR_ID!==String(OWNER)||event.sender?.id!==OWNER||i?.user?.id!==OWNER||
 !['opened','edited','labeled'].includes(event.action)||!Number.isSafeInteger(i.number)||i.number<1)
 return 'SKIPPED';
 if(evaluateIssueLabelTitle(i).status!=='MISMATCH')return 'SKIPPED';
 const path='issues/'+i.number;
 const fresh=await api(path);
 if(fresh.number!==i.number||fresh.user?.id!==OWNER||fresh.state!=='open')return 'SKIPPED';
 const result=evaluateIssueLabelTitle(fresh);
 if(result.status!=='MISMATCH')return 'SKIPPED';
 for(let page=1;;page++){
 const comments=await api(path+'/comments?per_page=100&page='+page);
 if(!Array.isArray(comments))throw Error('COMMENTS_INVALID');
 if(comments.some(c=>typeof c.body==='string'&&c.body.includes(MARKER)))return 'DUPLICATE';
 if(comments.length<100)break;
 }
 await api(path+'/comments',{body:formatMismatch(result)});
 return 'COMMENTED';
}
async function main(){
 const env=process.env,event=JSON.parse(await readFile(env.GITHUB_EVENT_PATH,'utf8'));
 const api=async(path,data)=>{
 const r=await fetch('https://api.github.com/repos/'+REPO+'/'+path,{
 method:data?'POST':'GET',redirect:'error',headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,
 Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},
 ...(data?{body:JSON.stringify(data)}:{})});
 if(!r.ok)throw Error('GITHUB_API_FAILED_'+r.status);
 return r.json();
 };
 console.log(await report({event,env,api}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 main().catch(()=>{console.error('ISSUE_LABEL_TITLE_GUARD_FAILED');process.exitCode=1;});
