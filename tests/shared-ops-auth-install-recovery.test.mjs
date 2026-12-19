import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createInstallApprovalContract,sharedOpsAuthFiles,planSharedOpsAuthInstall,verifySharedOpsAuthRecovery} from '../tools/shared-ops-install-approval.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const fixture=()=>{
 const before=Object.fromEntries(sharedOpsAuthFiles.map((p,i)=>[p,i===0?null:hash('old:'+p)]));
 const after=Object.fromEntries(sharedOpsAuthFiles.map((p,i)=>[p,i===1||p.startsWith('controller/')?before[p]:hash('new:'+p)]));
 const approval={files:after,sharedOpsAuthPreimageFiles:before};
 const plan=(installed={},readDigest=p=>before[p])=>planSharedOpsAuthInstall({approval,installed,readDigest,hash});
 return {before,after,approval,plan};
};
test('explicit preimages classify create keep replace',()=>{const f=fixture(),p=f.plan();assert.equal(p.entries.length,20);assert.deepEqual(p.entries.slice(0,3).map(e=>e.action),['CREATE','KEEP','REPLACE']);assert.equal(p.manifestSha256,hash(JSON.stringify(p.manifest)));});
test('missing approved pin rejected',()=>{const f=fixture();delete f.before[sharedOpsAuthFiles[0]];assert.throws(()=>f.plan());});
test('unknown is not absence',()=>{const f=fixture();assert.throws(()=>f.plan({},()=>undefined));});
test('live preimage drift rejected',()=>{const f=fixture();assert.throws(()=>f.plan({},p=>p===sharedOpsAuthFiles[1]?hash('tamper'):f.before[p]));});
test('controller replacement rejected',()=>{const f=fixture();f.after[sharedOpsAuthFiles.at(-1)]=hash('different');assert.throws(()=>f.plan());});
test('controller absence rejected',()=>{const f=fixture();f.before[sharedOpsAuthFiles.at(-1)]=null;assert.throws(()=>f.plan());});
test('orphan manifest digest rejected',()=>{assert.throws(()=>fixture().plan({sharedOpsAuthManifestSha256:hash('orphan')}));});
test('existing manifest order and digest verified',()=>{const f=fixture();f.before[sharedOpsAuthFiles[0]]=hash('old');const m={schema:'ZGMINI_SHARED_OPS_AUTH_V1',files:sharedOpsAuthFiles.map(path=>({path,sha256:f.before[path]}))};assert.equal(f.plan({sharedOpsAuthManifest:m,sharedOpsAuthManifestSha256:hash(JSON.stringify(m))}).entries.length,20);m.files.reverse();assert.throws(()=>f.plan({sharedOpsAuthManifest:m,sharedOpsAuthManifestSha256:hash(JSON.stringify(m))}));});
test('postimage and rollback verify exact backups',()=>{const f=fixture(),plan=f.plan();for(const [phase,live] of [['PREIMAGE',f.before],['POSTIMAGE',f.after]])assert.equal(verifySharedOpsAuthRecovery({plan,phase,readDigest:p=>live[p],readBackupDigest:p=>f.before[p]}),true);});
test('missing backup blocks recovery',()=>{const f=fixture();assert.equal(verifySharedOpsAuthRecovery({plan:f.plan(),phase:'POSTIMAGE',readDigest:p=>f.after[p],readBackupDigest:()=>null}),false);});
test('tampered postimage blocks recovery',()=>{const f=fixture();assert.equal(verifySharedOpsAuthRecovery({plan:f.plan(),phase:'POSTIMAGE',readDigest:p=>f.before[p],readBackupDigest:p=>f.before[p]}),false);});
test('read errors fail closed',()=>{const f=fixture();assert.equal(verifySharedOpsAuthRecovery({plan:f.plan(),phase:'PREIMAGE',readDigest:()=>{throw Error('read')},readBackupDigest:p=>f.before[p]}),false);});

