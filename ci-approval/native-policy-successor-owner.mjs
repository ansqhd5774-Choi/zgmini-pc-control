// Owner-side preparation/finalization primitives for the already activated #4135 grant.
// This module never performs host IO, changes policy/ACLs, enables variables or dispatches Writer.
import {createHash} from 'node:crypto';
import {
  POLICY_INSTALL as F, ACTIVATED_4135_PREIMAGE as PREV,
  policyDigest as hash, isFresh4135SuccessorRequestId,
  reviewActivatedWriter4135Successor, makeActivated4135SuccessorProof,
  verifyActivated4135SuccessorReceipt
} from './native-policy-install.mjs';

const need=(value,code)=>{if(!value)throw Error(code)};
const HEX=(value,n)=>typeof value==='string'&&new RegExp('^[a-f0-9]{'+n+'}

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


// Read-only reconciliation of a generation that has already been activated
// and whose Publisher effect has been consumed. It creates no next request,
// Owner package, installation, policy change, or dispatch authority.
export function review4135ConsumedActiveGeneration({
 scopeBytes,proofBytes,receiptBytes,priorReceiptBytes,dispatchBytes,receiverEvidence
}={}){
 const stop=code=>{throw Error('NATIVE_POLICY_ACTIVE_GENERATION_'+code+'_STOP')};
 const scope=parseCanonicalScope(scopeBytes,'NATIVE_POLICY_ACTIVE_GENERATION_SCOPE_STOP');
 let proof,receipt,dispatch;
 try{
  proof=JSON.parse(Buffer.from(proofBytes).toString('utf8'));
  receipt=JSON.parse(Buffer.from(receiptBytes).toString('utf8'));
  dispatch=JSON.parse(Buffer.from(dispatchBytes).toString('utf8'));
 }catch{stop('JSON')}
 need(Buffer.isBuffer(proofBytes)&&proofBytes.length<=65536&&
  Buffer.from(JSON.stringify(proof)+'\n').equals(proofBytes),
  'NATIVE_POLICY_ACTIVE_GENERATION_PROOF_BYTES_STOP');
 need(Buffer.isBuffer(receiptBytes)&&receiptBytes.length<=65536&&
  hash(receiptBytes)===proof.installationReceiptSha256&&
  proof.schema==='ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1'&&
  proof.effect==='B_WRITER_SOURCE'&&
  proof.installationReceiptPath==='results/'+receipt.installationRequestId+'.json'&&
  proof.installationRequestId===receipt.installationRequestId&&
  proof.successorRequestId===receipt.successorRequestId&&
  proof.previousReceiptSha256===PREV.receiptSha256&&
  proof.previousEffectKey===PREV.effectKey,
  'NATIVE_POLICY_ACTIVE_GENERATION_PROOF_RECEIPT_STOP');
 const policy=scope.value.policy;
 need(receipt.hosts?.length===2&&
  receipt.hosts[0].scopeSha256===hash(scopeBytes)&&
  receipt.hosts[1].scopeSha256===hash(scopeBytes)&&
  hash(JSON.stringify(policy))===proof.nativePolicySha256&&
  proof.nativePolicySha256===receipt.nativePolicySha256&&
  proof.actualControllerSha===policy.installedControllerSha&&
  receipt.actualControllerSha===policy.installedControllerSha&&
  hash(scope.approval)===receipt.approvalSha256&&
  hash(scope.request)===policy.approvedRequestSha256,
  'NATIVE_POLICY_ACTIVE_GENERATION_SCOPE_PROOF_STOP');
 verifyActivated4135SuccessorReceipt(receipt,policy,{
  priorReceiptBytes,requestBytes:scope.request
 });
 const request=JSON.parse(scope.request.toString('utf8'));
 need(request.requestId===receipt.successorRequestId&&
  request.approvalManifestPath===F.approvalPath&&
  request.approvalManifestSha256===F.approvalSha256&&
  request.operation==='pc-writer-source-install'&&
  request.controlRepository==='ansqhd5774-Choi/zgmini-pc-control',
  'NATIVE_POLICY_ACTIVE_GENERATION_REQUEST_STOP');
 const key=hash(JSON.stringify(['B_WRITER_SOURCE',
  policy.businessApprovalSha256,policy.approvedRequestSha256]));
 need(dispatch?.schema==='ZGMINI_CI_NATIVE_DISPATCH_RECEIPT_V1'&&
  dispatch.phase==='DISPATCH_ACCEPTED_NOT_EXECUTED'&&
  dispatch.effect==='B_WRITER_SOURCE'&&
  dispatch.receiver==='.github/workflows/ci-approved-writer-b-once.yml'&&
  dispatch.ref==='main'&&dispatch.effectKey===key&&
  dispatch.inputs?.effect_key===key&&
  dispatch.inputs?.request_sha256===policy.approvedRequestSha256&&
  dispatch.inputs?.approval_sha256===policy.businessApprovalSha256&&
  /^[1-9]\d*$/.test(dispatch.inputs?.source_run_id??'')&&
  dispatch.inputs?.source_attempt==='1'&&
  Number.isSafeInteger(dispatch.downstreamRunId),
  'NATIVE_POLICY_ACTIVE_GENERATION_DISPATCH_STOP');
 const e=receiverEvidence;
 need(e&&e.runId===dispatch.downstreamRunId&&
  e.workflowId===431989246&&
  e.workflowPath==='.github/workflows/ci-approved-writer-b-once.yml'&&
  e.event==='workflow_dispatch'&&e.actor==='github-actions[bot]'&&
  e.runAttempt===1&&e.conclusion==='failure'&&
  Number.isSafeInteger(e.sourceRunId)&&
  e.sourceRunId===Number(dispatch.inputs.source_run_id)&&
  e.sourceAttempt===1&&e.installedControlVerified===true&&
  e.candidateCheckout==='SUCCESS'&&e.executeStep==='FAILED',
  'NATIVE_POLICY_ACTIVE_GENERATION_RECEIVER_STOP');
 let result;
 try{result=JSON.parse(e.resultBytes.toString('utf8'))}catch{stop('RESULT')}
 need(Buffer.isBuffer(e.resultBytes)&&
  result.requestId===request.requestId&&
  result.status==='WRITER_B_PREFLIGHT_STOP'&&
  result.code==='WRITER_B_CANDIDATE_DRIFT_STOP'&&
  result.retry==='READ_ONLY_RECONCILE_NO_REEXECUTE'&&
  e.writerClaimCreated===false&&e.backupCreated===false&&
  e.writerTransactionReached===false,
  'NATIVE_POLICY_ACTIVE_GENERATION_EFFECT_STOP');
 return Object.freeze({
  state:'ACTIVE_GENERATION_CONSUMED_PREFLIGHT_FAILED',
  requestId:request.requestId,effectKey:key,
  sourceRunId:e.sourceRunId,receiverRunId:e.runId,
  currentScopeSha256:hash(scopeBytes),currentProofSha256:hash(proofBytes),
  currentReceiptSha256:hash(receiptBytes),
  previousReceiptSha256:proof.previousReceiptSha256,
  writerEffect:'NOT_STARTED',writerClaim:'NOT_CREATED',backup:'NOT_CREATED',
  publisherEffect:'CONSUMED',canPrepareNextRequest:false,
  canInstall:false,canDispatch:false,canReexecute:false,
  next:'READ_ONLY_RECONCILE_ONLY'
 });
}

// Prepare bytes for review only: no approval, host IO or dispatch authority is
// created here. The predecessor must first pass the existing generation audit.
export function prepare4135NextGenerationReview({evidence,successorRequestId,nextPolicy,sourceWorkflowEvidence}={}){
 const previous=review4135ConsumedActiveGeneration(evidence);
 need(previous.state==='ACTIVE_GENERATION_CONSUMED_PREFLIGHT_FAILED'&&previous.writerEffect==='NOT_STARTED',
  'NATIVE_POLICY_NEXT_GENERATION_PREDECESSOR_STOP');
 const old=parseCanonicalScope(evidence.scopeBytes,'NATIVE_POLICY_NEXT_GENERATION_SCOPE_STOP');
 const request=JSON.parse(old.request.toString('utf8'));
 need(isFresh4135SuccessorRequestId(successorRequestId)&&successorRequestId!==request.requestId,
  'NATIVE_POLICY_NEXT_GENERATION_REQUEST_STOP');
 const requestBytes=Buffer.from(JSON.stringify({...request,requestId:successorRequestId}));
 const p=old.value.policy,q=nextPolicy;
 const sourceIdentity=verifyNextGenerationSourceWorkflow({sourceWorkflowEvidence,policy:q});
 const mutable=new Set(['approvedRequestSha256','policyRevision','nativeWriterBControlSha',
  'nativeWriterBAdapterSha256','sourceHeadSha','sourceWorkflowBlobSha','sourceWorkflowId','sourceWorkflowPath']);
 need(q&&typeof q==='object'&&!Array.isArray(q)&&Object.keys(q).length===Object.keys(p).length&&
  Object.keys(p).every(k=>Object.hasOwn(q,k)&&(mutable.has(k)||JSON.stringify(q[k])===JSON.stringify(p[k])))&&
  q.approvedRequestSha256===hash(requestBytes)&&q.policyRevision===q.nativeWriterBControlSha&&
  HEX(q.nativeWriterBControlSha,40)&&q.nativeWriterBControlSha!==p.nativeWriterBControlSha&&
  HEX(q.nativeWriterBAdapterSha256,64)&&q.nativeWriterBAdapterSha256!==p.nativeWriterBAdapterSha256&&
  HEX(q.sourceHeadSha,40)&&q.sourceHeadSha!==p.sourceHeadSha&&HEX(q.sourceWorkflowBlobSha,40),
  'NATIVE_POLICY_NEXT_GENERATION_POLICY_STOP');
 const scopeBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1',policy:q,
  approvalBytesBase64:old.approval.toString('base64'),requestBytesBase64:requestBytes.toString('base64')})+'\n');
 const effectKey=hash(JSON.stringify(['B_WRITER_SOURCE',q.businessApprovalSha256,q.approvedRequestSha256]));
 need(effectKey!==previous.effectKey,'NATIVE_POLICY_NEXT_GENERATION_EFFECT_STOP');
 return Object.freeze({state:'NEXT_GENERATION_REVIEW_ONLY',scopeBytes,scopeSha256:hash(scopeBytes),
  requestId:successorRequestId,requestSha256:hash(requestBytes),effectKey,
  previousScopeSha256:previous.currentScopeSha256,previousProofSha256:previous.currentProofSha256,
  previousReceiptSha256:previous.currentReceiptSha256,previousEffectKey:previous.effectKey,
  canInstall:false,canDispatch:false,requiresHostCAS:true,requiresAuthorization:true,
  sourceWorkflow:sourceIdentity});
}

