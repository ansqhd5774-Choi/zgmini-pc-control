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
