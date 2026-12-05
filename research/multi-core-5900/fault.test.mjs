import test from 'node:test';
import assert from 'node:assert/strict';
import {createModel} from './model.mjs';

// These are synthetic faults against the reference model, not PC evidence.
const release=(id,h='a',compatibility='v1')=>({id,source:h.repeat(40),closure:h.repeat(64),config:'f'.repeat(64),compatibility});
const v1=release('v1'),v2=release('v2','b');
const lane=(key,mode='write')=>({compatibility:'v1',resources:[{key,mode}]});
const contracts={a:lane('db:one'),b:lane('db:one'),c:lane('snapshot:two','read'),d:lane('d1:three')};
function setup(c=contracts,maxWorkers=3){
 const options={maxWorkers,contracts:c,initial:Object.fromEntries(Object.keys(c).map(k=>[k,v1]))};
 const m=createModel(options),p=l=>m.snapshot().active[l];
 const start=(jobId,l,expected=p(l))=>m.start({jobId,lane:l,expected});
 return {m,p,start,options};
}
const blocked=(fn,code)=>assert.throws(fn,e=>e.message===code);
const guard=(name,fn)=>test('GUARD: '+name,fn);
// GAP tests intentionally reproduce a missing guarantee. Passing here is NOT safety PASS.
const gap=(name,fn)=>test('GAP REPRODUCED: '+name,fn);

guard('two activators use same preimage',()=>{const {m,p}=setup();m.prepare(v2);const old=p('a');m.select('a',old,'v2');blocked(()=>m.select('a',old,'v1'),'POINTER_CAS');});
guard('old process survives activation and rollback',()=>{const {m,p,start}=setup();const old=start('old','a');m.prepare(v2);m.select('a',p('a'),'v2');assert.equal(m.snapshot().running[0].release.id,old.release.id);m.select('a',p('a'),'v1');blocked(()=>start('next','a'),'RESOURCE_BUSY');});
guard('shared physical key write collision',()=>{const {start}=setup();start('x','a');blocked(()=>start('y','b'),'RESOURCE_BUSY');});
guard('unknown result retains affected resource but independent lane works',()=>{const {m,start}=setup();start('x','a');m.finish('x','unknown');blocked(()=>start('y','b'),'RESOURCE_BUSY');assert.equal(start('z','c').lane,'c');});
guard('duplicate completed job and late completion rejected',()=>{const {m,start}=setup();start('x','a');m.finish('x','committed');blocked(()=>start('x','a'),'DUPLICATE_OR_UNKNOWN');blocked(()=>m.finish('x','committed'),'FINISH');});
guard('incompatible release refused',()=>{const {m,p}=setup();m.prepare(release('bad','c','v2'));blocked(()=>m.select('a',p('a'),'bad'),'MAINTENANCE_REQUIRED');});
guard('candidate mutation and live release deletion refused',()=>{const {m,p,start}=setup();m.prepare(v2);blocked(()=>m.prepare({...v2,closure:'c'.repeat(64)}),'IMMUTABLE_RELEASE');start('x','a');m.select('a',p('a'),'v2');blocked(()=>m.remove('v1'),'RELEASE_IN_USE');});
guard('stale launch after ABA refused',()=>{const {m,p,start}=setup();const old=p('a');m.prepare(v2);m.select('a',old,'v2');m.select('a',p('a'),'v1');blocked(()=>start('x','a',old),'START_CAS');});
guard('all 6 activation/start/competing activation orderings preserve CAS and pin',()=>{for(const order of ['SAB','SBA','ASB','ABS','BSA','BAS']){const {m,p,start}=setup();m.prepare(v2);m.prepare(release('v3','c'));const old=p('a');let activated=0,pin=null;for(const step of order){try{if(step==='S')pin=start('x','a',old);else{m.select('a',old,step==='A'?'v2':'v3');activated++;}}catch(e){assert.ok(['POINTER_CAS','START_CAS'].includes(e.message));}}assert.equal(activated,1);if(pin)assert.equal(m.snapshot().running[0].release.id,'v1');}});

gap('controller restart forgets unknown effect and admits duplicate',()=>{const {m,start,options}=setup();start('x','a');m.finish('x','unknown');const restarted=createModel(options);assert.equal(restarted.start({jobId:'x',lane:'a',expected:restarted.snapshot().active.a}).jobId,'x');});
gap('two independent controllers admit same writer',()=>{const {m,p,start,options}=setup();start('x','a');const other=createModel(options);assert.equal(other.start({jobId:'y',lane:'b',expected:p('b')}).lane,'b');assert.equal(m.snapshot().running.length,1);});
gap('alias keys for same physical DB bypass collision check',()=>{const {start}=setup({a:lane('db:raw-table'),b:lane('db:result-table')});start('x','a');assert.equal(start('y','b').lane,'b');});
gap('unknown jobs saturate worker capacity even for unrelated lane',()=>{const {m,start}=setup(contracts,2);start('x','a');start('y','d');m.finish('x','unknown');m.finish('y','unknown');blocked(()=>start('z','c'),'CAPACITY');assert.equal(m.snapshot().running.length,0);});
gap('deleted release identity can be reused with different bytes',()=>{const {m}=setup();m.prepare(v2);m.remove('v2');m.prepare({...v2,closure:'c'.repeat(64)});assert.ok(m.snapshot().releases.includes('v2'));});
gap('publication accepted without verified input generation',()=>{const {start}=setup({collect:lane('db:raw'),publish:lane('d1:three')});assert.equal(start('publish-first','publish').lane,'publish');});
gap('unverified syntactically valid manifest accepted',()=>{const {m,p}=setup();m.prepare(release('unverified','d'));assert.equal(m.select('a',p('a'),'unverified').id,'unverified');});
gap('completion lacks durable effect receipt',()=>{const {m,start}=setup();start('x','d');m.finish('x','committed');assert.ok(m.snapshot().completed.includes('x'));});
