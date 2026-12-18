import test from 'node:test';
import assert from 'node:assert/strict';
import {createControllerInstallationVerifier} from '../shared-ops-installation-result-provider.mjs';
const sha='a'.repeat(40),hash='b'.repeat(64),id='pc-update-12345678-1234-4123-8123-123456789abc';
const fixture=()=>({raw:{request:{route:'INDEPENDENT_B',issueNumber:1,receiptSha256:hash,resultSha256:hash},result:{route:'INDEPENDENT_B',issueNumber:1,receiptSha256:hash,evidenceSha256:hash,executionStatus:'SUCCEEDED',installationStatus:'SUCCEEDED',postcheckStatus:'PASS',transferStatus:'VERIFIED',evidenceStatus:'COMPLETE',details:{actualControllerSha:sha,postcheckEvidenceSha256:hash,requestId:id}}},ledger:{schema:'ZGMINI_PC_UPDATE_RESULT_V1',requestId:id,status:'PASS',phase:'PASS',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',targetSha:sha,actualInstalledSha:sha,postcheck:{status:'PASS',actualExecutionSha:sha},evidenceSha256:hash},host:{repository:'ansqhd5774-Choi/zgmini-pc-control',actualControllerSha:sha,supervisorIdentityVerified:true,supervisorFresh:true,supervisorChildrenVerified:true,controllerFilesVerified:true,evidenceSha256:hash,observedAt:new Date().toISOString()}});
const verify=f=>createControllerInstallationVerifier({readAuthenticatedMaintenanceLedger:async()=>f.ledger,readAuthenticatedControllerHost:async()=>f.host})(f.raw);
test('matching authenticated installation',async()=>assert.equal((await verify(fixture())).installedSha,sha));
for(const [name,mutate] of [
 ['receipt mismatch',f=>f.raw.result.receiptSha256='c'.repeat(64)],
 ['result mismatch',f=>f.raw.result.evidenceSha256='c'.repeat(64)],
 ['postcheck failure',f=>f.raw.result.postcheckStatus='FAIL'],
 ['ledger failure',f=>f.ledger.status='FAIL'],
 ['ledger target mismatch',f=>f.ledger.targetSha='c'.repeat(40)],
 ['host mismatch',f=>f.host.actualControllerSha='c'.repeat(40)],
 ['stale supervisor',f=>f.host.supervisorFresh=false],
 ['owner mismatch',f=>f.host.supervisorIdentityVerified=false],
 ['child mismatch',f=>f.host.supervisorChildrenVerified=false],
 ['file mismatch',f=>f.host.controllerFilesVerified=false],
 ['missing ledger',f=>f.ledger=null],
 ['missing host',f=>f.host=null]
])test(name,async()=>{const f=fixture();mutate(f);assert.equal(await verify(f),null);});
test('ledger drift',async()=>{const f=fixture();let n=0;const v=createControllerInstallationVerifier({readAuthenticatedMaintenanceLedger:async()=>({...f.ledger,evidenceSha256:++n===1?hash:'c'.repeat(64)}),readAuthenticatedControllerHost:async()=>f.host});assert.equal(await v(f.raw),null);});
