import {prepareMaintenanceIssue,verifyMaintenanceIssue,reconcileMaintenanceIssue} from '../tools/maintenance-request.mjs';
import {assertNativeAfterPreviewEvidence} from '../writer-b/native-after-preview-contract.mjs';

// Advisory bridge only. No POST, new storage, or execution authorization.
export function prepareInstallationEvidence(bytes,options){
 return {expected:prepareMaintenanceIssue(bytes,options),executionAuthorized:false};
}
export function verifyInstallationReadback(expected,actual){
 return {...verifyMaintenanceIssue(expected,actual,{allowClosed:true}),executionAuthorized:false};
}
export async function recoverInstallationReadback({expected,receipt,findIssues,readIssue,saveReceipt}){
 if(!receipt||JSON.stringify(receipt.expected)!==JSON.stringify(expected))throw Error('INSTALLATION_RECEIPT_SCOPE_MISMATCH');
 const result=await reconcileMaintenanceIssue(structuredClone(receipt),{findIssues,readIssue,saveReceipt});
 return {...result,executionAuthorized:false};
}
export function verifyInstallationPreview(evidence){
 assertNativeAfterPreviewEvidence(evidence);
 return {status:'PREVIEW_VERIFIED',executionAuthorized:false,installationVerified:false};
}

const requireEvidence=(ok,code)=>{if(!ok)throw Error(code);};
const sha=s=>/^[a-f0-9]{40}$/.test(s??'');
const timestamp=s=>typeof s==='string'?Date.parse(s):NaN;
// Inputs must be obtained from the existing authenticated receipt and publisher
// readers. A summary is not an authentication mechanism or a Core file proof.
export function verifyControllerObservation({expected,receipt,items,now,maxAgeMs=900000}){
 requireEvidence(sha(expected?.targetControllerSha)&&sha(expected?.coreSha)&&typeof expected.requestId==='string'&&expected.requestId.length>0,'OBSERVATION_PINS_INVALID');
 requireEvidence(receipt?.status==='SUCCEEDED'&&receipt.requestId===expected.requestId&&receipt.result?.actualControllerSha===expected.targetControllerSha&&receipt.result?.code==='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED','INSTALLATION_SUCCESS_RECEIPT_REQUIRED');
 requireEvidence(Array.isArray(items)&&Number.isFinite(now)&&Number.isSafeInteger(maxAgeMs)&&maxAgeMs>0&&maxAgeMs<=900000,'OBSERVATION_INPUT_INVALID');
 const item=id=>{const found=items.filter(x=>x.id===id);requireEvidence(found.length===1&&found[0].status==='VALID','OBSERVATION_ITEM_INVALID');return found[0].value;};
 const completed=timestamp(receipt.completedAt),observed=timestamp(item(2));
 requireEvidence(Number.isFinite(completed)&&observed>=completed&&observed<=now&&now-observed<=maxAgeMs,'OBSERVATION_STALE');
 const installed=item(5),latest=item(15),integrity=item(18),core=item(8);
 requireEvidence(installed?.repository==='ansqhd5774-Choi/zgmini-pc-control'&&installed.scope==='INSTALLED'&&installed.installedSha===expected.targetControllerSha,'OBSERVATION_INSTALLED_SHA_MISMATCH');
 requireEvidence(latest?.requestId===expected.requestId&&latest.status==='SUCCEEDED'&&latest.code===receipt.result.code&&latest.installedSha===expected.targetControllerSha&&timestamp(latest.completedAt)===completed,'OBSERVATION_RECEIPT_MISMATCH');
 const c=integrity?.controller;
 requireEvidence(c?.state==='VERIFIED'&&Number.isSafeInteger(c.checked)&&c.checked>0&&c.matched===c.checked&&c.mismatched===0&&integrity.coreReleaseDirPresent===true&&integrity.receiverStatusPresent===true,'OBSERVATION_INTEGRITY_FAILED');
 requireEvidence(core?.repository==='ansqhd5774-Choi/zgmini'&&core.coreReleaseSha===expected.coreSha&&core.lastCompletedCheckoutSha===expected.coreSha,'OBSERVATION_CORE_SHA_MISMATCH');
 requireEvidence(timestamp(core.lastCompletedAt)>=completed&&timestamp(core.lastCompletedAt)<=observed&&core.publicationExit===0&&core.marketStatus===expected.marketStatus&&typeof expected.marketStatus==='string'&&expected.marketStatus.length>0&&Array.isArray(core.marketValidationIssues)&&core.marketValidationIssues.length===0&&Array.isArray(core.marketFailures)&&core.marketFailures.length===0,'OBSERVATION_PUBLICATION_FAILED');
 return {status:'CONTROLLER_OBSERVATION_VERIFIED',executionAuthorized:false,coreFileIntegrityVerified:false,requestId:expected.requestId};
}

