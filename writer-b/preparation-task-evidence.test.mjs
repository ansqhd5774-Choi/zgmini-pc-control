import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {sha256} from './contract.mjs';
import {prepareTaskConsumers,verifyRegisteredPreparationTask,verifyPreparationTaskReference} from './preparation-task-evidence.mjs';
const first='E:\\ZGmini\\data\\pc-writer\\archive-sidecar-r7\\run-original-then-archive.vbs';
const target='scripts/pc-writer/run-local.mjs';
function fixture(){
 const raw=Buffer.from('fixture launcher, not operational code');
 const taskXml=`<Task><Actions><Exec><Command>wscript.exe</Command><Arguments>"${first}"</Arguments></Exec></Actions></Task>`;
 const taskXmlBytes=Buffer.from(taskXml);
 const consumer={id:'observed-launcher-0',kind:'LAUNCHER',path:first,sha256:sha256(raw),dependsOn:[target]};
 const registered={sourceRoot:'E:\\ZGmini\\projects\\zgmini-earnings-history-pc-release',coreTask:'ZGMINI-PC-Local-Core',
  runtimeDependencies:{taskXmlSha256:sha256(taskXmlBytes),consumers:[consumer]}};
 return {entrypoints:[target],taskXml,taskXmlBytes,consumers:[consumer],
  observed:{sourceRoot:registered.sourceRoot,head:'a'.repeat(40),configSource:'a'.repeat(40)},
  result:{coreTaskSourceLinked:true,sourceHead:'a'.repeat(40),approvedConfigSource:'a'.repeat(40),
   taskLaunchers:[{path:'data/pc-writer/archive-sidecar-r7/run-original-then-archive.vbs',sha256:sha256(raw)}]},
  readConsumer:()=>raw,loadReference:()=>registered,realpath:p=>p,registered};
}
test('existing successful A trace does not acquire a historical-manifest prerequisite',()=>{
 const f=fixture();f.loadReference=()=>{throw Error('must not read fallback manifest');};
 assert.equal(prepareTaskConsumers(f).evidence,'A_STATIC_TRACE');
});
test('registered Task definition and source dependency can be verified without the old tracer flag',()=>{
 const f=fixture();f.result.coreTaskSourceLinked=false;
 assert.equal(verifyRegisteredPreparationTask(f),undefined);
});
test('reference load is fixed by entrypoint, not supplied by the Issue or source flag',()=>{
 const f=fixture();let selected;
 f.loadReference=r=>{selected=r;return f.registered;};verifyRegisteredPreparationTask(f);
 assert.equal(selected.path,'approvals/writer-updates/infl19-auto-publication-writer-onefile-r2-20261108.json');
 assert.match(selected.sha256,/^[a-f0-9]{64}$/);
});
for(const [name,change,code] of [
 ['Task bytes drift',f=>f.taskXmlBytes=Buffer.from('different Task'),'WRITER_B_PREPARATION_TASK_DEFINITION_DRIFT_STOP'],
 ['source root drift',f=>f.observed.sourceRoot='E:\\other','WRITER_B_PREPARATION_TASK_DEFINITION_DRIFT_STOP'],
 ['launcher hash drift',f=>f.consumers[0]={...f.consumers[0],sha256:'f'.repeat(64)},'WRITER_B_PREPARATION_TASK_DEPENDENCY_MISMATCH_STOP'],
 ['uncovered entrypoint',f=>f.registered.runtimeDependencies.consumers=[{...f.consumers[0],dependsOn:['other']}],'WRITER_B_PREPARATION_TASK_DEPENDENCY_MISMATCH_STOP'],
 ['different actual Task path',f=>f.realpath=()=>first.replace('archive-sidecar-r7','other'),'WRITER_B_FIRST_HOP_LAUNCHER_MISMATCH_STOP'],
])test('fallback rejects '+name,()=>{const f=fixture();change(f);assert.throws(()=>verifyRegisteredPreparationTask(f),{code});});
test('a false tracer flag plus source consistency is insufficient without registered chain bytes',()=>{
 const f=fixture();f.result.coreTaskSourceLinked=false;f.result.sourceIdentityConsistent=true;
 assert.throws(()=>prepareTaskConsumers(f),{code:'WRITER_B_PREPARATION_TASK_CHAIN_DRIFT_STOP'});
 f.observed.configSource='b'.repeat(40);
 assert.throws(()=>prepareTaskConsumers(f),{code:'WRITER_B_PREPARATION_TASK_SOURCE_MISMATCH_STOP'});
});
test('current launcher changes fail even when the previous tracer succeeded',()=>{
 const f=fixture();f.readConsumer=()=>Buffer.from('changed');
 assert.throws(()=>prepareTaskConsumers(f),{code:'WRITER_B_PREPARATION_LAUNCHER_DRIFT_STOP'});
});
test('immutable historical reference hashes remain binding; reference conveys no new install grant',()=>{
 const path='approvals/writer-updates/infl19-auto-publication-writer-onefile-r2-20261108.json';
 const reference={path,sha256:'5daedffdc2a836232dce4e862ede17805360bd79ae0aa190351f68aa8fcccf39'};
 const bytes=execFileSync('git',['show','HEAD:'+path]);
 assert.equal(verifyPreparationTaskReference(bytes,reference).coreTask,'ZGMINI-PC-Local-Core');
 assert.throws(()=>verifyPreparationTaskReference(Buffer.concat([bytes,Buffer.from(' ')]),reference),{code:'WRITER_B_PREPARATION_TASK_REFERENCE_HASH_STOP'});
});
test('unrelated source-only effects do not acquire Task tracing or reference checks',()=>{
 assert.deepEqual(prepareTaskConsumers({entrypoints:[]}),{consumers:[],evidence:'NOT_APPLICABLE'});
});
