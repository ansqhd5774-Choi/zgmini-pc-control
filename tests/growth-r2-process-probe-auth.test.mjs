import test from 'node:test';
import assert from 'node:assert/strict';
import {
 authenticateProcess,SCHEMA,TITLE,ROLE_OPERATION
} from '../tools/pc-process-inventory-readonly.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control';
const env={GITHUB_REPOSITORY:REPO,GITHUB_ACTOR:'ansqhd5774-Choi',
 GITHUB_EVENT_NAME:'issues',GITHUB_RUN_ID:'49100000000',GITHUB_RUN_ATTEMPT:'1'};
function event(probe='growth-r2-public-readonly'){
 const request={schema:SCHEMA,operation:ROLE_OPERATION,
  requestId:'22370000-0000-4000-8000-202612120001',role:'operating',probe};
 return {action:'opened',repository:{full_name:REPO,private:true},
  issue:{number:7001,user:{login:'ansqhd5774-Choi'},title:TITLE,
   body:JSON.stringify(request)}};
}
test('Growth R2 public readback is admitted only through the fixed operating A probe',()=>{
 const admitted=authenticateProcess(event(),env,'operating');
 assert.equal(admitted.growthR2PublicReadonly,true);
 assert.equal(admitted.role,'operating');
 assert.throws(()=>authenticateProcess(event(),env,'handoff'));
});
test('Growth R2 probe rejects altered probe names, arbitrary fields and paths',()=>{
 for(const bad of [
  event('growth-r2-public-readonly;cmd'),
  event('growth-r2-public-readonly-other'),
  {...event(),issue:{...event().issue,body:JSON.stringify({
   ...JSON.parse(event().issue.body),path:'E:/private'
  })}}
 ])assert.throws(()=>authenticateProcess(bad,env,'operating'));
});
test('ordinary process inventory remains unchanged when Growth probe is absent',()=>{
 const admitted=authenticateProcess(event('w01-public-v2-readonly'),env,'operating');
 assert.equal(admitted.w01PublicV2Readonly,true);
 assert.equal(admitted.growthR2PublicReadonly,undefined);
});
