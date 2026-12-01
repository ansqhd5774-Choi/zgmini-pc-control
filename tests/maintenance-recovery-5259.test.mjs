import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fixedInstalledRecoveryCase,verify5259IndependentOperatingA} from '../tools/maintenance-recovery.mjs';
const receipt=JSON.parse(fs.readFileSync(new URL('../results/pc-process-inventory-46742643757-1-operating.json',import.meta.url)));
const fixed=fixedInstalledRecoveryCase('pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f');
const base=()=>({receipt:structuredClone(receipt),
 issue:{number:5304,title:'pc-process-inventory-readonly',user:{login:'ansqhd5774-Choi',id:327938088},
  body:JSON.stringify({schema:'ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1',operation:'process-inventory-readonly',role:'operating',probe:'wp06-5259-maintenance-status-readonly',requestId:receipt.requestId})},
 run:{id:46742643757,event:'issues',head_sha:fixed.proofSourceSha,status:'completed',conclusion:'success'},
 job:{id:142983674824,run_id:46742643757,name:'operating-process-snapshot',runner_name:'zgmini-pc-06',status:'completed',conclusion:'success',steps:[{name:'Collect read-only runtime process snapshot on existing operating PC',conclusion:'success'}]},
 cas:structuredClone(receipt.wp065259MaintenanceStatus.recoveryCas.casDigests),
 ledger:{updatedAt:'2026-12-01T19:00:23.549Z'},
 postcheckRuns:[46720103119,46720104382].map(id=>({id,firstGuard:'failure',execute:'skipped',upload:'skipped',conclusion:'failure'}))});
test('5259 exact observed backup and seven-file CAS qualify only current installed state',()=>{
 assert.equal(verify5259IndependentOperatingA(base()),true);
 assert.equal(fixed.issueNumber,5259);assert.equal(fixed.postIssueNumber,5262);
 assert.equal(fixedInstalledRecoveryCase('pc-update-unregistered'),null);
});
for(const [name,change] of Object.entries({
 wrongOwner:x=>x.issue.user.id++,wrongRun:x=>x.run.id++,wrongSource:x=>x.run.head_sha='a'.repeat(40),
 wrongJob:x=>x.job.id++,wrongRunner:x=>x.job.runner_name='other',
 failedObservation:x=>x.job.steps[0].conclusion='failure',
 missingBackup:x=>delete x.receipt.wp065259MaintenanceStatus.backup,
 wrongBackup:x=>x.receipt.wp065259MaintenanceStatus.backup.snapshotSourceSha='a'.repeat(40),
 casDrift:x=>x.cas.ownerSha256='b'.repeat(64),
 staleObservation:x=>x.ledger.updatedAt='2027-01-01T00:00:00Z',
 originalPostcheckFabricated:x=>x.postcheckRuns[0].execute='success',
 duplicatePostcheck:x=>x.postcheckRuns[1]=x.postcheckRuns[0],
 protectedDrift:x=>x.receipt.wp065259MaintenanceStatus.protectedStateUnchanged=false,
 wrongRequest:x=>x.receipt.requestId='other'
}))test('5259 rejects '+name,()=>{const x=base();change(x);assert.equal(verify5259IndependentOperatingA(x),false);});

test('desktop operator accepts only same-user Windows shell host with runner rejection retained',()=>{
 const vbs=fs.readFileSync(new URL('../tools/maintenance-ancestry.vbs',import.meta.url),'utf8');
 assert.ok(vbs.includes('operatorSession')&&vbs.includes('SidOf(operatorItem)<>operatorSid'));
 assert.ok(vbs.includes('Later(Born(operatorItem),operatorBorn)'));
 assert.ok(vbs.includes('Named(operatorItem,"\\runner.listener.exe")'));
 assert.ok(vbs.includes('Named(operatorItem,"\\runner.worker.exe")'));
 assert.ok(vbs.includes('ExpandEnvironmentStrings("%WINDIR%")'));
 assert.ok(vbs.includes('LCase(CStr(operatorItem.ExecutablePath))=desktopShellPath'));
 const entry=fs.readFileSync(new URL('../tools/maintenance-recovery.mjs',import.meta.url),'utf8');
 assert.ok(entry.includes('sourceDesktopAncestry:id===REC5259'));
 assert.ok(entry.includes("'controller/installed-recovery-readiness-5259.mjs','tools/maintenance-ancestry.vbs'"));
});
