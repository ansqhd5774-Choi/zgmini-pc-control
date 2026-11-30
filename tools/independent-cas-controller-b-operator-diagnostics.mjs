// Fixed-path, read-only operator-host diagnostics for #4773.
// No network, process execution, shell, file creation, ACL mutation, or request replay.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {independentCasFiles} from './independent-cas-bundle-verifier.mjs';

const EXPECTED_PUBLIC_WORKFLOW_BLOB='d56e7feeeadeb96b5229c324fb6cdb2cbd92e052';
const EXPECTED_PUBLIC_WORKFLOW_ID=430972394;
const APPROVED_4764=Object.freeze({
 installedSha:'66b8a66c6112441576917e0ac9fbe4d39cbd5eea',
 targetSha:'15c109dcc2e64a9d2d443f50efc7fe4ce06ff807',
 manifestSha256:'8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a'
});
const MAINTENANCE_FILES=Object.freeze([
 'tools/maintenance-contract.mjs','tools/maintenance-apply.mjs',
 'tools/maintenance-agent.mjs','tools/maintenance-lock.mjs',
 'tools/update.mjs','tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs'
]);
const RECOVERY_MARKERS=Object.freeze([
 'RECOVERY_REQUIRED.json','MAINTENANCE_RECOVERY_REQUIRED.json'
]);
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const validSha40=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const validSha64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const validUuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const hashMatch=(bytes,pin)=>Buffer.isBuffer(bytes)&&validSha64(pin)&&sha256(bytes)===pin;
const safeError=code=>/^[A-Z0-9_]{2,80}$/.test(String(code??''))?String(code):'READ_FAILED';