import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
import {validateInstallApproval as operationalValidate} from '../tools/independent-cas-install.mjs';
const contract=createInstallApprovalContract({need:(ok,code)=>{if(!ok)throw Error(code);},independentControllerEnabled:()=>false,independentCasFiles,validIndependentRuntimeManifestPins:()=>false});
function approvalFixture(auth){
 const digest=hash('fixture');
 const a={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',scope:'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION',mode:'REFRESH_19_TO_19_CAS',sourceSha:'a'.repeat(40),requestId:'80720000-8072-4e7c-9a51-202612190502',preimageManifestSha256:digest,preimageSourceSha256:digest,receiptPathAclSha256:digest,preimageBundleManifestSha256:digest,preimageBundleFiles:Object.fromEntries(independentCasFiles.map(p=>[p,digest])),files:Object.fromEntries((auth?contract.installSourceFiles:contract.legacyInstallSourceFiles).map(p=>[p,digest]))};
 if(auth)a.sharedOpsAuthPreimageFiles=Object.fromEntries(sharedOpsAuthFiles.map((p,i)=>[p,i===0?null:digest]));
 return a;
}
for(const kind of ['legacy','auth','missing-pins','missing-pin','extra-pin','invalid-pin','partial-target','legacy-with-pins','wrong-mode'])test('common and operational approval compatibility '+kind,()=>{
 const a=approvalFixture(!['legacy','legacy-with-pins'].includes(kind)),p=sharedOpsAuthFiles[0];
 if(kind==='missing-pins')delete a.sharedOpsAuthPreimageFiles;
 if(kind==='missing-pin')delete a.sharedOpsAuthPreimageFiles[p];
 if(kind==='extra-pin')a.sharedOpsAuthPreimageFiles.extra=null;
 if(kind==='invalid-pin')a.sharedOpsAuthPreimageFiles[p]='UNKNOWN';
 if(kind==='partial-target')delete a.files[p];
 if(kind==='legacy-with-pins')a.sharedOpsAuthPreimageFiles=approvalFixture(true).sharedOpsAuthPreimageFiles;
 if(kind==='wrong-mode'){delete a.mode;delete a.preimageBundleManifestSha256;delete a.preimageBundleFiles;}
 for(const validate of [contract.validateInstallApproval,operationalValidate]){
  if(['legacy','auth'].includes(kind))assert.equal(validate(a),a);
  else assert.throws(()=>validate(a),/INSTALL_(SHARED_AUTH_APPROVAL|FILE_SET)_INVALID/);
 }
});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {collectSharedOpsAuthPreimage} from '../tools/independent-cas-install.mjs';
import {validSharedOpsAuthPreimage,collectPreflightSourceHashes} from '../tools/independent-cas-refresh-preflight-report.mjs';
for(const kind of ['normal','missing-pin','invalid-pin','controller-drift','missing-source','hardlink','parent-alias','manifest-drift','read-drift'])test('protected auth preflight '+kind,t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'auth-preflight-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 for(const rel of sharedOpsAuthFiles){const file=path.join(root,rel);fs.mkdirSync(path.dirname(file),{recursive:true});if(rel!==sharedOpsAuthFiles[0])fs.writeFileSync(file,rel);}
 const p=sharedOpsAuthFiles[1],file=path.join(root,p);
 if(kind==='hardlink'){fs.linkSync(file,file+'.alias');assert.throws(()=>collectSharedOpsAuthPreimage(root,{}));return;}
 if(kind==='parent-alias'){const dir=path.join(root,'tools');fs.renameSync(dir,dir+'-real');fs.symlinkSync(dir+'-real',dir,process.platform==='win32'?'junction':'dir');assert.throws(()=>collectSharedOpsAuthPreimage(root,{}));return;}
 if(kind==='manifest-drift'){assert.throws(()=>collectSharedOpsAuthPreimage(root,{sharedOpsAuthManifestSha256:hash('orphan')}));return;}
 const pins=collectSharedOpsAuthPreimage(root,{});assert.equal(Object.keys(pins).length,20);assert.equal(pins[sharedOpsAuthFiles[0]],null);
 if(kind==='read-drift'){let n=0;assert.throws(()=>collectSharedOpsAuthPreimage(root,{},rel=>rel===p&&++n>1?hash('changed'):pins[rel]),/INSTALL_SHARED_AUTH_READ_DRIFT/);return;}
 if(kind==='missing-pin')delete pins[p];
 if(kind==='invalid-pin')pins[p]='UNKNOWN';
 const checked={mode:'REFRESH_19_TO_19_CAS',sourceSha:'a'.repeat(40),sharedOpsAuthPreimageFiles:pins};
 const read=(sha,rel)=>{assert.equal(sha,checked.sourceSha);if(kind==='missing-source'&&rel===p)throw Error('missing');return Buffer.from(kind==='controller-drift'&&rel.startsWith('controller/')?'changed':rel);};
 if(kind==='normal'){assert.equal(validSharedOpsAuthPreimage(pins),true);const hashes=collectPreflightSourceHashes(checked,read);assert.equal(Object.keys(hashes).length,contract.installSourceFiles.length);assert.equal(hashes[p],hash(p));}
 else assert.throws(()=>collectPreflightSourceHashes(checked,read));
});

