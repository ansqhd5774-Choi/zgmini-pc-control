#!/usr/bin/env node
// CI-native Writer B source-only execution adapter. Not an Owner Issue,
// Controller installer, provider collector, or policy activation path.
// The independent scope remains disabled until an explicitly installed
// nativeWriterBExecutionEnabled grant and exact adapter SHA are present.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readNativeScope,observeNativeReceiver} from './native-receiver-observe.mjs';
import {authorizeWriterBNative} from '../writer-b/contract.mjs';
import {makeWindowsBAdapter} from '../writer-b/windows-adapter.mjs';
import {performWriterBInstall} from '../writer-b/installer.mjs';
import {sanitizeWriterBResult} from '../writer-b/report.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control';
const SELF=fileURLToPath(import.meta.url);
const fail=code=>{throw Object.assign(new Error(code),{code});};
const need=(yes,code)=>{if(!yes)fail(code);};
const HASH=/^[a-f0-9]{40}$/;
const SAFE_CODE=/^WRITER_B_[A-Z0-9_]{1,100}$/;
const FILE=/^approvals\/writer-updates\/[a-z0-9][a-z0-9._-]{0,95}\.json$/;

const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const SHA64=/^[a-f0-9]{64}$/;
const digest=value=>createHash('sha256').update(value).digest('hex');

/** Recover immutable request identity only from exact installed scope + dispatch input hashes. */
export function nativeWriterBFailureIdentity({event,scope,controlSourceSha}={}){
 const p=scope?.policy,inputs=event?.inputs;
 if(event?.repository?.id!==1442936296||event.repository.full_name!==REPO||
    event.sender?.id!==41898282||event.sender?.login!=='github-actions[bot]'||
    event.sender?.type!=='Bot'||!inputs||inputs.effect!=='B_WRITER_SOURCE'||
    !/^[1-9][0-9]{0,18}$/.test(inputs.source_run_id??'')||inputs.source_attempt!=='1'||
    !SHA64.test(inputs.approval_sha256??'')||!SHA64.test(inputs.request_sha256??'')||
    !SHA64.test(inputs.effect_key??'')||p?.effect!=='B_WRITER_SOURCE'||
    p.enabled!==true||p.nativeWriterBExecutionEnabled!==true||
    !Buffer.isBuffer(scope.requestBytes)||!Buffer.isBuffer(scope.approvalBytes)||
    digest(scope.requestBytes)!==p.approvedRequestSha256||
    digest(scope.approvalBytes)!==p.businessApprovalSha256||
    inputs.approval_sha256!==p.businessApprovalSha256||
    inputs.request_sha256!==p.approvedRequestSha256||!HASH.test(controlSourceSha??''))return null;
 let request,manifest;try{request=JSON.parse(scope.requestBytes.toString('utf8'));
  manifest=JSON.parse(scope.approvalBytes.toString('utf8'));}catch{return null;}
 if(!request||typeof request!=='object'||Array.isArray(request)||
    !Buffer.from(JSON.stringify(request)).equals(scope.requestBytes)||
    request.schema!=='ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1'||
    !UUID.test(request.requestId??'')||
    typeof request.chatId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(request.chatId)||
    request.operation!=='pc-writer-source-install'||request.controlRepository!==REPO||
    !FILE.test(request.approvalManifestPath??'')||
    !SHA64.test(request.approvalManifestSha256??'')||
    manifest?.schema!=='ZGMINI_PC_WRITER_SOURCE_B_APPROVAL_V1'||
    manifest.status!=='APPROVED_B'||manifest.scope!=='PC_WRITER_APPROVED_FILE_OVERLAY_ONLY'||
    manifest.runCount!==1||!HASH.test(manifest.candidateSourceSha??'')||
    request.approvalManifestSha256!==p.businessApprovalSha256)return null;
 const key=digest(Buffer.from(JSON.stringify(['B_WRITER_SOURCE',p.businessApprovalSha256,p.approvedRequestSha256])));
 if(inputs.effect_key!==key||
   (p.sourceRunMode==='EVENT_COMPLETION_V1'?
    (Object.hasOwn(p,'sourceRunId')||p.sourceAttempt!==1):
    (String(p.sourceRunId)!==inputs.source_run_id||String(p.sourceAttempt)!=='1')))return null;
 return Object.freeze({requestId:request.requestId,requestSha256:p.approvedRequestSha256,
  approvalSha256:p.businessApprovalSha256,effectKey:key,sourceRunId:inputs.source_run_id,
  sourceAttempt:inputs.source_attempt,approvalManifestPath:request.approvalManifestPath,
  approvalManifestSha256:request.approvalManifestSha256,candidateSourceSha:manifest.candidateSourceSha,
  controlSourceSha});
}
function readFailureIdentity(env,io=fs){
 try{const file=env.GITHUB_EVENT_PATH;if(typeof file!=='string'||!path.isAbsolute(file))return null;
  const st=io.lstatSync(file);if(!st.isFile()||st.isSymbolicLink()||st.size<2||st.size>32768)return null;
  const event=JSON.parse(io.readFileSync(file,'utf8')),scope=readNativeScope('B_WRITER_SOURCE');
  return nativeWriterBFailureIdentity({event,scope,controlSourceSha:env.GITHUB_SHA});
 }catch{return null;}
}

