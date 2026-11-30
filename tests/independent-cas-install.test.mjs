import test from 'node:test';
import assert from 'node:assert/strict';
import {validateInstallApproval,installSourceFiles,main} from '../tools/independent-cas-install.mjs';
const good=()=>({schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',approved:true,scope:'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION',sourceSha:'a'.repeat(40),preimageManifestSha256:'b'.repeat(64),preimageSourceSha256:'c'.repeat(64),receiptPathAclSha256:'d'.repeat(64),requestId:'12345678-1234-4234-8234-123456789abc',files:Object.fromEntries(installSourceFiles.map(p=>[p,'e'.repeat(64)]))});
test('operator installation binds all transitive source and exact preimage',()=>assert.equal(validateInstallApproval(good()).approved,true));
test('unapproved, missing trust pin, alias path and omitted dependency are rejected',()=>{
 for(const mutate of [a=>a.approved=false,a=>delete a.receiptPathAclSha256,a=>a.files['../escape.mjs']='f'.repeat(64),a=>delete a.files['tools/independent-cas-bundle-verifier.mjs'],a=>delete a.files['watchdog-b/upgrade.mjs'],a=>a.requestId='reused']){
  const a=good();mutate(a);assert.throws(()=>validateInstallApproval(a));
 }
});
test('Actions cannot invoke operator prepare or installation',async()=>{
 const prior=process.env.GITHUB_ACTIONS;try{process.env.GITHUB_ACTIONS='true';await assert.rejects(main(['--prepare']),/INSTALL_OPERATOR_ONLY/);}finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}
});

import {createHash} from 'node:crypto';
import {legacyIndependentCasFiles,validateTenModuleUpgradePreimage} from '../tools/independent-cas-install.mjs';
const digest=x=>createHash('sha256').update(x).digest('hex');
function legacyPreimage(){
 const files=Object.fromEntries(legacyIndependentCasFiles.map((p,i)=>[p,String(i+1).repeat(64).slice(0,64)]));
 const bundle={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:legacyIndependentCasFiles.map(path=>({path,sha256:files[path]}))};
 const manifest={independentCasPolicy:{schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',
  scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',
  repositoryId:1442936296,ownerId:327938088,bundleManifest:bundle,
  bundleManifestSha256:digest(Buffer.from(JSON.stringify(bundle))),receiptPathAclSha256:'f'.repeat(64)}};
 return {manifest,files};
}
test('ten-module to eleven-module upgrade requires the exact ordered installed bundle preimage',()=>{
 const {manifest,files}=legacyPreimage();
 assert.equal(validateTenModuleUpgradePreimage(manifest,files,false),true);
 assert.equal(validateTenModuleUpgradePreimage(manifest,Object.fromEntries(Object.entries(files).reverse()),false),true);
 assert.equal(validateTenModuleUpgradePreimage(manifest,files,true),false);
});
test('upgrade preimage fails closed on a missing, reordered, extra, or drifted module',()=>{
 const {manifest,files}=legacyPreimage();
 const missing={...files};delete missing[legacyIndependentCasFiles[0]];
 assert.equal(validateTenModuleUpgradePreimage(manifest,missing,false),false);
 const reordered={...manifest,independentCasPolicy:{...manifest.independentCasPolicy,
  bundleManifest:{...manifest.independentCasPolicy.bundleManifest,
   files:[...manifest.independentCasPolicy.bundleManifest.files].reverse()}}};
 reordered.independentCasPolicy.bundleManifestSha256=digest(Buffer.from(JSON.stringify(reordered.independentCasPolicy.bundleManifest)));
 assert.equal(validateTenModuleUpgradePreimage(reordered,files,false),false);
 const drifted={...files,[legacyIndependentCasFiles[1]]:'0'.repeat(64)};
 assert.equal(validateTenModuleUpgradePreimage(manifest,drifted,false),false);
 assert.equal(validateTenModuleUpgradePreimage({...manifest,independentCasPolicy:{
  ...manifest.independentCasPolicy,bundleManifest:{...manifest.independentCasPolicy.bundleManifest,
   files:[...manifest.independentCasPolicy.bundleManifest.files,{path:'extra.mjs',sha256:'a'.repeat(64)}]}}},
  files,false),false);
});
test('upgrade approval requires ten-file preimage pins; initial approval remains compatible',()=>{
 const {manifest,files}=legacyPreimage();
 const a={...good(),mode:'UPGRADE_10_TO_11',
  preimageBundleManifestSha256:manifest.independentCasPolicy.bundleManifestSha256,
  preimageBundleFiles:files};
 assert.equal(validateInstallApproval(a).mode,'UPGRADE_10_TO_11');
 for(const mutate of [x=>delete x.preimageBundleFiles[legacyIndependentCasFiles[0]],
  x=>x.preimageBundleManifestSha256='z'.repeat(64),x=>x.mode='UNKNOWN']){
  const bad={...a,preimageBundleFiles:{...a.preimageBundleFiles}};mutate(bad);
  assert.throws(()=>validateInstallApproval(bad));
 }
 assert.equal(validateInstallApproval(good()).approved,true);
});
test('upgrade prepare is operator-only and performs no Actions-host preparation',async()=>{
 const prior=process.env.GITHUB_ACTIONS;
 try{process.env.GITHUB_ACTIONS='true';await assert.rejects(main(['--prepare-upgrade']),/INSTALL_OPERATOR_ONLY/);}
 finally{if(prior===undefined)delete process.env.GITHUB_ACTIONS;else process.env.GITHUB_ACTIONS=prior;}
});

test('upgrade source pin set includes the new Controller B observation module',()=>{
 assert.ok(installSourceFiles.includes('tools/independent-controller-b-observation.mjs'));
});