// This pins the reviewed lineage to the actual already-installed generation.
// It still does not attest live hosts or authorize an operational effect.
export function review4135InstalledNextGeneration(args={}){
 const r=prepare4135NextGenerationReview(args);
 need(r.previousScopeSha256==='1e1033730fd446614de924d64e42166620209e5fb068a52e61c8c9b7e8928f31'&&
  r.previousProofSha256==='ce488eba72c6e4abefb1db6b86d994d9a38a4769ba0844fae3a4d6e66542fa07'&&
  r.previousReceiptSha256==='14bca72e37b8808b8a6ac6604e4c677bb5a21d97391139546d373c6a0504789c'&&
  r.previousEffectKey==='897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65'&&
  hash(args.evidence.dispatchBytes)==='b870cd5284979d377219f1d3fa5492da14eebc430927c57bca2ea5550d0ab30f',
  'NATIVE_POLICY_NEXT_GENERATION_INSTALLED_LINEAGE_STOP');
 return r;
}
).test(value);
export const NEXT_GENERATION_SOURCE_CI=Object.freeze({
  workflowId:434557874,
  workflowPath:'.github/workflows/native-writer-b-source-review.yml',
  repositoryId:1442936296,
  repositoryFullName:'ansqhd5774-Choi/zgmini-pc-control'
});
function gitBlobSha(bytes){
  return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
}
function verifyNextGenerationSourceWorkflow({sourceWorkflowEvidence,policy}={}){
  const run=sourceWorkflowEvidence?.run,file=sourceWorkflowEvidence?.workflow;
  const expected=NEXT_GENERATION_SOURCE_CI;
  need(run&&Number.isSafeInteger(run.id)&&run.id>0&&
    run.workflow_id===expected.workflowId&&run.path===expected.workflowPath&&
    run.event==='pull_request'&&run.status==='completed'&&run.conclusion==='success'&&
    run.run_attempt===1&&run.head_sha===policy?.sourceHeadSha&&
    run.repository?.id===expected.repositoryId&&
    run.repository?.full_name===expected.repositoryFullName&&
    run.head_repository?.id===expected.repositoryId,
    'NATIVE_POLICY_NEXT_GENERATION_SOURCE_RUN_STOP');
  need(file?.type==='file'&&file.path===expected.workflowPath&&
    file.encoding==='base64'&&typeof file.content==='string'&&file.content.length<=180000&&
    HEX(file.sha,40)&&file.sha===policy?.sourceWorkflowBlobSha,
    'NATIVE_POLICY_NEXT_GENERATION_SOURCE_FILE_STOP');
  const bytes=Buffer.from(file.content,'base64');
  need(bytes.length>0&&bytes.toString('base64')===file.content&&
    gitBlobSha(bytes)===file.sha&&gitBlobSha(bytes)===policy.sourceWorkflowBlobSha,
    'NATIVE_POLICY_NEXT_GENERATION_SOURCE_BLOB_STOP');
  need(policy.sourceWorkflowId===expected.workflowId&&
    policy.sourceWorkflowPath===expected.workflowPath&&HEX(policy.sourceHeadSha,40),
    'NATIVE_POLICY_NEXT_GENERATION_SOURCE_IDENTITY_STOP');
  return Object.freeze({runId:run.id,workflowId:run.workflow_id,
    workflowPath:run.path,sourceHeadSha:run.head_sha,workflowBlobSha:file.sha});
}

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


