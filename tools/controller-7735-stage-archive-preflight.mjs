// #7735 — immutable, pure, read-only authorization *planning* for the
// BLOCKED Drain failure. This does NOT archive, delete, install, or grant B.
// A future separately reviewed Windows Owner executor must independently
// re-check exact original bytes, owner/CAS, approved plan and archive target.
const ORIGINAL='pc-update-77160000-0000-4000-8000-202612160001';
const ORIGINAL_SHA='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const TARGET_SHA='9e5e8f419a95cc72c088cf48ff709626cca69e6c';
const REQUIRED=['backupRoot','stageRoot','snapshotRoot','stagedHost',
 'originalHost','protectedBefore','previousHost'];
const SHARED=['snapshotRoot','originalHost','protectedBefore','previousHost'];
const HAS_SHA=/^[a-f0-9]{64}$/;

export function assess7735ArchivePreflight({
 original,local,approval,stage,runner
}={}, {ownerLockVerified=false}={}){
 const blocked=(code)=>Object.freeze({schema:'ZGMINI_7735_STAGE_ARCHIVE_PREFLIGHT_V1',
  status:'BLOCKED',code,originalRequestId:ORIGINAL,
  archiveAuthorized:false,executionAuthorized:false,operationalWrites:0});
 const l=original?.ledger,a=original?.artifacts;
 if(original?.requestId!==ORIGINAL||original?.issueNumber!==7726||
  l?.requestId!==ORIGINAL||l?.status!=='BLOCKED'||l?.phase!=='BLOCKED'||
  l?.code!=='DRAIN_WAIT_TIMEOUT'||l?.firstFail!=='INTAKE_PAUSED'||
  l?.failureOperation!=='waitForDrain'||l?.affectedScope!=='SHARED_INTAKE'||
  l?.mutationStarted!==true||l?.intakePaused!==false||
  l?.workflowEnabled!==true||l?.installedShaBefore!==ORIGINAL_SHA||
  l?.actualInstalledSha!==ORIGINAL_SHA||l?.targetSha!==TARGET_SHA)
  return blocked('ORIGINAL_LEDGER_NOT_ATTESTED');
 if(a?.status!=='OBSERVED'||!a.artifacts||REQUIRED.some(k=>
  !['PRESENT','ABSENT'].includes(a.artifacts[k]))||
  a.artifacts.backupRoot!=='PRESENT'||a.artifacts.stageRoot!=='PRESENT'||
  a.artifacts.stagedHost!=='PRESENT'||SHARED.some(k=>a.artifacts[k]!=='ABSENT')||
  a.backlog?.file!=='PRESENT'||a.backlog?.openWindows!==0||
  (ownerLockVerified===true?
   a.lease?.directory!=='PRESENT'||a.lease?.ownerFile!=='PRESENT'||
    a.lease?.recoveryMarker!=='ABSENT':
   a.lease?.directory!=='ABSENT'||a.lease?.ownerFile!=='ABSENT'||
    a.lease?.recoveryMarker!=='ABSENT'))
  return blocked('DRAIN_ARTIFACT_SCOPE_NOT_VERIFIED');
 if(local?.installedSha!==ORIGINAL_SHA||
  local.controllerFilesVerified!==true||local.protectedStateUnchanged!==true||
  local.supervisorIdentityVerified!==true||local.maintenanceFilesVerified!==true||
  local.sourceClean!==true||local.workflowState!=='active'||
  (ownerLockVerified===true?local.installLockHeld!==true:local.installLockHeld!==false)||
  (ownerLockVerified===true?local.ownerReservationHeld!==true:local.ownerReservationHeld!==false)||
  local.installLockRecoveryRequired!==false)
  return blocked('CONTROLLER_OR_PROTECTION_UNVERIFIED');
 // No archiving while another updater owns the same scope. 6 idle Runners
 // is NOT necessary for read-only planning, but an executor needs fresh CAS.
 if(runner?.originalOwnerAlive!==false||
  runner?.controllerInstallerActive!==false||
  runner?.originalRequestReplaying!==false||
  runner?.effectClaimMatchesOriginal!==true)
  return blocked('ORIGINAL_OWNER_OR_EFFECT_UNVERIFIED');
 if(approval?.requestId!==ORIGINAL||approval?.targetSha!==TARGET_SHA||
  approval?.originalPackageAuthentic!==true||
  approval?.originalIssueAuthentic!==true||
  !HAS_SHA.test(approval.originalManifestSha256)||
  !HAS_SHA.test(approval.expectedStageTreeSha256)||
  !HAS_SHA.test(approval.expectedStageHostSha256))
  return blocked('ORIGINAL_APPROVAL_UNVERIFIED');
 // The raw manifest digest, stage-tree digest and stage-host digest are\n // different objects. Never compare them to each other. Each must match\n // its independently pinned expected value.\n // Exact allowlist from the pinned install manifest is independently verified.
 // No arbitrary user-supplied archive path, file list, shell or PID.
 const files=stage?.files;
 if(!Array.isArray(files)||files.length!==approval.expectedFileCount||
  !Number.isSafeInteger(approval.expectedFileCount)||
  approval.expectedFileCount<2||approval.expectedFileCount>160||
  !files.every(f=>f&&typeof f.path==='string'&&
   /^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(f.path)&&
   HAS_SHA.test(f.sha256)&&f.exactPinnedBytes===true&&
   f.safeFile===true&&f.nonHardlinked===true)||
  new Set(files.map(f=>f.path)).size!==files.length||
  stage.exactRequestNamespace!==true||stage.noSymlinksOrReparsePoints!==true||
  stage.onlyAllowlistedFiles!==true||stage.stageHostVerified!==true||
  stage.originalBacklogBytesVerified!==true||
  stage.originalManifestSha256!==approval.originalManifestSha256||
  stage.originalStageTreeDigest!==approval.expectedStageTreeSha256||
  stage.originalStageHostDigest!==approval.expectedStageHostSha256)
  return blocked('STAGED_BYTES_OR_ARCHIVE_SCOPE_UNVERIFIED');
 return Object.freeze({schema:'ZGMINI_7735_STAGE_ARCHIVE_PREFLIGHT_V1',
  status:'EVIDENCE_READY',code:'ORIGINAL_STAGED_BYTES_READONLY_ATTESTED',
  originalRequestId:ORIGINAL,expectedFileCount:files.length,
  // Deliberately no one-use authorization, CAS token, archive destination,
  // private owner ID, or permission to alter the shared install lane.
  archiveAuthorized:false,executionAuthorized:false,operationalWrites:0});
}
