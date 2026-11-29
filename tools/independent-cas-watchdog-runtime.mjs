import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {processIndependentCasReadOnly} from './independent-cas-readonly-dispatch.mjs';
import {observeLocalCas} from './independent-cas-local-observation.mjs';
import {verifyIndependentCasBundle} from './independent-cas-bundle-verifier.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control',REPO_ID=1442936296;
const OWNER='ansqhd5774-Choi',OWNER_ID=327938088;
const TITLE='pc-independent-cas-readonly';
const POLICY_SCHEMA='ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1';
const control='E:/ZGmini/automation/pc-control';
const maintenance='E:/ZGmini/automation/pc-maintenance';
const home='E:/ZGmini/automation/pc-watchdog';
const gh='C:/Program Files/GitHub CLI/gh.exe';
const safe=(status,code)=>({status,code,executionAuthorized:false});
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
  const issues=ghJson(['repos/'+REPO+'/issues?state=open&per_page=100'],run);
  if(!Array.isArray(issues)||issues.length>=100)
   return {status:'BLOCKED',code:'GITHUB_ISSUE_INVENTORY_INCOMPLETE',executionAuthorized:false};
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
function trustedReceiptDirectory(){
 // The watchdog home is created and self-verified before polling. Validate
 // every existing component before creating the receipt leaf; recursive mkdir
 // could otherwise follow an attacker-planted parent symlink.
 for(let current=path.resolve(home);;current=path.dirname(current)){
  const st=fs.lstatSync(current);
  if(!st.isDirectory()||st.isSymbolicLink())throw Error('RECEIPT_DIRECTORY_UNTRUSTED');
  if(path.dirname(current)===current)break;
 }
 const dir=path.join(home,'independent-cas-receipts');
 try{fs.mkdirSync(dir);}catch(error){if(error?.code!=='EEXIST')throw error;}
 const st=fs.lstatSync(dir);
 if(!st.isDirectory()||st.isSymbolicLink())throw Error('RECEIPT_DIRECTORY_UNTRUSTED');
 return dir;
}
export async function pollIndependentCasReadOnly({installed,isAlive,run=execFileSync,observe=observeLocalCas}={}){
 try{
  const policy=installed?.independentCasPolicy;
  if(installed?.scope!=='INDEPENDENT_CAS_READONLY_V1'||!policy||
     policy.schema!==POLICY_SCHEMA||policy.enabled!==true||
     policy.repository!==REPO||policy.repositoryId!==REPO_ID||
     policy.ownerId!==OWNER_ID||!policy.bundleManifest||
     !/^[a-f0-9]{64}$/.test(policy.bundleManifestSha256??''))
   return safe('IDLE','INDEPENDENT_CAS_NOT_INSTALLED');
  if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)
   return safe('BLOCKED','NOT_WATCHDOG_HOST');
  if(fs.existsSync(path.join(home,'PAUSE'))||fs.existsSync(path.join(control,'DRAIN'))||
     fs.existsSync(path.join(maintenance,'leases/controller-install')))
   return safe('BLOCKED','CONTROLLER_TRANSITION_ACTIVE');
  const bundle=verifyIndependentCasBundle({root:control,manifest:policy.bundleManifest,
   expectedManifestSha256:policy.bundleManifestSha256});
  if(bundle.status!=='PASS')return safe('BLOCKED',bundle.code);
  const admission=readAuthenticatedIndependentCasRequest({run});
  if(admission.status!=='ADMITTED')return admission;
  const receiptDirectory=trustedReceiptDirectory();
  const result=await processIndependentCasReadOnly({
   ...admission,receiptDirectory,at:new Date().toISOString(),
   observe:({request,identity})=>observe({request,identity,root:maintenance,
    startup:path.join(process.env.APPDATA??'', 'Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive})
  });
  return {...result,executionAuthorized:false};
 }catch{return safe('UNKNOWN','INDEPENDENT_CAS_RUNTIME_UNAVAILABLE');}
}
