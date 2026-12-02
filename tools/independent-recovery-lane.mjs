// Watchdog-owned recovery transport. No dependency on installed Controller or Receiver modules.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {execFile,spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {fileURLToPath} from 'node:url';

const repository='ansqhd5774-Choi/zgmini-pc-control';
const home='E:/ZGmini/automation/pc-watchdog/recovery-lane';
const maintenance='E:/ZGmini/automation/pc-maintenance';
const control='E:/ZGmini/automation/pc-control';
const node='E:/ZGmini/runtime/node.exe',gh='C:/Program Files/GitHub CLI/gh.exe';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex');
const id=/^pc-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const original=/^pc-update-[a-f0-9-]{36}$/;
const need=(v,c)=>{if(!v)throw Object.assign(Error(c),{code:c});};
const safe=e=>/^[A-Z][A-Z0-9_]{1,90}$/.test(e?.code??'')?e.code:'RECOVERY_LANE_OUTCOME_UNKNOWN';
const alive=pid=>{try{process.kill(pid,0);return true;}catch(e){if(e.code==='ESRCH')return false;throw e;}};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const sourceFiles=['tools/maintenance-recovery.mjs','tools/update.mjs','tools/maintenance-contract.mjs','controller/fixed-readonly-bytes.mjs'];
const casKeys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256','snapshotSha256','protectionSha256','writerSha256'];
function direct(file,directory=false){
 for(let p=path.resolve(file);;p=path.dirname(p)){
  const s=fs.lstatSync(p);need(!s.isSymbolicLink()&&(p===path.resolve(file)&&!directory?s.isFile()&&s.nlink===1:s.isDirectory()),'RECOVERY_LANE_PATH_UNSAFE');
  if(path.dirname(p)===p)break;
 }
 return directory?null:fs.readFileSync(file);
}
const json=file=>JSON.parse(direct(file));
function write(file,value,exclusive=false){
 const bytes=JSON.stringify(value,null,2)+'\n';
 if(exclusive){fs.writeFileSync(file,bytes,{flag:'wx',mode:0o600});return;}
 const temp=file+'.'+randomUUID()+'.tmp';fs.writeFileSync(temp,bytes,{flag:'wx',mode:0o600});fs.renameSync(temp,file);
}
const run=(binary,args,cwd,timeout=60000)=>new Promise((resolve,reject)=>{
 execFile(binary,args,{cwd,windowsHide:true,timeout,maxBuffer:6000000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}},(error,stdout)=>{
  if(error){error.output=stdout;reject(error);}else resolve(stdout);
 });
});
const api=async route=>JSON.parse(await run(gh,['api','repos/'+repository+'/'+route]));
const runtimeEvidence=new Set();
export function verifyRecoveryMaintenanceSpec(manifest,spec){
 const keys=['tools/maintenance-contract.mjs','tools/maintenance-apply.mjs','tools/maintenance-agent.mjs',
  'tools/maintenance-lock.mjs','tools/update.mjs','tools/maintenance-ancestry.vbs','tools/source-bundle-register.mjs'];
 return manifest?.schema==='ZGMINI_PC_MAINTENANCE_INSTALL_V1'&&spec?.schema==='ZGMINI_MAINTENANCE_HANDOFF_V2'&&
  spec.targetSha===manifest.sourceSha&&spec.transition==='SEVEN_TO_SEVEN'&&
  exact(manifest.files,keys)&&keys.every(p=>/^[a-f0-9]{64}$/.test(manifest.files[p])&&manifest.files[p]===spec.files?.[p]);
}
// Existing exact pins stay valid. A changed component is independently anchored
// to its authenticated Main execution specification, not a stale peer-version pin.
// Verification is cached by exact manifest bytes; no installation or policy write.
export async function resolveRecoveryRuntimePolicy(installed){
 const pins=structuredClone(installed.externalRuntimeManifestPins),status={};
 if(!pins)return installed;
 for(const kind of ['controller','maintenance']){
  try{
   const base=kind==='controller'?control:maintenance;
   const bytes=direct(path.join(base,kind==='controller'?'host.json':'MAINTENANCE_INSTALL.json'));
   const manifest=JSON.parse(bytes),digest=sha(bytes),source=kind==='controller'?manifest.controllerSourceSha:manifest.sourceSha;
   need(/^[a-f0-9]{40}$/.test(source??''),'RECOVERY_RUNTIME_SOURCE_INVALID');
   if(pins[kind]?.sha256===digest){status[kind]='EXISTING_PIN_VERIFIED';continue;}
   const key=kind+':'+digest;
   if(!runtimeEvidence.has(key)){
    if(kind==='controller'){
     const helper=path.join(path.dirname(home),'public-controller-tree-readonly.mjs');
     need(sha(direct(helper))===installed.recoveryLane.runtimeVerifierSha256,'RECOVERY_RUNTIME_VERIFIER_DRIFT');
     const {verifyRegisteredPublicAController}=await import(pathToFileURL(helper).href);
     need((await verifyRegisteredPublicAController({host:manifest,readLocal:p=>direct(path.join(base,p)),readJson:api})).status==='PASS',
      'RECOVERY_RUNTIME_CONTROLLER_NOT_REGISTERED');
    }else{
     const f=await api('contents/approvals/maintenance-handoffs/'+source+'.json?ref=main');
     const raw=Buffer.from(f.content??'','base64');need(f.type==='file'&&f.encoding==='base64'&&blob(raw)===f.sha,'RECOVERY_RUNTIME_MAINTENANCE_SPEC_UNVERIFIED');
     need(verifyRecoveryMaintenanceSpec(manifest,JSON.parse(raw))&&
      Object.entries(manifest.files).every(([p,h])=>sha(direct(path.join(base,p)))===h),'RECOVERY_RUNTIME_MAINTENANCE_NOT_REGISTERED');
    }
    runtimeEvidence.add(key);
   }
   pins[kind]={schema:manifest.schema,sourceSha:source,sha256:digest};status[kind]='REGISTERED_SOURCE_VERIFIED';
  }catch(e){status[kind]=safe(e);} // One component never invalidates the other.
 }
 write(path.join(home,'RUNTIME_AUTH_STATUS.json'),{at:new Date().toISOString(),...status});
 return {...installed,externalRuntimeManifestPins:pins};
}