function deny(code){
 return {
  schema:'ZGMINI_CONTROLLER_B_OPERATOR_DIAGNOSTICS_V1',
  status:'BLOCKED',code,executionAuthorized:false,operationalWrites:0,
  networkCalls:0,processExecutions:0,aclWrites:0,taskWrites:0
 };
}
function realpath(io,target){
 const fn=io.realpathSync?.native??io.realpathSync;
 return fn.call(io,target);
}
function assertDirectChain(io,target,{directory=false,maxBytes=1048576}={}){
 const absolute=path.resolve(target);
 const volume=path.parse(absolute).root;
 if(!volume)throw Error('PATH_NOT_ABSOLUTE');
 let cursor=volume;
 const rootStat=io.lstatSync(cursor);
 if(!rootStat.isDirectory()||rootStat.isSymbolicLink())throw Error('PATH_ROOT_ALIAS');
 const relative=path.relative(volume,absolute);
 for(const part of relative.split(path.sep).filter(Boolean)){
  cursor=path.join(cursor,part);
  const st=io.lstatSync(cursor);
  if(st.isSymbolicLink())throw Error('PATH_ALIAS');
  if(cursor===absolute){
   if(directory?!st.isDirectory():(!st.isFile()||st.nlink!==1||st.size<1||st.size>maxBytes))
    throw Error(directory?'DIRECTORY_INVALID':'FILE_INVALID');
  }else if(!st.isDirectory())throw Error('PARENT_NOT_DIRECTORY');
 }
 const actual=path.normalize(realpath(io,absolute));
 const expected=path.normalize(absolute);
 const same=process.platform==='win32'?actual.toLowerCase()===expected.toLowerCase():actual===expected;
 if(!same)throw Error('PATH_REALPATH_MISMATCH');
 return io.lstatSync(absolute);
}
function readPinned(io,file,{maxBytes=1048576,optional=false}={}){
 let before;
 try{before=assertDirectChain(io,file,{maxBytes});}
 catch(error){
  if(optional&&error?.code==='ENOENT')return null;
  if(optional&&/ENOENT/.test(String(error?.message??'')))return null;
  throw error;
 }
 const bytes=io.readFileSync(file);
 const after=io.lstatSync(file);
 if(!Buffer.isBuffer(bytes)||bytes.length!==before.size||
   after.size!==before.size||after.mtimeMs!==before.mtimeMs||
   after.ctimeMs!==before.ctimeMs||after.ino!==before.ino||
   after.dev!==before.dev||after.nlink!==1)throw Error('FILE_CHANGED_DURING_READ');
 return bytes;
}
function readJson(io,file,{maxBytes=131072,optional=false}={}){
 const bytes=readPinned(io,file,{maxBytes,optional});
 if(bytes===null)return null;
 let value;
 try{value=JSON.parse(bytes.toString('utf8'));}catch{throw Error('JSON_INVALID');}
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('JSON_SHAPE_INVALID');
 return {value,bytes,sha256:sha256(bytes)};
}
function rootState(io,root){
 try{assertDirectChain(io,root,{directory:true});return 'PRESENT';}
 catch(error){return error?.code==='ENOENT'||/ENOENT/.test(String(error?.message??''))?'ABSENT':'UNTRUSTED';}
}
function readRootJson(io,root,relative,options={}){
 const state=rootState(io,root);
 if(state!=='PRESENT')return {state};
 try{
  const found=readJson(io,path.join(root,relative),{...options,optional:true});
  return found?{state:'READ',...found}:{state:'ABSENT'};
 }catch(error){return {state:'UNVERIFIED',code:safeError(error?.code??error?.message)};}
}
function policyShape(policy){
 const keys=['schema','enabled','workflowId','workflowBlobSha','workflowPath',
  'repositoryVisibility','installedSha','targetSha','manifestSha256'];
 return policy&&typeof policy==='object'&&!Array.isArray(policy)&&
  Object.keys(policy).length===keys.length&&keys.every(k=>Object.hasOwn(policy,k))&&
  policy.schema==='ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2'&&
  policy.enabled===true&&policy.workflowId===EXPECTED_PUBLIC_WORKFLOW_ID&&
  policy.workflowPath==='.github/workflows/ci-approval-controller-b.yml'&&
  policy.repositoryVisibility==='public'&&validSha40(policy.workflowBlobSha)&&
  validSha40(policy.installedSha)&&validSha40(policy.targetSha)&&
  policy.installedSha!==policy.targetSha&&validSha64(policy.manifestSha256);
}
function safeManifestFileSet(files){
 return files&&typeof files==='object'&&!Array.isArray(files)&&
  Object.keys(files).length===MAINTENANCE_FILES.length&&
  MAINTENANCE_FILES.every(p=>validSha64(files[p]));
}
function inspectMaintenance(io,root,appData,now){
 const out={
  rootState:rootState(io,root),manifestState:'NOT_READ',
  runtimeExpected:MAINTENANCE_FILES.length,runtimeMatching:0,
  startupState:'NOT_CHECKED',policyState:'NOT_CHECKED',
  receiverOwnerState:'NOT_CHECKED',receiverProofState:'NOT_CHECKED',
  receiverWmiIdentityVerified:false,receiverFresh:false,
  installLeasePresent:null,recoveryMarkersAbsent:null
 };
 if(out.rootState!=='PRESENT')return out;
 const record=readRootJson(io,root,'MAINTENANCE_INSTALL.json');
 out.manifestState=record.state;
 if(record.state!=='READ')return out;
 const m=record.value;
 if(m.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'){
  out.manifestState='SCHEMA_MISMATCH';return out;
 }
 out.manifestSha256=record.sha256;
 out.sourceSha=validSha40(m.sourceSha)?m.sourceSha:null;
 if(!safeManifestFileSet(m.files)){out.manifestState='INVALID_FILE_SET';return out;}
 for(const relative of MAINTENANCE_FILES){
  try{
   const bytes=readPinned(io,path.join(root,...relative.split('/')),{maxBytes:1048576});
   if(hashMatch(bytes,m.files[relative]))out.runtimeMatching++;
  }catch{}
 }
 out.runtimeAllMatch=out.runtimeMatching===MAINTENANCE_FILES.length;
 const startup=appData?path.join(appData,'Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'):null;
 if(!startup)out.startupState='APPDATA_UNAVAILABLE';
 else{
  try{out.startupState=hashMatch(readPinned(io,startup,{maxBytes:262144}),m.startupSha256)?'MATCH':'MISMATCH';}
  catch(error){out.startupState=error?.code==='ENOENT'||/ENOENT/.test(String(error?.message??''))?'ABSENT':'UNVERIFIED';}
 }
 const policy=m.ciControllerBPolicy;
 out.policyState=policy===undefined?'ABSENT':policyShape(policy)?'VALID_FORMAT_ONLY':'INVALID';
 if(out.policyState==='VALID_FORMAT_ONLY'){
  out.workflowId=policy.workflowId;
  out.installedWorkflowBlobSha=policy.workflowBlobSha;
  out.expectedMainWorkflowBlobSha=EXPECTED_PUBLIC_WORKFLOW_BLOB;
  out.workflowPinMatchesCurrentMain=policy.workflowBlobSha===EXPECTED_PUBLIC_WORKFLOW_BLOB;
  out.matchesApproved4764Effect={
   installedSha:policy.installedSha===APPROVED_4764.installedSha,
   targetSha:policy.targetSha===APPROVED_4764.targetSha,
   manifestSha256:policy.manifestSha256===APPROVED_4764.manifestSha256
  };
 }
 const lease=path.join(root,'leases','controller-install');
 try{assertDirectChain(io,lease,{directory:true});out.installLeasePresent=true;}
 catch(error){out.installLeasePresent=!(error?.code==='ENOENT'||/ENOENT/.test(String(error?.message??'')));}
 out.recoveryMarkersAbsent=true;
 for(const marker of RECOVERY_MARKERS){
  try{assertDirectChain(io,path.join(root,marker));out.recoveryMarkersAbsent=false;}
  catch(error){if(!(error?.code==='ENOENT'||/ENOENT/.test(String(error?.message??''))))out.recoveryMarkersAbsent=null;}
 }
 const ownerRec=readRootJson(io,root,'leases/receiver/owner.json');
 const statusRec=readRootJson(io,root,'RECEIVER_STATUS.json');
 if(ownerRec.state==='READ'&&statusRec.state==='READ'){
  const owner=ownerRec.value,receiver=statusRec.value;
  const identityShape=Number.isSafeInteger(owner.pid)&&owner.pid>0&&validUuid(owner.nonce)&&
   Number.isFinite(owner.bootAt)&&owner.bootAt>0&&owner.pid===receiver.pid;
  out.receiverOwnerState=identityShape?'OWNER_STATUS_MATCH':'MISMATCH';
  const proof=identityShape?readRootJson(io,root,'receivers/'+owner.nonce+'.json'):{state:'NOT_CHECKED'};
  if(proof.state==='READ'){
   const p=proof.value;
   out.receiverProofState=p.schema==='ZGMINI_PC_RECEIVER_ORIGIN_V1'&&
    p.pid===owner.pid&&p.nonce===owner.nonce&&p.bootAt===owner.bootAt&&
    p.sourceSha===m.sourceSha&&p.startupSha256===m.startupSha256?
     'MATCHES_OWNER_AND_MANIFEST':'MISMATCH';
  }else out.receiverProofState=proof.state;
  const at=Date.parse(receiver.at);
  out.receiverFresh=Number.isFinite(at)&&at<=now&&now-at<180000;
  out.receiverStatus=['LISTENING','PUBLIC_SOURCE_ONLY'].includes(receiver.status);
  out.receiverWmiIdentityVerified=false;
 }else{
  out.receiverOwnerState=ownerRec.state==='ABSENT'||statusRec.state==='ABSENT'?'ABSENT':'UNVERIFIED';
 }
 return out;
}
function inspectWatchdog(io,root,controlRoot,appData,now){
 const out={
  rootState:rootState(io,root),installState:'NOT_READ',
  expectedBundleModules:independentCasFiles.length,
  pinnedBundleModules:0,bundleFilesMatching:0,
  watchdogSourceMatchesManifest:null,startupState:'NOT_CHECKED',
  statusState:'NOT_CHECKED',heartbeatFresh:false,ownerStatusMatch:false,
  standbyReadyCount:null
 };
 if(out.rootState!=='PRESENT')return out;
 const record=readRootJson(io,root,'INSTALL.json');
 out.installState=record.state;
 if(record.state!=='READ')return out;
 const install=record.value;
 out.installManifestSha256=record.sha256;
 const policy=install.independentCasPolicy;
 const manifest=policy?.bundleManifest;
 if(policy?.schema==='ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1'&&
   policy.enabled===true&&policy.repository==='ansqhd5774-Choi/zgmini-pc-control'&&
   policy.repositoryId===1442936296&&policy.ownerId===327938088&&
   manifest?.schema==='ZGMINI_INDEPENDENT_CAS_BUNDLE_V1'&&
   Array.isArray(manifest.files)){
  out.pinnedBundleModules=manifest.files.length;
  const digest=sha256(Buffer.from(JSON.stringify(manifest)));
  out.bundleManifestHashMatches=digest===policy.bundleManifestSha256;
  const byPath=new Map(manifest.files.map(x=>[x?.path,x?.sha256]));
  out.bundleFileSetMatches=manifest.files.length===independentCasFiles.length&&
   independentCasFiles.every((p,i)=>manifest.files[i]?.path===p&&validSha64(byPath.get(p)));
  if(out.bundleFileSetMatches&&out.bundleManifestHashMatches){
   for(const relative of independentCasFiles){
    try{
     const bytes=readPinned(io,path.join(controlRoot,...relative.split('/')),{maxBytes:1048576});
     if(hashMatch(bytes,byPath.get(relative)))out.bundleFilesMatching++;
    }catch{}
   }
  }
 }else out.bundlePolicyState='ABSENT_OR_INVALID';
 try{
  const installedScript=readPinned(io,path.join(root,'runner-watchdog.mjs'),{maxBytes:2*1024*1024});
  out.watchdogSourceMatchesManifest=hashMatch(installedScript,install.sha256);
 }catch{out.watchdogSourceMatchesManifest=false;}
 const controlStartup=appData?path.join(appData,'Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_CONTROL.vbs'):null;
 if(!controlStartup)out.startupState='APPDATA_UNAVAILABLE';
 else{
  try{out.startupState=hashMatch(readPinned(io,controlStartup,{maxBytes:262144}),install.startupSha256)?'MATCH':'MISMATCH';}
  catch(error){out.startupState=error?.code==='ENOENT'||/ENOENT/.test(String(error?.message??''))?'ABSENT':'UNVERIFIED';}
 }
 const statusRec=readRootJson(io,root,'STATUS.json');
 const ownerRec=readRootJson(io,root,'receiver/owner.json');
 if(statusRec.state==='READ'&&ownerRec.state==='READ'){
  const status=statusRec.value,owner=ownerRec.value;
  out.statusState=typeof status.state==='string'?status.state:'INVALID';
  out.heartbeatFresh=Number.isFinite(Date.parse(status.at))&&
   Date.parse(status.at)<=now&&now-Date.parse(status.at)<60000;
  out.ownerStatusMatch=Number.isSafeInteger(owner.pid)&&owner.pid>0&&owner.pid===status.pid;
  out.standbyReadyCount=Number.isSafeInteger(status.standbyReadyCount)?status.standbyReadyCount:null;
 }else out.statusState='UNVERIFIED';
 return out;
}
export function collectControllerBOperatorDiagnostics({
 io=fs,platform=process.platform,env=process.env,hostname=os.hostname(),
 now=Date.now(),layout=null
}={}){
 if(platform!=='win32')return deny('WINDOWS_OPERATOR_HOST_REQUIRED');
 if(env.GITHUB_ACTIONS||env.RUNNER_NAME||/isolated/i.test(String(env.RUNNER_LABELS??'')))
  return deny('CI_OR_RUNNER_HOST_DENIED');
 if(String(hostname).toUpperCase()==='DESKTOP-N62L0NG')
  return deny('KNOWN_ISOLATED_HOST_DENIED');
 const appData=typeof env.APPDATA==='string'&&env.APPDATA.length?env.APPDATA:null;
 const roots=layout??{
  control:'E:/ZGmini/automation/pc-control',
  watchdog:'E:/ZGmini/automation/pc-watchdog',
  maintenance:'E:/ZGmini/automation/pc-maintenance'
 };
 const result={
  schema:'ZGMINI_CONTROLLER_B_OPERATOR_DIAGNOSTICS_V1',
  status:'OBSERVED',code:'READ_ONLY_DIAGNOSTICS_COLLECTED',
  watchdog:inspectWatchdog(io,roots.watchdog,roots.control,appData,now),
  maintenance:inspectMaintenance(io,roots.maintenance,appData,now),
  limits:{executionAuthorized:false,operationalWrites:0,networkCalls:0,
   processExecutions:0,aclWrites:0,taskWrites:0,requestReplays:0}
 };
 return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(fileURLToPath(import.meta.url))){
 try{process.stdout.write(JSON.stringify(collectControllerBOperatorDiagnostics())+'\n');}
 catch(error){process.stdout.write(JSON.stringify(deny(safeError(error?.code??error?.message)))+'\n');process.exitCode=1;}
}
