import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classify5259InstalledRecoveryReadiness} from '../controller/installed-recovery-readiness-5259.mjs';
import {fixedInstalledRecoveryCase} from '../tools/maintenance-recovery.mjs';
const base=JSON.parse(readFileSync(new URL('../results/pc-process-inventory-46730588053-1-operating.json',import.meta.url),'utf8'));
const postcheckRuns=[
 {id:46720103119,firstGuard:'failure',execute:'skipped',upload:'skipped',conclusion:'failure'},
 {id:46720104382,firstGuard:'failure',execute:'skipped',upload:'skipped',conclusion:'failure'}
];
const inspect=(receipt=base,options={})=>classify5259InstalledRecoveryReadiness({receipt,postcheckRuns,...options});
test('exact #5259 observational source differentiates installed health from recovery authorization',()=>{
 const out=inspect();
 for(const k of [
  'FIXED_WP06_OBSERVATION','INSTALLED_CONTROLLER_IDENTITY',
  'ORIGINAL_POSTCHECK_STILL_UNKNOWN','EXACT_ORIGINAL_LEASE_LINEAGE',
  'PROTECTED_BYTES_PRESERVED','LIVE_RUNTIME_OBSERVED',
  'EXACT_FAILED_POSTCHECK_RUNS'
 ])assert.equal(out.checks[k],true,k);
 assert.equal(out.checks.EXACT_BACKUP_BYTES_VERIFIED,false);
 assert.equal(out.checks.EXACT_RECOVERY_CASE_MATCHES,false);
 assert.equal(out.checks.APPROVAL_CONTENT_MATCHES_UNATTESTED,false);
 assert.equal(out.checks.INDEPENDENT_OPERATOR_VERIFIED,false);
 assert.equal(out.status,'RECOVERY_BLOCKED');
 assert.equal(out.recoveryAuthorized,false);
 assert.equal(out.originalPostcheckVerified,false);
 assert.equal(out.operationalWrites,0);
 assert.equal(fixedInstalledRecoveryCase('pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f').proof.issueNumber,5304);
});
test('mutated observational success or unknown original postcheck never grants recovery permission',()=>{
 const edits=[
 r=>r.status='PARTIAL',
 r=>r.wp065259MaintenanceStatus.actualControllerSha='a'.repeat(40),
 r=>r.wp065259MaintenanceStatus.historicalRequest.code='POSTCHECK_PASS',
 r=>r.wp065259MaintenanceStatus.recoveryCas.ownerAlive=true,
 r=>r.wp065259MaintenanceStatus.recoveryCas.casDigests.ledgerSha256='fake',
 r=>r.wp065259MaintenanceStatus.runtime.supervisor.childrenVerified=false,
 r=>r.wp065259MaintenanceStatus.protectedStateUnchanged=false,
 r=>r.wp065259MaintenanceStatus.recoveryEvidence.leaseHeld=false,
 ];
 for(const edit of edits){
  const r=structuredClone(base);edit(r);
  const out=inspect(r);
  assert.equal(out.status,'RECOVERY_BLOCKED');
  assert.equal(out.recoveryAuthorized,false);
  assert.ok(out.missing.length>=5);
 }
});
test('claimed proof, fake backup and duplicate postcheck cannot be mistaken for authorization',()=>{
 const source=structuredClone(base);
 source.wp065259MaintenanceStatus.backup={
  status:'READ_ONLY_OBSERVED',code:'WP06_5259_SNAPSHOT_BYTES_VERIFIED',
  snapshotHostMatchesLedger:true,snapshotFilesVerified:true,
  snapshotFileCount:84,previousHostMatchesSnapshot:true,
  snapshotSourceSha:'d3cdc35afaf0d741b51ff29e7890b2a2372372a6'
 };
 const request='pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f';
 const reg={issueNumber:5259,postIssueNumber:5262,
  targetSha:'86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d',
  proof:{issueNumber:5291,runId:46730588053}};
 const manifest={approved:true,requestId:request,issueNumber:5259,
  targetControllerSha:reg.targetSha,originalPostcheckVerified:false,
  sevenFileCasVerified:true};
 const operator={verified:true,requestId:request,source:'independent-operating-controller'};
 const all=inspect(source,{registeredCase:reg,approvedManifest:manifest,independentOperator:operator});
 assert.deepEqual(all.missing,[]);
 assert.equal(all.code,'REVIEW_COMPLETE_BUT_NO_RECOVERY_AUTHORITY');
 assert.equal(all.recoveryAuthorized,false);
 const duplicate=inspect(source,{postcheckRuns:[postcheckRuns[0],postcheckRuns[0]],
  registeredCase:reg,approvedManifest:manifest,independentOperator:operator});
 assert.ok(duplicate.missing.includes('EXACT_FAILED_POSTCHECK_RUNS'));
 assert.equal(duplicate.recoveryAuthorized,false);
});
test('readiness report retains original source and does not write or expose local raw files',()=>{
 const before=JSON.stringify(base);
 const report=inspect();
 assert.equal(JSON.stringify(base),before);
 const output=JSON.stringify(report);
 assert.doesNotMatch(output,/E:\\|C:\\|Bearer |github_pat_|authorization|token/i);
 assert.ok(!Object.keys(report).includes('permit'));
 assert.equal(report.status,'RECOVERY_BLOCKED');
});

