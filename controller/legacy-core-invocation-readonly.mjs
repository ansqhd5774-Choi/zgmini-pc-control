// Independent, bounded read-only binding for the fixed Legacy invocation receipt.
// No Task launch, configuration change, database access, provider call or write.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {readCompletedCoreLineage} from './core-completed-lineage-readonly.mjs';

const HOME='E:/ZGmini/data/pc-writer';
const fail=code=>Object.freeze({status:'UNVERIFIED',code,
 operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false});
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const SHA=/^[a-f0-9]{64}$/;
const SHA40=/^[a-f0-9]{40}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

function readFixed(file,root,maxBytes=2_000_000){
 try{
  const stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||
     stat.size<2||stat.size>maxBytes)return null;
  const result=readFixedReadonlyBytes(file,{verifiedRoot:root,minBytes:2,maxBytes});
  if(!result.ok)return null;
  const after=fs.lstatSync(file);
  if(!after.isFile()||after.isSymbolicLink()||after.nlink!==1||
     after.size!==stat.size||(stat.ino&&after.ino&&stat.ino!==after.ino)||
     (stat.dev&&after.dev&&stat.dev!==after.dev))return null;
  return result.bytes;
 }catch{return null;}
}
function parse(bytes){
 try{const value=JSON.parse(bytes.toString('utf8'));return value&&typeof value==='object'&&!Array.isArray(value)?value:null;}
 catch{return null;}
}
const sameProofMap=(a,b,names)=>!!a&&!!b&&
 Object.keys(a).sort().join('|')===names.slice().sort().join('|')&&
 Object.keys(b).sort().join('|')===names.slice().sort().join('|')&&
 names.every(name=>SHA.test(a[name]??'')&&a[name]===b[name]);

/** Pure classification of fixed bytes already read with the bounded reader. */
export function classifyLegacyCoreInvocationReadback({launch,cycle,configBytes,lineage,
 completionBytes,receiptBytes}={}){
 const receipt=launch?.legacyInvocation;
 const proofNames=['core-cycle-id.mjs','core-origin-runtime.mjs','core-origin-wmi.mjs'];
 const config=configBytes?parse(configBytes):null;
 if(!lineage||lineage.status!=='PASS'||lineage.collectionWriterSameCycleVerified!==true||
    !SHA40.test(lineage.sourceSha??'')||!UUID.test(lineage.coreCycleId??''))
  return fail('LEGACY_CORE_SOURCE_LINEAGE_UNVERIFIED');
 if(!launch||launch.status!=='CHILD_EXIT_OBSERVED'||launch.exitCode!==0||
    launch.legacyInvocationStatus!=='VERIFIED'||!receipt||
    receipt.schema!=='ZGMINI_LEGACY_CORE_INVOCATION_V1'||
    receipt.status!=='CHILD_EXIT_OBSERVED'||receipt.exitCode!==0||
    receipt.taskOriginVerified!==true||receipt.worktreeClean!==true)
  return fail('LEGACY_CORE_INVOCATION_RECEIPT_UNVERIFIED');
 if(!config||config.enabled!==true||config.collectionTarget!=='pc'||config.coreRelease||
    !SHA.test(digest(configBytes))||digest(configBytes)!==receipt.configSha256||
    config.source!==lineage.sourceSha||receipt.source!==lineage.sourceSha||
    launch.source!==receipt.source||!UUID.test(receipt.runId??'')||
    launch.runId!==receipt.runId)
  return fail('LEGACY_CORE_CONFIG_OR_SOURCE_MISMATCH');
 if(receipt.coreCycleId!==lineage.coreCycleId||receipt.coreCycleId!==cycle?.coreCycleId||
    receipt.coreStatus!==cycle?.status||receipt.publicationExit!==cycle?.publicationExit||
    receipt.collectionExit!==cycle?.collectionExit||
    receipt.coreCycleStartedAt!==cycle?.coreCycleStartedAt||receipt.completedAt!==cycle?.at||
    receipt.parentPid!==cycle?.coreParentPid||receipt.childPid!==cycle?.coreProcessPid||
    receipt.childParentPid!==cycle?.coreParentPid||
    receipt.childCreatedAtMs!==cycle?.coreNodeCreatedAtMs||
    cycle?.lane!=='core'||cycle?.coreCheckoutSourceSha!==lineage.sourceSha||
    cycle?.coreOriginEvidence!=='TASK_ENGINE_WMI_CAPTURED_AT_START'||
    cycle?.coreOriginCode!=='CORE_TASK_ENGINE_CAPTURED_AT_START')
  return fail('LEGACY_CORE_CYCLE_OR_PROCESS_MISMATCH');
 if(!Number.isFinite(Date.parse(receipt.coreCycleStartedAt))||
    !Number.isFinite(Date.parse(receipt.completedAt))||
    Date.parse(receipt.completedAt)<Date.parse(receipt.coreCycleStartedAt)||
    !Number.isSafeInteger(receipt.parentPid)||receipt.parentPid<1||
    !Number.isSafeInteger(receipt.childPid)||receipt.childPid<1||
    !Number.isSafeInteger(receipt.childCreatedAtMs)||receipt.childCreatedAtMs<1)
  return fail('LEGACY_CORE_TIME_OR_PROCESS_INVALID');
 const completionHash=completionBytes?digest(completionBytes):null;
 if(!SHA.test(receipt.completionFileSha256??'')||receipt.completionFileSha256!==completionHash)
  return fail('LEGACY_CORE_COMPLETION_FILE_MISMATCH');
 if(!SHA.test(receipt.coreEntrypointSha256??'')||
    receipt.coreEntrypointSha256!==cycle?.coreEntrypointSha256||
    !sameProofMap(receipt.coreProofFileSha256,cycle?.coreProofFileSha256,proofNames))
  return fail('LEGACY_CORE_PRODUCER_PROOF_MISMATCH');
 if(!SHA.test(receipt.parentCommandLineSha256??'')||
    !SHA.test(digest(receiptBytes??Buffer.alloc(0))))
  return fail('LEGACY_CORE_PARENT_RECEIPT_INVALID');
 return Object.freeze({
  status:'PASS',code:'LEGACY_CORE_INVOCATION_SOURCE_PROOF_VERIFIED',
  sourceSha:lineage.sourceSha,coreCycleId:lineage.coreCycleId,
  configSha256:receipt.configSha256,
  completionFileSha256:receipt.completionFileSha256,
  entrypointSha256:receipt.coreEntrypointSha256,
  proofFileSha256:Object.freeze({...receipt.coreProofFileSha256}),
  receiptSha256:digest(receiptBytes),
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false
 });
}

