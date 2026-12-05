import test from 'node:test';
import assert from 'node:assert/strict';
import {createV3} from './model-v3.mjs';
function indexedFixture(policy,history=0){
 // Indexed transactional overlay, synchronous in one JS isolate; not durable or process-safe.
 const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
 const tables=Object.fromEntries(['jobs','active','releases','outputs'].map(k=>[k,new Map()]));
 const held=new Set();let fence=history,fail=null,metrics={gets:0,heldVisits:0};
 for(let i=0;i<history;i++)tables.jobs.set('old-'+i,{jobId:'old-'+i,state:'COMMITTED'});
 return {transaction(fn){
  const writes=new Map(),holds=new Map();let f=fence;
  const k=(tab,id)=>tab+'\u0000'+id;
  const get=(tab,id)=>{metrics.gets++;return copy(writes.has(k(tab,id))?writes.get(k(tab,id)).value:tables[tab].get(id))};
  const put=(tab,id,value)=>writes.set(k(tab,id),{tab,id,value:copy(value)});
  const api={policy:()=>copy(policy),get,put,del:(tab,id)=>put(tab,id,undefined),hold:(id,v)=>holds.set(id,v),nextFence:()=>++f,heldJobs:()=>{const keys=new Set(held);for(const [id,v] of holds)v?keys.add(id):keys.delete(id);metrics.heldVisits+=keys.size;return [...keys].map(id=>get('jobs',id))},activePointers:()=>{const keys=new Set(tables.active.keys());for(const w of writes.values())if(w.tab==='active')keys.add(w.id);return [...keys].map(id=>get('active',id)).filter(Boolean)}};
  const result=fn(api);if(fail==='before'){fail=null;throw Error('BEFORE_COMMIT')}
  for(const w of writes.values())w.value===undefined?tables[w.tab].delete(w.id):tables[w.tab].set(w.id,w.value);
  for(const [id,v] of holds)v?held.add(id):held.delete(id);fence=f;
  if(fail==='after'){fail=null;throw Error('AFTER_COMMIT')}return copy(result);
 },read:(tab,id)=>copy(tables[tab].get(id)),metrics:()=>copy(metrics),reset:()=>{metrics={gets:0,heldVisits:0}},inject:x=>{fail=x}};
}
function testsV3(createV3,indexedFixture){
 const results=[],check=(x,m='assertion')=>{if(!x)throw Error(m)},stop=(fn,c)=>{let e;try{fn()}catch(x){e=x.message}check(e===c,`${e} != ${c}`)};
 const test=(name,fn)=>{try{results.push({name,pass:true,detail:fn()})}catch(e){results.push({name,pass:false,error:e.message})}};
 const rel=(h='a',compatibility='v1')=>{const r={source:h.repeat(40),closure:h.repeat(64),config:'f'.repeat(64),manifest:'e'.repeat(64),compatibility};return {...r,id:Object.values(r).join(':')}};
 const v1=rel(),v2=rel('b'),bad=rel('c','v2');
 const c=(resources,extra={})=>({compatibility:'v1',resources,...extra});
 const contracts={core:c([['db1','write']],{outputs:['raw']}),other:c([['alias-db1','write']]),research:c([['sealed','read']],{parallel:true}),partition:c([['partition','write']],{parallel:true}),calc:c([['snapshot','read'],['db2','write']],{inputs:['raw'],outputs:['score'],historicalInputs:true}),publish:c([['db2','read'],['d1','write']],{inputs:['score'],outputs:['public'],publication:true,historicalInputs:true}),liveRead:c([['db1','read']])};
 function setup(cap=3,history=0){
  const approved=new Set([v1.id,v2.id,bad.id]),effects=new Map(),exits=new Set(),seals=new Set(),noSpawn=new Set();
  const store=indexedFixture({revision:'p1',maxWorkers:cap,contracts},history);
  const proof={release:(r,e)=>approved.has(r.id)&&r.id===e,resources:(l,c,scope)=>c.resources.map(([k,mode])=>({key:k==='alias-db1'?'db1':k==='partition'?scope:k,mode})),input:()=>true,launch:(j,e)=>e===j.fence,process:(j,e)=>e===j.fence?{identity:'p:'+j.fence}:null,exit:(j,e)=>e===j.fence&&exits.has(e),effect:(j,e)=>e===j.fence?effects.get(e):null,noSpawn:(j,e)=>e===j.fence&&noSpawn.has(e)?{authorityRevoked:true,noProcess:true,noEffect:true}:null,sealedGeneration:(j,v)=>seals.has(v.revision),historicalEffect:(j,effect)=>effect.storageClass==='historical'&&seals.has(j.inputs[0]?.revision)};
  const model=()=>createV3({store,proof}),m=model();
  for(const r of [v1,v2,bad])m.prepare(r,r.id);for(const l of Object.keys(contracts))m.select(l,null,v1.id,v1.id);
  const p=l=>store.read('active',l),claim=(jobId,l,scope,a=m,expected=p(l))=>a.start({jobId,lane:l,scope,expected,launchEvidence:expected.id});
  const launch=j=>{m.beginLaunch(j.jobId,j.fence,j.fence);return m.attachProcess(j.jobId,j.fence,j.fence)};
  const start=(...args)=>launch(claim(...args));
  const done=(j,outputs=null,storageClass='current')=>{exits.add(j.fence);effects.set(j.fence,outputs===null?{kind:'no-effect'}:{kind:'committed',outputs,storageClass});return m.finish(j.jobId,j.fence,{exitEvidence:j.fence,effectEvidence:j.fence})};
  const unknown=(j,exited)=>{if(exited)exits.add(j.fence);return m.finish(j.jobId,j.fence,{exitEvidence:j.fence})};
  const out=(key,revision,previousRevision=null)=>({key,revision,previousRevision,digest:'1'.repeat(64)});
  return {m,model,store,p,claim,start,launch,done,unknown,out,approved,seals,noSpawn};
 }
 test('same lane independent reads admitted',()=>{const s=setup();s.start('a','research');check(s.start('b','research').state==='RUNNING')});
 test('same lane separate partitions proceed after known exit unknown',()=>{const s=setup(1);s.unknown(s.start('a','partition','p1'),true);check(s.start('b','partition','p2').state==='RUNNING')});
 test('same partition still protected',()=>{const s=setup();s.unknown(s.start('a','partition','p1'),true);stop(()=>s.start('b','partition','p1'),'RESOURCE_BUSY')});
 test('default same lane exclusive',()=>{const s=setup();s.start('a','core');stop(()=>s.start('b','core'),'RESOURCE_BUSY')});
 test('physical alias write conflict',()=>{const s=setup();s.start('a','core');stop(()=>s.start('b','other'),'RESOURCE_BUSY')});
 test('identical version selection no epoch bump',()=>{const s=setup(),p=s.p('core');check(s.m.select('core',p,v1.id,v1.id).epoch===p.epoch);check(s.claim('a','core',undefined,s.m,p).state==='CLAIMED')});
 test('stale CAS despite no-op refused',()=>{const s=setup(),p=s.p('core');s.m.select('core',p,v2.id,v2.id);stop(()=>s.m.select('core',p,v2.id,v2.id),'POINTER_CAS')});
 test('shared capacity across controllers',()=>{const s=setup(1);s.start('a','core');stop(()=>s.claim('b','research',undefined,s.model()),'CAPACITY')});
 test('claim before launch cannot be released on absence alone',()=>{const s=setup(1),j=s.claim('a','core');stop(()=>s.m.reconcileNoSpawn('a',j.fence,j.fence),'NO_SPAWN_UNVERIFIED');stop(()=>s.claim('b','research'),'CAPACITY')});
 test('positive no-spawn reconciliation releases slot and fences late launch',()=>{const s=setup(1),j=s.claim('a','core');s.noSpawn.add(j.fence);check(s.m.reconcileNoSpawn('a',j.fence,j.fence).state==='NO_EFFECT');stop(()=>s.m.beginLaunch('a',j.fence,j.fence),'OWNER_FENCE');check(s.start('b','research').state==='RUNNING')});
 test('ambiguous spawn retains ownership',()=>{const s=setup(1),j=s.claim('a','core');s.m.beginLaunch('a',j.fence,j.fence);stop(()=>s.m.reconcileNoSpawn('a',j.fence,j.fence),'NO_SPAWN_UNVERIFIED');stop(()=>s.claim('b','research'),'CAPACITY')});
 test('running process cannot use no-spawn',()=>{const s=setup(),j=s.start('a','core');s.noSpawn.add(j.fence);stop(()=>s.m.reconcileNoSpawn('a',j.fence,j.fence),'LAUNCH_STATE')});
 test('unknown exit holds capacity',()=>{const s=setup(1);s.unknown(s.start('a','core'),false);stop(()=>s.claim('b','research'),'CAPACITY')});
 test('live DB read keeps conservative protection',()=>{const s=setup();s.start('r','liveRead');stop(()=>s.start('a','core'),'RESOURCE_BUSY')});
 test('sealed historical generation verified',()=>{const s=setup();s.done(s.start('c1','core'),[s.out('raw','r1')]);const b=s.start('b','calc');s.seals.add('r1');s.done(s.start('c2','core'),[s.out('raw','r2','r1')]);const r=s.done(b,[s.out('score','s1')],'historical');check(r.state==='COMMITTED'&&r.promotion==='HISTORICAL_ONLY'&&!s.store.read('outputs','score'));stop(()=>s.claim('p','publish'),'INPUT_UNVERIFIED')});
 test('unverified historical generation remains unknown',()=>{const s=setup();s.done(s.start('c1','core'),[s.out('raw','r1')]);const b=s.start('b','calc');s.done(s.start('c2','core'),[s.out('raw','r2','r1')]);check(s.done(b,[s.out('score','s1')]).code==='INPUT_DRIFT')});
 test('publish missing input refused',()=>{const s=setup();stop(()=>s.claim('p','publish'),'INPUT_UNVERIFIED')});
 test('stale output CAS does not release resource',()=>{const s=setup();s.done(s.start('a','core'),[s.out('raw','r1')]);const b=s.start('b','core');check(s.done(b,[s.out('raw','r2')]).code==='OUTPUT_CAS');stop(()=>s.claim('c','other'),'RESOURCE_BUSY')});
 test('crash before claim commit leaves no reservation',()=>{const s=setup();s.store.inject('before');stop(()=>s.claim('a','core'),'BEFORE_COMMIT');check(!s.store.read('jobs','a'))});
 test('response loss after claim remains deduplicated',()=>{const s=setup();s.store.inject('after');stop(()=>s.claim('a','core'),'AFTER_COMMIT');stop(()=>s.claim('a','core',undefined,s.model()),'DUPLICATE_OR_UNKNOWN')});
 test('old release pin and delete guard',()=>{const s=setup(),j=s.start('a','core');s.m.select('core',s.p('core'),v2.id,v2.id);check(s.store.read('jobs','a').release.id===j.release.id);stop(()=>s.m.remove(v1.id),'RELEASE_IN_USE')});
 test('unverified release and incompatible release denied',()=>{const s=setup();s.approved.delete(v2.id);stop(()=>s.m.select('core',s.p('core'),v2.id,v2.id),'RELEASE_UNVERIFIED');stop(()=>s.m.select('core',s.p('core'),bad.id,bad.id),'MAINTENANCE_REQUIRED')});
 test('indexed hot path independent of completed history size',()=>{const rows=[100,1000,10000,100000].map(n=>{const s=setup(3,n);s.start('a','core');s.store.reset();s.claim('b','research');return {n,...s.store.metrics()}});check(rows.every(x=>x.gets===rows[0].gets&&x.heldVisits===1));return rows});
 test('historical proof alone cannot authorize current output promotion',()=>{const s=setup();s.done(s.start('c1','core'),[s.out('raw','r1')]);const b=s.start('b','calc');s.seals.add('r1');s.done(s.start('c2','core'),[s.out('raw','r2','r1')]);check(s.done(b,[s.out('score','s1')]).code==='HISTORICAL_EFFECT_UNVERIFIED');check(!s.store.read('outputs','score'))});
 test('fresh calculation and publication retain transitive lineage',()=>{const s=setup();s.done(s.start('c1','core'),[s.out('raw','r1')]);s.done(s.start('b','calc'),[s.out('score','s1')]);const p=s.start('p','publish');check(s.done(p,[s.out('public','p1')]).state==='COMMITTED');check(s.store.read('outputs','public').lineage.map(v=>v.key).join(',')==='raw,score')});
 test('raw advancement after calculation prevents stale publication admission',()=>{const s=setup();s.done(s.start('c1','core'),[s.out('raw','r1')]);s.done(s.start('b','calc'),[s.out('score','s1')]);s.done(s.start('c2','core'),[s.out('raw','r2','r1')]);stop(()=>s.claim('p','publish'),'INPUT_LINEAGE_STALE')});
 test('upstream changes during publish keep receipt unknown, not verified',()=>{const s=setup();s.done(s.start('c1','core'),[s.out('raw','r1')]);s.done(s.start('b','calc'),[s.out('score','s1')]);const p=s.start('p','publish');s.done(s.start('c2','core'),[s.out('raw','r2','r1')]);check(s.done(p,[s.out('public','p1')]).code==='INPUT_DRIFT');check(!s.store.read('outputs','public'))});
 return results;
}
for(const r of testsV3(createV3,indexedFixture))test(r.name,()=>assert.equal(r.pass,true,r.error));
