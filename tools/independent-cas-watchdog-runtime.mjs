import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {processIndependentCasReadOnly,processIndependentCasReadOnlyBatch} from './independent-cas-readonly-dispatch.mjs';
import {verifyIndependentCasBundle,independentCasFiles} from './independent-cas-bundle-verifier.mjs';
import {inspectInstalledBytes} from './independent-cas-installed-bytes.mjs';
import {selectIndependentCasIntents} from './independent-cas-watchdog-adapter.mjs';
import {planIndependentRecovery} from './independent-cas-contract.mjs';
import {recordIndependentIncident,readIndependentCasTerminalReadonly} from './independent-cas-receipt-store.mjs';
import {pollIndependentResearch,independentResearchResultCodes,deliverRetainedResearchResult,privateResearchRepository,observeFixedIdentityCollection,projectFixedIdentityReceipt,deliverFixedIdentityResult} from './independent-cas-operation-handlers.mjs';
import {readFixedReadonlyBytes} from './independent-writer/fixed-readonly-bytes.mjs';
import {projectTechnicalEvidence,publicTechnicalCode,normalizeTechnicalEnvelope} from './independent-cas-projection.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control',REPO_ID=1442936296;
const OWNER='ansqhd5774-Choi',OWNER_ID=327938088;
const TITLE='pc-independent-cas-readonly';
const WATCHDOG_SCOPE='RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1';
const POLICY_SCHEMA='ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1';
const control='E:/ZGmini/automation/pc-control';
const maintenance='E:/ZGmini/automation/pc-maintenance';
const home='E:/ZGmini/automation/pc-watchdog';
const gh='C:/Program Files/GitHub CLI/gh.exe';
const safe=(status,code)=>({status,code,executionAuthorized:false});
const POLICY_KEYS=Object.freeze(['schema','scope','enabled','repository','repositoryId','ownerId','bundleManifest','bundleManifestSha256','receiptPathAclSha256']);
function validInstalledPolicy(installed){
 const policy=installed?.independentCasPolicy;
 return installed?.scope===WATCHDOG_SCOPE&&
  /^[a-f0-9]{64}$/.test(installed?.sha256??'')&&
  /^[a-f0-9]{64}$/.test(installed?.startupSha256??'')&&
  /^[a-f0-9]{64}$/.test(installed?.priorStartupSha256??'')&&
  /^[a-f0-9]{40}$/.test(installed?.approvedTargetSourceSha??'')&&
  installed?.standby?.mode==='ACTIVE_1_STANDBY_2'&&installed?.standby?.approved===true&&
  policy!==null&&typeof policy==='object'&&!Array.isArray(policy)&&
  Object.keys(policy).length===POLICY_KEYS.length&&POLICY_KEYS.every(k=>Object.hasOwn(policy,k))&&
  policy.schema===POLICY_SCHEMA&&policy.scope==='INDEPENDENT_CAS_READONLY_V1'&&
  policy.enabled===true&&policy.repository===REPO&&policy.repositoryId===REPO_ID&&
  policy.ownerId===OWNER_ID&&policy.bundleManifest!==null&&
  typeof policy.bundleManifest==='object'&&!Array.isArray(policy.bundleManifest)&&
  Object.keys(policy.bundleManifest).length===2&&
  Object.hasOwn(policy.bundleManifest,'schema')&&Object.hasOwn(policy.bundleManifest,'files')&&
  policy.bundleManifest.schema==='ZGMINI_INDEPENDENT_CAS_BUNDLE_V1'&&
  Array.isArray(policy.bundleManifest.files)&&
  policy.bundleManifest.files.length===independentCasFiles.length&&
  policy.bundleManifest.files.every((entry,i)=>entry!==null&&typeof entry==='object'&&
   !Array.isArray(entry)&&Object.keys(entry).length===2&&
   Object.hasOwn(entry,'path')&&Object.hasOwn(entry,'sha256')&&
   entry.path===independentCasFiles[i]&&/^[a-f0-9]{64}$/.test(entry.sha256??''))&&
  /^[a-f0-9]{64}$/.test(policy.bundleManifestSha256??'')&&
  /^[a-f0-9]{64}$/.test(policy.receiptPathAclSha256??'')&&
  createHash('sha256').update(Buffer.from(JSON.stringify(policy.bundleManifest))).digest('hex')===policy.bundleManifestSha256;
}
function ghJson(args,run=execFileSync){
 const raw=run(gh,['api',...args],{encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:2*1024*1024});
 if(typeof raw!=='string'||Buffer.byteLength(raw)>2*1024*1024)throw Error('GITHUB_RESPONSE_INVALID');
 return JSON.parse(raw);
}
// Each lane has its own authenticated discovery state; no cross-lane deferral.
const fullInventoryByLane={cas:new WeakMap()};
export function readAuthenticatedFullInventory({run=execFileSync,lane='cas'}={}){
 const cache=Object.hasOwn(fullInventoryByLane,lane)?fullInventoryByLane[lane]:null;
 if(!cache)throw discoveryFailure('GITHUB_READER_IDENTITY_MISMATCH');
 let read=cache.get(run);
 if(!read){read=createControllerDiscovery(args=>ghJson(args,run),{fullInventory:true});cache.set(run,read);}
 return read();
}
function casInventoryFailure(error){
 const code=error?.code;
 return ['GITHUB_READER_IDENTITY_MISMATCH','GITHUB_ISSUE_INVENTORY_INCOMPLETE'].includes(code)
  ?safe('BLOCKED',code):safe('UNKNOWN','GITHUB_READER_UNAVAILABLE');
}
export function readAuthenticatedIndependentCasRequest({run=execFileSync}={}){
 try{
  const result=readAuthenticatedIndependentCasRequests({run});
  if(result.status!=='ADMITTED')return result;
  if(result.issues.length!==1)return safe('BLOCKED','MULTIPLE_REQUESTS');
  const issue=result.issues[0];
  if(issue?.user?.id!==OWNER_ID||issue?.user?.login!==OWNER||issue?.state!=='open'||
     !Number.isSafeInteger(issue.number)||typeof issue.body!=='string')
   return safe('BLOCKED','GITHUB_ISSUE_IDENTITY_MISMATCH');
  return result;
 }catch(error){return casInventoryFailure(error);}
}
/** Authenticated complete issue inventory for isolated per-request admission. */
export function readAuthenticatedIndependentCasRequests({run=execFileSync}={}){
 try{
  const {issues}=readAuthenticatedFullInventory({run,lane:'cas'});
  const matches=issues.filter(x=>x?.title===TITLE&&!x.pull_request);
  if(!matches.length)return safe('IDLE','NO_REQUEST');
  return {status:'ADMITTED',repository:{id:REPO_ID,full_name:REPO,private:false},
   issues:matches,readerVerified:true,executionAuthorized:false};
 }catch(error){return casInventoryFailure(error);}
}
const RECEIPT_TRUSTED_PATHS=Object.freeze([
 'E:/ZGmini','E:/ZGmini/automation','E:/ZGmini/automation/pc-watchdog',
 'E:/ZGmini/automation/pc-watchdog/independent-cas-receipts'
]);
export function readTrustedReceiptAclDigest({run=execFileSync}={}){
 try{
  const script=String.raw`$ErrorActionPreference='Stop'
Import-Module 'C:/Windows/System32/WindowsPowerShell/v1.0/Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1' -ErrorAction Stop
$paths=@('E:/ZGmini','E:/ZGmini/automation','E:/ZGmini/automation/pc-watchdog','E:/ZGmini/automation/pc-watchdog/independent-cas-receipts')
$rows=@(foreach($p in $paths){
  $item=Get-Item -LiteralPath $p -Force
  if(-not $item.PSIsContainer -or (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0)){ throw 'RECEIPT_PATH_REPARSE_POINT' }
  $acl=Get-Acl -LiteralPath $p
  [pscustomobject]@{path=$p;sddl=$acl.GetSecurityDescriptorSddlForm(([Security.AccessControl.AccessControlSections]::Access -bor [Security.AccessControl.AccessControlSections]::Owner -bor [Security.AccessControl.AccessControlSections]::Group))}
})
ConvertTo-Json -InputObject $rows -Compress`;
  const raw=run('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',
   ['-NoProfile','-NonInteractive','-Command',script],
   {encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:32768,stdio:['ignore','pipe','ignore']});
  if(typeof raw!=='string'||Buffer.byteLength(raw)>32768)return {status:'UNKNOWN',code:'RECEIPT_ACL_READ_INVALID'};
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length!==RECEIPT_TRUSTED_PATHS.length)return {status:'UNKNOWN',code:'RECEIPT_ACL_CHAIN_INCOMPLETE'};
  const canonical=[];
  for(let i=0;i<rows.length;i++){
   const row=rows[i];
   if(row?.path!==RECEIPT_TRUSTED_PATHS[i]||typeof row.sddl!=='string'||
      row.sddl.length<20||row.sddl.length>8192||/[\r\n\0]/.test(row.sddl))
    return {status:'UNKNOWN',code:'RECEIPT_ACL_CHAIN_INVALID'};
   canonical.push({path:row.path,sddl:row.sddl});
  }
  return {status:'OBSERVED',code:'RECEIPT_ACL_CHAIN_OBSERVED',
   sha256:createHash('sha256').update(Buffer.from(JSON.stringify(canonical))).digest('hex')};
 }catch{return {status:'UNKNOWN',code:'RECEIPT_ACL_READ_UNAVAILABLE'};}
}
export function trustedReceiptDirectory(policy,{run=execFileSync,io=fs,readAcl=readTrustedReceiptAclDigest}={}){
 const acl=readAcl({run});
 if(acl?.status!=='OBSERVED'||acl.sha256!==policy?.receiptPathAclSha256)
  throw Error('RECEIPT_ACL_PIN_MISMATCH');
 const directory=RECEIPT_TRUSTED_PATHS.at(-1);
 for(const target of RECEIPT_TRUSTED_PATHS){
  const st=io.lstatSync(target);
  if(!st.isDirectory()||st.isSymbolicLink())throw Error('RECEIPT_DIRECTORY_UNTRUSTED');
 }
 return directory;
}
// Read-only bridge; installed is supplied by the existing authenticated
// runtime owner. This does not authenticate the original GitHub request.
export function readTrustedIndependentCasTerminalReadonly({installed,request,issueNumber,run=execFileSync,io=fs,readAcl=readTrustedReceiptAclDigest}={}){
 try{
  if(!validInstalledPolicy(installed))return safe('BLOCKED','INSTALLED_POLICY_UNVERIFIED');
  const policy=installed.independentCasPolicy;
  const directory=trustedReceiptDirectory(policy,{run,io,readAcl});
  return readIndependentCasTerminalReadonly({directory,trustedRoot:RECEIPT_TRUSTED_PATHS[0],request,issueNumber,io,
   verifyTrustedPath:target=>target===trustedReceiptDirectory(policy,{run,io,readAcl})});
 }catch{return safe('BLOCKED','RECEIPT_PATH_UNVERIFIED');}
}
// Recover an existing open, authenticated CAS request only. No dispatch.
// Existing authenticated inventory and receipt store only; no dispatch or writes.
export function readWriterBundleLedgerCandidate({installed,run=execFileSync,io=fs,readAcl=readTrustedReceiptAclDigest}={}){
 try{
  const inventory=readAuthenticatedIndependentCasRequests({run});
  if(inventory.status!=='ADMITTED')return null;
  const selected=selectIndependentCasIntents(inventory);
  if(selected.rejected.length)return null;
  const candidates=selected.admitted.filter(x=>x.request.operation==='writer-bundle-refresh-preimage-readonly');
  if(candidates.length!==1)return null;
  const {issueNumber,request}=candidates[0];
  const issues=inventory.issues.filter(x=>x.number===issueNumber);
  if(issues.length!==1)return null;
  const result=readTrustedIndependentCasTerminalReadonly({installed,request,issueNumber,run,io,readAcl});
  if(result.status!=='EXISTING'||result.receipt?.status!=='PASS'||result.receipt.code!=='WRITER_BUNDLE_REFRESH_PREIMAGE_OBSERVED'||!/^[a-f0-9]{64}$/.test(result.receiptSha256??''))return null;
  return {route:'INDEPENDENT_CAS_WRITER_A',operation:request.operation,issueNumber,requestId:request.requestId,receiptSha256:result.receiptSha256,requestBodySha256:createHash('sha256').update(issues[0].body,'utf8').digest('hex')};
 }catch{return null;}
}
export function readAuthenticatedWriterBundleReceiptReadonly({installed,issueNumber,requestId,expectedReceiptSha256,expectedRequestBodySha256,run=execFileSync,io=fs,readAcl=readTrustedReceiptAclDigest}={}){
 try{
  if(!Number.isSafeInteger(issueNumber)||issueNumber<1||
   !/^[a-f0-9]{64}$/.test(expectedReceiptSha256??'')||
   !/^[a-f0-9]{64}$/.test(expectedRequestBodySha256??''))return safe('BLOCKED','RECEIPT_READ_INPUT_INVALID');
  const select=()=>{
   const inventory=readAuthenticatedIndependentCasRequests({run});
   if(inventory.status!=='ADMITTED')return null;
   const selected=selectIndependentCasIntents(inventory);
   const matches=selected.admitted?.filter(x=>x.issueNumber===issueNumber&&x.request.requestId===requestId);
   const issues=inventory.issues.filter(x=>x.number===issueNumber);
   if(matches?.length!==1||issues.length!==1||matches[0].request.operation!=='writer-bundle-refresh-preimage-readonly')return null;
   const bodySha256=createHash('sha256').update(issues[0].body,'utf8').digest('hex');
   return bodySha256===expectedRequestBodySha256?matches[0].request:null;
  };
  const request=select();
  if(!request)return safe('BLOCKED','WRITER_REQUEST_UNVERIFIED');
  const result=readTrustedIndependentCasTerminalReadonly({installed,request,issueNumber,run,io,readAcl});
  if(result.status!=='EXISTING')return result;
  if(result.receiptSha256!==expectedReceiptSha256)return safe('BLOCKED','RECEIPT_DIGEST_MISMATCH');
  if(result.receipt.status!=='PASS'||result.receipt.code!=='WRITER_BUNDLE_REFRESH_PREIMAGE_OBSERVED'||!result.receipt.observation)
   return safe('UNKNOWN','WRITER_BUNDLE_RECEIPT_NOT_SUCCESSFUL');
  // Historical evidence only: no assertion of current installed source.
  return {...result,request,requestBodySha256:expectedRequestBodySha256,repository:REPO};
 }catch{return safe('UNKNOWN','WRITER_RECEIPT_AUTHENTICATION_UNAVAILABLE');}
}
export async function observeWriterWithCas({request,identity,observeCas,observeWriter}={}){
 const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_PREIMAGE_PRE_CAS_UNVERIFIED');
 const result=await observeWriter();
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_PREIMAGE_POST_CAS_UNVERIFIED');
 return result;
}
export function matchingWriterReceiptIssue(issues,entry){
 const receipt=entry?.receipt;
 if(!Array.isArray(issues)||!Number.isSafeInteger(entry?.issueNumber)||
    !receipt||receipt.issueNumber!==entry.issueNumber)return null;
 const matches=issues.filter(x=>x?.number===entry.issueNumber);
 if(matches.length!==1)return null;
 const issue=matches[0];
 try{
  const request=JSON.parse(issue.body);
  if(request?.requestId!==receipt.requestId||
     !['writer-install-preimage-readonly','writer-bundle-refresh-preimage-readonly'].includes(request.operation))
   return null;
  return issue;
 }catch{return null;}
}
export async function publishIndependentWriterReceipt(result,{run=execFileSync}={}){
 const receipt=result?.receipt;
 const {validWriterBundleRefreshObservation,formatWriterBundleRefreshReceipt,formatWriterReceipt}=await import('./independent-cas-writer-observation.mjs');
 let body=validWriterBundleRefreshObservation(receipt?.observation)?formatWriterBundleRefreshReceipt(receipt):formatWriterReceipt(receipt);
 // A terminal failure may have no observation. Still acknowledge the request
 // with a bounded, non-sensitive diagnostic; never replay the read-only effect.
 if(!body&&receipt?.schema==='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'&&
    receipt.executionAuthorized===false&&Number.isSafeInteger(receipt.issueNumber)&&receipt.issueNumber>0&&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(receipt.requestId??'')&&
    ['UNKNOWN','BLOCKED'].includes(receipt.status)&&/^[A-Z0-9_]{1,80}$/.test(receipt.code??''))
  body='<!-- zgmini-independent-writer-diagnostic:'+receipt.requestId+' -->\n'+
   'Independent Watchdog Writer A — '+receipt.status+'\n'+
   'Issue: '+receipt.issueNumber+'; code: '+receipt.code+'; executionAuthorized=false';
 if(!body)return 'NOT_APPLICABLE';
 try{
  const endpoint='repos/'+REPO+'/issues/'+receipt.issueNumber+'/comments';
  const pages=ghJson(['--paginate','--slurp',endpoint+'?per_page=100'],run);
  if(!Array.isArray(pages)||pages.length>10||!pages.every(Array.isArray))return 'UNVERIFIED';
  const marker=body.match(/^<!-- zgmini-independent-writer(?:-refresh|-diagnostic)?:[0-9a-f-]+ -->/)?.[0];
  if(!marker)return 'UNVERIFIED';
  if(pages.flat().some(c=>c?.user?.id===OWNER_ID&&typeof c.body==='string'&&c.body.includes(marker)))return 'EXISTING';
  const sent=ghJson([endpoint,'--method','POST','-f','body='+body],run);
  return Number.isSafeInteger(sent?.id)&&sent.id>0?'POSTED':'UNVERIFIED';
 }catch{return 'UNVERIFIED';}
}
export async function observeWriterBundleRefreshWithCas({request,identity,policy,readAcl,observeCas,observeBundle}={}){
 const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_BUNDLE_REFRESH_PRE_CAS_UNVERIFIED');
 const result=await observeBundle({root:control,policy,readAcl});
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_BUNDLE_REFRESH_POST_CAS_UNVERIFIED');
 return result;
}