import {createHash} from 'node:crypto';
export async function readSharedObservation(readIssue){
 const issue=await readIssue('ansqhd5774-Choi/zgmini-pc-control',8074);
 requireEvidence((issue?.number??issue?.issue_number)===8074&&issue.user?.id===327938088&&typeof issue.body==='string','OBSERVATION_ISSUE_IDENTITY');
 const blocks=[...issue.body.matchAll(/<!-- shared-ops-snapshot:start -->([\s\S]*?)<!-- shared-ops-snapshot:end -->/g)];
 requireEvidence(blocks.length===1,'OBSERVATION_BLOCK_INVALID');
 const meta=[...blocks[0][1].matchAll(/<!-- shared-ops-meta:([a-f0-9]{64}):([^>]+) -->/g)];
 requireEvidence(meta.length===1,'OBSERVATION_META_INVALID');
 const items=[];
 for(const line of blocks[0][1].split('\n')){
  if(!/^\d+\. /.test(line))continue;
  const m=line.match(/^(\d+)\. (.*?) — (VALID|STALE) — (.*) — 출처 "([^"]+)" — 관측 (.*)$/);
  requireEvidence(m&&m[6]===meta[0][2],'OBSERVATION_ROW_INVALID');
  items.push({id:Number(m[1]),title:m[2],status:m[3],value:JSON.parse(m[4])});
 }
 requireEvidence(items.length===31&&items.every((x,i)=>x.id===i+1)&&items[1].value===meta[0][2],'OBSERVATION_ROWS_INCOMPLETE');
 const digest=createHash('sha256').update(JSON.stringify(items.filter(x=>x.id!==2))).digest('hex');
 requireEvidence(digest===meta[0][1],'OBSERVATION_HASH_MISMATCH');
 return {items,observedAt:meta[0][2],sha256:digest,executionAuthorized:false};
}

 // Read immutable receipt bytes through the existing authenticated repository reader.
 // The receipt location and digest must come from independently verified evidence.
 export async function readInstallationSuccessReceipt({expected,location,readBytes}){
  requireEvidence(location?.repository==='ansqhd5774-Choi/zgmini-pc-control'&&sha(location.commitSha)&&/^results\/maintenance-[a-z0-9-]+\.json$/.test(location.path??'')&&/^[a-f0-9]{64}$/.test(location.sha256??''),'INSTALLATION_RECEIPT_LOCATION_INVALID');
  const bytes=await readBytes(location.repository,location.path,location.commitSha);
  requireEvidence(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=2097152&&createHash('sha256').update(bytes).digest('hex')===location.sha256,'INSTALLATION_RECEIPT_HASH_MISMATCH');
  const receipt=JSON.parse(bytes.toString('utf8'));
  // Published maintenance results use a flat schema, unlike local receipts.
  // No completion timestamp is present; never fabricate one from a Git commit.
  if(receipt.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'&&receipt.code==='WRITER_NATIVE_CORE_REGISTERED'){
   const identity=receipt.writerExecutionIdentity;
   requireEvidence(receipt.requestId===expected.requestId&&receipt.status==='SUCCEEDED'&&receipt.writerStatus===receipt.code&&receipt.coreReleaseMode==='ACTIVATE'&&receipt.nativeRegistrationVerified===true&&receipt.firstFail==='NONE'&&receipt.lastPass==='REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED'&&sha(expected.coreSha)&&receipt.writerSourceSha===expected.coreSha&&sha(expected.candidateSourceSha)&&receipt.writerCandidateSourceSha===expected.candidateSourceSha&&/^[a-f0-9]{64}$/.test(expected.approvedEffectSha256??'')&&receipt.writerEffectSha256===expected.approvedEffectSha256&&/^[a-f0-9]{64}$/.test(receipt.writerManifestSha256??'')&&identity?.schema==='ZGMINI_WRITER_EXECUTION_IDENTITY_V1'&&identity.requestId===receipt.requestId&&identity.effectSha256===receipt.writerEffectSha256&&identity.lane==='WriterB'&&identity.executionVerified===true&&identity.executionRepository===location.repository&&identity.executionRoute==='INDEPENDENT_MAINTENANCE_RECEIVER'&&identity.executionSha===expected.targetControllerSha&&sha(identity.executionSha),'INSTALLATION_SUCCESS_RECEIPT_REQUIRED');
   return {...receipt,result:{code:receipt.code,actualControllerSha:identity.executionSha},completedAt:null};
  }
  if(receipt.schema==='ZGMINI_PC_MAINTENANCE_RESULT_V1'){
   requireEvidence(sha(expected?.targetControllerSha)&&receipt.requestId===expected.requestId&&receipt.status==='SUCCEEDED'&&receipt.targetControllerSha===expected.targetControllerSha&&receipt.actualControllerSha===expected.targetControllerSha&&receipt.code==='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'&&receipt.lastPass==='PASS'&&receipt.firstFail==='NONE'&&receipt.protectedStateUnchanged===true&&receipt.workflowEnabled===true,'INSTALLATION_SUCCESS_RECEIPT_REQUIRED');
   return {...receipt,result:{code:receipt.code,actualControllerSha:receipt.actualControllerSha},completedAt:null};
  }
  requireEvidence(sha(expected?.targetControllerSha)&&typeof expected.requestId==='string'&&receipt.requestId===expected.requestId&&receipt.status==='SUCCEEDED'&&receipt.result?.actualControllerSha===expected.targetControllerSha&&receipt.result?.code==='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'&&Number.isFinite(timestamp(receipt.completedAt)),'INSTALLATION_SUCCESS_RECEIPT_REQUIRED');
  return receipt;
 }

