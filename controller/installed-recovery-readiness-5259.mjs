// Pure read-only WP06 #5259 recovery bottleneck classifier.
// This does not authorize installed-state reconciliation, B installation,
// lease operations, archiving or closure of the original postcheck.
const EXACT={
 issue:5259,postIssue:5262,
 requestId:'pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f',
 target:'86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d',
 before:'d3cdc35afaf0d741b51ff29e7890b2a2372372a6',
 observationIssue:5291,
 observationRun:'46730588053',
 code:'WP06_5259_STATUS_OBSERVED',
 schema:'ZGMINI_WP06_5259_MAINTENANCE_READONLY_V1'
};
// Exact observed Issue/Run pairs; no arbitrary receipt substitution.
const OBSERVATIONS=Object.freeze([
 Object.freeze({issueNumber:EXACT.observationIssue,runId:EXACT.observationRun}),
 Object.freeze({issueNumber:5304,runId:'46742643757',requestId:'52590000-4cba-4f29-9da1-202612020003'})
]);
const CAS_KEYS=['ledgerSha256','ownerSha256','markerSha256','backlogSha256',
 'snapshotSha256','protectionSha256','writerSha256'];
const SHA=/^[a-f0-9]{64}$/;
const check=(c,k,b)=>{c[k]=b===true;};
export function classify5259InstalledRecoveryReadiness({receipt,postcheckRuns=[],registeredCase=null,
 approvedManifest=null,independentOperator=null}={}){
 const c={};
 const observation=OBSERVATIONS.find(o=>receipt?.issueNumber===o.issueNumber&&String(receipt?.runId)===o.runId&&(!o.requestId||receipt?.requestId===o.requestId));
 const r=receipt?.wp065259MaintenanceStatus;
 const h=r?.historicalRequest,e=r?.recoveryEvidence,cas=r?.recoveryCas,
 runtime=r?.runtime;
 check(c,'FIXED_WP06_OBSERVATION',
  receipt?.schema==='ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1'&&
  observation!==undefined&&
  receipt?.role==='operating'&&receipt?.status==='PASS'&&
  receipt?.code===EXACT.code&&
  receipt?.operationalWrites===0&&receipt?.providerCalls===0&&
  receipt?.d1Writes===0&&receipt?.automaticRetries===0&&
  r?.schema===EXACT.schema&&r?.requestId===EXACT.requestId&&
  r?.code===EXACT.code&&r?.status==='READ_ONLY_OBSERVED');
 check(c,'INSTALLED_CONTROLLER_IDENTITY',
  r?.actualControllerSha===EXACT.target&&r?.workflowState==='active'&&
  runtime?.state==='HEALTHY'&&runtime?.controllerFilesVerified===true&&
  runtime?.maintenanceFilesVerified===true);
 check(c,'ORIGINAL_POSTCHECK_STILL_UNKNOWN',
  h?.status==='RECOVERY_REQUIRED'&&h?.code==='POSTCHECK_OUTCOME_UNKNOWN'&&
  h?.firstFail==='POSTCHECK_PENDING'&&h?.postIssueNumber===EXACT.postIssue&&
  e?.postIssueNumber===EXACT.postIssue&&e?.leaseHeld===true&&
  e?.recoveryRequired===true&&r?.recoveryEligible===false);
 check(c,'EXACT_ORIGINAL_LEASE_LINEAGE',
  cas?.status==='LINEAGE_CORRELATED'&&cas?.leaseLineageCorrelated===true&&
  cas?.originalLedgerMatches===true&&cas?.ownerMarkerMatches===true&&
  cas?.recoveryTimelineMatches===true&&cas?.ownerAlive===false&&
  e?.installLease?.ownerMarkerMatch===true&&
  CAS_KEYS.every(k=>SHA.test(cas?.casDigests?.[k]??''))&&
  Object.keys(cas?.casDigests??{}).length===CAS_KEYS.length);
 check(c,'PROTECTED_BYTES_PRESERVED',
  r?.protectedStateUnchanged===true&&r?.protectedDifferenceClass==='UNCHANGED'&&
  e?.backlog?.file==='PRESENT'&&e?.backlog?.openWindows===0&&
  e?.backlog?.replayCount===0);
 check(c,'LIVE_RUNTIME_OBSERVED',
  runtime?.supervisor?.mode==='LISTENING'&&
  runtime?.supervisor?.identityVerified===true&&
  runtime?.supervisor?.ownerProcessAlive===true&&
  runtime?.supervisor?.heartbeatFresh===true&&
  runtime?.supervisor?.childrenVerified===true&&
  runtime?.supervisor?.childCount===6&&
  Array.isArray(runtime?.runners)&&runtime.runners.length===6&&
  Array.from({length:6},(_,i)=>'zgmini-pc-0'+(i+1)).every(name=>
    runtime.runners.filter(x=>x.name===name&&x.registration==='SINGLE'&&
      x.status==='online').length===1));
 // Backup byte proof is deliberately not inferred from source-only healthy
 // status or hashes. #5294 owns the independent, live read-only observation.
 check(c,'EXACT_BACKUP_BYTES_VERIFIED',
  r?.backup?.status==='READ_ONLY_OBSERVED'&&
  r.backup.code==='WP06_5259_SNAPSHOT_BYTES_VERIFIED'&&
  r.backup.snapshotHostMatchesLedger===true&&
  r.backup.snapshotFilesVerified===true&&
  r.backup.previousHostMatchesSnapshot===true&&
  Number.isSafeInteger(r.backup.snapshotFileCount)&&
  r.backup.snapshotFileCount>=5&&r.backup.snapshotFileCount<=160&&
  r.backup.snapshotSourceSha===EXACT.before);
 // Existing postcheck was never run past the installed pin guard: do not
 // accidentally turn a GitHub workflow-level failure into B success.
 const exactPost=Array.isArray(postcheckRuns)&&postcheckRuns.length===2&&
  ['46720103119','46720104382'].every(id=>
   postcheckRuns.filter(x=>String(x?.id)===id&&
    x?.firstGuard==='failure'&&x?.execute==='skipped'&&
    x?.upload==='skipped'&&x?.conclusion==='failure').length===1);
 check(c,'EXACT_FAILED_POSTCHECK_RUNS',exactPost);
 check(c,'EXACT_RECOVERY_CASE_MATCHES',
  registeredCase?.issueNumber===EXACT.issue&&
  registeredCase?.postIssueNumber===EXACT.postIssue&&
  registeredCase?.targetSha===EXACT.target&&
  observation!==undefined&&registeredCase?.proof?.issueNumber===observation.issueNumber&&
  String(registeredCase?.proof?.runId)===observation.runId);
 check(c,'APPROVAL_CONTENT_MATCHES_UNATTESTED',
  approvedManifest?.approved===true&&
  approvedManifest?.requestId===EXACT.requestId&&
  approvedManifest?.issueNumber===EXACT.issue&&
  approvedManifest?.targetControllerSha===EXACT.target&&
  approvedManifest?.originalPostcheckVerified===false&&
  approvedManifest?.sevenFileCasVerified===true);
 check(c,'INDEPENDENT_OPERATOR_VERIFIED',
  independentOperator?.verified===true&&
  independentOperator?.requestId===EXACT.requestId&&
  independentOperator?.source==='independent-operating-controller');
 const missing=Object.entries(c).filter(([,v])=>!v).map(([k])=>k);
 return Object.freeze({
  status:'RECOVERY_BLOCKED',
  code:missing[0]??'REVIEW_COMPLETE_BUT_NO_RECOVERY_AUTHORITY',
  checks:Object.freeze(c),missing:Object.freeze(missing),
  // Only the independently approved installed-state operator may transact.
  recoveryAuthorized:false,originalPostcheckVerified:false,operationalWrites:0
 });
}