// Single operation dispatch seam. Existing full-bundle verification remains mandatory.
export {independentCasObservationRoute} from './independent-cas-operation-router.mjs';
import {independentCasObservationRoute} from './independent-cas-operation-router.mjs';
import {executeIndependentCasObservation} from './independent-cas-operation-executor.mjs';
import {createIndependentCasOperationHandlers} from './independent-cas-operation-handlers.mjs';
async function dispatchIndependentCasObservation({request,identity,policy,observe,isAlive,io,readAcl,run}){
 const handlers=createIndependentCasOperationHandlers({maintenance,controlRoot:control,observe,isAlive,policy,io,readAcl,run});
 return executeIndependentCasObservation({request,identity,handlers});
}
export async function pollIndependentCasReadOnly({installed,isAlive,run=execFileSync,observe,io=fs,readAcl=readTrustedReceiptAclDigest}={}){
 try{
  const policy=installed?.independentCasPolicy;
  if(!validInstalledPolicy(installed))
   return safe('IDLE','INDEPENDENT_CAS_NOT_INSTALLED');
  if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)
   return safe('BLOCKED','NOT_WATCHDOG_HOST');
  if(fs.existsSync(path.join(home,'PAUSE'))||fs.existsSync(path.join(control,'DRAIN'))||
     fs.existsSync(path.join(maintenance,'leases/controller-install')))
   return safe('BLOCKED','CONTROLLER_TRANSITION_ACTIVE');
  const bundle=verifyIndependentCasBundle({root:control,manifest:policy.bundleManifest,
   expectedManifestSha256:policy.bundleManifestSha256});
  if(bundle.status!=='PASS')return safe('BLOCKED',bundle.code);
  const receiptDirectory=trustedReceiptDirectory(policy,{run,io,readAcl});
  const verifyTrustedPath=()=>{
   try{return trustedReceiptDirectory(policy,{run,io,readAcl})===receiptDirectory;}
   catch{return false;}
  };
  const admission=readAuthenticatedIndependentCasRequests({run});
  if(admission.status!=='ADMITTED')return admission;
  const result=await processIndependentCasReadOnlyBatch({
   ...admission,receiptDirectory,trustedRoot:'E:/ZGmini',verifyTrustedPath,at:new Date().toISOString(),
   observe:({request,identity})=>dispatchIndependentCasObservation({request,identity,policy,observe,isAlive,io,readAcl,run})
  });
  // Each completed observation is journaled independently. One malformed
  // request or recovery-plan failure must not suppress the other receipts.
  const publications=[];
  for(const entry of result.results??[]){
   // Terminal receipts are the durable delivery source: an existing receipt
   // can be published again without executing the observer again.
   if(!entry.receipt||entry.receipt.status==='RUNNING')continue;
   // Publication is tied to the same authenticated Issue and request ID.
   if(!matchingWriterReceiptIssue(admission.issues,entry))continue;
   // A GitHub API outage for one Issue must not suppress the other Issue's
   // publication or the incident journal. Preserve per-Issue delivery status.
   let publication='UNVERIFIED';
   try{publication=await publishIndependentWriterReceipt(entry,{run});}catch{}
   publications.push({issueNumber:entry.issueNumber,status:publication});
  }
  const incidents=[];
  for(const entry of result.results??[]){
   const issue=admission.issues.find(x=>x.number===entry.issueNumber);
   if(!issue||!entry.receipt){incidents.push({issueNumber:entry.issueNumber,status:'SKIPPED'});continue;}
   try{
    const request=JSON.parse(issue.body);
    const installedBytes=inspectInstalledBytes({root:maintenance,startup:path.join(process.env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),io});
    const recoveryPlan=planIndependentRecovery({request,identity:{ownerVerified:true,repositoryVerified:true},issueNumber:issue.number,result:entry,observedManifestSha256:installedBytes.manifestSha256});
    const incident=verifyTrustedPath()?recordIndependentIncident({plan:recoveryPlan,directory:receiptDirectory,trustedRoot:'E:/ZGmini',io}):{status:'UNVERIFIED'};
    incidents.push({issueNumber:issue.number,incident});
   }catch{incidents.push({issueNumber:issue.number,status:'UNKNOWN',code:'INCIDENT_RECORD_FAILED'});}
  }
  return {...result,incidents,publications,executionAuthorized:false};
 }catch{return safe('UNKNOWN','INDEPENDENT_CAS_RUNTIME_UNAVAILABLE');}
}

