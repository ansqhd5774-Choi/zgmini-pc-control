// Independent, bounded reader for the fixed Legacy invocation receipt.
// No Task launch, configuration change, database access, provider call or write.
import fs from 'node:fs';
import path from 'node:path';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {readCompletedCoreLineage} from './core-completed-lineage-readonly.mjs';
import {classifyLegacyCoreInvocationReadback} from './legacy-core-invocation-proof.mjs';

const HOME='E:/ZGmini/data/pc-writer';
const fail=code=>Object.freeze({status:'UNVERIFIED',code,
 operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false});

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

/** Reads only fixed records and an independently verified Core lineage. */
export function readLegacyCoreInvocationReadonly(){
 const launchFile=path.join(HOME,'local-core-release-last-run.json');
 const cycleFile=path.join(HOME,'local-cycle-last-run.json');
 const configFile=path.join(HOME,'config.json');
 const firstLineage=readCompletedCoreLineage();
 if(firstLineage?.status!=='PASS'||
    firstLineage.collectionWriterSameCycleVerified!==true||
    !/^[a-f0-9]{40}$/.test(firstLineage.sourceSha??'')||
    typeof firstLineage.coreCycleId!=='string')
  return fail(firstLineage?.code??'LEGACY_CORE_SOURCE_LINEAGE_UNVERIFIED');

 const launchBytes=readFixed(launchFile,HOME);
 const cycleBytes=readFixed(cycleFile,HOME);
 const configBytes=readFixed(configFile,HOME,65536);
 if(!launchBytes||!cycleBytes||!configBytes)
  return fail('LEGACY_CORE_FIXED_RECORD_READ_FAILED');
 const launch=parse(launchBytes),cycle=parse(cycleBytes);
 if(!launch||!cycle)return fail('LEGACY_CORE_FIXED_RECORD_INVALID');

 const result=classifyLegacyCoreInvocationReadback({
  launch,cycle,configBytes,lineage:firstLineage,
  completionBytes:cycleBytes,receiptBytes:launchBytes
 });
 if(result.status!=='PASS')return result;

 const launchAgain=readFixed(launchFile,HOME);
 const cycleAgain=readFixed(cycleFile,HOME);
 const configAgain=readFixed(configFile,HOME,65536);
 const lineageAgain=readCompletedCoreLineage();
 if(!launchAgain||!cycleAgain||!configAgain||
    !launchAgain.equals(launchBytes)||!cycleAgain.equals(cycleBytes)||
    !configAgain.equals(configBytes)||
    lineageAgain?.status!=='PASS'||
    lineageAgain.collectionWriterSameCycleVerified!==true||
    lineageAgain.sourceSha!==firstLineage.sourceSha||
    lineageAgain.coreCycleId!==firstLineage.coreCycleId)
  return fail('LEGACY_CORE_RECORD_CHANGED_DURING_READ');

 return Object.freeze({...result,readbackStable:true});
}
