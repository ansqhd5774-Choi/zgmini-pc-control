// #7735 Windows Owner-only, strictly read-only preparation for an approved
// *future* Stage+Backlog archive. No rename, deletion, lock or receiver action.
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {verifyRecoveryOperator,readMaintenanceRecoveryStatus} from './update.mjs';
import {inspect7735StageContentReadonly} from './controller-7735-stage-content-readonly.mjs';
import {inspect7735BacklogBytesReadonly} from './controller-7735-backlog-byte-readonly.mjs';
import {inspect7735OriginalCasReadonly} from './controller-7735-original-cas-readonly.mjs';

const ID='pc-update-77160000-0000-4000-8000-202612160001';
const OLD='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const STAGE='8367753445005f2fe5ae8e09bf59a2c8ba439956921255d0fc0880ac2bb48d04';
const HOST='a2f0bb5a9e4d105a552b47ee6cd23d211afe43ac1d32d9098358cf3a9b91533e';
const BACKLOG='1597797972c493bc06452a099b1593442a1eef4b17ccb1b97bcf7b17d4a367a9';
const MANIFEST='93cfc22e4bc7685045854a4b501361bdd602da4c231d2d44c62490bab111a2d2';
const SHA=/^[a-f0-9]{64}$/;
const OWNER_ATTESTATION_CODES=new Set([
 'RECOVERY_OPERATOR_REQUIRED',
 'MAINTENANCE_SELF_DRIFT',
 'RECOVERY_OPERATOR_PROOF_TIMEOUT',
 'RECOVERY_OPERATOR_PROOF_TOOL_UNAVAILABLE',
 'RECOVERY_OPERATOR_ATTESTATION_UNVERIFIED'
]);
export function ownerAttestationFailureCode(error){
 const code=error?.code;
 return OWNER_ATTESTATION_CODES.has(code)?'OWNER_'+code:'OWNER_ATTESTATION_UNVERIFIED';
}
const fail=code=>Object.freeze({schema:'ZGMINI_7735_OWNER_PREPARE_V1',
 status:'BLOCKED',code,originalRequestId:ID,
 stagePinned:false,backlogPinned:false,originalInstalledShaPinned:false,
 originalEffectClaimPinned:false,
 archiveAuthorized:false,executeAuthorized:false,operationalWrites:0});
