import test from 'node:test';
import assert from 'node:assert/strict';
import {createModelV2} from './model-v2.mjs';
// Shared in-memory fixture only: not Windows durability evidence.
function fixtureStore(initial){
 const copy=v=>JSON.parse(JSON.stringify(v));let state=copy(initial),fault=null;
 return {transaction(f){const draft=copy(state),result=f(draft);if(fault==='before'){fault=null;throw Error('BEFORE_COMMIT')}state=draft;if(fault==='after'){fault=null;throw Error('AFTER_COMMIT')}return result===undefined?undefined:copy(result)},snapshot:()=>copy(state),inject:x=>{fault=x}};
}
function runTests(createModelV2,fixtureStore){
 const results=[],check=(x,m='assertion')=>{if(!x)throw Error(m)},stop=(f,c)=>{let e;try{f()}catch(x){e=x.message}check(e===c,`${e} != ${c}`)};
 const test=(name,f)=>{try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:e.message})}};
 const release=(h='a',compatibility='v1')=>{const r={source:h.repeat(40),closure:h.repeat(64),config:'f'.repeat(64),manifest:'e'.repeat(64),compatibility};return {...r,id:Object.values(r).join(':')}};
 const v1=release(),v2=release('b'),v3=release('c','v2');
 function setup(cap=3){
  const contracts={collect:{compatibility:'v1',resources:[['rawAlias','write']],outputs:['raw']},other:{compatibility:'v1',resources:[['sameFile','write']]},calc:{compatibility:'v1',resources:[['rawAlias','read'],['result','write']],inputs:['raw'],outputs:['score']},publish:{compatibility:'v1',resources:[['result','read'],['d1','write']],inputs:['score'],outputs:['public']},research:{compatibility:'v1',resources:[['snapshot','read']]}};
  const approved=new Set([v1.id,v2.id,v3.id]),exits=new Set(),effects=new Map();
  const proof={release:(r,e)=>approved.has(r.id)&&e===r.id,resources:(_l,c)=>c.resources.map(([key,mode])=>({key:key==='rawAlias'||key==='sameFile'?'volume:file-1':key,mode})),input:(_k,v)=>v.digest.length===64,exit:(j,e)=>e===j.fence&&exits.has(j.fence),effect:(j,e)=>e===j.fence?effects.get(j.fence):null};
  const store=fixtureStore({releases:[],active:[],jobs:[],outputs:[],fence:0}),model=()=>createModelV2({store,proof,maxWorkers:cap,contracts}),m=model();
  for(const v of [v1,v2,v3])m.prepare(v,v.id);for(const l of Object.keys(contracts))m.select(l,null,v1.id,v1.id);
  const p=(l,a=m)=>a.snapshot().active.find(x=>x.lane===l),start=(jobId,l,a=m,expected=p(l,a))=>a.start({jobId,lane:l,expected,launchEvidence:expected.id});
  const done=(j,kind='no-effect',outputs=[])=>{exits.add(j.fence);effects.set(j.fence,{kind,outputs});return m.finish(j.jobId,j.fence,{exitEvidence:j.fence,effectEvidence:j.fence})};
  const endUnknown=j=>{exits.add(j.fence);return m.finish(j.jobId,j.fence,{exitEvidence:j.fence})};
  const out=(key,revision,previousRevision=null)=>({key,revision,previousRevision,digest:'1'.repeat(64)});
  return {m,model,store,p,start,done,endUnknown,out,approved,proof};
 }
 test('restart preserves claim and dedup',()=>{const s=setup();s.start('x','collect');stop(()=>s.start('x','collect',s.model()),'DUPLICATE_OR_UNKNOWN')});
 test('two controllers share write reservation',()=>{const s=setup();s.start('x','collect');stop(()=>s.start('y','other',s.model()),'RESOURCE_BUSY')});
 test('physical alias collision',()=>{const s=setup();s.start('x','collect');stop(()=>s.start('y','other'),'RESOURCE_BUSY')});
 test('unconfirmed exit retains capacity',()=>{const s=setup(1),j=s.start('x','collect');s.m.finish('x',j.fence);stop(()=>s.start('z','research'),'CAPACITY')});
 test('verified exit frees capacity but preserves resource',()=>{const s=setup(1),j=s.start('x','collect');s.endUnknown(j);stop(()=>s.start('y','other'),'RESOURCE_BUSY');check(s.start('z','research').lane==='research')});
 test('deleted ID cannot be reused for different bytes',()=>{const s=setup();s.m.remove(v2.id);stop(()=>s.m.prepare({...v2,closure:'c'.repeat(64)},v2.id),'RELEASE_ID')});
 test('publication requires input generation',()=>{const s=setup();stop(()=>s.start('x','publish'),'INPUT_UNVERIFIED')});
 test('manifest verification fail closed',()=>{const s=setup();s.approved.delete(v2.id);stop(()=>s.m.select('collect',s.p('collect'),v2.id,v2.id),'RELEASE_UNVERIFIED')});
 test('no effect proof means no completion',()=>{const s=setup(),j=s.start('x','collect');check(s.endUnknown(j).state==='UNKNOWN');stop(()=>s.start('y','other'),'RESOURCE_BUSY')});
 test('CAS competing activators and pin',()=>{const s=setup(),old=s.p('collect'),j=s.start('x','collect');s.m.select('collect',old,v2.id,v2.id);stop(()=>s.m.select('collect',old,v1.id,v1.id),'POINTER_CAS');check(j.release.id===v1.id&&s.m.snapshot().jobs[0].release.id===v1.id)});
 test('rollback and ABA',()=>{const s=setup(),old=s.p('collect');s.m.select('collect',old,v2.id,v2.id);s.m.select('collect',s.p('collect'),v1.id,v1.id);stop(()=>s.start('x','collect',s.m,old),'START_CAS')});
 test('incompatible candidate rejected',()=>{const s=setup();stop(()=>s.m.select('collect',s.p('collect'),v3.id,v3.id),'MAINTENANCE_REQUIRED')});
 test('in-use deletion blocked',()=>{const s=setup();s.start('x','collect');for(const l of ['collect','other','calc','publish','research'])s.m.select(l,s.p(l),v2.id,v2.id);stop(()=>s.m.remove(v1.id),'RELEASE_IN_USE')});
 test('wrong fence cannot finalize',()=>{const s=setup(),j=s.start('x','collect');stop(()=>s.m.finish('x',j.fence+1),'OWNER_FENCE')});
 test('before commit failure leaves no new claim',()=>{const s=setup();s.store.inject('before');stop(()=>s.start('x','collect'),'BEFORE_COMMIT');check(s.m.snapshot().jobs.length===0)});
 test('after commit response loss does not rerun',()=>{const s=setup();s.store.inject('after');stop(()=>s.start('x','collect'),'AFTER_COMMIT');stop(()=>s.start('x','collect',s.model()),'DUPLICATE_OR_UNKNOWN')});
 test('verified generation pipeline',()=>{const s=setup();s.done(s.start('c','collect'),'committed',[s.out('raw','r1')]);s.done(s.start('b','calc'),'committed',[s.out('score','s1')]);const j=s.start('p','publish');check(j.inputs[0].revision==='s1');s.done(j,'committed',[s.out('public','p1')]);check(s.m.snapshot().outputs.length===3)});
 test('stale output CAS retains reservation and frees proven exited slot',()=>{const s=setup(1);s.done(s.start('a','collect'),'committed',[s.out('raw','r1')]);const j=s.start('b','collect'),r=s.done(j,'committed',[s.out('raw','r2')]);check(r.code==='OUTPUT_CAS'&&r.state==='UNKNOWN'&&r.exitVerified);check(s.start('z','research').lane==='research')});
 test('unknown result reconciled with fixture evidence',()=>{const s=setup(),j=s.start('x','collect');s.endUnknown(j);check(s.done(j,'committed',[s.out('raw','r1')]).state==='COMMITTED');check(s.start('y','other').jobId==='y')});
 test('independent tasks remain concurrent',()=>{const s=setup();s.start('x','collect');check(s.start('y','research').lane==='research')});
 test('unverified launch after activation refused',()=>{const s=setup();s.m.select('collect',s.p('collect'),v2.id,v2.id);s.approved.delete(v2.id);stop(()=>s.start('x','collect'),'RELEASE_UNVERIFIED')});
 test('unexpected output key retains affected resource',()=>{const s=setup(),j=s.start('x','collect');check(s.done(j,'committed',[s.out('wrong','r1')]).code==='OUTPUT_SCOPE');stop(()=>s.start('y','other'),'RESOURCE_BUSY')});
 return results;
}
for(const result of runTests(createModelV2,fixtureStore))test(result.name,()=>assert.equal(result.pass,true,result.error));
