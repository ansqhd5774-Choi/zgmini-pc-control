import {createModelV2} from './model-v2.mjs';
// Synthetic workload, times are input durations, not Windows measurements.
function bottleneckCases(createModelV2){
 const results=[];
 const record=(name,kind,fn)=>{try{results.push({name,kind,...fn()})}catch(e){results.push({name,kind,unexpected:e.message})}};
 const release={source:'a'.repeat(40),closure:'b'.repeat(64),config:'c'.repeat(64),manifest:'d'.repeat(64),compatibility:'v1'};release.id=Object.values(release).join(':');
 const mk=(resources,inputs=[],outputs=[])=>({compatibility:'v1',resources,inputs,outputs});
 const common={a:mk([{key:'db:file1',mode:'write'}]),b:mk([{key:'db:file1',mode:'write'}]),c:mk([{key:'sealed:1',mode:'read'}]),d:mk([{key:'sealed:1',mode:'read'}]),e:mk([{key:'db:file2',mode:'write'}])};
 function setup(contracts=common,cap=3,seed=[]){
  const clone=x=>JSON.parse(JSON.stringify(x));
  let s={releases:[],active:[],jobs:clone(seed),outputs:[],fence:seed.length};
  const store={transaction(f){const d=clone(s);const v=f(d);s=d;return v},snapshot:()=>clone(s)};
  const exits=new Set(),effects=new Map(),proof={release:(r,e)=>r.id===e,resources:(_l,c)=>c.resources,input:()=>true,exit:(j,e)=>e===j.fence&&exits.has(j.fence),effect:(j,e)=>e===j.fence?effects.get(j.fence):null};
  const model=(maxWorkers=cap)=>createModelV2({store,proof,maxWorkers,contracts}),m=model();
  m.prepare(release,release.id);for(const l of Object.keys(contracts))m.select(l,null,release.id,release.id);
  const p=l=>m.snapshot().active.find(a=>a.lane===l);
  const start=(jobId,lane,model=m,expected=p(lane))=>{try{return {ok:true,job:model.start({jobId,lane,expected,launchEvidence:release.id})}}catch(e){return {ok:false,code:e.message}}};
  const done=(j,outputs=null)=>{exits.add(j.fence);effects.set(j.fence,outputs===null?{kind:'no-effect'}:{kind:'committed',outputs});return m.finish(j.jobId,j.fence,{exitEvidence:j.fence,effectEvidence:j.fence})};
  const unknown=(j,verified)=>{if(verified)exits.add(j.fence);return m.finish(j.jobId,j.fence,{exitEvidence:j.fence})};
  return {m,model,start,done,unknown,p,proof,store};
 }
 function expect(value,wanted){if(value!==wanted)throw Error(`expected ${wanted} got ${value}`);return value}
 record('same physical SQLite writer','necessary',()=>{const s=setup();s.start('a1','a');return {observed:expect(s.start('b1','b').code,'RESOURCE_BUSY')}});
 record('different DBs and sealed snapshot','normal',()=>{const s=setup();return {admitted:expect(['a','e','c'].filter(l=>s.start(l,l).ok).length,3)}});
 record('same lane two read-only snapshot jobs','bottleneck',()=>{const s=setup();s.start('r1','c');return {observed:expect(s.start('r2','c').code,'RESOURCE_BUSY')}});
 record('different lane same read-only snapshot','normal',()=>{const s=setup();s.start('r1','c');return {admitted:expect(s.start('r2','d').ok,true)}});
 record('verified exit unknown: unrelated lane continues','normal',()=>{const s=setup(common,1);s.unknown(s.start('x','a').job,true);return {admitted:expect(s.start('y','c').ok,true),related:expect(s.start('z','b').code,'RESOURCE_BUSY')}});
 record('uncertain process identity consumes capacity','necessary',()=>{const s=setup(common,1);s.unknown(s.start('x','a').job,false);return {observed:expect(s.start('y','c').code,'CAPACITY')}});
 record('same lane unknown blocks unrelated partition','bottleneck',()=>{const s=setup({a:mk([{key:'db:file1',mode:'write'}])},2);let partition='db:file1';s.proof.resources=()=>[{key:partition,mode:'write'}];s.unknown(s.start('x','a').job,true);partition='db:file2';return {observed:expect(s.start('y','a').code,'RESOURCE_BUSY')}});
 record('no-op activation increments epoch and rejects launch','bottleneck',()=>{const s=setup();const old=s.p('a');s.m.select('a',old,release.id,release.id);return {before:old.epoch,after:s.p('a').epoch,observed:expect(s.start('x','a',s.m,old).code,'START_CAS')}});
 record('different per-controller capacity settings','risk',()=>{const s=setup(common,1);s.start('x','a');return {admitted:expect(s.start('y','c',s.model(3)).ok,true),claimed:expect(s.m.snapshot().jobs.length,2)}});
 record('SQLite live read holds writer reservation for entire job','conditional',()=>{const s=setup({read:mk([{key:'db:file1',mode:'read'}]),write:mk([{key:'db:file1',mode:'write'}])});s.start('r','read');return {observed:expect(s.start('w','write').code,'RESOURCE_BUSY'),note:'Potential false block only for proven stable WAL read/snapshot; not blanket release.'}});
 record('immutable input generation superseded during calculation','conditional',()=>{const s=setup({collect:mk([{key:'db:file1',mode:'write'}],[],['raw']),calc:mk([{key:'sealed:raw:r1',mode:'read'},{key:'db:file2',mode:'write'}],['raw'],['score'])});const out=(key,revision,previousRevision=null)=>({key,revision,previousRevision,digest:'e'.repeat(64)});s.done(s.start('c1','collect').job,[out('raw','r1')]);const calc=s.start('b','calc').job;s.done(s.start('c2','collect').job,[out('raw','r2','r1')]);const x=s.done(calc,[out('score','s1')]);return {observed:expect(x.code,'INPUT_DRIFT'),state:expect(x.state,'UNKNOWN'),note:'Whether this is avoidable depends on approved historical-generation contract.'}});
 record('claim committed but launch never happened','risk',()=>{const s=setup(common,1);const x=s.start('x','a');return {claimed:expect(x.ok,true),observed:expect(s.start('y','c',s.model()).code,'CAPACITY'),note:'No launch state or positive no-spawn reconciliation port.'}});
 // Deterministic synthetic FCFS simulation; no sleep, no measured PC times.
 function workload(cap,sameLane=false){
  const c={a:mk([{key:'db:file1',mode:'write'}]),b:mk([{key:'db:file1',mode:'write'}]),c:mk([{key:'sealed:1',mode:'read'}]),d:mk([{key:'sealed:1',mode:'read'}]),e:mk([{key:'db:file2',mode:'write'}])};
  const s=setup(c,cap),jobs=[['a1','a',60],['b1','b',40],['r1','c',30],['r2',sameLane?'c':'d',30],['e1','e',20],['a2','a',20]];
  let t=0,pending=jobs.slice(),active=[],starts=[],peak=0,blocked=0;
  while(pending.length||active.length){
   for(let i=0;i<pending.length;){const [id,l,dur]=pending[i],x=s.start(id,l);if(x.ok){active.push({job:x.job,end:t+dur});starts.push({id,start:t,end:t+dur});pending.splice(i,1)}else{blocked++;i++}}
   peak=Math.max(peak,active.length);if(!active.length)throw Error('deadlock');
   t=Math.min(...active.map(x=>x.end));for(const x of active.filter(x=>x.end===t))s.done(x.job);active=active.filter(x=>x.end!==t);
  }
  return {capacity:cap,sameLane,makespan:t,peak,blockedChecks:blocked,starts};
 }
 const workloads=[workload(1),workload(2),workload(3),workload(4),workload(3,true)];
 // Operation count lower bound from actual array operations and full JSON fixture copy.
 const ledger=[100,1000,10000,100000].map(n=>({completedRows:n,minimumRowsVisitedOnNewClaim:2*n,minimumRowsVisitedOnFinishLast:n,fixtureFullCopiesPerTransaction:1}));
 return {results,workloads,ledger};
}
const report=bottleneckCases(createModelV2);
console.log(JSON.stringify(report,null,2));
if(report.results.some(x=>x.unexpected))process.exitCode=1;