test('WP06 backup evidence rejects wrong source, code, byte count and stale previous host',()=>{
 const source=structuredClone(base);
 const backup={
  status:'READ_ONLY_OBSERVED',code:'WP06_5259_SNAPSHOT_BYTES_VERIFIED',
  snapshotHostMatchesLedger:true,snapshotFilesVerified:true,
  snapshotFileCount:84,previousHostMatchesSnapshot:true,
  snapshotSourceSha:'d3cdc35afaf0d741b51ff29e7890b2a2372372a6'
 };
 source.wp065259MaintenanceStatus.backup=backup;
 assert.equal(inspect(source).checks.EXACT_BACKUP_BYTES_VERIFIED,true);
 const edits=[
  b=>b.snapshotSourceSha='a'.repeat(40),
  b=>b.code='W04_4938_SNAPSHOT_BYTES_VERIFIED',
  b=>b.status='STATE_UNKNOWN',
  b=>b.snapshotHostMatchesLedger=false,
  b=>b.snapshotFilesVerified=false,
  b=>b.previousHostMatchesSnapshot=false,
  b=>b.snapshotFileCount=0,
  b=>b.snapshotFileCount=161,
  b=>b.snapshotFileCount='84',
  b=>delete b.snapshotFileCount,
 ];
 for(const mutate of edits){
  const changed=structuredClone(source);
  mutate(changed.wp065259MaintenanceStatus.backup);
  const result=inspect(changed);
  assert.equal(result.checks.EXACT_BACKUP_BYTES_VERIFIED,false);
  assert.equal(result.recoveryAuthorized,false);
  assert.equal(result.originalPostcheckVerified,false);
 }
});

test('actual #5304 receipt satisfies observation and backup checks without recovery authority',()=>{
 const fresh=JSON.parse(readFileSync(new URL('../results/pc-process-inventory-46742643757-1-operating.json',import.meta.url),'utf8'));
 const result=inspect(fresh);
 for(const k of ['FIXED_WP06_OBSERVATION','INSTALLED_CONTROLLER_IDENTITY','ORIGINAL_POSTCHECK_STILL_UNKNOWN','EXACT_ORIGINAL_LEASE_LINEAGE','PROTECTED_BYTES_PRESERVED','LIVE_RUNTIME_OBSERVED','EXACT_BACKUP_BYTES_VERIFIED','EXACT_FAILED_POSTCHECK_RUNS'])assert.equal(result.checks[k],true,k);
 assert.deepEqual(result.missing,['EXACT_RECOVERY_CASE_MATCHES','APPROVAL_CONTENT_MATCHES_UNATTESTED','INDEPENDENT_OPERATOR_VERIFIED']);
 assert.equal(result.recoveryAuthorized,false);
 assert.equal(result.originalPostcheckVerified,false);
 const reg={issueNumber:5259,postIssueNumber:5262,targetSha:fresh.wp065259MaintenanceStatus.actualControllerSha,proof:{issueNumber:5304,runId:46742643757}};
 assert.equal(inspect(fresh,{registeredCase:reg}).checks.EXACT_RECOVERY_CASE_MATCHES,true);
 assert.equal(inspect(fresh,{registeredCase:{...reg,proof:{issueNumber:5291,runId:46730588053}}}).checks.EXACT_RECOVERY_CASE_MATCHES,false);
 for(const patch of [{issueNumber:5291},{runId:'46730588053'},{requestId:'wrong'},{issueNumber:5305}]){
  const out=inspect({...fresh,...patch},{registeredCase:reg});
  assert.equal(out.checks.FIXED_WP06_OBSERVATION,false);
  assert.equal(out.checks.EXACT_RECOVERY_CASE_MATCHES,false);
  assert.equal(out.recoveryAuthorized,false);
 }
});