import {validateNativeCoreEffect} from '../writer-b/native-core-release.mjs';
// Read-only port must read actual installed Core files, not candidate checkout bytes.
export async function verifyInstalledCoreFiles({effectBytes,approvedEffectSha256,installedCoreSha,candidateSourceSha=installedCoreSha,readInstalledBytes}){
 requireEvidence(Buffer.isBuffer(effectBytes)&&/^[a-f0-9]{64}$/.test(approvedEffectSha256??'')&&createHash('sha256').update(effectBytes).digest('hex')===approvedEffectSha256,'CORE_EFFECT_HASH_MISMATCH');
 const effect=validateNativeCoreEffect(JSON.parse(effectBytes.toString('utf8')));
 requireEvidence(effect.mode==='ACTIVATE'&&sha(installedCoreSha)&&sha(candidateSourceSha)&&effect.candidateSourceSha===candidateSourceSha&&effect.files.length>0,'CORE_EFFECT_SCOPE_MISMATCH');
 const seen=new Set();
 for(const file of effect.files){
  const key=file.path.toLowerCase();
  requireEvidence(!seen.has(key),'CORE_EFFECT_DUPLICATE_PATH');seen.add(key);
  const bytes=await readInstalledBytes(file.path,installedCoreSha);
  requireEvidence(Buffer.isBuffer(bytes)&&createHash('sha256').update(bytes).digest('hex')===file.afterSha256,'CORE_INSTALLED_FILE_HASH_MISMATCH');
 }
 return {status:'CORE_EFFECT_FILES_VERIFIED',checked:seen.size,installedCoreSha,executionAuthorized:false};
}