// Read-only reconciliation of a generation that has already been activated
// and whose Publisher effect has been consumed. It creates no next request,
// Owner package, installation, policy change, or dispatch authority.
export function review4135ConsumedActiveGeneration({
 scopeBytes,proofBytes,receiptBytes,priorReceiptBytes,dispatchBytes,receiverEvidence
}={}){
 const stop=code=>{throw Error('NATIVE_POLICY_ACTIVE_GENERATION_'+code+'_STOP')};
 const scope=parseCanonicalScope(scopeBytes,'NATIVE_POLICY_ACTIVE_GENERATION_SCOPE_STOP');
 let proof,receipt,dispatch;
 try{
  proof=JSON.parse(Buffer.from(proofBytes).toString('utf8'));
  receipt=JSON.parse(Buffer.from(receiptBytes).toString('utf8'));
  dispatch=JSON.parse(Buffer.from(dispatchBytes).toString('utf8'));
 }catch{stop('JSON')}
 need(Buffer.isBuffer(proofBytes)&&proofBytes.length<=65536&&
  Buffer.from(JSON.stringify(proof)+'\n').equals(proofBytes),
  'NATIVE_POLICY_ACTIVE_GENERATION_PROOF_BYTES_STOP');
 need(Buffer.isBuffer(receiptBytes)&&receiptBytes.length<=65536&&
  hash(receiptBytes)===proof.installationReceiptSha256&&
  proof.schema==='ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1'&&
  proof.effect==='B_WRITER_SOURCE'&&
  proof.installationReceiptPath==='results/'+receipt.installationRequestId+'.json'&&
  proof.installationRequestId===receipt.installationRequestId&&
  proof.successorRequestId===receipt.successorRequestId&&
  proof.previousReceiptSha256===PREV.receiptSha256&&
  proof.previousEffectKey===PREV.effectKey,
  'NATIVE_POLICY_ACTIVE_GENERATION_PROOF_RECEIPT_STOP');
 const policy=scope.value.policy;
 need(receipt.hosts?.length===2&&
  receipt.hosts[0].scopeSha256===hash(scopeBytes)&&
  receipt.hosts[1].scopeSha256===hash(scopeBytes)&&
  hash(JSON.stringify(policy))===proof.nativePolicySha256&&
  proof.nativePolicySha256===receipt.nativePolicySha256&&
  proof.actualControllerSha===policy.installedControllerSha&&
  receipt.actualControllerSha===policy.installedControllerSha&&
  hash(scope.approval)===receipt.approvalSha256&&
  hash(scope.request)===policy.approvedRequestSha256,
  'NATIVE_POLICY_ACTIVE_GENERATION_SCOPE_PROOF_STOP');
 verifyActivated4135SuccessorReceipt(receipt,policy,{
  priorReceiptBytes,requestBytes:scope.request
 });
 const request=JSON.parse(scope.request.toString('utf8'));
 need(request.requestId===receipt.successorRequestId&&
  request.approvalManifestPath===F.approvalPath&&
  request.approvalManifestSha256===F.approvalSha256&&
  request.operation==='pc-writer-source-install'&&
  request.controlRepository==='ansqhd5774-Choi/zgmini-pc-control',
  'NATIVE_POLICY_ACTIVE_GENERATION_REQUEST_STOP');
 const key=hash(JSON.stringify(['B_WRITER_SOURCE',
  policy.businessApprovalSha256,policy.approvedRequestSha256]));
 need(dispatch?.schema==='ZGMINI_CI_NATIVE_DISPATCH_RECEIPT_V1'&&
  dispatch.phase==='DISPATCH_ACCEPTED_NOT_EXECUTED'&&
  dispatch.effect==='B_WRITER_SOURCE'&&
  dispatch.receiver==='.github/workflows/ci-approved-writer-b-once.yml'&&
  dispatch.ref==='main'&&dispatch.effectKey===key&&
  dispatch.inputs?.effect_key===key&&
  dispatch.inputs?.request_sha256===policy.approvedRequestSha256&&
  dispatch.inputs?.approval_sha256===policy.businessApprovalSha256&&
  /^[1-9]\d*$/.test(dispatch.inputs?.source_run_id??'')&&
  dispatch.inputs?.source_attempt==='1'&&
  Number.isSafeInteger(dispatch.downstreamRunId),
  'NATIVE_POLICY_ACTIVE_GENERATION_DISPATCH_STOP');
 const e=receiverEvidence;
 need(e&&e.runId===dispatch.downstreamRunId&&
  e.workflowId===431989246&&
  e.workflowPath==='.github/workflows/ci-approved-writer-b-once.yml'&&
  e.event==='workflow_dispatch'&&e.actor==='github-actions[bot]'&&
  e.runAttempt===1&&e.conclusion==='failure'&&
  Number.isSafeInteger(e.sourceRunId)&&
  e.sourceRunId===Number(dispatch.inputs.source_run_id)&&
  e.sourceAttempt===1&&e.installedControlVerified===true&&
  e.candidateCheckout==='SUCCESS'&&e.executeStep==='FAILED',
  'NATIVE_POLICY_ACTIVE_GENERATION_RECEIVER_STOP');
 let result;
 try{result=JSON.parse(e.resultBytes.toString('utf8'))}catch{stop('RESULT')}
 need(Buffer.isBuffer(e.resultBytes)&&
  result.requestId===request.requestId&&
  result.status==='WRITER_B_PREFLIGHT_STOP'&&
  result.code==='WRITER_B_CANDIDATE_DRIFT_STOP'&&
  result.retry==='READ_ONLY_RECONCILE_NO_REEXECUTE'&&
  e.writerClaimCreated===false&&e.backupCreated===false&&
  e.writerTransactionReached===false,
  'NATIVE_POLICY_ACTIVE_GENERATION_EFFECT_STOP');
 return Object.freeze({
  state:'ACTIVE_GENERATION_CONSUMED_PREFLIGHT_FAILED',
  requestId:request.requestId,effectKey:key,
  sourceRunId:e.sourceRunId,receiverRunId:e.runId,
  currentScopeSha256:hash(scopeBytes),currentProofSha256:hash(proofBytes),
  currentReceiptSha256:hash(receiptBytes),
  previousReceiptSha256:proof.previousReceiptSha256,
  writerEffect:'NOT_STARTED',writerClaim:'NOT_CREATED',backup:'NOT_CREATED',
  publisherEffect:'CONSUMED',canPrepareNextRequest:false,
  canInstall:false,canDispatch:false,canReexecute:false,
  next:'READ_ONLY_RECONCILE_ONLY'
 });
}

