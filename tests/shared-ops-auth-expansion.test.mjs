import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {sharedOpsAuthFiles,sharedOpsAuthFilesV2,planSharedOpsAuthInstall,planSharedOpsAuthExpansion,verifySharedOpsAuthExpansionRecovery} from '../tools/shared-ops-install-approval.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
function fixture(){
 const before=Object.fromEntries(sharedOpsAuthFilesV2.map(p=>[p,sharedOpsAuthFiles.includes(p)?hash(p):null]));
 const files=Object.fromEntries(sharedOpsAuthFilesV2.map(p=>[p,p.startsWith('controller/')?before[p]:hash(p+'new')]));
 const prior={schema:'ZGMINI_SHARED_OPS_AUTH_V1',files:sharedOpsAuthFiles.map(path=>({path,sha256:before[path]}))};
 return {approval:{mode:'REFRESH_19_TO_19_CAS',files,sharedOpsAuthPreimageFiles:{...before}},installed:{sharedOpsAuthManifest:prior,sharedOpsAuthManifestSha256:hash(JSON.stringify(prior))},readDigest:p=>before[p],hash,before};
}
test('expansion preserves V1 and creates ordered 31-file V2',()=>{const f=fixture(),p=planSharedOpsAuthExpansion(f);assert.equal(p.manifest.files.length,31);assert.equal(f.installed.sharedOpsAuthManifest.files.length,20);assert.deepEqual(p.manifest.files.map(x=>x.path),sharedOpsAuthFilesV2);assert.equal(p.entries.filter(x=>x.action==='CREATE').length,11);});
test('expansion rejects missing pin, changed bytes and reordered prior',()=>{for(const change of [f=>delete f.approval.sharedOpsAuthPreimageFiles[sharedOpsAuthFilesV2.at(-1)],f=>f.before[sharedOpsAuthFiles[0]]=hash('drift'),f=>{f.installed.sharedOpsAuthManifest.files.reverse();f.installed.sharedOpsAuthManifestSha256=hash(JSON.stringify(f.installed.sharedOpsAuthManifest));}]){const f=fixture();change(f);assert.throws(()=>planSharedOpsAuthExpansion(f),/EXPANSION_INVALID/);}});
test('expansion recovery requires exact preimage and backup',()=>{const f=fixture(),plan=planSharedOpsAuthExpansion(f);const args={plan,readDigest:f.readDigest,readBackupDigest:f.readDigest,phase:'PREIMAGE'};assert.equal(verifySharedOpsAuthExpansionRecovery(args),true);assert.equal(verifySharedOpsAuthExpansionRecovery({...args,readBackupDigest:()=>null}),false);assert.equal(verifySharedOpsAuthExpansionRecovery({...args,phase:'POSTIMAGE'}),false);});

function firstFixture(){
 const f=fixture();f.installed={};
 for(const p of sharedOpsAuthFilesV2)if(!p.startsWith('controller/')){f.before[p]=null;f.approval.sharedOpsAuthPreimageFiles[p]=null;}
 return f;
}
test('first V2 admits exactly 30 CREATE, 1 KEEP and zero REPLACE',()=>{
 const f=firstFixture(),p=planSharedOpsAuthExpansion(f);
 assert.equal(p.manifest.schema,'ZGMINI_SHARED_OPS_AUTH_V2');
 assert.deepEqual(p.entries.map(e=>e.path),sharedOpsAuthFilesV2);
 for(const [action,count] of [['CREATE',30],['KEEP',1],['REPLACE',0]])assert.equal(p.entries.filter(e=>e.action===action).length,count);
 assert.ok(p.entries.filter(e=>e.action==='KEEP').every(e=>e.path.startsWith('controller/')));
});
test('first V2 rejects orphan manifest, orphan digest, null fields and existing non-controller bytes',()=>{
 for(const change of [f=>f.installed.sharedOpsAuthManifest=fixture().installed.sharedOpsAuthManifest,f=>f.installed.sharedOpsAuthManifestSha256=hash('orphan'),f=>f.installed.sharedOpsAuthManifest=null,f=>f.installed.sharedOpsAuthManifestSha256=null,f=>{const p=sharedOpsAuthFilesV2.find(p=>!p.startsWith('controller/'));f.before[p]=f.approval.sharedOpsAuthPreimageFiles[p]=hash('existing');},f=>{const p=sharedOpsAuthFilesV2.find(p=>p.startsWith('controller/'));f.before[p]=f.approval.sharedOpsAuthPreimageFiles[p]=null;},f=>{const p=sharedOpsAuthFilesV2.find(p=>p.startsWith('controller/'));f.approval.files[p]=hash('replacement');}]){
  const f=firstFixture();change(f);assert.throws(()=>planSharedOpsAuthExpansion(f),/EXPANSION_INVALID/);
 }
});
test('existing V2 remains compatible and rejects truncated V2 approval',()=>{
 const f=fixture(),p=planSharedOpsAuthExpansion(f);
 f.installed={sharedOpsAuthManifest:p.manifest,sharedOpsAuthManifestSha256:p.manifestSha256};
 for(const e of p.entries)f.before[e.path]=f.approval.sharedOpsAuthPreimageFiles[e.path]=e.after;
 assert.ok(planSharedOpsAuthExpansion(f).entries.every(e=>e.action==='KEEP'));
 for(const path of sharedOpsAuthFilesV2.filter(p=>!sharedOpsAuthFiles.includes(p)))delete f.approval.sharedOpsAuthPreimageFiles[path];
 assert.throws(()=>planSharedOpsAuthExpansion(f),/EXPANSION_INVALID/);
});