// One independent transport for registered A jobs and exact B/C runbooks.
// Existing CAS observation remains read-only; this capability is separately
// installed by the Owner's current A/B/C enablement instruction.
export const independentControllerPolicy=Object.freeze({
 schema:'ZGMINI_INDEPENDENT_CONTROLLER_POLICY_V1',enabled:true,
 grades:Object.freeze(['A','B','C']),label:'pc-independent',
 read:true,write:true,system:true,arbitraryCommands:false
});
export function independentControllerEnabled(installed){
 const p=installed?.independentControllerPolicy;
 return p&&Object.keys(p).length===Object.keys(independentControllerPolicy).length&&
  Object.entries(independentControllerPolicy).every(([k,v])=>Array.isArray(v)?JSON.stringify(p[k])===JSON.stringify(v):p[k]===v);
}
export function independentExecutionRoute(issue){
 if(['pc-independent-job','pc-independent-research'].includes(issue?.title))return 'A';
 if(['pc-maintenance-handoff','pc-independent-installed-recovery','pc-controller-installed-recovery','pc-controller-s6-once'].includes(issue?.title))return 'C';
 if(['pc-controller-update','pc-r6-host-register','pc-theme-nine-r54-sixfile-install',
  'pc-source-bundle-register','pc-controller-installed-recovery','pc-controller-s6-once','pc-writer-source-install'].includes(issue?.title))return 'B';
 return null;
}
export const independentRuntimeManifestPinSchema='ZGMINI_INDEPENDENT_RUNTIME_MANIFEST_PINS_V1';
const runtimeManifestKinds=Object.freeze({
 controller:{file:'host.json',schema:'ZGMINI_PC_HOST_V1',sourceField:'controllerSourceSha'},
 maintenance:{file:'MAINTENANCE_INSTALL.json',schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceField:'sourceSha'}
});
export function validIndependentRuntimeManifestPins(pins){
 if(!pins||typeof pins!=='object'||Array.isArray(pins)||
  Object.keys(pins).length!==3||!['schema','controller','maintenance'].every(k=>Object.hasOwn(pins,k))||
  pins.schema!==independentRuntimeManifestPinSchema)return false;
 for(const kind of Object.keys(runtimeManifestKinds)){
  const pin=pins[kind];
  if(!pin||typeof pin!=='object'||Array.isArray(pin)||Object.keys(pin).length!==3||
   !['schema','sourceSha','sha256'].every(k=>Object.hasOwn(pin,k))||
   pin.schema!==runtimeManifestKinds[kind].schema||
   !/^[a-f0-9]{40}$/.test(pin.sourceSha??'')||
   !/^[a-f0-9]{64}$/.test(pin.sha256??''))return false;
 }
 return true;
}
export function verifyIndependentRuntimeManifest({installed,kind,root,io=fs}={}){
 const spec=runtimeManifestKinds[kind],pins=installed?.externalRuntimeManifestPins;
 if(!spec||!validIndependentRuntimeManifestPins(pins))throw Error('INDEPENDENT_RUNTIME_MANIFEST_PINS_INVALID');
 const pin=pins[kind],directory=path.resolve(root),manifestPath=path.join(directory,spec.file);
 const read=()=>{
  const rootStat=io.lstatSync(directory),real=io.realpathSync(directory);
  if(!rootStat.isDirectory()||rootStat.isSymbolicLink()||path.resolve(real)!==directory)
   throw Error('INDEPENDENT_RUNTIME_ROOT_UNTRUSTED');
  const before=io.lstatSync(manifestPath);
  if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||before.size<2||before.size>131072)
   throw Error('INDEPENDENT_RUNTIME_MANIFEST_UNTRUSTED');
  const bytes=io.readFileSync(manifestPath),after=io.lstatSync(manifestPath);
  if(!Buffer.isBuffer(bytes)||bytes.length!==before.size||after.size!==before.size||
   after.mtimeMs!==before.mtimeMs||after.ctimeMs!==before.ctimeMs||
   after.ino!==before.ino||after.dev!==before.dev||after.nlink!==1||after.isSymbolicLink())
   throw Error('INDEPENDENT_RUNTIME_MANIFEST_CHANGED');
  if(createHash('sha256').update(bytes).digest('hex')!==pin.sha256)
   throw Error('INDEPENDENT_RUNTIME_MANIFEST_DIGEST_MISMATCH');
  let manifest;try{manifest=JSON.parse(bytes.toString('utf8'));}catch{throw Error('INDEPENDENT_RUNTIME_MANIFEST_INVALID');}
  if(manifest?.schema!==spec.schema||manifest?.[spec.sourceField]!==pin.sourceSha)
   throw Error('INDEPENDENT_RUNTIME_MANIFEST_IDENTITY_MISMATCH');
  return {bytes,manifest};
 };
 return read();
}
function verifyInstalledExecutionFiles(root,files,required=[]){
 let cursor=path.resolve(root);
 for(;;){const st=fs.lstatSync(cursor);if(!st.isDirectory()||st.isSymbolicLink())throw Error('INDEPENDENT_EXECUTOR_PATH_ALIAS');const parent=path.dirname(cursor);if(parent===cursor)break;cursor=parent;}
 if(!files||typeof files!=='object'||Array.isArray(files)||Object.keys(files).length<1||!required.every(p=>Object.hasOwn(files,p)))
  throw Error('INDEPENDENT_EXECUTOR_MANIFEST_INVALID');
 for(const [rel,pin] of Object.entries(files)){
  if(!/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json|tools\/[a-z0-9-]+\.(mjs|vbs))$/.test(rel)
   ||!/^[a-f0-9]{64}$/.test(pin))throw Error('INDEPENDENT_EXECUTOR_PATH_INVALID');
  const file=path.join(root,rel),st=fs.lstatSync(file);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1
   ||createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==pin)
   throw Error('INDEPENDENT_EXECUTOR_BYTES_UNVERIFIED');
 }
}
// Fixed non-sensitive calculation diagnostics survive execution, durable delivery
// and re-publication. Unknown fields never become arbitrary file publication.
export function projectIndependentWriterSummary(value){
 if(!value||typeof value!=='object')return null;
 const states=new Set(['READY','PARTIAL','CALCULATION_FAILED','NOT_OBSERVED','UNKNOWN','EVIDENCE_UNAVAILABLE']);
 const reasons=new Set(['STORED_SERIES_UNAVAILABLE','TARGET_OR_VALUE_UNAVAILABLE','ALIGNED_YOY_OR_REFERENCE_UNAVAILABLE','THREE_MONTH_REFERENCE_UNAVAILABLE','SCORE_UNAVAILABLE','SOURCE_VINTAGE_NOT_AVAILABLE','NATIVE_OBSERVATION_INVALID','OBSERVATION_AVAILABILITY_INVALID','WEEKLY_OBSERVATION_DAY_INVALID','NO_OBSERVATION_AVAILABLE_AS_OF','NATIVE_YEAR_COMPARISON_UNAVAILABLE','NATIVE_REFERENCE_COVERAGE_UNAVAILABLE']);
 const ids=new Set(['1','2','3','4','5','6','7','8','9','10','11','12','13','14','16','18','19','21','22','23','24','25','26','28','29','31','corePce','coreCpi','cpi','inflationExpectations']);
 const w=value.w01;
 if(!states.has(w?.status))return null;
 const missing=Array.isArray(w.missingFactors)&&w.missingFactors.length<=30&&w.missingFactors.every(id=>ids.has(id))&&new Set(w.missingFactors).size===w.missingFactors.length?[...w.missingFactors]:null;
 const at=value.writer?.at;
 return {writer:{at:typeof at==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(at)&&Number.isFinite(Date.parse(at))?new Date(at).toISOString():null,
 source:/^[a-f0-9]{40}$/.test(value.writer?.source??'')?value.writer.source:null},
 w01:{status:w.status,missingFactors:missing,reasons:missing===null?null:Object.fromEntries(missing.map(id=>[id,reasons.has(w.reasons?.[id])?w.reasons[id]:null]))}};
}
export function readIndependentWriterSummary({fileSystem=fs}={}){
 const root='E:/ZGmini/data';
 const read=readFixedReadonlyBytes(path.join(root,'pc-writer/local-writer-last-run.json'),{fileSystem,verifiedRoot:root,minBytes:2,maxBytes:131072});
 if(!read.ok)return null;
 try{const w=JSON.parse(read.bytes.toString('utf8'));return projectIndependentWriterSummary({writer:{at:w.at,source:w.source},w01:w.inflation30});}catch{return null;}
}
export async function attachProtectedOperatingAudit(request,output,readProtectedOperatingAudit){
 if(request?.operation!=='controller-operating-audit-readonly'||output?.report?.schema!=='ZGMINI_PC_RESULT_V1'||output.report.operation!==request.operation||output.report.status!=='PASS'||!output.report.result||typeof output.report.result!=='object'||Array.isArray(output.report.result))return output;
 let evidence={status:'UNKNOWN'};
 try{if(typeof readProtectedOperatingAudit==='function')evidence=await readProtectedOperatingAudit()??evidence;}catch{}
 const prior=output.report.result;
 return {...output,report:{...output.report,result:prior.returnContract?.schema==='ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1'?{...prior,value:{...prior.value,protectedInstallationAudit:evidence}}:{...prior,protectedInstallationAudit:evidence}}};
}
export async function executeIndependentJob(issue,{executeA,executeB}={}){
 const grade=independentExecutionRoute(issue);
 if(!grade)return {status:'BLOCKED',code:'UNREGISTERED_OPERATION'};
 // C already has independently installed handoff/recovery transactions. Do
 // not create a second claim or execute the same system transition twice.
 if(['pc-maintenance-handoff','pc-independent-installed-recovery'].includes(issue?.title))return {status:'QUEUED',code:'EXISTING_INDEPENDENT_SYSTEM_ROUTE',grade};
 const port=grade==='A'?executeA:executeB;
 if(typeof port!=='function')return {status:'BLOCKED',code:'EXECUTOR_NOT_INSTALLED',grade};
 const raw=await port(issue),result=raw?.report??raw;
 let writerSummary=null;
 try{if(grade==='A'&&result?.schema==='ZGMINI_PC_RESULT_V1'&&result.operation==='writer-publication-evidence-readonly'&&JSON.parse(issue.body).operation===result.operation)writerSummary=projectIndependentWriterSummary(result.result);}catch{}
 // Preserve only the already public, format-checked Engine execution identity.
 const executionSha=grade==='A'&&raw?.report?.schema==='ZGMINI_PC_RESULT_V1'&&
  result.status==='PASS'&&/^[a-f0-9]{40}$/.test(result.actualExecutionSha??'')?result.actualExecutionSha:null;
 return {status:result?.status??'UNKNOWN',code:result?.code??'RESULT_UNVERIFIED',grade,
  ...(executionSha?{actualExecutionSha:executionSha}:{}),
  ...(writerSummary?{writerSummary}:{}),
  ...(grade==='A'&&result?.result?{operationEvidence:
   result.result?.returnContract?.schema==='ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1'?
    normalizeTechnicalEnvelope(result.result):projectTechnicalEvidence(result.result)}:{}),
  ...(grade==='B'?{maintenanceDiagnostics:projectIndependentMaintenanceDiagnostics(result?.maintenanceDiagnostics)}:{}),
  ...(grade==='A'&&issue.title==='pc-independent-research'&&result?.researchSummary?{researchSummary:result.researchSummary}:{})};
}
const PUBLIC_OPERATING_AUDIT_CODES=new Set(['OPERATING_AUDIT_READONLY_VERIFIED','OPERATING_AUDIT_EVIDENCE_INCOMPLETE','RUNNER_COMMAND_EXECUTED']);
const INDEPENDENT_PREFLIGHT_CODES=new Set(["INDEPENDENT_RUNTIME_MANIFEST_PINS_INVALID","INDEPENDENT_RUNTIME_ROOT_UNTRUSTED","INDEPENDENT_RUNTIME_MANIFEST_UNTRUSTED","INDEPENDENT_RUNTIME_MANIFEST_CHANGED","INDEPENDENT_RUNTIME_MANIFEST_DIGEST_MISMATCH","INDEPENDENT_RUNTIME_MANIFEST_INVALID","INDEPENDENT_RUNTIME_MANIFEST_IDENTITY_MISMATCH","INDEPENDENT_EXECUTOR_PATH_ALIAS","INDEPENDENT_EXECUTOR_MANIFEST_INVALID","INDEPENDENT_EXECUTOR_PATH_INVALID","INDEPENDENT_EXECUTOR_BYTES_UNVERIFIED","INDEPENDENT_PREFLIGHT_EXCEPTION"]);
// Only wrap read-only verification, never engine execution or Receiver ledger effects.
export function verifyIndependentPreflight(check){
 try{return {ok:true,value:check()};}catch(error){
  const code=error instanceof Error&&INDEPENDENT_PREFLIGHT_CODES.has(error.message)?error.message:'INDEPENDENT_PREFLIGHT_EXCEPTION';
  return {ok:false,result:{status:'BLOCKED',code}};
 }
}
const PUBLIC_RESULT_CODES=new Set([...PUBLIC_OPERATING_AUDIT_CODES,...INDEPENDENT_PREFLIGHT_CODES,...independentResearchResultCodes,'RESEARCH_COMPLETED','RESEARCH_RUNNING','RESEARCH_RESOURCE_WAIT','RESEARCH_REQUEST_INVALID','RESEARCH_PREPARATION_FAILED','RESEARCH_FUNCTION_FAILED','RESEARCH_RESULT_CHECK_FAILED','RESEARCH_OUTCOME_UNVERIFIED','CONTROLLER_TRANSITION_ACTIVE','REGISTERED_A_OPERATION_REQUIRED','A_READONLY_EFFECT_NOT_ALLOWED','ALL_EXECUTION_SLOTS_BUSY','RESOURCE_WAIT_MEMORY','LEASE_BUSY','PROTECTED_TASK_XML_QUERY_FAILED','PROTECTED_STATE_POSTCHECK_UNVERIFIED','MAINTENANCE_EXECUTION_ADAPTER_NOT_INSTALLED','INDEPENDENT_EXECUTION_OUTCOME_UNKNOWN','PREFLIGHT_NOT_COMPLETED','RESULT_UNVERIFIED','JOB_EXECUTION_TIMEOUT','WORKER_RESULT_MISSING','WORKER_TERMINATION_UNVERIFIED']);
// Fixed public projection: no paths, raw messages, arbitrary hostnames or raw
 // results. The original issue and independent receipt must already be bound.
