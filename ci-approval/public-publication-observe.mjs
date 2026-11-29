import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {observePublishedControllerApprovals} from './completed-run-intake.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control';
const exact=x=>x?.id===1442936296&&x.full_name===repo&&x.private===false&&
 x.owner?.id===327938088&&x.owner?.login==='ansqhd5774-Choi';
const deny=()=>({state:'EVIDENCE_MISSING',reason:'PUBLIC_OBSERVER_CONTEXT_UNVERIFIED',canPublish:false,canExecute:false});
export async function observePublicPublication({event,env=process.env,getJson}={}){
 if(!exact(event?.repository)||env.GITHUB_REPOSITORY!==repo||
 env.GITHUB_EVENT_NAME!=='push'||env.GITHUB_REF!=='refs/heads/main'||
 env.RUNNER_ENVIRONMENT!=='github-hosted'||env.GITHUB_SHA!==event.after||
 !/^[a-f0-9]{40}$/.test(event.after??'')||typeof getJson!=='function')return deny();
 try{if(!exact(await getJson('')))return deny();
 return await observePublishedControllerApprovals(event,{getJson,allowPublic:true});
 }catch{return deny();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 let result;
 try{
 const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 const getJson=async route=>{
 const res=await fetch('https://api.github.com/repos/'+repo+(route?'/'+route:''),{
 method:'GET',redirect:'error',signal:AbortSignal.timeout(15000),
 headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json'}});
 if(!res.ok)throw Error('READ_FAILED');return res.json();};
 result=await observePublicPublication({event,getJson});
 }catch{result=deny();}
 console.log(JSON.stringify({state:result.state,reason:result.reason,entryCount:result.entries?.length??0,canPublish:false,canExecute:false}));
 process.exitCode=result.state==='EVIDENCE_MISSING'?1:0;
}
