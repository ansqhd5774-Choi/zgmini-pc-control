// Credential-isolated GitHub Actions step. Never forwards GITHUB_TOKEN to
// the installed Controller entry or its worker; writes only approved scope data.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {validateRequest,attestOwnerPcJobEvent} from './common.mjs';
import {blockedPayload,preimageStageFile,stagedPayload} from './preimage-manifest-contract.mjs';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const stop=code=>{throw Object.assign(new Error(code),{code});};
// The log status never contains manifest bytes, credentials or local paths.
export const preimageStageLogStatus=output=>output?.status==='READY'?
 'PREIMAGE_SCOPE_STAGE_READY':output?.status==='BLOCKED'?
 'PREIMAGE_SCOPE_STAGE_BLOCKED':'PREIMAGE_SCOPE_STAGE_NOT_STAGED';

export async function stagePreimageManifest({env,event,policy,fetchImpl=fetch}={}){
 // Use the same immutable repository, owner and workflow identity as entry.
 // A credential is present here; never fetch based on an untrusted PR/event.
 try{attestOwnerPcJobEvent(event,env,policy);}
 catch{stop('PREIMAGE_STAGE_EVENT_STOP');}
 let request;
 try{request=validateRequest(JSON.parse(event.issue.body),policy);}
 catch{stop('PREIMAGE_STAGE_EVENT_STOP');}
 if(!Object.hasOwn(request,'preimageManifestPath'))return null;
 if(!/^[0-9a-f]{40}$/.test(env.GITHUB_SHA??''))stop('PREIMAGE_STAGE_EVENT_STOP');
 const token=env.GITHUB_TOKEN;
 if(typeof token!=='string'||token.length<20)stop('PREIMAGE_STAGE_AUTH_UNAVAILABLE');
 const segments=request.preimageManifestPath.split('/').map(encodeURIComponent).join('/');
 const url=`https://api.github.com/repos/${CONTROL}/contents/${segments}?ref=${env.GITHUB_SHA}`;
 let response,data;
 try{
  response=await fetchImpl(url,{method:'GET',headers:{Authorization:`Bearer ${token}`,
   Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',
   'User-Agent':'zgmini-preimage-readonly-v1'},signal:AbortSignal.timeout(10000)});
  if(!response.ok)stop('PREIMAGE_STAGE_FETCH_STOP');
  const body=await response.text();
  if(body.length>64_000)stop('PREIMAGE_STAGE_FETCH_STOP');
  data=JSON.parse(body);
 }catch{stop('PREIMAGE_STAGE_FETCH_STOP');}
 if(data?.type!=='file'||data?.encoding!=='base64'||
  typeof data.content!=='string'||data.content.length>24_000)
  stop('PREIMAGE_STAGE_FETCH_STOP');
 const encoded=data.content.replace(/\s/g,'');
 const bytes=Buffer.from(encoded,'base64');
 if(bytes.toString('base64')!==encoded)stop('PREIMAGE_STAGE_FETCH_STOP');
 return stagedPayload({request,githubSha:env.GITHUB_SHA,bytes});
}

export function verifyInstalledStageSource(root,host,{fileSystem=fs}={}){
 // The preflight process holds a GitHub credential. Require the installed
 // maintainer's verified hashes before accessing it, including this script.
 const required=['controller/preimage-manifest-stager.mjs',
  'controller/preimage-manifest-contract.mjs','controller/common.mjs'];
 if(!host?.controllerFiles||!required.every(x=>
   /^[0-9a-f]{64}$/.test(host.controllerFiles[x]??'')))
  stop('PREIMAGE_STAGE_SOURCE_NOT_ATTESTED');
 for(const rel of Object.keys(host.controllerFiles)){
  const file=path.join(root,...rel.split('/'));
  let digest;
  try{digest=createHash('sha256').update(fileSystem.readFileSync(file)).digest('hex');}
  catch{stop('PREIMAGE_STAGE_SOURCE_NOT_ATTESTED');}
  if(digest!==host.controllerFiles[rel])stop('PREIMAGE_STAGE_SOURCE_NOT_ATTESTED');
 }
}