export function parseRecoveryLaneIssue(issue){
 if(issue?.state!=='open'||issue.pull_request||issue.user?.id!==327938088||issue.user?.login!=='ansqhd5774-Choi'||
  !Number.isSafeInteger(issue.number)||!issue.labels?.some(x=>x.name==='pc-maintenance')||
  !['pc-independent-controller-recovery','pc-controller-installed-recovery','pc-controller-recovery-inspect'].includes(issue.title)||
  typeof issue.body!=='string'||Buffer.byteLength(issue.body)>4096)return null;
 let r;try{r=JSON.parse(issue.body);}catch{return null;}
 const fields=['schema','requestId','chatId','operation','controlRepository','targetControllerSha','approvalManifestSha256','originalRequestId'];
 const inspect=issue.title==='pc-controller-recovery-inspect';
 if(!exact(r,fields)||r.schema!=='ZGMINI_PC_MAINTENANCE_REQUEST_V1'||r.controlRepository!==repository||
  r.operation!==(inspect?'controller-recovery-inspect':'controller-installed-recovery')||!id.test(r.requestId??'')||
  !original.test(r.originalRequestId??'')||!/^chat-[a-z0-9-]{1,75}$/.test(r.chatId??'')||
  !/^[a-f0-9]{40}$/.test(r.targetControllerSha??'')||!/^[a-f0-9]{64}$/.test(r.approvalManifestSha256??''))return null;
 return Object.freeze({...r,inspect,issueNumber:issue.number,bodyDigest:sha(issue.body)});
}
export function parseRecoveryLaneUpdate(issue){
 if(issue?.title!=='pc-recovery-lane-update'||issue.state!=='open'||issue.pull_request||
  issue.user?.id!==327938088||issue.user?.login!=='ansqhd5774-Choi'||!Number.isSafeInteger(issue.number)||
  !issue.labels?.some(x=>x.name==='pc-maintenance')||typeof issue.body!=='string'||Buffer.byteLength(issue.body)>2048)return null;
 let r;try{r=JSON.parse(issue.body);}catch{return null;}
 if(!exact(r,['schema','operation','requestId','controlRepository','sourceSha','manifestSha256'])||
  r.schema!=='ZGMINI_RECOVERY_LANE_UPDATE_REQUEST_V1'||r.operation!=='recovery-lane-update'||
  r.controlRepository!==repository||!id.test(r.requestId??'')||!/^[a-f0-9]{40}$/.test(r.sourceSha??'')||
  !/^[a-f0-9]{64}$/.test(r.manifestSha256??''))return null;
 return {...r,issueNumber:issue.number,bodyDigest:sha(issue.body)};
}
export function validateRecoveryLaneSpec(raw,r){
 need(Buffer.isBuffer(raw)&&sha(raw)===r.approvalManifestSha256,'RECOVERY_LANE_SPEC_HASH_MISMATCH');
 const a=JSON.parse(raw);
 need(a.schema==='ZGMINI_PC_INSTALLED_RECOVERY_APPROVAL_V2'&&a.approved===true&&a.operation==='RECONCILE_INSTALLED'&&
  a.requestId===r.originalRequestId&&a.targetControllerSha===r.targetControllerSha&&Number.isSafeInteger(a.issueNumber)&&
  /^[a-f0-9]{40}$/.test(a.sourceSha??'')&&Array.isArray(a.files)&&a.files.length===4&&
  sourceFiles.every(p=>a.files.filter(f=>f.path===p&&/^[a-f0-9]{64}$/.test(f.sha256??'')).length===1)&&
  exact(a.casDigests,casKeys)&&casKeys.every(k=>/^[a-f0-9]{64}$/.test(a.casDigests[k]))&&
  a.approvedCurrentWriterConfigSha256===a.casDigests.writerSha256&&
  ['CORE_STATUS_READONLY','PUBLIC_CORE_STATUS'].includes(a.proof?.kind), 'RECOVERY_LANE_SPEC_INVALID');
 return a;
}
export function sameRecoveryCas(checked,spec){
 return checked?.status==='ORIGINAL_LINEAGE_VERIFIED_READONLY'&&checked.requestId===spec.requestId&&
  checked.targetControllerSha===spec.targetControllerSha&&checked.changed===false&&checked.recoveryAuthorized===false&&
  exact(checked.casDigests,casKeys)&&casKeys.every(k=>checked.casDigests[k]===spec.casDigests[k]);
}
export function decideSupervisorReconnect({host,status,owner,ownerAlive,childrenAlive,sourceVerified,targetSha}){
 if(host?.controllerSourceSha!==targetSha||sourceVerified!==true)return 'SOURCE_UNVERIFIED';
 if(ownerAlive===true)return owner?.pid===status?.pid&&status?.sourceSha===targetSha?'ALREADY_RUNNING':'OWNER_UNVERIFIED';
 return ownerAlive===false&&childrenAlive===false?'RECONNECT_VERIFIED_INSTALLED':'OWNER_UNVERIFIED';
}

