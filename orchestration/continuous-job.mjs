import {createHash} from 'node:crypto';
import {prepareMaintenanceIssue} from '../tools/maintenance-request.mjs';
import {validateMaintenanceRequest} from '../tools/maintenance-contract.mjs';
import {readSharedObservation} from './installation-evidence.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control',OWNER=327938088;
const sha=(s,n=40)=>typeof s==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(s);
const hash=b=>createHash('sha256').update(b).digest('hex');
const need=(ok,code)=>{if(!ok)throw Object.assign(Error(code),{code});};
const stages=['CI','MERGE','EFFECT','INSTALL','VERIFY','COMPLETE'];
export const marker=id=>`<!-- zgmini-event-orchestration:${id} -->`;
// Native jobs use a separate schema and fail closed until their approved ports are connected.
export function validateNativeContinuousJob(j){
 need(j?.schema==='ZGMINI_NATIVE_ORCHESTRATION_JOB_V1'&&Number.isSafeInteger(j.issue)&&j.issue>0&&Number.isSafeInteger(j.approvalPr)&&j.approvalPr>0,'NATIVE_JOB_SCOPE_INVALID');
 const s=j.source,i=j.installation;
 need(s?.repository==='ansqhd5774-Choi/zgmini'&&Number.isSafeInteger(s.pr)&&s.pr>0&&sha(s.headSha)&&sha(s.mergeSha),'NATIVE_SOURCE_SCOPE_INVALID');
 need(Number.isSafeInteger(i?.issue)&&i.issue>0&&Number.isSafeInteger(i.preimageIssueNumber)&&i.preimageIssueNumber>0&&sha(i.effectSha256,64)&&/^approvals\/writer-effects\/[a-z0-9-]+\.json$/.test(i.effectPath??'')&&/^[a-z0-9][a-z0-9-]{7,79}$/.test(i.requestId??''),'NATIVE_INSTALLATION_SCOPE_INVALID');
 need(sha(j.workflowBlobSha)&&j.verification?.marketStatus==='VERIFIED'&&j.closeOnSuccess===true,'NATIVE_VERIFICATION_SCOPE_INVALID');
 return j;
}
export function validateNativeRegistrationReceipt(j,r){
 validateNativeContinuousJob(j);
 need(r?.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'&&r.requestId===j.installation.requestId&&r.writerEffectSha256===j.installation.effectSha256&&r.writerCandidateSourceSha===j.source.mergeSha,'NATIVE_RECEIPT_SCOPE_MISMATCH');
 need(r.status==='SUCCEEDED'&&r.code==='WRITER_NATIVE_CORE_REGISTERED'&&r.nativeRegistrationVerified===true&&r.coreReleaseMode==='ACTIVATE'&&sha(r.writerSourceSha)&&sha(r.writerManifestSha256,64)&&r.automaticRetryAllowed===false,'NATIVE_REGISTRATION_UNVERIFIED');
 const x=r.writerExecutionIdentity;
 need(x?.schema==='ZGMINI_WRITER_EXECUTION_IDENTITY_V1'&&x.requestId===r.requestId&&x.effectSha256===r.writerEffectSha256&&x.lane==='WriterB'&&x.executionRepository===REPO&&x.executionRoute==='INDEPENDENT_MAINTENANCE_RECEIVER'&&x.executionVerified===true&&sha(x.executionSha)&&sha(x.evidenceSha256,64),'NATIVE_EXECUTION_IDENTITY_UNVERIFIED');
 return {coreSha:r.writerSourceSha,manifestSha256:r.writerManifestSha256,registrationVerified:true,runtimeVerified:false};
}
export function validateContinuousJob(j){
 need(j?.schema==='ZGMINI_EVENT_ORCHESTRATION_JOB_V1'&&Number.isSafeInteger(j.issue)&&j.issue>0&&Number.isSafeInteger(j.approvalPr)&&j.approvalPr>0,'JOB_SCOPE_INVALID');
 need(j.source?.repository===REPO&&Number.isSafeInteger(j.source.pr)&&j.source.pr>0&&sha(j.source.headSha)&&sha(j.source.baseSha)&&Number.isSafeInteger(j.source.workflowId)&&j.source.workflowId>0&&Array.isArray(j.source.files)&&j.source.files.length>0&&j.source.files.length<=32,'SOURCE_SCOPE_INVALID');
 need(j.source.files.every(f=>/^controller\/[a-z0-9-]+\.mjs$/.test(f.path)&&['A','M'].includes(f.change)&&sha(f.afterSha256,64)&&(f.change==='A'?f.beforeSha256===null:sha(f.beforeSha256,64)))&&new Set(j.source.files.map(f=>f.path)).size===j.source.files.length,'SOURCE_FILES_INVALID');
 const i=j.installation;
 need(Number.isSafeInteger(i?.issue)&&i.issue>0&&sha(i.installedSha)&&sha(i.targetSha)&&sha(i.manifestSha256,64)&&i.manifestPath===`approvals/controller-updates/${i.targetSha}.json`&&typeof i.requestId==='string'&&i.requestId.startsWith('pc-update-'),'INSTALLATION_SCOPE_INVALID');
 need(sha(j.workflowBlobSha)&&sha(j.verification?.coreSha)&&j.verification.marketStatus==='VERIFIED'&&j.closeOnSuccess===true,'VERIFICATION_SCOPE_INVALID');
 return j;
}
export async function authenticateContinuousJob(j,raw,{get,bytes,workflowBlobSha}){
 validateContinuousJob(j);need(workflowBlobSha===j.workflowBlobSha,'WORKFLOW_SOURCE_MISMATCH');
 const pr=await get(`pulls/${j.approvalPr}`);
 need(pr.merged===true&&pr.user?.id===OWNER&&pr.merged_by?.id===OWNER&&pr.base?.ref==='main'&&pr.base?.repo?.full_name===REPO&&sha(pr.merge_commit_sha),'OWNER_JOB_APPROVAL_REQUIRED');
 const approved=await bytes(`approvals/orchestration/${j.issue}.json`,pr.merge_commit_sha);
 need(approved.equals(raw),'OWNER_JOB_BYTES_CHANGED');return true;
}
// Ledger is evidence, never authority. Every continuation re-reads the exact PR,
// original owner request, approved bytes and receiver result before any write.
// Native continuation is observation-only until a separately approved activation
// port is available. Registration alone never authorizes publication or closure.
export async function continueNativeJob(j,{readNativeReceipt,verifyNativeApproval,verifyNativeRuntime,publishNative}={}){
 let stage='EFFECT';
 const report=async(status,code,evidence={})=>{
  const result={schema:'ZGMINI_EVENT_ORCHESTRATION_RECEIPT_V1',issue:j.issue,headSha:j.source.headSha,status,stage,code,firstFail:status==='BLOCKED'?stage:'NONE',automaticEffectRetries:0,evidence};
  if(typeof publishNative==='function')await publishNative(result);
  return result;
 };
 try{
  validateNativeContinuousJob(j);
  need(typeof verifyNativeApproval==='function'&&typeof readNativeReceipt==='function'&&typeof verifyNativeRuntime==='function'&&typeof publishNative==='function','NATIVE_PORTS_UNAVAILABLE');
  need(await verifyNativeApproval(j)===true,'NATIVE_APPROVAL_UNVERIFIED');
  stage='INSTALL';
  const receipt=await readNativeReceipt(j);
  if(!receipt)return report('RUNNING','NATIVE_RECEIPT_PENDING');
  const registration=validateNativeRegistrationReceipt(j,receipt);
  stage='VERIFY';
  const runtime=await verifyNativeRuntime(j,registration);
  if(!runtime)return report('RUNNING','NATIVE_RUNTIME_PENDING',registration);
  need(runtime.coreSha===registration.coreSha&&runtime.lastCompletedCheckoutSha===registration.coreSha&&runtime.lastCompletedStatus==='COMPLETE'&&runtime.publicationExit===0&&runtime.marketStatus==='VERIFIED','NATIVE_RUNTIME_UNVERIFIED');
  return report('RUNNING','NATIVE_DEPLOYMENT_APPROVAL_PENDING',{...registration,runtimeVerified:true});
 }catch(e){return report('BLOCKED',/^[A-Z][A-Z0-9_]{1,95}$/.test(e.code??'')?e.code:'NATIVE_CONTINUATION_UNVERIFIED');}
}
export async function continueJob(j,{get,bytes,merge,activate,buildSource,publish,close,now=Date.now}){
 let stage='CI',deliveryFailed=false;const evidence={};
 const report=async(status,code,extra={})=>{
  const safeCode=/^[A-Z][A-Z0-9_]{1,95}$/.test(code??'')?code:'ORCHESTRATION_RESULT_UNVERIFIED';
  const r={schema:'ZGMINI_EVENT_ORCHESTRATION_RECEIPT_V1',issue:j.issue,headSha:j.source.headSha,status,stage,code:safeCode,firstFail:status==='FAILED'||status==='BLOCKED'?stage:'NONE',progress:status==='SUCCESS'?100:Math.min(90,Math.round(stages.indexOf(stage)*100/(stages.length-1))),...extra,evidence};
  try{await publish(r);}catch(e){deliveryFailed=true;throw e;}return r;
 };
 try{
  validateContinuousJob(j);
  const business=await get(`issues/${j.issue}`);
  if(business.state==='closed')return {status:'SKIPPED',code:'BUSINESS_ALREADY_CLOSED',issue:j.issue,executionAsserted:false};
  const pr=await get(`pulls/${j.source.pr}`);
  need(pr.user?.id===OWNER&&pr.head?.sha===j.source.headSha&&pr.base?.ref==='main'&&pr.base?.repo?.full_name===REPO&&pr.head?.repo?.full_name===REPO,'STALE_OR_FOREIGN_SOURCE_PR');
  const list=await get(`actions/workflows/${j.source.workflowId}/runs?event=pull_request&head_sha=${j.source.headSha}&per_page=100`);
  need(Array.isArray(list.workflow_runs)&&list.total_count<=100,'CI_RUN_LIST_INCOMPLETE');
  const candidates=list.workflow_runs.filter(r=>r.head_sha===j.source.headSha&&r.workflow_id===j.source.workflowId&&r.event==='pull_request'&&r.head_repository?.id===1442936296);
  const run=candidates.sort((a,b)=>b.id-a.id)[0];
  if(!run||run.status!=='completed')return report('RUNNING','SOURCE_CI_PENDING');
  if(run.conclusion!=='success')return report('FAILED','SOURCE_CI_FAILED',{sourceRunUrl:`https://github.com/${REPO}/actions/runs/${run.id}`});
  const fresh=await get(`actions/runs/${run.id}/attempts/${run.run_attempt}`);
  need(fresh.head_sha===j.source.headSha&&fresh.status==='completed'&&fresh.conclusion==='success'&&fresh.event==='pull_request'&&fresh.workflow_id===j.source.workflowId,'CI_READBACK_MISMATCH');
  evidence.ci={runId:run.id,attempt:run.run_attempt,headSha:run.head_sha};
  stage='MERGE';
  if(!pr.merged){
   need(pr.state==='open','SOURCE_PR_NOT_OPEN');
   const latest=await get(`pulls/${j.source.pr}`);need(latest.head.sha===j.source.headSha,'STALE_PR_HEAD');
   await merge(j.source.pr,j.source.headSha);
  }
  const merged=await get(`pulls/${j.source.pr}`);need(merged.merged===true&&merged.head.sha===j.source.headSha&&sha(merged.merge_commit_sha),'MERGE_READBACK_UNVERIFIED');
  evidence.mergeSha=merged.merge_commit_sha;
  stage='EFFECT';
  const built=await buildSource(j);
  const normalize=rows=>rows.map(f=>[f.path,f.change,f.beforeSha256,f.afterSha256]).sort((a,b)=>a[0].localeCompare(b[0]));
  need(JSON.stringify(normalize(built.files))===JSON.stringify(normalize(j.source.files))&&built.imports?.status==='PASS','SOURCE_EFFECT_MISMATCH');
  const manifestBytes=await bytes(j.installation.manifestPath,'main');
  need(hash(manifestBytes)===j.installation.manifestSha256,'APPROVED_MANIFEST_CHANGED');
  const manifest=JSON.parse(manifestBytes);
  need(manifest.targetSha===j.installation.targetSha&&manifest.installedSha===j.installation.installedSha&&manifest.controllerOnlyInstall===true&&manifest.purpose==='pc-controller-maintenance','APPROVAL_SCOPE_MISMATCH');
  need(j.source.files.every(f=>manifest.allowFiles.some(a=>a.path===f.path&&a.sha256===f.afterSha256))&&manifest.allowFiles.length===j.source.files.length,'MANIFEST_FILES_MISMATCH');
  const approval=await get(`pulls/${Number(manifest.approval.ref.split('/').at(-1))}`);
  need(approval.merged===true&&approval.user?.id===OWNER&&approval.merged_by?.id===OWNER&&approval.base?.ref==='main'&&approval.base?.repo?.full_name===REPO&&sha(approval.merge_commit_sha),'OWNER_INSTALL_APPROVAL_REQUIRED');
  need((await bytes(j.installation.manifestPath,approval.merge_commit_sha)).equals(manifestBytes),'INSTALL_APPROVAL_BYTES_MISMATCH');
  const expected=prepareMaintenanceIssue(manifestBytes,{installedSha:j.installation.installedSha,chatId:'chat-orchestration-'+j.issue});
  const request=await get(`issues/${j.installation.issue}`);
  const body=JSON.parse(request.body),prepared=JSON.parse(expected.body);
  validateMaintenanceRequest(body,{actor:'ansqhd5774-Choi'});
  need(request.user?.id===OWNER&&body.requestId===j.installation.requestId&&body.targetControllerSha===prepared.targetControllerSha&&body.approvalManifestSha256===prepared.approvalManifestSha256&&body.operation==='controller-update'&&body.controlRepository===REPO,'OWNER_REQUEST_SCOPE_MISMATCH');
  evidence.sourceManifest={...built,sha256:hash(Buffer.from(JSON.stringify(built)))};
  evidence.approvalManifestSha256=hash(manifestBytes);
  stage='INSTALL';
  let receipt=null;
  const resultPath=`results/maintenance-${j.installation.requestId}.json`;
  try{receipt=JSON.parse(await bytes(resultPath,'main'));}catch(e){if(e.status!==404)throw e;}
  if(!receipt){
   need(request.state==='open','ORIGINAL_REQUEST_NOT_OPEN');
   const labels=request.labels.map(l=>typeof l==='string'?l:l.name);
   const active=request.title==='pc-controller-update'&&['pc-maintenance','pc-independent'].every(l=>labels.includes(l));
   if(!active){
    need(request.title===`orchestration-staged-${j.issue}`,'STAGED_REQUEST_TITLE_MISMATCH');
    const observation=await readSharedObservation((repo,n)=>get(`issues/${n}`));
    need(observation.items.find(i=>i.id===5)?.value?.installedSha===j.installation.installedSha,'INSTALLED_SOURCE_CHANGED');
    // Only activate this existing genuine Owner-issued, hash-bound request.
    // Never create a bot-owned request, alter its body, or retry its effect.
    await activate(j.installation.issue);
    const check=await get(`issues/${j.installation.issue}`);
    need(check.body===request.body&&check.title==='pc-controller-update'&&['pc-maintenance','pc-independent'].every(l=>check.labels.some(x=>(x.name??x)===l)),'ACTIVATION_READBACK_UNVERIFIED');
   }
   return report('RUNNING','EXISTING_REQUEST_PENDING',{requestIssue:j.installation.issue});
  }
  need(receipt.requestId===j.installation.requestId&&receipt.targetControllerSha===j.installation.targetSha,'RECEIPT_SCOPE_MISMATCH');
  if(receipt.status!=='SUCCEEDED')return report(receipt.status==='BLOCKED'?'BLOCKED':'FAILED',receipt.code,{requestIssue:j.installation.issue});
  need(receipt.code==='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'&&receipt.actualControllerSha===j.installation.targetSha&&receipt.protectedStateUnchanged===true&&receipt.workflowEnabled===true,'INSTALL_RECEIPT_UNVERIFIED');
  evidence.installation={requestId:receipt.requestId,targetSha:receipt.actualControllerSha,receiptSha256:hash(Buffer.from(JSON.stringify(receipt)))};
  stage='VERIFY';
  const obs=await readSharedObservation((repo,n)=>get(`issues/${n}`));
  const item=id=>{const row=obs.items.find(i=>i.id===id);need(row?.status==='VALID','OPERATION_OBSERVATION_INCOMPLETE');return row.value;};
  const at=Date.parse(obs.observedAt);
  if(now()-at>900000||at>now())return report('RUNNING','FRESH_OBSERVATION_PENDING');
  const installed=item(5),last=item(15),integrity=item(18),core=item(8);
  if(installed.installedSha!==j.installation.targetSha||last.requestId!==j.installation.requestId)return report('RUNNING','INSTALL_OBSERVATION_PENDING');
  need(last.status==='SUCCEEDED'&&last.code===receipt.code&&integrity.controller?.state==='VERIFIED'&&integrity.controller.checked>0&&integrity.controller.checked===integrity.controller.matched&&integrity.controller.mismatched===0,'CONTROLLER_INTEGRITY_UNVERIFIED');
  // A controller-only update does not require another three-hour Core run.
  // Reuse a successful completion only while the exact selected Core is unchanged.
  need(core.coreReleaseSha===j.verification.coreSha&&core.lastCompletedCheckoutSha===j.verification.coreSha&&core.lastCompletedStatus==='COMPLETE'&&core.collectionStatus==='COMPLETE'&&core.publicationExit===0&&core.marketStatus===j.verification.marketStatus&&core.marketFailures?.length===0&&core.marketValidationIssues?.length===0,'CORE_RUNTIME_UNVERIFIED');
  evidence.operation={observedAt:obs.observedAt,observationSha256:obs.sha256,coreSha:core.coreReleaseSha,coreCompletedAt:core.lastCompletedAt,coreCompletionReused:true,controllerFiles:integrity.controller.matched};
  stage='COMPLETE';
  await report('SUCCESS','APPROVED_JOB_COMPLETED',{requestIssue:j.installation.issue});
  await close(j.issue);
  need((await get(`issues/${j.issue}`)).state==='closed','CLOSE_READBACK_UNVERIFIED');
  return {status:'SUCCESS',code:'APPROVED_JOB_COMPLETED',issue:j.issue};
 }catch(e){if(deliveryFailed)return {status:'BLOCKED',stage,code:'ORCHESTRATION_LEDGER_DELIVERY_UNVERIFIED',issue:j.issue,automaticEffectRetries:0};return report('BLOCKED',/^[A-Z][A-Z0-9_]{1,95}$/.test(e.code??e.message??'')?(e.code??e.message):'ORCHESTRATION_STEP_UNVERIFIED');}
}
