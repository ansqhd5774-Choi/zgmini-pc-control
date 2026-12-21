#!/usr/bin/env node
// Public GitHub Issues may be observed on GitHub-hosted CI; never dispatch them
// to an operating PC or treat GitHub ownership as a B-effect approval.
import {PUBLIC_READBACK_OPERATION, PUBLIC_READBACK_EXTRA, validPublicReadbackScope} from '../controller/public-readback-request-contract.mjs';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {CLINE_DEVELOPMENT_CAPABILITIES, validateTargetBranch} from '../controller/cline-development-request-contract.mjs';
import {pathToFileURL} from 'node:url';
import {validateIsolatedVerifyRequest} from '../controller/cline-development-isolated-verify.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control', REPO_ID=1442936296;
const OWNER='ansqhd5774-Choi', OWNER_ID=327938088;
// Public host-side precheck remains source-only. A maintenance postcheck is
// a candidate only when its Issue title, requestId and A operation are the
// exact immutable relationship already produced by tools/update.mjs.
// The hosted observer must recognize every *existing* grade-A operation
// accepted by the fixed owner-only PC policy, not just runner-smoke.
// It only labels a source-only candidate; it can never grant PC execution.
function readPolicy(){
 try{
  const file=new URL('../config/operations.json',import.meta.url);
  const stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size<2||stat.size>131072)
   return null;
  const policy=JSON.parse(fs.readFileSync(file,'utf8'));
  return policy?.schema==='ZGMINI_PC_OPERATIONS_V1'&&
   policy.controlRepository===REPO&&policy.sourceRepository===SOURCE_REPO&&
   policy.mutationsEnabled===false&&policy.maxAutomaticRetries===0&&
   policy.operations!==null&&typeof policy.operations==='object'&&
   !Array.isArray(policy.operations)?policy:null;
 }catch{return null;}
}
function fixedGradeACandidate(operation){
 const policy=readPolicy();
 return Boolean(typeof operation==='string'&&/^[a-z0-9-]{3,80}$/.test(operation)&&
  policy&&Object.hasOwn(policy.operations,operation)&&policy.operations[operation]?.grade==='A');
}
function isPublicAReviewScope(issue,request){
 if(issue?.title==='pc-job')return typeof request?.requestId==='string'&&
  !request.requestId.endsWith('-postcheck')&&
  fixedGradeACandidate(request.operation);
 if(typeof request?.requestId!=='string')return false;
 const base=request.requestId.endsWith('-postcheck')
  ?request.requestId.slice(0,-'-postcheck'.length):request.requestId;
 if(!/^pc-[a-z0-9][a-z0-9-]{7,75}$/.test(base))return false;
 return issue?.title==='PC Update '+base+' postcheck'&&
   ['core-status','source-audit','fear-greed-archive-status'].includes(request.operation);
}

const SOURCE_REPO='ansqhd5774-Choi/zgmini', FIELDS=[
  'schema','requestId','chatId','operation','sourceRepository','sourceBranch','sourceSha'
];
const SHA40=/^[a-f0-9]{40}$/;
const REQUEST_ID=/^pc-[a-z0-9][a-z0-9-]{7,75}$/;
const CHAT_ID=/^chat-[a-z0-9][a-z0-9-]{3,75}$/;
const noAuthority={schema:'ZGMINI_PUBLIC_PC_JOB_REVIEW_V1',
  operationalWrites:0,executionAuthorized:false,selfHostedAuthorized:false,
  controllerBAuthorized:false,approvalVerified:false,sourceOnly:true};
const blocked=code=>({...noAuthority,status:'BLOCKED',code});
// Fixed classifications only: never expose body values, paths or digests on denial.
const deniedContract=reason=>({...blocked('PUBLIC_PC_JOB_CONTRACT_DENIED'),contractReason:reason});

