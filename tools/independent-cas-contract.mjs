// Pure contract only. No transport, filesystem or execution authority.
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
