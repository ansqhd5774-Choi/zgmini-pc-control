import test from 'node:test';
import assert from 'node:assert/strict';
import {createInstallApprovalContract,sharedOpsAuthFiles,sharedOpsAuthFilesV2} from '../shared-ops-install-approval.mjs';
const pin='a'.repeat(64),cas=Array.from({length:19},(_,i)=>'cas/'+i);
const contract=enableSharedAuthV2=>createInstallApprovalContract({need:(ok,code)=>{if(!ok)throw Error(code);},independentControllerEnabled:()=>false,independentCasFiles:cas,validIndependentRuntimeManifestPins:()=>false,enableSharedAuthV2});
const pins=paths=>Object.fromEntries(paths.map(p=>[p,pin]));
const fixture=(c,kind)=>({schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',scope:'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION',mode:'REFRESH_19_TO_19_CAS',sourceSha:'a'.repeat(40),preimageManifestSha256:pin,preimageSourceSha256:pin,receiptPathAclSha256:pin,requestId:'12345678-1234-4234-8234-123456789abc',preimageBundleManifestSha256:pin,preimageBundleFiles:pins(cas),files:pins(kind==='legacy'?c.legacyInstallSourceFiles:kind==='v1'?c.installSourceFiles:c.installSourceFilesV2),...(kind==='v2'?{sharedOpsAuthSchema:'ZGMINI_SHARED_OPS_AUTH_V2'}:{})});
for(const kind of ['legacy','v1'])test('historical '+kind+' accepted in both modes',()=>{for(const enabled of [false,true]){const c=contract(enabled),a=fixture(c,kind);assert.equal(c.validateInstallApproval(a),a);}});
test('explicit V1 accepted',()=>{const c=contract(false),a=fixture(c,'v1');a.sharedOpsAuthSchema='ZGMINI_SHARED_OPS_AUTH_V1';assert.equal(c.validateInstallApproval(a),a);});
test('complete V2 accepted only by enabled contract',()=>{const c=contract(true),a=fixture(c,'v2');assert.equal(c.validateInstallApproval(a),a);assert.throws(()=>contract(false).validateInstallApproval(a),/V2_DISABLED/);});
for(const [name,mutate] of [
 ['missing new file',a=>delete a.files[sharedOpsAuthFilesV2[22]]],
 ['missing old file',a=>delete a.files[sharedOpsAuthFiles[0]]],
 ['extra file',a=>a.files.extra=pin],
 ['missing schema',a=>delete a.sharedOpsAuthSchema],
 ['wrong schema',a=>a.sharedOpsAuthSchema='ZGMINI_SHARED_OPS_AUTH_V1'],
 ['unknown schema',a=>a.sharedOpsAuthSchema='V3'],
 ['wrong mode',a=>delete a.mode],
 ['newline hash',a=>a.files[sharedOpsAuthFilesV2[22]]+='\n'],
 ['nonstring hash',a=>a.files[sharedOpsAuthFilesV2[22]]=[pin]],
 ['substituted file',a=>{delete a.files[sharedOpsAuthFilesV2[22]];a.files.extra=pin;}],
 ['inherited pin',a=>{const p=sharedOpsAuthFilesV2[22];delete a.files[p];Object.setPrototypeOf(a.files,{[p]:pin});a.files.extra=pin;}]
])test('reject V2 '+name,()=>{const c=contract(true),a=fixture(c,'v2');mutate(a);assert.throws(()=>c.validateInstallApproval(a));});
test('explicit V1 cannot omit auth files',()=>{const c=contract(true),a=fixture(c,'legacy');a.sharedOpsAuthSchema='ZGMINI_SHARED_OPS_AUTH_V1';assert.throws(()=>c.validateInstallApproval(a),/FILE_SET/);});
test('V2 cannot use V1 file set',()=>{const c=contract(true),a=fixture(c,'v1');a.sharedOpsAuthSchema='ZGMINI_SHARED_OPS_AUTH_V2';assert.throws(()=>c.validateInstallApproval(a),/FILE_SET/);});
