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
