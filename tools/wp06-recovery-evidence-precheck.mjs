// Read-only evidence precheck for WP06 #5259. Never grants recovery admission.
import {createHash} from 'node:crypto';
const original='pc-update-5b76084e-9363-4a12-98fa-ee2248eb547f';
const target='86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d';
const previous='d3cdc35afaf0d741b51ff29e7890b2a2372372a6';
const casKeys=['ledgerSha256','ownerSha256','markerSha256','backlogSha256','snapshotSha256','protectionSha256','writerSha256'];
const hex=(x,n)=>typeof x==='string'&&x.length===n&&/^[a-f0-9]+$/.test(x);
const exactCas=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===casKeys.length&&casKeys.every(k=>hex(x[k],64));
export function inspectWp065259Evidence({raw,expected,issue,run,job,liveCas,ledger}={}){
 const failures=[];
 const check=(ok,code)=>{if(!ok)failures.push(code);};
 let receipt,body;
 try{receipt=JSON.parse(Buffer.from(raw).toString('utf8'));body=JSON.parse(issue.body);}catch{
  return {status:'INCOMPLETE',failures:['INVALID_EVIDENCE'],recoveryEligible:false};
 }
 const p=expected??{}, o=receipt?.wp065259MaintenanceStatus, lineage=o?.recoveryCas, backup=o?.backup;
 check(hex(p.resultSha256,64)&&createHash('sha256').update(raw).digest('hex')===p.resultSha256,'RESULT_HASH');
 check(Number.isSafeInteger(p.issueNumber)&&p.issueNumber>0&&Number.isSafeInteger(p.runId)&&p.runId>0&&Number.isSafeInteger(p.jobId)&&p.jobId>0&&hex(p.sourceSha,40)&&typeof p.requestId==='string'&&/^zgmini-pc-0[1-6]$/.test(p.runnerName??''),'PIN_IDENTITY');
 check(issue?.number===p.issueNumber&&issue?.title==='pc-process-inventory-readonly'&&issue?.user?.login==='ansqhd5774-Choi'&&issue?.user?.id===327938088&&body?.schema==='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'&&body?.operation==='process-inventory-readonly'&&body?.role==='operating'&&body?.probe==='wp06-5259-maintenance-status-readonly'&&body?.requestId===p.requestId,'ISSUE_IDENTITY');
 check(run?.id===p.runId&&run?.event==='issues'&&run?.head_sha===p.sourceSha&&run?.run_attempt===1&&run?.status==='completed'&&run?.conclusion==='success','RUN_IDENTITY');
 const steps=job?.steps?.filter(s=>s.name==='Collect read-only runtime process snapshot on existing operating PC');
 check(job?.id===p.jobId&&job?.run_id===p.runId&&job?.name==='operating-process-snapshot'&&job?.runner_name===p.runnerName&&job?.status==='completed'&&job?.conclusion==='success'&&steps?.length===1&&steps[0].conclusion==='success','JOB_IDENTITY');
 check(receipt?.schema==='ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1'&&receipt?.requestId===p.requestId&&receipt?.issueNumber===p.issueNumber&&receipt?.runId===String(p.runId)&&receipt?.attempt==='1'&&receipt?.host==='PC'&&receipt?.role==='operating'&&receipt?.runnerName===p.runnerName&&receipt?.runnerLabel==='zgmini-pc-control'&&receipt?.status==='PASS'&&receipt?.code==='WP06_5259_STATUS_OBSERVED'&&['operationalWrites','providerCalls','d1Writes','automaticRetries'].every(k=>receipt[k]===0),'RECEIPT_SCOPE');
 check(o?.schema==='ZGMINI_WP06_5259_MAINTENANCE_READONLY_V1'&&o?.requestId===original&&o?.actualControllerSha===target&&o?.status==='READ_ONLY_OBSERVED'&&o?.historicalRequest?.status==='RECOVERY_REQUIRED'&&o?.historicalRequest?.code==='POSTCHECK_OUTCOME_UNKNOWN'&&o?.historicalRequest?.postIssueNumber===5262&&o?.recoveryEvidence?.leaseHeld===true&&o?.recoveryEvidence?.recoveryRequired===true,'ORIGINAL_LINEAGE');
 check(lineage?.status==='LINEAGE_CORRELATED'&&lineage?.leaseLineageCorrelated===true&&lineage?.ownerAlive===false&&lineage?.originalLedgerMatches===true&&lineage?.ownerMarkerMatches===true&&lineage?.recoveryTimelineMatches===true&&exactCas(liveCas)&&exactCas(lineage?.casDigests)&&casKeys.every(k=>liveCas[k]===lineage.casDigests[k]),'CAS_LINEAGE');
 // Expected count must come from independent immutable prior-install evidence, never the receipt.
 check(Number.isSafeInteger(p.snapshotFileCount)&&p.snapshotFileCount>=5&&p.snapshotFileCount<=160&&backup?.status==='READ_ONLY_OBSERVED'&&backup?.snapshotHostMatchesLedger===true&&backup?.snapshotFilesVerified===true&&backup?.previousHostMatchesSnapshot===true&&backup?.snapshotSourceSha===previous&&backup?.snapshotFileCount===p.snapshotFileCount,'BACKUP_EVIDENCE');
 check(o?.protectedStateUnchanged===true&&o?.protectedDifferenceClass==='UNCHANGED'&&o?.backlogReconciled===true&&o?.recoveryEvidence?.backlog?.openWindows===0&&o?.workflowState==='active'&&o?.runtime?.state==='HEALTHY'&&o?.runtime?.maintenanceFilesVerified===true&&o?.runtime?.controllerFilesVerified===true,'RUNTIME_PROTECTION');
 check(Number.isFinite(Date.parse(receipt?.observedAtUtc))&&Number.isFinite(Date.parse(ledger?.updatedAt))&&receipt?.wp065259MaintenanceStatus?.historicalRequest?.updatedAt===ledger?.updatedAt&&Date.parse(receipt.observedAtUtc)>Date.parse(ledger.updatedAt),'OBSERVATION_TIME');
 return {status:failures.length?'INCOMPLETE':'EVIDENCE_PRECHECK_MATCHED',failures,recoveryEligible:false};
}
