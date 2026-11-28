// Owner-side preparation/finalization primitives for the already activated #4135 grant.
// This module never performs host IO, changes policy/ACLs, enables variables or dispatches Writer.
import {
  POLICY_INSTALL as F, ACTIVATED_4135_PREIMAGE as PREV,
  policyDigest as hash, isFresh4135SuccessorRequestId,
  reviewActivatedWriter4135Successor, makeActivated4135SuccessorProof
} from './native-policy-install.mjs';

const need=(value,code)=>{if(!value)throw Error(code)};
const HEX=(value,n)=>typeof value==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(value);

function parseCanonicalScope(bytes,code){
  need(Buffer.isBuffer(bytes)&&bytes.length>=100&&bytes.length<=131072,code);
  let value;
  try{value=JSON.parse(bytes.toString('utf8'))}catch{throw Error(code)}
  need(value?.schema==='ZGMINI_CI_NATIVE_READONLY_SCOPE_V1'&&
    Buffer.from(JSON.stringify(value)+'\n').equals(bytes)&&
    typeof value.approvalBytesBase64==='string'&&typeof value.requestBytesBase64==='string'&&
    value.policy&&typeof value.policy==='object'&&!Array.isArray(value.policy),code);
  const approval=Buffer.from(value.approvalBytesBase64,'base64');
  const request=Buffer.from(value.requestBytesBase64,'base64');
  need(approval.toString('base64')===value.approvalBytesBase64&&
    request.toString('base64')===value.requestBytesBase64&&
    hash(approval)===F.approvalSha256,code);
  return {value,approval,request};
}

// The approved request's only permitted byte-level change is a fresh UUID.
// This prevents a successor from widening the old business effect.
export function make4135SuccessorRequestBytes({originalRequestBytes,successorRequestId}={}){
  need(Buffer.isBuffer(originalRequestBytes)&&originalRequestBytes.length<=32768&&
    hash(originalRequestBytes)===F.requestSha256,
    'NATIVE_POLICY_SUCCESSOR_ORIGINAL_REQUEST_STOP');
  let original;
  try{original=JSON.parse(originalRequestBytes.toString('utf8'))}
  catch{throw Error('NATIVE_POLICY_SUCCESSOR_ORIGINAL_REQUEST_STOP')}
  need(original&&typeof original==='object'&&!Array.isArray(original)&&
    Buffer.from(JSON.stringify(original)).equals(originalRequestBytes)&&
    original.schema==='ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1'&&
    original.requestId===F.requestId&&
    original.approvalManifestPath===F.approvalPath&&
    original.approvalManifestSha256===F.approvalSha256,
    'NATIVE_POLICY_SUCCESSOR_ORIGINAL_REQUEST_STOP');
  need(isFresh4135SuccessorRequestId(successorRequestId)&&
    successorRequestId!=='310c8035-7cbb-4158-afde-f759a95c852b',
    'NATIVE_POLICY_SUCCESSOR_REQUEST_ID_STOP');
  const next={...original,requestId:successorRequestId};
  const bytes=Buffer.from(JSON.stringify(next));
  need(hash(Buffer.from(JSON.stringify({...next,requestId:F.requestId})))===F.requestSha256,
    'NATIVE_POLICY_SUCCESSOR_REQUEST_MUTATION_STOP');
  return Object.freeze({bytes,sha256:hash(bytes),requestId:successorRequestId});
}

// Build a review-only package from the active installed Scope and a proposed
// policy. The existing review verifier authenticates the previous failed run,
// original claim, consumed request, new effect key and approved effect identity.
export function prepare4135ActivatedSuccessor({oldScopeBytes,oldProof,priorDispatch,
  receiverRun,receiverJobs,successorRequestId,nextPolicy}={}){
  const old=parseCanonicalScope(oldScopeBytes,'NATIVE_POLICY_SUCCESSOR_OLD_SCOPE_STOP');
  need(hash(oldScopeBytes)===PREV.scopeSha256&&
    hash(JSON.stringify(old.value.policy))===PREV.policySha256&&
    hash(old.request)===F.requestSha256,
    'NATIVE_POLICY_SUCCESSOR_OLD_PREIMAGE_STOP');
  const request=make4135SuccessorRequestBytes({
    originalRequestBytes:old.request,successorRequestId
  });
  const p=old.value.policy,q=nextPolicy;
  need(q&&typeof q==='object'&&!Array.isArray(q)&&
    q.approvedRequestSha256===request.sha256&&
    q.policyRevision===q.nativeWriterBControlSha&&
    q.nativeWriterBControlSha!==p.nativeWriterBControlSha&&
    HEX(q.nativeWriterBControlSha,40)&&
    q.nativeWriterBAdapterSha256!==p.nativeWriterBAdapterSha256&&
    HEX(q.nativeWriterBAdapterSha256,64)&&
    q.sourceHeadSha!==p.sourceHeadSha&&HEX(q.sourceHeadSha,40)&&
    HEX(q.sourceWorkflowBlobSha,40),
    'NATIVE_POLICY_SUCCESSOR_NEW_POLICY_PIN_STOP');
  const changed=new Set(['approvedRequestSha256','policyRevision','nativeWriterBControlSha',
    'nativeWriterBAdapterSha256','sourceHeadSha','sourceWorkflowBlobSha']);
  need(Object.keys(q).length===Object.keys(p).length&&
    Object.keys(p).every(k=>Object.hasOwn(q,k)&&
      (changed.has(k)||JSON.stringify(q[k])===JSON.stringify(p[k]))),
    'NATIVE_POLICY_SUCCESSOR_POLICY_DRIFT_STOP');
  const nextScope=Buffer.from(JSON.stringify({
    schema:'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1',policy:q,
    approvalBytesBase64:old.approval.toString('base64'),
    requestBytesBase64:request.bytes.toString('base64')
  })+'\n');
  const review=reviewActivatedWriter4135Successor({
    oldScopeBytes,newScopeBytes:nextScope,oldProof,priorDispatch,receiverRun,receiverJobs
  });
  need(review.state==='SUCCESSOR_REVIEW_ONLY'&&review.canInstall===false&&
    review.canDispatch===false&&review.requiresIndependentOwnerHostCAS===true&&
    review.requiresNewIndependentProof===true&&review.newRequestId===successorRequestId,
    'NATIVE_POLICY_SUCCESSOR_REVIEW_STOP');
  return Object.freeze({
    schema:'ZGMINI_NATIVE_POLICY_SUCCESSOR_OWNER_PACKAGE_V1',
    state:'REVIEWED_NOT_INSTALLED',scopeBytes:nextScope,scopeSha256:hash(nextScope),
    requestId:successorRequestId,requestSha256:request.sha256,
    previousScopeSha256:PREV.scopeSha256,previousProofSha256:PREV.proofSha256,
    previousReceiptSha256:PREV.receiptSha256,previousEffectKey:PREV.effectKey,
    review,canInstall:false,canDispatch:false,variablesChanged:false
  });
}

