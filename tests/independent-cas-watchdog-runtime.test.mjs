import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readAuthenticatedIndependentCasRequest,readTrustedReceiptAclDigest, trustedReceiptDirectory,pollIndependentCasReadOnly,resolveStandingPolicyCandidateEvidence,validateStandingPolicyCandidateCi,buildStandingPolicyInstallApproval,evaluateStandingPolicyInstallTransition,candidatePreflightRequestId,createStandingPolicyActivationSnapshot,persistStandingPolicyInstallApproval,readAuthenticatedStandingPolicyActivationEvidence,observeStandingPolicyInstallTransition} from '../tools/independent-cas-watchdog-runtime.mjs';
import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
const viewer={id:327938088,login:'ansqhd5774-Choi'};
const repo={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:{id:327938088}};
function fake(values){let i=0;return (_bin,args)=>JSON.stringify(values[i++]);}
test('authenticated owner and public repository with no request is idle',()=>{
 const run=fake([viewer,repo,[[]]]);assert.equal(readAuthenticatedIndependentCasRequest({run}).status,'IDLE');
});
test('wrong authenticated viewer is blocked',()=>{
 const run=fake([{id:2,login:'other'},repo,[]]);assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'GITHUB_READER_IDENTITY_MISMATCH');
});
test('wrong repository identity is blocked',()=>{
 const run=fake([viewer,{...repo,id:99},[]]);assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'GITHUB_READER_IDENTITY_MISMATCH');
});
test('multiple open requests are blocked',()=>{
 const issue={number:4,title:'pc-independent-cas-readonly',state:'open',user:viewer,body:'{}'};
 const run=fake([viewer,repo,[[issue,{...issue,number:5}]]]);
 assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'MULTIPLE_REQUESTS');
});
test('issue by a non-owner is blocked',()=>{
 const issue={number:4,title:'pc-independent-cas-readonly',state:'open',user:{id:2,login:'other'},body:'{}'};
 const run=fake([viewer,repo,[[issue]]]);
 assert.equal(readAuthenticatedIndependentCasRequest({run}).code,'GITHUB_ISSUE_IDENTITY_MISMATCH');
});

test('valid owner-authored request is admitted only after authenticated reads',()=>{
 const body=JSON.stringify({schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)});
 const issue={number:41,title:'pc-independent-cas-readonly',state:'open',user:viewer,body};
 const result=readAuthenticatedIndependentCasRequest({run:fake([viewer,repo,[[issue]]])});
 assert.equal(result.status,'ADMITTED');assert.equal(result.readerVerified,true);
 assert.equal(result.repository.id,1442936296);
});
test('complete paginated issue inventory is accepted',()=>{
 const issues=Array.from({length:100},(_,i)=>({number:i+1,title:'ordinary',state:'open',user:viewer,body:''}));
 const result=readAuthenticatedIndependentCasRequest({run:fake([viewer,repo,[issues,[]]])});
 assert.equal(result.status,'IDLE');
});
test('unbounded issue inventory fails closed',()=>{
 const pages=Array.from({length:11},()=>[]);
 const result=readAuthenticatedIndependentCasRequest({run:fake([viewer,repo,pages])});
 assert.equal(result.code,'GITHUB_ISSUE_INVENTORY_INCOMPLETE');
});

test('runtime remains inert without an installed policy',async()=>{
 const result=await pollIndependentCasReadOnly({installed:{scope:'RUNNER_RECOVERY_ONLY'}});
 assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');
 assert.equal(result.executionAuthorized,false);
});
test('runtime rejects an incomplete installed policy',async()=>{
 const result=await pollIndependentCasReadOnly({installed:{scope:'INDEPENDENT_CAS_READONLY_V1',independentCasPolicy:{enabled:true}}});
 assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');
});

test('nested install policy is required and top-level scope cannot activate runtime',async()=>{
 const result=await pollIndependentCasReadOnly({installed:{
  scope:'INDEPENDENT_CAS_READONLY_V1',
  independentCasPolicy:{enabled:true}
 }});
 assert.equal(result.status,'IDLE');
 assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');
 assert.equal(result.executionAuthorized,false);
});

