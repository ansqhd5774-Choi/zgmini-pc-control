import './owner-approval-exemption.test.mjs';
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {test} from "node:test";
import fs from 'node:fs';

import {
  CONTROL_ACTOR,CONTROL_REPOSITORY,MAINTENANCE_ISSUE_SCHEMA,UPDATE_SCHEMA,
  manifestFingerprint,validateMaintenanceRequest,validateUpdateRequest,
  validateControllerConfigTransition,controllerAdmissionForPurpose,
  requestFingerprint,dedupeUpdateRequest,newUpdateLedger,transitionLedger,
  validateInfrastructureDelta,validateControllerOnlyInstallDelta,
  deployableControllerTreePaths,isControllerSourceTestPath,
  prepareControllerUpdateRequest,selectPreservedRecoveryProtection,
  recoveryProtectedSnapshotStillPinned,assessS6ControllerTransition,
  validateS6OnceIssueEnvelope,validateS6OnceBManifest,S6_ONCE_OPERATION,
  S6_ONCE_ISSUE_TITLE,S6_ONCE_MANIFEST_SCHEMA,
} from "../tools/maintenance-contract.mjs";

const OLD="c491d95fdb594a729f08deff68d86e04c18a9544";
const NEXT="b".repeat(40);
const POST="6f70c04ced91aebbe8ec543f33a4d95c052d73e6";
const HASH_A="a".repeat(64),HASH_B="b".repeat(64),HASH_C="c".repeat(64);
const digest=v=>createHash("sha256").update(v).digest("hex");
const clone=x=>JSON.parse(JSON.stringify(x));

function fixture(){
  const allowFiles=[
    {path:"controller/fear-greed-archive-readonly.mjs",sha256:HASH_B},
    {path:"controller/operations.mjs",sha256:HASH_A},
  ];
  const manifest={
    schema:UPDATE_SCHEMA,installedSha:OLD,targetSha:NEXT,allowFiles,
    purpose:"employment-r6-readonly-adapter",
    approval:{grade:"B",ref:"https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/28",scope:"EMPLOYMENT_R6_READONLY_RUNNER"},
    checks:{targetSha:NEXT,status:"PASS",manifestSha256:manifestFingerprint(allowFiles).sha256},
    backup:{strategy:"VERSIONED_SNAPSHOT",rollback:{kind:"RESTORE_INSTALLED_SHA",sha:OLD}},
    postOperation:"core-status",
    postSourceBranch:"codex/employment-1y-reader-r1",postSourceSha:POST,
  };
  const bytes=Buffer.from(JSON.stringify(manifest)+"\n");
  const issue={
    schema:MAINTENANCE_ISSUE_SCHEMA,
    requestId:"pc-update-12345678-1234-4234-9234-1234567890ab",
    chatId:"chat-12345678-1234-4234-9234-1234567890ab",
    operation:"controller-update",controlRepository:CONTROL_REPOSITORY,
    targetControllerSha:NEXT,approvalManifestSha256:digest(bytes),
  };
  const context={actor:CONTROL_ACTOR,allowedActors:[CONTROL_ACTOR],
    controlRepository:CONTROL_REPOSITORY,installedSha:OLD,approvedTargets:[NEXT]};
  return {manifest,bytes,issue,context};
}
const repin=(f)=>{f.bytes=Buffer.from(JSON.stringify(f.manifest)+"\n");f.issue.approvalManifestSha256=digest(f.bytes);return f;};
const admitted=f=>validateUpdateRequest(f.issue,f.bytes,f.context);

test('client constructor generates distinct valid IDs and exact manifest pin without installing',()=>{
 const f=fixture(),a=prepareControllerUpdateRequest(f.bytes,{installedSha:OLD}),
  b=prepareControllerUpdateRequest(f.bytes,{installedSha:OLD,chatId:a.chatId});
 assert.notEqual(a.requestId,b.requestId);assert.equal(a.chatId,b.chatId);
 assert.equal(a.approvalManifestSha256,digest(f.bytes));
 assert.equal(validateUpdateRequest(a,f.bytes,f.context).manifest.targetSha,NEXT);
 assert.throws(()=>prepareControllerUpdateRequest(f.bytes,{installedSha:NEXT}),/INSTALLED_SOURCE_DRIFT/);
 assert.throws(()=>prepareControllerUpdateRequest(f.bytes,{installedSha:OLD,chatId:'chat-../bad'}),/CHAT_ID_INVALID/);
});

test('safe existing conversation labels are accepted without weakening actor or approval validation',()=>{
 const f=fixture();f.issue.chatId='chat-controller-w04-wal-safe-20261119-r24';
 assert.equal(admitted(f).request.chatId,f.issue.chatId);
 const q=prepareControllerUpdateRequest(f.bytes,{installedSha:OLD,chatId:f.issue.chatId});
 assert.equal(q.chatId,f.issue.chatId);
 assert.throws(()=>validateUpdateRequest(q,f.bytes,{...f.context,actor:'another-user'}),/ACTOR_NOT_ALLOWED/);
 const original=f.issue.chatId;
 for(const x of ['chat-../bad','chat-a\nCODE: PASS','chat-'+('a'.repeat(76)),'https://example.org/x']){
  f.issue.chatId=x;assert.throws(()=>admitted(f),/CHAT_ID_INVALID/);
 }
 f.issue.chatId=original;f.manifest.approval.grade='A';repin(f);
 assert.throws(()=>admitted(f),/EXECUTION_SPEC_INVALID/);
});

test('previous full-repo infrastructure gate blocks unrelated merged workflows, selective mode admits exact A-only installed diff',()=>{
  const changed=['.github/workflows/pc-er1-nov30-batch20.yml',
    '.github/workflows/pc-inflation-gas-refresh-approved-once.yml',
    'controller/market-calendar-er1-nov30-availability-readonly.mjs'];
  const allowFiles=[{path:changed[2],sha256:HASH_A}];
  assert.throws(()=>validateInfrastructureDelta(changed,null,()=>Buffer.alloc(0)),
    /UNAPPROVED_INFRA_CHANGE/);
  assert.equal(validateControllerOnlyInstallDelta(changed,allowFiles),true);
  // The allowFiles comparison is *not* relaxed for selected Controller bytes.
  assert.throws(()=>validateControllerOnlyInstallDelta(changed,[]),
    /ALLOWFILE_DIFF_MISMATCH/);
  assert.throws(()=>validateControllerOnlyInstallDelta([...changed,
    'controller/engine.mjs'],allowFiles),/ALLOWFILE_DIFF_MISMATCH/);
  assert.throws(()=>validateControllerOnlyInstallDelta([...changed,
    '.github/workflows/pc-job.yml'],allowFiles),
    /CONTROLLER_ONLY_LIVE_WORKFLOW_CHANGED/);
  assert.throws(()=>validateControllerOnlyInstallDelta(['../evil'],allowFiles),
    /CONTROLLER_ONLY_DIFF_INVALID/);
});

test('only exact colocated .test.mjs stays in Git/CI; updater stages deployment modules exclusively',()=>{
  const sourceOnly='controller/inflation-core-lock-observation-readonly.test.mjs';
  const paths=['config/operations.json','controller/common.mjs',
    'controller/engine.mjs','controller/entry.mjs','controller/operations.mjs',
    sourceOnly];
  assert.equal(isControllerSourceTestPath(sourceOnly),true);
  assert.equal(isControllerSourceTestPath('controller/engine.mjs'),false);
  assert.equal(isControllerSourceTestPath('controller/nested/other.test.mjs'),false);
  assert.equal(isControllerSourceTestPath('controller/engine.spec.mjs'),false);
  assert.deepEqual(deployableControllerTreePaths(paths),paths.slice(0,-1));
  assert.throws(()=>deployableControllerTreePaths([...paths,'controller/engine.spec.mjs']),
    /TARGET_TREE_PATH/);
  assert.throws(()=>deployableControllerTreePaths([...paths,'controller/nested/other.test.mjs']),
    /TARGET_TREE_PATH/);
  assert.throws(()=>deployableControllerTreePaths([...paths,sourceOnly]),
    /TARGET_TREE_PATH/);
  assert.throws(()=>deployableControllerTreePaths([sourceOnly]),
    /TARGET_TREE_PATH/);
  const installed=[{path:'config/operations.json',sha256:HASH_A},
    {path:'controller/operations.mjs',sha256:HASH_B}];
  assert.equal(validateControllerOnlyInstallDelta([...installed.map(f=>f.path),
    sourceOnly,'.github/workflows/other-source-only.yml'],installed),true);
  assert.throws(()=>validateControllerOnlyInstallDelta([...installed.map(f=>f.path),
    sourceOnly,'controller/unknown.mjs'],installed),/ALLOWFILE_DIFF_MISMATCH/);
  assert.throws(()=>validateControllerOnlyInstallDelta([...installed.map(f=>f.path),
    '.github/workflows/pc-job.yml'],installed),
    /CONTROLLER_ONLY_LIVE_WORKFLOW_CHANGED/);
  const updater=fs.readFileSync(new URL('../tools/update.mjs',import.meta.url),'utf8');
  assert.match(updater,/deployableControllerTreePaths\(listing\)/);
  assert.match(updater,/plannedFiles=deployed/);
  assert.doesNotMatch(updater,/plannedFiles=listing/);
});

