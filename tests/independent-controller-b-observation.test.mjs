import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {observeIndependentControllerB,controllerBObservationResult} from '../tools/independent-controller-b-observation.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const files=['maintenance-contract.mjs','maintenance-apply.mjs','maintenance-agent.mjs','maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs','source-bundle-register.mjs'].map(x=>'tools/'+x);
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-b-'));
 fs.mkdirSync(path.join(root,'tools'));
 const m={sourceSha:'a'.repeat(40),files:{},ciControllerBPolicy:{schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',enabled:true,
  workflowId:430972394,workflowBlobSha:'d56e7feeeadeb96b5229c324fb6cdb2cbd92e052',
  workflowPath:'.github/workflows/ci-approval-controller-b.yml',repositoryVisibility:'public',
  installedSha:'66b8a66c6112441576917e0ac9fbe4d39cbd5eea',
  targetSha:'15c109dcc2e64a9d2d443f50efc7fe4ce06ff807',
  manifestSha256:'8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a'}};
 for(const [i,f] of files.entries()){const bytes=Buffer.from('source '+i);fs.writeFileSync(path.join(root,f),bytes);m.files[f]=hash(bytes);}
 const bytes=Buffer.from(JSON.stringify(m));fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),bytes);
 return {root,manifest:m,expectedManifestSha256:hash(bytes),cleanup:()=>fs.rmSync(root,{recursive:true,force:true})};
}
test('fixed local Controller B observation does not authorize effects',()=>{
 const f=fixture();try{
  const r=observeIndependentControllerB(f);
  assert.equal(r.status,'OBSERVED');assert.equal(r.matchingRuntimeFiles,7);
  assert.equal(r.executionAuthorized,false);assert.equal(r.operationalWrites,0);
  assert.equal(r.workflowReferenceState,'RETIRED_REFERENCE_ONLY');
  const classified=controllerBObservationResult(r);
  assert.equal(classified.status,'UNKNOWN');assert.equal(classified.code,'CONTROLLER_B_WORKFLOW_REFERENCE_RETIRED');
  assert.equal(classified.executionAuthorized,false);assert.deepEqual(classified.observation,r);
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

test('accepts the numeric workflow ID and exact installed Public V2 policy shape',()=>{
 const f=fixture();try{
  const r=observeIndependentControllerB(f);
  assert.equal(r.status,'OBSERVED');assert.equal(r.workflowId,430972394);
  assert.equal(typeof r.workflowId,'number');
 }finally{f.cleanup();}
});
test('rejects string workflow ID, wrong workflow, stale source pin, and unknown policy keys',()=>{
 for(const mutate of [
  p=>p.workflowId='430972394',p=>p.workflowId=1,
  p=>p.workflowPath='.github/workflows/other.yml',p=>p.workflowBlobSha='c'.repeat(40),
  p=>p.targetSha='a'.repeat(40),p=>p.extra='unexpected'
 ]){
  const f=fixture();try{
   mutate(f.manifest.ciControllerBPolicy);
   const bytes=Buffer.from(JSON.stringify(f.manifest));
   fs.writeFileSync(path.join(f.root,'MAINTENANCE_INSTALL.json'),bytes);
   assert.equal(observeIndependentControllerB({...f,expectedManifestSha256:hash(bytes)}).code,'CONTROLLER_B_POLICY_INVALID');
  }finally{f.cleanup();}
 }
});

test('retired Controller B workflow reference is recorded but never reported as live readiness',()=>{
 const f=fixture();try{
  const observed=observeIndependentControllerB(f);
  const result=controllerBObservationResult(observed);
  assert.equal(observed.status,'OBSERVED');
  assert.equal(result.status,'UNKNOWN');
  assert.equal(result.code,'CONTROLLER_B_WORKFLOW_REFERENCE_RETIRED');
  assert.equal(result.executionAuthorized,false);
 }finally{f.cleanup();}
});
