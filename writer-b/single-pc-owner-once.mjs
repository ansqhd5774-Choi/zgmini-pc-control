// Fixed local Owner B transaction. No Native-policy/ACL/admin transition.
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {SINGLE_PC_WRITER as FIXED,authorizeSinglePcWriterOwner,SCOPED_LOCAL_WRITER_REQUEST_SCHEMA,
 readScopedLocalWriterRequest,authorizeScopedLocalWriter,sha256} from './contract.mjs';
import {makeWindowsBAdapter,prepareScopedWriterBManifest,safePreparationDiagnostics} from './windows-adapter.mjs';
import {validatePreimageApproval} from '../controller/preimage-manifest-contract.mjs';
import {readFixedReadonlyBytes} from '../controller/fixed-readonly-bytes.mjs';
import {performWriterBInstall,verifyWriterBPreimage,verifyWriterBCandidate} from './installer.mjs';
import {isolatedGitEnvironment} from './git-environment.mjs';
import {safeWriterBImportDiagnostic,safeWriterBImportDiagnosticBatch,writerBImportDiagnosticProjection} from './import-availability.mjs';
import {prepareNativeCoreRelease,authorizeNativeCoreRelease,executeNativeCoreRelease} from './native-core-release.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control';
const root=fileURLToPath(new URL('../',import.meta.url));
const need=(yes,code)=>{if(!yes)throw Object.assign(new Error(code),{code});};
export function singlePcWriterStopCode(error){
 const code=error?.code??'';
 if(/^WRITER_(?:B|NATIVE)_[A-Z0-9_]+$/.test(code))return code;
 if(code==='ENOENT')return 'WRITER_B_SINGLE_PC_REQUIRED_FILE_ABSENT_STOP';
 if(code==='EACCES'||code==='EPERM')return 'WRITER_B_SINGLE_PC_REQUIRED_FILE_ACCESS_STOP';
 if(/^PREIMAGE_STAGE_[A-Z0-9_]+$/.test(code))return 'WRITER_B_'+code;
 return 'WRITER_B_SINGLE_PC_UNEXPECTED_STOP';
}
export function validateLocalSinglePcContext({platform,hostname,env}){
 need(platform==='win32'&&hostname.toUpperCase()==='PC'&&
  !env.GITHUB_ACTIONS&&!env.RUNNER_NAME&&!env.GITHUB_RUN_ID,
  'WRITER_B_SINGLE_PC_LOCAL_OPERATOR_STOP');
}
function run(binary,args,{git=false}={}){
 const r=spawnSync(binary,args,{cwd:root,windowsHide:true,shell:false,
  encoding:'utf8',timeout:30000,maxBuffer:2_000_000,
  env:git?isolatedGitEnvironment(process.env):process.env});
 need(r.status===0&&!r.error,'WRITER_B_SINGLE_PC_EVIDENCE_COMMAND_STOP');
 return r.stdout.trim();
}
// Canonical authenticated GitHub reads also work when the REST core budget
// is exhausted. GraphQL has its own published quota; no credential rotation,
// fabricated identity or Issue/event impersonation is used.
const api=route=>{
 const match=/^repos\/ansqhd5774-Choi\/zgmini-pc-control\/issues\/([1-9][0-9]*)$/.exec(route);
 need(['user','repos/'+REPO,'repos/'+REPO+'/branches/main'].includes(route)||match,'WRITER_B_OWNER_API_ROUTE_STOP');
 const query='query'+(match?'($number:Int!)':'')+'{viewer{login databaseId} repository(owner:"ansqhd5774-Choi",name:"zgmini-pc-control"){databaseId nameWithOwner isPrivate owner{login ... on User{databaseId} ... on Organization{databaseId}} ref(qualifiedName:"refs/heads/main"){target{oid}} '+(match?'issue(number:$number){number state title body author{login ... on User{databaseId}} labels(first:100){nodes{name} pageInfo{hasNextPage}}}':'')+'}}';
 const data=JSON.parse(run('gh',['api','graphql','-f','query='+query,...(match?['-F','number='+match[1]]:[])]));
 need(!data.errors&&data.data?.repository&&data.data?.viewer,'WRITER_B_OWNER_API_READ_STOP');
 const r=data.data.repository;
 if(route==='user')return {id:data.data.viewer.databaseId,login:data.data.viewer.login};
 if(route==='repos/'+REPO)return {id:r.databaseId,full_name:r.nameWithOwner,private:r.isPrivate,owner:{id:r.owner.databaseId,login:r.owner.login}};
 if(route.endsWith('/branches/main'))return {commit:{sha:r.ref?.target?.oid}};
 const i=r.issue;need(i&&!i.labels.pageInfo.hasNextPage,'WRITER_B_OWNER_ISSUE_READ_STOP');
 return {number:i.number,state:i.state.toLowerCase(),title:i.title,body:i.body,user:{id:i.author?.databaseId,login:i.author?.login},labels:i.labels.nodes};
};

