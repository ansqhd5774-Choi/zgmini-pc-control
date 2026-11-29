import {observePublicNativeWriterB} from './public-native-writer-b-observe.mjs';
const base='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/';
export function createPublicNativeWriterBReadPorts({token,fetchImpl=fetch}={}){
 if(typeof token!=='string'||!token||typeof fetchImpl!=='function')throw Error('READ_PORT_UNAVAILABLE');
 const get=async route=>{
  const response=await fetchImpl(base+route,{method:'GET',redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});
  if(!response.ok)throw Error('READ_UNAVAILABLE');
  return response.json();
 };
 const runPath=(id,attempt)=>{if(!Number.isSafeInteger(id)||id<1||attempt!==1)throw Error('RUN_SCOPE_DENIED');return 'actions/runs/'+id+'/attempts/1';};
 return Object.freeze({
  getWorkflow:path=>{if(path!=='.github/workflows/ci-approved-writer-b-once.yml')throw Error('WORKFLOW_SCOPE_DENIED');return get('actions/workflows/ci-approved-writer-b-once.yml');},
  getRun:(id,attempt)=>get(runPath(id,attempt)),
  getJobs:async(id,attempt)=>{const j=await get(runPath(id,attempt)+'/jobs?per_page=100');if(j.total_count!==1||!Array.isArray(j.jobs)||j.jobs.length!==1)throw Error('JOBS_INCOMPLETE');return j.jobs;},
  getArtifactZip:async (id,maxBytes)=>{\n   if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>1048576)throw Error('ARTIFACT_DOWNLOAD_SCOPE_DENIED');\n   const response=await fetchImpl(base+'actions/artifacts/'+id+'/zip',{method:'GET',redirect:'follow',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});\n   if(!response.ok)throw Error('ARTIFACT_DOWNLOAD_UNAVAILABLE');\n   const declared=Number(response.headers?.get?.('content-length')??0);if(declared>maxBytes)throw Error('ARTIFACT_DOWNLOAD_TOO_LARGE');\n   const chunks=[];let size=0;\n   if(response.body?.[Symbol.asyncIterator]){for await(const chunk of response.body){const b=Buffer.from(chunk);size+=b.length;if(size>maxBytes)throw Error('ARTIFACT_DOWNLOAD_TOO_LARGE');chunks.push(b);}}\n   else {const b=Buffer.from(await response.arrayBuffer());size=b.length;if(size>maxBytes)throw Error('ARTIFACT_DOWNLOAD_TOO_LARGE');chunks.push(b);}\n   if(size!==maxBytes)throw Error('ARTIFACT_DOWNLOAD_SIZE_MISMATCH');\n   return new Uint8Array(Buffer.concat(chunks));\n  },\n  getArtifacts:async id=>{if(!Number.isSafeInteger(id)||id<1)throw Error('ARTIFACT_SCOPE_DENIED');const a=await get('actions/runs/'+id+'/artifacts?per_page=100');if(!Number.isSafeInteger(a.total_count)||!Array.isArray(a.artifacts)||a.total_count!==a.artifacts.length)throw Error('ARTIFACT_INVENTORY_INCOMPLETE');return a;}
 });
}
export async function observePublicNativeWriterBWithGithub({event,env=process.env,fetchImpl}={}){
 try{return await observePublicNativeWriterB({event,env,...createPublicNativeWriterBReadPorts({token:env.GITHUB_TOKEN,fetchImpl})});}
 catch{return {state:'EVIDENCE_UNVERIFIED',incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0,artifactContentVerified:false,installationVerified:false};}
}