// Ports make crash, receiver absence and publication failure testable without operational effects.
export async function processRecoveryLaneIssue(issue,p){
 const r=parseRecoveryLaneIssue(issue);if(!r)return {status:'IGNORED'};
 let record=await p.load(r);
 if(record){
  need(record.bodyDigest===r.bodyDigest&&record.issueNumber===r.issueNumber,'RECOVERY_LANE_REQUEST_CHANGED');
  if(['RUNNING','UNKNOWN'].includes(record.status)){
   const recovered=await p.reconcile?.(record,r);
   if(recovered){record={...record,...recovered};await p.save(r,record);}
  }
  try{await p.publish(r,record);}catch{/* Durable result remains; no execution retry. */}
  return {...record,reused:true};
 }
 const spec=validateRecoveryLaneSpec(await p.spec(r),r);
 const staged=await p.stage(r,spec);
 const inspected=await p.execute(staged,spec,'inspect-installed');
 if(inspected?.status==='RECOVERED_INSTALLED_STATE'&&inspected.requestId===r.originalRequestId&&inspected.leaseArchived===true){
  const prior=await p.reconcile?.(null,r);
  need(prior?.status==='PASS','RECOVERY_LANE_EXISTING_ARCHIVE_UNVERIFIED');
  record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',requestId:r.requestId,issueNumber:r.issueNumber,
   originalRequestId:r.originalRequestId,bodyDigest:r.bodyDigest,...prior,changed:false,at:new Date().toISOString()};
  await p.save(r,record,true);try{await p.publish(r,record);}catch{}
  return record;
 }
 need(sameRecoveryCas(inspected,spec),'RECOVERY_LANE_PREFLIGHT_OR_CAS_MISMATCH');
 if(r.inspect){
  record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',requestId:r.requestId,issueNumber:r.issueNumber,
   originalRequestId:r.originalRequestId,bodyDigest:r.bodyDigest,status:'PASS',code:'RECOVERY_LANE_READONLY_VERIFIED',
   changed:false,leaseArchived:false,at:new Date().toISOString()};
  await p.save(r,record,true);
 }else{
  record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',requestId:r.requestId,issueNumber:r.issueNumber,
   originalRequestId:r.originalRequestId,bodyDigest:r.bodyDigest,status:'RUNNING',code:'RECOVERY_LANE_CLAIMED',at:new Date().toISOString()};
  await p.save(r,record,true);
  try{
   await p.claim(r); // Same atomic original-effect key as the existing Receiver.
   await p.reconnect(r,spec,staged);
   const result=await p.execute(staged,spec,'reconcile-installed');
   need(result.status==='RECOVERED_INSTALLED_STATE'&&result.requestId===spec.requestId&&
    result.installedSha===spec.targetControllerSha&&result.leaseArchived===true&&
    result.originalRequestRetried===false,'RECOVERY_LANE_RESULT_NOT_VERIFIED');
   record={...record,status:'PASS',code:result.code,leaseArchived:true,historicalPostcheck:'OUTCOME_UNKNOWN',at:new Date().toISOString()};
  }catch(e){
   const excluded=['EEXIST','RECOVERY_LANE_RECEIVER_ALREADY_CLAIMED','RECOVERY_LANE_REQUEST_REVOKED'].includes(e?.code);
   record={...record,status:excluded?'BLOCKED':'UNKNOWN',code:e?.code==='EEXIST'?'RECOVERY_LANE_EFFECT_ALREADY_CLAIMED':safe(e),at:new Date().toISOString()};
  }
  await p.save(r,record);
 }
 try{await p.publish(r,record);}catch{/* Only result transfer is retried. */}
 return record;
}

