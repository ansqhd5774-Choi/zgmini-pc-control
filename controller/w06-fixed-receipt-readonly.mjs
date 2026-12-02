// W06 fixed historical receipt diagnosis. Controller import closure is self-contained.
// This never accepts arbitrary request IDs or executes prior requests.
import fs from 'node:fs';
import path from 'node:path';
const CASES=Object.freeze([
 Object.freeze({issue:5194,requestId:'pc-4ce21863-b929-4f56-90b5-a928ab695d21',
  jobs:Object.freeze(['run-46690949428-1-seat-4','run-46690951536-1-seat-1'])}),
 Object.freeze({issue:5218,requestId:'pc-d50635b6-be3f-4de9-a9f0-89fd5a8de63a',
  jobs:Object.freeze(['run-46704621268-1-seat-6'])})
]);
const CLASSES=Object.freeze({
 READONLY_RESULT_PROTECTION_UNVERIFIED:'PROTECTION_OBSERVATION',
 PROTECTED_STATE_POSTCHECK_UNVERIFIED:'PROTECTION_OBSERVATION',
 WORKER_TERMINATION_UNVERIFIED:'WORKER_TERMINATION',
 CNN_D1_LOCAL_NOT_MATCHED:'CNN_DATA_MISMATCH',
 CNN_PUBLIC_API_NOT_MATCHED:'CNN_DATA_MISMATCH',
 CNN_APPROVED_D1_READ_UNVERIFIED:'CNN_SOURCE_UNVERIFIED',
 CNN_LOCAL_DAY_INCOMPLETE:'CNN_SOURCE_UNVERIFIED'
});
const classify=code=>Object.hasOwn(CLASSES,code)?CLASSES[code]:
 typeof code==='string'&&/^CNN_[A-Z0-9_]{1,80}$/.test(code)?'CNN_OTHER':'UNCLASSIFIED';
function readBounded(root,parts){
 try{
  const target=path.join(root,...parts);
  const rootReal=fs.realpathSync(root);
  const relative=path.relative(rootReal,fs.realpathSync(target));
  if(!relative||relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))
   return {state:'UNSAFE_PATH'};
  let dir=target;
  while(path.resolve(dir)!==path.resolve(root)){
   if(fs.lstatSync(dir).isSymbolicLink())return {state:'UNSAFE_PATH'};
   dir=path.dirname(dir);
  }
  const stat=fs.lstatSync(target);
  if(!stat.isFile()||stat.size<2||stat.size>1048576)return {state:'UNSAFE_FILE'};
  const value=JSON.parse(fs.readFileSync(target,'utf8'));
  return value&&typeof value==='object'&&!Array.isArray(value)
   ?{state:'READ',value}:{state:'INVALID_JSON'};
 }catch(e){return {state:e?.code==='ENOENT'?'MISSING':'UNREADABLE'};}
}
export function inspectW06FixedReceiptsReadonly(root='E:/ZGmini/automation/pc-control'){
 if(typeof root!=='string'||!path.isAbsolute(root))throw Error('ABSOLUTE_CONTROLLER_ROOT_REQUIRED');
 const cases=CASES.map(item=>{
  const ledger=readBounded(root,['ledger',item.requestId+'.json']);
  const ledgerOk=ledger.state==='READ'&&ledger.value?.report?.requestId===item.requestId&&
   /^[a-f0-9]{64}$/.test(ledger.value.payloadSha??'');
  const jobs=item.jobs.map(jobId=>{
   const file=readBounded(root,['jobs',jobId,'RESULT.json']);
   const report=file.state==='READ'?file.value:null;
   const ok=Boolean(report&&report.jobId===jobId&&report.requestId===item.requestId);
   return Object.freeze({receiptPresent:file.state==='READ',identityVerified:ok,
    outerClass:ok?classify(report.code):'UNAVAILABLE',
    workerPass:ok&&report.workerOutcome?.status==='PASS',
    reused:ok?report.reused===true:null});
  });
  return Object.freeze({issue:item.issue,ledgerVerified:ledgerOk,jobs:Object.freeze(jobs)});
 });
 const allVerified=cases.every(c=>c.ledgerVerified&&c.jobs.every(j=>j.identityVerified));
 return Object.freeze({status:allVerified?'PASS':'STATE_UNKNOWN',
  code:allVerified?'W06_FIXED_RECEIPTS_IDENTIFIED':'W06_FIXED_RECEIPTS_UNVERIFIED',
  evidenceScope:'FIXED_RECEIPT_CLASS_ONLY',
  cases:Object.freeze(cases),providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false});
}

