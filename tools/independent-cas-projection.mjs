// Pure projection of independently collected local evidence. Not a host reader.
import {validateRequest,assessResult} from './independent-cas-contract.mjs';
export function projectIndependentCas(request, identity, evidence, nowMs) {
  if (!validateRequest(request,identity) || identity.readerVerified !== true)
    return {status:'UNKNOWN',code:'IDENTITY_UNVERIFIED',executionAuthorized:false};
  const e=evidence;
  if (!e || !Number.isSafeInteger(e.observedAtMs))
    return {status:'UNKNOWN',code:'EVIDENCE_UNAVAILABLE',executionAuthorized:false};
  const result={
    schema:'ZGMINI_INDEPENDENT_CAS_RESULT_V1',requestId:request.requestId,
    observedAtMs:e.observedAtMs,
    manifestMatches:e.manifestSha256===request.expectedManifestSha256,
    runtimeMatches:e.maintenanceFilesVerified===true,
    startupMatches:e.startupHashVerified===true,
    receiverVerified:e.receiverIdentityVerified===true && e.receiverFresh===true &&
      (e.receiverListening===true || e.receiverSourceOnly===true),
    leaseClear:e.installLock?.held===false,
    recoveryClear:e.installLock?.recoveryRequired===false && e.unfinishedRecoveryMarkersAbsent===true,
    operationalWrites:0
  };
  return assessResult(request,result,{...identity,nowMs});
}