async function stage(r,spec){
 const revision=await api('git/ref/heads/main');const head=revision.object?.sha;
 need(/^[a-f0-9]{40}$/.test(head??''),'RECOVERY_LANE_MAIN_UNVERIFIED');
 const directory=path.join(home,'sources',r.requestId);
 if(fs.existsSync(directory)){
  const saved=json(path.join(directory,'.recovery-stage.json'));
  need(saved.specSha256===r.approvalManifestSha256&&saved.sourceSha===spec.sourceSha&&
   spec.files.every(f=>sha(direct(path.join(directory,f.path)))===f.sha256), 'RECOVERY_LANE_STAGE_UNVERIFIED');
  return directory;
 }
 await run('git',['clone','--quiet','--filter=blob:none','--no-checkout','--single-branch','--branch','main',
  'https://github.com/'+repository+'.git',directory],home,120000);
 await run('git',['checkout','--detach',head],directory);
 await run('git',['merge-base','--is-ancestor',spec.sourceSha,'HEAD'],directory);
 const rel='approvals/maintenance-recoveries/'+r.originalRequestId+'.installed.json';
 const specBytes=Buffer.from(await run('git',['show','HEAD:'+rel],directory));
 need(sha(specBytes)===r.approvalManifestSha256,'RECOVERY_LANE_MAIN_SPEC_CHANGED');
 direct(path.join(directory,rel));fs.writeFileSync(path.join(directory,rel),specBytes);
 for(const f of spec.files){
  const bytes=Buffer.from(await run('git',['show',spec.sourceSha+':'+f.path],directory));
  need(sha(bytes)===f.sha256,'RECOVERY_LANE_SOURCE_PIN_MISMATCH');
  direct(path.join(directory,f.path));fs.writeFileSync(path.join(directory,f.path),bytes);
 }
 write(path.join(directory,'.recovery-stage.json'),{mainSha:head,sourceSha:spec.sourceSha,specSha256:r.approvalManifestSha256},true);
 return directory;
}
async function execute(directory,spec,mode){
 let output;
 try{output=await run(node,[path.join(directory,'tools/maintenance-recovery.mjs'),mode,'--request-id',spec.requestId,'--source-sha',spec.sourceSha],directory,240000);}
 catch(e){output=e.output;if(!output)throw e;}
 try{return JSON.parse(output.trim());}catch{throw Object.assign(Error(),{code:'RECOVERY_LANE_EXECUTION_OUTPUT_UNKNOWN'});}
}
async function publishRecovery(r,record,preflight=false){
 const marker='<!-- independent-recovery-lane:'+r.requestId+':'+record.status+(preflight?':'+record.code:'')+' -->';
 const comments=JSON.parse(await run(gh,['api','--paginate','--slurp','repos/'+repository+'/issues/'+r.issueNumber+'/comments?per_page=100'])).flat();
 if(comments.some(c=>c.user?.id===327938088&&c.body?.startsWith(marker)))return;
 const publicResult={requestId:record.requestId,originalRequestId:record.originalRequestId,status:record.status,code:record.code,
  leaseArchived:record.leaseArchived??false,originalRequestRetried:false,historicalPostcheck:record.historicalPostcheck??'UNCHANGED'};
 await run(gh,['api','repos/'+repository+'/issues/'+r.issueNumber+'/comments','--method','POST','-f','body='+marker+'\nIndependent recovery executor\n```json\n'+JSON.stringify(publicResult,null,2)+'\n```']);
}