test('scope-only Controller B manifest is explicit and rejects wrong grade, profile, or mixed infrastructure acceptance',()=>{
  const f=fixture();f.manifest.purpose='pc-controller-maintenance';
  f.manifest.approval.scope='PC_CONTROL_CONTROLLER_UPDATE';
  f.manifest.controllerOnlyInstall=true;repin(f);
  assert.equal(admitted(f).manifest.controllerOnlyInstall,true);
  for(const wrong of [false,'true',null]){
    const x=fixture();x.manifest.purpose='pc-controller-maintenance';
    x.manifest.approval.scope='PC_CONTROL_CONTROLLER_UPDATE';
    x.manifest.controllerOnlyInstall=wrong;repin(x);
    assert.throws(()=>admitted(x),/CONTROLLER_ONLY_INSTALL_SCOPE_INVALID/);
  }
  const heavy=fixture();heavy.manifest.controllerOnlyInstall=true;repin(heavy);
  assert.throws(()=>admitted(heavy),/CONTROLLER_ONLY_INSTALL_SCOPE_INVALID/);
  const both=fixture();both.manifest.purpose='pc-controller-maintenance';
  both.manifest.approval.scope='PC_CONTROL_CONTROLLER_UPDATE';
  both.manifest.controllerOnlyInstall=true;
  both.manifest.infrastructureEvidence={schema:'ZGMINI_NON_DEPLOYED_INFRA_ACK_V1',
    approvalRef:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/414',
    files:[{path:'.github/workflows/other.yml',sha256:HASH_A}]};repin(both);
  assert.throws(()=>admitted(both),/CONTROLLER_ONLY_INSTALL_SCOPE_INVALID/);
});

