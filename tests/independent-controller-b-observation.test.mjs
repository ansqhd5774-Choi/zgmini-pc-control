import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {observeIndependentControllerB} from '../tools/independent-controller-b-observation.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const files=['maintenance-contract.mjs','maintenance-apply.mjs','maintenance-agent.mjs','maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs','source-bundle-register.mjs'].map(x=>'tools/'+x);
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-b-'));
 fs.mkdirSync(path.join(root,'tools'));
 const m={sourceSha:'a'.repeat(40),files:{},ciControllerBPolicy:{schema:'ZGMINI_CI_CONTROLLER_B_POLICY_V1',workflowId:'fixed',workflowBlobSha:'b'.repeat(40)}};
 for(const [i,f] of files.entries()){const bytes=Buffer.from('source '+i);fs.writeFileSync(path.join(root,f),bytes);m.files[f]=hash(bytes);}
 const bytes=Buffer.from(JSON.stringify(m));fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),bytes);
 return {root,manifest:m,expectedManifestSha256:hash(bytes),cleanup:()=>fs.rmSync(root,{recursive:true,force:true})};
}
test('fixed local Controller B observation does not authorize effects',()=>{
 const f=fixture();try{
  const r=observeIndependentControllerB(f);
  assert.equal(r.status,'OBSERVED');assert.equal(r.matchingRuntimeFiles,7);
  assert.equal(r.executionAuthorized,false);assert.equal(r.operationalWrites,0);
 }finally{f.cleanup();}
});
test('reject manifest mismatch',()=>{
 const f=fixture();try{assert.equal(observeIndependentControllerB({...f,expectedManifestSha256:'0'.repeat(64)}).status,'UNKNOWN');}finally{f.cleanup();}
});
test('reject runtime byte drift',()=>{
 const f=fixture();try{fs.writeFileSync(path.join(f.root,files[0]),'tampered');assert.equal(observeIndependentControllerB(f).code,'RUNTIME_HASH_MISMATCH');}finally{f.cleanup();}
});
test('reject missing Controller B policy',()=>{
 const f=fixture();try{delete f.manifest.ciControllerBPolicy;const bytes=Buffer.from(JSON.stringify(f.manifest));fs.writeFileSync(path.join(f.root,'MAINTENANCE_INSTALL.json'),bytes);assert.equal(observeIndependentControllerB({...f,expectedManifestSha256:hash(bytes)}).code,'CONTROLLER_B_POLICY_ABSENT');}finally{f.cleanup();}
});
test('reject symlinked runtime file',()=>{
 const f=fixture();try{const p=path.join(f.root,files[0]);const target=path.join(f.root,'target');fs.renameSync(p,target);try{fs.symlinkSync(target,p);}catch(e){if(e.code==='EPERM')return;throw e;}assert.equal(observeIndependentControllerB(f).status,'UNKNOWN');}finally{f.cleanup();}
});