import {readNativeCoreSnapshotSync} from '../controller/core-native-readonly.mjs';
// Local authenticated execution context only; selected release is not active-process proof.
export function verifySelectedCoreEffect({effectBytes,approvedEffectSha256,installedCoreSha,candidateSourceSha=installedCoreSha,readSnapshot=readNativeCoreSnapshotSync}){
 requireEvidence(Buffer.isBuffer(effectBytes)&&/^[a-f0-9]{64}$/.test(approvedEffectSha256??'')&&createHash('sha256').update(effectBytes).digest('hex')===approvedEffectSha256,'CORE_EFFECT_HASH_MISMATCH');
 const effect=validateNativeCoreEffect(JSON.parse(effectBytes.toString('utf8')));
 requireEvidence(effect.mode==='ACTIVATE'&&sha(installedCoreSha)&&sha(candidateSourceSha)&&effect.candidateSourceSha===candidateSourceSha&&effect.files.length>0,'CORE_EFFECT_SCOPE_MISMATCH');
 const snapshot=readSnapshot({includeInventory:true}),selected=snapshot?.nativeCore?.selected,local=snapshot?.selectedReleaseInventory;
 requireEvidence(snapshot?.nativeCore?.status==='PASS'&&selected?.status==='VERIFIED'&&selected.sourceSha===installedCoreSha&&local?.status==='PASS'&&local.scope==='NATIVE_RELEASE_MANIFEST_ONLY'&&local.sourceSha===installedCoreSha&&/^[a-f0-9]{64}$/.test(selected.manifestSha256??'')&&local.manifestSha256===selected.manifestSha256&&Array.isArray(local.files)&&local.fileCount===local.files.length&&createHash('sha256').update(JSON.stringify(local.files)).digest('hex')===local.inventorySha256,'CORE_SELECTED_INVENTORY_UNVERIFIED');
 const rows=new Map();
 for(const f of local.files){
  requireEvidence(typeof f.path==='string'&&/^[a-f0-9]{64}$/.test(f.sha256??'')&&!rows.has(f.path.toLowerCase()),'CORE_SELECTED_INVENTORY_INVALID');
  rows.set(f.path.toLowerCase(),f);
 }
 for(const f of effect.files){const actual=rows.get(f.path.toLowerCase());requireEvidence(actual?.path===f.path&&actual.sha256===f.afterSha256,'CORE_INSTALLED_FILE_HASH_MISMATCH');}
 return {status:'CORE_EFFECT_FILES_VERIFIED',checked:effect.files.length,installedCoreSha,manifestSha256:local.manifestSha256,selectionScope:'SELECTED_NOT_ACTIVE_PROCESS',executionAuthorized:false};
}

// The authenticated issue reader supplies the existing publisher snapshot.
// A published result alone does not establish a completion timestamp.
export async function verifyPublishedInstallationObservation({expected,location,readBytes,readIssue,now,maxAgeMs=900000}){
 const receipt=await readInstallationSuccessReceipt({expected,location,readBytes});
 const observation=await readSharedObservation(readIssue);
 if(receipt.result.code==='WRITER_NATIVE_CORE_REGISTERED'){
  const item=id=>{const row=observation.items.find(x=>x.id===id);requireEvidence(row?.status==='VALID','OBSERVATION_ITEM_INVALID');return row.value;};
  const observed=timestamp(item(2)),registered=timestamp(receipt.writerExecutionIdentity.observedAt),writer=item(7),core=item(8),integrity=item(18),c=integrity?.controller;
  requireEvidence(Number.isFinite(now)&&Number.isSafeInteger(maxAgeMs)&&maxAgeMs>0&&maxAgeMs<=900000&&Number.isFinite(registered)&&observed>=registered&&observed<=now&&now-observed<=maxAgeMs,'OBSERVATION_STALE');
  requireEvidence(writer?.requestId===receipt.requestId&&writer.manifestSha256===receipt.writerManifestSha256,'OBSERVATION_RECEIPT_MISMATCH');
  requireEvidence(c?.state==='VERIFIED'&&Number.isSafeInteger(c.checked)&&c.checked>0&&c.matched===c.checked&&c.mismatched===0&&integrity.coreReleaseDirPresent===true&&integrity.receiverStatusPresent===true,'OBSERVATION_INTEGRITY_FAILED');
  requireEvidence(core?.repository==='ansqhd5774-Choi/zgmini'&&core.coreReleaseSha===expected.coreSha&&core.lastCompletedCheckoutSha===expected.coreSha,'OBSERVATION_CORE_SHA_MISMATCH');
  requireEvidence(timestamp(core.lastCompletedAt)>=registered&&timestamp(core.lastCompletedAt)<=observed&&core.lastCompletedStatus==='COMPLETE'&&core.collectionStatus==='COMPLETE'&&core.publicationExit===0&&typeof expected.marketStatus==='string'&&expected.marketStatus.length>0&&core.marketStatus===expected.marketStatus&&Array.isArray(core.marketValidationIssues)&&core.marketValidationIssues.length===0&&Array.isArray(core.marketFailures)&&core.marketFailures.length===0,'OBSERVATION_PUBLICATION_FAILED');
  return {status:'NATIVE_CORE_OBSERVATION_VERIFIED',executionAuthorized:false,coreFileIntegrityVerified:false,requestId:receipt.requestId,completedAt:core.lastCompletedAt,completionSource:'SHARED_OBSERVATION_ITEM_8',observationSha256:observation.sha256,registeredManifestSha256:receipt.writerManifestSha256,registeredEffectSha256:receipt.writerEffectSha256};
 }
 const latest=observation.items.find(x=>x.id===15);
 const value=latest?.value;
 requireEvidence(latest?.status==='VALID'&&value?.requestId===receipt.requestId&&value.status==='SUCCEEDED'&&value.code===receipt.result.code&&value.installedSha===receipt.result.actualControllerSha&&Number.isFinite(timestamp(value.completedAt)),'OBSERVATION_RECEIPT_MISMATCH');
 requireEvidence(receipt.completedAt===null||timestamp(receipt.completedAt)===timestamp(value.completedAt),'OBSERVATION_RECEIPT_MISMATCH');
 const bound={...receipt,completedAt:value.completedAt};
 return {...verifyControllerObservation({expected,receipt:bound,items:observation.items,now,maxAgeMs}),completedAt:bound.completedAt,completionSource:'SHARED_OBSERVATION_ITEM_15',observationSha256:observation.sha256};
}

