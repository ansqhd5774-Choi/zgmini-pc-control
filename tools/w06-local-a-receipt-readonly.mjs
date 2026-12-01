// W06 fixed, local-only receipt reconciliation. No network access or operational writes.
// This is a source-only operator aid; not a new Controller operation or approval.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const W06_CASES=Object.freeze([
 Object.freeze({issue:5194,requestId:'pc-4ce21863-b929-4f56-90b5-a928ab695d21',
  jobs:Object.freeze(['run-46690949428-1-seat-4','run-46690951536-1-seat-1'])}),
 Object.freeze({issue:5218,requestId:'pc-d50635b6-be3f-4de9-a9f0-89fd5a8de63a',
  jobs:Object.freeze(['run-46704621268-1-seat-6'])})
]);

const CODE=/^[A-Z0-9_]{1,100}$/;
const token=value=>typeof value==='string'&&CODE.test(value)?value:null;
const status=value=>['PASS','FAIL','BLOCKED','STATE_UNKNOWN'].includes(value)?value:null;
function readFixedJson(root,relative){
 const target=path.join(root,...relative.split('/'));
 try{
  const rootReal=fs.realpathSync(root);
  const rel=path.relative(rootReal,fs.realpathSync(target));
  if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))
   return {state:'UNSAFE_PATH'};
  let cursor=target;
  while(path.resolve(cursor)!==path.resolve(root)){
   const stat=fs.lstatSync(cursor);
   if(stat.isSymbolicLink())return {state:'UNSAFE_PATH'};
   cursor=path.dirname(cursor);
  }
  const stat=fs.lstatSync(target);
  if(!stat.isFile()||stat.size<2||stat.size>1024*1024)return {state:'UNSAFE_FILE'};
  const value=JSON.parse(fs.readFileSync(target,'utf8'));
  if(!value||typeof value!=='object'||Array.isArray(value))return {state:'INVALID_JSON'};
  return {state:'READ',value};
 }catch(error){
  return {state:error?.code==='ENOENT'?'MISSING':'UNREADABLE'};
 }
}
export function summarizeW06Receipts(root){
 if(typeof root!=='string'||!path.isAbsolute(root))
  throw new Error('ABSOLUTE_INSTALLED_CONTROLLER_ROOT_REQUIRED');
 const summary=[];
 for(const item of W06_CASES){
  const ledger=readFixedJson(root,'ledger/'+item.requestId+'.json');
  const ledgerReport=ledger.state==='READ'?(ledger.value.report??null):null;
  const jobs=item.jobs.map(jobId=>{
   const file=readFixedJson(root,'jobs/'+jobId+'/RESULT.json');
   const report=file.state==='READ'?file.value:null;
   const identityOk=Boolean(report&&report.jobId===jobId&&report.requestId===item.requestId);
   return {jobId,fileState:file.state,identityOk,
    status:identityOk?status(report.status):null,
    code:identityOk?token(report.code):null,
    firstFail:identityOk?token(report.firstFail):null,
    phase:identityOk?token(report.phase):null,
    lastPass:identityOk?token(report.lastPass):null,
    protectionObservation:identityOk?token(report.protectionObservation):null,
    protectionPrecheckCode:identityOk?token(report.protectionPrecheckCode):null,
    protectionPostcheckCode:identityOk?token(report.protectionPostcheckCode):null,
    workerStatus:identityOk?status(report.workerOutcome?.status??report.result?.status):null,
    workerCode:identityOk?token(report.workerOutcome?.code??report.result?.code):null,
    reused:identityOk?report.reused===true:null,
    reuseCode:identityOk?token(report.reuseCode):null};
  });
  const ledgerOk=Boolean(ledgerReport&&ledgerReport.requestId===item.requestId);
  summary.push({issue:item.issue,requestId:item.requestId,
   ledgerState:ledger.state,ledgerIdentityOk:ledgerOk,
   ledgerStatus:ledgerOk?status(ledgerReport.status):null,
   ledgerCode:ledgerOk?token(ledgerReport.code):null,
   ledgerFirstFail:ledgerOk?token(ledgerReport.firstFail):null,
   jobs});
 }
 return {schema:'W06_LOCAL_RECEIPT_DIAG_V1',scope:'LOCAL_ONLY_NOT_PUBLIC_REPORT',
  mutationCount:0,networkCalls:0,results:summary};
}
const invoked=process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(invoked){
 const args=process.argv.slice(2);
 if(args.length!==2||args[0]!=='--root'){
  process.stderr.write('Usage: node tools/w06-local-a-receipt-readonly.mjs --root <installed-controller-root>\\n');
  process.exitCode=2;
 }else{
  try{process.stdout.write(JSON.stringify(summarizeW06Receipts(args[1]),null,2)+'\\n');}
  catch(error){process.stderr.write((error?.message==='ABSOLUTE_INSTALLED_CONTROLLER_ROOT_REQUIRED'?
   error.message:'LOCAL_RECEIPT_READER_UNAVAILABLE')+'\\n');process.exitCode=2;}
 }
}
