// Independent Owner policy deployment. No Controller/Writer/provider execution.
import {createHash} from 'node:crypto';
export const POLICY_INSTALL = Object.freeze({
 requestId:'db6a4814-d8ea-5343-9539-cf797835c231',
 requestSha256:'15fe91a91915e10551698de38200ff7c1f354fdae61ce117248b31182c8f35fa',
 approvalSha256:'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda',
 approvalPath:'approvals/writer-updates/us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json',
 hosts:['PC','DESKTOP-N62L0NG'],
});
export const policyDigest=b=>createHash('sha256').update(b).digest('hex');
const need=(v,c)=>{if(!v)throw Error(c)};
export function makeIndependentPolicyScope({policy,approvalBytes,requestBytes}){
 const f=POLICY_INSTALL;
 need(Buffer.isBuffer(approvalBytes)&&policyDigest(approvalBytes)===f.approvalSha256,
  'NATIVE_POLICY_APPROVAL_BYTES_STOP');
 need(Buffer.isBuffer(requestBytes)&&policyDigest(requestBytes)===f.requestSha256,
  'NATIVE_POLICY_REQUEST_BYTES_STOP');
 const request=JSON.parse(requestBytes);
 need(request.requestId===f.requestId&&request.approvalManifestPath===f.approvalPath&&
  request.approvalManifestSha256===f.approvalSha256,'NATIVE_POLICY_REQUEST_SCOPE_STOP');
 need(policy?.schema==='ZGMINI_CI_NATIVE_DISPATCH_V1'&&policy.enabled===true&&
  policy.effect==='B_WRITER_SOURCE'&&policy.repositoryVisibility==='public'&&
  policy.nativeWriterBExecutionEnabled===true&&
  (policy.nativeWriterBControlMode===undefined||policy.nativeWriterBControlMode==='PINNED_CHECKOUT_V1')&&policy.sourceAttempt===1&&
  policy.sourceRunMode==='EVENT_COMPLETION_V1'&&!Object.hasOwn(policy,'sourceRunId')&&
  policy.sourceWorkflowId===416355595&&
  policy.sourceWorkflowPath==='.github/workflows/controller-maintenance-source-tests.yml'&&
  policy.receiverWorkflowPath==='.github/workflows/ci-approved-writer-b-once.yml'&&
  policy.businessApprovalSha256===f.approvalSha256&&
  policy.approvedRequestSha256===f.requestSha256&&
  policy.policyRevision===policy.nativeWriterBControlSha&&
  ['policyRevision','sourceHeadSha','installedControllerSha','sourceWorkflowBlobSha',
   'receiverWorkflowBlobSha'].every(k=>/^[a-f0-9]{40}$/.test(policy[k]??''))&&
  /^[a-f0-9]{64}$/.test(policy.nativeWriterBAdapterSha256??''),
  'NATIVE_POLICY_EFFECT_SCOPE_STOP');
 return Buffer.from(JSON.stringify({schema:'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1',policy,
  approvalBytesBase64:approvalBytes.toString('base64'),
  requestBytesBase64:requestBytes.toString('base64')})+'\n');
}
// This first, still-unactivated #4135 deployment has a known exact preimage.
// The transition does not grant an additional request or change the effect key.
export const FIRST_SCOPE_SHA256='df097365ebc641a551f6e0b233ad333662f4ae12b82a2180cfb97637656f5736';
export const FIRST_POLICY_SHA256='03460ff9cc6effa88162bc4369f248a055f2346d9997a2535ee9bba9cbf44828';
export const FIRST_CONTROL_SHA='b2dead3c87f88b35f1a05de77d72f33e3a618a10';
export const FIRST_SOURCE_HEAD='55e40e183d5d85fa4897e6449f3c8a13161f9adf';
export function verifyPolicyTransportTransition(before,after){
 const a=JSON.parse(before),b=JSON.parse(after);
 for(const [raw,s] of [[before,a],[after,b]]){
  need(Buffer.isBuffer(raw)&&makeIndependentPolicyScope({policy:s.policy,
   approvalBytes:Buffer.from(s.approvalBytesBase64,'base64'),
   requestBytes:Buffer.from(s.requestBytesBase64,'base64')}).equals(raw),
   'NATIVE_POLICY_TRANSITION_SCOPE_BYTES_STOP');
 }
 const old=a.policy,p=b.policy;
 const changed=new Set(['policyRevision','nativeWriterBControlSha',
  'nativeWriterBAdapterSha256','receiverWorkflowBlobSha','nativeWriterBControlMode']);
 need(!Object.hasOwn(old,'nativeWriterBControlMode')&&
  p.nativeWriterBControlMode==='PINNED_CHECKOUT_V1'&&
  Object.keys(p).length===Object.keys(old).length+1&&
  p.policyRevision!==old.policyRevision&&
  p.nativeWriterBAdapterSha256!==old.nativeWriterBAdapterSha256&&
  p.receiverWorkflowBlobSha!==old.receiverWorkflowBlobSha&&
  a.approvalBytesBase64===b.approvalBytesBase64&&a.requestBytesBase64===b.requestBytesBase64&&
  Object.keys(old).every(k=>Object.hasOwn(p,k)&&(changed.has(k)||p[k]===old[k])),
  'NATIVE_POLICY_TRANSITION_EFFECT_DRIFT_STOP');
 return Object.freeze({beforeScopeSha256:policyDigest(before),
  afterScopeSha256:policyDigest(after),beforePolicySha256:policyDigest(JSON.stringify(old)),
  afterPolicySha256:policyDigest(JSON.stringify(p))});
}
export function verifyFirstScopeTransition(before,after){
 const v=verifyPolicyTransportTransition(before,after);
 const old=JSON.parse(before).policy;
 need(v.beforeScopeSha256===FIRST_SCOPE_SHA256&&v.beforePolicySha256===FIRST_POLICY_SHA256&&
  old.nativeWriterBControlSha===FIRST_CONTROL_SHA&&old.sourceHeadSha===FIRST_SOURCE_HEAD,
  'NATIVE_POLICY_TRANSITION_PREIMAGE_STOP');
 return v;
}
export function verifyIndependentPolicyReceipt(receipt,policy){
 need(receipt?.schema==='ZGMINI_NATIVE_POLICY_INSTALL_RECEIPT_V1'&&
  receipt.effect==='B_WRITER_SOURCE'&&receipt.requestId===POLICY_INSTALL.requestId&&
  receipt.status==='POLICY_INSTALLED_VERIFIED'&&
  receipt.nativePolicySha256===policyDigest(JSON.stringify(policy))&&
  receipt.actualControllerSha===policy.installedControllerSha&&
  receipt.approvalSha256===POLICY_INSTALL.approvalSha256&&
  receipt.requestSha256===POLICY_INSTALL.requestSha256&&
  receipt.controllerChanged===false&&receipt.writerChanged===false&&
  receipt.variablesEnabled===false&&receipt.dispatched===false&&
  Array.isArray(receipt.hosts)&&receipt.hosts.length===2,
  'NATIVE_POLICY_INSTALL_RECEIPT_SCOPE_STOP');
 for(const host of POLICY_INSTALL.hosts){
  const observations=receipt.hosts.filter(x=>x.host===host);
  need(observations.length===1,'NATIVE_POLICY_INSTALL_HOST_STOP');
  const x=observations[0];
  need(x.status==='SCOPE_INSTALLED_VERIFIED'&&x.aclVerified===true&&
   x.independentOperatorVerified===true&&x.reservedClaimAbsent===true&&
   x.policySha256===receipt.nativePolicySha256&&
   /^[a-f0-9]{64}$/.test(x.scopeSha256??'')&&
   /^[a-f0-9]{64}$/.test(x.aclSha256??'')&&
   typeof x.observedAt==='string'&&Number.isFinite(Date.parse(x.observedAt)),
   'NATIVE_POLICY_INSTALL_HOST_PROOF_STOP');
  if(policy.nativeWriterBControlMode==='PINNED_CHECKOUT_V1')
   need(x.previousScopeSha256===FIRST_SCOPE_SHA256&&x.backupVerified===true,
    'NATIVE_POLICY_TRANSITION_HOST_BACKUP_STOP');
 }
 need(receipt.hosts[0].scopeSha256===receipt.hosts[1].scopeSha256,
  'NATIVE_POLICY_INSTALL_HOST_BYTES_STOP');
 return receipt;
}
export function makeIndependentPolicyProof({policy,receipt,receiptBytes,installationRequestId}){
 verifyIndependentPolicyReceipt(receipt,policy);
 need(Buffer.isBuffer(receiptBytes)&&JSON.stringify(JSON.parse(receiptBytes))===JSON.stringify(receipt)&&
  /^native-policy-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(installationRequestId??''),
  'NATIVE_POLICY_INSTALL_RECEIPT_BYTES_STOP');
 return {schema:'ZGMINI_CI_NATIVE_POLICY_INSTALLED_PROOF_V1',effect:'B_WRITER_SOURCE',policy,
  nativePolicySha256:policyDigest(JSON.stringify(policy)),installationRequestId,
  installationReceiptPath:'results/'+installationRequestId+'.json',
  installationReceiptSha256:policyDigest(receiptBytes),actualControllerSha:policy.installedControllerSha};
}