test('V1 planner refuses installed V2 even with complete V1 pins',()=>{
 const f=fixture(),p=planSharedOpsAuthExpansion(f);
 f.installed={sharedOpsAuthManifest:p.manifest,sharedOpsAuthManifestSha256:p.manifestSha256};
 f.approval.sharedOpsAuthPreimageFiles=Object.fromEntries(sharedOpsAuthFiles.map(path=>[path,f.approval.files[path]]));
 for(const path of sharedOpsAuthFiles)f.before[path]=f.approval.files[path];
 assert.throws(()=>planSharedOpsAuthInstall(f),/PREIMAGE_INVALID/);
});

import {sharedOpsAuthFilesV3,planSharedOpsAuthHistoricalExpansion,verifySharedOpsAuthHistoricalRecovery} from '../tools/shared-ops-install-approval.mjs';
function historicalFixture(){
 const before=Object.fromEntries(sharedOpsAuthFilesV3.map(p=>[p,sharedOpsAuthFilesV2.includes(p)?hash(p):null]));
 const files=Object.fromEntries(sharedOpsAuthFilesV3.map(p=>[p,p.startsWith('controller/')?before[p]:hash(p+'new')]));
 const prior={schema:'ZGMINI_SHARED_OPS_AUTH_V2',files:sharedOpsAuthFilesV2.map(path=>({path,sha256:before[path]}))};
 return {approval:{mode:'REFRESH_19_TO_19_CAS',files,sharedOpsAuthPreimageFiles:{...before}},installed:{sharedOpsAuthManifest:prior,sharedOpsAuthManifestSha256:hash(JSON.stringify(prior))},readDigest:p=>before[p],hash,before};
}
test('V3 preserves ordered V2 prefix and creates five protected dependencies',()=>{
 const f=historicalFixture(),p=planSharedOpsAuthHistoricalExpansion(f);
 assert.equal(p.manifest.schema,'ZGMINI_SHARED_OPS_AUTH_V3');
 assert.equal(p.entries.length,36);
 assert.deepEqual(p.entries.slice(0,31).map(e=>e.path),sharedOpsAuthFilesV2);
 assert.equal(p.entries.filter(e=>e.action==='CREATE').length,5);
 assert.equal(f.installed.sharedOpsAuthManifest.files.length,31);
});
test('V3 denies missing pins, drift and unapproved existing new files',()=>{
 for(const change of [f=>delete f.approval.sharedOpsAuthPreimageFiles[sharedOpsAuthFilesV3.at(-1)],f=>f.before[sharedOpsAuthFilesV2[0]]=hash('drift'),f=>{const p=sharedOpsAuthFilesV3.at(-1);f.before[p]=f.approval.sharedOpsAuthPreimageFiles[p]=hash('unexpected');}]){
  const f=historicalFixture();change(f);assert.throws(()=>planSharedOpsAuthHistoricalExpansion(f),/EXPANSION_INVALID/);
 }
});
test('V3 recovery requires exact preimage, postimage and backup',()=>{
 const f=historicalFixture(),plan=planSharedOpsAuthHistoricalExpansion(f);
 const args={plan,readDigest:f.readDigest,readBackupDigest:f.readDigest,phase:'PREIMAGE'};
 assert.equal(verifySharedOpsAuthHistoricalRecovery(args),true);
 assert.equal(verifySharedOpsAuthHistoricalRecovery({...args,readBackupDigest:()=>null}),false);
 assert.equal(verifySharedOpsAuthHistoricalRecovery({...args,phase:'POSTIMAGE',readDigest:p=>f.approval.files[p]}),true);
 assert.equal(verifySharedOpsAuthHistoricalRecovery({...args,phase:'POSTIMAGE'}),false);
});