// Run within the existing authenticated local reader context, never a PR runner.
export async function verifyOperationalInstallation({expected,location,readBytes,readIssue,now,maxAgeMs,effectBytes,approvedEffectSha256,readSnapshot=readNativeCoreSnapshotSync}){
 const observed=await verifyPublishedInstallationObservation({expected,location,readBytes,readIssue,now,maxAgeMs});
 const snapshot=readSnapshot({includeInventory:true});
 const files=verifySelectedCoreEffect({effectBytes,approvedEffectSha256,installedCoreSha:expected.coreSha,candidateSourceSha:expected.candidateSourceSha??expected.coreSha,readSnapshot:()=>snapshot});
 if(observed.status==='NATIVE_CORE_OBSERVATION_VERIFIED')requireEvidence(approvedEffectSha256===observed.registeredEffectSha256&&files.manifestSha256===observed.registeredManifestSha256&&snapshot.nativeCore.selected.requestId===expected.requestId,'CORE_EFFECT_SCOPE_MISMATCH');
 const native=snapshot.nativeCore;
 const activeVerified=native.active?.verified===true&&native.active.sourceSha===expected.coreSha;
 const completed=native.completed;
 const idleVerified=native.active?.status==='IDLE'&&completed?.status==='VERIFIED'&&completed.code==='NATIVE_CORE_COMPLETED_LINEAGE_VERIFIED'&&completed.lineageVerified===true&&completed.sourceSha===expected.coreSha&&completed.manifestSha256===files.manifestSha256&&completed.collectionExit===0&&completed.publicationExit===0&&completed.allBusinessDataVerified===true&&timestamp(completed.finalReportAt)>=timestamp(observed.completedAt)&&timestamp(completed.finalReportAt)<=now;
 requireEvidence(native.selectedDiffersFromActive===false&&(activeVerified||idleVerified),'CORE_ACTIVE_SOURCE_UNVERIFIED');
 return {...observed,status:'OPERATIONAL_INSTALLATION_VERIFIED',coreFileIntegrityVerified:true,activeCoreSha:activeVerified?native.active.sourceSha:null,completedCoreSha:idleVerified?completed.sourceSha:null,checked:files.checked,manifestSha256:files.manifestSha256,executionAuthorized:false};
}

 // Restricted projection for an authenticated read-only caller. No full inventory delivery.
 export function projectApprovedCoreFileEvidence({effectBytes,approvedEffectSha256,installedCoreSha,candidateSourceSha,readSnapshot=readNativeCoreSnapshotSync}){
  const snapshot=readSnapshot({includeInventory:true});
  const verified=verifySelectedCoreEffect({effectBytes,approvedEffectSha256,installedCoreSha,candidateSourceSha,readSnapshot:()=>snapshot});
  const effect=validateNativeCoreEffect(JSON.parse(effectBytes.toString('utf8')));
  const rows=new Map(snapshot.selectedReleaseInventory.files.map(f=>[f.path,f]));
  return {...verified,approvedEffectSha256,files:effect.files.map(f=>({path:f.path,afterSha256:rows.get(f.path).sha256,status:'MATCH'})),operationalWrites:0};
 }