const validInstalled=policy=>({scope:'RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1',sha256:'a'.repeat(64),startupSha256:'b'.repeat(64),priorStartupSha256:'c'.repeat(64),approvedTargetSourceSha:'d'.repeat(40),standby:{mode:'ACTIVE_1_STANDBY_2',approved:true},independentCasPolicy:policy});
const validPolicy=()=>{const bundleManifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:independentCasFiles.map(path=>({path,sha256:'b'.repeat(64)}))};return {schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,ownerId:327938088,bundleManifest,bundleManifestSha256:createHash('sha256').update(Buffer.from(JSON.stringify(bundleManifest))).digest('hex'),receiptPathAclSha256:'c'.repeat(64)}};
test('exact nested policy on the real Watchdog INSTALL shape remains blocked in Actions',async()=>{const prior=process.env.GITHUB_ACTIONS;try{process.env.GITHUB_ACTIONS='true';const result=await pollIndependentCasReadOnly({installed:validInstalled(validPolicy())});assert.equal(result.status,'BLOCKED');assert.equal(result.code,'NOT_WATCHDOG_HOST');assert.equal(result.executionAuthorized,false);}finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}});
test('maintenance manifest schema is not accepted as the Watchdog INSTALL file',async()=>{const result=await pollIndependentCasReadOnly({installed:{...validInstalled(validPolicy()),schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',scope:'RUNNER_RECOVERY_ONLY'}});assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');});
test('unknown installed policy fields cannot activate independent CAS',async()=>{const policy={...validPolicy(),allowExecution:true};const result=await pollIndependentCasReadOnly({installed:validInstalled(policy)});assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');});
test('wrong owner or repository pin cannot activate independent CAS',async()=>{for(const patch of [{ownerId:1},{repositoryId:1},{repository:'other/repo'},{scope:'WRITE'},{enabled:false}]){const result=await pollIndependentCasReadOnly({installed:validInstalled({...validPolicy(),...patch})});assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');}});

test('installed CAS bundle must have the exact ordered nine-file schema and matching manifest digest',async()=>{
 const base=validPolicy();
 for(const mutate of [
  p=>p.bundleManifest.extra=true,
  p=>p.bundleManifest.files.pop(),
  p=>p.bundleManifest.files.reverse(),
  p=>p.bundleManifest.files[0].extra=true,
  p=>p.bundleManifest.files[0].sha256='c'.repeat(64),
  p=>p.bundleManifest.files[0].path='../escape.mjs'
 ]){const policy=structuredClone(base);mutate(policy);const result=await pollIndependentCasReadOnly({installed:{schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',independentCasPolicy:policy}});assert.equal(result.status,'IDLE');assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');assert.equal(result.executionAuthorized,false);}
});

test('watchdog verifies the pinned CAS bundle before dynamically loading CAS modules',()=>{
 const source=fs.readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');
 assert.equal(source.includes("import {pollIndependentCasReadOnly} from './independent-cas-watchdog-runtime.mjs';"),false);
 const scope=source.indexOf("installed.independentCasPolicy?.scope!=='INDEPENDENT_CAS_READONLY_V1'");
 const gate=source.indexOf('verifyIndependentCasBundleBeforeImport(policy)');
 const load=source.indexOf("await import(pathToFileURL(path.join(control,'tools/independent-cas-watchdog-runtime.mjs')).href)");
 assert.ok(scope>=0&&gate>scope&&load>gate);
});

const aclPaths=['E:/ZGmini','E:/ZGmini/automation','E:/ZGmini/automation/pc-watchdog','E:/ZGmini/automation/pc-watchdog/independent-cas-receipts'];
const aclRows=()=>aclPaths.map(path=>({path,sddl:'O:S-1-5-18G:S-1-5-18D:P(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)'}));
test('receipt ACL digest reads the complete fixed chain without writing',()=>{
 let called;
 const rows=aclRows();
 const result=readTrustedReceiptAclDigest({run:(exe,args,options)=>{
  called={exe,args,options};return JSON.stringify(rows);
 }});
 assert.equal(result.status,'OBSERVED');
 assert.match(result.sha256,/^[a-f0-9]{64}$/);
 assert.equal(called.exe,'C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe');
 assert.ok(called.args.includes('-NonInteractive'));
 assert.equal(called.options.windowsHide,true);
 assert.equal(called.options.timeout,10000);
 assert.match(called.args[3],/Get-Acl/);
 assert.match(called.args[3],/ReparsePoint/);
});
test('receipt ACL digest rejects missing path components and reparse paths',()=>{
 const short=aclRows().slice(0,3);
 assert.equal(readTrustedReceiptAclDigest({run:()=>JSON.stringify(short)}).status,'UNKNOWN');
 const alias=aclRows();alias[2].sddl='O:S-1-5-18';
 assert.equal(readTrustedReceiptAclDigest({run:()=>JSON.stringify(alias)}).status,'UNKNOWN');
});
test('receipt ACL digest fails closed when PowerShell or ACL read is unavailable',()=>{
 assert.equal(readTrustedReceiptAclDigest({run:()=>{throw Error('denied')}}).code,'RECEIPT_ACL_READ_UNAVAILABLE');
 assert.equal(readTrustedReceiptAclDigest({run:()=> 'not-json'}).status,'UNKNOWN');
});
test('installed CAS policy requires explicit trusted receipt ACL digest pin',async()=>{
 const policy=validPolicy();delete policy.receiptPathAclSha256;
 const result=await pollIndependentCasReadOnly({installed:validInstalled(policy)});
 assert.equal(result.code,'INDEPENDENT_CAS_NOT_INSTALLED');
});
test('receipt ACL pin mismatch blocks before any receipt path access',()=>{
 let pathReads=0;
 assert.throws(()=>trustedReceiptDirectory(validPolicy(),{
  readAcl:()=>({status:'OBSERVED',sha256:'d'.repeat(64)}),
  io:{lstatSync(){pathReads++;return {isDirectory:()=>true,isSymbolicLink:()=>false}}}
 }),/RECEIPT_ACL_PIN_MISMATCH/);
 assert.equal(pathReads,0);
});
test('receipt directory requires every existing component and never creates them',()=>{
 const policy=validPolicy();let reads=0;
 const directory=trustedReceiptDirectory(policy,{
  readAcl:()=>({status:'OBSERVED',sha256:policy.receiptPathAclSha256}),
  io:{lstatSync(){reads++;return {isDirectory:()=>true,isSymbolicLink:()=>false}}}
 });
 assert.equal(directory,'E:/ZGmini/automation/pc-watchdog/independent-cas-receipts');
 assert.equal(reads,4);
});
test('receipt directory rejects a reparse ancestor even with a matching ACL pin',()=>{
 const policy=validPolicy();let reads=0;
 assert.throws(()=>trustedReceiptDirectory(policy,{
  readAcl:()=>({status:'OBSERVED',sha256:policy.receiptPathAclSha256}),
  io:{lstatSync(){reads++;return {isDirectory:()=>true,isSymbolicLink:()=>reads===3}}}
 }),/RECEIPT_DIRECTORY_UNTRUSTED/);
 assert.equal(reads,3);
});
test('receipt directory is not implicitly created by the Watchdog runtime',()=>{
 const source=fs.readFileSync(new URL('../tools/independent-cas-watchdog-runtime.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/ensureTrustedIndependentCasDirectory|mkdirSync/);
 assert.match(source,/RECEIPT_ACL_PIN_MISMATCH/);
});


import {evaluateCandidatePreflight} from '../tools/independent-cas-candidate-preflight.mjs';
import {standingPolicyDigest,requiredCandidateWorkflows,candidateSchema,candidateRepository,candidateRepositoryId} from '../tools/independent-cas-candidate.mjs';
import {standingPolicyTemplate} from '../tools/independent-cas-standing-policy.mjs';
import {installSourceFiles,validateInstallApproval} from '../tools/independent-cas-install.mjs';
import {validateRemoteRefreshBinding} from '../tools/independent-cas-remote-refresh-contract.mjs';

const bridgeNow=Date.parse('2026-12-01T01:00:00.000Z');
const bridgeSha='a'.repeat(40),bridgeHash='b'.repeat(64),bridgePolicyDigest=standingPolicyDigest();
const bridgeCandidateId=createHash('sha256').update(String(candidateRepositoryId)+':'+bridgeSha+':'+bridgePolicyDigest).digest('hex');
const bridgeCandidatePaths=[independentCasFiles[0],independentCasFiles[4]];
const bridgeCandidate={
 schema:candidateSchema,candidateId:bridgeCandidateId,repository:candidateRepository,repositoryId:candidateRepositoryId,
 mainCommitSha:bridgeSha,policySchema:standingPolicyTemplate.schema,policyVersion:standingPolicyTemplate.version,
 policyDigest:bridgePolicyDigest,
 requiredCi:requiredCandidateWorkflows.map((name,i)=>({name,runId:300+i,runAttempt:1})),
 changedPaths:bridgeCandidatePaths,classification:'WITHIN_STANDING_POLICY_SCOPE',
 classificationReason:'FIXED_RUNTIME_BUNDLE_PATHS_ONLY',runtimePaths:[...bridgeCandidatePaths].sort(),
 protectedPaths:[],outOfScopePaths:[],approvalState:'NOT_APPROVED',
 executionAuthorized:false,installationAuthorized:false,candidateOnly:true
};
const bridgeRequestId=candidatePreflightRequestId(bridgeCandidateId);
const bridgeObservedAt=new Date(bridgeNow-60_000).toISOString();
const bridgeReceipt={
 schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',requestId:bridgeRequestId,issueNumber:4751,
 status:'PASS',mode:'UPGRADE_16_TO_16_WRITER_A',runnerName:'zgmini-pc-04',sourceSha:bridgeSha,
 preimageManifestSha256:bridgeHash,preimageSourceSha256:bridgeHash,
 preimageBundleManifestSha256:bridgeHash,receiptPathAclSha256:bridgeHash,
 preimageBundleFiles:Object.fromEntries(independentCasFiles.map(p=>[p,bridgeHash])),
 sourceFileHashes:Object.fromEntries(installSourceFiles.map(p=>[p,bridgeHash])),
 installedModuleCount:16,expectedNewModules:[],newModulePresent:false,aclWrites:0,
 executionAuthorized:false,installationAuthorized:false,observedAtUtc:bridgeObservedAt
};
const bridgeApproval={
 id:7701,issue_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751',
 user:{login:'ansqhd5774-Choi',id:327938088},
 body:'APPROVE_STANDING_POLICY '+bridgePolicyDigest,
 created_at:new Date(bridgeNow-180_000).toISOString()
};
const bridgeCandidateComment={
 id:7702,issue_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751',
 user:{login:'github-actions[bot]'},
 body:'<!-- independent-cas-candidate:'+bridgeCandidateId+' -->\nIndependent CAS Main Release Candidate\n'+JSON.stringify(bridgeCandidate,null,2),
 created_at:new Date(bridgeNow-90_000).toISOString()
};
const bridgePreflightComment={
 id:7703,issue_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751',
 user:{login:'github-actions[bot]'},
 body:'<!-- independent-cas-candidate-preflight:'+bridgeCandidateId+' -->\nIndependent operational 16-module Candidate preflight — READ ONLY PASS\n'+
  'This receipt contains no installation authorization.\n'+JSON.stringify({candidateId:bridgeCandidateId,preflightReceipt:bridgeReceipt},null,2),
 created_at:new Date(bridgeNow-30_000).toISOString()
};
const bridgeComments=[bridgeApproval,bridgeCandidateComment,bridgePreflightComment];
const bridgeEvaluate=({candidate,preflightReceipt,preflightReceiptCreatedAt,approvalComment,now})=>
 evaluateCandidatePreflight({candidate,preflightReceipt,preflightReceiptCreatedAt,approvalComment,now});
const bridgeEvidence=resolveStandingPolicyCandidateEvidence({
 comments:bridgeComments,mainSha:bridgeSha,now:bridgeNow,evaluateAdmission:bridgeEvaluate
});
const bridgeCiRuns=requiredCandidateWorkflows.map((name,i)=>({
 id:300+i,name,run_attempt:1,head_sha:bridgeSha,head_branch:'main',event:'push',
 status:'completed',conclusion:'success',
 repository:{id:candidateRepositoryId},head_repository:{id:candidateRepositoryId}
}));
const bridgeCiEvidence=validateStandingPolicyCandidateCi({
 candidate:bridgeCandidate,runs:bridgeCiRuns,currentMainSha:bridgeSha
});

test('local Candidate resolver requires current Main, bot provenance, active Owner policy and exact PASS receipt',()=>{
 assert.equal(bridgeEvidence.status,'POLICY_ADMITTED');
 assert.equal(bridgeEvidence.decision.admitted,true);
 assert.equal(bridgeEvidence.executionAuthorized,false);
 assert.equal(bridgeEvidence.installationAuthorized,false);
 assert.equal(bridgeEvidence.preflightReceipt.requestId,bridgeRequestId);
 assert.equal(bridgeEvidence.ownerApproval.id,7701);
});
test('local Candidate resolver fails closed on later Owner revoke, missing approval, spoof and duplicate receipts',()=>{
 const revoked={...bridgeApproval,id:7704,body:'REVOKE_STANDING_POLICY '+bridgePolicyDigest,
  created_at:new Date(bridgeNow-10_000).toISOString()};
 assert.equal(resolveStandingPolicyCandidateEvidence({
  comments:[...bridgeComments,revoked],mainSha:bridgeSha,now:bridgeNow,evaluateAdmission:bridgeEvaluate
 }).code,'STANDING_POLICY_REVOKED');
 assert.equal(resolveStandingPolicyCandidateEvidence({
  comments:[bridgeCandidateComment,bridgePreflightComment],mainSha:bridgeSha,now:bridgeNow,evaluateAdmission:bridgeEvaluate
 }).code,'EXPLICIT_OWNER_POLICY_APPROVAL_REQUIRED');
 const spoof={...bridgeCandidateComment,user:{login:'untrusted-user'},id:7705};
 assert.equal(resolveStandingPolicyCandidateEvidence({
  comments:[bridgeApproval,spoof,bridgePreflightComment],mainSha:bridgeSha,now:bridgeNow,evaluateAdmission:bridgeEvaluate
 }).status,'REVIEW_REQUIRED');
 assert.equal(resolveStandingPolicyCandidateEvidence({
  comments:[...bridgeComments,{...bridgePreflightComment,id:7706}],mainSha:bridgeSha,now:bridgeNow,evaluateAdmission:bridgeEvaluate
 }).code,'CANDIDATE_PREFLIGHT_RECEIPT_DUPLICATE');
 assert.equal(resolveStandingPolicyCandidateEvidence({
  comments:bridgeComments,mainSha:'c'.repeat(40),now:bridgeNow,evaluateAdmission:bridgeEvaluate
 }).status,'CANDIDATE_NOT_FOUND');
});
test('Candidate CI verification binds both exact successful run IDs, attempts and current Main SHA',()=>{
 assert.equal(bridgeCiEvidence.status,'CI_VERIFIED');
 assert.equal(bridgeCiEvidence.runs.length,2);
 assert.equal(validateStandingPolicyCandidateCi({
  candidate:bridgeCandidate,runs:bridgeCiRuns,currentMainSha:'c'.repeat(40)
 }).code,'CANDIDATE_CI_INPUT_INVALID');
 const wrong=bridgeCiRuns.map(x=>({...x}));
 wrong[0].head_sha='c'.repeat(40);
 assert.equal(validateStandingPolicyCandidateCi({
  candidate:bridgeCandidate,runs:wrong,currentMainSha:bridgeSha
 }).code,'CANDIDATE_REQUIRED_CI_RUN_MISMATCH');
 const failed=bridgeCiRuns.map(x=>({...x}));
 failed[1].conclusion='failure';
 assert.equal(validateStandingPolicyCandidateCi({
  candidate:bridgeCandidate,runs:failed,currentMainSha:bridgeSha
 }).code,'CANDIDATE_REQUIRED_CI_RUN_MISMATCH');
});
test('Standing Policy bridge builds only the existing exact 16-to-16 Installer approval contract',()=>{
 assert.equal(bridgeCiEvidence.status,'CI_VERIFIED');
 const result=buildStandingPolicyInstallApproval({evidence:bridgeEvidence,ciEvidence:bridgeCiEvidence,now:bridgeNow});
 assert.equal(result.status,'INSTALL_APPROVAL_READY');
 assert.equal(result.approval.approved,true);
 assert.equal(result.approval.mode,'UPGRADE_16_TO_16_WRITER_A');
 assert.equal(result.approval.requestId,bridgeRequestId);
 assert.equal(result.approval.sourceSha,bridgeSha);
 assert.equal(result.approval.expectedRunnerName,'zgmini-pc-04');
 assert.equal(result.approval.standingPolicyAuthorization.ownerApprovalCommentId,7701);
 assert.equal(result.approval.standingPolicyAuthorization.candidateId,bridgeCandidateId);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.installationAuthorized,false);
 assert.doesNotThrow(()=>validateInstallApproval(result.approval));
 assert.deepEqual(validateRemoteRefreshBinding({
  request:result.request,approval:result.approval,runnerName:'zgmini-pc-04',sourceSha:bridgeSha
 }),{requestId:bridgeRequestId,sourceSha:bridgeSha,runnerName:'zgmini-pc-04'});
 assert.equal(validateRemoteRefreshBinding({
  request:result.request,approval:result.approval,runnerName:'zgmini-pc-06',sourceSha:bridgeSha
 }),null);
});
test('Standing Policy bridge refuses missing approval or invalid preflight even if caller requests a build',()=>{
 assert.equal(buildStandingPolicyInstallApproval({evidence:{...bridgeEvidence,status:'STANDING_POLICY_APPROVAL_REQUIRED'},
  ciEvidence:bridgeCiEvidence,now:bridgeNow}).code,'STANDING_POLICY_INSTALL_APPROVAL_INPUT_NOT_ADMITTED');
 assert.equal(buildStandingPolicyInstallApproval({evidence:bridgeEvidence,
  ciEvidence:{...bridgeCiEvidence,status:'BLOCKED'},now:bridgeNow}).code,'STANDING_POLICY_INSTALL_APPROVAL_INPUT_NOT_ADMITTED');
});
test('local auto-refresh transition gate blocks the observed dead-owner lease and any recovery marker',()=>{
 const actualRecovery={
  activeMarkers:['CONTROLLER_INSTALL_LEASE','RECOVERY_REQUIRED'],
  controllerInstallLease:{state:'HELD',ownerProcess:'DEAD',recoveryMarker:'PRESENT'}
 };
 const blocked=evaluateStandingPolicyInstallTransition(actualRecovery);
 assert.equal(blocked.status,'RECOVERY_REQUIRED');
 assert.equal(blocked.code,'CONTROLLER_INSTALL_LEASE_DEAD_OWNER_RECOVERY_MARKER_PRESENT');
 assert.equal(blocked.executionAuthorized,false);
 assert.equal(evaluateStandingPolicyInstallTransition({
  activeMarkers:['PAUSE'],
  controllerInstallLease:{state:'ABSENT',ownerProcess:'UNKNOWN',recoveryMarker:'ABSENT'}
 }).code,'CONTROLLER_TRANSITION_OR_RECOVERY_ACTIVE');
 assert.equal(evaluateStandingPolicyInstallTransition({
  activeMarkers:[],
  controllerInstallLease:{state:'UNVERIFIED',ownerProcess:'UNKNOWN',recoveryMarker:'UNKNOWN'}
 }).code,'CONTROLLER_TRANSITION_OR_RECOVERY_ACTIVE');
 assert.equal(evaluateStandingPolicyInstallTransition({
  activeMarkers:[],
  controllerInstallLease:{state:'ABSENT',ownerProcess:'UNKNOWN',recoveryMarker:'ABSENT'}
 }).status,'READY');
});


test('local activation manifest cannot be built from caller-forged admission or CI objects',()=>{
 assert.equal(buildStandingPolicyInstallApproval({
  evidence:{...bridgeEvidence},ciEvidence:bridgeCiEvidence,now:bridgeNow
 }).code,'STANDING_POLICY_INSTALL_APPROVAL_INPUT_NOT_ADMITTED');
 assert.equal(buildStandingPolicyInstallApproval({
  evidence:bridgeEvidence,ciEvidence:{...bridgeCiEvidence},now:bridgeNow
 }).code,'STANDING_POLICY_INSTALL_APPROVAL_INPUT_NOT_ADMITTED');
});


const bridgeReadyTransition=evaluateStandingPolicyInstallTransition({
 activeMarkers:[],controllerInstallLease:{state:'ABSENT',ownerProcess:'UNKNOWN',recoveryMarker:'ABSENT'}
});
function setupActivationRepo(t){
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'zgmini-activation-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const approvalDir=path.join(root,'approvals','independent-cas-activations');
 fs.mkdirSync(approvalDir,{recursive:true});
 const localRoot=path.join(root,'local-root');
 const localPaths={
  root:localRoot,control:path.join(localRoot,'automation','pc-control'),
  maintenance:path.join(localRoot,'automation','pc-maintenance'),
  home:path.join(localRoot,'automation','pc-watchdog')
 };
 for(const dir of [localPaths.control,localPaths.maintenance,localPaths.home])
  fs.mkdirSync(dir,{recursive:true});
 const runGit=(cwd,args)=>{
  assert.equal(path.resolve(cwd),path.resolve(root));
  const key=args.join(' ');
  if(key==='rev-parse --show-toplevel')return root;
  if(key==='branch --show-current')return 'main';
  if(key==='remote get-url origin')return 'https://github.com/ansqhd5774-Choi/zgmini-pc-control';
  if(key==='rev-parse HEAD')return bridgeSha;
  if(key==='status --porcelain --untracked-files=all')return '';
  throw Error('UNEXPECTED_GIT_COMMAND '+key);
 };
 return {root,approvalDir,localPaths,runGit};
}
function standingPolicyGhRun({comments=bridgeComments,mainShas=[bridgeSha,bridgeSha],
 viewerRecord=viewer,repositoryRecord=repo,issueRecord=null,ciRuns=bridgeCiRuns}={}){
 let commentReads=0,mainReads=0;
 const issue=issueRecord??{
  number:4751,state:'open',
  url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751',
  repository_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control',
  user:viewer
 };
 return (_bin,args)=>{
  const key=args.slice(1).join(' ');
  if(key==='user')return JSON.stringify(viewerRecord);
  if(key==='repos/ansqhd5774-Choi/zgmini-pc-control')
   return JSON.stringify(repositoryRecord);
  if(key==='repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751')
   return JSON.stringify(issue);
  if(key==='repos/ansqhd5774-Choi/zgmini-pc-control/commits/main'){
   const value=mainShas[Math.min(mainReads,mainShas.length-1)];mainReads++;
   return JSON.stringify({sha:value});
  }
  if(key.startsWith('--paginate --slurp repos/ansqhd5774-Choi/zgmini-pc-control/issues/4751/comments?')){
   const value=typeof comments==='function'?comments(commentReads):comments;commentReads++;
   return JSON.stringify([value]);
  }
  const match=key.match(/^repos\/ansqhd5774-Choi\/zgmini-pc-control\/actions\/runs\/(\d+)$/);
  if(match){
   const run=ciRuns.find(x=>x.id===Number(match[1]));
   if(!run)throw Error('CI_RUN_NOT_FOUND');
   return JSON.stringify(run);
  }
  throw Error('UNEXPECTED_GH_API '+key);
 };
}
async function makeBridgeActivationSnapshot(x,verifiedAt=bridgeNow-1_000,options={}){
 return readAuthenticatedStandingPolicyActivationEvidence({
  run:options.run??standingPolicyGhRun(options.github??{}),
  io:options.io??fs,isAlive:options.isAlive,
  platform:'win32',env:{},paths:options.paths??x.localPaths,
  clock:()=>verifiedAt
 });
}
async function persistBridgeApproval(x,overrides={}){
 const snapshot=overrides.snapshot??await makeBridgeActivationSnapshot(
  x,overrides.verifiedAt??bridgeNow-1_000,overrides.liveOptions??{}
 );
 return persistStandingPolicyInstallApproval({
  repoRoot:x.root,refreshAuthorization:overrides.refreshAuthorization??(async()=>snapshot),
  verifyTrustedApprovalDirectory:overrides.verifyTrustedApprovalDirectory??(()=>true),
  validateApproval:overrides.validateApproval??validateInstallApproval,
  validateRemoteBinding:overrides.validateRemoteBinding??validateRemoteRefreshBinding,
  runGit:overrides.runGit??x.runGit,io:overrides.io??fs,
  installJournalPath:overrides.installJournalPath,installBackupPath:overrides.installBackupPath,
  clock:overrides.clock??(()=>bridgeNow),now:overrides.now??bridgeNow
 });
}
test('activation artifact writer persists exactly one existing Installer approval only after fresh evidence and trusted local checks',async t=>{
 const x=setupActivationRepo(t);
 const result=await persistBridgeApproval(x);
 assert.equal(result.status,'ARTIFACT_CREATED',JSON.stringify(result));
 assert.equal(result.candidateId,bridgeCandidateId);
 assert.equal(result.mainCommitSha,bridgeSha);
 assert.equal(result.requestId,bridgeRequestId);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.installationAuthorized,false);
 const bytes=fs.readFileSync(result.approvalPath);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),result.approvalSha256);
 const approval=JSON.parse(bytes.toString('utf8'));
 assert.equal(approval.schema,'ZGMINI_INDEPENDENT_CAS_INSTALL_V1');
 assert.equal(approval.approved,true);
 assert.equal(approval.mode,'UPGRADE_16_TO_16_WRITER_A');
 assert.equal(approval.standingPolicyAuthorization.candidateId,bridgeCandidateId);
 assert.equal(approval.standingPolicyAuthorization.ownerApprovalCommentId,7701);
 assert.equal(approval.standingPolicyAuthorization.preflightCommentId,7703);
 assert.equal(approval.sourceSha,bridgeSha);
 assert.doesNotThrow(()=>validateInstallApproval(approval));
 assert.deepEqual(validateRemoteRefreshBinding({
  request:{schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',operation:'writer-bundle-refresh',
   requestId:approval.requestId,sourceSha:approval.sourceSha,runnerName:approval.expectedRunnerName},
  approval,runnerName:approval.expectedRunnerName,sourceSha:approval.sourceSha
 }),{requestId:approval.requestId,sourceSha:approval.sourceSha,runnerName:approval.expectedRunnerName});
});
test('activation artifact writer refuses replay and never overwrites an existing one-shot approval',async t=>{
 const x=setupActivationRepo(t),first=await persistBridgeApproval(x);
 assert.equal(first.status,'ARTIFACT_CREATED');
 const before=fs.readFileSync(first.approvalPath);
 const second=await persistBridgeApproval(x);
 assert.equal(second.status,'BLOCKED');
 assert.equal(second.code,'STANDING_POLICY_APPROVAL_ARTIFACT_ALREADY_EXISTS');
 assert.deepEqual(fs.readFileSync(first.approvalPath),before);
});
test('activation artifact writer blocks dead-owner lease recovery and never creates an approval file',async t=>{
 const x=setupActivationRepo(t);
 const recovery=evaluateStandingPolicyInstallTransition({
  activeMarkers:['CONTROLLER_INSTALL_LEASE','RECOVERY_REQUIRED'],
  controllerInstallLease:{state:'HELD',ownerProcess:'DEAD',recoveryMarker:'PRESENT'}
 });
 const snapshot=createStandingPolicyActivationSnapshot({
  evidence:bridgeEvidence,ciEvidence:bridgeCiEvidence,transition:recovery,verifiedAt:bridgeNow-1000
 });
 assert.equal(snapshot.status,'BLOCKED');
 const result=await persistBridgeApproval(x,{snapshot});
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'STANDING_POLICY_EVIDENCE_NOT_FRESH');
 assert.equal(fs.readdirSync(x.approvalDir).length,0);
});
test('activation artifact writer requires immediate fresh evidence and current Main checkout',async t=>{
 const x=setupActivationRepo(t);
 const staleSnapshot=await makeBridgeActivationSnapshot(x,bridgeNow-31_000);
 const stale=await persistBridgeApproval(x,{snapshot:staleSnapshot});
 assert.equal(stale.code,'STANDING_POLICY_EVIDENCE_NOT_FRESH');
 const wrongHead=await persistBridgeApproval(x,{runGit:(cwd,args)=>{
  if(args.join(' ')==='rev-parse HEAD')return 'c'.repeat(40);
  return x.runGit(cwd,args);
 }});
 assert.equal(wrongHead.code,'STANDING_POLICY_SOURCE_CHECKOUT_NOT_EXACT_MAIN');
 assert.equal(fs.readdirSync(x.approvalDir).length,0);
});
test('activation artifact writer requires trusted approval ACL and successful existing Installer validation',async t=>{
 const x=setupActivationRepo(t);
 const untrusted=await persistBridgeApproval(x,{verifyTrustedApprovalDirectory:()=>false});
 assert.equal(untrusted.code,'STANDING_POLICY_APPROVAL_ACL_UNTRUSTED');
 const invalid=await persistBridgeApproval(x,{validateApproval:()=>{throw Error('invalid');}});
 assert.equal(invalid.code,'STANDING_POLICY_INSTALL_APPROVAL_INVALID');
 assert.equal(fs.readdirSync(x.approvalDir).length,0);
});
test('activation artifact writer stops when install journal or backup already exists',async t=>{
 const x=setupActivationRepo(t),journal=path.join(x.root,'already-running.json');
 fs.writeFileSync(journal,'{}');
 const result=await persistBridgeApproval(x,{installJournalPath:journal});
 assert.equal(result.code,'STANDING_POLICY_INSTALL_JOURNAL_ALREADY_EXISTS');
 assert.equal(fs.readdirSync(x.approvalDir).length,0);
});


test('activation artifact writer rechecks Owner policy and Candidate immediately before create',async t=>{
 const x=setupActivationRepo(t),snapshot=await makeBridgeActivationSnapshot(x);
 let calls=0;
 const result=await persistBridgeApproval(x,{refreshAuthorization:async()=>{
  calls++;
  return calls===1?snapshot:{status:'STANDING_POLICY_REVOKED',code:'STANDING_POLICY_REVOKED'};
 }});
 assert.equal(calls,2);
 assert.equal(result.code,'STANDING_POLICY_EVIDENCE_CHANGED_BEFORE_WRITE');
 assert.equal(fs.readdirSync(x.approvalDir).length,0);
});


test('activation artifact writer rechecks exact Main checkout immediately before the exclusive create',async t=>{
 const x=setupActivationRepo(t);let headReads=0;
 const runGit=(cwd,args)=>{
  if(args.join(' ')==='rev-parse HEAD'){
   headReads++;
   return headReads===1?bridgeSha:'c'.repeat(40);
  }
  return x.runGit(cwd,args);
 };
 const result=await persistBridgeApproval(x,{runGit});
 assert.equal(result.code,'STANDING_POLICY_SOURCE_CHECKOUT_CHANGED_BEFORE_WRITE');
 assert.equal(headReads,2);
 assert.equal(fs.readdirSync(x.approvalDir).length,0);
});
test('activation artifact writer rechecks journal and backup immediately before the exclusive create',async t=>{
 for(const target of ['journal','backup']){
  const x=setupActivationRepo(t),late=path.join(x.root,'late-'+target+'.json');let refreshCount=0;
  const snapshot=await makeBridgeActivationSnapshot(x);
  const result=await persistBridgeApproval(x,{refreshAuthorization:()=>{
   refreshCount++;
   if(refreshCount===2)fs.writeFileSync(late,'{}');
   return snapshot;
  },installJournalPath:target==='journal'?late:undefined,
    installBackupPath:target==='backup'?late:undefined});
  assert.equal(result.code,target==='journal'
   ?'STANDING_POLICY_INSTALL_JOURNAL_APPEARED_BEFORE_WRITE'
   :'STANDING_POLICY_INSTALL_BACKUP_APPEARED_BEFORE_WRITE');
  assert.equal(fs.readdirSync(x.approvalDir).length,0);
 }
});


test('authenticated local Standing Policy reader mints a live snapshot only after exact Main, Owner, Preflight and CI rereads',async t=>{
 const x=setupActivationRepo(t);
 const result=await makeBridgeActivationSnapshot(x);
 assert.equal(result.status,'FRESH_ACTIVATION_EVIDENCE',JSON.stringify(result));
 assert.equal(result.candidateId,bridgeCandidateId);
 assert.equal(result.mainCommitSha,bridgeSha);
 assert.equal(result.policyDigest,bridgePolicyDigest);
 assert.equal(result.requestId,bridgeRequestId);
 assert.equal(result.evidence.ownerApproval.id,7701);
 assert.equal(result.ciEvidence.status,'CI_VERIFIED');
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.installationAuthorized,false);
});
test('authenticated local Standing Policy reader rejects missing Owner approval and later revoke',async t=>{
 const x=setupActivationRepo(t);
 const missing=await makeBridgeActivationSnapshot(x,bridgeNow-1_000,{
  github:{comments:bridgeComments.filter(c=>c.id!==bridgeApproval.id)}
 });
 assert.equal(missing.status,'STANDING_POLICY_APPROVAL_REQUIRED');
 assert.equal(missing.code,'EXPLICIT_OWNER_POLICY_APPROVAL_REQUIRED');
 const revoked={...bridgeApproval,id:7710,body:'REVOKE_STANDING_POLICY '+bridgePolicyDigest,
  created_at:new Date(bridgeNow-10_000).toISOString()};
 const withRevoke=[...bridgeComments,revoked];
 const result=await makeBridgeActivationSnapshot(x,bridgeNow-1_000,{
  github:{comments:read=>read===0?bridgeComments:withRevoke}
 });
 assert.equal(result.status,'STANDING_POLICY_APPROVAL_REQUIRED');
 assert.equal(result.code,'STANDING_POLICY_REVOKED');
});
test('authenticated local Standing Policy reader rejects out-of-scope Candidate before any activation snapshot',async t=>{
 const x=setupActivationRepo(t);
 const candidate={
  ...bridgeCandidate,changedPaths:[...bridgeCandidatePaths,'tests/unrelated.test.mjs'],
  classification:'REVIEW_REQUIRED',classificationReason:'OUT_OF_SCOPE_PATH_CHANGE',
  runtimePaths:[...bridgeCandidatePaths].sort(),protectedPaths:[],
  outOfScopePaths:['tests/unrelated.test.mjs']
 };
 const comment={...bridgeCandidateComment,body:'<!-- independent-cas-candidate:'+bridgeCandidateId+' -->\n'+
  'Independent CAS Main Release Candidate\n'+JSON.stringify(candidate,null,2)};
 const result=await makeBridgeActivationSnapshot(x,bridgeNow-1_000,{
  github:{comments:[bridgeApproval,comment,bridgePreflightComment]}
 });
 assert.equal(result.status,'REVIEW_REQUIRED');
 assert.equal(result.code,'CANDIDATE_OUT_OF_SCOPE_PATH_CHANGE');
 assert.equal(result.installationAuthorized,false);
});
test('authenticated local Standing Policy reader rejects wrong GitHub identity, repository, issue and CI run',async t=>{
 const x=setupActivationRepo(t);
 const wrongViewer=await makeBridgeActivationSnapshot(x,bridgeNow-1_000,{
  github:{viewerRecord:{id:77,login:'other'}}
 });
 assert.equal(wrongViewer.code,'STANDING_POLICY_GITHUB_IDENTITY_MISMATCH');
 const wrongRepo=await makeBridgeActivationSnapshot(x,bridgeNow-1_000,{
  github:{repositoryRecord:{...repo,id:88}}
 });
 assert.equal(wrongRepo.code,'STANDING_POLICY_GITHUB_IDENTITY_MISMATCH');
 const wrongIssue=await makeBridgeActivationSnapshot(x,bridgeNow-1_000,{
  github:{issueRecord:{number:4751,state:'open',url:'https://api.github.com/repos/other/repo/issues/4751',
   repository_url:'https://api.github.com/repos/other/repo',user:viewer}}
 });
 assert.equal(wrongIssue.code,'STANDING_POLICY_GITHUB_IDENTITY_MISMATCH');
 const failedRuns=bridgeCiRuns.map((run,i)=>i===1?{...run,conclusion:'failure'}:run);
 const failedCi=await makeBridgeActivationSnapshot(x,bridgeNow-1_000,{
  github:{ciRuns:failedRuns}
 });
 assert.equal(failedCi.code,'CANDIDATE_REQUIRED_CI_RUN_MISMATCH');
});
test('authenticated local Standing Policy reader fails closed on Main drift and GitHub Actions/Runner contexts',async t=>{
 const x=setupActivationRepo(t);
 const drift=await makeBridgeActivationSnapshot(x,bridgeNow-1_000,{
  github:{mainShas:[bridgeSha,'c'.repeat(40)]}
 });
 assert.equal(drift.code,'STANDING_POLICY_MAIN_CHANGED_DURING_READ');
 const actions=await readAuthenticatedStandingPolicyActivationEvidence({
  platform:'win32',env:{GITHUB_ACTIONS:'true'},paths:x.localPaths,
  run:standingPolicyGhRun(),clock:()=>bridgeNow
 });
 assert.equal(actions.code,'STANDING_POLICY_NOT_LOCAL_WATCHDOG_HOST');
 const runner=await readAuthenticatedStandingPolicyActivationEvidence({
  platform:'win32',env:{RUNNER_NAME:'zgmini-pc-06'},paths:x.localPaths,
  run:standingPolicyGhRun(),clock:()=>bridgeNow
 });
 assert.equal(runner.code,'STANDING_POLICY_NOT_LOCAL_WATCHDOG_HOST');
});
test('local transition observer detects DRAIN, symlink marker and dead-owner recovery lease without writes',t=>{
 const x=setupActivationRepo(t);
 fs.writeFileSync(path.join(x.localPaths.control,'DRAIN'),'active');
 const drain=observeStandingPolicyInstallTransition({paths:x.localPaths});
 assert.equal(drain.status,'BLOCKED');
 assert.equal(drain.code,'CONTROLLER_TRANSITION_OR_RECOVERY_ACTIVE');
 fs.unlinkSync(path.join(x.localPaths.control,'DRAIN'));
 const link=path.join(x.localPaths.home,'PAUSE');
 fs.symlinkSync(path.join(x.root,'missing-target'),link);
 const alias=observeStandingPolicyInstallTransition({paths:x.localPaths});
 assert.equal(alias.status,'BLOCKED');
 assert.equal(alias.code,'STANDING_POLICY_TRANSITION_STATE_UNVERIFIED');
 fs.unlinkSync(link);
 const lease=path.join(x.localPaths.maintenance,'leases','controller-install');
 fs.mkdirSync(lease,{recursive:true});
 fs.writeFileSync(path.join(lease,'owner.json'),JSON.stringify({
  pid:99999999,nonce:'12345678-1234-4234-8234-123456789abc',at:new Date(bridgeNow).toISOString()
 }));
 fs.writeFileSync(path.join(lease,'RECOVERY_REQUIRED.json'),'{}');
 const recovery=observeStandingPolicyInstallTransition({paths:x.localPaths,isAlive:()=>false});
 assert.equal(recovery.status,'RECOVERY_REQUIRED');
 assert.equal(recovery.code,'CONTROLLER_INSTALL_LEASE_DEAD_OWNER_RECOVERY_MARKER_PRESENT');
});
test('activation writer refuses public pure snapshots and accepts only the authenticated live reader snapshot',async t=>{
 const x=setupActivationRepo(t);
 const pure=createStandingPolicyActivationSnapshot({
  evidence:bridgeEvidence,ciEvidence:bridgeCiEvidence,transition:bridgeReadyTransition,
  verifiedAt:bridgeNow-1_000
 });
 const denied=await persistBridgeApproval(x,{snapshot:pure});
 assert.equal(denied.code,'STANDING_POLICY_EVIDENCE_NOT_FRESH');
 assert.equal(fs.readdirSync(x.approvalDir).length,0);
 const live=await makeBridgeActivationSnapshot(x);
 const accepted=await persistBridgeApproval(x,{snapshot:live});
 assert.equal(accepted.status,'ARTIFACT_CREATED');
 assert.equal(accepted.executionAuthorized,false);
 assert.equal(accepted.installationAuthorized,false);
});

test('activation writer handles rejected asynchronous evidence without creating an artifact',async t=>{
 const x=setupActivationRepo(t);
 const result=await persistBridgeApproval(x,{refreshAuthorization:async()=>{throw Error('offline');}});
 assert.notEqual(result.status,'ARTIFACT_CREATED');
 assert.equal(fs.readdirSync(x.approvalDir).length,0);
});
