// #6876 fixed one-file public Owner B. Reuses the existing Windows adapter,
// shared Writer claim, natural idle, backup/readback/rollback and installed
// OPERATOR ancestry proof. No new principal, Task, ACL or generic command.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const REPO='ansqhd5774-Choi/zgmini-pc-control',OWNER=327938088;
const GH='C:/Program Files/GitHub CLI/gh.exe',GIT='C:/Program Files/Git/cmd/git.exe';
const APPROVAL='approvals/sidecar-b/6876-native-duplicate-20261218.json';
const CANDIDATE='sidecar-b/approved/archive-run-native-aware-6876.mjs';
const STATUS_APPROVAL='approvals/sidecar-b/6876-native-status-20261218.json';
const STATUS_CANDIDATE='sidecar-b/approved/archive-run-native-aware-6876-v5.mjs';
const ORIGIN_APPROVAL='approvals/sidecar-b/6876-native-origin-20261218.json';
const ORIGIN_CANDIDATE='sidecar-b/approved/archive-run-native-aware-6876-v6.mjs';
const MAINT='E:/ZGmini/automation/pc-maintenance',ANCESTRY='tools/maintenance-ancestry.vbs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sha40=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const fixed=(file,root,max=262144)=>{
 const st=fs.lstatSync(file),rel=path.relative(fs.realpathSync.native(root),fs.realpathSync.native(file));
 need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size>0&&st.size<=max&&rel&&rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel),'ARCHIVE_6876_FIXED_FILE_STOP');
 return fs.readFileSync(file);
};
function git(args){return execFileSync(GIT,['-c','core.fsmonitor=false','--no-optional-locks','-C',ROOT,...args],{windowsHide:true,timeout:30000,maxBuffer:2_000_000});}
function api(route){
 need(route==='user'||route==='repos/'+REPO||/^repos\/ansqhd5774-Choi\/zgmini-pc-control\/(?:issues\/[1-9][0-9]*|compare\/[a-f0-9]{40}\.\.\.main|contents\/[a-z0-9/_.-]+\?ref=[a-f0-9]{40})$/.test(route),'ARCHIVE_6876_API_ROUTE_STOP');
 return JSON.parse(execFileSync(GH,['api',route],{windowsHide:true,encoding:'utf8',timeout:25000,maxBuffer:2_000_000}));
}
export function validateArchive6876OwnerRequest({repository,identity,issue,head,number}){
 need(repository?.id===1442936296&&repository.full_name===REPO&&repository.private===false&&repository.owner?.id===OWNER&&
  identity?.id===OWNER&&identity.login==='ansqhd5774-Choi'&&issue?.user?.id===OWNER&&issue.user.login===identity.login&&
  issue.number===number&&issue.state==='open'&&!issue.pull_request&&issue.title==='cnn-sidecar-onefile-b-install'&&
  issue.labels?.some(l=>l.name==='pc-writer-b-install'),'ARCHIVE_6876_OWNER_OR_ISSUE_STOP');
 let request;try{request=JSON.parse(issue.body);}catch{need(false,'ARCHIVE_6876_REQUEST_JSON_STOP');}
 need(exact(request,['schema','requestId','controlSha','manifestPath','manifestSha256'])&&request.schema==='ZGMINI_ARCHIVE_NATIVE_DUPLICATE_OWNER_B_V1'&&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(request.requestId??'')&&
  sha40(head)&&request.controlSha===head&&[APPROVAL,STATUS_APPROVAL,ORIGIN_APPROVAL].includes(request.manifestPath)&&/^[a-f0-9]{64}$/.test(request.manifestSha256??''),'ARCHIVE_6876_REQUEST_SCOPE_STOP');
 return Object.freeze(request);
}
export function attestArchive6876Closure(head,{readLocal=rel=>fixed(path.join(ROOT,rel),ROOT),readPinned=rel=>git(['cat-file','blob',head+':'+rel])}={}){
 const queue=['sidecar-b/public-native-duplicate-owner-b-6876.mjs','sidecar-b/contract.mjs','sidecar-b/windows-file-adapter.mjs','sidecar-b/operating-probe.mjs','sidecar-b/natural-idle-window.mjs','r17-writer-b/r17-b-windows-probe.js'];
 const visited=new Set();
 while(queue.length){
  const rel=queue.shift();if(visited.has(rel))continue;visited.add(rel);
  need(visited.size<=40&&/^[a-z0-9/_.-]+$/.test(rel)&&!rel.split('/').includes('..'),'ARCHIVE_6876_SOURCE_CLOSURE_STOP');
  const bytes=readLocal(rel),pinned=readPinned(rel);
  need(bytes.equals(pinned),'ARCHIVE_6876_LOCAL_SOURCE_DRIFT');
  const code=bytes.toString('utf8');
  for(const match of code.matchAll(/\b(?:from\s+|import\s*(?:\(\s*)?)(['"])([^'"]+)\1/g)){
   const spec=match[2];if(spec.startsWith('node:'))continue;
   need(spec.startsWith('.'),'ARCHIVE_6876_BARE_IMPORT_STOP');
   const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(rel),spec));
   need(!resolved.startsWith('../')&&!path.posix.isAbsolute(resolved),'ARCHIVE_6876_SOURCE_IMPORT_ESCAPE');queue.push(resolved);
  }
  need(!/\bimport\s*\(\s*(?!['"])/.test(code),'ARCHIVE_6876_NONLITERAL_IMPORT_STOP');
 }
 return Object.freeze({status:'VERIFIED',files:Object.freeze([...visited])});
}
function attestOperator(){
 need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME&&!process.env.GITHUB_RUN_ID,'ARCHIVE_6876_INDEPENDENT_WINDOWS_STOP');
 const manifest=JSON.parse(fixed(path.join(MAINT,'MAINTENANCE_INSTALL.json'),MAINT,65536));
 need(manifest.schema==='ZGMINI_PC_MAINTENANCE_INSTALL_V1'&&sha40(manifest.sourceSha),'ARCHIVE_6876_ANCESTRY_MANIFEST_STOP');
 const installed=fixed(path.join(MAINT,ANCESTRY),MAINT,65536),remote=api('repos/'+REPO+'/contents/'+ANCESTRY+'?ref='+manifest.sourceSha);
 need(remote?.encoding==='base64'&&typeof remote.content==='string'&&hash(installed)===manifest.files?.[ANCESTRY]&&
  installed.equals(Buffer.from(remote.content,'base64')),'ARCHIVE_6876_ANCESTRY_BYTES_STOP');
 const proof=execFileSync('C:/Windows/System32/cscript.exe',['//NoLogo',path.join(MAINT,ANCESTRY),'OPERATOR',String(process.pid),'0'],{windowsHide:true,encoding:'utf8',timeout:12000,maxBuffer:4096}).trim();
 need(proof==='INDEPENDENT_OPERATOR','ARCHIVE_6876_OPERATOR_ANCESTRY_STOP');
}
export function archive6876Terminal({errorCode,replacementAttempted=false,rollbackVerified=false,leaseReleaseFailed=false}={}){
 return leaseReleaseFailed||errorCode==='SIDECAR_B_RECOVERY_UNVERIFIED_STOP'?'RECOVERY_REQUIRED':replacementAttempted?(rollbackVerified?'ROLLED_BACK':'STATE_UNKNOWN'):'BLOCKED';
}
export async function main(args=process.argv.slice(2)){
 need(args.length===2&&['inspect','apply'].includes(args[0])&&/^[1-9][0-9]{0,8}$/.test(args[1]),'ARCHIVE_6876_ARGS_STOP');
 const head=git(['rev-parse','HEAD']).toString('utf8').trim();need(sha40(head),'ARCHIVE_6876_CONTROL_HEAD_STOP');
 const issue=api('repos/'+REPO+'/issues/'+args[1]);
 const request=validateArchive6876OwnerRequest({repository:api('repos/'+REPO),identity:api('user'),issue,head,number:Number(args[1])});
 const comparison=api('repos/'+REPO+'/compare/'+head+'...main');
 need(comparison.behind_by===0&&comparison.merge_base_commit?.sha===head,'ARCHIVE_6876_MAIN_ANCESTRY_STOP');
 need(git(['status','--porcelain=v1','--untracked-files=all']).toString('utf8').trim()==='','ARCHIVE_6876_DIRTY_CONTROL_STOP');
 attestArchive6876Closure(head);attestOperator();
 // No project module is evaluated before its full committed import closure.
 const {validateManifest,verifyCandidateBytes,applyOneFile,NATIVE_DUPLICATE_SCHEMA,NATIVE_STATUS_SCHEMA,NATIVE_ORIGIN_SCHEMA,nativeSidecarEntrySha256}=await import('./contract.mjs');
 const {createOperatingSidecarProbe,inspectSidecarBManifestPreimageReadonly}=await import('./operating-probe.mjs');
 const {createWindowsSidecarIO}=await import('./windows-file-adapter.mjs');
 const {awaitNaturalSidecarIdle}=await import('./natural-idle-window.mjs');
 const statusCorrection=request.manifestPath===STATUS_APPROVAL;
 const originCorrection=request.manifestPath===ORIGIN_APPROVAL;
 const approval=originCorrection?ORIGIN_APPROVAL:statusCorrection?STATUS_APPROVAL:APPROVAL,candidatePath=originCorrection?ORIGIN_CANDIDATE:statusCorrection?STATUS_CANDIDATE:CANDIDATE;
 const raw=fixed(path.join(ROOT,approval),ROOT,8192);
 need(raw.equals(git(['cat-file','blob',head+':'+approval]))&&hash(raw)===request.manifestSha256,'ARCHIVE_6876_MANIFEST_BYTES_STOP');
 const manifest=validateManifest(JSON.parse(raw));
 need(manifest.schema===(originCorrection?NATIVE_ORIGIN_SCHEMA:statusCorrection?NATIVE_STATUS_SCHEMA:NATIVE_DUPLICATE_SCHEMA)&&manifest.requestId===request.requestId,'ARCHIVE_6876_MANIFEST_SCOPE_STOP');
 const candidate=fixed(path.join(ROOT,candidatePath),ROOT);
 need(candidate.equals(git(['cat-file','blob',manifest.approvedSourceSha+':'+candidatePath])),'ARCHIVE_6876_CANDIDATE_SOURCE_STOP');
 const lineage=api('repos/'+REPO+'/compare/'+manifest.approvedSourceSha+'...main');
 need(lineage.behind_by===0&&lineage.merge_base_commit?.sha===manifest.approvedSourceSha,'ARCHIVE_6876_CANDIDATE_ANCESTRY_STOP');
 verifyCandidateBytes(manifest,candidate);
 const entry=fixed('E:/ZGmini/data/pc-writer/core-release-entry.mjs','E:/ZGmini/data/pc-writer');
 need(hash(entry)===nativeSidecarEntrySha256(manifest.schema),'ARCHIVE_6876_NATIVE_ENTRY_NOT_INSTALLED');
 const pins=inspectSidecarBManifestPreimageReadonly();
 need(pins.status==='PASS'&&pins.beforeSha256===manifest.beforeSha256&&pins.head===manifest.installedHead&&pins.configSource===manifest.installedConfigSource&&pins.taskDefinitionSha256===manifest.taskDefinitionSha256&&pins.wrapperSha256===manifest.wrapperSha256,'ARCHIVE_6876_PREIMAGE_DRIFT');
 if(args[0]==='inspect')return {status:'PREFLIGHT_PASS',requestId:request.requestId,operationalWrites:0,runtimeVerified:false};
 await awaitNaturalSidecarIdle();
 const fresh=api('repos/'+REPO+'/issues/'+args[1]);need(fresh.state==='open'&&fresh.body===issue.body,'ARCHIVE_6876_REQUEST_CHANGED');
 const io=createWindowsSidecarIO({requestId:request.requestId,observeProtected:createOperatingSidecarProbe({manifest,requestId:request.requestId,sourceApproved:true})});
 const tx={replacementAttempted:false,rollbackVerified:false,verifiedReadback:false,leaseReleaseFailed:false};
 const tracked={...io,
  async atomicReplace(...a){tx.replacementAttempted=true;return io.atomicReplace(...a);},
  async readbackSha256(...a){const digest=await io.readbackSha256(...a);if(tx.replacementAttempted&&digest===manifest.afterSha256)tx.verifiedReadback=true;return digest;},
  async restoreBackup(...a){const result=await io.restoreBackup(...a);tx.rollbackVerified=true;return result;},
  async release(...a){try{return await io.release(...a);}catch(e){tx.leaseReleaseFailed=true;throw e;}}};
 try{
  const result=await applyOneFile(manifest,candidate,tracked);
  need(result.status==='APPLIED_SOURCE_ONLY'&&tx.verifiedReadback,'ARCHIVE_6876_PROTECTED_READBACK_STOP');
  return {status:'INSTALLED_VERIFIED',requestId:request.requestId,changedFileCount:1,beforeSha256:manifest.beforeSha256,afterSha256:manifest.afterSha256,runtimeVerified:false};
 }catch(e){const code=/^(?:ARCHIVE_6876|SIDECAR_B)_[A-Z0-9_]+$/.test(e?.code??'')?e.code:'ARCHIVE_6876_INSTALL_STOP';throw Object.assign(Error(code),{code,terminal:archive6876Terminal({...tx,errorCode:code})});}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(await main()));}
 catch(e){console.log(JSON.stringify({status:e?.terminal??'BLOCKED',code:/^(?:ARCHIVE_6876|SIDECAR_B)_[A-Z0-9_]+$/.test(e?.code??'')?e.code:'ARCHIVE_6876_UNVERIFIED_STOP',runtimeVerified:false}));process.exitCode=2;}
}
