// Verifies the exact one-time 16-module refresh result and publishes one sanitized receipt.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {independentCasFiles} from './independent-cas-bundle-verifier.mjs';
import {installSourceFiles,validateInstallApproval,validateRefreshApplyEvent,activationReady} from './independent-cas-install.mjs';
import {readTrustedReceiptAclDigest} from './independent-cas-watchdog-runtime.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control',OWNER_ID=327938088;
const home='E:/ZGmini/automation/pc-watchdog',control='E:/ZGmini/automation/pc-control';
const gh='C:/Program Files/GitHub CLI/gh.exe';
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const fail=c=>{throw Object.assign(Error(c),{code:c});};
function directFile(p){
 const st=fs.lstatSync(p);
 if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)fail('REFRESH_APPLY_FILE_UNTRUSTED');
 return fs.readFileSync(p);
}
function ghJson(args){
 const raw=execFileSync(gh,['api',...args],{encoding:'utf8',windowsHide:true,
  timeout:30000,maxBuffer:2*1024*1024,env:{...process.env,GH_TOKEN:process.env.GITHUB_TOKEN}});
 if(typeof raw!=='string'||Buffer.byteLength(raw)>2*1024*1024)fail('REFRESH_APPLY_GITHUB_RESPONSE_INVALID');
 return JSON.parse(raw);
}
function verifySource(approval,repoRoot){
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:repoRoot,encoding:'utf8',windowsHide:true,timeout:15000}).trim();
 if(!/^[a-f0-9]{40}$/.test(head))fail('REFRESH_APPLY_CHECKOUT_INVALID');
 try{execFileSync('git',['merge-base','--is-ancestor',approval.sourceSha,'HEAD'],{cwd:repoRoot,windowsHide:true,timeout:15000});}
 catch{fail('REFRESH_APPLY_APPROVED_SOURCE_NOT_ANCESTOR');}
 if(Object.keys(approval.files).length!==installSourceFiles.length)fail('REFRESH_APPLY_SOURCE_FILE_SET_INVALID');
 for(const rel of installSourceFiles){
  const bytes=execFileSync('git',['show',approval.sourceSha+':'+rel],{cwd:repoRoot,windowsHide:true,timeout:30000,maxBuffer:8*1024*1024});
  if(hash(bytes)!==approval.files[rel])fail('REFRESH_APPLY_SOURCE_FILE_HASH_MISMATCH');
 }
 return head;
}
function parseReceiptComment(body,marker){
 if(typeof body!=='string'||!body.includes(marker))return null;
 const m=body.match(/```json\n([\s\S]*?)\n```/);
 if(!m)return null;
 try{return JSON.parse(m[1]);}catch{return null;}
}
function verifyPreflight(request,approval){
 const issue=ghJson(['repos/'+REPO+'/issues/'+request.preflightIssueNumber]);
 if(issue?.title!=='pc-independent-cas-refresh-preimage'||issue?.state!=='open'||
  issue?.user?.id!==OWNER_ID||!Array.isArray(issue.labels)||!issue.labels.some(x=>x?.name==='pc-maintenance'))
  fail('REFRESH_APPLY_PREFLIGHT_ISSUE_INVALID');
 const pages=ghJson(['--paginate','--slurp','repos/'+REPO+'/issues/'+request.preflightIssueNumber+'/comments?per_page=100']);
 if(!Array.isArray(pages)||pages.length>10||!pages.every(Array.isArray))fail('REFRESH_APPLY_PREFLIGHT_COMMENTS_INVALID');
 const marker='<!-- independent-cas-refresh-preflight:'+request.preflightRequestId+' -->';
 const matches=pages.flat().filter(c=>c?.user?.id===41898282&&c?.user?.login==='github-actions[bot]'&&typeof c.body==='string'&&c.body.includes(marker));
 if(matches.length!==1)fail('REFRESH_APPLY_PREFLIGHT_RECEIPT_NOT_UNIQUE');
 const p=parseReceiptComment(matches[0].body,marker);
 if(!p||p.status!=='PASS'||p.mode!=='UPGRADE_16_TO_16_WRITER_A'||
  p.issueNumber!==request.preflightIssueNumber||p.requestId!==request.preflightRequestId||
  p.sourceSha!==request.preflightSourceSha||p.sourceSha!==approval.sourceSha||
  p.preimageManifestSha256!==approval.preimageManifestSha256||
  p.preimageSourceSha256!==approval.preimageSourceSha256||
  p.preimageBundleManifestSha256!==approval.preimageBundleManifestSha256||
  p.receiptPathAclSha256!==approval.receiptPathAclSha256||
  JSON.stringify(p.preimageBundleFiles)!==JSON.stringify(approval.preimageBundleFiles)||
  JSON.stringify(p.sourceFileHashes)!==JSON.stringify(approval.files)||
  p.installedModuleCount!==16||p.aclWrites!==0||p.installationAuthorized!==false)
  fail('REFRESH_APPLY_PREFLIGHT_APPROVAL_BINDING_MISMATCH');
 return p;
}
function verifyBackup(backup,approval){
 const source=directFile(path.join(backup,'runner-watchdog.mjs'));
 const manifest=directFile(path.join(backup,'INSTALL.json'));
 if(hash(source)!==approval.preimageSourceSha256||hash(manifest)!==approval.preimageManifestSha256)
  fail('REFRESH_APPLY_WATCHDOG_BACKUP_MISMATCH');
 const snapshot=read(path.join(backup,'SNAPSHOT.json'));
 if(snapshot?.approval?.requestId!==approval.requestId||
  snapshot.approval?.preflightRequestId!==approval.preflightRequestId||
  snapshot.approval?.preimageBundleManifestSha256!==approval.preimageBundleManifestSha256)
  fail('REFRESH_APPLY_SNAPSHOT_MISMATCH');
 for(const rel of independentCasFiles){
  const bytes=directFile(path.join(backup,'bundle',rel));
  if(hash(bytes)!==approval.preimageBundleFiles[rel])fail('REFRESH_APPLY_MODULE_BACKUP_MISMATCH');
 }
 return true;
}
function verifyInstalled(approval){
 for(const rel of independentCasFiles){
  const bytes=directFile(path.join(control,rel));
  if(hash(bytes)!==approval.files[rel])fail('REFRESH_APPLY_MODULE_POSTCHECK_MISMATCH');
 }
 const watchdog=directFile(path.join(home,'runner-watchdog.mjs'));
 if(hash(watchdog)!==approval.files['tools/runner-watchdog.mjs'])fail('REFRESH_APPLY_WATCHDOG_POSTCHECK_MISMATCH');
 const installed=read(path.join(home,'INSTALL.json'));
 if(installed?.sha256!==approval.files['tools/runner-watchdog.mjs']||
  installed?.approvedTargetSourceSha!==approval.sourceSha||
  installed?.independentCasPolicy?.scope!=='INDEPENDENT_CAS_READONLY_V1'||
  installed.independentCasPolicy.bundleManifestSha256!==approvalBundleSha(approval)||
  installed.independentCasPolicy.receiptPathAclSha256!==approval.receiptPathAclSha256)
  fail('REFRESH_APPLY_INSTALL_MANIFEST_POSTCHECK_MISMATCH');
 const acl=readTrustedReceiptAclDigest();
 if(acl?.status!=='OBSERVED'||acl.sha256!==approval.receiptPathAclSha256)
  fail('REFRESH_APPLY_ACL_POSTCHECK_MISMATCH');
 const status=read(path.join(home,'STATUS.json')),owner=read(path.join(home,'receiver','owner.json'));
 if(!activationReady(status,owner.pid,false, pid=>{try{process.kill(pid,0);return true;}catch(e){return e.code==='ESRCH'?false:null;}}))
  fail('REFRESH_APPLY_GUARDIAN_HEALTH_POSTCHECK_MISMATCH');
 return true;
}
function approvalBundleSha(approval){
 const bundle={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',
  files:independentCasFiles.map(path=>({path,sha256:approval.files[path]}))};
 return hash(Buffer.from(JSON.stringify(bundle)));
}
function oneLine(x){return typeof x==='string'&&/^[A-Z0-9_]{2,100}$/.test(x)?x:'REFRESH_APPLY_UNCLASSIFIED';}
async function main(){
 if(!process.env.GITHUB_TOKEN||!process.env.GITHUB_EVENT_PATH||!process.env.RUNNER_TEMP)fail('REFRESH_APPLY_REPORT_ENV_INVALID');
 const event=read(process.env.GITHUB_EVENT_PATH),context=validateRefreshApplyEvent({event,env:process.env});
 if(!context)fail('REFRESH_APPLY_REPORT_EVENT_DENIED');
 const repoRoot=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
 const approvalPath=path.join(repoRoot,'approvals/independent-cas-activations',context.requestId+'.json');
 const approvalBytes=directFile(approvalPath),approval=validateInstallApproval(JSON.parse(approvalBytes));
 if(hash(approvalBytes)!==context.approvalManifestSha256||approval.requestId!==context.requestId||
  approval.mode!=='UPGRADE_16_TO_16_WRITER_A'||approval.preflightIssueNumber!==context.preflightIssueNumber||
  approval.preflightRequestId!==context.preflightRequestId||approval.preflightSourceSha!==context.preflightSourceSha)
  fail('REFRESH_APPLY_APPROVAL_BYTES_OR_BINDING_INVALID');
 const head=verifySource(approval,repoRoot);
 verifyPreflight(context,approval);
 const journalPath=path.join(home,'independent-cas-install-'+context.requestId+'.json');
 const backup=path.join(home,'backups','independent-cas-'+context.requestId);
 let record=null,stdout=null;
 try{record=read(journalPath);}catch(e){if(e?.code!=='ENOENT')fail('REFRESH_APPLY_JOURNAL_UNREADABLE');}
 const outputPath=path.join(process.env.RUNNER_TEMP,'independent-cas-refresh-apply.json');
 try{stdout=read(outputPath);}catch(e){if(e?.code!=='ENOENT')fail('REFRESH_APPLY_RUNNER_OUTPUT_UNREADABLE');}
 let status='STATE_UNKNOWN',code='REFRESH_APPLY_OUTCOME_UNVERIFIED',stage=record?.stage??'UNVERIFIED';
 let backupVerified=false,postcheckVerified=false;
 if(record){
  if(record.schema!=='ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1'||record.requestId!==context.requestId||
   record.sourceSha!==approval.sourceSha||!['PASS','ROLLED_BACK','STATE_UNKNOWN'].includes(record.status))
   fail('REFRESH_APPLY_JOURNAL_IDENTITY_INVALID');
  status=record.status;code=oneLine(record.code);stage=oneLine(record.stage);
  backupVerified=verifyBackup(backup,approval);
  if(record.status==='PASS'){
   if(record.code!=='INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED'||record.stage!=='HEALTHY_AFTER_RELEASE')
    fail('REFRESH_APPLY_PASS_TERMINAL_CONTRACT_INVALID');
   postcheckVerified=verifyInstalled(approval);
   status='PASS';code=record.code;
  }else if(record.status==='ROLLED_BACK'){
   const installBytes=directFile(path.join(home,'INSTALL.json')),watchdogBytes=directFile(path.join(home,'runner-watchdog.mjs'));
   if(hash(installBytes)!==approval.preimageManifestSha256||hash(watchdogBytes)!==approval.preimageSourceSha256)
    fail('REFRESH_APPLY_ROLLBACK_WATCHDOG_MISMATCH');
   for(const rel of independentCasFiles)
    if(hash(directFile(path.join(control,rel)))!==approval.preimageBundleFiles[rel])
     fail('REFRESH_APPLY_ROLLBACK_MODULE_MISMATCH');
   postcheckVerified=true;
  }
 }else if(stdout?.status==='BLOCKED'&&/^[A-Z][A-Z0-9_]{2,100}$/.test(stdout.code??'')){
  status='BLOCKED';code=stdout.code;stage='PRE_CLAIM_BLOCKED';
 }else{
  status='STATE_UNKNOWN';code='REFRESH_APPLY_JOURNAL_MISSING_OR_UNCERTAIN';stage='OUTCOME_UNCERTAIN';
 }
 const marker='<!-- independent-cas-refresh-apply:'+context.requestId+' -->';
 const pages=ghJson(['--paginate','--slurp','repos/'+REPO+'/issues/'+context.issueNumber+'/comments?per_page=100']);
 if(!Array.isArray(pages)||pages.length>10||!pages.every(Array.isArray))fail('REFRESH_APPLY_COMMENT_INVENTORY_INVALID');
 if(pages.flat().some(c=>c?.user?.id===41898282&&c?.user?.login==='github-actions[bot]'&&typeof c.body==='string'&&c.body.includes(marker))){
  console.log(JSON.stringify({status:'EXISTING',requestId:context.requestId}));return;
 }
 const safe={
  schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_APPLY_RECEIPT_V1',
  requestId:context.requestId,issueNumber:context.issueNumber,
  preflightIssueNumber:context.preflightIssueNumber,preflightRequestId:context.preflightRequestId,
  sourceSha:approval.sourceSha,observedCheckoutHead:head,status,code,stage,
  installedModuleCount:status==='PASS'?16:0,backupModuleCount:backupVerified?16:0,
  backupVerified,postcheckVerified,guardianRotations:status==='PASS'?1:0,
  receiptPathAclVerified:status==='PASS',executionAuthorized:false
 };
 const fence=String.fromCharCode(96).repeat(3);
  const body=[marker,'Independent 16-module Watchdog refresh — single approved effect',fence+'json',
   JSON.stringify(safe,null,2),fence].join(String.fromCharCode(10));
 ghJson(['repos/'+REPO+'/issues/'+context.issueNumber+'/comments','--method','POST','-f','body='+body]);
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
  '### Independent 16-module refresh result: '+status+'\n\n'+JSON.stringify(safe,null,2)+'\n');
 console.log(JSON.stringify({status:'RECEIPT_POSTED',requestId:context.requestId,result:status}));
}
main().catch(e=>{console.log(JSON.stringify({status:'STATE_UNKNOWN',code:oneLine(e?.code??e?.message),executionAuthorized:false}));process.exitCode=1;});
