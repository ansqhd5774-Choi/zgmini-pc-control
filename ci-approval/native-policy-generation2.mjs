// Second successor only. The previous verifier and its historical pins stay intact.
import {POLICY_INSTALL as F, policyDigest as hash, verifyActivated4135SuccessorReceipt,
 isFresh4135SuccessorRequestId} from './native-policy-install.mjs';
import {review4135InstalledNextGeneration} from './native-policy-successor-owner.mjs';

export const GENERATION2_PREIMAGE=Object.freeze({
 scopeSha256:'1e1033730fd446614de924d64e42166620209e5fb068a52e61c8c9b7e8928f31',
 policySha256:'d06eeef8e53a6bb3ad4ee3648acd1b8ffbd07e53226241de849d2302c61b9dad',
 proofSha256:'ce488eba72c6e4abefb1db6b86d994d9a38a4769ba0844fae3a4d6e66542fa07',
 receiptSha256:'14bca72e37b8808b8a6ac6604e4c677bb5a21d97391139546d373c6a0504789c',
 receiptPath:'results/native-policy-99ff7015-ad04-470e-8b6d-36ea1adf850f.json',
 requestId:'310c8035-7cbb-4158-afde-f759a95c852b',
 effectKey:'897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65',
 dispatchSha256:'b870cd5284979d377219f1d3fa5492da14eebc430927c57bca2ea5550d0ab30f',
 failedReceiverRunId:46165285983
});
const P=GENERATION2_PREIMAGE;
const need=(v,c)=>{if(!v)throw Error('NATIVE_POLICY_GENERATION2_'+c+'_STOP')};
const hex=(s,n)=>typeof s==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(s);
const decode=s=>{need(typeof s==='string'&&s.length<180000,'BYTES');const b=Buffer.from(s,'base64');need(b.toString('base64')===s,'BYTES');return b};

export function verify4135Generation2Receipt(receipt,policy,{priorReceiptBytes,ancestorReceiptBytes,requestBytes}={}){
 need(receipt?.schema==='ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V2','RECEIPT');
 need(Buffer.isBuffer(priorReceiptBytes)&&hash(priorReceiptBytes)===P.receiptSha256,'PREDECESSOR_RECEIPT');
 const oldScopeBytes=decode(receipt.previousScopeBase64),oldProofBytes=decode(receipt.previousProofBase64);
 need(hash(oldScopeBytes)===P.scopeSha256&&hash(oldProofBytes)===P.proofSha256,'PREDECESSOR_BYTES');
 const oldScope=JSON.parse(oldScopeBytes),oldProof=JSON.parse(oldProofBytes),prior=JSON.parse(priorReceiptBytes);
 const oldRequest=decode(oldScope.requestBytesBase64),approval=decode(oldScope.approvalBytesBase64);
 verifyActivated4135SuccessorReceipt(prior,oldScope.policy,{priorReceiptBytes:ancestorReceiptBytes,requestBytes:oldRequest});
 need(oldProof.installationReceiptSha256===P.receiptSha256&&oldProof.installationReceiptPath===P.receiptPath&&
  oldProof.nativePolicySha256===P.policySha256&&hash(JSON.stringify(oldScope.policy))===P.policySha256&&
  prior.hosts.every(h=>h.scopeSha256===P.scopeSha256)&&hash(approval)===F.approvalSha256,'PREDECESSOR_POLICY');
 need(Buffer.isBuffer(requestBytes)&&requestBytes.length<32768&&hash(requestBytes)===policy?.approvedRequestSha256,'REQUEST_BYTES');
 const request=JSON.parse(requestBytes),id=request.requestId;
 need(Buffer.from(JSON.stringify(request)).equals(requestBytes)&&isFresh4135SuccessorRequestId(id)&&
  id!==P.requestId&&id!=='49428fe3-8667-4589-b1a2-8a067dfb536e'&&
  hash(JSON.stringify({...request,requestId:F.requestId}))===F.requestSha256,'REQUEST');
 const mutable=new Set(['approvedRequestSha256','policyRevision','nativeWriterBControlSha',
  'nativeWriterBAdapterSha256','sourceHeadSha','sourceWorkflowBlobSha','sourceWorkflowId','sourceWorkflowPath']);
 need(policy&&Object.keys(policy).length===Object.keys(oldScope.policy).length&&
  Object.keys(oldScope.policy).every(k=>Object.hasOwn(policy,k)&&(mutable.has(k)||JSON.stringify(policy[k])===JSON.stringify(oldScope.policy[k])))&&
  policy.policyRevision===policy.nativeWriterBControlSha&&hex(policy.nativeWriterBControlSha,40)&&
  policy.nativeWriterBControlSha!==oldScope.policy.nativeWriterBControlSha&&hex(policy.nativeWriterBAdapterSha256,64)&&
  hex(policy.sourceHeadSha,40)&&policy.sourceHeadSha!==oldScope.policy.sourceHeadSha&&hex(policy.sourceWorkflowBlobSha,40)&&
  policy.sourceWorkflowId===434557874&&policy.sourceWorkflowPath==='.github/workflows/native-writer-b-source-review.yml','POLICY');
 const scopeBytes=Buffer.from(JSON.stringify({...oldScope,policy,requestBytesBase64:requestBytes.toString('base64')})+'\n');
 const policySha=hash(JSON.stringify(policy));
 need(receipt.effect==='B_WRITER_SOURCE'&&receipt.status==='POLICY_INSTALLED_VERIFIED'&&
  /^native-policy-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(receipt.installationRequestId??'')&&
  receipt.successorRequestId===id&&receipt.nativePolicySha256===policySha&&receipt.requestSha256===hash(requestBytes)&&
  receipt.actualControllerSha===policy.installedControllerSha&&receipt.approvalSha256===F.approvalSha256&&
  receipt.previousScopeSha256===P.scopeSha256&&receipt.previousProofSha256===P.proofSha256&&
  receipt.previousPolicySha256===P.policySha256&&receipt.previousReceiptPath===P.receiptPath&&
  receipt.previousReceiptSha256===P.receiptSha256&&receipt.previousEffectKey===P.effectKey&&
  receipt.previousDispatchSha256===P.dispatchSha256&&receipt.failedReceiverRunId===P.failedReceiverRunId&&
  receipt.failedInstallEffect==='NOT_STARTED'&&receipt.originalDispatchPreserved===true&&
  receipt.originalWriterClaimPreserved===true&&receipt.controllerChanged===false&&receipt.writerChanged===false&&
  receipt.variablesChanged===false&&receipt.dispatched===false,'RECEIPT_EFFECT');
 need(Array.isArray(receipt.hosts)&&receipt.hosts.length===2,'HOSTS');
 for(const host of F.hosts){
  const rows=receipt.hosts.filter(h=>h?.host===host);need(rows.length===1,'HOST_IDENTITY');
  const h=rows[0];need(h.status==='SUCCESSOR_SCOPE_INSTALLED_VERIFIED'&&h.scopeSha256===hash(scopeBytes)&&
   h.policySha256===policySha&&h.previousScopeSha256===P.scopeSha256&&h.previousProofSha256===P.proofSha256&&
   h.aclVerified===true&&hex(h.aclSha256,64)&&h.independentOperatorVerified===true&&h.backupVerified===true&&
   h.originalClaimPreserved===true&&h.successorClaimAbsent===true&&
   typeof h.observedAt==='string'&&Number.isFinite(Date.parse(h.observedAt)),'HOST_EVIDENCE');
 }
 return receipt;
}

