import test from 'node:test';
import assert from 'node:assert/strict';
import { modelReadBatch } from '../skills/recipe-read-batch-model.mjs';
const steps = ['a','b'].map(id=>({id,effectClass:'READ_ONLY',independent:true}));
test('independent reads overlap and failed stage alone resumes', async()=>{
  const calls=[]; let release;
  const gate=new Promise(r=>{release=r});
  const first=await modelReadBatch({identity:'fixture-1',steps,observe:async id=>{
    calls.push(id);
    if(id==='a'){await gate;return {value:1};}
    release();throw new Error('fixture failure');
  }});
  assert.deepEqual(calls,['a','b']);assert.equal(first.complete,false);
  const saved=JSON.parse(JSON.stringify(first));calls.length=0;
  const second=await modelReadBatch({identity:'fixture-1',steps,previous:saved,observe:async id=>{calls.push(id);return {value:2};}});
  assert.deepEqual(calls,['b']);assert.equal(second.complete,true);
  assert.deepEqual(second.results[0],first.results[0]);
});
test('changed identity and malformed checkpoint reject before observation',async()=>{
  const first=await modelReadBatch({identity:'one',steps,observe:async()=>1});
  const observe=()=>assert.fail('unexpected observation');
  await assert.rejects(modelReadBatch({identity:'two',steps,previous:first,observe}),/CHECKPOINT_MISMATCH/);
  await assert.rejects(modelReadBatch({identity:'one',steps,previous:{...first,results:[]},observe}),/CHECKPOINT_MISMATCH/);
});
test('write, dependent and duplicate steps are rejected',async()=>{
  for(const invalid of [[{...steps[0],effectClass:'WRITE_LOCAL'}],[{...steps[0],independent:false}],[steps[0],steps[0]]])
    await assert.rejects(modelReadBatch({identity:'one',steps:invalid,observe:()=>assert.fail()}),/UNSAFE_MODEL_STEP/);
});
test('missing output is not a successful checkpoint',async()=>{
  const result=await modelReadBatch({identity:'one',steps,observe:async()=>undefined});
  assert.equal(result.complete,false);
  assert.ok(result.results.every(r=>r.status==='FAILED'));
});