// Accept the two independently captured Owner host reports only after each has
// verified exact previous Scope/Proof, both protected backups, and claim state.
// This creates the receipt/proof bytes; it does not publish them.
export function finalize4135ActivatedSuccessor({packagePlan,hostReports,
  priorReceiptBytes,installationRequestId}={}){
  need(packagePlan?.schema==='ZGMINI_NATIVE_POLICY_SUCCESSOR_OWNER_PACKAGE_V1'&&
    packagePlan.state==='REVIEWED_NOT_INSTALLED'&&
    packagePlan.canInstall===false&&packagePlan.canDispatch===false&&
    Buffer.isBuffer(packagePlan.scopeBytes)&&
    hash(packagePlan.scopeBytes)===packagePlan.scopeSha256,
    'NATIVE_POLICY_SUCCESSOR_PACKAGE_STOP');
  const scope=parseCanonicalScope(packagePlan.scopeBytes,'NATIVE_POLICY_SUCCESSOR_PACKAGE_SCOPE_STOP');
  need(hash(scope.request)===packagePlan.requestSha256&&
    scope.value.policy.approvedRequestSha256===packagePlan.requestSha256,
    'NATIVE_POLICY_SUCCESSOR_PACKAGE_REQUEST_STOP');
  need(Array.isArray(hostReports)&&hostReports.length===2,
    'NATIVE_POLICY_SUCCESSOR_HOST_REPORTS_STOP');
  const reports=[];
  for(const host of F.hosts){
    const rows=hostReports.filter(x=>x?.host===host);
    need(rows.length===1,'NATIVE_POLICY_SUCCESSOR_HOST_IDENTITY_STOP');
    const x=rows[0];
    need(x.status==='SUCCESSOR_SCOPE_INSTALLED_VERIFIED'&&
      x.scopeSha256===packagePlan.scopeSha256&&
      x.policySha256===hash(JSON.stringify(scope.value.policy))&&
      x.previousScopeSha256===PREV.scopeSha256&&
      x.previousProofSha256===PREV.proofSha256&&
      HEX(x.aclSha256,64)&&x.aclVerified===true&&
      x.independentOperatorVerified===true&&
      x.originalClaimPreserved===true&&x.successorClaimAbsent===true&&
      x.backupVerified===true&&typeof x.observedAt==='string'&&
      Number.isFinite(Date.parse(x.observedAt)),
      'NATIVE_POLICY_SUCCESSOR_HOST_REPORT_STOP');
    reports.push(x);
  }
  need(reports[0].scopeSha256===reports[1].scopeSha256&&
    reports[0].policySha256===reports[1].policySha256,
    'NATIVE_POLICY_SUCCESSOR_HOST_PARITY_STOP');
  need(typeof installationRequestId==='string'&&
    /^native-policy-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(installationRequestId),
    'NATIVE_POLICY_SUCCESSOR_INSTALLATION_ID_STOP');
  const policy=scope.value.policy;
  const receipt={
    schema:'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1',
    effect:'B_WRITER_SOURCE',status:'POLICY_INSTALLED_VERIFIED',
    installationRequestId,successorRequestId:packagePlan.requestId,
    nativePolicySha256:hash(JSON.stringify(policy)),
    actualControllerSha:policy.installedControllerSha,
    approvalSha256:F.approvalSha256,requestSha256:packagePlan.requestSha256,
    previousScopeSha256:PREV.scopeSha256,previousPolicySha256:PREV.policySha256,
    previousProofSha256:PREV.proofSha256,previousReceiptPath:PREV.receiptPath,
    previousReceiptSha256:PREV.receiptSha256,previousEffectKey:PREV.effectKey,
    failedReceiverRunId:PREV.failedReceiverRunId,failedInstallEffect:'NOT_STARTED',
    originalDispatchPreserved:true,originalWriterClaimPreserved:true,
    controllerChanged:false,writerChanged:false,variablesChanged:false,dispatched:false,
    hosts:reports
  };
  const receiptBytes=Buffer.from(JSON.stringify(receipt));
  const proof=makeActivated4135SuccessorProof({
    policy,receipt,receiptBytes,priorReceiptBytes,
    requestBytes:scope.request,installationRequestId
  });
  return Object.freeze({
    receipt,receiptBytes,receiptSha256:hash(receiptBytes),proof,
    proofBytes:Buffer.from(JSON.stringify(proof)+'\n'),
    status:'RECEIPT_READY_NOT_PUBLISHED',variablesChanged:false,dispatched:false
  });
}
