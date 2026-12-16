import test from 'node:test';
import assert from 'node:assert/strict';
import {executeRecipe} from '../skills/recipe-execution-r1.mjs';
const skill=id=>({id,effectClass:'READ_ONLY',requiresApproval:false,idempotent:true,verification:{status:'PROD_VERIFIED'},failureRecovery:{maxRetries:1,retryableErrors:['TRANSPORT_ERROR']}});
const index={skills:['A','B','C'].map(skill)};
const recipe={schema:'ZGMINI_SHARED_SKILL_EXECUTION_R1',id:'test',steps:[
 {stepId:'a',skillId:'A',dependsOn:[],parallel:true,bindings:{x:{from:'input',key:'x'}},keyOutput:['v']},
 {stepId:'b',skillId:'B',dependsOn:[],parallel:true,bindings:{x:{from:'input',key:'x'}},keyOutput:['v']},
 {stepId:'c',skillId:'C',dependsOn:['a','b'],bindings:{a:{from:'a',key:'v'},b:{from:'b',key:'v'}},keyOutput:['v']}
]};
const adapter=run=>({effectClass:'READ_ONLY',parallelSafe:true,run,reuse:async()=>true});
const ok=v=>({status:'PASS',keyOutput:{v}});
const fixture=()=>({recipe,index,inputs:{x:2},adapters:{A:adapter(async x=>ok(x.x)),B:adapter(async x=>ok(x.x+1)),C:adapter(async x=>ok(x.a+x.b))}});
test('independent reads overlap, dependent input is bound, save after batches',async()=>{
 const f=fixture();let active=0,peak=0;const saved=[];
 for(const k of ['A','B']){const run=f.adapters[k].run;f.adapters[k].run=async x=>{active++;peak=Math.max(peak,active);await new Promise(r=>setTimeout(r,10));active--;return run(x);};}
 const r=await executeRecipe({...f,save:async x=>saved.push(x)});
 assert.equal(r.status,'PASS');assert.equal(peak,2);assert.equal(r.checkpoint.steps.c.keyOutput.v,5);assert.equal(saved.length,2);
});
test('failed stage only resumed, successful independent step reused',async()=>{
 const f=fixture();f.adapters.B.run=async()=>({status:'FAIL',failureClass:'LOGIC_OR_ENV_ERROR'});
 const a=await executeRecipe(f);assert.equal(a.checkpoint.steps.c.status,'BLOCKED_DEPENDENCY');
 f.adapters.B.run=async()=>ok(3);const b=await executeRecipe({...f,checkpoint:a.checkpoint});
 assert.equal(b.status,'PASS');assert.equal(b.metrics.reused,1);assert.equal(b.metrics.executed,2);
});
test('one transport retry only; policy error never retried',async()=>{
 const f=fixture();let n=0;f.adapters.A.run=async()=>{n++;return {status:'FAIL',failureClass:'TRANSPORT_ERROR'};};
 f.adapters.B.run=async()=>({status:'FAIL',failureClass:'POLICY_BLOCKED'});
 const r=await executeRecipe(f);assert.equal(n,2);assert.equal(r.metrics.retries,1);assert.equal(r.status,'INCOMPLETE');
});
test('changed inputs cannot reuse checkpoint',async()=>{
 const f=fixture(),r=await executeRecipe(f);
 await assert.rejects(executeRecipe({...f,inputs:{x:3},checkpoint:r.checkpoint}),/CHECKPOINT_IDENTITY_MISMATCH/);
});
test('untrusted candidate, write and cycle rejected before calls',async()=>{
 for(const change of [f=>{f.index=structuredClone(index);f.index.skills[0].verification.status='CANDIDATE';},f=>{f.index=structuredClone(index);f.index.skills[0].effectClass='WRITE_PROD';},f=>{f.recipe=structuredClone(recipe);f.recipe.steps[0].dependsOn=['c'];}]){
  const f=fixture();change(f);let calls=0;f.adapters.A.run=async()=>{calls++;return ok(1);};
  await assert.rejects(executeRecipe(f));assert.equal(calls,0);
 }
});
test('freshness callback false causes reread; missing output is failure',async()=>{
 const f=fixture(),a=await executeRecipe(f);f.adapters.A.reuse=async()=>false;f.adapters.A.run=async()=>({status:'PASS',keyOutput:{}});
 const b=await executeRecipe({...f,checkpoint:a.checkpoint});assert.equal(b.checkpoint.steps.a.status,'FAIL');assert.equal(b.checkpoint.steps.c.status,'BLOCKED_DEPENDENCY');
});