// The installed Controller identity comes from fixed operating-host metadata,
// never an event input, the PR checkout, or the native policy itself.
// Public Writer B re-reads this on both preflight and execution admissions.
const INSTALLED_CONTROLLER_ROOT='E:\\ZGmini\\automation\\pc-control';
export function readInstalledControllerSha({
 root=INSTALLED_CONTROLLER_ROOT,io=fs
}={}){
 const stop=()=>fail('WRITER_B_NATIVE_INSTALLED_CONTROLLER_UNVERIFIED_STOP');
 if(typeof root!=='string'||!path.isAbsolute(root)||root.includes('\0'))stop();
 const resolved=path.resolve(root);
 for(let cursor=resolved;;){
  let st;
  try{st=io.lstatSync(cursor);}catch{stop();}
  if(!st.isDirectory()||st.isSymbolicLink())stop();
  const parent=path.dirname(cursor);
  if(parent===cursor)break;
  cursor=parent;
 }
 const filename=path.join(resolved,'host.json');
 let before,after,a,b;
 try{
  before=io.lstatSync(filename);
  if(!before.isFile()||before.isSymbolicLink()||
   before.size<2||before.size>65536||before.nlink!==1)stop();
  a=io.readFileSync(filename);b=io.readFileSync(filename);
  after=io.lstatSync(filename);
 }catch{stop();}
 if(!Buffer.isBuffer(a)||!Buffer.isBuffer(b)||!a.equals(b)||
  a.length!==before.size||after.size!==before.size||
  after.mtimeMs!==before.mtimeMs||after.ino!==before.ino)stop();
 let metadata;
 try{metadata=JSON.parse(a.toString('utf8'));}catch{stop();}
 if(!metadata||typeof metadata!=='object'||Array.isArray(metadata)||
  !HASH.test(metadata.controllerSourceSha??''))stop();
 return metadata.controllerSourceSha;
}