/** Reads only the fixed completed receipt/config/core reports and approved source. */
export function readLegacyCoreInvocationReadonly(){
 const launchFile=path.join(HOME,'local-core-release-last-run.json');
 const cycleFile=path.join(HOME,'local-cycle-last-run.json');
 const configFile=path.join(HOME,'config.json');
 const firstLineage=readCompletedCoreLineage();
 if(firstLineage?.status!=='PASS')return fail(firstLineage?.code??'LEGACY_CORE_SOURCE_LINEAGE_UNVERIFIED');
 const launchBytes=readFixed(launchFile,HOME),cycleBytes=readFixed(cycleFile,HOME),configBytes=readFixed(configFile,HOME,65536);
 if(!launchBytes||!cycleBytes||!configBytes)return fail('LEGACY_CORE_FIXED_RECORD_READ_FAILED');
 const launch=parse(launchBytes),cycle=parse(cycleBytes);
 if(!launch||!cycle)return fail('LEGACY_CORE_FIXED_RECORD_INVALID');
 const result=classifyLegacyCoreInvocationReadback({
  launch,cycle,configBytes,lineage:firstLineage,completionBytes:cycleBytes,
  receiptBytes:launchBytes
 });
 if(result.status!=='PASS')return result;
 const launchAgain=readFixed(launchFile,HOME),cycleAgain=readFixed(cycleFile,HOME),
  configAgain=readFixed(configFile,HOME,65536),lineageAgain=readCompletedCoreLineage();
 if(!launchAgain||!cycleAgain||!configAgain||
    !launchAgain.equals(launchBytes)||!cycleAgain.equals(cycleBytes)||
    !configAgain.equals(configBytes)||
    lineageAgain?.status!=='PASS'||lineageAgain.sourceSha!==firstLineage.sourceSha||
    lineageAgain.coreCycleId!==firstLineage.coreCycleId)
  return fail('LEGACY_CORE_RECORD_CHANGED_DURING_READ');
 return Object.freeze({...result,readbackStable:true});
}