import {collectSharedOpsAuthPreimage} from '../tools/independent-cas-install.mjs';
import {validSharedOpsAuthPreimage,collectPreflightSourceHashes,bindProtectedAuthApprovalEvidence} from '../tools/independent-cas-refresh-preflight-report.mjs';
const preflightV2='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2';
const preflightV3='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V3';
test('preflight collects exact V2 and V3 pins from installed V2',()=>{
 const f=historicalFixture();
 for(const [options,paths,schema] of [[{expand:true},sharedOpsAuthFilesV2,preflightV2],[{historical:true},sharedOpsAuthFilesV3,preflightV3]]){
  const pins=collectSharedOpsAuthPreimage('',f.installed,f.readDigest,options);
  assert.deepEqual(Object.keys(pins),paths);
  assert.equal(validSharedOpsAuthPreimage(pins,schema),true);
  assert.deepEqual(pins,Object.fromEntries(paths.map(p=>[p,f.before[p]])));
 }
});
test('V3 preflight rejects tampered V2 manifest and missing digest',()=>{
 const f=historicalFixture();
 f.installed.sharedOpsAuthManifest.files[0].sha256=hash('tampered');
 assert.throws(()=>collectSharedOpsAuthPreimage('',f.installed,f.readDigest,{historical:true}),/INSTALL_SHARED_AUTH_PREIMAGE_INVALID/);
 const g=historicalFixture();
 delete g.before[sharedOpsAuthFilesV3.at(-1)];
 assert.throws(()=>collectSharedOpsAuthPreimage('',g.installed,g.readDigest,{historical:true}),/INSTALL_SHARED_AUTH_PREIMAGE_INVALID/);
});
test('V3 receipt binds exact source hashes and pins without granting authority',()=>{
 const f=historicalFixture(),readSource=(_sha,p)=>Buffer.from(p);
 const receipt={schema:preflightV3,status:'PASS',mode:'REFRESH_19_TO_19_CAS',executionAuthorized:false,installationAuthorized:false,requestId:'test-request',issueNumber:1,sourceSha:'test-source',runnerName:'zgmini-pc-01',sharedOpsAuthPreimageFiles:{...f.before}};
 const approval={mode:receipt.mode,sourceSha:receipt.sourceSha,expectedRunnerName:receipt.runnerName};
 for(const k of ['preimageManifestSha256','preimageSourceSha256','preimageBundleManifestSha256','receiptPathAclSha256','preimageBundleFiles','externalRuntimeManifestPins'])approval[k]=receipt[k]=hash(k);
 receipt.sourceFileHashes=collectPreflightSourceHashes(receipt,readSource);
 const args={receipt,approval,expectedPreflightRequestId:receipt.requestId,expectedPreflightIssueNumber:1,readSource,validateApproval:c=>{assert.deepEqual(c.sharedOpsAuthPreimageFiles,f.before);assert.deepEqual(c.files,receipt.sourceFileHashes);}};
 const bound=bindProtectedAuthApprovalEvidence(args);
 assert.equal(bound.executionAuthorized,false);
 assert.equal(bound.installationAuthorized,false);
 delete receipt.sharedOpsAuthPreimageFiles[sharedOpsAuthFilesV3.at(-1)];
 assert.throws(()=>bindProtectedAuthApprovalEvidence(args),/REFRESH_PREFLIGHT_RESULT_INVALID/);
});
