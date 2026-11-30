// Pure contract only. No transport, filesystem or execution authority.
import {createHash} from 'node:crypto';
const REQUEST_SCHEMA = 'ZGMINI_INDEPENDENT_CAS_REQUEST_V1';
const RESULT_SCHEMA = 'ZGMINI_INDEPENDENT_CAS_RESULT_V1';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const SHA = /^[0-9a-f]{64}$/;
const exact = (v, keys) => v !== null && typeof v === 'object' &&
  Object.getPrototypeOf(v) === Object.prototype &&
  Reflect.ownKeys(v).length === keys.length &&
  keys.every(k => Object.hasOwn(v,k) && Object.getOwnPropertyDescriptor(v,k).get === undefined);
export function validateRequest(v, identity) {
  return identity?.ownerVerified === true && identity?.repositoryVerified === true &&
    exact(v,['schema','operation','requestId','expectedManifestSha256']) &&
    v.schema === REQUEST_SCHEMA && ['operating-policy-cas-readonly','controller-b-policy-readonly','writer-install-preimage-readonly','writer-bundle-refresh-preimage-readonly'].includes(v.operation) &&
    typeof v.requestId === 'string' && UUID.test(v.requestId) &&
    typeof v.expectedManifestSha256 === 'string' && SHA.test(v.expectedManifestSha256);
}
export function classifyIndependentRequest(request,identity){
 const accepted=validateRequest(request,identity);
 return Object.freeze({class:accepted?'A':'DENIED',
  fixedScope:accepted,executionAuthorized:false,
  maxReadonlyClaims:accepted?1:0,maxAutomaticDispatches:0});
}
// Reconcile the same immutable request. A fallback is an Owner review route,
// never another Runner job, new request, business dispatch or retry grant.
export function planIndependentRecovery({request,identity,issueNumber,result,observedManifestSha256}={}){
 const common={schema:'ZGMINI_INDEPENDENT_RECOVERY_PLAN_V1',executionAuthorized:false,
  maxAutomaticDispatches:0,maxReadonlyClaims:1,automaticRetries:0};
 if(classifyIndependentRequest(request,identity).class!=='A')return {...common,action:'DENY_UNAUTHENTICATED',maxReadonlyClaims:0,incidentKey:null,transitionProposal:null};
 const receipt=result?.receipt;
 const validReceipt=receipt?.schema==='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'&&receipt.requestId===request.requestId&&receipt.issueNumber===issueNumber&&receipt.executionAuthorized===false&&['RUNNING','PASS','UNKNOWN','BLOCKED'].includes(receipt.status);
 const observed=SHA.test(observedManifestSha256??'')?observedManifestSha256:null;
 const drift=observed!==null&&observed!==request.expectedManifestSha256;
 let action,reason;
 if(validReceipt&&receipt.status!=='RUNNING'){
  action='REUSE_TERMINAL_REPORT_ONLY';reason=receipt.status==='PASS'?(drift?'CURRENT_MANIFEST_CHANGED_AFTER_TERMINAL':null):'TERMINAL_REQUIRES_OWNER_REVIEW';
 }else if(validReceipt){action='RECONCILE_RUNNING_NO_REEXECUTE';reason='INTERRUPTED_CLAIM';}
 else if(drift){action='REVIEW_EXACT_TRANSITION_NO_APPLY';reason='MAINTENANCE_MANIFEST_DRIFT';}
 else{action='RECONCILE_OUTCOME_NO_NEW_REQUEST';reason='OUTCOME_UNVERIFIED';}
 // Manifest drift is shared across the four A operations; an interrupted
 // one-use claim is scoped to its original UUID to avoid merging distinct jobs.
 const incidentKey=reason===null?null:createHash('sha256').update(JSON.stringify([
  'ZGMINI_INDEPENDENT_INCIDENT_V1',reason,request.expectedManifestSha256,observed,
  reason==='INTERRUPTED_CLAIM'?request.requestId:null])).digest('hex');
 return {...common,action,incidentKey,currentManifestDrift:drift,
  transitionProposal:drift?{expectedManifestSha256:request.expectedManifestSha256,observedManifestSha256:observed,approved:false,canApply:false}:null,
  fallback:{route:'EXACT_LOCAL_OWNER_REVIEW',automatic:false,canExecute:false}};
}
export function assessResult(request, result, context) {
  const unknown = code => ({status:'UNKNOWN',code,executionAuthorized:false});
  if (!validateRequest(request,context) || request.operation !== 'operating-policy-cas-readonly' || context?.readerVerified !== true)
    return unknown('IDENTITY_UNVERIFIED');
  if (!exact(result,['schema','requestId','observedAtMs','manifestMatches','runtimeMatches','startupMatches','receiverVerified','leaseClear','recoveryClear','operationalWrites']) ||
      result.schema !== RESULT_SCHEMA || result.requestId !== request.requestId ||
      result.operationalWrites !== 0)
    return unknown('RESULT_INVALID');
  const now = context.nowMs;
  if (!Number.isSafeInteger(now) || !Number.isSafeInteger(result.observedAtMs) ||
      result.observedAtMs > now || now-result.observedAtMs > 60000)
    return unknown('RESULT_STALE');
  const flags=['manifestMatches','runtimeMatches','startupMatches','receiverVerified','leaseClear','recoveryClear'];
  if (!flags.every(k=>typeof result[k]==='boolean')) return unknown('RESULT_INCOMPLETE');
  if (!flags.every(k=>result[k])) return unknown('PRECONDITION_UNVERIFIED');
  return {status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false};
}