// Read-only review of a successor to an already activated Public Writer B policy.
// It does not replace the protected scope, authorize a new request, alter a
// receipt, post a dispatch, or prove the absence of a local Writer transaction.
// The independent Owner must authenticate every remote/host input separately.
export function reviewActivatedWriter4135Successor({
 oldScopeBytes,newScopeBytes,oldProof,priorDispatch,receiverRun,receiverJobs
}={}){
 const stop=code=>need(false,'NATIVE_POLICY_SUCCESSOR_'+code+'_STOP');
 const hex=(x,n)=>typeof x==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(x);
 const read=bytes=>{
  if(!Buffer.isBuffer(bytes)||bytes.length<100||bytes.length>131072)
   stop('SCOPE_BYTES');
  let o;
  try{o=JSON.parse(bytes.toString('utf8'));}catch{stop('SCOPE_BYTES')}
  if(o?.schema!=='ZGMINI_CI_NATIVE_READONLY_SCOPE_V1'||
    Object.keys(o).sort().join('|')!=='approvalBytesBase64|policy|requestBytesBase64|schema'||
    !o.policy||typeof o.policy!=='object'||
    !Buffer.from(JSON.stringify(o)+'\n').equals(bytes))
   stop('SCOPE_BYTES');
  const decode=(b,n)=>{
   if(typeof b!=='string'||b.length>n*2)stop('SCOPE_BYTES');
   const result=Buffer.from(b,'base64');
   if(result.toString('base64')!==b||result.length<2||result.length>n)
    stop('SCOPE_BYTES');
   return result;
  };
  const approvalBytes=decode(o.approvalBytesBase64,65536);
  const requestBytes=decode(o.requestBytesBase64,32768);
  let request;try{request=JSON.parse(requestBytes)}catch{stop('REQUEST')}
  return {...o,approvalBytes,requestBytes,request};
 };
 const old=read(oldScopeBytes),next=read(newScopeBytes);
 // The first approved request remains immutable; it is never replayed.
 try{
  if(!makeIndependentPolicyScope({policy:old.policy,
   approvalBytes:old.approvalBytes,requestBytes:old.requestBytes}).equals(oldScopeBytes))
   stop('OLD_SCOPE');
 }catch{stop('OLD_SCOPE')}
 const p=old.policy,q=next.policy,first=old.request,newRequest=next.request;
 if(p.nativeWriterBControlMode!=='PINNED_CHECKOUT_V1'||
    p.policyRevision!==p.nativeWriterBControlSha||
    p.sourceHeadSha!==FIRST_SOURCE_HEAD||
    policyDigest(old.approvalBytes)!==POLICY_INSTALL.approvalSha256||
    !old.approvalBytes.equals(next.approvalBytes))
  stop('APPROVAL');
 if(oldProof?.schema!=='ZGMINI_CI_NATIVE_POLICY_INSTALLED_PROOF_V1'||
    oldProof.effect!=='B_WRITER_SOURCE'||
    oldProof.nativePolicySha256!==policyDigest(JSON.stringify(p))||
    JSON.stringify(oldProof.policy)!==JSON.stringify(p)||
    oldProof.actualControllerSha!==p.installedControllerSha||
    !hex(oldProof.installationReceiptSha256,64)||
    !/^results\/native-policy-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.json$/.test(oldProof.installationReceiptPath??''))
  stop('OLD_PROOF');
 const originalKeys=['schema','requestId','chatId','operation','controlRepository',
  'approvalManifestPath','approvalManifestSha256'];
 if(!originalKeys.every(k=>Object.hasOwn(newRequest,k))||
    Object.keys(newRequest).length!==originalKeys.length||
    newRequest.schema!=='ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1'||
    !isFresh4135SuccessorRequestId(newRequest.requestId)||
    originalKeys.filter(k=>k!=='requestId').some(k=>newRequest[k]!==first[k])||
    newRequest.approvalManifestPath!==POLICY_INSTALL.approvalPath||
    newRequest.approvalManifestSha256!==POLICY_INSTALL.approvalSha256)
  stop('NEW_REQUEST');
 const changed=new Set(['approvedRequestSha256','policyRevision','nativeWriterBControlSha',
  'nativeWriterBAdapterSha256','sourceHeadSha','sourceWorkflowBlobSha']);
 if(Object.keys(q).length!==Object.keys(p).length||
    Object.keys(p).some(k=>!Object.hasOwn(q,k)||
     (!changed.has(k)&&q[k]!==p[k]))||
    q.policyRevision!==q.nativeWriterBControlSha||
    !hex(q.nativeWriterBControlSha,40)||q.nativeWriterBControlSha===p.nativeWriterBControlSha||
    !hex(q.sourceHeadSha,40)||q.sourceHeadSha===p.sourceHeadSha||
    !hex(q.nativeWriterBAdapterSha256,64)||
    q.nativeWriterBAdapterSha256===p.nativeWriterBAdapterSha256||
    !hex(q.sourceWorkflowBlobSha,40)||
    q.approvedRequestSha256!==policyDigest(next.requestBytes)||
    q.approvedRequestSha256===p.approvedRequestSha256)
  stop('POLICY_EFFECT');
 const oldKey=policyDigest(JSON.stringify([
  'B_WRITER_SOURCE',p.businessApprovalSha256,p.approvedRequestSha256]));
 const newKey=policyDigest(JSON.stringify([
  'B_WRITER_SOURCE',q.businessApprovalSha256,q.approvedRequestSha256]));
 if(oldKey===newKey||
    priorDispatch?.schema!=='ZGMINI_CI_NATIVE_DISPATCH_RECEIPT_V1'||
    priorDispatch.phase!=='DISPATCH_ACCEPTED_NOT_EXECUTED'||
    priorDispatch.effect!=='B_WRITER_SOURCE'||priorDispatch.effectKey!==oldKey||
    priorDispatch.inputs?.effect_key!==oldKey||
    priorDispatch.inputs?.request_sha256!==p.approvedRequestSha256||
    priorDispatch.inputs?.approval_sha256!==p.businessApprovalSha256||
    !/^[1-9]\d*$/.test(priorDispatch.inputs?.source_run_id??'')||
    priorDispatch.inputs?.source_attempt!=='1'||
    !Number.isSafeInteger(priorDispatch.downstreamRunId))
  stop('PRIOR_DISPATCH');
 if(receiverRun?.id!==priorDispatch.downstreamRunId||
    receiverRun.status!=='completed'||receiverRun.conclusion!=='failure'||
    receiverRun.run_attempt!==1||receiverRun.event!=='workflow_dispatch'||
    !Array.isArray(receiverJobs))
  stop('RECEIVER_RUN');
 const eligible=receiverJobs.filter(j=>j.name==='verify-native-receiver');
 const job=eligible.length===1?eligible[0]:null;
 const step=(name)=>job?.steps?.filter(s=>s.name===name)??[];
 const single=(name,conclusion)=>{
  const s=step(name);
  return s.length===1&&s[0].conclusion===conclusion;
 };
 if(job?.conclusion!=='failure'||
    !single('Independently verify CI receiver scope without PC execution','success')||
    !single('Verify installed native Writer B grant and emit exact approved candidate','failure')||
    !single('Checkout only the independently approved Writer B candidate SHA','skipped')||
    !single('Execute existing Writer B CAS lease and rollback transaction once','skipped'))
  stop('PREINSTALL_FAILURE');
 return Object.freeze({state:'SUCCESSOR_REVIEW_ONLY',canInstall:false,canDispatch:false,
  requiresIndependentOwnerHostCAS:true,requiresNewIndependentProof:true,
  previousRunId:receiverRun.id,previousEffectKey:oldKey,newEffectKey:newKey,
  beforeScopeSha256:policyDigest(oldScopeBytes),
  afterScopeSha256:policyDigest(newScopeBytes),newRequestId:newRequest.requestId});
}