/** Fixed public-safe classification of the two already completed #5375 jobs.
 * Historical CASES and Controller operation remain unchanged.
 * No request-derived path, replay, raw code, local payload or score returned.
 */
const LATEST=Object.freeze({requestId:'pc-w06-exact-readback-5373-20261203',
 operation:'cnn-public-d1-api-readback-readonly',
 sha:'2c667d7a4ea2770b481dc99e4e712f49f90f0fa0',
 jobs:Object.freeze(['run-46919948043-1-seat-5','run-46919949236-1-seat-2'])});
const latestClasses=Object.freeze({
 CNN_SQLITE_D1_API_1D_1W_MATCHED:'DATA_MATCHED',
 CNN_LOCAL_SQLITE_UNVERIFIED:'LOCAL_READ',
 CNN_LOCAL_READ_UNVERIFIED:'LOCAL_READ',
 CNN_CURRENT_SOURCE_UNVERIFIED:'LOCAL_READ',
 CNN_LOCAL_DAY_INCOMPLETE:'LOCAL_DAY',
 CNN_CURRENT_STALE_FOR_1D:'LOCAL_STALE',
 CNN_APPROVED_D1_READ_UNVERIFIED:'D1_READ',
 CNN_D1_LOCAL_NOT_MATCHED:'D1_LOCAL_MISMATCH',
 CNN_PUBLIC_API_NOT_MATCHED:'PUBLIC_API_MISMATCH',
 READONLY_RESULT_PROTECTION_UNVERIFIED:'PROTECTION_OBSERVATION',
 PROTECTED_STATE_POSTCHECK_UNVERIFIED:'PROTECTION_OBSERVATION',
 WORKER_TERMINATION_UNVERIFIED:'WORKER_TERMINATION',
 JOB_EXECUTION_TIMEOUT:'WORKER_TIMEOUT',
 WORKER_RESULT_MISSING:'WORKER_RESULT_MISSING',
 PROTECTED_STATE_DRIFT_OBSERVED:'PROTECTION_DRIFT'
});
const latestClass=code=>Object.hasOwn(latestClasses,code)?latestClasses[code]:'UNCLASSIFIED';
const latestPhases=new Set(['CONFIG_READ','CONFIG_PARSE','CONFIG_VALIDATE','CHECKOUT_RESOLVE',
 'GIT_BINARY','GIT_HEAD','GIT_FILE_INTEGRITY','CLIENT_IMPORT','CLIENT_INIT','D1_SELECT']);
export function inspectW065375ReceiptsReadonly(root='E:/ZGmini/automation/pc-control'){
 if(typeof root!=='string'||!path.isAbsolute(root))throw Error('ABSOLUTE_CONTROLLER_ROOT_REQUIRED');
 const ledger=readBounded(root,['ledger',LATEST.requestId+'.json']);
 const identity=report=>report?.schema==='ZGMINI_PC_RESULT_V1'&&
  report.requestId===LATEST.requestId&&report.operation===LATEST.operation&&
  report.actualExecutionSha===LATEST.sha&&LATEST.jobs.includes(report.jobId);
 const ledgerVerified=ledger.state==='READ'&&identity(ledger.value?.report)&&
  /^[a-f0-9]{64}$/.test(ledger.value.payloadSha??'');
 const jobs=LATEST.jobs.map(jobId=>{
  const file=readBounded(root,['jobs',jobId,'RESULT.json']);
  const report=file.state==='READ'?file.value:null;
  const ok=Boolean(identity(report)&&report.jobId===jobId);
  const result=ok?report.result:null;
  const worker=ok?(report.workerOutcome??result):null;
  const workerClass=worker?latestClass(worker.code):'UNAVAILABLE';
  return Object.freeze({receiptPresent:file.state==='READ',identityVerified:ok,
   outerClass:ok?latestClass(report.code):'UNAVAILABLE',workerClass,
   workerPass:worker?worker.status==='PASS':null,
   d1Phase:workerClass==='D1_READ'&&latestPhases.has(result?.failurePhase)?result.failurePhase:null,
   reused:ok?report.reused===true:null});
 });
 const verified=ledgerVerified&&jobs.every(j=>j.identityVerified);
 return Object.freeze({status:verified?'PASS':'STATE_UNKNOWN',
  code:verified?'W06_5375_RECEIPTS_IDENTIFIED':'W06_5375_RECEIPTS_UNVERIFIED',
  evidenceScope:'FIXED_RECEIPT_CLASS_ONLY',issue:5375,ledgerVerified,jobs:Object.freeze(jobs),
  providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false});
}