const DIAGNOSTIC_OPERATIONS=new Set(['core-status','provider-activity-runtime-readonly','company-universe-sources-readonly','consumption-r5-d1-api-readback-readonly']);
const DIAGNOSTIC_CODES=new Set(['COMPANY_UNIVERSE_LOCAL_SOURCE_INVENTORY','COMPANY_UNIVERSE_DATA_ROOT_UNVERIFIED','CORE_READONLY_DIAGNOSIS','CORE_READONLY_TASK_OBSERVATION_UNVERIFIED','CORE_CONFIG_PARSE_FAILED','REQUEST_LEDGER_PARSE_FAILED','READONLY_RESULT_PROTECTION_UNVERIFIED','PROTECTED_STATE_DRIFT_OBSERVED','INTERNAL_EXECUTION_ERROR','PROVIDER_ACTIVITY_OBSERVED','PROVIDER_ACTIVITY_PARTIAL','PROVIDER_ACTIVITY_NO_OBSERVED_HOSTS',...PUBLIC_RESULT_CODES]);
const DIAGNOSTIC_STAGES=new Set(['REQUEST_RECEIVED','ALLOWLISTED_WORKER_STARTED','ALLOWLISTED_OPERATION_COMPLETED','ALLOWLISTED_OPERATION','RESULT_FILE','OWN_WORKER_TIMEOUT','OWN_WORKER_TERMINATION','PROTECTED_STATE_OBSERVATION','PROTECTED_STATE_POSTCHECK','REQUEST_VALIDATION','REQUEST_LEDGER','REQUEST_LEASE','SEAT_LEASE','RESOURCE_LEASE','MEMORY_ADMISSION','CORE_STATE_READ','WORKER_START','CORE_STATUS_ENTERED','CORE_LOCK_READ','CORE_CHECKPOINT_CYCLE','CORE_CHECKPOINT_COLLECTION','CORE_CHECKPOINT_WRITER','CORE_CONFIG','CORE_TASK_HASHES','CORE_STATUS_DONE']);
const DIAGNOSTIC_HOSTS=new Set(['api.stlouisfed.org','api.bls.gov','apps.bea.gov','api.bea.gov','api.census.gov','en.wikipedia.org','data.sec.gov','www.sec.gov','api.eia.gov','api.worldbank.org','stats.bis.org','www.bis.org','data.krx.co.kr','ecos.bok.or.kr','www.koreaexim.go.kr','api.odcloud.kr']);
const DIAGNOSTIC_STATUSES=new Set(['PASS','FAIL','BLOCKED','STATE_UNKNOWN','COMPLETE','WAITING_PUBLICATION','VERIFIED','VERIFIED_WITH_GAPS','ERROR','FAILED','SOURCE_FAILED','CONFIGURATION_MISSING','RUNNING','PARTIAL']);
const diagnosticTime=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))?v:null;
const diagnosticCount=v=>Number.isSafeInteger(v)&&v>=0&&v<=1_000_000_000?v:null;
const diagnosticCode=v=>DIAGNOSTIC_CODES.has(v)?v:null;
const diagnosticStage=v=>DIAGNOSTIC_STAGES.has(v)?v:null;
function diagnosticJson(root,segments,maxBytes){
 try{
  // Use the native canonical root for Windows aliases (including TEMP short names).
  // Keep each descendant fixed and reject junctions, symlinks and hard links.
  const absolute=path.resolve(root),rootStat=fs.lstatSync(absolute);
  if(!rootStat.isDirectory()||rootStat.isSymbolicLink())return null;
  const verifiedRoot=fs.realpathSync.native(absolute);
  let dir=verifiedRoot;
  for(const [index,part] of segments.entries()){
   if(typeof part!=='string'||!/^[-a-zA-Z0-9_.]+$/.test(part)||part==='.'||part==='..')return null;
   dir=path.join(dir,part);
   const st=fs.lstatSync(dir);
   if(st.isSymbolicLink()||path.relative(dir,fs.realpathSync.native(dir))!=='')return null;
   if(index<segments.length-1&&!st.isDirectory())return null;
  }
  const before=fs.lstatSync(dir);
  if(!before.isFile()||before.nlink!==1)return null;
  const read=readFixedReadonlyBytes(dir,{verifiedRoot,minBytes:2,maxBytes});
  if(!read.ok)return null;
  const after=fs.lstatSync(dir);
  if(!after.isFile()||after.isSymbolicLink()||after.nlink!==1||
   after.size!==before.size||after.mtimeMs!==before.mtimeMs||
   after.ino!==before.ino||after.dev!==before.dev)return null;
  return JSON.parse(read.bytes.toString('utf8'));
 }catch{return null;}
}
export function projectNativeCoreDiagnostic(v){
 if(!v||!['PASS','STATE_UNKNOWN'].includes(v.status)||!['NATIVE','LEGACY_WITH_NATIVE_HISTORY'].includes(v.mode))return null;
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x)?x:null,hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)?x:null,uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x)?x:null;
 const count=x=>Number.isSafeInteger(x)&&x>=0?x:null,stamp=x=>diagnosticTime(x),code=x=>typeof x==='string'&&/^NATIVE_CORE_[A-Z0-9_]{1,70}$/.test(x)?x:null;
 const states=new Set(['VERIFIED','UNVERIFIED','IDLE','OTHER_LANE','COMPLETE','COMPLETE_WITH_COLLECTION_GAPS','PUBLICATION_NOT_VERIFIED','VERIFIED_WITH_GAPS','FAILED','FAIL','ERROR','PARTIAL','RUNNING']);const status=x=>states.has(x)?x:null;
 const selected=v.selected?.status==='VERIFIED'&&sha(v.selected.sourceSha)&&hash(v.selected.manifestSha256)?{status:'VERIFIED',sourceSha:v.selected.sourceSha,manifestSha256:v.selected.manifestSha256,taskDefinitionSha256:hash(v.selected.taskDefinitionSha256),requestId:uuid(v.selected.requestId),activationId:uuid(v.selected.activationId)}:null;
 const a=v.active,active=a?{status:status(a.status),verified:a.status==='VERIFIED'&&a.verified===true&&!!sha(a.sourceSha)&&!!hash(a.manifestSha256)&&count(a.pid)>0&&count(a.createdAtMs)>0&&!!uuid(a.nativeRunId)&&a.taskOriginVerified===true,sourceSha:sha(a.sourceSha),manifestSha256:hash(a.manifestSha256),pid:count(a.pid),createdAtMs:count(a.createdAtMs),nativeRunId:uuid(a.nativeRunId),taskOriginVerified:a.taskOriginVerified===true}:null;
 const c=v.completed,completed=c?{status:status(c.status),code:code(c.code),lineageVerified:c.status==='VERIFIED'&&c.lineageVerified===true&&!!sha(c.sourceSha)&&!!uuid(c.coreCycleId)&&!!uuid(c.nativeRunId),sourceSha:sha(c.sourceSha),manifestSha256:hash(c.manifestSha256),coreCycleId:uuid(c.coreCycleId),nativeRunId:uuid(c.nativeRunId),pid:count(c.pid),createdAtMs:count(c.createdAtMs),startedAt:stamp(c.startedAt),finalReportAt:stamp(c.finalReportAt),processExitAt:null,processExitTimeVerified:false,collectionStatus:status(c.collectionStatus),writerStatus:status(c.writerStatus),cycleStatus:status(c.cycleStatus),collectionExit:count(c.collectionExit),publicationExit:count(c.publicationExit),allBusinessDataVerified:c.allBusinessDataVerified===true&&c.collectionStatus==='COMPLETE'&&c.writerStatus==='VERIFIED'&&c.cycleStatus==='COMPLETE'&&c.collectionExit===0&&c.publicationExit===0}:null;
 return {status:v.status,mode:v.mode,code:code(v.code),legacySourceSha:sha(v.legacySourceSha),selected,active,selectedDiffersFromActive:!!selected&&active?.verified===true&&selected.sourceSha!==active.sourceSha,completed,policyEnabled:v.policyEnabled===true,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
}
export function projectIndependentDiagnostic(issue,receipt,root){
 try{
  const request=JSON.parse(issue.body);
  if(receipt.grade!=='A'||!DIAGNOSTIC_OPERATIONS.has(request.operation)||request.schema!=='ZGMINI_PC_JOB_V1'||
   !/^pc-[a-z0-9-]{5,77}$/.test(request.requestId)||!Number.isSafeInteger(issue.number)||issue.number<1||
   receipt.issueNumber!==issue.number||receipt.bodyDigest!==createHash('sha256').update(issue.body).digest('hex')||
   !['PASS','FAIL','BLOCKED','STATE_UNKNOWN'].includes(receipt.status))return null;
  const requestDigest=createHash('sha256').update(JSON.stringify(request)).digest('hex');
  const matches=report=>report?.schema==='ZGMINI_PC_RESULT_V1'&&report.requestId===request.requestId&&
   report.operation===request.operation&&report.requestedSourceSha===request.sourceSha&&
   report.sourceRepository===request.sourceRepository&&report.sourceBranch===request.sourceBranch&&
   report.status===receipt.status&&report.code===receipt.code&&
   (!receipt.actualExecutionSha||report.actualExecutionSha===receipt.actualExecutionSha)&&
   Number.isInteger(report.seat)&&report.seat>=1&&report.seat<=6&&
   report.jobId==='run-90'+issue.number+'-1-seat-'+report.seat&&
   report.operationalWrites===0&&report.providerCalls===0&&report.d1Writes===0;
  const ledger=diagnosticJson(root,['ledger',request.requestId+'.json'],4*1024*1024);
  let report=ledger?.payloadSha===requestDigest&&matches(ledger.report)?ledger.report:null;
  if(!report){
   // Some blocked Engine outcomes are finalized only in the fixed workspace.
   // Never scan arbitrary paths, reuse a different run, or choose ambiguous evidence.
   const candidates=[];
   for(let seat=1;seat<=6;seat++){
    const x=diagnosticJson(root,['jobs','run-90'+issue.number+'-1-seat-'+seat,'RESULT.json'],4*1024*1024);
    if(matches(x))candidates.push(x);
   }
   if(candidates.length!==1)return null;
   report=candidates[0];
  }
  const out={operation:request.operation,status:receipt.status,code:diagnosticCode(report.code),
   firstFail:diagnosticStage(report.firstFail),failureOperation:diagnosticStage(report.failureOperation),
   workerLastEnteredStage:diagnosticStage(report.workerLastEnteredStage),finishedAt:diagnosticTime(report.finishedAt)};
  if(request.operation==='provider-activity-runtime-readonly'&&Array.isArray(report.result?.hosts)){
   out.evidenceScope='FETCH_WRAPPER_HTTP_ONLY';
   out.hosts=report.result.hosts.filter(x=>DIAGNOSTIC_HOSTS.has(x?.host)).slice(0,18).map(x=>({
    host:x.host,lastAttemptAt:diagnosticTime(x.lastAttemptAt),
    statuses:Object.fromEntries(Object.entries(x.lastRunStatuses??{}).filter(([k,v])=>
     (/^[1-5]\d\d$/.test(k)||k==='NETWORK_ERROR'||k==='PROVIDER_QUOTA_GUARD')&&diagnosticCount(v)!==null))
   }));
   out.omittedHosts=Math.max(0,report.result.hosts.length-out.hosts.length);
  }
  if(request.operation==='company-universe-sources-readonly'){
   // Only fixed aggregate source-availability metadata, never symbol/price rows,
   // SEC documents, archive names, arbitrary paths or raw diagnostic messages.
   const states=new Set(['MISSING','UNSAFE','UNREADABLE','LIMIT_EXCEEDED','NO_RECEIPTS','RECEIPT_OR_FILE_UNVERIFIED','SHA_MISMATCH','UNREADABLE_OR_INVALID','LATEST_RAW_AND_PROJECTION_SHA_VERIFIED','CHANGED_DURING_READ','ZIP_LIST_UNVERIFIED','ZIP_MEMBER_NAMES_INVENTORIED_NOT_CONTENT_VALIDATED','INVENTORIED']);
   const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))?x:null;
   const project=(x,counts,dates=[])=>x&&states.has(x.state)?{state:x.state,...Object.fromEntries(counts.map(k=>[k,diagnosticCount(x[k])])),...Object.fromEntries(dates.map(k=>[k,day(x[k])]))}:null;
   const v=report.result;
   out.companySources={scope:'EXISTING_PRIVATE_SOURCE_AVAILABILITY_NOT_FINAL_UNIVERSE_COVERAGE',
    stockDaily:project(v?.stockDaily,['receiptDates','rows','uniqueSymbols','duplicateSymbols','validPriceVolumeRows','invalidRows'],['firstDate','latestDate']),
    secArchive:project(v?.secArchive,['uniqueCikEntries','duplicateCikEntries','otherEntries']),
    secFacts:project(v?.secFacts,['fileCount']),secSubmissions:project(v?.secSubmissions,['fileCount'])};
  }
  if(request.operation==='consumption-r5-d1-api-readback-readonly'){
   // #2028: fixed, bounded public projection from the saved A result only.
   // Never publish raw D1/API bodies, credentials, paths or arbitrary error text.
   const codes=new Set(['CONSUMPTION_DATA_ROOT_INVALID','CONSUMPTION_WRITER_CONFIG_MISSING',
    'CONSUMPTION_WRITER_CONFIG_INVALID','CONSUMPTION_WRITER_CONFIG_UNAPPROVED',
    'CONSUMPTION_SOURCE_UNVERIFIED','CONSUMPTION_GIT_UNAVAILABLE',
    'CONSUMPTION_SOURCE_SHA_MISMATCH','CONSUMPTION_SOURCE_FILE_UNVERIFIED',
    'CONSUMPTION_D1_READ_UNVERIFIED','CONSUMPTION_D1_CURRENT_MISSING',
    'CONSUMPTION_D1_SHAPE_UNVERIFIED','CONSUMPTION_API_UNAVAILABLE_OR_INVALID',
    'CONSUMPTION_D1_API_SEMANTIC_MISMATCH','CONSUMPTION_D1_API_CURRENT_MATCHED']);
   const v=report.result;
   const day=x=>typeof x==='string'&&/^20\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(x)&&
    Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x?x:null;
   out.consumption={scope:'SAVED_A_RESULT_NO_REPLAY',
    resultStatus:['PASS','STATE_UNKNOWN'].includes(v?.status)?v.status:null,
    resultCode:codes.has(v?.code)?v.code:null,
    apiHttpStatus:Number.isInteger(v?.apiHttpStatus)&&v.apiHttpStatus>=100&&v.apiHttpStatus<=599?v.apiHttpStatus:null,
    d1AsOfDate:day(v?.d1AsOfDate),apiAsOfDate:day(v?.apiAsOfDate),
    observationDate:day(v?.observationDate),
    consumptionStatus:['READY','PARTIAL'].includes(v?.consumptionStatus)?v.consumptionStatus:null,
    missingFactors:Array.isArray(v?.missingFactors)&&v.missingFactors.length<=16&&
     v.missingFactors.every(x=>['employment','payroll'].includes(x))?[...v.missingFactors]:null,
    bodySha256Matched:v?.bodySha256Matched===true,
    operationalWrites:0,providerCalls:0,d1Writes:0};
  }
  if(request.operation==='core-status'){
   out.jobId=report.jobId;out.seat=report.seat;
   const native=projectNativeCoreDiagnostic(report.result?.core?.nativeCore);if(native)out.nativeCore=native;
   const checkpoints=report.result?.core?.checkpoints;
   if(checkpoints)out.checkpoints=Object.fromEntries(['local-cycle-last-run.json','local-collection-last-run.json','local-writer-last-run.json'].map(k=>{
    const x=checkpoints[k];return [k,{exists:x?.exists===true,modifiedAt:diagnosticTime(x?.modifiedAt),status:DIAGNOSTIC_STATUSES.has(x?.status)?x.status:null}];
   }));
  }
  return out;
 }catch{return null;}
}
// Current alert observation is separate from the historical Engine report.
export function projectCurrentDataAlerts(dataRoot){
 const keys=['market-data','consumption','publication','korea','core-pce'];
 const state=diagnosticJson(dataRoot,['pc-writer','data-alert-state.json'],1024*1024);
 const time=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000?new Date(v).toISOString():null;
 const observed=state&&(state.version===1||state.version===2)&&state.active&&typeof state.active==='object'&&Array.isArray(state.events);
 const alerts=keys.map(key=>{
  if(!observed)return {key,status:'UNVERIFIED'};
  const a=Object.hasOwn(state.active,key)?state.active[key]:null;
  const pending=state.pending&&Object.hasOwn(state.pending,key)?state.pending[key]:null;
  const last=state.events.filter(x=>x?.key===key&&['FAILED_BLOCKED','RECOVERED','RECOVERY_PENDING'].includes(x.status)).at(-1);
  const item=a??pending;
  const out={key,status:a?'ACTIVE':pending?'RECOVERY_PENDING':last?.status==='RECOVERED'?'RECOVERED':'NOT_ACTIVE',
   since:time(item?.since),lastSeen:time(item?.lastSeen),lastEvent:last?{status:last.status,at:time(last.at)}:null};
  // Parse only known structured diagnostic text. Never return free text.
  const detail=typeof a?.detail==='string'?a.detail:'';
  const bls=/^BLS 응답 ([1-5]\d\d|통신 실패) · ([12])회 시도$/.exec(detail);
  const wiki=/^Wikipedia 구성종목 조회 HTTP ([1-5]\d\d)$/.exec(detail);
  const fred=/^FRED 필수 자료 (\d{1,6}|\?)\/(\d{1,6}|\?) · 누락 /.exec(detail);
  if(bls)out.diagnostic={provider:'BLS',httpStatus:bls[1]==='통신 실패'?null:Number(bls[1]),attempts:Number(bls[2])};
  else if(wiki)out.diagnostic={provider:'WIKIPEDIA',httpStatus:Number(wiki[1])};
  else if(fred)out.diagnostic={provider:'FRED',ready:fred[1]==='?'?null:Number(fred[1]),requested:fred[2]==='?'?null:Number(fred[2])};
  return out;
 });
 const checkpoints={};
 for(const file of ['local-collection-last-run.json','local-writer-last-run.json']){
  const report=diagnosticJson(dataRoot,['pc-writer',file],4*1024*1024);
  checkpoints[file]=report?{status:DIAGNOSTIC_STATUSES.has(report.status)?report.status:null,at:diagnosticTime(report.at),
   job:keys.includes(report.job)?report.job:null}:null;
 }
 return {scope:'CURRENT_SAVED_ALERT_STATE_NOT_HISTORICAL_CAUSE_PROOF',state:observed?'OBSERVED':'UNVERIFIED',alerts,checkpoints};
}
export async function publishIndependentCoreSourceResultPair(issue,receipt,root,{installed,run=execFileSync,ports}={}){
 const projected=projectIndependentDiagnostic(issue,receipt,root);
 if(projected?.operation!=='core-status'||!projected.nativeCore)return null;
 const request=JSON.parse(issue.body);
 if(!ports){
  const pinned=verifyIndependentRuntimeManifest({installed,kind:'controller',root});
  const names=['controller/report-upload-atomic.mjs','controller/report-upload-verified.mjs'];
  verifyInstalledExecutionFiles(root,pinned.manifest.controllerFiles,names);
  if(!pinned.bytes.equals(verifyIndependentRuntimeManifest({installed,kind:'controller',root}).bytes))throw Error('INDEPENDENT_RUNTIME_MANIFEST_CHANGED');
  const atomic=await import(pathToFileURL(path.join(root,names[0])).href+'#'+pinned.manifest.controllerFiles[names[0]]);
  const renderer=await import(pathToFileURL(path.join(root,names[1])).href+'#'+pinned.manifest.controllerFiles[names[1]]);
  const api=async(route,method='GET',body)=>{
   try{
    const args=['api','repos/'+REPO+'/'+route,'--method',method,...(body?['--input','-']:[])];
    const stdout=run(gh,args,{encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:2*1024*1024,...(body?{input:JSON.stringify(body)}:{})});
    return {status:method==='POST'?201:200,data:stdout.trim()?JSON.parse(stdout):{}};
   }catch(error){
    const status=String(error?.stderr??'').match(/\(HTTP ([45]\d\d)\)/)?.[1];
    if(!status)throw Error('INDEPENDENT_NATIVE_RETURN_API_UNVERIFIED');
    let data={};try{data=JSON.parse(String(error.stdout??''));}catch{}
    return {status:Number(status),data};
   }
  };
  ports={render:renderer.renderBoundedReport,upload:atomic.uploadVerifiedReportPairAtomic,api};
 }
 const payload={schema:'ZGMINI_PC_RESULT_V1',executionRoute:'INDEPENDENT_WATCHDOG',
  jobId:projected.jobId,requestId:request.requestId,operation:'core-status',seat:projected.seat,
  sourceRepository:request.sourceRepository,sourceBranch:request.sourceBranch,requestedSourceSha:request.sourceSha,
  status:receipt.status,code:'PUBLIC_RESULT_CODE_REDACTED',actualExecutionSha:receipt.actualExecutionSha??null,
  nativeCore:projected.nativeCore,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,
  reportTransfer:{status:'NATIVE_SUMMARY',code:'FIXED_NATIVE_PROJECTION'}};
 const {json,txt}=ports.render(payload,32768);
 return await ports.upload({api:ports.api,repository:REPO,runId:'90'+issue.number,attempt:1,seat:projected.seat,json,txt});
}
async function publishIndependentDiagnostic(issue,receipt,root,run,installed){
 const projected=projectIndependentDiagnostic(issue,receipt,root);
 // Current alert evidence is independent of the historical Engine result.
 // The existing host manifest must identify the fixed operating data root.
 const host=diagnosticJson(root,['host.json'],1024*1024);
 const expectedDataRoot='E:/ZGmini/data';
 const dataRoot=typeof host?.dataRoot==='string'&&host.dataRoot.replaceAll('\\','/').toLowerCase()===expectedDataRoot.toLowerCase()?expectedDataRoot:null;
 const currentAlerts=issue.number===5546&&dataRoot?projectCurrentDataAlerts(dataRoot):null;
 if(!projected&&!currentAlerts)return false;
 const payload={historical:projected,currentAlerts};
 let pair=null;
 try{if(projected?.nativeCore)pair=await publishIndependentCoreSourceResultPair(issue,receipt,root,{installed,run});}catch{return false;}
 const body='<!-- zgmini-independent-diagnostic-v1:'+issue.number+' -->\nIndependent A fixed diagnostic (saved result; no replay)\n\n'+JSON.stringify(payload)+
  (pair?'\n\n'+pair.links.join('\n'):'');
 if(body.length>12000)return false;
 try{
  const pages=ghJson(['--paginate','--slurp','repos/'+REPO+'/issues/'+issue.number+'/comments?per_page=100'],run);
  if(!Array.isArray(pages)||pages.length>10||!pages.every(Array.isArray))return false;
  if(pages.flat().some(x=>x.user?.id===OWNER_ID&&x.body===body))return true;
  const created=ghJson(['--method','POST','repos/'+REPO+'/issues/'+issue.number+'/comments','-f','body='+body],run);
  return created?.user?.id===OWNER_ID&&created.body===body;
 }catch{return false;}
}
export function projectIndependentResearchReceipt(r){
 if(!r||!/^[a-f0-9]{40}$/.test(r.sourceSha??'')||!/^[a-f0-9]{64}$/.test(r.resultSha256??''))return null;
 return {failureCode:['ERR_ACCESS_DENIED','RESEARCH_EFFECT_NOT_ALLOWED','RESEARCH_EXPORT_NOT_FOUND','RESEARCH_FUNCTION_FAILED'].includes(r.failureCode)?r.failureCode:null,diagnosticCode:['ERR_ACCESS_DENIED','ERR_SQLITE_ERROR','ERR_MODULE_NOT_FOUND','ERR_UNKNOWN_BUILTIN_MODULE','Error','TypeError','RangeError'].includes(r.diagnosticCode)?r.diagnosticCode:null,outcome:['CANDIDATE','PARTIAL','INPUTS_MISSING','READY','UNAVAILABLE'].includes(r.outcome)?r.outcome:null,sourceSha:r.sourceSha,completed:r.completed===true,resultSha256:r.resultSha256,operationalWrites:0,publicationAllowed:false,
 ...(r.privateDelivery?.status==='DELIVERED'&&r.privateDelivery.repository===privateResearchRepository&&/^research\/[1-9][0-9]*\/[a-f0-9]{64}\.json$/.test(r.privateDelivery.path??'')&&r.privateDelivery.path.endsWith('/'+r.resultSha256+'.json')&&r.privateDelivery.resultSha256===r.resultSha256&&/^[a-f0-9]{40}$/.test(r.privateDelivery.blobSha??'')?{privateDelivery:{status:'DELIVERED',repository:privateResearchRepository,path:r.privateDelivery.path,resultSha256:r.resultSha256,blobSha:r.privateDelivery.blobSha}}:r.privateDelivery?{privateDelivery:{status:'PENDING',code:['PRIVATE_RESEARCH_DESTINATION_UNVERIFIED','PRIVATE_RESEARCH_RESULT_CONFLICT','RESEARCH_RESULT_ARCHIVE_MISMATCH'].includes(r.privateDelivery.code)?r.privateDelivery.code:'PRIVATE_RESEARCH_DELIVERY_PENDING'}}:{}),
 checks:Array.isArray(r.checks)?r.checks.slice(0,32).filter(c=>/^[a-z0-9-]{1,60}$/.test(c?.id??'')).map(c=>({id:c.id,passed:c.passed===true,observedCount:Number.isSafeInteger(c.observedCount)&&c.observedCount>=0&&c.observedCount<=100000?c.observedCount:null,finiteValueCount:Number.isSafeInteger(c.finiteValueCount)&&c.finiteValueCount>=0&&c.finiteValueCount<=3200000?c.finiteValueCount:null})):[]};
}
export function deliverIndependentResearchReceipt(receipt,{receipts,run=execFileSync}={}){
 if(!receipt.researchSummary?.completed||receipt.researchSummary.privateDelivery?.status==='DELIVERED')return;
 receipt.researchSummary.privateDelivery=deliverRetainedResearchResult({receipts,issueNumber:receipt.issueNumber,summary:receipt.researchSummary,api:(endpoint,options={})=>{
  const args=['api',endpoint];
  if(options.method)args.push('--method',options.method,'--input','-');
  else args.push('-H','Accept: application/vnd.github.object+json');
  try{return JSON.parse(run(gh,args,{encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe'],timeout:20000,maxBuffer:2*1024*1024,...(options.body?{input:JSON.stringify(options.body)}:{})}));}
  catch(error){if(/\(HTTP 404\)/.test(String(error.stderr??'')))throw Object.assign(Error('NOT_FOUND'),{status:404});throw Error('PRIVATE_RESEARCH_DELIVERY_PENDING');}
 }});
}
// Diagnostic codes are fixed machine identifiers, not raw error text. New Writer
// stop codes must remain visible without another Watchdog allowlist deployment.
const publicResultCode=code=>publicTechnicalCode(code)!==null;
const validMaintenanceReceiptId=id=>typeof id==='string'&&/^(?:pc-(?:update-)?)?[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id);
export function projectIndependentMaintenanceDiagnostics(value){
 const out={};
 for(const key of ['writerManifestSha256','writerSourceSha','writerCandidateSourceSha','writerEffectSha256','writerFileCount',
  'writerStatus','coreReleaseMode','nativeRegistrationVerified','runtimeVerified','automaticRetryAllowed','protectedStateUnchanged',
  'workflowEnabled','reportUploadStatus','reportUploadCode','commentUploadStatus','writerTiming','idleObservation']){
  if(value?.[key]!==undefined){const projected=projectTechnicalEvidence({[key]:value[key]});
   if(Object.hasOwn(projected.value??{},key))out[key]=projected.value[key];}
 }
 for(const key of ['lastPass','firstFail','guardCheck','preimageCheck'])
  if(typeof value?.[key]==='string'&&/^[A-Z][A-Z0-9_]{0,99}$/.test(value[key]))out[key]=value[key];
 const v=value?.importDiagnostics;
 const relative=p=>typeof p==='string'&&p.length<=180&&/^(?:scripts\/pc-writer|lib|worker)\/[A-Za-z0-9_./-]+$/.test(p)&&!p.split('/').some(x=>!x||x==='.'||x==='..');
 const entry=d=>d?.sourceKind==='APPROVED_AFTER'&&relative(d.sourcePath)&&relative(d.dependencyPath)&&
  ['NOT_FOUND','SYMLINK','NOT_FILE','SIZE','OUTSIDE_ROOT','READ_ERROR','UNAVAILABLE_OR_UNSAFE'].includes(d.reason)?
  {sourceKind:d.sourceKind,sourcePath:d.sourcePath,dependencyPath:d.dependencyPath,reason:d.reason}:null;
 const diagnostic=entry(v?.diagnostic);
 if(v?.code==='WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP'&&diagnostic){
  out.importDiagnostics={code:v.code,diagnostic};
  if(Array.isArray(v.diagnostics)&&v.diagnostics.length>=2&&v.diagnostics.length<=8&&
   Number.isSafeInteger(v.diagnosticsOmitted)&&v.diagnosticsOmitted>=0&&v.diagnosticsOmitted<=1024){
   const entries=v.diagnostics.map(entry);
   if(entries.every(Boolean)&&JSON.stringify(entries[0])===JSON.stringify(diagnostic))
    Object.assign(out.importDiagnostics,{diagnostics:entries,diagnosticsOmitted:v.diagnosticsOmitted});
  }
 }
 return out;
}
export function independentPublicReceipt(receipt){
 const writerSummary=receipt.grade==='A'?projectIndependentWriterSummary(receipt.writerSummary):null;
 const status=['PASS','FAIL','FAILED','BLOCKED','UNKNOWN','STATE_UNKNOWN','QUEUED','SUCCEEDED','POSTCHECK_PENDING','RECOVERY_REQUIRED','ROLLED_BACK'].includes(receipt.status)?receipt.status:'UNKNOWN';
 const diagnostics=receipt.grade==='B'?projectIndependentMaintenanceDiagnostics(receipt.maintenanceDiagnostics):{};
 const requestId=receipt.grade==='B'&&validMaintenanceReceiptId(receipt.maintenanceRequestId)?receipt.maintenanceRequestId:null;
 const resultBase='https://github.com/'+REPO+'/blob/main/results/maintenance-'+requestId;
 return '<!-- zgmini-independent-job:'+receipt.issueNumber+' -->\nIndependent Controller '+receipt.grade+' — '+status+'\n\nexecutionRoute=INDEPENDENT_WATCHDOG; issue='+receipt.issueNumber+'; code='+(publicResultCode(receipt.code)?receipt.code:'RESULT_REDACTED')+
  (Object.keys(diagnostics).length?'\n\nMAINTENANCE_DIAGNOSTICS: '+JSON.stringify(diagnostics):'')+
  (requestId?'\n\nREQUEST_ID: '+requestId+'\n상세 결과: [JSON]('+resultBase+'.json) · [TXT]('+resultBase+'.txt)\n결과 파일이 아직 없으면 원본 요청의 Maintenance 결과 댓글을 확인합니다. 실행 효과를 재요청하지 않습니다.':'')+
  (receipt.grade==='A'&&status==='PASS'&&typeof receipt.actualExecutionSha==='string'&&/^[a-f0-9]{40}$/.test(receipt.actualExecutionSha)?'; actualExecutionSha='+receipt.actualExecutionSha:'')+
  (writerSummary?'\n\nWRITER_CALCULATION_DIAGNOSTICS: '+JSON.stringify(writerSummary):'')+
  (receipt.operationEvidence?'\n\nOPERATION_EVIDENCE: '+JSON.stringify(normalizeTechnicalEnvelope(receipt.operationEvidence)):'')+
  (receipt.operationEvidenceDelivery?'\n\nOPERATION_EVIDENCE_DELIVERY: '+JSON.stringify(projectTechnicalEvidence(receipt.operationEvidenceDelivery).value):'')+
  (receipt.researchSummary?'\n\nRESEARCH_RESULT: '+JSON.stringify(projectIndependentResearchReceipt(receipt.researchSummary)):'');
}
export function retainIndependentOperationEvidence(issueNumber,evidence,receipts){
 const bytes=Buffer.from(JSON.stringify(normalizeTechnicalEnvelope(evidence)));
 const sha256=createHash('sha256').update(bytes).digest('hex');
 const file=path.join(receipts,'operation-evidence-'+issueNumber+'-'+sha256+'.json');
 if(fs.existsSync(file)){
  const st=fs.lstatSync(file);if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||!fs.readFileSync(file).equals(bytes))throw Error('OPERATION_EVIDENCE_CONFLICT');
 }else fs.writeFileSync(file,bytes,{flag:'wx',mode:0o600});
 return {sha256,bytes:bytes.length};
}
function operationEvidenceDelivery(receipt,run,receipts){
 const ref=receipt.operationEvidenceRef;
 if(!ref)return {};
 if(!receipts||!/^[a-f0-9]{64}$/.test(ref.sha256??'')||!Number.isSafeInteger(ref.bytes)||ref.bytes<1||ref.bytes>32*1024*1024)throw Error('OPERATION_EVIDENCE_UNVERIFIED');
 const file=path.join(receipts,'operation-evidence-'+receipt.issueNumber+'-'+ref.sha256+'.json'),st=fs.lstatSync(file);
 if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size!==ref.bytes)throw Error('OPERATION_EVIDENCE_UNVERIFIED');
 const bytes=fs.readFileSync(file);if(createHash('sha256').update(bytes).digest('hex')!==ref.sha256)throw Error('OPERATION_EVIDENCE_UNVERIFIED');
 const evidence=JSON.parse(bytes);
 if(bytes.length<6000)return {operationEvidence:evidence,operationEvidenceDelivery:{status:'DELIVERED',kind:'INLINE',sha256:ref.sha256}};
 const chunkBytes=4500,count=Math.ceil(bytes.length/chunkBytes),prefix='zgmini-operation-evidence:'+receipt.issueNumber+':'+ref.sha256+':';
 const pages=ghJson(['--paginate','--slurp','repos/'+REPO+'/issues/'+receipt.issueNumber+'/comments?per_page=100'],run);
 if(!Array.isArray(pages)||!pages.every(Array.isArray))throw Error('OPERATION_EVIDENCE_DELIVERY_PENDING');
 const existing=pages.flat();
 for(let i=0;i<count;i++){
  const part=bytes.subarray(i*chunkBytes,(i+1)*chunkBytes);
  const body='<!-- '+prefix+(i+1)+' -->\n```json\n'+JSON.stringify({schema:'ZGMINI_OPERATION_EVIDENCE_PART_V1',issueNumber:receipt.issueNumber,index:i+1,count,
   fullSha256:ref.sha256,chunkSha256:createHash('sha256').update(part).digest('hex'),encoding:'base64',data:part.toString('base64')})+'\n```';
  if(existing.some(x=>x.user?.id===OWNER_ID&&x.body===body))continue;
  const created=ghJson(['--method','POST','repos/'+REPO+'/issues/'+receipt.issueNumber+'/comments','-f','body='+body],run);
  if(created?.user?.id!==OWNER_ID||created.body!==body)throw Error('OPERATION_EVIDENCE_DELIVERY_PENDING');
 }
 return {operationEvidenceDelivery:{status:'DELIVERED',kind:'COMMENT_PARTS',sha256:ref.sha256,bytes:ref.bytes,partCount:count,markerPrefix:prefix}};
}
function publishIndependentJobReceipt(receipt,run,receipts){
 if(receipt.status==='RUNNING')return false;
 if(receipts)deliverIndependentResearchReceipt(receipt,{receipts,run});
 let operationReturn={};
 try{operationReturn=operationEvidenceDelivery(receipt,run,receipts);}catch{return false;}
 const body=independentPublicReceipt({...receipt,...operationReturn});
 if(operationReturn.operationEvidenceDelivery)receipt.operationEvidenceDelivery=operationReturn.operationEvidenceDelivery;
 try{
  const pages=ghJson(['--paginate','--slurp','repos/'+REPO+'/issues/'+receipt.issueNumber+'/comments?per_page=100'],run);
  if(!Array.isArray(pages)||pages.length>10||!pages.every(Array.isArray))return false;
  if(pages.flat().some(x=>x.user?.id===OWNER_ID&&x.body===body))return true;
  const created=ghJson(['--method','POST','repos/'+REPO+'/issues/'+receipt.issueNumber+'/comments','-f','body='+body],run);
  return created?.user?.id===OWNER_ID&&created.body===body;
 }catch{return false;}
}
export function canReuseTerminalIndependentIssue(issue,receipt){
 return !!issue&&issue.state==='open'&&!issue.pull_request&&Number.isSafeInteger(issue.number)&&issue.number>0&&
  issue.user?.id===OWNER_ID&&issue.user.login===OWNER&&typeof issue.title==='string'&&typeof issue.body==='string'&&
  Array.isArray(issue.labels)&&issue.labels.some(x=>x.name==='pc-independent')&&
  receipt?.schema==='ZGMINI_INDEPENDENT_JOB_RECEIPT_V1'&&receipt.issueNumber===issue.number&&
  receipt.grade===independentExecutionRoute(issue)&&
  ['PASS','FAIL','BLOCKED','UNKNOWN','STATE_UNKNOWN','SUCCEEDED','RECOVERY_REQUIRED'].includes(receipt.status)&&
  receipt.resumeAllowed!==true&&receipt.bodyDigest===createHash('sha256').update(issue.body).digest('hex');
}
function reusableTerminalIssueSnapshot(issue,receipts){
 try{
  if(!Number.isSafeInteger(issue?.number)||issue.number<1)return false;
  const file=path.join(receipts,'independent-job-'+issue.number+'.json'),s=fs.lstatSync(file);
  if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.size>16384)return false;
  return canReuseTerminalIndependentIssue(issue,JSON.parse(fs.readFileSync(file,'utf8')));
 }catch{return false;}
}
function retainedMaintenanceDiagnostics(issue,maintenanceRoot){
 try{
  const request=JSON.parse(issue.body),id=request.requestId;
  if(!validMaintenanceReceiptId(id))return {};
  const base={maintenanceRequestId:id},file=path.join(maintenanceRoot,'requests',createHash('sha256').update(id).digest('hex')+'.json');
  if(!fs.existsSync(file))return base;
  const st=fs.lstatSync(file);if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size>1024*1024)return base;
  const ledger=JSON.parse(fs.readFileSync(file,'utf8'));
  if(ledger.issueNumber!==issue.number||ledger.actor!==OWNER||ledger.bodyDigest!==createHash('sha256').update(issue.body).digest('hex'))return base;
  return {...base,maintenanceDiagnostics:projectIndependentMaintenanceDiagnostics(ledger.result)};
 }catch{return {};}
}
function retainedOperationEvidence(issue,receipt,controlRoot,receipts){
 try{
  const request=JSON.parse(issue.body);
  if(request.schema!=='ZGMINI_PC_JOB_V1'||!/^pc-[a-z0-9-]{5,77}$/.test(request.requestId??''))return {};
  const file=path.join(controlRoot,'ledger',request.requestId+'.json'),st=fs.lstatSync(file);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size>32*1024*1024)return {};
  const ledger=JSON.parse(fs.readFileSync(file)),report=ledger.report;
  if((ledger.payloadSha??ledger.bodyDigest)!==createHash('sha256').update(JSON.stringify(request)).digest('hex')||
   report?.requestId!==request.requestId||report.operation!==request.operation||report.requestedSourceSha!==request.sourceSha||
   report.sourceRepository!==request.sourceRepository||report.sourceBranch!==request.sourceBranch||
   report.status!==receipt.status||report.code!==receipt.code||!report.result)return {};
  let evidence;
  if(request.operation==='controller-operating-audit-readonly'){
   const raw=report.result;
   if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
   evidence=raw.returnContract?.schema==='ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1'
    ?normalizeTechnicalEnvelope({...raw,value:{...raw.value,protectedInstallationAudit:{status:'UNKNOWN'}}})
    :projectTechnicalEvidence({...raw,protectedInstallationAudit:{status:'UNKNOWN'}});
  }else evidence=projectTechnicalEvidence(report.result);
  return {operationEvidenceRef:retainIndependentOperationEvidence(issue.number,evidence,receipts)};
 }catch{return {};}
}
// Independent Controller discovery only: actual owner probe 117/117 rows,
// identical bodies, labels and ordering, two GraphQL points versus four REST GETs.
// Full-inventory lanes reuse validation, with separate retry state and public-repository pin.
const controllerDiscoveryQuery='query WatchdogDiscovery($cursor:String){viewer{login databaseId} repository(owner:"ansqhd5774-Choi",name:"zgmini-pc-control"){nameWithOwner databaseId isPrivate owner{__typename login ... on User{databaseId}} issues(first:100,after:$cursor,states:[OPEN],orderBy:{field:CREATED_AT,direction:DESC},labels:["pc-independent"]){totalCount pageInfo{hasNextPage endCursor} nodes{number title state body author{__typename login ... on User{databaseId}} labels(first:100){totalCount pageInfo{hasNextPage} nodes{name}}}}} rateLimit{cost remaining resetAt}}';
function discoveryFailure(code,resetAt=null){return Object.assign(Error(code),{code,resetAt});}
function discoveryNeed(ok,code){if(!ok)throw discoveryFailure(code);}
function controllerDiscoveryError(error){
 const stderr=typeof error?.stderr==='string'?error.stderr:'';
 if(/secondary rate limit|abuse detection|rate limit exceeded|API rate limit|rate limit for|\(HTTP 429\)/i.test(stderr))return 'CONTROLLER_DISCOVERY_RATE_LIMIT';
 if(/(?:\bHTTP (?:502|503|504)\b|\b(?:502 Bad Gateway|503 Service Unavailable|504 Gateway Timeout)\b)/i.test(stderr)||error?.code==='ETIMEDOUT')return 'CONTROLLER_DISCOVERY_TRANSPORT_UNAVAILABLE';
 return 'CONTROLLER_DISCOVERY_UNVERIFIED';
}
function* graphqlInventoryPages({fullInventory=false}={}){
 const issues=[],ids=new Set(),cursors=new Set();let cursor=null,total=null,visibility=null,points=0;
 for(let p=1;p<=10;p++){
  const args=['graphql','--method','POST','-f','query='+(fullInventory?controllerDiscoveryQuery.replace(',labels:["pc-independent"]',''):controllerDiscoveryQuery)];
  if(cursor!==null)args.push('-f','cursor='+cursor);
  let envelope;
  try{envelope=yield args;}catch(e){
   let payload;try{payload=JSON.parse(e.stdout??'');}catch{}
   if(Array.isArray(payload?.errors)&&payload.errors.length){
    if(payload.errors.some(x=>x?.type==='RATE_LIMITED'))throw discoveryFailure('CONTROLLER_DISCOVERY_RATE_LIMIT');
    throw discoveryFailure('CONTROLLER_DISCOVERY_UNVERIFIED');
   }
   throw discoveryFailure(controllerDiscoveryError(e));
  }
  if(Array.isArray(envelope?.errors)&&envelope.errors.some(x=>x?.type==='RATE_LIMITED'))throw discoveryFailure('CONTROLLER_DISCOVERY_RATE_LIMIT');
  discoveryNeed(envelope&&(!Object.hasOwn(envelope,'errors')||Array.isArray(envelope.errors)&&!envelope.errors.length),'CONTROLLER_DISCOVERY_UNVERIFIED');
  const {viewer,repository:repo,rateLimit:rate}=envelope.data??{};
  discoveryNeed(viewer?.databaseId===OWNER_ID&&viewer.login===OWNER&&repo?.databaseId===REPO_ID&&repo.nameWithOwner===REPO&&
   repo.owner?.__typename==='User'&&repo.owner.databaseId===OWNER_ID&&repo.owner.login===OWNER&&
   typeof repo.isPrivate==='boolean'&&(!fullInventory||repo.isPrivate===false)&&(visibility===null||visibility===repo.isPrivate),'GITHUB_READER_IDENTITY_MISMATCH');
  visibility=repo.isPrivate;
  discoveryNeed(Number.isSafeInteger(rate?.cost)&&rate.cost>0&&Number.isSafeInteger(rate.remaining)&&rate.remaining>=0&&
   Number.isFinite(Date.parse(rate.resetAt)),'CONTROLLER_DISCOVERY_RATE_EVIDENCE_INVALID');
  points+=rate.cost;
  const page=repo.issues,info=page?.pageInfo;
  discoveryNeed(Number.isSafeInteger(page?.totalCount)&&page.totalCount>=0&&page.totalCount<=1000&&(total===null||total===page.totalCount)&&
   Array.isArray(page.nodes)&&page.nodes.length<=100&&typeof info?.hasNextPage==='boolean','GITHUB_ISSUE_INVENTORY_INCOMPLETE');
  total=page.totalCount;
  for(const i of page.nodes){
   const author=i?.author,labels=i?.labels;
   discoveryNeed(Number.isSafeInteger(i?.number)&&i.number>0&&!ids.has(i.number)&&i.state==='OPEN'&&typeof i.title==='string'&&
    typeof i.body==='string'&&Array.isArray(labels?.nodes)&&labels.nodes.length===labels.totalCount&&labels.nodes.length<=100&&
    labels.pageInfo?.hasNextPage===false&&labels.nodes.every(x=>typeof x?.name==='string')&& (fullInventory||labels.nodes.some(x=>x.name==='pc-independent')),
    'GITHUB_ISSUE_INVENTORY_INCOMPLETE');
   if(!fullInventory&&(author?.login===OWNER||author?.databaseId===OWNER_ID))
    discoveryNeed(author.__typename==='User'&&author.login===OWNER&&author.databaseId===OWNER_ID,'GITHUB_READER_IDENTITY_MISMATCH');
   ids.add(i.number);issues.push({number:i.number,title:i.title,state:'open',body:i.body,
    user:author?{login:author.login,id:author.__typename==='User'&&(!fullInventory||((author.login===OWNER)===(author.databaseId===OWNER_ID)))?author.databaseId:null}:null,
    labels:labels.nodes.map(x=>({name:x.name}))});
  }
  if(!info.hasNextPage){
   discoveryNeed(issues.length===total,'GITHUB_ISSUE_INVENTORY_INCOMPLETE');
   return {issues,requests:p,points,remaining:rate.remaining,resetAt:rate.resetAt};
  }
  if(rate.remaining===0)throw discoveryFailure('CONTROLLER_DISCOVERY_RATE_LIMIT',rate.resetAt);
  discoveryNeed(page.nodes.length>0&&issues.length<total&&typeof info.endCursor==='string'&&info.endCursor.length>0&&!cursors.has(info.endCursor),'GITHUB_ISSUE_INVENTORY_INCOMPLETE');
  cursor=info.endCursor;cursors.add(cursor);
 }
 throw discoveryFailure('GITHUB_ISSUE_INVENTORY_INCOMPLETE');
}
export function readGraphqlControllerInventory(read,options={}){
 const pages=graphqlInventoryPages(options);let step=pages.next();
 while(!step.done){let value;try{value=read(step.value);}catch(error){step=pages.throw(error);continue;}step=pages.next(value);}
 return step.value;
}
export async function readGraphqlFullInventoryAsync(read){
 const pages=graphqlInventoryPages({fullInventory:true});let step=pages.next();
 while(!step.done){let value;try{value=await read(step.value);}catch(error){step=pages.throw(error);continue;}step=pages.next(value);}
 return step.value;
}
function readRestControllerInventory(read,{fullInventory=false}={}){
 const viewer=read(['user']),repository=read(['repos/'+REPO]);
 discoveryNeed(viewer?.id===OWNER_ID&&viewer?.login===OWNER&&repository?.id===REPO_ID&&repository.owner?.id===OWNER_ID&&repository.full_name===REPO&&(!fullInventory||repository.private===false),'GITHUB_READER_IDENTITY_MISMATCH');
 const pages=read(['--paginate','--slurp','repos/'+REPO+'/issues?state=open'+(fullInventory?'':'&labels=pc-independent')+'&per_page=100']);
 discoveryNeed(Array.isArray(pages)&&pages.length>0&&pages.length<=10&&pages.every(Array.isArray)&&pages.flat().length<=1000,'GITHUB_ISSUE_INVENTORY_INCOMPLETE');
 return {issues:pages.flat(),transport:'REST_FALLBACK',requests:2+pages.length,points:0};
}
export function createControllerDiscovery(read,{now=Date.now,fullInventory=false}={}){
 let retryAt=0,delay=60000,fallbackUntil=0;
 function rate(resetAt){
  const reset=Date.parse(resetAt??'');retryAt=Math.max(now()+delay,Number.isFinite(reset)?reset+1000:0);
  delay=Math.min(delay*2,900000);throw discoveryFailure('CONTROLLER_DISCOVERY_RATE_LIMIT');
 }
 function rest(){
  try{return readRestControllerInventory(read,{fullInventory});}catch(e){
   if(controllerDiscoveryError(e)==='CONTROLLER_DISCOVERY_RATE_LIMIT')rate();
   throw e;
  }
 }
 return ()=>{
  if(now()<retryAt)throw discoveryFailure('CONTROLLER_DISCOVERY_RATE_LIMIT');
  if(now()<fallbackUntil)return rest();
  let result;
  try{result=readGraphqlControllerInventory(read,{fullInventory});}catch(e){
   if(e.code==='CONTROLLER_DISCOVERY_RATE_LIMIT')rate(e.resetAt);
   if(e.code!=='CONTROLLER_DISCOVERY_TRANSPORT_UNAVAILABLE')throw e;
   fallbackUntil=now()+60000;return rest();
  }
  delay=60000;retryAt=0;fallbackUntil=0;
  if(result.remaining===0)retryAt=Math.max(now()+1000,Date.parse(result.resetAt)+1000);
  return {...result,transport:'GRAPHQL'};
 };
}
// State is scoped to the Controller discovery transport. No other lane shares
// this deferral, and fresh issue/effect/receipt checks below remain unchanged.
const controllerDiscoveryByReader=new WeakMap();
function controllerDiscovery(run){
 let read=controllerDiscoveryByReader.get(run);
 if(!read){read=createControllerDiscovery(args=>ghJson(args,run));controllerDiscoveryByReader.set(run,read);}
 return read();
}