// Fixed self-update entry. It stages authenticated Main source and invokes only
// the pinned bootstrap installer, without using the Controller/Receiver handoff.
// A Guardian restart reconciles its durable install result; it never invokes B twice.
async function processLaneUpdate(issue){
 const r=parseRecoveryLaneUpdate(issue),file=path.join(home,'requests',sha(r.requestId)+'.json');
 const completed=async()=>{
  const resultFile=path.join(path.dirname(home),'recovery-lane-install','claim-'+r.sourceSha,'result.json');
  if(!fs.existsSync(resultFile))return null;
  const completeFile=resultFile.replace('result.json','result.complete.json');
  let result=json(fs.existsSync(completeFile)?completeFile:resultFile);
  const installed=json(path.join(path.dirname(home),'INSTALL.json'));
  if(result.sourceSha!==r.sourceSha||installed.recoveryLane?.sourceSha!==r.sourceSha||
   sha(direct(path.join(path.dirname(home),'independent-recovery-lane.mjs')))!==installed.recoveryLane.sha256||
   sha(direct(path.join(path.dirname(home),'runner-watchdog.mjs')))!==installed.sha256)return null;
  const active=path.join(path.dirname(home),'recovery-lane-install','active');
  let activeBytes=null,activeOwner=null;
  if(fs.existsSync(active)){
   activeBytes=direct(active+'/owner.json');activeOwner=JSON.parse(activeBytes);
   if(activeOwner.sourceSha!==r.sourceSha||alive(activeOwner.pid)!==false)return result.status==='PASS'?result:null;
  }
  if(result.status!=='PASS'){
   if(!['STAGED','RECOVERY_REQUIRED'].includes(result.status)||result.sourceMainSpecSha256!==r.manifestSha256||
    sha(direct(maintenance+'/MAINTENANCE_INSTALL.json'))!==result.maintenanceManifestSha256)return null;
   const f=await api('contents/approvals/recovery-lanes/'+r.sourceSha+'.json?ref=main'),raw=Buffer.from(f.content??'','base64');
   need(blob(raw)===f.sha&&sha(raw)===r.manifestSha256,'RECOVERY_LANE_UPDATE_RECONCILIATION_SPEC_DRIFT');
   const spec=JSON.parse(raw),helper=await api('contents/tools/install-runner-watchdog.mjs?ref='+r.sourceSha);
   const bytes=Buffer.from(helper.content??'','base64');
   need(blob(bytes)===helper.sha&&sha(bytes)===spec.files?.['tools/install-runner-watchdog.mjs'],'RECOVERY_LANE_UPDATE_RECONCILIATION_HELPER_DRIFT');
   const dir=path.join(home,'verifiers');fs.mkdirSync(dir,{recursive:true});direct(dir,true);
   const file=path.join(dir,r.sourceSha+'-protection.mjs');
   if(!fs.existsSync(file))fs.writeFileSync(file,bytes,{flag:'wx'});
   need(sha(direct(file))===sha(bytes),'RECOVERY_LANE_UPDATE_RECONCILIATION_LOCAL_DRIFT');
   const {protection}=await import(pathToFileURL(file).href);
   if(sha(JSON.stringify(protection()))!==result.protectionSha256)return null;
   const owner=json(path.join(path.dirname(home),'receiver/owner.json'));
   if(owner.pid!==process.ppid||owner.pid===result.oldPid||!alive(owner.pid))return null;
   result={...result,status:'PASS',code:'RECOVERY_INSTALL_COMPLETED_STATE_VERIFIED_AFTER_INTERRUPTION',reconciledAt:new Date().toISOString()};
   write(completeFile,result,true); // Preserve the interrupted original result.
  }
  if(activeBytes){
   need(activeBytes.equals(direct(active+'/owner.json'))&&alive(activeOwner.pid)===false,'RECOVERY_LANE_UPDATE_CLAIM_CHANGED');
   fs.renameSync(active,path.join(path.dirname(resultFile),'active.reconciled-'+randomUUID()));
  }
  return result;
 };
 let record=fs.existsSync(file)?json(file):null;
 if(record){
  need(record.bodyDigest===r.bodyDigest&&record.issueNumber===r.issueNumber,'RECOVERY_LANE_REQUEST_CHANGED');
  if(await completed()){record={...record,status:'PASS',code:'RECOVERY_LANE_UPDATE_ARCHIVE_VERIFIED'};write(file,record);}
  await publishRecovery(r,record);return record;
 }
 const revision=await api('git/ref/heads/main'),head=revision.object?.sha;
 need(/^[a-f0-9]{40}$/.test(head??''),'RECOVERY_LANE_MAIN_UNVERIFIED');
 const rel='approvals/recovery-lanes/'+r.sourceSha+'.json',f=await api('contents/'+rel+'?ref='+head);
 const bytes=Buffer.from(f.content??'','base64');
 need(f.type==='file'&&blob(bytes)===f.sha&&sha(bytes)===r.manifestSha256,'RECOVERY_LANE_UPDATE_SPEC_DRIFT');
 const spec=JSON.parse(bytes);
 const required=['tools/runner-watchdog.mjs','tools/independent-recovery-lane.mjs','tools/install-recovery-lane.mjs','tools/install-runner-watchdog.mjs','tools/public-controller-tree-readonly.mjs','watchdog-b/guardian-rotate.vbs'];
 need(spec.schema==='ZGMINI_RECOVERY_LANE_INSTALL_V1'&&spec.sourceSha===r.sourceSha&&spec.operation==='WATCHDOG_RECOVERY_LANE_ONLY'&&
  exact(spec.files,required)&&required.every(p=>/^[a-f0-9]{64}$/.test(spec.files[p])),'RECOVERY_LANE_UPDATE_SCOPE_INVALID');
 if(await completed()){
  record={requestId:r.requestId,issueNumber:r.issueNumber,bodyDigest:r.bodyDigest,status:'PASS',code:'RECOVERY_LANE_UPDATE_ARCHIVE_VERIFIED'};
  write(file,record,true);await publishRecovery(r,record);return record;
 }
 const directory=path.join(home,'sources',r.requestId);
 if(!fs.existsSync(directory)){
  await run('git',['clone','--quiet','--filter=blob:none','--no-checkout','--single-branch','--branch','main','https://github.com/'+repository+'.git',directory],home,120000);
  await run('git',['checkout','--detach',head],directory);
 }
 await run('git',['merge-base','--is-ancestor',r.sourceSha,'HEAD'],directory);
 need(sha(await run('git',['show','HEAD:'+rel],directory))===r.manifestSha256,'RECOVERY_LANE_UPDATE_MAIN_CHANGED');
 direct(path.join(directory,rel));fs.writeFileSync(path.join(directory,rel),bytes);
 for(const p of required){
  const source=Buffer.from(await run('git',['show',r.sourceSha+':'+p],directory));
  need(sha(source)===spec.files[p],'RECOVERY_LANE_UPDATE_SOURCE_DRIFT');direct(path.join(directory,p));fs.writeFileSync(path.join(directory,p),source);
 }
 record={schema:'ZGMINI_INDEPENDENT_RECOVERY_RECEIPT_V1',operation:r.operation,requestId:r.requestId,sourceSha:r.sourceSha,
  issueNumber:r.issueNumber,bodyDigest:r.bodyDigest,status:'RUNNING',code:'RECOVERY_LANE_UPDATE_CLAIMED',at:new Date().toISOString()};
 need(parseRecoveryLaneUpdate(await api('issues/'+r.issueNumber))?.bodyDigest===r.bodyDigest,'RECOVERY_LANE_REQUEST_REVOKED');
 write(file,record,true);
 try{
  await run(node,[path.join(directory,'tools/install-recovery-lane.mjs'),r.sourceSha],directory,240000);
  need(await completed(),'RECOVERY_LANE_UPDATE_OUTCOME_UNKNOWN');
  record={...record,status:'PASS',code:'RECOVERY_LANE_UPDATE_ARCHIVE_VERIFIED'};
 }catch(e){record={...record,status:'UNKNOWN',code:safe(e)};}
 write(file,record);await publishRecovery(r,record);return record;
}
async function reconnect(r,spec,directory){
 // Read-only preflight already authenticated the seven-byte CAS and original dead owner.
 // Recheck them before a runtime start. No arbitrary paths, process stops or file restore.
 const checked=await execute(directory,spec,'inspect-installed');need(sameRecoveryCas(checked,spec),'RECOVERY_LANE_RECONNECT_CAS_DRIFT');
 const host=json(control+'/host.json'),owner=json(control+'/leases/supervisor/owner.json');
 const status=json(control+'/SUPERVISOR_STATUS.json');
 const entries=Object.entries(host.controllerFiles??{});
 const verified=entries.length>=5&&entries.every(([p,h])=>/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p)&&sha(direct(path.join(control,p)))===h);
 const decision=decideSupervisorReconnect({host,status,owner,sourceVerified:verified,targetSha:spec.targetControllerSha,
  ownerAlive:alive(owner.pid),childrenAlive:status.children?.some(c=>alive(c.pid))!==false});
 if(decision==='ALREADY_RUNNING')return;
 need(decision==='RECONNECT_VERIFIED_INSTALLED'&&owner.pid===status.pid,'RECOVERY_LANE_SUPERVISOR_UNVERIFIED');
 need(Math.abs(owner.bootAt-(Date.now()-os.uptime()*1000))<10000,'RECOVERY_LANE_SUPERVISOR_BOOT_UNVERIFIED');
 need(fs.readdirSync(control+'/leases').every(n=>n==='supervisor'),'RECOVERY_LANE_ACTIVE_CONTROL_EFFECT');
 const before=direct(control+'/leases/supervisor/owner.json');
 need(alive(owner.pid)===false&&before.equals(direct(control+'/leases/supervisor/owner.json')),'RECOVERY_LANE_SUPERVISOR_CHANGED');
 fs.renameSync(control+'/leases/supervisor',path.join(home,'archives','supervisor-'+randomUUID()));
 const normal=['SystemRoot','WINDIR','Path','ComSpec','TEMP','TMP','USERPROFILE','APPDATA','LOCALAPPDATA','HOMEDRIVE','HOMEPATH','USERNAME','USERDOMAIN','COMPUTERNAME','OS','PATHEXT','PROGRAMDATA','PROGRAMFILES','ProgramFiles(x86)','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'];
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>normal.some(n=>n.toLowerCase()===k.toLowerCase())));
 const child=spawn(node,[control+'/controller/supervisor.mjs'],{cwd:control,windowsHide:true,detached:true,stdio:'ignore',env});child.unref();
 for(let n=0;n<45;n++){
  await new Promise(resolve=>setTimeout(resolve,1000));
  const fresh=json(control+'/SUPERVISOR_STATUS.json');
  if(fresh.pid===child.pid&&fresh.sourceSha===spec.targetControllerSha&&fresh.children?.length===6&&
   fresh.children.every(c=>c.alive===true&&alive(c.pid)))return;
 }
 throw Object.assign(Error(),{code:'RECOVERY_LANE_RECONNECT_OUTCOME_UNKNOWN'});
}