// Prepare bytes for review only: no approval, host IO or dispatch authority is
// created here. The predecessor must first pass the existing generation audit.
export function prepare4135NextGenerationReview({evidence,successorRequestId,nextPolicy}={}){
 const previous=review4135ConsumedActiveGeneration(evidence);
 need(previous.state==='ACTIVE_GENERATION_CONSUMED_PREFLIGHT_FAILED'&&previous.writerEffect==='NOT_STARTED',
  'NATIVE_POLICY_NEXT_GENERATION_PREDECESSOR_STOP');
 const old=parseCanonicalScope(evidence.scopeBytes,'NATIVE_POLICY_NEXT_GENERATION_SCOPE_STOP');
 const request=JSON.parse(old.request.toString('utf8'));
 need(isFresh4135SuccessorRequestId(successorRequestId)&&successorRequestId!==request.requestId,
  'NATIVE_POLICY_NEXT_GENERATION_REQUEST_STOP');
 const requestBytes=Buffer.from(JSON.stringify({...request,requestId:successorRequestId}));
 const p=old.value.policy,q=nextPolicy;
 const mutable=new Set(['approvedRequestSha256','policyRevision','nativeWriterBControlSha',
  'nativeWriterBAdapterSha256','sourceHeadSha','sourceWorkflowBlobSha']);
 need(q&&typeof q==='object'&&!Array.isArray(q)&&Object.keys(q).length===Object.keys(p).length&&
  Object.keys(p).every(k=>Object.hasOwn(q,k)&&(mutable.has(k)||JSON.stringify(q[k])===JSON.stringify(p[k])))&&
  q.approvedRequestSha256===hash(requestBytes)&&q.policyRevision===q.nativeWriterBControlSha&&
  HEX(q.nativeWriterBControlSha,40)&&q.nativeWriterBControlSha!==p.nativeWriterBControlSha&&
  HEX(q.nativeWriterBAdapterSha256,64)&&q.nativeWriterBAdapterSha256!==p.nativeWriterBAdapterSha256&&
  HEX(q.sourceHeadSha,40)&&q.sourceHeadSha!==p.sourceHeadSha&&HEX(q.sourceWorkflowBlobSha,40),
  'NATIVE_POLICY_NEXT_GENERATION_POLICY_STOP');
 const scopeBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1',policy:q,
  approvalBytesBase64:old.approval.toString('base64'),requestBytesBase64:requestBytes.toString('base64')})+'\n');
 const effectKey=hash(JSON.stringify(['B_WRITER_SOURCE',q.businessApprovalSha256,q.approvedRequestSha256]));
 need(effectKey!==previous.effectKey,'NATIVE_POLICY_NEXT_GENERATION_EFFECT_STOP');
 return Object.freeze({state:'NEXT_GENERATION_REVIEW_ONLY',scopeBytes,scopeSha256:hash(scopeBytes),
  requestId:successorRequestId,requestSha256:hash(requestBytes),effectKey,
  previousScopeSha256:previous.currentScopeSha256,previousProofSha256:previous.currentProofSha256,
  previousReceiptSha256:previous.currentReceiptSha256,previousEffectKey:previous.effectKey,
  canInstall:false,canDispatch:false,requiresHostCAS:true,requiresAuthorization:true});
}

// This pins the reviewed lineage to the actual already-installed generation.
// It still does not attest live hosts or authorize an operational effect.
export function review4135InstalledNextGeneration(args={}){
 const r=prepare4135NextGenerationReview(args);
 need(r.previousScopeSha256==='1e1033730fd446614de924d64e42166620209e5fb068a52e61c8c9b7e8928f31'&&
  r.previousProofSha256==='ce488eba72c6e4abefb1db6b86d994d9a38a4769ba0844fae3a4d6e66542fa07'&&
  r.previousReceiptSha256==='14bca72e37b8808b8a6ac6604e4c677bb5a21d97391139546d373c6a0504789c'&&
  r.previousEffectKey==='897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65'&&
  hash(args.evidence.dispatchBytes)==='b870cd5284979d377219f1d3fa5492da14eebc430927c57bca2ea5550d0ab30f',
  'NATIVE_POLICY_NEXT_GENERATION_INSTALLED_LINEAGE_STOP');
 return r;
}
