import {createHash} from 'node:crypto';
import {readOwnerApprovedSubmissionScopeForInstalledSource,ownerSubmissionPolicy} from '../ci-approval/public-owner-submission-scope.mjs';
import {verifyApprovalManifest} from './controller-update-approval-preflight.mjs';

// Trusted adapters only; publication evidence is not receiver authorization.
export async function verifyDualApproval({getJson,installedSourceSha,targetSha,workflowId,workflowBlobSha,manifestBytes,preflight}){
 const scope=await readOwnerApprovedSubmissionScopeForInstalledSource({getJson,installedSourceSha,targetSha,workflowId,workflowBlobSha});
 const policy=ownerSubmissionPolicy(scope);
 const bytes=Buffer.from(manifestBytes);
 const digest=createHash('sha256').update(bytes).digest('hex');
 const manifest=JSON.parse(bytes.toString('utf8'));
 if(policy.installedSha!==installedSourceSha||policy.targetSha!==targetSha||policy.manifestSha256!==digest||manifest.installedSha!==installedSourceSha||manifest.targetSha!==targetSha) throw Error('APPROVAL_PIN_MISMATCH');
 const result=verifyApprovalManifest({...preflight,manifest});
 if(result.status!=='PASS') throw Error('APPROVAL_PREFLIGHT_FAILED');
 return Object.freeze({approvalPrNumber:scope.approvalPrNumber,manifestSha256:digest,targetSha,executionAuthorized:false});
}