import {bindProtectedAuthApprovalEvidence} from '../tools/independent-cas-refresh-preflight-report.mjs';
import {validateRemoteRefreshBinding} from '../tools/independent-cas-remote-refresh-contract.mjs';
for(const kind of ['normal','request-drift','issue-drift','original-drift','target-drift','source-bytes-drift','execution-authority','installation-authority','remote-missing-pin','remote-controller-drift','remote-extra-pin','legacy'])test('protected auth approval binding '+kind,()=>{
 const approval=approvalFixture(true);
 approval.expectedRunnerName='zgmini-pc-04';
 approval.externalRuntimeManifestPins={fixture:true};
 const readSource=(sha,p)=>Buffer.from(p);
 approval.files=Object.fromEntries(contract.installSourceFiles.map(p=>[p,hash(p)]));
 approval.sharedOpsAuthPreimageFiles[sharedOpsAuthFiles.at(-1)]=hash(sharedOpsAuthFiles.at(-1));
 const receipt={...structuredClone(approval),schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',status:'PASS',requestId:'preflight-fixture',issueNumber:8122,runnerName:approval.expectedRunnerName,sourceFileHashes:{...approval.files},executionAuthorized:false,installationAuthorized:false};
 const args={receipt,approval,expectedPreflightRequestId:receipt.requestId,expectedPreflightIssueNumber:8122,readSource,validateApproval:a=>{const copy={...a};delete copy.externalRuntimeManifestPins;return operationalValidate(copy);}};
 const request={schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',operation:'current-bundle-refresh',requestId:approval.requestId,sourceSha:approval.sourceSha,runnerName:approval.expectedRunnerName};
 const remote=a=>validateRemoteRefreshBinding({request,approval:{...a,scope:'OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION'},runnerName:request.runnerName,sourceSha:request.sourceSha});
 const p=sharedOpsAuthFiles[0];
 if(kind==='request-drift')receipt.requestId='other';
 if(kind==='issue-drift')receipt.issueNumber++;
 if(kind==='original-drift')receipt.sharedOpsAuthPreimageFiles[p]=hash('changed');
 if(kind==='target-drift')receipt.sourceFileHashes[p]=hash('changed');
 if(kind==='source-bytes-drift')args.readSource=(sha,rel)=>Buffer.from(rel===p?'changed':rel);
 if(kind==='execution-authority')receipt.executionAuthorized=true;
 if(kind==='installation-authority')receipt.installationAuthorized=true;
 if(kind==='legacy'){const a=approvalFixture(false);a.expectedRunnerName=request.runnerName;assert.ok(remote(a));return;}
 if(kind.startsWith('remote-')){
  if(kind==='remote-missing-pin')delete approval.sharedOpsAuthPreimageFiles[p];
  if(kind==='remote-extra-pin')approval.sharedOpsAuthPreimageFiles.extra=null;
  if(kind==='remote-controller-drift')approval.sharedOpsAuthPreimageFiles[sharedOpsAuthFiles.at(-1)]=hash('changed');
  assert.equal(remote(approval),null);return;
 }
 if(kind==='normal'){const out=bindProtectedAuthApprovalEvidence(args);assert.deepEqual(JSON.parse(out.bytes.toString()),out.candidate);assert.equal(out.manifestSha256,hash(out.bytes));assert.equal(out.executionAuthorized,false);assert.equal(out.installationAuthorized,false);assert.ok(remote(out.candidate));}
 else assert.throws(()=>bindProtectedAuthApprovalEvidence(args),/REFRESH_APPROVAL_EVIDENCE_INVALID/);
});

import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cliRoot=fileURLToPath(new URL('../',import.meta.url));
for(const kind of ['normal','bad-arguments','request-drift','source-drift','digest','authority'])test('approval candidate CLI '+kind,t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'approval-cli-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const approval=JSON.parse(fs.readFileSync(path.join(cliRoot,'approvals/independent-cas-activations/70700000-1213-4000-8000-202612130001.json'),'utf8'));
 approval.sourceSha=execFileSync('git',['rev-parse','HEAD'],{cwd:cliRoot,encoding:'utf8'}).trim();
 approval.requestId='80720000-8072-4e7c-9a51-202612190503';
 approval.approvalBasis='TEST FIXTURE ONLY';approval.approvalRef='TEST FIXTURE ONLY';
 approval.files=Object.fromEntries(contract.installSourceFiles.map(p=>[p,hash(execFileSync('git',['show',approval.sourceSha+':'+p],{cwd:cliRoot,maxBuffer:8*1024*1024}))]));
 approval.sharedOpsAuthPreimageFiles=Object.fromEntries(sharedOpsAuthFiles.map(p=>[p,p.startsWith('controller/')?approval.files[p]:null]));
 const id='80720000-8072-4e7c-9a51-202612190504';
 const receipt={...structuredClone(approval),schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',status:'PASS',requestId:id,issueNumber:8122,runnerName:approval.expectedRunnerName,sourceFileHashes:{...approval.files},executionAuthorized:false,installationAuthorized:false};
 if(kind==='request-drift')receipt.requestId=approval.requestId;
 if(kind==='source-drift'){receipt.sourceFileHashes[sharedOpsAuthFiles[0]]=hash('tampered');}
 if(kind==='authority')receipt.installationAuthorized=true;
 const rp=path.join(dir,'receipt.json'),ap=path.join(dir,'approval.json');
 fs.writeFileSync(rp,JSON.stringify(receipt));fs.writeFileSync(ap,JSON.stringify(approval));
 const args=['--prepare-approval-candidate',rp,ap,id,'8122'];if(kind==='bad-arguments')args.pop();
 const run=spawnSync(process.execPath,[path.join(cliRoot,'tools/independent-cas-refresh-preflight-report.mjs'),...args],{cwd:cliRoot,encoding:'utf8',timeout:60000,maxBuffer:1024*1024});
 assert.ifError(run.error);
 const out=JSON.parse(run.stdout);
 if(['normal','digest'].includes(kind)){
  assert.equal(run.status,0,run.stdout+run.stderr);assert.equal(out.status,'CANDIDATE_PREPARED');
  const bytes=Buffer.from(out.candidateBase64,'base64');assert.equal(hash(bytes),out.manifestSha256);
  const candidate=JSON.parse(bytes);assert.deepEqual(candidate,approval);assert.deepEqual(operationalValidate(candidate),candidate);
  assert.equal(out.executionAuthorized,false);assert.equal(out.installationAuthorized,false);
 }else{assert.equal(run.status,1);assert.equal(out.status,'BLOCKED');assert.equal(out.candidateBase64,undefined);}
 assert.deepEqual(fs.readdirSync(dir).sort(),['approval.json','receipt.json']);
});

import {authenticateApprovalReceipt} from '../tools/independent-cas-refresh-preflight-report.mjs';
for(const kind of ['normal','v2-normal','v1-request-v2-receipt','v2-request-v1-receipt','author','body','run-id','runner','source','time','retry','issue-owner','workflow','delivery','edited','owner-followup','closed','issue-time-before','issue-time-invalid'])test('official approval receipt authentication '+kind,()=>{
 const requestId='80720000-8072-4e7c-9a51-202612190504',issueNumber=8122,commentId=123,runId=456;
 const owner={id:327938088,login:'ansqhd5774-Choi'},repo={id:1442936296},sourceSha='a'.repeat(40);
 const time=n=>new Date(Date.UTC(2026,11,19,13,0,n)).toISOString();
 const receipt={schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',requestId,issueNumber,sourceSha,runnerName:'zgmini-pc-04',status:'PASS',executionAuthorized:false,installationAuthorized:false};
 const issue={number:issueNumber,user:{...owner},title:'pc-independent-cas-refresh-preimage',labels:[{name:'pc-maintenance'}],body:JSON.stringify({schema:receipt.schema,operation:'current-bundle-refresh-preimage-readonly',requestId}),created_at:time(0),updated_at:time(20)};
 const comment={id:commentId,user:{id:41898282,login:'github-actions[bot]'},issue_url:'https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/issues/'+issueNumber,created_at:time(20),updated_at:time(20),body:['<!-- independent-cas-refresh-preflight:'+requestId+' -->','Read-only receipt','```json',JSON.stringify(receipt),'```'].join('\n')};
 const run={id:runId,repository:repo,head_repository:repo,actor:{...owner},event:'issues',run_attempt:1,head_branch:'main',path:'.github/workflows/pc-independent-cas-refresh-preflight.yml',status:'completed',conclusion:'success',head_sha:sourceSha,created_at:time(1),updated_at:time(30)};
 const jobs=[{name:'refresh-preimage-readonly',runner_name:'zgmini-pc-04',run_id:runId,conclusion:'success'},{name:'deliver-readonly-receipt',run_id:runId,conclusion:'success',started_at:time(15),completed_at:time(25)}];
 if(['v2-normal','v2-request-v1-receipt'].includes(kind)){const q=JSON.parse(issue.body);q.schema='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2';issue.body=JSON.stringify(q);}
 if(['v2-normal','v1-request-v2-receipt'].includes(kind)){receipt.schema='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2';comment.body=['<!-- independent-cas-refresh-preflight:'+requestId+' -->','Read-only receipt','```json',JSON.stringify(receipt),'```'].join('\n');}
 const receiptSha256=hash(Buffer.from(comment.body));
 if(kind==='author')comment.user.id++;
 if(kind==='body')comment.body+='tamper';
 if(kind==='run-id')run.id++;
 if(kind==='runner')jobs[0].runner_name='zgmini-pc-06';
 if(kind==='source')run.head_sha='b'.repeat(40);
 if(kind==='time')jobs[1].started_at=time(21);
 if(kind==='retry')run.run_attempt=2;
 if(kind==='issue-owner')issue.user.id++;
 if(kind==='workflow')run.path='other.yml';
 if(kind==='delivery')jobs[1].conclusion='failure';
 if(kind==='edited')comment.updated_at=time(21);
 if(kind==='owner-followup')issue.updated_at=time(40);
 if(kind==='closed'){issue.state='closed';issue.closed_at=time(45);issue.updated_at=time(45);}
 if(kind==='issue-time-before')issue.updated_at=time(19);
 if(kind==='issue-time-invalid')issue.updated_at='invalid';
 const args={issue,comment,run,jobs,requestId,issueNumber,commentId,runId,receiptSha256};
 if(['normal','v2-normal','owner-followup','closed'].includes(kind))assert.deepEqual(authenticateApprovalReceipt(args),receipt);
 else assert.throws(()=>authenticateApprovalReceipt(args),/REFRESH_APPROVAL_RECEIPT_UNVERIFIED/);
});

for(const current of [false,true])test('preflight exact unique source reads '+(current?'52':'32'),()=>{
 const seen=[];const checked={mode:current?'REFRESH_19_TO_19_CAS':'UPGRADE_16_TO_19_CAS',sourceSha:'a'.repeat(40),sharedOpsAuthPreimageFiles:Object.fromEntries(sharedOpsAuthFiles.map(p=>[p,hash(p)]))};
 const result=collectPreflightSourceHashes(checked,(sha,p)=>{assert.equal(sha,checked.sourceSha);seen.push(p);return Buffer.from(p);});
 const expected=current?contract.installSourceFiles:contract.legacyInstallSourceFiles;
 assert.deepEqual(seen,expected);assert.equal(new Set(seen).size,current?52:32);assert.deepEqual(Object.keys(result),expected);
});

import {sharedOpsAuthFilesV2 as expandedAuthPaths} from '../tools/shared-ops-install-approval.mjs';

for(const kind of ['normal','preimage-drift','target-drift','source-drift'])test('V2 approval evidence '+kind,()=>{
 const approval=approvalFixture(true);
 approval.expectedRunnerName='zgmini-pc-04';
 approval.externalRuntimeManifestPins={fixture:true};
 approval.files=Object.fromEntries([...new Set([...contract.legacyInstallSourceFiles,...expandedAuthPaths])].map(p=>[p,hash(p)]));
 approval.sharedOpsAuthPreimageFiles=Object.fromEntries(expandedAuthPaths.map(p=>[p,hash(p)]));
 const receipt={...structuredClone(approval),schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2',status:'PASS',requestId:'preflight-fixture',issueNumber:8122,runnerName:approval.expectedRunnerName,sourceFileHashes:{...approval.files},executionAuthorized:false,installationAuthorized:false};
 const p=expandedAuthPaths.at(-1);
 const args={receipt,approval,expectedPreflightRequestId:receipt.requestId,expectedPreflightIssueNumber:8122,readSource:(sha,rel)=>Buffer.from(rel),validateApproval:a=>{const copy={...a};delete copy.externalRuntimeManifestPins;return operationalValidate(copy);}};
 if(kind==='preimage-drift')receipt.sharedOpsAuthPreimageFiles[p]=hash('changed');
 if(kind==='target-drift')receipt.sourceFileHashes[p]=hash('changed');
 if(kind==='source-drift')args.readSource=(sha,rel)=>Buffer.from(rel===p?'changed':rel);
 if(kind==='normal'){const out=bindProtectedAuthApprovalEvidence(args);assert.equal(Object.keys(out.candidate.sharedOpsAuthPreimageFiles).length,31);assert.equal(out.installationAuthorized,false);}
 else assert.throws(()=>bindProtectedAuthApprovalEvidence(args),/REFRESH_APPROVAL_EVIDENCE_INVALID/);
});

import {planSharedOpsAuthExpansion} from '../tools/shared-ops-install-approval.mjs';
function installedV2Fixture(){
 const before=Object.fromEntries(expandedAuthPaths.map(p=>[p,hash('old:'+p)]));
 const after=Object.fromEntries(expandedAuthPaths.map(p=>[p,p.startsWith('controller/')?before[p]:hash('new:'+p)]));
 const manifest={schema:'ZGMINI_SHARED_OPS_AUTH_V2',files:expandedAuthPaths.map(path=>({path,sha256:before[path]}))};
 const installed={sharedOpsAuthManifest:manifest,sharedOpsAuthManifestSha256:hash(JSON.stringify(manifest))};
 return {before,after,installed,approval:{mode:'REFRESH_19_TO_19_CAS',files:after,sharedOpsAuthPreimageFiles:before}};
}
test('V2 same-generation refresh verifies all 31 prior pins',()=>{
 const f=installedV2Fixture(),plan=planSharedOpsAuthExpansion({...f,readDigest:p=>f.before[p],hash});
 assert.equal(plan.entries.length,31);assert.equal(plan.manifest.schema,'ZGMINI_SHARED_OPS_AUTH_V2');
 assert.equal(plan.entries.filter(e=>e.action==='CREATE').length,0);
 assert.equal(plan.manifestSha256,hash(JSON.stringify(plan.manifest)));
});
test('V2 installed manifest rejects V1 downgrade',()=>{
 const f=installedV2Fixture();
 const approval={files:Object.fromEntries(sharedOpsAuthFiles.map(p=>[p,f.after[p]])),sharedOpsAuthPreimageFiles:Object.fromEntries(sharedOpsAuthFiles.map(p=>[p,f.before[p]]))};
 assert.throws(()=>planSharedOpsAuthInstall({approval,installed:f.installed,readDigest:p=>f.before[p],hash}),/INSTALL_SHARED_AUTH_PREIMAGE_INVALID/);
});
test('V2 same-generation refresh rejects missing or changed prior pin',()=>{
 const f=installedV2Fixture(),p=expandedAuthPaths.at(-1);
 for(const value of [null,hash('changed')]){
  const pins={...f.before,[p]:value};
  assert.throws(()=>planSharedOpsAuthExpansion({approval:{...f.approval,sharedOpsAuthPreimageFiles:pins},installed:f.installed,readDigest:rel=>pins[rel],hash}),/INSTALL_SHARED_AUTH_EXPANSION_INVALID/);
 }
});
test('V2 installed preflight reads exact 31 real files and denies V1',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'auth-v2-preflight-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const f=installedV2Fixture();
 for(const p of expandedAuthPaths){const file=path.join(root,p);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'old:'+p);}
 assert.deepEqual(collectSharedOpsAuthPreimage(root,f.installed,undefined,{expand:true}),f.before);
 assert.throws(()=>collectSharedOpsAuthPreimage(root,f.installed),/INSTALL_SHARED_AUTH_PREIMAGE_INVALID/);
 fs.writeFileSync(path.join(root,expandedAuthPaths.at(-1)),'tampered');
 assert.throws(()=>collectSharedOpsAuthPreimage(root,f.installed,undefined,{expand:true}),/INSTALL_SHARED_AUTH_PREIMAGE_INVALID/);
});
