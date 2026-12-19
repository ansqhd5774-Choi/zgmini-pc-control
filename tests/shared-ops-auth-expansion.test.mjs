import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {sharedOpsAuthFiles,sharedOpsAuthFilesV2,planSharedOpsAuthExpansion,verifySharedOpsAuthExpansionRecovery} from '../tools/shared-ops-install-approval.mjs';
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
