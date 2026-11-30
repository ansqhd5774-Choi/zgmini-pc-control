import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {processIndependentCasReadOnly} from './independent-cas-readonly-dispatch.mjs';
import {observeLocalCas} from './independent-cas-local-observation.mjs';
import {observeIndependentControllerB} from './independent-controller-b-observation.mjs';
import {observeIndependentWriter,formatWriterReceipt,observeIndependentWriterBundleRefresh,formatWriterBundleRefreshReceipt,validWriterBundleRefreshObservation} from './independent-cas-writer-observation.mjs';
import {verifyIndependentCasBundle,independentCasFiles} from './independent-cas-bundle-verifier.mjs';
import {inspectInstalledBytes} from './independent-cas-installed-bytes.mjs';
import {planIndependentRecovery} from './independent-cas-contract.mjs';
import {recordIndependentIncident} from './independent-cas-receipt-store.mjs';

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
export function readAuthenticatedIndependentCasRequest({run=execFileSync}={}){
 try{
  const viewer=ghJson(['user'],run);
  const repo=ghJson(['repos/'+REPO],run);
  if(viewer?.id!==OWNER_ID||viewer?.login!==OWNER||
     repo?.id!==REPO_ID||repo?.full_name!==REPO||repo?.owner?.id!==OWNER_ID||repo?.private!==false)
   return {status:'BLOCKED',code:'GITHUB_READER_IDENTITY_MISMATCH',executionAuthorized:false};
  const pages=ghJson(['--paginate','--slurp','repos/'+REPO+'/issues?state=open&per_page=100'],run);
  if(!Array.isArray(pages)||!pages.every(page=>Array.isArray(page))||pages.length>10)
   return {status:'BLOCKED',code:'GITHUB_ISSUE_INVENTORY_INCOMPLETE',executionAuthorized:false};
  const issues=pages.flat();
  if(issues.length>1000)return {status:'BLOCKED',code:'GITHUB_ISSUE_INVENTORY_INCOMPLETE',executionAuthorized:false};
  const matches=issues.filter(x=>x?.title===TITLE&&!x.pull_request);
  if(matches.length===0)return {status:'IDLE',code:'NO_REQUEST',executionAuthorized:false};
  if(matches.length!==1)return {status:'BLOCKED',code:'MULTIPLE_REQUESTS',executionAuthorized:false};
  const issue=matches[0];
  if(issue?.user?.id!==OWNER_ID||issue?.user?.login!==OWNER||issue?.state!=='open'||
     !Number.isSafeInteger(issue.number)||typeof issue.body!=='string')
   return {status:'BLOCKED',code:'GITHUB_ISSUE_IDENTITY_MISMATCH',executionAuthorized:false};
  return {status:'ADMITTED',repository:{id:repo.id,full_name:repo.full_name,private:repo.private},
   issues:[issue],readerVerified:true,executionAuthorized:false};
 }catch{return {status:'UNKNOWN',code:'GITHUB_READER_UNAVAILABLE',executionAuthorized:false};}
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
export async function observeWriterWithCas({request,identity,observeCas,observeWriter=observeIndependentWriter}={}){
 const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_PREIMAGE_PRE_CAS_UNVERIFIED');
 const result=await observeWriter();
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_PREIMAGE_POST_CAS_UNVERIFIED');
 return result;
}
export function publishIndependentWriterReceipt(result,{run=execFileSync}={}){
 const receipt=result?.receipt;
 const body=validWriterBundleRefreshObservation(receipt?.observation)?formatWriterBundleRefreshReceipt(receipt):formatWriterReceipt(receipt);
 if(!body)return 'NOT_APPLICABLE';
 try{
  const endpoint='repos/'+REPO+'/issues/'+receipt.issueNumber+'/comments';
  const pages=ghJson(['--paginate','--slurp',endpoint+'?per_page=100'],run);
  if(!Array.isArray(pages)||pages.length>10||!pages.every(Array.isArray))return 'UNVERIFIED';
  const marker=validWriterBundleRefreshObservation(receipt.observation)?'<!-- zgmini-independent-writer-refresh:'+receipt.requestId+' -->':'<!-- zgmini-independent-writer:'+receipt.requestId+' -->';
  if(pages.flat().some(c=>c?.user?.id===OWNER_ID&&typeof c.body==='string'&&c.body.includes(marker)))return 'EXISTING';
  const sent=ghJson([endpoint,'--method','POST','-f','body='+body],run);
  return Number.isSafeInteger(sent?.id)&&sent.id>0?'POSTED':'UNVERIFIED';
 }catch{return 'UNVERIFIED';}
}
export async function observeWriterBundleRefreshWithCas({request,identity,policy,readAcl,observeCas,observeBundle=observeIndependentWriterBundleRefresh}={}){
 const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_BUNDLE_REFRESH_PRE_CAS_UNVERIFIED');
 const result=await observeBundle({root:control,policy,readAcl});
 if((await observeCas(input))?.status!=='PASS')return safe('UNKNOWN','WRITER_BUNDLE_REFRESH_POST_CAS_UNVERIFIED');
 return result;
}
export async function pollIndependentCasReadOnly({installed,isAlive,run=execFileSync,observe=observeLocalCas,io=fs,readAcl=readTrustedReceiptAclDigest}={}){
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
  const admission=readAuthenticatedIndependentCasRequest({run});
  if(admission.status!=='ADMITTED')return admission;
  const result=await processIndependentCasReadOnly({
   ...admission,receiptDirectory,trustedRoot:'E:/ZGmini',verifyTrustedPath,at:new Date().toISOString(),
   observe:({request,identity})=>request.operation==='writer-install-preimage-readonly'
    ? observeWriterWithCas({request,identity,observeCas:({request,identity})=>observe({request,identity,root:maintenance,
      startup:path.join(process.env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive})})
    : request.operation==='writer-bundle-refresh-preimage-readonly'
    ? observeWriterBundleRefreshWithCas({request,identity,policy,readAcl:()=>readAcl({run}),
      observeCas:({request,identity})=>observe({request,identity,root:maintenance,
       startup:path.join(process.env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive})})
    : request.operation==='controller-b-policy-readonly'
    ? (()=>{const b=observeIndependentControllerB({root:maintenance,expectedManifestSha256:request.expectedManifestSha256,io});
      return {status:b.status==='OBSERVED'?'PASS':'UNKNOWN',code:b.status==='OBSERVED'?'CONTROLLER_B_POLICY_BYTES_OBSERVED':b.code,executionAuthorized:false,observation:b};})()
    : observe({request,identity,root:maintenance,
    startup:path.join(process.env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive})
  });
  const issue=admission.issues[0],request=JSON.parse(issue.body);
  const installedBytes=inspectInstalledBytes({root:maintenance,startup:path.join(process.env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),io});
  const recoveryPlan=planIndependentRecovery({request,identity:{ownerVerified:true,repositoryVerified:true},issueNumber:issue.number,result,observedManifestSha256:installedBytes.manifestSha256});
  const incident=verifyTrustedPath()?recordIndependentIncident({plan:recoveryPlan,directory:receiptDirectory,trustedRoot:'E:/ZGmini',io}):{status:'UNVERIFIED'};
  return {...result,recoveryPlan,incident,executionAuthorized:false};
 }catch{return safe('UNKNOWN','INDEPENDENT_CAS_RUNTIME_UNAVAILABLE');}
}