const OBS=['backupRoot','stageRoot','stagedHost'];
const ABS=['snapshotRoot','originalHost','protectedBefore','previousHost'];
export function project7735OwnerPrepare({recovery,stage,backlog,originalCas}={}){
 const l=recovery?.ledger,a=recovery?.artifacts;
 if(recovery?.status!=='STATUS'||recovery.actualControllerSha!==OLD||
  recovery.installedReadbackCode||recovery.ledgerReadbackCode||
  recovery.lockReadbackCode||recovery.artifactReadbackCode||
  recovery.controlSensitiveClean!==true||
  recovery.installLock?.held!==false||
  recovery.installLock?.recoveryRequired!==false)
  return fail('OWNER_OR_INSTALLED_STATE_UNVERIFIED');
 if(l?.requestId!==ID||l.status!=='BLOCKED'||l.phase!=='BLOCKED'||
  l.code!=='DRAIN_WAIT_TIMEOUT'||l.firstFail!=='INTAKE_PAUSED'||
  l.failureOperation!=='waitForDrain'||l.affectedScope!=='SHARED_INTAKE'||
  l.mutationStarted!==true||l.intakePaused!==false||
  l.actualInstalledSha!==OLD)
  return fail('ORIGINAL_DRAIN_LINEAGE_UNVERIFIED');
 if(a?.status!=='OBSERVED'||OBS.some(k=>a.artifacts?.[k]!=='PRESENT')||
  ABS.some(k=>a.artifacts?.[k]!=='ABSENT')||
  a.backlog?.file!=='PRESENT'||a.backlog?.openWindows!==0||
  a.lease?.directory!=='ABSENT')
  return fail('ORIGINAL_RESIDUAL_SCOPE_UNVERIFIED');
 if(stage?.status!=='OBSERVED'||stage.sourcePinned!==true||
  stage.stageFileCount!==140||stage.stageTreeSha256!==STAGE||
  stage.stageHostSha256!==HOST)
  return fail('ORIGINAL_STAGED_BYTES_CHANGED');
 if(backlog?.status!=='OBSERVED'||backlog.closedWindows!==1||
  backlog.replayCount!==0||backlog.backlogSha256!==BACKLOG)
  return fail('ORIGINAL_BACKLOG_BYTES_CHANGED');
 // The effect claim is a separate immutable CAS input. Reuse the existing
 // Controller validator's normalized manifest key; never recompute it from
 // raw JSON or infer it from the original maintenance ledger alone.
 const cas=originalCas;
 if(cas?.schema!=='ZGMINI_7735_ORIGINAL_CAS_CONTENT_A_V1'||
  cas.status!=='OBSERVED'||
  cas.code!=='ORIGINAL_B_EFFECT_AND_BACKLOG_BYTES_READONLY_VERIFIED'||
  cas.approvedPackage?.status!=='MATCHED'||
  cas.approvedPackage.manifestSha256!==MANIFEST||
  cas.approvedPackage.allowFileCount!==3||
  cas.requestLedger?.status!=='MATCHED'||
  cas.requestLedger.issueNumber!==7726||
  cas.requestLedger.terminalStatus!=='BLOCKED'||
  cas.effectClaim?.status!=='MATCHED'||
  !SHA.test(cas.effectClaim.sha256??'')||
  !SHA.test(cas.effectClaim.effectKeySha256??'')||
  cas.backlog?.status!=='OBSERVED'||
  cas.backlog.sha256!==BACKLOG||
  cas.backlog.closedWindows!==1||cas.backlog.replayCount!==0||
  cas.host?.status!=='MATCHED'||cas.host.hostMetadataMatchesOriginal!==true||
  !SHA.test(cas.host.sha256??'')||
  cas.successor?.requestLedger!=='ABSENT'||
  cas.successor?.effectClaim!=='ABSENT'||
  cas.archiveAuthorized!==false||cas.executionAuthorized!==false||
  cas.recoveryEligible!==false||
  cas.operationalWrites!==0||cas.providerCalls!==0||cas.d1Writes!==0)
  return fail('ORIGINAL_EFFECT_CLAIM_OR_CAS_UNVERIFIED');
 return Object.freeze({schema:'ZGMINI_7735_OWNER_PREPARE_V1',
  status:'EVIDENCE_READY',code:'FIXED_ORIGINAL_BYTES_AND_EFFECT_CLAIM_READONLY_VERIFIED',
  originalRequestId:ID,stagePinned:true,backlogPinned:true,
  originalInstalledShaPinned:true,originalEffectClaimPinned:true,
  // These booleans DO NOT authorize moving files. The exclusive owner lock,
  // full protected snapshot and fresh CAS are still required.
  archiveAuthorized:false,executeAuthorized:false,operationalWrites:0});
}
export async function inspect7735OwnerPrepare({
 platform=process.platform,host=os.hostname(),
 environment=process.env,verifyOwner=verifyRecoveryOperator,
 readRecovery=readMaintenanceRecoveryStatus,
 readStage=inspect7735StageContentReadonly,
 readBacklog=inspect7735BacklogBytesReadonly,
 readOriginalCas=inspect7735OriginalCasReadonly
}={}){
 if(platform!=='win32'||host.toUpperCase()!=='PC'||
  environment.GITHUB_ACTIONS||environment.RUNNER_NAME)
  return fail('OWNER_ONLY');
 try{verifyOwner(0,{sourceDesktopAncestry:true});}
 catch(error){return fail(ownerAttestationFailureCode(error));}
 try{
  return project7735OwnerPrepare({
   recovery:readRecovery(ID),stage:readStage(),backlog:readBacklog(),
   originalCas:readOriginalCas()
  });
 }catch{return fail('OWNER_PREPARE_READBACK_UNVERIFIED');}
}
export async function main(args=process.argv.slice(2)){
 if(args.length!==1||args[0]!=='--prepare')
  return fail('PREPARE_ONLY');
 return inspect7735OwnerPrepare();
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().then(result=>console.log(JSON.stringify(result)))
 .catch(()=>{console.log(JSON.stringify(fail('OWNER_PREPARE_UNVERIFIED')));process.exitCode=1;});