// Native B successor receipt/proof acceptance. This does NOT apply a policy,
// publish a receipt, reset a claim, or authorize the successor dispatch.
// The independent elevated Owner must first verify live CAS, ACL and original
// failed-run evidence before creating and protecting a successor receipt.
export const ACTIVATED_4135_PREIMAGE=Object.freeze({
 scopeSha256:'270193a4fd8b5ccd244bcd664cf3d5f2b4bdbba3a2008554b1ec213041f27e41',
 policySha256:'d16e0d0d80607afc3d899994fea0a8f8833c6a5c4b90989ffefdaa2d047841ec',
 proofSha256:'cb6b081441bc827ec9c5a9105cc2cf98bd57d881b4eb1b5b69dfd908856cf1a0',
 receiptPath:'results/native-policy-656f5fa9-5ba0-4b52-b70c-fc0c6e3576ab.json',
 receiptSha256:'a5243e0fe55c1bca18def241ec08a66eaac79ce099ac610f0512e56947f26c57',
 // Recompute the public one-shot digest from the original immutable grant.
 effectKey:policyDigest(JSON.stringify(['B_WRITER_SOURCE',
  POLICY_INSTALL.approvalSha256,POLICY_INSTALL.requestSha256])),
 failedReceiverRunId:46153936719,
});
// Both historical requests are consumed; a new receipt cannot rename either.
export function isFresh4135SuccessorRequestId(id){
 return typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)&&
 ![POLICY_INSTALL.requestId,'d1e33802-9e86-4b4b-ae20-6cfdb0c2c2b8'].includes(id);
}
export function verifyActivated4135SuccessorReceipt(receipt,policy,{priorReceiptBytes,requestBytes}={}){
 const a=ACTIVATED_4135_PREIMAGE;
 const hex=(v,n)=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v);
 need(Buffer.isBuffer(priorReceiptBytes)&&
  policyDigest(priorReceiptBytes)===a.receiptSha256,
  'NATIVE_POLICY_SUCCESSOR_PRIOR_RECEIPT_BYTES_STOP');
 let prior;try{prior=JSON.parse(priorReceiptBytes.toString('utf8'))}
 catch{throw Error('NATIVE_POLICY_SUCCESSOR_PRIOR_RECEIPT_STOP')}
 need(prior?.schema==='ZGMINI_NATIVE_POLICY_INSTALL_RECEIPT_V1'&&
  prior.status==='POLICY_INSTALLED_VERIFIED'&&
  prior.requestId===POLICY_INSTALL.requestId&&
  prior.nativePolicySha256===a.policySha256&&
  prior.approvalSha256===POLICY_INSTALL.approvalSha256&&
  prior.requestSha256===POLICY_INSTALL.requestSha256&&
  Array.isArray(prior.hosts)&&prior.hosts.length===2&&
  POLICY_INSTALL.hosts.every(host=>
   prior.hosts.filter(h=>h.host===host&&h.scopeSha256===a.scopeSha256&&
    h.policySha256===a.policySha256&&h.aclVerified===true&&
    h.backupVerified===true).length===1),
  'NATIVE_POLICY_SUCCESSOR_PRIOR_RECEIPT_STOP');
 need(policy?.schema==='ZGMINI_CI_NATIVE_DISPATCH_V1'&&
  policy.enabled===true&&policy.effect==='B_WRITER_SOURCE'&&
  policy.repositoryVisibility==='public'&&
  policy.nativeWriterBExecutionEnabled===true&&
  policy.nativeWriterBControlMode==='PINNED_CHECKOUT_V1'&&
  policy.sourceRunMode==='EVENT_COMPLETION_V1'&&policy.sourceAttempt===1&&
  policy.sourceWorkflowId===416355595&&
  policy.sourceWorkflowPath==='.github/workflows/controller-maintenance-source-tests.yml'&&
  policy.receiverWorkflowPath==='.github/workflows/ci-approved-writer-b-once.yml'&&
  policy.businessApprovalSha256===POLICY_INSTALL.approvalSha256&&
  hex(policy.approvedRequestSha256,64)&&
  policy.approvedRequestSha256!==POLICY_INSTALL.requestSha256&&
  policy.policyRevision===policy.nativeWriterBControlSha&&
  hex(policy.nativeWriterBControlSha,40)&&
  policy.nativeWriterBControlSha!=='8c198b3e47e0f8607f080a186560991fbfd71152'&&
  hex(policy.nativeWriterBAdapterSha256,64)&&
  hex(policy.sourceHeadSha,40)&&policy.sourceHeadSha!==FIRST_SOURCE_HEAD&&
  hex(policy.sourceWorkflowBlobSha,40)&&
  hex(policy.receiverWorkflowBlobSha,40)&&
  policy.installedControllerSha===prior.actualControllerSha,
  'NATIVE_POLICY_SUCCESSOR_POLICY_SCOPE_STOP');
 const policySha=policyDigest(JSON.stringify(policy));
 need(receipt?.schema==='ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1'&&
  receipt.effect==='B_WRITER_SOURCE'&&receipt.status==='POLICY_INSTALLED_VERIFIED'&&
  isFresh4135SuccessorRequestId(receipt.successorRequestId)&&
  /^native-policy-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(
   receipt.installationRequestId??'')&&
  receipt.nativePolicySha256===policySha&&
  receipt.actualControllerSha===policy.installedControllerSha&&
  receipt.approvalSha256===POLICY_INSTALL.approvalSha256&&
  receipt.requestSha256===policy.approvedRequestSha256&&
  receipt.previousScopeSha256===a.scopeSha256&&
  receipt.previousPolicySha256===a.policySha256&&
  receipt.previousProofSha256===a.proofSha256&&
  receipt.previousReceiptPath===a.receiptPath&&
  receipt.previousReceiptSha256===a.receiptSha256&&
  receipt.previousEffectKey===a.effectKey&&
  receipt.failedReceiverRunId===a.failedReceiverRunId&&
  receipt.failedInstallEffect==='NOT_STARTED'&&
  receipt.originalDispatchPreserved===true&&
  receipt.originalWriterClaimPreserved===true&&
  receipt.controllerChanged===false&&receipt.writerChanged===false&&
  receipt.variablesChanged===false&&receipt.dispatched===false&&
  Array.isArray(receipt.hosts)&&receipt.hosts.length===2,
  'NATIVE_POLICY_SUCCESSOR_RECEIPT_SCOPE_STOP');
 // Authenticate the same exact compact request bytes used for dispatch, not
 // just a caller-provided UUID. Replacing only its ID must recover the original
 // approved request digest (all other fields and byte ordering unchanged).
 need(Buffer.isBuffer(requestBytes)&&requestBytes.length<=32768&&
  policyDigest(requestBytes)===policy.approvedRequestSha256,
  'NATIVE_POLICY_SUCCESSOR_REQUEST_BYTES_STOP');
 let request;try{request=JSON.parse(requestBytes.toString('utf8'))}catch{throw Error('NATIVE_POLICY_SUCCESSOR_REQUEST_BYTES_STOP')}
 need(request&&typeof request==='object'&&!Array.isArray(request)&&
  Buffer.from(JSON.stringify(request)).equals(requestBytes)&&
  request.requestId===receipt.successorRequestId&&
  policyDigest(JSON.stringify({...request,requestId:POLICY_INSTALL.requestId}))===POLICY_INSTALL.requestSha256,
  'NATIVE_POLICY_SUCCESSOR_REQUEST_IDENTITY_STOP');
 for(const host of POLICY_INSTALL.hosts){
  const xs=receipt.hosts.filter(x=>x.host===host);
  need(xs.length===1,'NATIVE_POLICY_SUCCESSOR_HOST_STOP');
  const x=xs[0];
  need(x.status==='SUCCESSOR_SCOPE_INSTALLED_VERIFIED'&&
   hex(x.scopeSha256,64)&&hex(x.aclSha256,64)&&
   x.previousScopeSha256===a.scopeSha256&&
   x.previousProofSha256===a.proofSha256&&
   x.policySha256===policySha&&
   x.aclVerified===true&&x.independentOperatorVerified===true&&
   x.originalClaimPreserved===true&&x.successorClaimAbsent===true&&
   x.backupVerified===true&&
   typeof x.observedAt==='string'&&Number.isFinite(Date.parse(x.observedAt)),
   'NATIVE_POLICY_SUCCESSOR_HOST_PROOF_STOP');
 }
 need(receipt.hosts[0].scopeSha256===receipt.hosts[1].scopeSha256,
  'NATIVE_POLICY_SUCCESSOR_HOST_BYTES_STOP');
 return receipt;
}
export function makeActivated4135SuccessorProof({
 policy,receipt,receiptBytes,priorReceiptBytes,requestBytes,installationRequestId
}={}){
 verifyActivated4135SuccessorReceipt(receipt,policy,{priorReceiptBytes,requestBytes});
 need(Buffer.isBuffer(receiptBytes)&&receiptBytes.length>100&&
  receiptBytes.length<=65536&&
  JSON.stringify(JSON.parse(receiptBytes))===JSON.stringify(receipt)&&
  installationRequestId===receipt.installationRequestId,
  'NATIVE_POLICY_SUCCESSOR_RECEIPT_BYTES_STOP');
 return Object.freeze({
  schema:'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1',
  effect:'B_WRITER_SOURCE',policy,
  nativePolicySha256:policyDigest(JSON.stringify(policy)),
  installationRequestId,
  installationReceiptPath:'results/'+installationRequestId+'.json',
  installationReceiptSha256:policyDigest(receiptBytes),
  actualControllerSha:policy.installedControllerSha,
  successorRequestId:receipt.successorRequestId,
  previousReceiptSha256:ACTIVATED_4135_PREIMAGE.receiptSha256,
  previousEffectKey:ACTIVATED_4135_PREIMAGE.effectKey
 });
}