// The authenticated, complete inventory may exclude work owned by another
// lane, but it never authorizes an effect. Re-evaluate on each fresh poll.
export function isIndependentControllerCandidate(issue){
 return !!issue&&Number.isSafeInteger(issue.number)&&issue.number>0&&issue.state==='open'&&
  !issue.pull_request&&issue.user?.id===OWNER_ID&&issue.user.login===OWNER&&
  Array.isArray(issue.labels)&&issue.labels.some(x=>x?.name==='pc-independent')&&
  !['pc-maintenance-handoff','pc-independent-installed-recovery'].includes(issue.title)&&
  (issue.title==='pc-company-identity-collection'||!!independentExecutionRoute(issue));
}
// Detail failures are classified without raw stderr/body. A shared failure
// still stops the current poll; no claim, replay or new global gate.
export function independentControllerDetailFailure(error){
 const kind=controllerDiscoveryError(error);
 if(kind==='CONTROLLER_DISCOVERY_RATE_LIMIT')return 'INDEPENDENT_CONTROLLER_DETAIL_RATE_LIMIT';
 if(kind==='CONTROLLER_DISCOVERY_TRANSPORT_UNAVAILABLE')return 'INDEPENDENT_CONTROLLER_DETAIL_TRANSPORT_UNAVAILABLE';
 return 'INDEPENDENT_CONTROLLER_DETAIL_UNVERIFIED';
}
export async function pollIndependentController({installed,run=execFileSync,platform=process.platform,env=process.env,
 controlRoot=control,maintenanceRoot=maintenance,watchdogRoot=home,getReceiptDirectory,executeAPort,executeBPort,readProtectedOperatingAudit}={}){
 const control=controlRoot,maintenance=maintenanceRoot,home=watchdogRoot;
 if(!independentControllerEnabled(installed))return {status:'IDLE',code:'INDEPENDENT_CONTROLLER_NOT_ENABLED'};
 if(platform!=='win32'||env.GITHUB_ACTIONS||env.RUNNER_NAME)
  return {status:'BLOCKED',code:'NOT_WATCHDOG_HOST'};
 try{
  if(!validInstalledPolicy(installed)||verifyIndependentCasBundle({root:control,
   manifest:installed.independentCasPolicy.bundleManifest,
   expectedManifestSha256:installed.independentCasPolicy.bundleManifestSha256}).status!=='PASS')
   return {status:'BLOCKED',code:'INDEPENDENT_CAS_BUNDLE_UNVERIFIED'};
  if(!validIndependentRuntimeManifestPins(installed.externalRuntimeManifestPins))
   return {status:'BLOCKED',code:'INDEPENDENT_RUNTIME_MANIFEST_PINS_INVALID'};
  let discovery;
  try{discovery=controllerDiscovery(run);}catch(e){
   const code=e?.code;
   if(['GITHUB_READER_IDENTITY_MISMATCH','GITHUB_ISSUE_INVENTORY_INCOMPLETE','CONTROLLER_DISCOVERY_RATE_EVIDENCE_INVALID'].includes(code))return {status:'BLOCKED',code};
   if(['CONTROLLER_DISCOVERY_RATE_LIMIT','CONTROLLER_DISCOVERY_UNVERIFIED'].includes(code))return {status:'UNKNOWN',code};
   throw e;
  }
  const receipts=getReceiptDirectory?getReceiptDirectory():trustedReceiptDirectory(installed.independentCasPolicy,{run});
  const isolatedIssues=[];
  let pendingMaintenance=null;
  const transitionActive=()=>fs.existsSync(path.join(home,'PAUSE'))||
   fs.existsSync(path.join(control,'DRAIN'))||
   fs.existsSync(path.join(maintenance,'leases/controller-install'));
  const isolate=(status,code,issueNumber)=>isolatedIssues.push({status,code,issueNumber});
  const withIsolated=result=>{
   const scoped=[...isolatedIssues];
   if(pendingMaintenance&&result.issueNumber!==pendingMaintenance.issueNumber)
    scoped.push({status:pendingMaintenance.status,code:pendingMaintenance.code,
     issueNumber:pendingMaintenance.issueNumber});
   return scoped.length?{...result,isolatedIssues:scoped}:result;
  };
  for(const summary of discovery.issues.sort((a,b)=>a.number-b.number)){
   if(!isIndependentControllerCandidate(summary))continue;
   // The authenticated Issues list already contains the complete request.
   // Reuse it only for unchanged, terminal receipts: no execution can resume.
   // New, queued, changed or incomplete requests retain the fresh individual GET.
   let issue;
   try{issue=reusableTerminalIssueSnapshot(summary,receipts)?summary:ghJson(['repos/'+REPO+'/issues/'+summary.number],run);}
   catch(e){return withIsolated({status:'UNKNOWN',code:independentControllerDetailFailure(e),issueNumber:summary.number});}
   if(issue?.state!=='open'||issue.pull_request||issue.number!==summary.number
    ||issue.user?.id!==OWNER_ID||issue.user.login!==OWNER
    ||!issue.labels?.some(x=>x.name==='pc-independent'))continue;
   // Fixed B acquisition uses its own durable claim and bounded result. It
   // does not enter generic research or the Writer installation Receiver.
   if(issue.title==='pc-company-identity-collection'){
    if(pendingMaintenance||transitionActive()||fs.existsSync(path.join(home,'GUARDIAN_STOP.txt')))continue;
    try{
     const result=await observeFixedIdentityCollection(issue,{receipts,env,
      readJson:async endpoint=>ghJson(['repos/ansqhd5774-Choi/zgmini/'+endpoint],(bin,args,options)=>run(bin,args,{...options,maxBuffer:8*1024*1024}))});
     const projection=result.result?projectFixedIdentityReceipt(result.result):null;
     const privateDelivery=projection?deliverFixedIdentityResult({receipts,issue,resultSha256:result.resultSha256,api:(endpoint,options={})=>{
      const args=['api',endpoint];
      if(options.method)args.push('--method',options.method,'--input','-');
      else args.push('-H','Accept: application/vnd.github.object+json');
      try{return JSON.parse(run(gh,args,{encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe'],timeout:20000,maxBuffer:2*1024*1024,...(options.body?{input:JSON.stringify(options.body)}:{})}));}
      catch(error){if(/\(HTTP 404\)/.test(String(error.stderr??'')))throw Object.assign(Error('NOT_FOUND'),{status:404});throw Error('PRIVATE_RESEARCH_DELIVERY_PENDING');}
     }}):null;
     const report={status:result.status,code:result.code,issueNumber:issue.number,executionRoute:'INDEPENDENT_WATCHDOG',
      ...(projection?{identitySummary:projection,resultSha256:result.resultSha256,privateDelivery}:{})};
     const body='<!-- zgmini-fixed-identity-collection:'+issue.number+' -->\n'+
      'Independent Controller B — '+report.status+'\n\nIDENTITY_COLLECTION_RESULT: '+JSON.stringify(report);
     const existing=ghJson(['repos/'+REPO+'/issues/'+issue.number+'/comments?per_page=100'],run);
     if(Array.isArray(existing)&&!existing.some(x=>x.user?.id===OWNER_ID&&x.body===body))
      ghJson(['--method','POST','repos/'+REPO+'/issues/'+issue.number+'/comments','-f','body='+body],run);
     isolatedIssues.push({status:report.status,code:report.code,issueNumber:issue.number});
    }catch{isolate('UNKNOWN','IDENTITY_COLLECTION_OBSERVATION_UNVERIFIED',issue.number);}
    continue;
   }
   const grade=independentExecutionRoute(issue);
   if(!grade)continue;
   // A known pending B Receiver observation must not monopolize independent
   // A intake. Do not start a second B/C route, or consume an A during an
   // existing Controller transition. The real A guard below still rechecks.
   if(pendingMaintenance&&(grade!=='A'||transitionActive())&&issue.title!=='pc-independent-research')continue;
   if(['pc-maintenance-handoff','pc-independent-installed-recovery'].includes(issue?.title))continue; // Existing Watchdog system intake owns its journal.
   const file=path.join(receipts,'independent-job-'+issue.number+'.json');
   const bodyDigest=createHash('sha256').update(issue.body??'').digest('hex');
   let resume=false,priorReceipt=null;
   // Only known per-file defects are isolated; shared I/O and claim/write errors
   // still reach the outer fail-closed handler. Never repair or replay an old receipt.
   let st;
   try{st=fs.lstatSync(file);}catch(error){if(error?.code!=='ENOENT')throw error;fs.statSync(receipts);}
   if(st){
    if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size>16384){
     isolate('UNKNOWN','RECEIPT_PATH_UNTRUSTED',issue.number);continue;
    }
    const bytes=fs.readFileSync(file);
    let old;
    try{old=JSON.parse(bytes);}catch(error){
     if(!(error instanceof SyntaxError))throw error;
     isolate('UNKNOWN','RECEIPT_JSON_INVALID',issue.number);continue;
    }
    if(!old||old.schema!=='ZGMINI_INDEPENDENT_JOB_RECEIPT_V1'||old.issueNumber!==issue.number||old.grade!==grade){
     isolate('UNKNOWN','RECEIPT_BINDING_UNVERIFIED',issue.number);continue;
    }
    if(old.bodyDigest!==bodyDigest){
     isolate('BLOCKED','REQUEST_CHANGED_AFTER_CLAIM',issue.number);continue;
    }
    resume=old.status==='QUEUED'&&old.resumeAllowed===true;
    if(grade==='B'&&!resume)old={...old,...retainedMaintenanceDiagnostics(issue,maintenance)};
    if(grade==='A'&&!resume&&!old.operationEvidenceRef)old={...old,...retainedOperationEvidence(issue,old,control,receipts)};
    priorReceipt=old;
    if(!resume&&(!old.reportPublished||(grade==='B'&&old.publicReceiptRevision!==3)||(old.operationEvidenceRef&&!old.operationEvidenceDelivery)||(old.researchSummary?.completed&&old.researchSummary.privateDelivery?.status!=='DELIVERED')||(!old.diagnosticPublished&&publicResultCode(old.code))||(PUBLIC_OPERATING_AUDIT_CODES.has(old.code)&&old.publishedAuditCode!==old.code))&&publishIndependentJobReceipt(old,run,receipts)){
     const tmp=file+'.publish.tmp';fs.writeFileSync(tmp,JSON.stringify({...old,reportPublished:true,diagnosticPublished:true,publicReceiptRevision:3,...(PUBLIC_OPERATING_AUDIT_CODES.has(old.code)?{publishedAuditCode:old.code}:{})})+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,file);
    }
    if(!resume){
     // Opt-in only for the original two diagnostic requests; no global re-publication.
     // Failed delivery is retried from saved evidence, never from the operation.
     if(([5545,5546,6406].includes(issue.number)||JSON.parse(issue.body)?.operation==='core-status')&&old.fixedDiagnosticPublished!==true){
      try{
       if(await publishIndependentDiagnostic(issue,old,control,run,installed)){
        const current=JSON.parse(fs.readFileSync(file,'utf8'));
        const tmp=file+'.diagnostic.tmp';
        fs.writeFileSync(tmp,JSON.stringify({...current,fixedDiagnosticPublished:true})+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,file);
       }
      }catch{isolate('UNKNOWN','FIXED_DIAGNOSTIC_DELIVERY_UNVERIFIED',issue.number);}
     }
     continue;
    } // RUNNING/UNKNOWN never grant a replay, either.
   }
   const start={schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:issue.number,
    bodyDigest,grade,status:'RUNNING',at:new Date().toISOString()};
   const claimBytes=JSON.stringify(start)+'\n';
   const claimFile=resume?file+'.resume.tmp':file;
   const fd=fs.openSync(claimFile,'wx',0o600);try{fs.writeFileSync(fd,claimBytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
   if(resume)fs.renameSync(claimFile,file);
   if(fs.readFileSync(file,'utf8')!==claimBytes)throw Error('INDEPENDENT_CLAIM_READBACK_FAILED');
   let result;
   try{result=await executeIndependentJob(issue,{
    executeA:executeAPort??(async issue=>{
     if(issue.title==='pc-independent-research'){
      // Research owns neither Controller intake nor its install lease. Honor
      // explicit Watchdog stops, but do not inherit unrelated Controller locks.
      if(fs.existsSync(path.join(home,'PAUSE'))||fs.existsSync(path.join(home,'GUARDIAN_STOP.txt')))return {status:'BLOCKED',code:'CONTROLLER_TRANSITION_ACTIVE'};
      return pollIndependentResearch(issue,{receipts,
       readJson:async endpoint=>ghJson(['repos/ansqhd5774-Choi/zgmini/'+endpoint],(bin,args,options)=>run(bin,args,{...options,maxBuffer:8*1024*1024}))});
     }
     if(transitionActive())return {status:'BLOCKED',code:'CONTROLLER_TRANSITION_ACTIVE'};
     const preflight=verifyIndependentPreflight(()=>{
      const pin=verifyIndependentRuntimeManifest({installed,kind:'controller',root:control});
      verifyInstalledExecutionFiles(control,pin.manifest.controllerFiles,['controller/engine.mjs','controller/common.mjs','controller/operations.mjs','controller/worker.mjs','config/operations.json']);
      return pin;
     });
     if(!preflight.ok)return preflight.result;
     const hostPin=preflight.value,host=hostPin.manifest;
     const policy=JSON.parse(fs.readFileSync(path.join(control,'config/operations.json')));
     const request=JSON.parse(issue.body);
     if(policy.operations?.[request.operation]?.grade!=='A')return {status:'BLOCKED',code:'REGISTERED_A_OPERATION_REQUIRED'};
     if(request.operation==='employment-r6-candidate-stage-readonly'&&(request.pit0605Raw||request.pit0408Private))
      return {status:'BLOCKED',code:'A_READONLY_EFFECT_NOT_ALLOWED'};

     // A logical slot shares the existing leases; no Runner or Actions job is
     // started or impersonated. Request ledger still prevents cross-route replay.
     const seat=Array.from({length:policy.seats},(_,i)=>i+1).find(n=>!fs.existsSync(path.join(control,'leases','seat-'+n)));
     if(!seat)return {status:'QUEUED',code:'ALL_EXECUTION_SLOTS_BUSY'};
     const recheck=verifyIndependentPreflight(()=>{
      verifyInstalledExecutionFiles(control,host.controllerFiles,['controller/engine.mjs','controller/common.mjs','controller/operations.mjs','controller/worker.mjs','config/operations.json']);
      if(!hostPin.bytes.equals(verifyIndependentRuntimeManifest({installed,kind:'controller',root:control}).bytes))throw Error('INDEPENDENT_RUNTIME_MANIFEST_CHANGED');
     });
     if(!recheck.ok)return recheck.result;
     const engine=await import(pathToFileURL(path.join(control,'controller/engine.mjs')).href);
     if(engine.independentExecutionVersion!==1)return {status:'BLOCKED',code:'INDEPENDENT_ENGINE_ADAPTER_NOT_INSTALLED'};
     const {executeJob}=engine;
     const owner=JSON.parse(fs.readFileSync(path.join(home,'receiver/owner.json')));
     const independentAuthority={pid:process.pid,nonce:owner.nonce};
     const output=await executeJob(request,{root:control,host,policy,seat,runId:'90'+issue.number,attempt:1,independentAuthority});
     // Older installed observers omit W01. Read the same fixed checkpoint only
     // after the authenticated registered read succeeds; never run the Writer.
     if(request.operation==='writer-publication-evidence-readonly'&&output?.report?.status==='PASS'){
      const summary=readIndependentWriterSummary();
      if(summary)output.report.result={...output.report.result,...summary};
     }
     return attachProtectedOperatingAudit(request,output,readProtectedOperatingAudit);
    }),
    executeB:executeBPort??(async issue=>{
     const maintenancePin=verifyIndependentRuntimeManifest({installed,kind:'maintenance',root:maintenance});
     const manifest=maintenancePin.manifest;
     verifyInstalledExecutionFiles(maintenance,manifest.files,['tools/maintenance-agent.mjs','tools/maintenance-contract.mjs','tools/update.mjs','tools/maintenance-lock.mjs','tools/source-bundle-register.mjs','tools/maintenance-apply.mjs','tools/maintenance-ancestry.vbs']);
     if(!maintenancePin.bytes.equals(verifyIndependentRuntimeManifest({installed,kind:'maintenance',root:maintenance}).bytes))
      throw Error('INDEPENDENT_RUNTIME_MANIFEST_CHANGED');
     const {createMaintenanceAgent}=await import(pathToFileURL(path.join(maintenance,'tools/maintenance-agent.mjs')).href);
     const agent=createMaintenanceAgent({stateDir:maintenance,independentExecution:true,
      verifyInstalledSource:()=>verifyInstalledExecutionFiles(maintenance,manifest.files)});
     if(agent.independentExecutionSupported!==true)return {status:'BLOCKED',code:'MAINTENANCE_EXECUTION_ADAPTER_NOT_INSTALLED'};
     // The existing Receiver owns the Windows Startup-origin proof. Observe its
     // shared ledger instead of spawning the updater under a different parent.
     const request=JSON.parse(issue.body),ledger=agent.loadLedger(request.requestId);
     if(!ledger||ledger.status==='RUNNING')return {status:'QUEUED',code:'INDEPENDENT_MAINTENANCE_PENDING'};
     if(ledger.issueNumber!==issue.number||ledger.actor!==OWNER||ledger.bodyDigest!==createHash('sha256').update(issue.body).digest('hex'))
      return {status:'BLOCKED',code:'INDEPENDENT_MAINTENANCE_RECEIPT_MISMATCH'};
     return {status:ledger.result?.status??ledger.status,code:ledger.result?.code??ledger.code??'INDEPENDENT_MAINTENANCE_RECEIPT',
      maintenanceDiagnostics:projectIndependentMaintenanceDiagnostics(ledger.result)};
    })
   });}catch{result={status:'UNKNOWN',code:'INDEPENDENT_EXECUTION_OUTCOME_UNKNOWN'};}
   const terminal={...start,status:result.status,code:/^[A-Z0-9_]{1,100}$/.test(result.code??'')?result.code:'RESULT_REDACTED',
    at:new Date().toISOString(),executionRoute:'INDEPENDENT_WATCHDOG',
    ...(result.actualExecutionSha?{actualExecutionSha:result.actualExecutionSha}:{}),
    ...(result.researchSummary?{researchSummary:projectIndependentResearchReceipt(result.researchSummary)}:{}),
    ...(result.operationEvidence?{operationEvidenceRef:retainIndependentOperationEvidence(issue.number,result.operationEvidence,receipts)}:{}),
   ...(result.writerSummary?{writerSummary:result.writerSummary}:{}),
    ...(grade==='B'?{maintenanceRequestId:JSON.parse(issue.body).requestId,
     maintenanceDiagnostics:projectIndependentMaintenanceDiagnostics(result.maintenanceDiagnostics)}:{}),
    resumeAllowed:result.status==='QUEUED'&&['MAINTENANCE_INSTALL_IN_PROGRESS','ALL_EXECUTION_SLOTS_BUSY','INDEPENDENT_MAINTENANCE_PENDING','RESEARCH_RUNNING','RESEARCH_RESOURCE_WAIT'].includes(result.code)};
   // An unchanged, already delivered Receiver-wait receipt needs no repeated
   // remote comment lookup. Never reuse delivery proof for a changed outcome.
   const receiverPending=grade==='B'&&terminal.status==='QUEUED'&&
    terminal.code==='INDEPENDENT_MAINTENANCE_PENDING'&&terminal.resumeAllowed===true;
   const sameDeliveredWait=receiverPending&&resume&&priorReceipt?.status==='QUEUED'&&
    priorReceipt.code===terminal.code&&priorReceipt.reportPublished===true&&
    priorReceipt.diagnosticPublished===true;
   if(sameDeliveredWait){terminal.reportPublished=true;terminal.diagnosticPublished=true;}
   const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(terminal)+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,file);
   // Retry delivery from the durable terminal receipt, never the effect.
   if(!sameDeliveredWait&&publishIndependentJobReceipt(terminal,run,receipts)){
    const published={...terminal,reportPublished:true,diagnosticPublished:true,publicReceiptRevision:3,...(PUBLIC_OPERATING_AUDIT_CODES.has(terminal.code)?{publishedAuditCode:terminal.code}:{})},tmp=file+'.published.tmp';
    fs.writeFileSync(tmp,JSON.stringify(published)+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,file);
   }
   if(grade==='A'&&['core-status','consumption-r5-d1-api-readback-readonly'].includes(JSON.parse(issue.body)?.operation)){
    try{if(await publishIndependentDiagnostic(issue,terminal,control,run,installed)){
     const current=JSON.parse(fs.readFileSync(file,'utf8')),tmp=file+'.diagnostic.tmp';
     fs.writeFileSync(tmp,JSON.stringify({...current,fixedDiagnosticPublished:true})+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,file);
    }}catch{/* Retry publication from the original saved receipt, never execute again. */}
   }
   // This exact B outcome observes an unfinished Receiver ledger; it has
   // not started a second maintenance effect. Keep the durable QUEUED receipt
   // and its normal resume path, but allow one later independent A effect.
   // All other results, including uncertain effects/receipt failures, stop
   // the poll as before. No parallel mutation or new scheduler is introduced.
   if(terminal.status==='QUEUED'&&['RESEARCH_RUNNING','RESEARCH_RESOURCE_WAIT'].includes(terminal.code)){isolatedIssues.push({status:terminal.status,code:terminal.code,issueNumber:issue.number});continue;}
   if(receiverPending&&!transitionActive()){
    pendingMaintenance=terminal;
    continue;
   }
   return withIsolated({...terminal});
  }
  if(pendingMaintenance)return withIsolated({...pendingMaintenance});
  return isolatedIssues.length?withIsolated(isolatedIssues[0]):{status:'IDLE',code:'NO_NEW_INDEPENDENT_REQUEST'};
 }catch{return {status:'UNKNOWN',code:'INDEPENDENT_CONTROLLER_POLL_FAILED'};}
}