export function safeApprovedManifest(root,relative){
 need(typeof root==='string'&&path.isAbsolute(root)&&
  FILE.test(relative??''),'WRITER_B_NATIVE_APPROVAL_PATH_STOP');
 let cursor=path.resolve(root);
 for(const part of relative.split('/').slice(0,-1)){
  const st=fs.lstatSync(cursor);
  need(st.isDirectory()&&!st.isSymbolicLink(),'WRITER_B_NATIVE_REPARSE_POINT_STOP');
  cursor=path.join(cursor,part);
 }
 const dir=fs.lstatSync(cursor);
 need(dir.isDirectory()&&!dir.isSymbolicLink(),'WRITER_B_NATIVE_REPARSE_POINT_STOP');
 const pathname=path.join(root,...relative.split('/'));
 const st=fs.lstatSync(pathname);
 need(st.isFile()&&!st.isSymbolicLink()&&st.size>200&&st.size<=65536,
  'WRITER_B_NATIVE_APPROVAL_SOURCE_STOP');
 // Git for Windows may materialize LF review bytes as CRLF even when the
 // exact pinned checkout is clean. Compare the installed approval against
 // the immutable Git blob, not the platform-converted worktree view.
 const canonical=spawnSync('git',['-C',root,'cat-file','blob','HEAD:'+relative],{
  encoding:'buffer',shell:false,windowsHide:true,timeout:15000,maxBuffer:131072,
  env:{...process.env,GIT_NO_REPLACE_OBJECTS:'1'}
 });
 need(canonical.status===0&&canonical.error===undefined&&
  Buffer.isBuffer(canonical.stdout)&&canonical.stdout.length>200&&
  canonical.stdout.length<=65536,'WRITER_B_NATIVE_APPROVAL_SOURCE_STOP');
 return canonical.stdout;
}
function gitHead(root){
 need(typeof root==='string'&&path.isAbsolute(root)&&
  fs.lstatSync(root).isDirectory()&&!fs.lstatSync(root).isSymbolicLink(),
  'WRITER_B_NATIVE_CHECKOUT_MISSING_STOP');
 const result=spawnSync('git',['-C',root,'rev-parse','HEAD'],{
  encoding:'utf8',shell:false,windowsHide:true,timeout:15000});
 const head=result.status===0?result.stdout.trim():'';
 need(HASH.test(head),'WRITER_B_NATIVE_CHECKOUT_SHA_STOP');
 return head;
}
// The nested checkout must be its own exact Git worktree, not an arbitrary
// directory that inherits the parent repository HEAD. Tracked source drift
// is rejected; the separately checked-out candidate is not a tracked change.
function gitControlHead(root){
 const head=gitHead(root);
 const read=args=>spawnSync('git',['-C',root,...args],{
  encoding:'utf8',shell:false,windowsHide:true,timeout:15000});
 const top=read(['rev-parse','--show-toplevel']);
 const comparable=v=>process.platform==='win32'?path.resolve(v).toLowerCase():path.resolve(v);
 need(top.status===0&&comparable(top.stdout.trim())===comparable(root),
  'WRITER_B_NATIVE_CHECKOUT_ROOT_STOP');
 const status=read(['status','--porcelain','--untracked-files=no']);
 need(status.status===0&&status.stdout.trim()==='','WRITER_B_NATIVE_CHECKOUT_DIRTY_STOP');
 return head;
}
async function getJson(route,token){
 need(typeof route==='string'&&
  /^(?:actions\/runs\/[0-9]+\/attempts\/[0-9]+|contents\/\.github\/workflows\/[a-z0-9-]+\.yml\?ref=[a-f0-9]{40})$/.test(route),
  'WRITER_B_NATIVE_GITHUB_READ_ROUTE_STOP');
 const res=await fetch('https://api.github.com/repos/'+REPO+'/'+route,{
  method:'GET',signal:AbortSignal.timeout(12000),headers:{
   Accept:'application/vnd.github+json',
   Authorization:'Bearer '+token,
   'X-GitHub-Api-Version':'2022-11-28'
  }});
 need(res.ok,'WRITER_B_NATIVE_GITHUB_READ_STOP');
 const body=await res.text();
 need(body.length<150000,'WRITER_B_NATIVE_GITHUB_READ_BOUND_STOP');
 return JSON.parse(body);
}

