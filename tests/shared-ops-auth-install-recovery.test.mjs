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