function requirePreparationOwner(ok,check){
 if(!ok)throw Object.assign(new Error('WRITER_B_PREPARATION_OWNER_STOP'),{
  code:'WRITER_B_PREPARATION_OWNER_STOP',guardCheck:check});
}
// Closed A remains the default. The independent B adapter may parse a
// never-cancelled open A only to validate its protected terminal receipt.
// This function itself grants neither preparation nor installation.
export function validateScopedPreparationIssue({repository,identity,issue,number,allowOpenForReceipt=false}){
 requirePreparationOwner(repository?.id===FIXED.repositoryId,'OWNER_REPO_ID');
 requirePreparationOwner(repository.full_name===REPO,'OWNER_REPO_NAME');
 requirePreparationOwner(repository.private===false,'OWNER_REPO_VISIBILITY');
 requirePreparationOwner(repository.owner?.id===FIXED.ownerId,'OWNER_REPO_OWNER');
 requirePreparationOwner(identity?.id===FIXED.ownerId,'OWNER_IDENTITY_ID');
 requirePreparationOwner(identity.login==='ansqhd5774-Choi','OWNER_IDENTITY_LOGIN');
 requirePreparationOwner(issue?.user?.id===FIXED.ownerId,'OWNER_ISSUE_AUTHOR_ID');
 requirePreparationOwner(issue.user.login===identity.login,'OWNER_ISSUE_AUTHOR_LOGIN');
 requirePreparationOwner(issue.number===number,'OWNER_ISSUE_NUMBER');
 requirePreparationOwner(issue.state==='closed'||
  (allowOpenForReceipt===true&&issue.state==='open'&&issue.state_reason==null),
  'OWNER_ISSUE_NOT_CLOSED');
 requirePreparationOwner(issue.state!=='closed'||issue.state_reason==null||
  issue.state_reason==='completed','OWNER_ISSUE_CANCELLED');
 requirePreparationOwner(!issue.pull_request,'OWNER_ISSUE_TYPE');
 requirePreparationOwner(issue.title==='pc-job','OWNER_ISSUE_TITLE');
 requirePreparationOwner(issue.labels?.some(x=>x.name==='pc-job'),'OWNER_ISSUE_LABEL');
 let request;
 try{request=JSON.parse(issue.body);}catch{need(false,'WRITER_B_PREPARATION_REQUEST_STOP');}
 const keys=['schema','requestId','chatId','operation','sourceRepository','sourceBranch',
  'sourceSha','preimageManifestPath','preimageManifestSha256'];
 need(request&&Object.keys(request).length===keys.length&&keys.every(k=>Object.hasOwn(request,k))&&
  request.schema==='ZGMINI_PC_JOB_V1'&&request.operation==='writer-install-preimage-readonly'&&
  request.sourceRepository==='ansqhd5774-Choi/zgmini'&&/^[a-z0-9][a-z0-9-]{7,79}$/.test(request.requestId)&&
  /^[a-f0-9]{40}$/.test(request.sourceSha)&&/^[a-f0-9]{64}$/.test(request.preimageManifestSha256)&&
  /^approvals\/writer-preimage\/[a-z0-9][a-z0-9-]{3,79}\.json$/.test(request.preimageManifestPath),
  'WRITER_B_PREPARATION_REQUEST_STOP');
 return request;
}
function gitBlob(pathName){
 const r=spawnSync('git',['cat-file','blob','HEAD:'+pathName],{cwd:root,windowsHide:true,
  shell:false,encoding:null,timeout:30000,maxBuffer:131072,env:isolatedGitEnvironment(process.env)});
 need(r.status===0&&!r.error&&Buffer.isBuffer(r.stdout),'WRITER_B_PREPARATION_BLOB_STOP');
 return r.stdout;
}
export function readScopedWriterLedger(request){
 need(/^[a-z0-9][a-z0-9-]{7,79}$/.test(request?.requestId??''),'WRITER_B_PREPARATION_REQUEST_STOP');
 const installed=String.raw`E:\ZGmini\automation\pc-control`;
 const localRoot=fs.realpathSync.native(installed);
 need(localRoot.toLowerCase()===installed.toLowerCase(),'WRITER_B_PREPARATION_LEDGER_ROOT_STOP');
 const bytes=readFixedReadonlyBytes(path.join(localRoot,'ledger',request.requestId+'.json'),
  {verifiedRoot:localRoot,maxBytes:2000000});
 need(bytes.ok,'WRITER_B_PREPARATION_LEDGER_STOP');
 return JSON.parse(bytes.bytes.toString('utf8'));
}
function prepareLocal({number,candidateRoot,head,report=true,expectedEffectSha256=null}){
 const repository=api('repos/'+REPO),identity=api('user'),issue=api('repos/'+REPO+'/issues/'+number);
 const request=validateScopedPreparationIssue({repository,identity,issue,number:Number(number)});
 const scope=validatePreimageApproval(gitBlob(request.preimageManifestPath),{
  expectedSha256:request.preimageManifestSha256,manifestPath:request.preimageManifestPath});
 const effectPath=request.preimageManifestPath.replace('/writer-preimage/','/writer-effects/');
 const effectBytes=gitBlob(effectPath),effectSha256=sha256(effectBytes);
 need(expectedEffectSha256===null||effectSha256===expectedEffectSha256,'WRITER_B_SCOPED_BYTES_STOP');
 const effect=JSON.parse(effectBytes.toString('utf8'));
 const ledger=readScopedWriterLedger(request);
 if(effect.schema==='ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1'){
  const native=prepareNativeCoreRelease({effect,ledger,candidateRoot});
  const summary={schema:'ZGMINI_SINGLE_PC_WRITER_PREPARATION_RESULT_V1',status:'PREPARED_NOT_AUTHORIZED',issueNumber:Number(number),requestId:request.requestId,controlSha:head,fileCount:effect.files.length||1,effectSha256,manifestSha256:native.hash,operationalWrites:0,executionAuthorized:false};
  if(report)console.log(JSON.stringify(summary));return {summary,native,effectBytes,aRequest:request,aScope:scope};
 }
 const manifest=prepareScopedWriterBManifest({request,ledger,effect,scope,issueNumber:Number(number),candidateRoot});
 const manifestBytes=Buffer.from(JSON.stringify(manifest));
 const summary={schema:'ZGMINI_SINGLE_PC_WRITER_PREPARATION_RESULT_V1',
  status:'PREPARED_NOT_AUTHORIZED',issueNumber:Number(number),requestId:request.requestId,
  controlSha:head,fileCount:manifest.files.length,effectSha256,manifestSha256:sha256(manifestBytes),
  operationalWrites:0,executionAuthorized:false};
 // The raw local manifest stays in this process; no PC hashes are printed.
 if(report)console.log(JSON.stringify(summary));
 return {summary,manifest,effectBytes,manifestBytes,aRequest:request,aScope:scope};
}
export async function main(args=process.argv.slice(2)){
 validateLocalSinglePcContext({platform:process.platform,hostname:os.hostname(),env:process.env});
 need(args.length===3&&['--prepare','--preflight','--execute','--native-prepare','--native-execute'].includes(args[0])&&
  /^[1-9][0-9]{0,8}$/.test(args[1])&&path.isAbsolute(args[2]),
  'WRITER_B_SINGLE_PC_ARGUMENT_STOP');
 const [mode,number,candidateRoot]=args;
 const head=run('git',['rev-parse','HEAD'],{git:true});
 const main=api(`repos/${REPO}/branches/main`).commit.sha;
 if(head!==main){run('git',['fetch','--no-tags','origin','main'],{git:true});run('git',['merge-base','--is-ancestor',head,main],{git:true});}
 need(run('git',['status','--porcelain=v1','--untracked-files=all'],{git:true})==='',
  'WRITER_B_SINGLE_PC_CONTROL_DIRTY_STOP');
 if(mode==='--native-prepare'||mode==='--native-execute'){
  const repository=api('repos/'+REPO),identity=api('user'),issue=api('repos/'+REPO+'/issues/'+number),context={repository,identity,issue,controlSha:head};
  const request=mode==='--native-execute'?readScopedLocalWriterRequest(context):null;
  const aIssue=request?api('repos/'+REPO+'/issues/'+request.preimageIssueNumber):issue;
  const aRequest=validateScopedPreparationIssue({repository,identity,issue:aIssue,number:aIssue.number});
  const ledger=readScopedWriterLedger(aRequest),effectBytes=gitBlob(aRequest.preimageManifestPath.replace('/writer-preimage/','/writer-effects/'));
  if(mode==='--native-prepare'){
   const prepared=prepareNativeCoreRelease({effect:JSON.parse(effectBytes),ledger,candidateRoot});
   const summary={...prepared.summary,effectSha256:sha256(effectBytes)};console.log(JSON.stringify(summary));return summary;
  }
  const planFile=path.join(os.tmpdir(),'zgmini-native-core-plans',request.approvalManifestSha256+'.json');
  const st=fs.lstatSync(planFile);need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size>200&&st.size<32*1024*1024,'WRITER_NATIVE_PRIVATE_PLAN_STOP');
  const planBytes=fs.readFileSync(planFile),fresh=api('repos/'+REPO+'/issues/'+number);
  need(fresh.body===issue.body,'WRITER_B_SCOPED_REQUEST_DRIFT_STOP');
  const auth=authorizeNativeCoreRelease({context:{...context,issue:fresh},effectBytes,planBytes,aRequest,ledger});
  const result=executeNativeCoreRelease(auth);console.log(JSON.stringify(result));return result;
 }
 if(mode==='--prepare')return prepareLocal({number,candidateRoot,head});
 const repository=api('repos/'+REPO),identity=api('user'),issue=api('repos/'+REPO+'/issues/'+number);
 const context={repository,identity,issue,controlSha:head};
 let schema;
 try{schema=JSON.parse(issue.body)?.schema;}catch{}
 let auth;
 if(schema===SCOPED_LOCAL_WRITER_REQUEST_SCHEMA){
  const request=readScopedLocalWriterRequest(context);
  const prepared=prepareLocal({number:request.preimageIssueNumber,candidateRoot,head,
   report:false,expectedEffectSha256:request.effectSha256});
  // Re-read the original B Issue before admission. A changed body or closed
  // request is not authorized by the earlier preparation.
  const fresh=api('repos/'+REPO+'/issues/'+number);
  need(fresh.body===issue.body,'WRITER_B_SCOPED_REQUEST_DRIFT_STOP');
  if(prepared.native){
   const nativeAuth=authorizeNativeCoreRelease({context:{...context,issue:fresh},effectBytes:prepared.effectBytes,planBytes:prepared.native.bytes,aRequest:prepared.aRequest,ledger:readScopedWriterLedger(prepared.aRequest)});
   const result=executeNativeCoreRelease(nativeAuth);console.log(JSON.stringify(result));if(result.status!=='WRITER_NATIVE_CORE_REGISTERED')process.exitCode=1;return result;
  }
  auth=authorizeScopedLocalWriter({...context,issue:fresh,
   effectBytes:prepared.effectBytes,manifestBytes:prepared.manifestBytes,
   aRequest:prepared.aRequest,aScope:prepared.aScope});
 }else{
  // Preserve the historical exact four-file local Owner transaction.
  const bytes=Buffer.from(run('git',['cat-file','blob','HEAD:'+FIXED.manifestPath],{git:true})+'\n');
  need(sha256(bytes)===FIXED.manifestSha256,'WRITER_B_SINGLE_PC_APPROVAL_BYTES_STOP');
  auth=authorizeSinglePcWriterOwner({...context,manifestBytes:bytes});
 }
 const io=makeWindowsBAdapter(auth,{candidateRoot,controlRoot:root});
 if(mode==='--preflight'){
  verifyWriterBPreimage(auth.manifest,await io.readPcPreimage());
  verifyWriterBCandidate(auth.manifest,await io.readCandidate());
  const result={schema:'ZGMINI_SINGLE_PC_WRITER_RESULT_V1',status:'PREFLIGHT_PASS',
   requestId:auth.requestId,issueNumber:auth.issueNumber,controlSha:head,
   manifestSha256:auth.manifestSha256,operationalWrites:0};
  console.log(JSON.stringify(result));return result;
 }
 const result=await performWriterBInstall(auth,io);
 const output={schema:'ZGMINI_SINGLE_PC_WRITER_RESULT_V1',requestId:auth.requestId,
  issueNumber:auth.issueNumber,controlSha:head,manifestSha256:auth.manifestSha256,result};
 console.log(JSON.stringify(output));
 if(result.status!=='WRITER_B_INSTALLED_VERIFIED')process.exitCode=1;
 return output;
}
export function privatePreparationImportEvidence(error){
 const e=error?.importFailure??error;
 const diagnostic=safeWriterBImportDiagnostic(e);
 if(!diagnostic)return {};
 return {privateImportDiagnostics:{code:e.code,diagnostic,...(safeWriterBImportDiagnosticBatch(e)??{})}};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{await main();}catch(e){console.log(JSON.stringify({status:'WRITER_B_SINGLE_PC_SETUP_STOP',
  code:singlePcWriterStopCode(e),
  ...writerBImportDiagnosticProjection(e),
  ...(safePreparationDiagnostics(e)?{preparationDiagnostics:safePreparationDiagnostics(e)}:{}),
  ...(process.argv[2]==='--prepare'?privatePreparationImportEvidence(e):{}),
  ...(e.preimageCheck?{preimageCheck:e.preimageCheck}:{})}));process.exitCode=1;}
}