export function assessPublicPcJobCandidate({event,env}={}) {
  if(env?.GITHUB_REPOSITORY!==REPO||env.GITHUB_EVENT_NAME!=='issues'||
     env.RUNNER_ENVIRONMENT!=='github-hosted'||env.GITHUB_ACTOR!==OWNER||
     !SHA40.test(env.GITHUB_SHA??''))return blocked('PUBLIC_PC_JOB_EVENT_OR_HOST_DENIED');
  const r=event?.repository;
  if(r?.id!==REPO_ID||r?.full_name!==REPO||r.private!==false||
     r.visibility!=='public'||r.owner?.id!==OWNER_ID||r.owner.login!==OWNER)
    return blocked('PUBLIC_PC_JOB_REPOSITORY_DENIED');
  const issue=event?.issue;
  if(event?.sender?.id!==OWNER_ID||event.sender.login!==OWNER||
     issue?.user?.id!==OWNER_ID||issue.user.login!==OWNER||
     issue.state!=='open'||
     !Number.isSafeInteger(issue.number)||issue.number<=0||
     // GitHub 'issues' webhook identifies the Issue in issue.number;
     // some valid payloads do not carry a redundant top-level number.
     (Object.hasOwn(event,'number')&&event.number!==issue.number)||issue.pull_request||
     !Array.isArray(issue.labels)||!issue.labels.some(l=>l?.name==='pc-job'))
    return blocked('PUBLIC_PC_JOB_ISSUE_IDENTITY_DENIED');
  if(issue.title!=='pc-job'&&
     !/^PC Update pc-[a-z0-9][a-z0-9-]{7,75} postcheck$/.test(issue.title??''))
    return {...blocked('PUBLIC_PC_JOB_ISSUE_IDENTITY_DENIED'),contractReason:'TITLE_MISMATCH'};
  if(event.action!=='opened'&&
    !(event.action==='labeled'&&event.label?.name==='pc-job'&&
      env.ZGMINI_PC_JOB_LATE_LABEL_ENABLED==='true'))
    return blocked('PUBLIC_PC_JOB_ACTION_DENIED');
  const body=issue.body;
  if(typeof body!=='string'||Buffer.byteLength(body,'utf8')>16384||body.length<2)
    return blocked('PUBLIC_PC_JOB_BODY_INVALID');
  let request;
  try {request=JSON.parse(body);}
  catch{return blocked('PUBLIC_PC_JOB_BODY_INVALID');}
  // Compact roundtrip disallows duplicate keys, hidden extra data and aliases.
  if(!request||typeof request!=='object'||Array.isArray(request))
    return deniedContract('OBJECT_SHAPE');
  if(body!==JSON.stringify(request))return deniedContract('NON_COMPACT_BODY');
  if(FIELDS.some(field=>!Object.hasOwn(request,field)))
    return deniedContract('REQUIRED_FIELDS');
  // Match the installed Controller's bounded, already-supported scoped A
  // shape. This observer verifies syntax only; the credential-isolated
  // installed stager remains the sole authority for actual manifest bytes.
  const scopedPreimage=issue.title==='pc-job'&&
    request.operation==='writer-install-preimage-readonly'&&
    Object.keys(request).length===FIELDS.length+2&&
    Object.hasOwn(request,'preimageManifestPath')&&
    Object.hasOwn(request,'preimageManifestSha256')&&
    typeof request.preimageManifestPath==='string'&&
    /^approvals\/writer-preimage\/[a-z0-9][a-z0-9-]{3,79}\.json$/.test(request.preimageManifestPath)&&
    typeof request.preimageManifestSha256==='string'&&
    /^[0-9a-f]{64}$/.test(request.preimageManifestSha256);
  const readback=request.operation===PUBLIC_READBACK_OPERATION;
  const scopedReadback=readback&&issue.title==='pc-job'&&Object.keys(request).length===FIELDS.length+PUBLIC_READBACK_EXTRA.length&&PUBLIC_READBACK_EXTRA.every(k=>Object.hasOwn(request,k))&&validPublicReadbackScope(request);
  if(readback&&!scopedReadback)return deniedContract('SCOPED_READBACK_SHAPE');
  const development=request.operation===CLINE_DEVELOPMENT_CAPABILITIES.operation;
  const scopedDevelopment=development&&issue.title==='pc-job'&&
    Object.keys(request).length===FIELDS.length+2&&
    request.developmentManifestPath==='approvals/cline-development/'+request.requestId+'.json'&&
    typeof request.developmentManifestSha256==='string'&&
    /^[0-9a-f]{64}$/.test(request.developmentManifestSha256)&&
    validateTargetBranch(request.sourceBranch)===null;
  const isolated=request.operation==='cline-development-isolated-verify';
  const scopedIsolated=isolated&&issue.title==='pc-job'&&
    Object.keys(request).length===FIELDS.length+3&&
    ['allowedFiles','testFiles','proposal'].every(k=>Object.hasOwn(request,k))&&
    validateIsolatedVerifyRequest({schema:'ZGMINI_CLINE_ISOLATED_VERIFY_V1',requestId:request.requestId,sourceRepository:request.sourceRepository,sourceSha:request.sourceSha,targetBranch:request.sourceBranch,allowedFiles:request.allowedFiles,testFiles:request.testFiles,proposal:request.proposal}).status==='REQUEST_VALID';
  if(isolated&&!scopedIsolated)return deniedContract('SCOPED_ISOLATED_VERIFY_SHAPE');
  if(development&&!scopedDevelopment)return deniedContract('SCOPED_DEVELOPMENT_SHAPE');
  if(Object.keys(request).length!==FIELDS.length&&!scopedPreimage&&!scopedDevelopment&&!scopedIsolated&&!scopedReadback)
    return deniedContract(request.operation==='writer-install-preimage-readonly'?
      'SCOPED_PREIMAGE_SHAPE':'FIELD_COUNT');
  if(request.schema!=='ZGMINI_PC_JOB_V1')return deniedContract('SCHEMA');
  if(!scopedIsolated&&!REQUEST_ID.test(request.requestId??''))return deniedContract('REQUEST_ID');
  if(!CHAT_ID.test(request.chatId??''))return deniedContract('CHAT_ID');
  if(!isPublicAReviewScope(issue,request))return deniedContract('OPERATION_OR_TITLE_SCOPE');
  if(request.sourceRepository!==SOURCE_REPO)return deniedContract('SOURCE_REPOSITORY');
  if(!scopedDevelopment&&!scopedIsolated&&request.sourceBranch!=='main')return deniedContract('SOURCE_BRANCH');
  if(!SHA40.test(request.sourceSha??''))return deniedContract('SOURCE_SHA');
  return {...noAuthority,status:'CANDIDATE_ONLY',code:'PUBLIC_PC_JOB_READONLY_CANDIDATE',
    issueNumber:issue.number,requestDigest:createHash('sha256').update(body).digest('hex')};
}