// Called only with actual independent host reports, after Swap on BOTH hosts.
// It creates bytes; it does not publish, install or dispatch anything.
export function finalize4135Generation2({evidence,successorRequestId,nextPolicy,sourceWorkflowEvidence,hostReports,installationRequestId}={}){
 const plan=review4135InstalledNextGeneration({evidence,successorRequestId,nextPolicy,sourceWorkflowEvidence});
 const scope=JSON.parse(plan.scopeBytes),policy=scope.policy;
 const receipt={schema:'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V2',effect:'B_WRITER_SOURCE',
  status:'POLICY_INSTALLED_VERIFIED',installationRequestId,successorRequestId,
  nativePolicySha256:hash(JSON.stringify(policy)),actualControllerSha:policy.installedControllerSha,
  approvalSha256:F.approvalSha256,requestSha256:plan.requestSha256,
  previousScopeSha256:P.scopeSha256,previousPolicySha256:P.policySha256,previousProofSha256:P.proofSha256,
  previousReceiptPath:P.receiptPath,previousReceiptSha256:P.receiptSha256,previousEffectKey:P.effectKey,
  previousDispatchSha256:P.dispatchSha256,failedReceiverRunId:P.failedReceiverRunId,failedInstallEffect:'NOT_STARTED',
  previousScopeBase64:evidence.scopeBytes.toString('base64'),previousProofBase64:evidence.proofBytes.toString('base64'),
  originalDispatchPreserved:true,originalWriterClaimPreserved:true,controllerChanged:false,writerChanged:false,
  variablesChanged:false,dispatched:false,hosts:hostReports};
 verify4135Generation2Receipt(receipt,policy,{priorReceiptBytes:evidence.receiptBytes,
  ancestorReceiptBytes:evidence.priorReceiptBytes,requestBytes:decode(scope.requestBytesBase64)});
 const receiptBytes=Buffer.from(JSON.stringify(receipt));
 const proof={schema:'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V2',effect:'B_WRITER_SOURCE',policy,
  nativePolicySha256:receipt.nativePolicySha256,actualControllerSha:policy.installedControllerSha,
  installationRequestId,installationReceiptPath:'results/'+installationRequestId+'.json',
  installationReceiptSha256:hash(receiptBytes),successorRequestId,
  previousReceiptSha256:P.receiptSha256,previousEffectKey:P.effectKey};
 return {receipt,receiptBytes,receiptSha256:hash(receiptBytes),proof,proofBytes:Buffer.from(JSON.stringify(proof)+'\n')};
}
