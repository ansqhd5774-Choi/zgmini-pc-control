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


// Read-only handoff preparation. Reuse the actual observed Task and VBS
// chain; never regenerate the Task or rewrite the archive sidecar.
// The stable entry requires separate exact provisioning. Private bytes only.
export const CORE_STABLE_ENTRY='E:\\ZGmini\\data\\pc-writer\\core-release-entry.mjs';
export function prepareCoreLauncherHandoff(input){
 const {taskXml,taskXmlBytes,readConsumer,realpath}=input;
 const prepared=prepareTaskConsumers({...input,entrypoints:['scripts/pc-writer/local-cycle.mjs']});
 const fixed=R17_VBS_CHAIN.map(x=>path.win32.join('E:\\ZGmini',...x.path.split('/')));
 const observed=fixed.map(file=>{
  const matches=prepared.consumers.filter(x=>normalize(x.path)===normalize(file)&&x.kind==='LAUNCHER');
  need(matches.length===1,'WRITER_BOOTSTRAP_HANDOFF_CHAIN_STOP');
  const bytes=readConsumer(file);
  need(Buffer.isBuffer(bytes)&&sha256(bytes)===matches[0].sha256,'WRITER_BOOTSTRAP_HANDOFF_BYTES_STOP');
  return {bytes,sha256:matches[0].sha256};
 });
 attestTaskFirstHopLauncher({taskXml,manifest:{files:[{path:'scripts/pc-writer/local-cycle.mjs'}],
  runtimeDependencies:{consumers:prepared.consumers.filter(x=>normalize(x.path)===normalize(fixed[0]))}},realpath});
 const first=decodeR17Launcher(observed[0].bytes);
 need(first.toLowerCase().split(fixed[1].toLowerCase()).length===2,'WRITER_BOOTSTRAP_HANDOFF_CHAIN_STOP');
 // The deployed R38 wrapper invokes its preserved origin VBS; the Node
 // literal is in that observed leaf, not necessarily the R17 second hop.
 // Follow only already hash-attested launcher consumers, never Issue paths.
 let leaf=fixed[1],leafBytes=observed[1].bytes,second=decodeR17Launcher(leafBytes);
 const chain=[fixed[0],leaf];
 for(let depth=0;depth<4;depth++){
  if(/[EC]:\\ZGmini\\projects\\zgmini-earnings-history-pc-release\\scripts\\pc-writer\\local-cycle\.mjs/i.test(second))break;
  const next=prepared.consumers.filter(c=>c.kind==='LAUNCHER'&&!chain.some(p=>normalize(p)===normalize(c.path))&&second.toLowerCase().includes(c.path.toLowerCase()));
  need(next.length>0,'WRITER_BOOTSTRAP_HANDOFF_ENTRY_STOP');
  need(next.length===1,'WRITER_BOOTSTRAP_HANDOFF_CHAIN_STOP');
  leaf=next[0].path;leafBytes=readConsumer(leaf);
  need(Buffer.isBuffer(leafBytes)&&sha256(leafBytes)===next[0].sha256,'WRITER_BOOTSTRAP_HANDOFF_BYTES_STOP');
  second=decodeR17Launcher(leafBytes);chain.push(leaf);
 }
 const old=/[EC]:\\ZGmini\\projects\\zgmini-earnings-history-pc-release\\scripts\\pc-writer\\local-cycle\.mjs/gi;
 const matches=[...second.matchAll(old)];
 const canonical='E:\\ZGmini\\projects\\zgmini-earnings-history-pc-release\\scripts\\pc-writer\\local-cycle.mjs';
 need(matches.length===1&&normalize(realpath(matches[0][0]))===normalize(canonical),'WRITER_BOOTSTRAP_HANDOFF_ENTRY_STOP');
 // Restrict the change to the single exact quoted Node invocation. Do not
 // replace a comment, substring of a different filename or arbitrary command.
 const start=matches[0].index,end=start+matches[0][0].length;
 const before=second.slice(0,start),after=second.slice(end);
 need(/node\.exe""[ \t]+""$/i.test(before)&&/^""[ \t]+--publish"/i.test(after),'WRITER_BOOTSTRAP_HANDOFF_ENTRY_STOP');
 const raw=leafBytes;
 let encoding='utf8',bom=Buffer.alloc(0),swap=false;
 if(raw[0]===255&&raw[1]===254){encoding='utf16le';bom=raw.subarray(0,2);}
 else if(raw[0]===254&&raw[1]===255){encoding='utf16le';bom=raw.subarray(0,2);swap=true;}
 else if(raw[0]===239&&raw[1]===187&&raw[2]===191)bom=raw.subarray(0,3);
 else if(raw.length>3&&raw[1]===0&&raw[3]===0)encoding='utf16le';
 const encode=text=>{const body=Buffer.from(text,encoding);return Buffer.concat([bom,swap?body.swap16():body]);};
 need(encode(second).equals(raw),'WRITER_BOOTSTRAP_HANDOFF_ENCODING_STOP');
 const replacement=encode(before+CORE_STABLE_ENTRY+after);
 return {status:'HANDOFF_PREPARED_NOT_AUTHORIZED',taskXmlSha256:sha256(taskXmlBytes),
  archiveLauncherSha256:observed[0].sha256,downstreamPath:leaf,
  beforeSha256:sha256(leafBytes),afterSha256:sha256(replacement),replacement,
  stableEntry:CORE_STABLE_ENTRY,launcherInstalledVerified:false,executionAuthorized:false};
}
