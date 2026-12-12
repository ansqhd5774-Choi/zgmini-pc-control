import {createHash} from 'node:crypto';
import {attestOwnerPcJobEvent} from './common.mjs';
import {verifyPinnedSdk} from './cline-development-sdk-integrity.mjs';

const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const SOURCE='ansqhd5774-Choi/zgmini';
const OPERATION='cline-development-proposal';
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const MAX_BYTES=65536;

const exact=(v,keys)=>
 v!==null&&typeof v==='object'&&!Array.isArray(v)&&
 Object.keys(v).length===keys.length&&
 keys.every(k=>Object.hasOwn(v,k));

const sha256=bytes=>
 createHash('sha256').update(bytes).digest('hex');

function need(ok,code){
 if(!ok)throw Object.assign(Error(code),{code});
}

export function validateDevelopmentIntake(raw){
 need(exact(raw,[
  'schema','requestId','chatId','operation',
  'sourceRepository','sourceBranch','sourceSha',
  'developmentManifestPath',
  'developmentManifestSha256'
 ]),'DEV_INTAKE_FIELDS');

 need(
  raw.schema==='ZGMINI_PC_JOB_V1'&&
  raw.operation===OPERATION&&
  raw.sourceRepository===SOURCE,
  'DEV_INTAKE_SCOPE'
 );

 need(
  /^[a-z0-9][a-z0-9-]{7,79}$/.test(raw.requestId)&&
  /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(raw.chatId),
  'DEV_INTAKE_ID'
 );

 need(
  SHA40.test(raw.sourceSha)&&
  /^codex\/[a-zA-Z0-9_.-]+$/.test(raw.sourceBranch)&&
  !raw.sourceBranch.includes('..')&&
  !raw.sourceBranch.startsWith('codex/.')&&
  !raw.sourceBranch.endsWith('.')&&
  !raw.sourceBranch.endsWith('.lock'),
  'DEV_INTAKE_SOURCE'
 );

 need(
  raw.developmentManifestPath===
   'approvals/cline-development/'+raw.requestId+'.json'&&
  SHA64.test(raw.developmentManifestSha256),
  'DEV_INTAKE_MANIFEST'
 );

 return raw;
}

export async function validateDevelopmentApproval(
 raw,bytes,{issueNumber,githubSha}={}
){
 validateDevelopmentIntake(raw);

 need(
  Number.isSafeInteger(issueNumber)&&issueNumber>0&&
  SHA40.test(githubSha),
  'DEV_APPROVAL_PROVENANCE'
 );

 need(
  Buffer.isBuffer(bytes)&&
  bytes.length>0&&bytes.length<=MAX_BYTES,
  'DEV_APPROVAL_BYTES'
 );

 need(
  sha256(bytes)===raw.developmentManifestSha256,
  'DEV_APPROVAL_HASH_MISMATCH'
 );

 let manifest;

 try{
  manifest=JSON.parse(
   new TextDecoder('utf-8',{fatal:true})
    .decode(bytes)
  );
 }catch{
  need(false,'DEV_APPROVAL_JSON');
 }

 need(exact(manifest,[
  'schema','status','scope','request','spec'
 ]),'DEV_APPROVAL_FIELDS');

 need(
  manifest.schema==='ZGMINI_CLINE_APPROVAL_V1'&&
  manifest.status==='APPROVED'&&
  manifest.scope==='PROPOSAL_ONLY',
  'DEV_APPROVAL_SCOPE'
 );

 const {request,spec}=manifest;

 need(
  request?.requestId===raw.requestId&&
  request.issueNumber===issueNumber&&
  request.sourceRepository===raw.sourceRepository&&
  request.sourceSha===raw.sourceSha&&
  request.targetBranch===raw.sourceBranch,
  'DEV_APPROVAL_REQUEST_MISMATCH'
 );

 need(
  verifyPinnedSdk().status==='PASS',
  'DEV_APPROVAL_SDK_UNVERIFIED'
 );

 const {validateDevelopmentRequest}=await import(
  './cline-development-request-contract.mjs'
 );

 need(
  validateDevelopmentRequest(request,spec).status===
   'CONTRACT_VALID',
  'DEV_APPROVAL_CONTRACT_REJECTED'
 );

 return {
  status:'PASS',
  code:'DEV_APPROVAL_MANIFEST_VERIFIED',
  request,
  spec,
  provenance:{
   controlRepository:CONTROL,
   githubSha,
   issueNumber,
   manifestSha256:raw.developmentManifestSha256
  }
 };
}

// This function is intended for the existing credential-isolated
// staging process. It never invokes Cline or Ollama.
export async function authenticateDevelopmentApproval({
 event,env,policy,readManifest
}={}){
 try{
  const admitted=attestOwnerPcJobEvent(
   event,env,policy
  );

  need(
   admitted.ownerVerified===true,
   'DEV_APPROVAL_OWNER_UNVERIFIED'
  );

  const raw=validateDevelopmentIntake(
   JSON.parse(event.issue.body)
  );

  need(
   policy.operations?.[OPERATION]?.grade==='A'&&
   policy.mutationsEnabled===false,
   'DEV_APPROVAL_POLICY_DENIED'
  );

  need(
   SHA40.test(env.GITHUB_SHA)&&
   typeof readManifest==='function',
   'DEV_APPROVAL_READER_UNAVAILABLE'
  );

  const bytes=await readManifest({
   repository:CONTROL,
   path:raw.developmentManifestPath,
   ref:env.GITHUB_SHA
  });

  return await validateDevelopmentApproval(
   raw,bytes,{
    issueNumber:event.issue.number,
    githubSha:env.GITHUB_SHA
   }
  );

 }catch(error){
  return {
   status:'BLOCKED',
   code:/^[A-Z0-9_]{1,100}$/.test(error?.code??'')
    ?error.code
    :'DEV_APPROVAL_AUTHENTICATION_FAILED',
   operationalWrites:0,
   modelInferenceCalls:0
  };
 }
}