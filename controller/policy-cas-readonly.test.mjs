import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectPolicyCas} from './policy-cas-readonly.mjs';

const policy={schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V1',enabled:true,workflowId:123,workflowBlobSha:'a'.repeat(40),workflowPath:'.github/workflows/ci-approval-controller-b.yml'};
function fixture({manifest={sourceSha:'b'.repeat(40),ciControllerBPolicy:policy},links=1,alias=false,changed=false}={}){
 const bytes=Buffer.from(JSON.stringify(manifest));
 const stat={isFile:()=>true,isSymbolicLink:()=>false,nlink:links,size:bytes.length,dev:1,ino:2,mtimeMs:3,ctimeMs:4};
 let reads=0,closed=0;
 return {bytes,get closed(){return closed},lstatSync(p){return p.endsWith('.json')?stat:{isDirectory:()=>true,isSymbolicLink:()=>alias}},openSync(){return 7},fstatSync(){return {...stat,mtimeMs:changed&&++reads>1?9:3}},readFileSync(){return bytes},closeSync(){closed++}};
}
test('fixed observation returns only expected identifiers',()=>{
 const f=fixture(),r=inspectPolicyCas(f);
 assert.equal(r.status,'PASS');
 assert.deepEqual(r.policyCas,{sourceSha:'b'.repeat(40),installedManifestSha256:createHash('sha256').update(f.bytes).digest('hex'),workflowId:123,workflowBlobSha:'a'.repeat(40)});
 assert.equal(r.executionAuthorized,false);assert.equal(r.operationalWrites,0);assert.equal(f.closed,1);
});
for(const [name,options] of Object.entries({hardlink:{links:2},alias:{alias:true},changed:{changed:true},badSource:{manifest:{sourceSha:'bad',ciControllerBPolicy:policy}},extraPolicy:{manifest:{sourceSha:'b'.repeat(40),ciControllerBPolicy:{...policy,extra:true}}}})){
 test('reject '+name,()=>{const r=inspectPolicyCas(fixture(options));assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.policyCas,null);assert.equal(r.executionAuthorized,false);});
}
