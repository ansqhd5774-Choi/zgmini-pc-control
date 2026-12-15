import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {
  MAINTENANCE_ISSUE_SCHEMA,UPDATE_SCHEMA,CONTROL_REPOSITORY,
  manifestFingerprint,validateUpdateRequest,validateControllerOnlyInstallDelta,
  validateControllerConfigTransition,controllerAdmissionForPurpose,
} from '../tools/maintenance-contract.mjs';

const sha256=x=>createHash('sha256').update(x).digest('hex');
const installedSha='11899a1a16ea77a6ecc7a579997814cde9ded76f';
const targetSha='db8924162d42adf6ee6aa27a04ce1719c8fe96c2';
const files=[
  {path:'config/operations.json',sha256:'adb51940324f8835d1b11e0769c3e1bed08713f5caee132aa5139276825a618d'},
  {path:'controller/operations.mjs',sha256:'39a80cd819268c40787bb2b6f964184774a2d9d3709d99a9c4d1e304d1bff6df'},
];
const makeManifest=(overrides={})=>({
  schema:UPDATE_SCHEMA,installedSha,targetSha,allowFiles:files,
  purpose:'pc-controller-heavy-readonly',controllerOnlyInstall:true,
  approval:{grade:'B',scope:'PC_CONTROL_HEAVY_READONLY_UPDATE',
    ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/552'},
  checks:{targetSha,status:'PASS',manifestSha256:manifestFingerprint(files).sha256},
  backup:{strategy:'VERSIONED_SNAPSHOT',
    rollback:{kind:'RESTORE_INSTALLED_SHA',sha:installedSha}},
  postOperation:'core-status',postSourceBranch:'main',
  postSourceSha:'64736e21435f2757a7f4e878db4d892bd4b9fc01',
  ...overrides,
});
const validate=manifest=>{
  const bytes=Buffer.from(JSON.stringify(manifest));
  const issue={schema:MAINTENANCE_ISSUE_SCHEMA,
    requestId:'pc-12345678-1234-4123-8123-123456789abc',
    chatId:'chat-12345678-1234-4123-8123-123456789abc',
    operation:'controller-update',controlRepository:CONTROL_REPOSITORY,
    targetControllerSha:targetSha,approvalManifestSha256:sha256(bytes)};
  return validateUpdateRequest(issue,bytes,{actor:'ansqhd5774-Choi',installedSha});
};
const prev={seats:6,mutationsEnabled:false,maxHeavyJobs:1,operations:{
  'core-status':{grade:'A',resource:'light',timeoutSeconds:60},
}};
const next={...prev,operations:{...prev.operations,
  'theme-platform-shadow-readonly':{grade:'A',resource:'heavy',
    timeoutSeconds:240,minimumFreeMiB:1536},
}};

test('exact two-file B heavy readonly controller-only manifest accepted',()=>{
  const result=validate(makeManifest());
  assert.equal(result.manifest.purpose,'pc-controller-heavy-readonly');
  assert.equal(result.manifest.controllerOnlyInstall,true);
  assert.deepEqual(result.manifest.allowFiles.map(f=>f.path),files.map(f=>f.path));
  assert.equal(validateControllerOnlyInstallDelta(files.map(f=>f.path),files),true);
  assert.equal(validateControllerConfigTransition(prev,next,
    controllerAdmissionForPurpose(result.manifest.purpose)),true);
});

test('original light controller maintenance controller-only path remains accepted',()=>{
  const result=validate(makeManifest({purpose:'pc-controller-maintenance',
    approval:{grade:'B',scope:'PC_CONTROL_CONTROLLER_UPDATE',
      ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/552'}}));
  assert.equal(result.manifest.controllerOnlyInstall,true);
});

test('new heavy A cannot use ordinary light controller maintenance purpose',()=>{
  assert.throws(()=>validateControllerConfigTransition(prev,next,
    controllerAdmissionForPurpose('pc-controller-maintenance')),
  /CONTROLLER_NEW_OPERATION_NOT_READONLY_A/);
});

test('moderate purpose cannot claim controller-only heavy exception',()=>{
  assert.throws(()=>validate(makeManifest({purpose:'pc-controller-moderate-readonly',
    approval:{grade:'B',scope:'PC_CONTROL_MODERATE_READONLY_UPDATE',
      ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/552'}})),
  /CONTROLLER_ONLY_INSTALL_SCOPE_INVALID/);
});

test('controller-only scope still forbids infrastructureEvidence and false flags',()=>{
  assert.throws(()=>validate(makeManifest({infrastructureEvidence:{}})),
    /CONTROLLER_ONLY_INSTALL_SCOPE_INVALID/);
  assert.throws(()=>validate(makeManifest({controllerOnlyInstall:false})),
    /CONTROLLER_ONLY_INSTALL_SCOPE_INVALID/);
});

test('extra Controller file and live workflow change cannot pass exact two-file scope',()=>{
  assert.throws(()=>validateControllerOnlyInstallDelta(
    [...files.map(f=>f.path),'controller/other.mjs'],files),
  /ALLOWFILE_DIFF_MISMATCH/);
  assert.throws(()=>validateControllerOnlyInstallDelta(
    [...files.map(f=>f.path),'.github/workflows/pc-job.yml'],files),
  /CONTROLLER_ONLY_LIVE_WORKFLOW_CHANGED/);
});

test('existing six-seat policy and existing A operation cannot drift',()=>{
  assert.throws(()=>validateControllerConfigTransition(prev,
    {...next,maxHeavyJobs:2},controllerAdmissionForPurpose('pc-controller-heavy-readonly')),
  /CONTROLLER_CONFIG_PROTECTED_POLICY_CHANGED/);
  assert.throws(()=>validateControllerConfigTransition(prev,
    {...next,operations:{...next.operations,'core-status':{grade:'B'}}},
    controllerAdmissionForPurpose('pc-controller-heavy-readonly')),
  /CONTROLLER_EXISTING_OPERATION_CHANGED/);
});

const selectiveSource={schema:'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',
  branch:'codex/heavy-selective-regression',mainSha:'a'.repeat(40),
  customPaths:['config/operations.json']};

test('owner heavy selective overlay uses existing heavy profile and exact scope',()=>{
  const result=validate(makeManifest({selectiveSource}));
  assert.deepEqual(result.manifest.selectiveSource,selectiveSource);
  assert.equal(validateControllerConfigTransition(prev,next,
    controllerAdmissionForPurpose(result.manifest.purpose)),true);
  assert.throws(()=>validate(makeManifest({selectiveSource,
    approval:{...makeManifest().approval,scope:'PC_CONTROL_CONTROLLER_UPDATE'}})),
    /UPDATE_EXECUTION_SPEC_INVALID/);
});

test('heavy selective overlay does not expand existing protected policy or CI native approval',()=>{
  assert.throws(()=>validate(makeManifest({selectiveSource,ciNativeApproval:{
    schema:'ZGMINI_CI_NATIVE_B_POLICY_APPROVAL_V1',effect:'A_READONLY',
    nativePolicySha256:'b'.repeat(64)}})),/UPDATE_CI_NATIVE_OWNER_SCOPE_DENIED/);
  assert.throws(()=>validate(makeManifest({selectiveSource:{...selectiveSource,branch:'fix/heavy-selective'}})),
    /SELECTIVE_SOURCE_BRANCH_INVALID/);
  assert.throws(()=>validate(makeManifest({selectiveSource:{...selectiveSource,customPaths:['controller/unapproved.mjs']}})),
    /SELECTIVE_SOURCE_CUSTOM_PATH_INVALID/);
  assert.throws(()=>validateControllerConfigTransition(prev,
    {...next,maxHeavyJobs:2},controllerAdmissionForPurpose('pc-controller-heavy-readonly')),
    /CONTROLLER_CONFIG_PROTECTED_POLICY_CHANGED/);
});

test('controller config rejection retains exact safe error code',()=>{
  assert.throws(()=>validateControllerConfigTransition(prev,next,
    controllerAdmissionForPurpose('pc-controller-maintenance')),
    {code:'CONTROLLER_NEW_OPERATION_NOT_READONLY_A'});
  assert.throws(()=>validateControllerConfigTransition(prev,
    {...next,maxHeavyJobs:2},controllerAdmissionForPurpose('pc-controller-heavy-readonly')),
    {code:'CONTROLLER_CONFIG_PROTECTED_POLICY_CHANGED'});
});

 test('only the fixed stored inventory admits measured cold-disk timeout migration',()=>{
 const previous={seats:6,mutationsEnabled:false,operations:{
  'source-inventory-runtime-readonly':{grade:'A',timeoutSeconds:60,resource:'light'},
  'core-status':{grade:'A',timeoutSeconds:60,resource:'light'}}};
 const next=structuredClone(previous);next.operations['source-inventory-runtime-readonly'].timeoutSeconds=120;
 assert.equal(validateControllerConfigTransition(previous,next),true);
 for(const patch of [{timeoutSeconds:121},{grade:'B'},{resource:'heavy'},{extra:true}]){
  const bad=structuredClone(next);Object.assign(bad.operations['source-inventory-runtime-readonly'],patch);
  assert.throws(()=>validateControllerConfigTransition(previous,bad),/CONTROLLER_EXISTING_OPERATION_CHANGED/);
 }
 const other=structuredClone(next);other.operations['core-status'].timeoutSeconds=120;
 assert.throws(()=>validateControllerConfigTransition(previous,other),/CONTROLLER_EXISTING_OPERATION_CHANGED/);
 });