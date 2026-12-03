// Reuse registered Task/launcher contracts when the general A tracer cannot
// resolve the known VBS/dispatcher chain. No execution or installation grant.
import path from 'node:path';
import {sha256,validateWriterBManifest,SINGLE_PC_WRITER} from './contract.mjs';
import {attestTaskFirstHopLauncher} from './windows-guards.mjs';
import {R17_VBS_CHAIN,decodeR17Launcher,diagnoseR17TaskChain} from '../controller/task-vbs-chain.mjs';
import {taskAction} from '../controller/pc-source-readonly.mjs';
const need=(v,code)=>{if(!v)throw Object.assign(Error(code),{code});};
const references=Object.freeze({
 'scripts/pc-writer/run-local.mjs':Object.freeze({
  path:'approvals/writer-updates/infl19-auto-publication-writer-onefile-r2-20261108.json',
  sha256:'5daedffdc2a836232dce4e862ede17805360bd79ae0aa190351f68aa8fcccf39'}),
 'scripts/pc-writer/local-cycle.mjs':Object.freeze({path:SINGLE_PC_WRITER.manifestPath,sha256:SINGLE_PC_WRITER.manifestSha256}),
});
const normalize=p=>path.win32.normalize(p).toLowerCase();
export function verifyPreparationTaskReference(bytes,reference){
 need(Buffer.isBuffer(bytes)&&sha256(bytes)===reference.sha256,'WRITER_B_PREPARATION_TASK_REFERENCE_HASH_STOP');
 return validateWriterBManifest(JSON.parse(bytes.toString('utf8')));
}
export function verifyRegisteredPreparationTask({entrypoints,taskXml,taskXmlBytes,observed,consumers,loadReference,realpath}){
 for(const entrypoint of entrypoints){
  const reference=references[entrypoint];need(reference,'WRITER_B_PREPARATION_TASK_ENTRYPOINT_UNVERIFIED_STOP');
  const registered=loadReference(reference);
  need(registered.sourceRoot===observed.sourceRoot&&registered.coreTask==='ZGMINI-PC-Local-Core'&&
   registered.runtimeDependencies.taskXmlSha256===sha256(taskXmlBytes),
   'WRITER_B_PREPARATION_TASK_DEFINITION_DRIFT_STOP');
  const declared=registered.runtimeDependencies.consumers.filter(c=>c.kind==='LAUNCHER'&&c.dependsOn.includes(entrypoint));
  need(declared.length>0&&declared.every(c=>consumers.some(current=>normalize(current.path)===normalize(c.path)&&current.sha256===c.sha256)),
   'WRITER_B_PREPARATION_TASK_DEPENDENCY_MISMATCH_STOP');
  attestTaskFirstHopLauncher({taskXml,manifest:{files:[{path:entrypoint}],runtimeDependencies:{consumers:declared}},realpath});
 }
}
export function prepareTaskConsumers({result,entrypoints,taskXml,taskXmlBytes,observed,readConsumer,loadReference,realpath}){
 if(entrypoints.length===0)return {consumers:[],evidence:'NOT_APPLICABLE'};
 need(Array.isArray(result?.taskLaunchers)&&result.taskLaunchers.length>0&&result.taskLaunchers.length<=24,
  'WRITER_B_PREPARATION_TASK_EVIDENCE_MISSING_STOP');
 const seen=new Set(),bytes=new Map();
 const consumers=result.taskLaunchers.filter(item=>
  /^data\/pc-writer\/(?:[a-z0-9][a-z0-9._-]*\/){0,5}[a-z0-9][a-z0-9._-]*\.(vbs|cmd|mjs|json)$/i.test(item?.path??''))
  .map(item=>{
   const file=path.win32.join('E:\\ZGmini',...item.path.split('/')),key=normalize(file);
   need(!seen.has(key)&&/^[a-f0-9]{64}$/.test(item.sha256??''),'WRITER_B_PREPARATION_TASK_EVIDENCE_INVALID_STOP');seen.add(key);
   const raw=readConsumer(file);
   need(Buffer.isBuffer(raw)&&sha256(raw)===item.sha256,'WRITER_B_PREPARATION_LAUNCHER_DRIFT_STOP');bytes.set(key,raw);
   return {id:'observed-launcher-'+(seen.size-1),kind:/\.(vbs|cmd)$/i.test(file)?'LAUNCHER':'SIDECAR_SOURCE',
    path:file,sha256:item.sha256,dependsOn:[...entrypoints]};
  });
 const manifest={files:entrypoints.map(p=>({path:p})),runtimeDependencies:{consumers}};
 attestTaskFirstHopLauncher({taskXml,manifest,realpath});
 if(result.coreTaskSourceLinked===true)return {consumers,evidence:'A_STATIC_TRACE'};
 need(observed?.sourceRoot==='E:\\ZGmini\\projects\\zgmini-earnings-history-pc-release'&&
  /^[a-f0-9]{40}$/.test(observed.head??'')&&observed.head===observed.configSource&&
  result.sourceHead===observed.head&&result.approvedConfigSource===observed.configSource,
  'WRITER_B_PREPARATION_TASK_SOURCE_MISMATCH_STOP');
 // Existing R17 verifier checks the known VBS prefix, not its historical
 // source HEAD. The registered Writer contract supplies the dependency link.
 const launchers=R17_VBS_CHAIN.map(item=>{
  const raw=bytes.get(normalize(path.win32.join('E:\\ZGmini',...item.path.split('/'))));
  need(Buffer.isBuffer(raw)&&sha256(raw)===item.sha256,'WRITER_B_PREPARATION_TASK_CHAIN_DRIFT_STOP');
  return {sha256:sha256(raw),text:decodeR17Launcher(raw)};
 });
 const prefix=diagnoseR17TaskChain({action:taskAction(taskXml),launchers});
 need(prefix.firstLauncherHash&&prefix.secondLauncherHash&&prefix.firstHop,'WRITER_B_PREPARATION_TASK_CHAIN_DRIFT_STOP');
 verifyRegisteredPreparationTask({entrypoints,taskXml,taskXmlBytes,observed,consumers,loadReference,realpath});
 return {consumers,evidence:'REGISTERED_TASK_LAUNCHER_CONTRACT'};
}
