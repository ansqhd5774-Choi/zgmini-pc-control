// Fixed W06 receipt reconciliation. No arbitrary request IDs, commands or source data.
import {summarizeW06Receipts} from '../tools/w06-local-a-receipt-readonly.mjs';
const CLASS=Object.freeze({
  READONLY_RESULT_PROTECTION_UNVERIFIED:'PROTECTION_OBSERVATION',
  PROTECTED_STATE_POSTCHECK_UNVERIFIED:'PROTECTION_OBSERVATION',
  WORKER_TERMINATION_UNVERIFIED:'WORKER_TERMINATION',
  CNN_D1_LOCAL_NOT_MATCHED:'CNN_DATA_MISMATCH',
  CNN_PUBLIC_API_NOT_MATCHED:'CNN_DATA_MISMATCH',
  CNN_APPROVED_D1_READ_UNVERIFIED:'CNN_SOURCE_UNVERIFIED',
  CNN_LOCAL_DAY_INCOMPLETE:'CNN_SOURCE_UNVERIFIED'
});
const classify=code=>Object.hasOwn(CLASS,code)?CLASS[code]:
  typeof code==='string'&&code.startsWith('CNN_')?'CNN_OTHER':'UNCLASSIFIED';
export function inspectW06FixedReceiptsReadonly(root='E:/ZGmini/automation/pc-control'){
 const data=summarizeW06Receipts(root);
 const cases=data.results.map(item=>{
  const ledgerOk=item.ledgerState==='READ'&&item.ledgerIdentityOk===true;
  const jobs=item.jobs.map(job=>{
   const ok=job.fileState==='READ'&&job.identityOk===true;
   const category=ok?classify(job.code):'UNAVAILABLE';
   return Object.freeze({
    receiptPresent:job.fileState==='READ',identityVerified:ok,
    outerClass:category,
    workerPass:ok&&job.workerStatus==='PASS',
    reused:ok?job.reused:null
   });
  });
  return Object.freeze({issue:item.issue,ledgerVerified:ledgerOk,
    jobs:Object.freeze(jobs)});
 });
 const allVerified=cases.every(c=>c.ledgerVerified&&c.jobs.every(j=>j.identityVerified));
 return Object.freeze({
  status:allVerified?'PASS':'STATE_UNKNOWN',
  code:allVerified?'W06_FIXED_RECEIPTS_IDENTIFIED':'W06_FIXED_RECEIPTS_UNVERIFIED',
  evidenceScope:'FIXED_RECEIPT_CLASS_ONLY',
  cases:Object.freeze(cases),providerCalls:0,d1Writes:0,operationalWrites:0,
  sqliteOpened:false
 });
}
