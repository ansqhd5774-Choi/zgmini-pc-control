import fs from 'node:fs';
import path from 'node:path';

import {
 authenticateDevelopmentApproval,
 validateDevelopmentApproval
} from './cline-development-approval.mjs';

const SCHEMA='ZGMINI_CLINE_DEVELOPMENT_STAGED_V1';
const OPERATION='cline-development-proposal';
const LIMIT=128*1024;

function need(ok,code){
 if(!ok)throw Object.assign(Error(code),{code});
}

const exact=(v,keys)=>
 v!==null&&typeof v==='object'&&!Array.isArray(v)&&
 Object.keys(v).length===keys.length&&
 keys.every(k=>Object.hasOwn(v,k));

export function developmentStageFile(env){
 const run=String(env?.GITHUB_RUN_ID??'');
 const attempt=String(env?.GITHUB_RUN_ATTEMPT??'');

 need(
  /^\d{1,18}$/.test(run)&&
  attempt==='1'&&
  typeof env?.RUNNER_TEMP==='string'&&
  path.isAbsolute(env.RUNNER_TEMP),
  'DEV_STAGE_CONTEXT_INVALID'
 );

 return path.join(
  env.RUNNER_TEMP,
  `zgmini-cline-development-${run}-${attempt}.json`
 );
}

export async function stageDevelopmentApproval({
 event,env,policy,readManifest,fileSystem=fs
}={}){
 let raw;

 try{
  raw=JSON.parse(event?.issue?.body??'');
 }catch{
  return null;
 }

 if(raw?.operation!==OPERATION)return null;

 let manifestBytes;

 const result=await authenticateDevelopmentApproval({
  event,env,policy,
  readManifest:async query=>{
   need(typeof readManifest==='function',
    'DEV_STAGE_READER_UNAVAILABLE');

   const bytes=await readManifest(query);

   need(Buffer.isBuffer(bytes)&&bytes.length<=65536,
    'DEV_STAGE_MANIFEST_LIMIT');

   manifestBytes=Buffer.from(bytes);

   return manifestBytes;
  }
 });

 let staged;

 if(result.status==='PASS'){
  staged={
   schema:SCHEMA,
   status:'READY',
   requestId:raw.requestId,
   issueNumber:event.issue.number,
   githubSha:env.GITHUB_SHA,
   runId:String(env.GITHUB_RUN_ID),
   attempt:String(env.GITHUB_RUN_ATTEMPT),
   manifestSha256:raw.developmentManifestSha256,
   manifestBase64:manifestBytes.toString('base64')
  };
 }else{
  staged={
   schema:SCHEMA,
   status:'BLOCKED',
   code:result.code,
   requestId:raw.requestId,
   issueNumber:event?.issue?.number,
   githubSha:env.GITHUB_SHA,
   runId:String(env.GITHUB_RUN_ID),
   attempt:String(env.GITHUB_RUN_ATTEMPT),
   manifestSha256:raw.developmentManifestSha256
  };
 }

 const bytes=Buffer.from(JSON.stringify(staged)+'\n');

 need(bytes.length<=LIMIT,'DEV_STAGE_OUTPUT_LIMIT');

 fileSystem.writeFileSync(
  developmentStageFile(env),
  bytes,
  {flag:'wx',mode:0o600}
 );

 return {
  status:staged.status,
  code:staged.status==='READY'
   ?'DEV_STAGE_READY'
   :staged.code
 };
}

export async function readStagedDevelopmentApproval({
 raw,env,issueNumber,fileSystem=fs
}={}){
 if(raw?.operation!==OPERATION)return null;

 const location=developmentStageFile(env);

 let value;

 try{
  const stat=fileSystem.lstatSync(location);

  need(
   stat.isFile()&&
   !stat.isSymbolicLink()&&
   stat.size>0&&stat.size<=LIMIT,
   'DEV_STAGE_FILE_INVALID'
  );

  const bytes=fileSystem.readFileSync(location);

  need(bytes.length<=LIMIT,'DEV_STAGE_FILE_INVALID');

  value=JSON.parse(
   new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  );

 }catch{
  need(false,'DEV_STAGE_READ_FAILED');
 }

 if(value?.status==='BLOCKED'){
  need(
   value.schema===SCHEMA&&
   value.requestId===raw.requestId&&
   value.issueNumber===issueNumber&&
   value.githubSha===env.GITHUB_SHA&&
   value.runId===String(env.GITHUB_RUN_ID)&&
   value.attempt===String(env.GITHUB_RUN_ATTEMPT)&&
   value.manifestSha256===raw.developmentManifestSha256,
   'DEV_STAGE_BINDING_MISMATCH'
  );

  const code=/^DEV_(?:MANIFEST|APPROVAL|INTAKE|STAGE)_[A-Z0-9_]{1,80}$/
   .test(value.code??'')
    ?value.code
    :'DEV_STAGE_APPROVAL_BLOCKED';

  need(false,code);
 }

 need(exact(value,[
  'schema','status','requestId','issueNumber',
  'githubSha','runId','attempt',
  'manifestSha256','manifestBase64'
 ]),'DEV_STAGE_FIELDS_INVALID');

 need(
  value.schema===SCHEMA&&
  value.status==='READY'&&
  value.requestId===raw.requestId&&
  value.issueNumber===issueNumber&&
  value.githubSha===env.GITHUB_SHA&&
  value.runId===String(env.GITHUB_RUN_ID)&&
  value.attempt===String(env.GITHUB_RUN_ATTEMPT)&&
  value.manifestSha256===raw.developmentManifestSha256,
  'DEV_STAGE_BINDING_MISMATCH'
 );

 need(
  typeof value.manifestBase64==='string'&&
  value.manifestBase64.length<=87384,
  'DEV_STAGE_ENCODING_INVALID'
 );

 const bytes=Buffer.from(value.manifestBase64,'base64');

 need(
  bytes.toString('base64')===value.manifestBase64,
  'DEV_STAGE_ENCODING_INVALID'
 );

 return await validateDevelopmentApproval(
  raw,bytes,{
   issueNumber,
   githubSha:env.GITHUB_SHA
  }
 );
}