export function selectNativeWriterControlRoot({workspace,ownRoot,policy,mode,env,readHead}){
 need(typeof workspace==='string'&&path.isAbsolute(workspace)&&typeof ownRoot==='string'&&
  path.isAbsolute(ownRoot),'WRITER_B_NATIVE_CHECKOUT_MISSING_STOP');
 const origin=path.resolve(workspace),actual=path.resolve(ownRoot);
 const pinned=policy?.repositoryVisibility==='public'&&policy.nativeWriterBControlMode==='PINNED_CHECKOUT_V1';
 // Existing Private/legacy contracts keep the original HEAD check.
 const read=readHead??(pinned?gitControlHead:gitHead);
 const dispatchControlHead=read(origin);
 need(dispatchControlHead===env.GITHUB_SHA,'WRITER_B_NATIVE_SOURCE_OR_HOST_STOP');
 need(policy?.nativeWriterBControlMode===undefined||pinned,'WRITER_B_NATIVE_SOURCE_OR_HOST_STOP');
 const expected=mode==='--resolve-control'||!pinned?origin:path.join(origin,'writer-b-control');
 const comparable=v=>process.platform==='win32'?v.toLowerCase():v;
 need(comparable(actual)===comparable(expected),'WRITER_B_NATIVE_SOURCE_OR_HOST_STOP');
 const controlHead=read(actual);
 if(mode==='--resolve-control'){
  need(pinned&&HASH.test(policy.nativeWriterBControlSha??''),'WRITER_B_NATIVE_SOURCE_OR_HOST_STOP');
 }else need(controlHead===policy.nativeWriterBControlSha,'WRITER_B_NATIVE_SOURCE_OR_HOST_STOP');
 return {controlRoot:actual,controlHead,dispatchControlHead};
}