export async function pollIndependentRecoveryLane(){
 need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'RECOVERY_LANE_INDEPENDENT_WINDOWS_REQUIRED');
 for(const dir of [home,path.join(home,'sources'),path.join(home,'requests'),path.join(home,'archives')]){
  fs.mkdirSync(dir,{recursive:true});direct(dir,true);
 }
 const user=JSON.parse(await run(gh,['api','user']));
 const repo=JSON.parse(await run(gh,['api','repos/'+repository]));
 need(user.id===327938088&&user.login==='ansqhd5774-Choi'&&repo.id===1442936296&&repo.owner?.id===327938088,'RECOVERY_LANE_IDENTITY_UNVERIFIED');
 const pages=JSON.parse(await run(gh,['api','--paginate','--slurp','repos/'+repository+'/issues?state=open&labels=pc-maintenance&per_page=100']));
 need(Array.isArray(pages)&&pages.length<=10&&pages.every(Array.isArray),'RECOVERY_LANE_ISSUE_INVENTORY_INCOMPLETE');
 const results=[];
 for(const issue of pages.flat().filter(i=>parseRecoveryLaneUpdate(i))){
  try{results.push(await processLaneUpdate(issue));}catch(e){results.push({issueNumber:issue.number,status:'BLOCKED',code:safe(e)});}
 }
 for(const issue of pages.flat().filter(i=>parseRecoveryLaneIssue(i))){
  const r=parseRecoveryLaneIssue(issue),file=path.join(home,'requests',sha(r.requestId)+'.json');
  try{
   results.push(await processRecoveryLaneIssue(issue,{
    load:()=>fs.existsSync(file)?json(file):null,save:(_r,v,exclusive)=>write(file,v,exclusive),
    spec:async()=>{const f=await api('contents/approvals/maintenance-recoveries/'+r.originalRequestId+'.installed.json?ref=main');
     const b=Buffer.from(f.content??'','base64');need(f.type==='file'&&f.encoding==='base64'&&blob(b)===f.sha,'RECOVERY_LANE_SPEC_BLOB_UNVERIFIED');return b;},
    stage,execute,reconnect,
    claim:async()=>{
     need(parseRecoveryLaneIssue(await api('issues/'+r.issueNumber))?.bodyDigest===r.bodyDigest,'RECOVERY_LANE_REQUEST_REVOKED');
     const live=await api('contents/approvals/maintenance-recoveries/'+r.originalRequestId+'.installed.json?ref=main');
     need(sha(Buffer.from(live.content??'','base64'))===r.approvalManifestSha256,'RECOVERY_LANE_SPEC_CHANGED_BEFORE_CLAIM');
     const prior=path.join(maintenance,'requests',sha(r.requestId)+'.json');
     need(!fs.existsSync(prior),'RECOVERY_LANE_RECEIVER_ALREADY_CLAIMED');
     const effect=path.join(maintenance,'requests','effect-'+sha('INSTALLED_RECOVERY:'+r.originalRequestId)+'.json');
     direct(path.dirname(effect),true);write(effect,{requestId:r.requestId,issueNumber:r.issueNumber,originalRequestId:r.originalRequestId},true);
    },
    reconcile:async()=>{
     const files=fs.readdirSync(maintenance+'/recovery').filter(n=>n.startsWith(r.originalRequestId+'-installed-')&&n.endsWith('.complete.json'));
     if(files.length!==1||fs.existsSync(maintenance+'/leases/controller-install'))return null;
     const done=json(path.join(maintenance,'recovery',files[0]));
     const spec=validateRecoveryLaneSpec(Buffer.from((await api('contents/approvals/maintenance-recoveries/'+r.originalRequestId+'.installed.json?ref=main')).content,'base64'),r);
     const archived=path.join(maintenance,'recovery',files[0].replace('.complete.json','.lease'));
     if(done.status!=='RECOVERED_INSTALLED_STATE'||done.requestId!==r.originalRequestId||done.installedSha!==r.targetControllerSha||
      done.sourceSha!==spec.sourceSha||done.historicalLedgerPreserved!==true||done.historicalPostcheck!=='OUTCOME_UNKNOWN'||done.originalRequestRetried!==false||
      !casKeys.every(k=>done.casDigests?.[k]===spec.casDigests[k])||
      sha(direct(archived+'/owner.json'))!==spec.casDigests.ownerSha256||
      sha(direct(archived+'/RECOVERY_REQUIRED.json'))!==spec.casDigests.markerSha256||
      sha(direct(maintenance+'/ledger/'+r.originalRequestId+'.json'))!==spec.casDigests.ledgerSha256)return null;
     return {status:'PASS',code:'RECOVERY_LANE_EXISTING_ARCHIVE_RECONCILED',leaseArchived:true};
    },
    publish:(_r,record)=>publishRecovery(r,record)
   }));
  }catch(e){
   const admission={requestId:r.requestId,issueNumber:r.issueNumber,originalRequestId:r.originalRequestId,
    status:'BLOCKED',code:safe(e),executionStarted:false,at:new Date().toISOString()};
   write(file+'.admission.json',admission);
   try{await publishRecovery(r,admission,true);}catch{/* Diagnostic stays local; no effect claim. */}
   results.push(admission);
  }
 }
 return {schema:'ZGMINI_INDEPENDENT_RECOVERY_LANE_STATUS_V1',at:new Date().toISOString(),status:'LISTENING',results:results.map(r=>({issueNumber:r.issueNumber,status:r.status,code:r.code}))};
}

