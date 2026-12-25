import {createHash} from 'node:crypto';
import {readOwnerApprovedSubmissionScopeForInstalledSource,ownerSubmissionPolicy} from '../ci-approval/public-owner-submission-scope.mjs';
import {verifyApprovalManifest} from './controller-update-approval-preflight.mjs';
import {advanceCheckpoint} from './8656-event-state.mjs';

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

// Store must provide durable atomic compare-and-swap, not a process-local cache.
// A conflict requires rereading authoritative evidence; never retry a side effect.
export async function persistCheckpoint({store,key,expectedRevision,next,evidenceKey}){
 if(!store||typeof store.read!=='function'||typeof store.compareAndSwap!=='function'||typeof key!=='string'||!key||!Number.isSafeInteger(expectedRevision)||expectedRevision<0) throw Error('INVALID_STORE_CONTRACT');
 const row=await store.read(key);
 if(!row||!Number.isSafeInteger(row.revision)||row.revision!==expectedRevision) return {status:'RECONCILE_REQUIRED'};
 const result=advanceCheckpoint(row.checkpoint,next,evidenceKey);
 if(result.status==='DUPLICATE') return result;
 const updated={revision:row.revision+1,checkpoint:result.checkpoint};
 if(await store.compareAndSwap(key,row.revision,updated)!==true) return {status:'RECONCILE_REQUIRED'};
 return {status:'CHECKPOINT_SAVED',...updated,executionAuthorized:false};
}
