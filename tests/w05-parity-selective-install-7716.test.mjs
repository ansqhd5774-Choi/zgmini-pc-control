import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {manifestFingerprint,validateControllerSelectivePin,validateControllerOnlyInstallDelta}
 from '../tools/maintenance-contract.mjs';
const target='29e4c7bb418c8e424b5738afb431c0df91f011e9',installed='32ffa23f39c49a369be5e2569b01229cb75264b7';
const main='bfdc3c80717c8af49080aed67024e22a41ed181a';
const manifest=JSON.parse(readFileSync(new URL('../approvals/controller-updates/'+target+'.json',import.meta.url)));
const pin=JSON.parse(readFileSync(new URL('../approvals/controller-selective-targets/'+target+'.json',import.meta.url)));
test('#7716 selected Controller B only adds exact W05 diagnostic projection module',()=>{
 assert.equal(manifest.schema,'ZGMINI_PC_UPDATE_V1');
 assert.equal(manifest.installedSha,installed);
 assert.equal(manifest.targetSha,target);
 assert.equal(manifest.controllerOnlyInstall,true);
 assert.equal(manifest.purpose,'pc-controller-maintenance');
 assert.deepEqual(manifest.allowFiles,[{path:'controller/common.mjs',
 sha256:'ffaeed681c479c8a7c718960067bcbb085feee9e29c21258721e612374976b1c'}]);
 assert.equal(manifest.checks.manifestSha256,manifestFingerprint(manifest.allowFiles).sha256);
 assert.equal(manifest.checks.status,'PASS');
 assert.equal(validateControllerSelectivePin(manifest,pin),true);
 assert.equal(validateControllerOnlyInstallDelta(['controller/common.mjs'],manifest.allowFiles),true);
 assert.equal(manifest.selectiveSource.mainSha,main);
 assert.deepEqual(manifest.selectiveSource.customPaths,['controller/common.mjs']);
 assert.equal(manifest.backup.rollback.sha,installed);
 assert.equal(manifest.postOperation,'core-status');
 assert.equal(manifest.approval.ref,'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/7830');
});
test('#7716 selected Controller overlay cannot silently add unrelated files',()=>{
 assert.throws(()=>validateControllerOnlyInstallDelta(['controller/common.mjs','controller/operations.mjs'],manifest.allowFiles),/ALLOWFILE_DIFF_MISMATCH/);
 assert.throws(()=>validateControllerSelectivePin(manifest,{...pin,sourceMainSha:'0'.repeat(40)}),/SELECTIVE_PIN_MISMATCH/);
 assert.throws(()=>validateControllerSelectivePin(manifest,{...pin,allowFiles:[...pin.allowFiles,{path:'config/operations.json',sha256:'0'.repeat(64)}]}),/SELECTIVE_PIN_MISMATCH/);
});