async function prepare(env,mode){
 need(process.platform==='win32','WRITER_B_NATIVE_WINDOWS_ONLY_STOP');
 need(env.GITHUB_EVENT_NAME==='workflow_dispatch'&&
  env.GITHUB_REPOSITORY===REPO&&env.GITHUB_ACTOR==='github-actions[bot]'&&
  env.GITHUB_RUN_ATTEMPT==='1'&&
  env.ZGMINI_CI_NATIVE_WRITER_B_EXEC_ENABLED==='true',
  'WRITER_B_NATIVE_EXECUTION_DISABLED_STOP');
 const eventStat=fs.lstatSync(env.GITHUB_EVENT_PATH);
 need(eventStat.isFile()&&!eventStat.isSymbolicLink()&&
  eventStat.size>0&&eventStat.size<=32768,
  'WRITER_B_NATIVE_EVENT_FILE_STOP');
 const event=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
 need(typeof env.GITHUB_TOKEN==='string'&&env.GITHUB_TOKEN.length>=20&&
  env.GITHUB_TOKEN.length<1024,'WRITER_B_NATIVE_TOKEN_STOP');
 const scope=readNativeScope('B_WRITER_SOURCE');
 const observation=await observeNativeReceiver({
  effect:'B_WRITER_SOURCE',event,env,
  ports:{readNativeScope:()=>scope,getJson:route=>getJson(route,env.GITHUB_TOKEN)}
 });
 const {controlRoot,controlHead,dispatchControlHead}=selectNativeWriterControlRoot({
  workspace:env.GITHUB_WORKSPACE,ownRoot:path.resolve(path.dirname(SELF),'..'),
  policy:scope.policy,mode,env});
 if(mode==='--resolve-control'){
  need(observation.state==='CONTRACT_MATCH_ONLY'&&
   observation.code==='CI_NATIVE_RECEIVER_INDEPENDENT_EVIDENCE_MATCH'&&
   scope.policy.nativeWriterBExecutionEnabled===true,'WRITER_B_NATIVE_INDEPENDENT_GRANT_STOP');
  return {pinnedControlSha:scope.policy.nativeWriterBControlSha};
 }
 // The private legacy receiver keeps its existing admission contract.
 const installedControllerSha=scope.policy?.repositoryVisibility==='public'
  ?readInstalledControllerSha():undefined;
 const auth=authorizeWriterBNative({observation,scope,env,controlHead,
  installedControllerSha,dispatchControlHead,adapterBytes:fs.readFileSync(SELF)});
 const reviewed=safeApprovedManifest(controlRoot,auth.manifestPath);
 need(reviewed.equals(scope.approvalBytes),'WRITER_B_NATIVE_CHECKOUT_APPROVAL_DRIFT_STOP');
 return {auth,controlRoot};
}
function safeResultTemp(env,auth,sanitized){
 const dir=env.RUNNER_TEMP;
 need(typeof dir==='string'&&path.isAbsolute(dir)&&
  fs.lstatSync(dir).isDirectory()&&!fs.lstatSync(dir).isSymbolicLink(),
  'WRITER_B_NATIVE_RESULT_TEMP_STOP');
 const basename='zgmini-ci-native-writer-b-'+env.GITHUB_RUN_ID+'-'+auth.requestId;
 const receipt={schema:'ZGMINI_CI_NATIVE_WRITER_B_RECEIPT_V1',
  runId:env.GITHUB_RUN_ID,attempt:1,
  ...sanitized};
 const json=JSON.stringify(receipt,null,2)+'\n';
 const txt=['REQUEST_ID='+auth.requestId,'RUN_ID='+env.GITHUB_RUN_ID,
  'STATUS='+sanitized.status,'CODE='+sanitized.code,
  'MANIFEST_SHA256='+auth.manifestSha256,
  'SOURCE_SHA='+(sanitized.sourceSha??'NONE'),
  'LOCAL_ONLY='+(sanitized.localOnly===true?'true':'UNKNOWN'),
  'RETRY=NO_REEXECUTE'].join('\n')+'\n';
 need(Buffer.byteLength(json)<=8192&&Buffer.byteLength(txt)<=8192,
  'WRITER_B_NATIVE_RECEIPT_SIZE_STOP');
 for(const [ext,data] of [['json',json],['txt',txt]]){
  fs.writeFileSync(path.join(dir,basename+'.'+ext),data,{flag:'wx'});
 }
}
// A refused native preflight never reaches the installer. An execute-stage
// exception, however, has an UNKNOWN effect until the existing journal is
// reconciled. Publish only fixed, bounded metadata; never the exception text.
export function recordNativeWriterBFailure({
 env,mode,error,io=fs
}={}){
 const code=SAFE_CODE.test(error?.code??'')?error.code:
  'WRITER_B_NATIVE_SETUP_UNVERIFIED_STOP';
 if(!['--preflight','--execute'].includes(mode)||
  !/^[1-9][0-9]{0,18}$/.test(env?.GITHUB_RUN_ID??'')||
  env.GITHUB_RUN_ATTEMPT!=='1')
  return Object.freeze({recorded:false,code});
 const stage=mode==='--preflight'?'preflight':'execute';
 const dir=env.RUNNER_TEMP,base='zgmini-ci-native-writer-b-'+
  env.GITHUB_RUN_ID+'-setup-'+stage;
 try{
  if(typeof dir!=='string'||!path.isAbsolute(dir))throw Error('TEMP');
  const root=io.lstatSync(dir);
  if(!root.isDirectory()||root.isSymbolicLink())throw Error('TEMP');
  const identity=readFailureIdentity(env,io);
  const report=Object.freeze({
   schema:'ZGMINI_CI_NATIVE_WRITER_B_FAILURE_V1',
   runId:env.GITHUB_RUN_ID,attempt:1,stage,
   status:stage==='preflight'?'WRITER_B_SETUP_STOP':'WRITER_B_STATE_UNKNOWN',
   code,installEffect:stage==='preflight'?'NOT_STARTED':'UNVERIFIED',
   retry:'READ_ONLY_RECONCILE_NO_REEXECUTE',
   requestId:identity?.requestId??null,requestSha256:identity?.requestSha256??null,
   approvalSha256:identity?.approvalSha256??null,effectKey:identity?.effectKey??null,
   sourceRunId:identity?.sourceRunId??null,sourceAttempt:identity?.sourceAttempt??null,
   approvalManifestPath:identity?.approvalManifestPath??null,
   approvalManifestSha256:identity?.approvalManifestSha256??null,
   candidateSourceSha:identity?.candidateSourceSha??null,
   controlSourceSha:identity?.controlSourceSha??null
  });
  const json=JSON.stringify(report)+'\n';
  const txt=['RUN_ID='+report.runId,'STAGE='+stage,'STATUS='+report.status,
   'CODE='+code,'REQUEST_ID='+(report.requestId??'UNVERIFIED'),
   'REQUEST_SHA256='+(report.requestSha256??'UNVERIFIED'),
   'APPROVAL_SHA256='+(report.approvalSha256??'UNVERIFIED'),
   'EFFECT_KEY='+(report.effectKey??'UNVERIFIED'),
   'SOURCE_RUN_ID='+(report.sourceRunId??'UNVERIFIED'),
   'SOURCE_ATTEMPT='+(report.sourceAttempt??'UNVERIFIED'),
   'MANIFEST_PATH='+(report.approvalManifestPath??'UNVERIFIED'),
   'MANIFEST_SHA256='+(report.approvalManifestSha256??'UNVERIFIED'),
   'CANDIDATE_SOURCE_SHA='+(report.candidateSourceSha??'UNVERIFIED'),
   'CONTROL_SOURCE_SHA='+(report.controlSourceSha??'UNVERIFIED'),
   'INSTALL_EFFECT='+report.installEffect,
   'RETRY=READ_ONLY_RECONCILE_NO_REEXECUTE',''].join('\n');
  if(Buffer.byteLength(json)>1024||Buffer.byteLength(txt)>1024)
   throw Error('SIZE');
  for(const [ext,body] of [['json',json],['txt',txt]])
   io.writeFileSync(path.join(dir,base+'.'+ext),body,{flag:'wx',mode:0o600});
  return Object.freeze({recorded:true,code});
 }catch{
  return Object.freeze({recorded:false,code});
 }
}
async function main(){
 const mode=process.argv[2];
 need(mode==='--preflight'||mode==='--execute'||mode==='--resolve-control',
  'WRITER_B_NATIVE_MODE_STOP');
 const env=process.env;
 const {auth,controlRoot,pinnedControlSha}=await prepare(env,mode);
 if(mode==='--resolve-control'){
  need(typeof env.GITHUB_OUTPUT==='string'&&path.isAbsolute(env.GITHUB_OUTPUT),
   'WRITER_B_NATIVE_OUTPUT_STOP');
  fs.appendFileSync(env.GITHUB_OUTPUT,'controlSha='+pinnedControlSha+'\n');
  console.log('WRITER_B_NATIVE_CONTROL_PIN_RESOLVED');return 0;
 }
 if(mode==='--preflight'){
  need(typeof env.GITHUB_OUTPUT==='string'&&
   path.isAbsolute(env.GITHUB_OUTPUT),'WRITER_B_NATIVE_OUTPUT_STOP');
  fs.appendFileSync(env.GITHUB_OUTPUT,
   'candidateSourceSha='+auth.manifest.candidateSourceSha+'\n');
  console.log('WRITER_B_NATIVE_PREFLIGHT_PIN_VERIFIED');
  return 0;
 }
 const candidateRoot=path.join(env.GITHUB_WORKSPACE,'writer-b-candidate');
 need(gitHead(candidateRoot)===auth.manifest.candidateSourceSha,
  'WRITER_B_NATIVE_CANDIDATE_DRIFT_STOP');
 // Original Writer B source/CAS/lease/rollback transaction reused exactly.
 // Only an authenticated, in-process native grant reaches the coordinator.
 const raw=await performWriterBInstall(auth,
  makeWindowsBAdapter(auth,{candidateRoot,controlRoot}));
 const sanitized=sanitizeWriterBResult(raw,auth.requestId,
  env.GITHUB_RUN_ID,auth.manifestSha256);
 safeResultTemp(env,auth,sanitized);
 console.log(JSON.stringify({status:sanitized.status,code:sanitized.code,
  requestId:auth.requestId,readback:'LOCAL_RECEIPT_PAIR_ONLY'}));
 return sanitized.status==='WRITER_B_INSTALLED_VERIFIED'?0:1;
}
if(process.argv[1]&&path.resolve(process.argv[1])===SELF){
 try{process.exitCode=await main();}
 catch(error){
  // Do not publish exception text, environment, absolute paths, raw approval,
  // local source or provider data. Unknown post-claim outcomes are never retried.
  const receipt=recordNativeWriterBFailure({
   env:process.env,mode:process.argv[2],error
  });
  console.error(receipt.code);
  if(!receipt.recorded)console.error('WRITER_B_NATIVE_RESULT_RECEIPT_UNVERIFIED_STOP');
  process.exitCode=1;
 }
}