test('regular maintenance updater uses scoped gate without modifying backup, rollback or six Runner transitions',()=>{
  const updater=fs.readFileSync(new URL('../tools/update.mjs',import.meta.url),'utf8');
  assert.match(updater,/manifest\.controllerOnlyInstall===true[\s\S]*?validateControllerOnlyInstallDelta\(diff,manifest\.allowFiles\)/);
  assert.match(updater,/else\s+validateInfrastructureDelta\(diff,manifest\.infrastructureEvidence/);
  assert.match(updater,/VERSIONED_SNAPSHOT/);
  assert.match(updater,/waitForReconnect/);
  assert.match(updater,/protectedSnapshot\(\)/);
});

test('B-readonly manifest cannot change existing operations, six seats or protected settings',()=>{
  const previous={schema:'ZGMINI_PC_OPERATIONS_V1',controlRepository:CONTROL_REPOSITORY,
    sourceRepository:'ansqhd5774-Choi/zgmini',allowedActors:[CONTROL_ACTOR],
    seats:6,mutationsEnabled:false,maxHeavyJobs:1,artifactUploadEnabled:false,
    operations:{'core-status':{grade:'A',timeoutSeconds:60,resource:'light'}}};
  const next=clone(previous);next.operations['fear-greed-archive-status']={grade:'A',timeoutSeconds:60,resource:'light'};
  assert.equal(validateControllerConfigTransition(previous,next),true);
  const fewer=clone(next);fewer.seats=1;
  assert.throws(()=>validateControllerConfigTransition(previous,fewer),/CONTROLLER_CONFIG_WRITE_OR_SEATS_CHANGED/);
  const writing=clone(next);writing.mutationsEnabled=true;
  assert.throws(()=>validateControllerConfigTransition(previous,writing),/CONTROLLER_CONFIG_WRITE_OR_SEATS_CHANGED/);
  const elevated=clone(next);elevated.operations['core-status'].grade='B';
  assert.throws(()=>validateControllerConfigTransition(previous,elevated),/CONTROLLER_EXISTING_OPERATION_CHANGED/);
  const provider=clone(next);provider.sourceRepository='unapproved/provider';
  assert.throws(()=>validateControllerConfigTransition(previous,provider),/CONTROLLER_CONFIG_PROTECTED_POLICY_CHANGED/);
  const newElevated=clone(next);newElevated.operations['fear-greed-archive-status'].grade='B';
  assert.throws(()=>validateControllerConfigTransition(previous,newElevated),/CONTROLLER_NEW_OPERATION_NOT_READONLY_A/);
});

test("valid 7-key Issue, pinned B-grade manifest and normalized path order",()=>{
  const f=fixture(),v=admitted(f);
  assert.equal(Object.keys(v.request).length,7);
  assert.equal(v.manifest.targetSha,NEXT);
  assert.deepEqual(v.manifest.allowFiles.map(x=>x.path),[
    "controller/fear-greed-archive-readonly.mjs","controller/operations.mjs",
  ]);
  assert.equal(v.manifest.postSourceSha,POST);
  assert.match(requestFingerprint(v),/^[a-f0-9]{64}$/);
});

test("new readonly module names use the exact approved manifest without maintainer filename edits",()=>{
 const f=fixture();f.manifest.allowFiles.push({path:'controller/employment-r6-readonly.mjs',sha256:'d'.repeat(64)});f.manifest.checks.manifestSha256=manifestFingerprint(f.manifest.allowFiles).sha256;repin(f);
 const accepted=admitted(f);assert.ok(accepted.manifest.allowFiles.some(x=>x.path==='controller/employment-r6-readonly.mjs'));
 const changed=fixture();changed.manifest.allowFiles.push({path:'controller/new-diagnostic.mjs',sha256:'d'.repeat(64)});changed.manifest.checks.manifestSha256=manifestFingerprint(changed.manifest.allowFiles).sha256;repin(changed);
 changed.manifest.allowFiles.at(-1).sha256='e'.repeat(64);
 changed.bytes=Buffer.from(JSON.stringify(changed.manifest)+'\n');
 assert.throws(()=>admitted(changed),/MANIFEST|CHECKS|HASH/);
});

test("Issue fails closed on extra or missing keys",()=>{
  const f=fixture();f.issue.command="cmd /c whoami";
  assert.throws(()=>validateMaintenanceRequest(f.issue,f.context),/UPDATE_ISSUE_FIELDS_INVALID/);
  delete f.issue.command;delete f.issue.chatId;
  assert.throws(()=>validateMaintenanceRequest(f.issue,f.context),/UPDATE_ISSUE_FIELDS_INVALID/);
});

test("only fixed control repository and independently authenticated actor are allowed",()=>{
  const f=fixture();
  assert.throws(()=>validateMaintenanceRequest(f.issue,{...f.context,actor:"not-authorized"}),/UPDATE_ACTOR_NOT_ALLOWED/);
  assert.throws(()=>validateMaintenanceRequest(f.issue,{...f.context,allowedActors:[]}),/UPDATE_ACTOR_NOT_ALLOWED/);
  f.issue.controlRepository="attacker/repo";
  assert.throws(()=>validateMaintenanceRequest(f.issue,f.context),/UPDATE_CONTROL_REPOSITORY_NOT_ALLOWED/);
});

test("malformed IDs, operation and source SHA reject before execution",()=>{
  for(const [field,value,code] of [
    ["requestId","pc-update-../../abc","UPDATE_REQUEST_ID_INVALID"],
    ["chatId","https://example.org/x","UPDATE_CHAT_ID_INVALID"],
    ["operation","cmd.exe","UPDATE_OPERATION_NOT_ALLOWED"],
    ["targetControllerSha","main","UPDATE_TARGET_SHA_INVALID"],
  ]){
    const f=fixture();f.issue[field]=value;
    assert.throws(()=>validateMaintenanceRequest(f.issue,f.context),new RegExp(code));
  }
});

test("manifest pin binds exact bytes, not just parsed JSON",()=>{
  const f=fixture();f.bytes=Buffer.from(JSON.stringify(f.manifest));
  assert.throws(()=>admitted(f),/UPDATE_MANIFEST_PIN_MISMATCH/);
  const x=fixture();x.manifest.purpose="pc-controller-maintenance";
  x.bytes=Buffer.from(JSON.stringify(x.manifest)+"\n");
  assert.throws(()=>admitted(x),/UPDATE_MANIFEST_PIN_MISMATCH/);
});

test("manifest must be raw UTF-8 bytes and bounded, no massive payload",()=>{
  const f=fixture();
  assert.throws(()=>validateUpdateRequest(f.issue,f.manifest,f.context),/UPDATE_MANIFEST_BYTES_REQUIRED/);
  const huge=Buffer.alloc(32769,"x");f.issue.approvalManifestSha256=digest(huge);
  assert.throws(()=>validateUpdateRequest(f.issue,huge,f.context),/UPDATE_MANIFEST_TOO_LARGE/);
});

test("unapproved target, actual installed source drift and target=installed block",()=>{
  const f=fixture();
  assert.throws(()=>admitted({...f,context:{...f.context,approvedTargets:[]}}),/UPDATE_TARGET_NOT_APPROVED/);
  assert.throws(()=>admitted({...f,context:{...f.context,installedSha:HASH_A.slice(0,40)}}),/UPDATE_INSTALLED_SOURCE_DRIFT/);
  f.manifest.targetSha=OLD;f.issue.targetControllerSha=OLD;repin(f);
  assert.throws(()=>admitted(f),/UPDATE_TARGET_EQUALS_INSTALLED/);
});

test("unapproved file paths, URL, traversal, ADS and duplicates all block",()=>{
  for(const path of ["../controller/engine.mjs","C:\\Windows\\cmd.exe",
    "controller/engine.mjs:stream","https://example.org/script.js",
    ".github/workflows/pc-job.yml","controller/ENGINE.mjs"]){
    const f=fixture();f.manifest.allowFiles[0].path=path;repin(f);
    assert.throws(()=>admitted(f),/UPDATE_FILE_PATH_NOT_ALLOWED/);
  }
  const f=fixture();f.manifest.allowFiles[1].path=f.manifest.allowFiles[0].path;repin(f);
  assert.throws(()=>admitted(f),/UPDATE_FILE_PATH_NOT_ALLOWED/);
});

test("manifest file digests and exact nested keys are mandatory",()=>{
  const f=fixture();f.manifest.allowFiles[0].sha256="b".repeat(63);repin(f);
  assert.throws(()=>admitted(f),/UPDATE_FILE_SHA256_INVALID/);
  const x=fixture();x.manifest.allowFiles[0].args=["--publish"];repin(x);
  assert.throws(()=>admitted(x),/UPDATE_FILE_ENTRY_INVALID/);
});

test("manifest purpose, B approval reference and scope must all match",()=>{
  const changes=[
    ["purpose","https://evil.example/",/UPDATE_PURPOSE_NOT_ALLOWED/],
    ["approval.grade","A",/UPDATE_EXECUTION_SPEC_INVALID/],
    ["approval.ref","https://example.com",/UPDATE_EXECUTION_SPEC_INVALID/],
    ["approval.scope","PC_CONTROL_CONTROLLER_UPDATE",/UPDATE_EXECUTION_SPEC_INVALID/],
  ];
  for(const [key,value,regex] of changes){
    const f=fixture();const keys=key.split(".");if(keys.length===1)f.manifest[key]=value;
    else f.manifest[keys[0]][keys[1]]=value;
    repin(f);assert.throws(()=>admitted(f),regex);
  }
});

test("target tests must be PASS for exact SHA and exact file manifest",()=>{
  for(const [key,value] of [["status","FAIL"],["targetSha",OLD],["manifestSha256",HASH_C]]){
    const f=fixture();f.manifest.checks[key]=value;repin(f);
    assert.throws(()=>admitted(f),/UPDATE_TARGET_CHECKS_NOT_VERIFIED/);
  }
});

test("backup and rollback point to currently installed immutable SHA",()=>{
  for(const change of [
    m=>m.backup.strategy="IN_PLACE_DELETE",
    m=>m.backup.rollback.kind="RUN_CMD",
    m=>m.backup.rollback.sha=NEXT,
  ]){
    const f=fixture();change(f.manifest);repin(f);
    assert.throws(()=>admitted(f),/UPDATE_ROLLBACK_NOT_VERIFIED/);
  }
});

test("postcheck commands and source references reject arbitrary executables/URLs",()=>{
  const f=fixture();f.manifest.postOperation="powershell -c Invoke-WebRequest";repin(f);
  assert.throws(()=>admitted(f),/UPDATE_POST_OPERATION_NOT_ALLOWED/);
  const x=fixture();x.manifest.postSourceBranch="https://evil.example";repin(x);
  assert.throws(()=>admitted(x),/UPDATE_POST_SOURCE_BRANCH_INVALID/);
  const y=fixture();y.manifest.postSourceSha="HEAD";repin(y);
  assert.throws(()=>admitted(y),/UPDATE_POST_SOURCE_SHA_INVALID/);
});

test("dedupe reuses exact request without executing, rejects payload drift",()=>{
  const v=admitted(fixture());
  const ledger=newUpdateLedger(v);
  assert.equal(dedupeUpdateRequest(null,v).status,"NEW");
  assert.equal(dedupeUpdateRequest(ledger,v).status,"DUPLICATE_REUSED_NO_EXECUTION");
  const f=fixture();f.manifest.postSourceSha=HASH_A.slice(0,40);repin(f);
  // New signed manifest with same requestId must never reuse old ledger entry.
  const changed=admitted(f);
  assert.throws(()=>dedupeUpdateRequest(ledger,changed),/DUPLICATE_REQUEST_PAYLOAD_CHANGED/);
});

test("complete evidence-backed update transition commits only after postcheck",()=>{
  const validated=admitted(fixture());
  let state=newUpdateLedger(validated);
  state=transitionLedger(state,"PREFLIGHT_PASS",{
    installedSha:OLD,manifestSha256:validated.manifest.checks.manifestSha256,
    protectedBeforeSha256:HASH_A,
  });
  assert.equal(state.phase,"PREFLIGHT_VERIFIED");
  state=transitionLedger(state,"BACKUP_PASS",{backupSha256:HASH_B,rollbackSha:OLD});
  assert.equal(state.phase,"BACKUP_VERIFIED");
  state=transitionLedger(state,"APPLY_PASS",{actualInstalledSha:NEXT,protectedAfterSha256:HASH_A});
  assert.equal(state.phase,"APPLIED");
  state=transitionLedger(state,"POSTCHECK_PASS",{
    status:"PASS",actualExecutionSha:NEXT,postOperation:"core-status",requestedSourceSha:POST,
  });
  assert.equal(state.phase,"POSTCHECK_VERIFIED");
  state=transitionLedger(state,"COMMIT",{});
  assert.equal(state.phase,"COMMITTED");
  assert.equal(state.lastPass,"UPDATE_COMMITTED");
});

test("an independent public diagnostic SHA cannot be confused with the controller SHA",()=>{
  const validated=admitted(fixture());
  let state=newUpdateLedger(validated);
  state=transitionLedger(state,"PREFLIGHT_PASS",{
    installedSha:OLD,manifestSha256:validated.manifest.checks.manifestSha256,
    protectedBeforeSha256:HASH_A,
  });
  state=transitionLedger(state,"BACKUP_PASS",{backupSha256:HASH_B,rollbackSha:OLD});
  state=transitionLedger(state,"APPLY_PASS",{actualInstalledSha:NEXT,protectedAfterSha256:HASH_A});
  const result=transitionLedger(state,"POSTCHECK_PASS",{
    status:"PASS",actualExecutionSha:NEXT,postOperation:"core-status",requestedSourceSha:OLD,
  });
  assert.equal(result.phase,"ROLLBACK_REQUIRED");
  assert.equal(result.firstFail,"UPDATE_POSTCHECK_FAILED");
});

test("attempted early commit and out-of-order state changes are blocked",()=>{
  const state=newUpdateLedger(admitted(fixture()));
  assert.throws(()=>transitionLedger(state,"COMMIT",{}),/UPDATE_TRANSITION_NOT_ALLOWED/);
  assert.throws(()=>transitionLedger(state,"APPLY_PASS",{actualInstalledSha:NEXT,protectedAfterSha256:HASH_A}),
    /UPDATE_TRANSITION_NOT_ALLOWED/);
  assert.throws(()=>transitionLedger(state,"PREFLIGHT_PASS",{installedSha:NEXT,manifestSha256:HASH_A,protectedBeforeSha256:HASH_A}),
    /UPDATE_PREFLIGHT_SOURCE_DRIFT/);
});

test("postinstall protected-state drift demands rollback; verified restore ends safely",()=>{
  const v=admitted(fixture());let s=newUpdateLedger(v);
  s=transitionLedger(s,"PREFLIGHT_PASS",{installedSha:OLD,manifestSha256:v.manifest.checks.manifestSha256,protectedBeforeSha256:HASH_A});
  s=transitionLedger(s,"BACKUP_PASS",{backupSha256:HASH_B,rollbackSha:OLD});
  s=transitionLedger(s,"APPLY_PASS",{actualInstalledSha:NEXT,protectedAfterSha256:HASH_B});
  assert.equal(s.phase,"ROLLBACK_REQUIRED");
  assert.equal(s.firstFail,"UPDATE_PROTECTED_STATE_DRIFT");
  assert.throws(()=>transitionLedger(s,"ROLLBACK_PASS",{restoredSha:NEXT,protectedAfterRollbackSha256:HASH_A}),
    /UPDATE_ROLLBACK_READBACK_FAILED/);
  s=transitionLedger(s,"ROLLBACK_PASS",{restoredSha:OLD,protectedAfterRollbackSha256:HASH_A});
  assert.equal(s.phase,"ROLLED_BACK");
  assert.equal(s.lastPass,"ROLLBACK_VERIFIED");
});

test("failure before installation is BLOCKED, postinstall failure requires rollback",()=>{
  const v=admitted(fixture());
  const early=transitionLedger(newUpdateLedger(v),"FAIL",{code:"RESOURCE_WAIT_MEMORY"});
  assert.equal(early.phase,"BLOCKED");
  assert.equal(early.firstFail,"RESOURCE_WAIT_MEMORY");
  assert.throws(()=>transitionLedger(early,"PREFLIGHT_PASS",{}),/UPDATE_TRANSITION_NOT_ALLOWED/);
  let s=newUpdateLedger(v);
  s=transitionLedger(s,"PREFLIGHT_PASS",{installedSha:OLD,manifestSha256:v.manifest.checks.manifestSha256,protectedBeforeSha256:HASH_A});
  s=transitionLedger(s,"BACKUP_PASS",{backupSha256:HASH_B,rollbackSha:OLD});
  s=transitionLedger(s,"APPLY_PASS",{actualInstalledSha:NEXT,protectedAfterSha256:HASH_A});
  s=transitionLedger(s,"FAIL",{code:"POSTCHECK_TIMEOUT"});
  assert.equal(s.phase,"ROLLBACK_REQUIRED");
});

test("arbitrary uppercase exception text cannot leak through the ledger failure code",()=>{
  const state=newUpdateLedger(admitted(fixture()));
  const bad=transitionLedger(state,"FAIL",{code:"PRIVATE_CUSTOMER_SECRET_TOKEN"});
  assert.equal(bad.phase,"BLOCKED");
  assert.equal(bad.firstFail,"UPDATE_FAILURE_UNCLASSIFIED");
  assert.doesNotMatch(JSON.stringify(bad),/PRIVATE_CUSTOMER_SECRET_TOKEN/);
});

test("legacy R6 manifest keeps its narrow scope while default remains light",()=>{
  const previous={schema:'ZGMINI_PC_OPERATIONS_V1',controlRepository:CONTROL_REPOSITORY,
    sourceRepository:'ansqhd5774-Choi/zgmini',allowedActors:[CONTROL_ACTOR],
    seats:6,mutationsEnabled:false,maxHeavyJobs:1,
    minimumFreeMiBForHeavy:1536,artifactUploadEnabled:false,
    operations:{'core-status':{grade:'A',timeoutSeconds:60,resource:'light'}}};
  const next=clone(previous);
  const name='employment-r6-candidate-stage-readonly';
  const policy={grade:'A',resource:'heavy',timeoutSeconds:240,minimumFreeMiB:1536};
  next.operations[name]=policy;
  const legacy=controllerAdmissionForPurpose('employment-r6-readonly-adapter');
  assert.equal(validateControllerConfigTransition(previous,next,legacy),true);
  assert.throws(()=>validateControllerConfigTransition(previous,next),/CONTROLLER_NEW_OPERATION_NOT_READONLY_A/);
  const cases=[
    ['other name',other=>{other.operations['employment-r6-candidate-stage']={...policy};delete other.operations[name];}],
    ['wrong grade',other=>{other.operations[name].grade='B';}],
    ['light downgrade',other=>{other.operations[name].resource='light';}],
    ['longer timeout',other=>{other.operations[name].timeoutSeconds=241;}],
    ['shorter timeout',other=>{other.operations[name].timeoutSeconds=239;}],
    ['lower memory gate',other=>{other.operations[name].minimumFreeMiB=1024;}],
    ['higher memory gate',other=>{other.operations[name].minimumFreeMiB=2048;}],
    ['missing memory gate',other=>{delete other.operations[name].minimumFreeMiB;}],
    ['extra executable argument',other=>{other.operations[name].command='anything';}],
    ['second unapproved heavy operation',other=>{other.operations['other-readonly']={...policy};}],
  ];
  for(const [label,change] of cases){
    const altered=clone(next);change(altered);
    assert.throws(()=>validateControllerConfigTransition(previous,altered,legacy),
      /CONTROLLER_NEW_OPERATION_NOT_READONLY_A/,label);
  }
  const writes=clone(next);writes.mutationsEnabled=true;
  assert.throws(()=>validateControllerConfigTransition(previous,writes),
    /CONTROLLER_CONFIG_WRITE_OR_SEATS_CHANGED/);
  const bypass=clone(next);bypass.maxHeavyJobs=2;
  assert.throws(()=>validateControllerConfigTransition(previous,bypass),
    /CONTROLLER_CONFIG_PROTECTED_POLICY_CHANGED/);
  const mutateExisting=clone(next);mutateExisting.operations['core-status'].timeoutSeconds=90;
  assert.throws(()=>validateControllerConfigTransition(previous,mutateExisting),
    /CONTROLLER_EXISTING_OPERATION_CHANGED/);
});

test('common signed heavy purpose accepts multiple feature names without changing shared safety policy',()=>{
 const previous={seats:6,mutationsEnabled:false,maxHeavyJobs:1,minimumFreeMiBForHeavy:1536,
  operations:{'core-status':{grade:'A',resource:'light',timeoutSeconds:60}}};
 const next=clone(previous);
 for(const name of ['theme-history-readonly','market-snapshot-audit','employment-r6-candidate-stage-readonly'])
  next.operations[name]={grade:'A',resource:'heavy',timeoutSeconds:240,minimumFreeMiB:1536};
 const profile=controllerAdmissionForPurpose('pc-controller-heavy-readonly');
 assert.equal(validateControllerConfigTransition(previous,next,profile),true);
 for(const patch of [{grade:'B'},{timeoutSeconds:241},{minimumFreeMiB:1024},{command:'shell'}]){
  const bad=clone(next);Object.assign(bad.operations['theme-history-readonly'],patch);
  assert.throws(()=>validateControllerConfigTransition(previous,bad,profile),/CONTROLLER_NEW_OPERATION_NOT_READONLY_A/);
 }
 const bad=clone(next);bad.maxHeavyJobs=2;
 assert.throws(()=>validateControllerConfigTransition(previous,bad,profile),/CONTROLLER_CONFIG_PROTECTED_POLICY_CHANGED/);
});
test('common heavy purpose requires its exact B scope and raw manifest pin',()=>{
 const f=fixture();f.manifest.purpose='pc-controller-heavy-readonly';
 f.manifest.approval.scope='PC_CONTROL_HEAVY_READONLY_UPDATE';repin(f);
 assert.equal(admitted(f).manifest.purpose,'pc-controller-heavy-readonly');
 f.manifest.approval.scope='PC_CONTROL_CONTROLLER_UPDATE';repin(f);
 assert.throws(()=>admitted(f),/UPDATE_EXECUTION_SPEC_INVALID/);
});

test('moderate readonly is a distinct B approval scope, not a generic resource bypass',()=>{
 const f=fixture();f.manifest.purpose='pc-controller-moderate-readonly';
 f.manifest.approval.scope='PC_CONTROL_MODERATE_READONLY_UPDATE';repin(f);
 assert.equal(admitted(f).manifest.purpose,'pc-controller-moderate-readonly');
 const wrong=fixture();wrong.manifest.purpose='pc-controller-moderate-readonly';
 wrong.manifest.approval.scope='PC_CONTROL_HEAVY_READONLY_UPDATE';repin(wrong);
 assert.throws(()=>admitted(wrong),/UPDATE_EXECUTION_SPEC_INVALID/);
 const post=fixture();post.manifest.postOperation='source-audit';repin(post);
 assert.equal(admitted(post).manifest.postOperation,'source-audit');
});



test('postcheck recovery retains approved Writer config CAS while all other protection remains fixed',()=>{
 const historic={files:{'config.json':'a'.repeat(64),'quota-runner.cmd':'b'.repeat(64),
  'run-local.cmd':'c'.repeat(64)},tasks:{'ZGMINI-PC-Local-Core':'core',
  'ZGMINI-PC-Local-Korea':'korea','ZGMINI-PC-Iran-Progress-R13':'retired'}};
 const current=clone(historic);
 current.files['config.json']='d'.repeat(64);
 const preserved=selectPreservedRecoveryProtection(historic,current,
  {approvedCurrentWriterConfigSha256:'d'.repeat(64)});
 assert.equal(preserved.allowed,true);
 assert.equal(preserved.code,'RECOVERY_CURRENT_WRITER_CONFIG_PRESERVED');
 assert.equal(preserved.preservedWriterConfig,true);
 assert.deepEqual(preserved.baseline,current);
 assert.equal(historic.files['config.json'],'a'.repeat(64));
 for(const pin of [null,'e'.repeat(64),'d'.repeat(63),'INVALID']){
  assert.equal(selectPreservedRecoveryProtection(historic,current,
   {approvedCurrentWriterConfigSha256:pin}).allowed,false);
 }
 const taskDrift=clone(current);taskDrift.tasks['ZGMINI-PC-Local-Core']='modified';
 assert.equal(selectPreservedRecoveryProtection(historic,taskDrift,
  {approvedCurrentWriterConfigSha256:'d'.repeat(64)}).code,
  'RECOVERY_OTHER_PROTECTED_STATE_DRIFT');
 const unrelated=clone(current);unrelated.files['quota-runner.cmd']='x'.repeat(64);
 assert.equal(selectPreservedRecoveryProtection(historic,unrelated,
  {approvedCurrentWriterConfigSha256:'d'.repeat(64)}).allowed,false);
 const missing=clone(current);delete missing.files['config.json'];
 assert.equal(selectPreservedRecoveryProtection(historic,missing,
  {approvedCurrentWriterConfigSha256:'d'.repeat(64)}).allowed,false);
 assert.equal(selectPreservedRecoveryProtection(historic,current,
  {approvedCurrentWriterConfigSha256:'d'.repeat(64)}).baseline,current);
 const unchanged=selectPreservedRecoveryProtection(historic,clone(historic));
 assert.equal(unchanged.allowed,true);
 assert.equal(unchanged.preservedWriterConfig,false);
 // A pinned recovery must not silently bypass its approved CAS when a Writer
 // configuration changes back to the historic value.
 assert.equal(selectPreservedRecoveryProtection(historic,clone(historic),
  {approvedCurrentWriterConfigSha256:'d'.repeat(64)}).code,
  'RECOVERY_WRITER_CONFIG_CAS_NOT_VERIFIED');
 assert.equal(selectPreservedRecoveryProtection(historic,clone(historic),
  {approvedCurrentWriterConfigSha256:'a'.repeat(64)}).allowed,true);
 assert.equal(selectPreservedRecoveryProtection({files:null,tasks:{}},current).allowed,false);
});

test('independent recovery protection CAS stays strict at pre-pause and pre-switch',()=>{
 const pinned={files:{'config.json':'a'.repeat(64),'run-local.cmd':'b'.repeat(64)},
  tasks:{'ZGMINI-PC-Local-Core':'c'.repeat(64),'ZGMINI-PC-Local-Korea':'d'.repeat(64)}};
 const exact=clone(pinned);
 assert.equal(recoveryProtectedSnapshotStillPinned(pinned,exact),true);
 assert.equal(recoveryProtectedSnapshotStillPinned(pinned,{...pinned,
  files:{...pinned.files,'config.json':'e'.repeat(64)}}),false);
 assert.equal(recoveryProtectedSnapshotStillPinned(pinned,{...pinned,
  tasks:{...pinned.tasks,'ZGMINI-PC-Local-Korea':'e'.repeat(64)}}),false);
 assert.equal(recoveryProtectedSnapshotStillPinned(pinned,{...pinned,
  files:{...pinned.files,unexpected:'e'.repeat(64)}}),false);
 for(const bad of [null,undefined,[],{}, {files:null,tasks:{}},
   {files:{},tasks:null}]){
  assert.equal(recoveryProtectedSnapshotStillPinned(pinned,bad),false);
  assert.equal(recoveryProtectedSnapshotStillPinned(bad,pinned),false);
 }
 // A successful snapshot comparison cannot mutate the frozen original.
 assert.deepEqual(exact,pinned);
});

test('#3409 maintainer handoff V2 pins only existing-approved three-file delta',async()=>{
 const {requireHandoffApproval,approvedRuntimeChanges,handoffFilePlan,nextRuntimeFiles}=
  await import('../tools/handoff-maintenance.mjs');
 const target='9a0378ffb96aa9f1403f74c189d3c39b30e4604e';
 const before='e34a20062e3ef3b77c78af0b4881c15609b36eb1';
 const root='../approvals/maintenance-handoffs/';
 const read=name=>JSON.parse(fs.readFileSync(new URL(root+name+'.json',import.meta.url),'utf8'));
 const old=read(before),next=read(target);
 assert.equal(old.targetSha,before);
 assert.equal(next.schema,'ZGMINI_MAINTENANCE_HANDOFF_V2');
 assert.equal(next.transition,'SEVEN_TO_SEVEN');
 assert.equal(next.installedSha,before);
 assert.equal(next.targetSha,target);
 assert.equal(next.approved,true);
 assert.equal(next.scope,'COOPERATIVE_OR_STOPPED_RECEIVER_IN_PLACE');
 assert.equal(next.checks.windowsHandoffExecuted,false);
 assert.equal(requireHandoffApproval(next,target,before),'SEVEN_TO_SEVEN');
 assert.deepEqual(Object.keys(next.files),Object.keys(old.files));
 for(const hash of Object.values(next.files))assert.match(hash,/^[a-f0-9]{64}$/);
 const changed=['tools/maintenance-contract.mjs','tools/maintenance-agent.mjs','tools/update.mjs'];
 const installedRuntime=Object.fromEntries(nextRuntimeFiles.map(path=>[path,old.files[path]]));
 assert.equal(Object.keys(installedRuntime).length,7);
 assert.deepEqual(approvedRuntimeChanges('SEVEN_TO_SEVEN',installedRuntime,next.files),changed);
 assert.deepEqual(handoffFilePlan('SEVEN_TO_SEVEN',installedRuntime,next.files).writes,changed);
 assert.deepEqual(next.runtimeChangedFiles,changed);
 assert.throws(()=>requireHandoffApproval(next,target,'a'.repeat(40)),/HANDOFF_EXECUTION_SPEC_INVALID/);
 assert.equal(requireHandoffApproval({...next,approved:false},target,before),'SEVEN_TO_SEVEN');
 assert.throws(()=>requireHandoffApproval(next,before,before),/HANDOFF_EXECUTION_SPEC_INVALID/);
});

test('independent handoff installs fixed CI workload pin only when explicitly approved',async()=>{
 const {approvedHandoffCiPolicy}=await import('../tools/handoff-maintenance.mjs');
 const before={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',
  sourceSha:'a'.repeat(40),startupSha256:'d'.repeat(64),
  files:Object.fromEntries(['a','b','c','d','e','f','g'].map(x=>['tools/'+x+'.mjs','e'.repeat(64)]))};
 const next={...before,sourceSha:'b'.repeat(40)};
 const policy={schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V1',enabled:true,workflowId:42,
  workflowBlobSha:'c'.repeat(40),workflowPath:'.github/workflows/ci-approval-controller-b.yml'};
 const approval={schema:'ZGMINI_MAINTENANCE_HANDOFF_V2',transition:'SEVEN_TO_SEVEN',
  installedSha:before.sourceSha,targetSha:next.sourceSha,approved:true,ciControllerBPolicy:policy};
 // Without an explicit policy field, an ordinary handoff cannot enable CI.
 const ordinary=structuredClone(approval);delete ordinary.ciControllerBPolicy;
 assert.equal(approvedHandoffCiPolicy(before,ordinary,next),undefined);
 const selected=approvedHandoffCiPolicy(before,approval,next);
 assert.deepEqual(selected,policy);
 assert.notEqual(selected,policy);
 for(const edit of [
  x=>x.approved=false,
  x=>x.installedSha='f'.repeat(40),
  x=>x.targetSha='f'.repeat(40),
  x=>x.transition='SIX_TO_SEVEN',
  x=>x.ciControllerBPolicy.workflowBlobSha='invalid',
  x=>x.ciControllerBPolicy.enabled=false
 ]){
  const bad=structuredClone(approval);edit(bad);
  assert.throws(()=>approvedHandoffCiPolicy(before,bad,next),/HANDOFF_CI_POLICY_/);
 }
 // A future approved handoff must preserve already installed policy unless
 // its own exact approved manifest explicitly changes that policy field.
 assert.deepEqual(approvedHandoffCiPolicy({...before,ciControllerBPolicy:policy},ordinary,next),policy);
});

test('optional CI policy approval is prevalidated before receiver stop or any file replacement',()=>{
 const source=fs.readFileSync(new URL('../tools/handoff-maintenance.mjs',import.meta.url),'utf8');
 const begin=source.indexOf('export async function main(');
 assert.ok(begin>=0);
 const body=source.slice(begin);
 const gate=body.indexOf('const approvedCiPolicy=approvedHandoffCiPolicy(');
 const stop=body.indexOf("fs.writeFileSync(root+'/STOP_REQUEST.json'");
 const backup=body.indexOf('fs.mkdirSync(backup,{recursive:true})');
 const replaced=body.indexOf('for(const rel of filePlan.writes)');
 const manifest=body.indexOf("fs.writeFileSync(root+'/MAINTENANCE_INSTALL.json'");
 assert.ok(gate>=0&&stop>=0&&backup>=0&&replaced>=0&&manifest>=0);
 assert.ok(gate<stop&&gate<backup&&gate<replaced&&gate<manifest);
 assert.equal(body.slice(replaced,manifest).includes('approvedHandoffCiPolicy('),false);
});


// S6 independent phase evidence is descriptive only: never an authority token
// to stop a Supervisor/Runner, disable intake, or release someone else's lease.
const S6_NOW=Date.parse('2026-11-26T12:05:00.000Z');
const s6Baseline=()=>({
 requestId:'pc-s6-11111111-2222-4333-8444-555555555555',
 controllerSha:'a'.repeat(40),approvalManifestSha256:'b'.repeat(64),
 protectedSha256:'c'.repeat(64),oldSupervisorPid:31001,
 oldSupervisorNonce:'11111111-2222-4333-8444-555555555555',
 watchdogPid:31002,standbyPids:[31003,31004]
});
const s6Snapshot=()=>({
 requestId:s6Baseline().requestId,controllerSha:s6Baseline().controllerSha,
 protectedSha256:s6Baseline().protectedSha256,
 independentOperatorAttested:true,exactApprovalBytesAttested:true,
 observedAtUtc:new Date(S6_NOW-1000).toISOString(),
 watchdogPid:31002,oldSupervisorNonce:s6Baseline().oldSupervisorNonce,
 oldOwnerIdentityMatched:true,
 relatedLeasesAbsent:true,pendingWorkCount:0,
 workflowState:'active',maintenanceLeaseHeld:false,
 watchdogPaused:false,controllerDraining:false,
 oldSupervisorAlive:true,activeSupervisorPid:31001,
 heartbeatFresh:true,standbyReadyCount:2,standbyOwnersUnique:true,
 runnerSeats:Array.from({length:6},(_,i)=>({
  seat:i+1,name:'zgmini-pc-0'+(i+1),status:'online',busy:false
 }))
});
const s6=(phase,observed=s6Snapshot(),baseline=s6Baseline())=>
 assessS6ControllerTransition({phase,observed,baseline,now:S6_NOW});
const s6Stopped=()=>({
 ...s6Snapshot(),oldSupervisorAlive:false,oldSixChildrenStopped:true,
 runnerExecutableProof:'NO_CONTROLLER_RUNNER_PROCESS',
 workflowState:'disabled_manually',maintenanceLeaseHeld:true,
 watchdogPaused:true
});

test('S6 independent phase evidence is never an executable approval',()=>{
 const result=s6('PRE_DRAIN');
 assert.equal(result.status,'OBSERVED');
 assert.equal(result.code,'S6_PRE_DRAIN_OBSERVED_NO_EFFECT');
 assert.equal(result.authorizesMutation,false);
 assert.equal(result.promotionApproved,false);
 assert.equal(result.failoverTested,false);
 assert.ok(Object.isFrozen(result));
 assert.doesNotMatch(assessS6ControllerTransition.toString(),
  /taskkill|spawnSync|execFileSync|writeFileSync|rmSync|renameSync/);
});

test('S6 phase evidence refuses malformed provenance, missing independent attestation and stale time',()=>{
 const good=s6Baseline();
 assert.equal(s6('UNKNOWN').code,'S6_BASELINE_INVALID');
 assert.equal(s6('PRE_DRAIN',s6Snapshot(),{...good,watchdogPid:31001}).code,
  'S6_BASELINE_INVALID');
 assert.equal(s6('PRE_DRAIN',s6Snapshot(),{...good,approvalManifestSha256:'bad'}).code,
  'S6_BASELINE_INVALID');
 const snap=s6Snapshot();
 for(const key of ['independentOperatorAttested','exactApprovalBytesAttested']){
  assert.equal(s6('PRE_DRAIN',{...snap,[key]:false}).code,
   'S6_OPERATOR_OR_APPROVAL_UNVERIFIED');
 }
 assert.equal(s6('PRE_DRAIN',{...snap,observedAtUtc:new Date(S6_NOW-45000).toISOString()}).code,
  'S6_OBSERVATION_STALE_OR_UNKNOWN');
 assert.equal(s6('PRE_DRAIN',{...snap,observedAtUtc:new Date(S6_NOW+1000).toISOString()}).code,
  'S6_OBSERVATION_STALE_OR_UNKNOWN');
 for(const patch of [
  {requestId:'pc-s6-other'},{controllerSha:'d'.repeat(40)},
  {protectedSha256:'d'.repeat(64)},{oldOwnerIdentityMatched:false},
  {oldSupervisorNonce:'99999999-2222-4333-8444-555555555555'},
  {watchdogPid:31005}
 ])assert.equal(s6('PRE_DRAIN',{...snap,...patch}).code,
  'S6_IDENTITY_OR_PROTECTION_CHANGED');
});

test('S6 pre-drain is blocked on busy, missing or unverified six-seat state',()=>{
 const snap=s6Snapshot();
 assert.equal(s6('PRE_DRAIN',{...snap,workflowState:'disabled_manually'}).code,
  'S6_PRE_DRAIN_CONTROL_NOT_OPEN');
 assert.equal(s6('PRE_DRAIN',{...snap,maintenanceLeaseHeld:true}).code,
  'S6_PRE_DRAIN_CONTROL_NOT_OPEN');
 assert.equal(s6('PRE_DRAIN',{...snap,controllerDraining:true}).code,
  'S6_PRE_DRAIN_CONTROL_NOT_OPEN');
 assert.equal(s6('PRE_DRAIN',{...snap,oldSupervisorAlive:null}).code,
  'S6_PRE_DRAIN_RUNTIME_UNVERIFIED');
 assert.equal(s6('PRE_DRAIN',{...snap,standbyReadyCount:1}).code,
  'S6_PRE_DRAIN_RUNTIME_UNVERIFIED');
 for(const rows of [
  snap.runnerSeats.slice(0,5),
  snap.runnerSeats.map((r,i)=>i===0?{...r,busy:true}:r),
  snap.runnerSeats.map((r,i)=>i===0?{...r,name:'other-runner'}:r),
  snap.runnerSeats.map((r,i)=>i===0?{...r,seat:2}:r),
  snap.runnerSeats.map((r,i)=>i===0?{...r,status:'offline'}:r)
 ])assert.equal(s6('PRE_DRAIN',{...snap,runnerSeats:rows}).code,
  'S6_SIX_RUNNERS_NOT_IDLE_VERIFIED');
 assert.equal(s6('PRE_DRAIN',{...snap,relatedLeasesAbsent:false}).code,
  'S6_RELATED_WORK_OR_LEASE_UNVERIFIED');
 assert.equal(s6('PRE_DRAIN',{...snap,pendingWorkCount:1}).code,
  'S6_RELATED_WORK_OR_LEASE_UNVERIFIED');
});

test('S6 stopped under maintenance lease cannot be counted as Watchdog promotion',()=>{
 const snap=s6Stopped();
 const r=s6('STOPPED_HELD',snap);
 assert.equal(r.status,'OBSERVED');
 assert.equal(r.code,'S6_STOPPED_HELD_WATCHDOG_PAUSED');
 assert.equal(r.authorizesMutation,false);
 assert.equal(r.failoverTested,false);
 assert.equal(s6('WATCHDOG_RELEASED',snap).code,
  'S6_WATCHDOG_RELEASE_BOUNDARY_NOT_CLEAR');
 assert.equal(s6('STOPPED_HELD',{...snap,maintenanceLeaseHeld:false}).code,
  'S6_HELD_STOP_BOUNDARY_NOT_ATTESTED');
 assert.equal(s6('STOPPED_HELD',{...snap,watchdogPaused:false}).code,
  'S6_HELD_STOP_BOUNDARY_NOT_ATTESTED');
 assert.equal(s6('STOPPED_HELD',{...snap,watchdogPaused:null}).status,
  'BLOCKED');
});

test('S6 release is blocked by live old Runner, unknown WMI or shared pause',()=>{
 const stopped=s6Stopped();
 const ready={...stopped,maintenanceLeaseHeld:false,workflowState:'active',
  watchdogPaused:false};
 assert.equal(s6('WATCHDOG_RELEASED',ready).code,
  'S6_WATCHDOG_RECOVERY_ELIGIBILITY_OBSERVED');
 for(const patch of [
  {oldSupervisorAlive:true},{oldSixChildrenStopped:false},
  {runnerExecutableProof:'UNVERIFIED'},
  {runnerExecutableProof:'ACTIVE_RUNNER_PROCESS'}
 ])assert.equal(s6('WATCHDOG_RELEASED',{...ready,...patch}).code,
  'S6_OLD_TREE_OR_WMI_NOT_CLEARED');
 for(const patch of [
  {maintenanceLeaseHeld:true},{watchdogPaused:true},
  {controllerDraining:true},{workflowState:'disabled_manually'}
 ])assert.equal(s6('WATCHDOG_RELEASED',{...ready,...patch}).code,
  'S6_WATCHDOG_RELEASE_BOUNDARY_NOT_CLEAR');
});

test('S6 promoted readback needs unique new owner, fencing, preserved ledger and six online seats',()=>{
 const good={...s6Snapshot(),oldSupervisorAlive:false,
  activeSupervisorPid:31003,activeOwnerNonceChanged:true,
  newOwnerNonce:'77777777-2222-4333-8444-555555555555',
  watchdogStatusHealthy:true,previousOwnerFenced:true,
  existingRequestLedgerPreserved:true,standbyReadyCount:1};
 const observed=s6('PROMOTED',good);
 assert.equal(observed.code,'S6_PROMOTION_READBACK_OBSERVED_NOT_PROVEN');
 assert.equal(observed.status,'OBSERVED');
 assert.equal(observed.failoverTested,false); // real independent receipt still required
 for(const patch of [
  {activeSupervisorPid:31001},{activeSupervisorPid:null},
  {activeSupervisorPid:31009},{newOwnerNonce:null},
  {newOwnerNonce:s6Baseline().oldSupervisorNonce},
  {activeOwnerNonceChanged:false},{heartbeatFresh:false},
  {watchdogStatusHealthy:false},{standbyReadyCount:0},
  {previousOwnerFenced:false},{existingRequestLedgerPreserved:false}
 ])assert.equal(s6('PROMOTED',{...good,...patch}).code,
  'S6_PROMOTION_OR_LEDGER_UNVERIFIED');
 assert.equal(s6('PROMOTED',{...good,runnerSeats:good.runnerSeats.slice(1)}).code,
  'S6_PROMOTED_SIX_RUNNERS_NOT_VERIFIED');
 assert.equal(s6('PROMOTED',{...good,workflowState:'disabled_manually'}).code,
  'S6_PROMOTED_CONTROL_NOT_OPEN');
 // Valid newly accepted A work must not turn a successfully recovered runtime
 // into a false failure just because a seat became busy after intake resumed.
 const busy={...good,relatedLeasesAbsent:false,pendingWorkCount:1,
  runnerSeats:good.runnerSeats.map((x,i)=>i===2?{...x,busy:true}:x)};
 assert.equal(s6('PROMOTED',busy).status,'OBSERVED');
});


const s6Approved=()=>{
 const manifest={
  schema:S6_ONCE_MANIFEST_SCHEMA,operation:S6_ONCE_OPERATION,
  requestId:'pc-s6-01234567-89ab-4cde-8f01-123456789abc',
  installedControllerSha:'1'.repeat(40),
  installedMaintainerSha:'2'.repeat(40),
  watchdogSourceSha256:'3'.repeat(64),
  protectedSha256:'4'.repeat(64),
  ownerSha256:'5'.repeat(64),
  watchdogPid:23001,standbyPids:[23002,23003],
  approval:{
   approved:true,grade:'B',
   ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/3871',
   scope:'EXACT_ONE_SUPERVISOR_TREE_STOP_WITH_WATCHDOG_AUTO_PROMOTION'
  },
  effect:{
   mode:'SINGLE_S6_FAILOVER',
   stop:'OLD_OWNED_SUPERVISOR_TREE_ONLY',
   promotion:'EXISTING_WATCHDOG_ONE_READY_STANDBY',
   independentMaintainer:true,noArbitraryCommands:true,
   noAutomaticRetry:true,noForcedRollback:true,
   preserveWorkersAndLedger:true,preserveProtectedSourceAndDb:true,
   postcheck:'EXISTING_A_JOB_WITH_READBACK'
  }
 };
 const bytes=Buffer.from(JSON.stringify(manifest)+'\n');
 const request={
  schema:MAINTENANCE_ISSUE_SCHEMA,requestId:manifest.requestId,
  chatId:'chat-controller-s6-once-20261126',
  operation:S6_ONCE_OPERATION,controlRepository:CONTROL_REPOSITORY,
  targetControllerSha:manifest.installedControllerSha,
  approvalManifestSha256:digest(bytes)
 };
 const live={
  installedControllerSha:manifest.installedControllerSha,
  installedMaintainerSha:manifest.installedMaintainerSha,
  watchdogSourceSha256:manifest.watchdogSourceSha256,
  protectedSha256:manifest.protectedSha256,
  ownerSha256:manifest.ownerSha256,
  watchdogPid:manifest.watchdogPid,standbyPids:[...manifest.standbyPids]
 };
 const ctx={actor:CONTROL_ACTOR,controlRepository:CONTROL_REPOSITORY,live};
 return {manifest,bytes,request,ctx};
};
const repinS6=f=>({...f,bytes:Buffer.from(JSON.stringify(f.manifest)+'\n'),
 request:{...f.request,approvalManifestSha256:digest(Buffer.from(JSON.stringify(f.manifest)+'\n'))}});
test('S6 B uses a separate exact owner Issue and never inherits Controller-update or bot authorization',()=>{
 const f=s6Approved();
 assert.equal(S6_ONCE_ISSUE_TITLE,'pc-controller-s6-once');
 assert.equal(validateS6OnceIssueEnvelope(f.request,{actor:CONTROL_ACTOR}).requestId,
  f.request.requestId);
 assert.equal(validateS6OnceBManifest(f.request,f.bytes,f.ctx).authorization,false);
 assert.equal(validateS6OnceBManifest(f.request,f.bytes,f.ctx).operationalEffectExecuted,false);
 for(const change of [
  {operation:'controller-update'},
  {operation:'runner-smoke'},
  {requestId:'pc-s6-not-uuid'},
  {extra:'arbitrary'}
 ]){
  assert.throws(()=>validateS6OnceIssueEnvelope({...f.request,...change},
   {actor:CONTROL_ACTOR}),/S6_ONCE_/);
 }
 const mismatched={...f.request,targetControllerSha:'c'.repeat(40)};
 assert.throws(()=>validateS6OnceBManifest(mismatched,f.bytes,f.ctx),
  /S6_ONCE_MANIFEST_PREIMAGE_INVALID/);
 assert.throws(()=>validateS6OnceIssueEnvelope(f.request,{actor:'github-actions[bot]'}),
  /S6_ONCE_ACTOR_OR_REPOSITORY_DENIED/);
 assert.throws(()=>validateS6OnceBManifest(f.request,f.bytes,{...f.ctx,actor:'github-actions[bot]'}),
  /S6_ONCE_ACTOR_OR_REPOSITORY_DENIED/);
});
test('S6 B requires exact manifest raw SHA and new B effect; never treats source PR as actual approval',()=>{
 const f=s6Approved();
 const denied=[
  x=>{x.approval.approved=false;},
  x=>{x.approval.grade='A';},
  x=>{x.approval.scope='WATCHDOG_GUARDIAN_ONE_PID_ACTIVATE';},
  x=>{x.approval.ref='https://example.com/pr/1';},
  x=>{x.effect.stop='ANY_PROCESS';},
  x=>{x.effect.noAutomaticRetry=false;},
  x=>{x.effect.postcheck='SKIP';},
  x=>{x.effect.extra=true;},
  x=>{x.operation='controller-update';},
  x=>{x.sourcePath='C:/temp/execute.cmd';}
 ];
 for(const edit of denied){
  const g=s6Approved();edit(g.manifest);
  const pinned=repinS6(g);
  assert.throws(()=>validateS6OnceBManifest(pinned.request,pinned.bytes,pinned.ctx),
   /S6_ONCE_/);
 }
 assert.throws(()=>validateS6OnceBManifest(f.request,Buffer.concat([f.bytes,Buffer.from(' ')]),f.ctx),
  /S6_ONCE_MANIFEST_BYTES_DRIFT/);
 assert.throws(()=>validateS6OnceBManifest(f.request,Buffer.from('not-json'),f.ctx),
  /S6_ONCE_MANIFEST_BYTES_DRIFT/);
});
test('S6 B compares every independent live origin CAS; no stale Watchdog, owner or standby',()=>{
 const f=s6Approved();
 for(const change of [
  {installedControllerSha:'f'.repeat(40)},
  {installedMaintainerSha:'f'.repeat(40)},
  {watchdogSourceSha256:'f'.repeat(64)},
  {protectedSha256:'f'.repeat(64)},
  {ownerSha256:'f'.repeat(64)},
  {watchdogPid:43201},
  {standbyPids:[23003,23002]},
  {standbyPids:[23002]},
  {standbyPids:null}
 ]){
  assert.throws(()=>validateS6OnceBManifest(f.request,f.bytes,
   {...f.ctx,live:{...f.ctx.live,...change}}),/S6_ONCE_LIVE_CAS_UNVERIFIED/);
 }
 for(const edit of [
  x=>{x.standbyPids=[23002,23002];},
  x=>{x.watchdogPid=23002;},
  x=>{x.watchdogSourceSha256='unverified';},
  x=>{x.ownerSha256='';}
 ]){
  const g=s6Approved();edit(g.manifest);
  const pinned=repinS6(g);
  assert.throws(()=>validateS6OnceBManifest(pinned.request,pinned.bytes,pinned.ctx),
   /S6_ONCE_MANIFEST_PREIMAGE_INVALID/);
 }
});


test('CI-native B policy attestation requires an Owner-pinned selective Controller B manifest',()=>{
 const f=fixture();
 f.manifest.purpose='pc-controller-maintenance';
 f.manifest.approval.scope='PC_CONTROL_CONTROLLER_UPDATE';
 f.manifest.controllerOnlyInstall=true;
 f.manifest.selectiveSource={schema:'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',
  branch:'codex/ci-native-approved-20261127',mainSha:POST,
  customPaths:['controller/operations.mjs']};
 f.manifest.ciNativeApproval={schema:'ZGMINI_CI_NATIVE_B_POLICY_APPROVAL_V1',
  effect:'A_READONLY',nativePolicySha256:HASH_C};
 repin(f);
 const pair=admitted(f);
 assert.equal(pair.manifest.ciNativeApproval.nativePolicySha256,HASH_C);
 assert.equal(requestFingerprint(pair).length,64);
 for(const mutate of [
  m=>{m.ciNativeApproval.effect='C_ADMIN'},
  m=>{m.ciNativeApproval.nativePolicySha256='wrong'},
  m=>{m.ciNativeApproval.extra='self granted'},
  m=>{delete m.controllerOnlyInstall},
  m=>{delete m.selectiveSource},
  m=>{m.purpose='pc-controller-heavy-readonly';m.approval.scope='PC_CONTROL_HEAVY_READONLY_UPDATE'}
 ]){
  const test=clone(f);
  mutate(test.manifest);repin(test);
  assert.throws(()=>admitted(test));
 }
 const bot=clone(f);bot.context.actor='github-actions[bot]';
 bot.context.allowedActors=['github-actions[bot]'];
 assert.throws(()=>admitted(bot));
 const noNative=clone(f);delete noNative.manifest.ciNativeApproval;repin(noNative);
 assert.equal(admitted(noNative).manifest.ciNativeApproval,undefined);
});

test('ordinary B manifests accept immutable source provenance without a human approval PR',()=>{const f=fixture();f.manifest.approval.ref='https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/'+NEXT;repin(f);assert.equal(admitted(f).manifest.targetSha,NEXT);const drift={...f.issue,approvalManifestSha256:'0'.repeat(64)};assert.throws(()=>validateUpdateRequest(drift,f.bytes,f.context),/UPDATE_MANIFEST_PIN_MISMATCH/);assert.throws(()=>validateUpdateRequest(f.issue,f.bytes,{...f.context,actor:'foreign-user'}));});

test('retirement transition permits only the exact historical Alpaca removal and no reintroduction',()=>{
 const previous={seats:6,mutationsEnabled:false,maxHeavyJobs:1,operations:{
  'core-status':{grade:'A',timeoutSeconds:60,resource:'light'},
  'alpaca-quota-readonly':{grade:'A',timeoutSeconds:60,resource:'light'}}};
 const next=clone(previous);delete next.operations['alpaca-quota-readonly'];
 assert.equal(validateControllerConfigTransition(previous,next),true);
 assert.equal(validateControllerConfigTransition(next,next),true);
 assert.throws(()=>validateControllerConfigTransition(next,previous),/CONTROLLER_RETIRED_OPERATION_REINTRODUCED/);
 const wrong=clone(previous);wrong.operations['alpaca-quota-readonly'].timeoutSeconds=90;
 assert.throws(()=>validateControllerConfigTransition(wrong,next),/CONTROLLER_RETIRED_OPERATION_TRANSITION_INVALID/);
 for(const mutate of [
  x=>delete x.operations['core-status'],
  x=>x.operations['core-status'].timeoutSeconds=90,
  x=>x.operations['core-status'].grade='B'
 ]){
  const bad=clone(next);mutate(bad);
  assert.throws(()=>validateControllerConfigTransition(previous,bad),/CONTROLLER_EXISTING_OPERATION_CHANGED/);
 }
 const additional=clone(next);additional.operations['new-readonly']={grade:'A',timeoutSeconds:60,resource:'light'};
 assert.throws(()=>validateControllerConfigTransition(previous,additional),/CONTROLLER_RETIRED_OPERATION_TRANSITION_INVALID/);
 const protectedChange=clone(next);protectedChange.mutationsEnabled=true;
 assert.throws(()=>validateControllerConfigTransition(previous,protectedChange),/CONTROLLER_CONFIG_WRITE_OR_SEATS_CHANGED/);
});

test('Watchdog refresh envelope pins exact manifest bytes and authenticated issue identity',async()=>{
 const {validateWatchdogRefreshRequest:validate,WATCHDOG_REFRESH_ISSUE_TITLE:title}=await import('../tools/maintenance-contract.mjs');
 const {createHash}=await import('node:crypto');
 const requestId='12345678-1234-4123-8123-123456789abc',sourceSha='a'.repeat(40),runnerName='zgmini-pc-04';
 const manifest={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',mode:'REFRESH_19_TO_19_CAS',scope:'OPERATOR_WATCHDOG_ABC_WITH_ONE_GUARDIAN_ROTATION',requestId,sourceSha,expectedRunnerName:runnerName};
 const bytes=Buffer.from(JSON.stringify(manifest));
 const request={schema:'ZGMINI_INDEPENDENT_CAS_REMOTE_REFRESH_V1',operation:'current-bundle-refresh',requestId,sourceSha,runnerName,manifestSha256:createHash('sha256').update(bytes).digest('hex')};
 const issue={number:42,title,state:'open',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-maintenance'},{name:'pc-independent'}],body:JSON.stringify(request)};
 assert.equal(validate(issue,bytes).executionAuthorized,false);
 const admitted=validate(issue,bytes);
 assert.equal(admitted.requestId,requestId);
 const {validateRemoteRefreshBinding}=await import('../tools/independent-cas-remote-refresh-contract.mjs');
 const h='b'.repeat(64);
 const approval={...manifest,preimageManifestSha256:h,preimageSourceSha256:h,
  preimageBundleManifestSha256:h,receiptPathAclSha256:h};
 const approvalBytes=Buffer.from(JSON.stringify(approval));
 const boundRequest={...request,manifestSha256:createHash('sha256').update(approvalBytes).digest('hex')};
 const bound=validate({...issue,body:JSON.stringify(boundRequest)},approvalBytes);
 assert.deepEqual(bound.installerRequest,{schema:request.schema,operation:request.operation,requestId,sourceSha,runnerName});
 assert.equal(Object.isFrozen(bound.installerRequest),true);
 assert.equal(bound.manifestSha256,boundRequest.manifestSha256);
 assert.equal(bound.executionAuthorized,false);
 assert.deepEqual(validateRemoteRefreshBinding({request:bound.installerRequest,approval,runnerName,sourceSha}),{requestId,sourceSha,runnerName});
 assert.equal(validateRemoteRefreshBinding({request:boundRequest,approval,runnerName,sourceSha}),null);
 assert.equal(validateRemoteRefreshBinding({request:bound.installerRequest,approval,runnerName:'zgmini-pc-05',sourceSha}),null);
 assert.equal(validateRemoteRefreshBinding({request:bound.installerRequest,approval,runnerName,sourceSha:'c'.repeat(40)}),null);
 assert.throws(()=>validate({...issue,body:JSON.stringify(boundRequest)},bytes),/WATCHDOG_REFRESH_REQUEST_BINDING_INVALID/);
 for(const bad of [{...issue,user:{...issue.user,id:1}},{...issue,state:'closed'},{...issue,title:'pc-controller-update'},{...issue,labels:[{name:'pc-maintenance'}]},{...issue,body:JSON.stringify({...request,command:'anything'})},{...issue,body:JSON.stringify({...request,sourceSha:'b'.repeat(40)})}]){
  assert.throws(()=>validate(bad,bytes),/WATCHDOG_REFRESH_REQUEST_BINDING_INVALID/);
 }
 assert.throws(()=>validate(issue,Buffer.concat([bytes,Buffer.from(' ')])),/WATCHDOG_REFRESH_REQUEST_BINDING_INVALID/);
});

 test('#8656 light readonly verifier admission accepts 90 seconds and rejects original 300 seconds',()=>{
  const previous=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
  const name='core-native-8653-effect-readonly';
  delete previous.operations[name];
  const next=clone(previous);
  next.operations[name]={grade:'A',timeoutSeconds:90,resource:'light'};
  const admission=controllerAdmissionForPurpose('pc-controller-maintenance');
  assert.equal(validateControllerConfigTransition(previous,next,admission),true);
  const invalid=clone(next);invalid.operations[name].timeoutSeconds=300;
  assert.throws(()=>validateControllerConfigTransition(previous,invalid,admission),/CONTROLLER_NEW_OPERATION_NOT_READONLY_A/);
  const changed=clone(next);changed.mutationsEnabled=true;
  assert.throws(()=>validateControllerConfigTransition(previous,changed,admission),/CONTROLLER_CONFIG_WRITE_OR_SEATS_CHANGED/);
 });

test('#2782 minimal overlay raw candidate approval material',async()=>{
 const {execFileSync}=await import('node:child_process');
 const installedSha='ce5f9105593c0aa723d6d7b8dd9f9283193d8b01',targetSha='89c3ffa63d14f299b14f2dc8ea1d02d92d427ac3',mainSha='a48fbce64edd501d82b9006868e3f9d3b9954488',branch='codex/2782-engine-minimal-overlay-20270101';
 const git=(args)=>execFileSync('git',args,{maxBuffer:16*1024*1024});
 git(['fetch','--no-tags','origin','refs/heads/'+branch]);
 assert.equal(git(['rev-parse','FETCH_HEAD']).toString().trim(),targetSha);
 assert.equal(git(['rev-list','--parents','-n','1',targetSha]).toString().trim(),targetSha+' '+installedSha);
 const paths=['controller/engine.mjs','controller/operations.mjs'],customPaths=['controller/operations.mjs'];
 assert.deepEqual(git(['diff','--name-only',installedSha,targetSha]).toString().trim().split('\n').sort(),paths);
 const read=(sha,path)=>git(['show',sha+':'+path]);
 assert.deepEqual(read(targetSha,paths[0]),read(mainSha,paths[0]));
 const before=read(installedSha,paths[1]).toString('utf8');
 const old="const {deliverFixed2782Evidence}=await import('./native-2782-private-delivery.mjs');\n   return await deliverFixed2782Evidence();";
 const replacement="const {collectFixed2782Evidence}=await import('./native-2782-evidence-readonly.mjs');\n   collectFixed2782Evidence();\n   return {status:'PASS',code:'NATIVE_2782_EVIDENCE_VERIFIED',releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};";
 assert.equal(before.split(old).length,2);
 assert.deepEqual(read(targetSha,paths[1]),Buffer.from(before.replace(old,replacement)));
 const allowFiles=paths.map(path=>({path,sha256:digest(read(targetSha,path))}));
 const ref='https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/'+mainSha;
 const manifest={schema:'ZGMINI_PC_UPDATE_V1',installedSha,targetSha,allowFiles,purpose:'pc-controller-maintenance',approval:{grade:'B',scope:'PC_CONTROL_CONTROLLER_UPDATE',ref},checks:{status:'PASS',targetSha,manifestSha256:manifestFingerprint(allowFiles).sha256},backup:{strategy:'VERSIONED_SNAPSHOT',rollback:{kind:'RESTORE_INSTALLED_SHA',sha:installedSha}},postOperation:'core-status',postSourceBranch:'main',postSourceSha:'956fed4d3e3804f229c5a82374e6fdd582cc0ab5',controllerOnlyInstall:true,selectiveSource:{schema:'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',branch,mainSha,customPaths}};
 const pin={schema:'ZGMINI_CONTROLLER_SELECTIVE_PIN_V1',installedSha,targetSha,sourceMainSha:mainSha,targetBranch:branch,customPaths,allowFiles,approvalRef:ref};
 console.log('2782_APPROVAL_MATERIAL '+JSON.stringify({manifest,pin}));
});
