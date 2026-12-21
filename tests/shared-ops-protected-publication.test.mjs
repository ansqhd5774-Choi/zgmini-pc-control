import test from 'node:test';
import assert from 'node:assert/strict';
import {createInstallationPublicationPolicy,createControllerInstallationVerifier,createOfficialInstallationCollector} from '../tools/shared-ops-installation-result-provider.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',now='2026-12-19T11:00:00.000Z',sha='a'.repeat(40),hash='b'.repeat(64);
const policy=createInstallationPublicationPolicy({publicRepositories:[repository]});
const q={route:'INDEPENDENT_B',issueNumber:1,receiptSha256:hash,resultSha256:hash};
const result={schema:'ZGMINI_SHARED_OFFICIAL_RESULT_V1',route:q.route,issueNumber:1,receiptSha256:hash,evidenceSha256:hash,executionStatus:'SUCCEEDED',installationStatus:'SUCCEEDED',postcheckStatus:'PASS',transferStatus:'VERIFIED',evidenceStatus:'COMPLETE',details:{resultStatus:'SUCCEEDED',actualControllerSha:sha,postcheckEvidenceSha256:hash,requestId:'test'}};
const ledger={schema:'ZGMINI_PC_UPDATE_RESULT_V1',requestId:'test',status:'PASS',phase:'PASS',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',targetSha:sha,actualInstalledSha:sha,postcheck:{status:'PASS',actualExecutionSha:sha},evidenceSha256:hash};
const host={repository,actualControllerSha:sha,supervisorIdentityVerified:true,supervisorFresh:true,supervisorChildrenVerified:true,controllerFilesVerified:true,evidenceSha256:hash,observedAt:now};
async function collect({authorizePublication=policy,readAuthenticatedMaintenanceLedger=async()=>ledger,readAuthenticatedControllerHost=async()=>host,report=result}={}){
 const verify=createControllerInstallationVerifier({authorizePublication,readAuthenticatedMaintenanceLedger,readAuthenticatedControllerHost});
 return createOfficialInstallationCollector({officialReader:{read:async()=>report},selectRequest:async c=>c==='Controller'?q:null,verifyCurrentInstallation:(_,raw)=>verify(raw),publicRepositories:[repository]}).collect({now,maxAgeMs:300000});
}
test('authenticated public Controller accepted',async()=>assert.equal((await collect()).observations[5].value.installedSha,sha));
test('explicit publication denial stays unknown',async()=>assert.equal((await collect({authorizePublication:()=>false})).observations[5],undefined));
test('ledger mismatch rejected',async()=>assert.equal((await collect({readAuthenticatedMaintenanceLedger:async()=>({...ledger,actualInstalledSha:'c'.repeat(40)})})).observations[5],undefined));
test('host drift rejected',async()=>{let n=0;assert.equal((await collect({readAuthenticatedControllerHost:async()=>({...host,evidenceSha256:++n===1?hash:'c'.repeat(64)})})).observations[5],undefined)});
test('receipt mismatch rejected',async()=>assert.equal((await collect({report:{...result,receiptSha256:'c'.repeat(64)}})).observations[5],undefined));
test('Writer A public scope and private rejection',()=>{const e={component:'WriterA',repository,authenticated:true,installationVerified:true,installedSha:sha,evidenceSha256:hash,observedAt:now,scope:'LANE_INSTALLATION',lane:'WriterA',installationUnit:'WATCHDOG_CAS_BUNDLE'};assert.equal(policy(e),true);assert.equal(policy({...e,repository:'private/repo'}),false);assert.equal(policy({...e,authenticated:false}),false);assert.equal(policy({...e,lane:'WriterB'}),false)});
