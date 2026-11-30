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