export function runRecoveryLoop({poll,report,assertBound,onFatal,intervalMs=30000,heartbeatMs=15000}){
 let busy=false,snapshot={status:'STARTING',results:[]},stopped=false;
 const beat=()=>{
  if(stopped)return;
  try{assertBound();report({...snapshot,at:new Date().toISOString(),phase:busy?'POLLING':'IDLE'});}
  catch(e){stop();onFatal?.(e);}
 };
 const tick=async()=>{
  if(busy||stopped)return;busy=true;
  try{snapshot=await poll();}catch(e){snapshot={status:'UNKNOWN',code:safe(e),results:[]};}
  finally{busy=false;beat();}
 };
 const pollTimer=setInterval(()=>{void tick();},intervalMs),heartbeatTimer=setInterval(beat,heartbeatMs);
 function stop(){stopped=true;clearInterval(pollTimer);clearInterval(heartbeatTimer);}
 beat();void tick();return stop;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3||process.argv[2]!=='--poll'||typeof process.send!=='function')process.exit(2);
 const timeout=setTimeout(()=>process.exit(2),15000);
 process.once('message',message=>{
  try{
   need(process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'RECOVERY_LANE_INDEPENDENT_WINDOWS_REQUIRED');
   const installed=json(path.join(path.dirname(home),'INSTALL.json')),policy=installed.recoveryLane;
   const assertBound=()=>{
    const owner=json(path.join(path.dirname(home),'receiver/owner.json'));
    need(message?.type==='START_RECOVERY_LANE'&&process.ppid===message.watchdogPid&&owner.pid===message.watchdogPid&&
     owner.nonce===message.nonce&&policy?.sourceSha===message.sourceSha&&
     sha(direct(fileURLToPath(import.meta.url)))===policy.sha256&&
     sha(direct(path.join(path.dirname(home),'runner-watchdog.mjs')))===installed.sha256,
     'RECOVERY_LANE_PARENT_OR_SOURCE_UNVERIFIED');
   };
   assertBound();clearTimeout(timeout);
   process.send({type:'RECOVERY_LANE_READY',pid:process.pid,sourceSha:policy.sourceSha});
   const stop=runRecoveryLoop({poll:pollIndependentRecoveryLane,assertBound,onFatal:()=>process.exit(2),
    report:value=>write(path.join(path.dirname(home),'INDEPENDENT_RECOVERY_STATUS.json'),{
     ...value,pid:process.pid,watchdogPid:message.watchdogPid,sourceSha:policy.sourceSha})});
   process.on('disconnect',()=>{stop();process.exit(0);});
  }catch{process.exit(2);}
 });
}
