import test from 'node:test';
import assert from 'node:assert/strict';
import {projectOfficialInstallationResult as project} from '../tools/shared-ops-official-results.mjs';
const at='2026-11-30T10:12:13.039Z',sha='a'.repeat(40);
const envelope={authenticated:true,publicationAllowed:true,observedAt:at,evidenceSha256:'b'.repeat(64)};
const maintenance={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',status:'SUCCEEDED',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',lastPass:'PASS',firstFail:'NONE',actualControllerSha:sha,targetControllerSha:sha};
test('maintenance result is historical field 15 only',()=>{const r=project({...envelope,record:maintenance});assert.deepEqual(Object.keys(r),['15']);assert.equal(r[15].value.installedSha,sha);});
test('missing original observation or authentication excluded',()=>{for(const x of [{observedAt:null},{authenticated:false},{publicationAllowed:false}])assert.deepEqual(project({...envelope,...x,record:maintenance}),{});});
test('independent install remains separate scope',()=>{const r=project({...envelope,record:{schema:'ZGMINI_INDEPENDENT_CAS_10_TO_11_RECOVERY_V1',install:{schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',status:'PASS',code:'INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED',sourceSha:sha,at}}});assert.equal(r[15].value.scope,'INDEPENDENT_CAS_INSTALLATION_RESULT');assert.equal(r[5],undefined);});
test('diagnostic pass does not imply postcheck success',()=>assert.deepEqual(project({...envelope,record:{schema:'ZGMINI_CONTROLLER_POSTCHECK_5259_DIAGNOSTIC_V1',treeVerification:{status:'PASS'},originalRun:{conclusion:'failure'}}}),{}));

import {projectOfficialPostcheckResult as postcheck} from '../tools/shared-ops-official-results.mjs';
const install={...maintenance,requestId:'pc-update-15e49df7-4a1b-4510-9c37-b4e454c5ae32'};
const receipt={schema:'ZGMINI_PC_RESULT_V1',requestId:install.requestId+'-postcheck',operation:'core-status',status:'PASS',code:'CORE_READONLY_DIAGNOSIS',actualExecutionSha:sha,controlSourceSha:sha,startedAt:at,finishedAt:at,exitCode:0,operationalWrites:0,providerCalls:0,d1Writes:0,protectedStateUnchanged:true,protectedBeforeSha256:'c'.repeat(64),protectedAfterSha256:'c'.repeat(64),returnContract:{status:'COMPLETE',missingFields:[]}};
test('linked postcheck projects historical field 16 only',()=>{const r=postcheck({...envelope,installation:install,record:receipt});assert.deepEqual(Object.keys(r),['16']);assert.equal(r[16].observedAt,at);assert.equal(r[16].value.installedSha,sha);});
test('postcheck rejects mismatches and reused or incomplete evidence',()=>{for(const patch of [{requestId:'other'},{actualExecutionSha:'d'.repeat(40)},{controlSourceSha:'d'.repeat(40)},{reused:true},{status:'STATE_UNKNOWN'},{operationalWrites:1},{protectedAfterSha256:'d'.repeat(64)},{returnContract:{status:'COMPLETE',missingFields:['x']}},{finishedAt:'2026-11-29T10:12:13.039Z'}])assert.deepEqual(postcheck({...envelope,installation:install,record:{...receipt,...patch}}),{});});
test('postcheck rejects unauthenticated or failed installation',()=>{assert.deepEqual(postcheck({...envelope,authenticated:false,installation:install,record:receipt}),{});assert.deepEqual(postcheck({...envelope,installation:{...install,status:'FAILED'},record:receipt}),{});});