export function runPublicPcJobCandidate(env=process.env) {
  if(typeof env?.GITHUB_EVENT_PATH!=='string'||!env.GITHUB_EVENT_PATH)
    return blocked('PUBLIC_PC_JOB_EVENT_FILE_INVALID');
  let event;
  try{
    const stat=fs.lstatSync(env.GITHUB_EVENT_PATH);
    if(!stat.isFile()||stat.isSymbolicLink()||stat.size<2||stat.size>1_000_000)
      return blocked('PUBLIC_PC_JOB_EVENT_FILE_INVALID');
    event=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
  }catch{return blocked('PUBLIC_PC_JOB_EVENT_FILE_INVALID');}
  return assessPublicPcJobCandidate({event,env});
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const outcome=runPublicPcJobCandidate();
  process.stdout.write(JSON.stringify(outcome)+'\n');
  if(outcome.status==='BLOCKED'&&process.env.GITHUB_STEP_SUMMARY){
    try{fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
      '## PC request intake rejected\nNot a running PC request.\n\nCode: `'+outcome.code+'`\n\nReason: `'+(outcome.contractReason??'ADMISSION_DENIED')+'`\n\nGeneral A request: title/label `pc-job`, compact contract JSON body. No automatic PC retry.\n');}catch{}
  }
  // A valid candidate is not an operational PASS. Reject invalid CI inputs.
  if(outcome.status==='BLOCKED')process.exitCode=1;
}