async function main(env=process.env){
 const runRoot=path.dirname(fileURLToPath(import.meta.url));
 const root=path.dirname(runRoot);
 let output;
 try{
 const host=JSON.parse(fs.readFileSync(path.join(root,'host.json'),'utf8'));
 verifyInstalledStageSource(root,host);
 const policy=JSON.parse(fs.readFileSync(path.join(runRoot,'../config/operations.json'),'utf8'));
 const event=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
 let developmentRequest=null;

 try{
  developmentRequest=JSON.parse(event?.issue?.body??'');
 }catch{}

 if(developmentRequest?.operation==='cline-development-proposal'){
  try{
   const required=[
    'controller/cline-development-approval.mjs',
    'controller/cline-development-stage.mjs',
    'controller/cline-development-manifest-reader.mjs',
    'controller/cline-development-stager.mjs',
    'controller/cline-development-sdk-integrity.mjs',
    'controller/cline-development-request-contract.mjs',
    'controller/cline-development-patch-validator.mjs',
    'controller/cline-development-adapter.mjs',
    'controller/cline-development-sdk.mjs'
   ];

   if(!required.every(rel=>
    /^[a-f0-9]{64}$/.test(host.controllerFiles?.[rel]??'')
   )){
    stop('DEV_STAGE_SOURCE_NOT_ATTESTED');
   }

   attestOwnerPcJobEvent(event,env,policy);
   validateRequest(developmentRequest,policy);

   const {runDevelopmentStager}=await import(
    './cline-development-stager.mjs'
   );

   const staged=await runDevelopmentStager({
    env,event,policy
   });

   const code=/^DEV_[A-Z0-9_]{1,90}$/.test(
    staged?.code??''
   )?staged.code:'DEV_STAGE_BLOCKED';

   process.stdout.write(code+'\n');
   return;

  }catch(error){
   const code=/^DEV_[A-Z0-9_]{1,90}$/.test(
    error?.code??''
   )?error.code:'DEV_STAGE_BLOCKED';

   process.stdout.write(code+'\n');
   process.exitCode=1;
   return;
  }
 }

 if(developmentRequest?.operation==='public-market-spec-readback-readonly'){
  if(!["controller/public-readback-stage.mjs","controller/public-readback-request-contract.mjs","controller/public-readback-spec.mjs","controller/public-readback-adapter.mjs","controller/public-readback-spec-loader.mjs","controller/public-readback-engine.mjs","controller/public-readback-registry.mjs","controller/consumption-r5-d1-api-readback-readonly.mjs","controller/consumption-r5-d1-api-comparator.mjs"].every(rel=>/^[a-f0-9]{64}$/.test(host.controllerFiles?.[rel]??'')))stop('PUBLIC_READBACK_STAGE_UNVERIFIED');
  const {stagePublicReadback,publicReadbackStageFile}=await import('./public-readback-stage.mjs');
  const staged=await stagePublicReadback({env,event,policy});
  if(!staged)stop('PUBLIC_READBACK_STAGE_UNVERIFIED');
  fs.writeFileSync(publicReadbackStageFile(env),JSON.stringify(staged),{flag:'wx',mode:0o600});
  process.stdout.write('PUBLIC_READBACK_STAGE_READY\n');return;
 }
 output=await stagePreimageManifest({env,event,policy});
 }catch(error){output=blockedPayload(error.code);}
 if(output){
  const file=preimageStageFile(env);
  fs.writeFileSync(file,JSON.stringify(output)+'\n',{flag:'wx',mode:0o600});
 }
 process.stdout.write(preimageStageLogStatus(output)+'\n');
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().catch(()=>{process.stderr.write('PREIMAGE_SCOPE_STAGE_UNAVAILABLE\n');process.exitCode=1;});
