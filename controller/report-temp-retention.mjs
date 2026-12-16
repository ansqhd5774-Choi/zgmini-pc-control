import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';

// Run only after both GitHub files and the bot comment have been read back.
// This module never deletes an operational ledger, lease, backup, or older run.
const skipped=code=>({status:'SKIPPED',code});
const samePath=(a,b)=>process.platform==='win32'
 ?path.normalize(a).toLowerCase()===path.normalize(b).toLowerCase()
 :path.normalize(a)===path.normalize(b);
const safeId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{7,79}$/.test(s);
const pathEntryExists=file=>{
 try{fs.lstatSync(file);return true;}
 catch(error){if(error.code==='ENOENT')return false;throw error;}
};

function normalPath(file,kind){
 const stat=fs.lstatSync(file);
 if(stat.isSymbolicLink()||(kind==='directory'?!stat.isDirectory():!stat.isFile()))
  throw Error('UNSAFE_PATH_TYPE');
 return fs.realpathSync(file);
}

function loadJsonFile(file){
 normalPath(file,'file');
 return JSON.parse(fs.readFileSync(file,'utf8'));
}

export function cleanupVerifiedJobTemps({
 root,runId,attempt,seat,issueNumber,report,remoteFilesVerified=false,commentVerified=false,
 developmentDelivery=null
}){
 if(!remoteFilesVerified||!commentVerified)return skipped('REMOTE_RESULT_UNVERIFIED');
 if(!/^\d{1,20}$/.test(String(runId))||!/^\d{1,3}$/.test(String(attempt))||
  !/^[1-6]$/.test(String(seat))||!Number.isSafeInteger(issueNumber)||issueNumber<1)
  return skipped('RUN_IDENTITY_INVALID');
 const jobId=`run-${runId}-${attempt}-seat-${seat}`;
 if(report?.schema!=='ZGMINI_PC_RESULT_V1'||report.jobId!==jobId||
  !safeId(report.requestId)||report.status!=='PASS'||report.firstFail!==null||
  report.protectedStateUnchanged!==true||
  (report.reused===true&&(report.reuseCode!=='DUPLICATE_REUSED_NO_EXECUTION'||!report.prior))||
  report.resourceLeasesRetained===true||!/^([a-f0-9]{40})$/.test(report.actualExecutionSha??''))
  return skipped('NONTERMINAL_OR_UNSAFE_RESULT');

 try{
  const rootReal=fs.realpathSync(root);
  const jobsRoot=path.join(root,'jobs'),reportsRoot=path.join(root,'reports');
  const ledgerRoot=path.join(root,'ledger'),leasesRoot=path.join(root,'leases');
  for(const [dir,name] of [[jobsRoot,'jobs'],[reportsRoot,'reports'],[ledgerRoot,'ledger'],[leasesRoot,'leases']]){
   const real=normalPath(dir,'directory');
   if(!samePath(real,path.join(rootReal,name)))return skipped('UNSAFE_ROOT_LAYOUT');
  }
  // Another execution/upload for the same request or seat must not be cleaned.
  if(pathEntryExists(path.join(leasesRoot,'request-'+report.requestId))||
   pathEntryExists(path.join(leasesRoot,'seat-'+seat)))
   return skipped('ACTIVE_REQUEST_OR_SEAT_LEASE');

  const workspace=path.join(jobsRoot,jobId);
  if(!samePath(normalPath(workspace,'directory'),path.join(rootReal,'jobs',jobId)))
   return skipped('UNSAFE_WORKSPACE_PATH');
  const pointerFile=path.join(reportsRoot,`${runId}-${attempt}-${seat}.json`);
  if(!samePath(normalPath(pointerFile,'file'),path.join(rootReal,'reports',path.basename(pointerFile))))
   return skipped('UNSAFE_POINTER_PATH');
  const pointer=loadJsonFile(pointerFile);
  if(pointer.issueNumber!==issueNumber||pointer.report?.jobId!==jobId||
   pointer.report.requestId!==report.requestId||pointer.report.status!=='PASS'||
   pointer.report.code!==report.code||pointer.report.actualExecutionSha!==report.actualExecutionSha||
   !isDeepStrictEqual(pointer.report,report)||
   !samePath(pointer.workspace??'',workspace)||
   !samePath(pointer.file??'',path.join(workspace,'RESULT.json')))
   return skipped('POINTER_RESULT_MISMATCH');

  const ledgerFile=path.join(ledgerRoot,report.requestId+'.json'),ledger=loadJsonFile(ledgerFile);
  if(!/^[a-f0-9]{64}$/.test(ledger.payloadSha??'')||
   ledger.report?.jobId!==(report.reused===true?report.prior.jobId:jobId)||ledger.report.requestId!==report.requestId||
   ledger.report.status!=='PASS'||ledger.report.code!==report.code||
   ledger.report.protectedStateUnchanged!==true||
   ledger.report.actualExecutionSha!==report.actualExecutionSha)
   return skipped('LEDGER_RESULT_MISMATCH');

  const reused=report.reused===true;
  // Old pointers without private proof remain ineligible for reuse cleanup.
  if(reused&&(pointer.reuseCleanupProof?.payloadSha!==ledger.payloadSha||
   !isDeepStrictEqual(report.prior,ledger.report)||ledger.report.jobId===jobId||
   ledger.report.firstFail!==null||ledger.report.resourceLeasesRetained===true))
   return skipped('LEDGER_REUSE_PROOF_MISMATCH');
  const expected=reused?['RESULT.json','RESULT.txt']:
   ['input.json','worker-result.json','RESULT.json','RESULT.txt'];
  const entries=fs.readdirSync(workspace);
  // This fixed marker is generated only by core-status. Preserve incomplete,
  // unexpected, or unrecognized stage evidence rather than deleting it.
  const coreStage='core-status-readonly-stage.json';
  if(!reused&&report.operation==='core-status'&&entries.includes(coreStage))
   expected.push(coreStage);
  // A proposal is eligible only after independently verified private delivery.
  // Unknown/partial receipts preserve the workspace for reconciliation.
  const proposalName='CLINE_PROPOSAL.json';
  const proposalRun=!reused&&report.operation==='cline-development-proposal';
  if(proposalRun){
   if(developmentDelivery?.status!=='DELIVERED'||
    developmentDelivery.code!=='DEV_PRIVATE_DELIVERY_VERIFIED'||
    developmentDelivery.receiptPersisted!==true||
    developmentDelivery.requestId!==report.requestId||
    developmentDelivery.sha256!==report.result?.proposal?.sha256||
    developmentDelivery.bytes!==report.result?.proposal?.bytes||
    report.result?.proposal?.status!=='PROPOSAL_STORED'||
    report.result?.proposal.fileName!==proposalName||
    report.result?.proposal.proposalOnly!==true||
    !/^[a-f0-9]{64}$/.test(report.result?.proposal.sha256??'')||
    !Number.isSafeInteger(report.result?.proposal.bytes)||
    report.result?.proposal.bytes<=0||report.result?.proposal.bytes>1024*1024)
    return skipped('DEV_PRIVATE_DELIVERY_UNVERIFIED');
   expected.push(proposalName,'CLINE_DELIVERY.json');
  }
  if(entries.length!==expected.length||expected.some(name=>!entries.includes(name)))
   return skipped('WORKSPACE_FILES_UNEXPECTED');
  for(const name of expected){
   const file=path.join(workspace,name);
   if(!samePath(normalPath(file,'file'),path.join(rootReal,'jobs',jobId,name)))
    return skipped('WORKSPACE_FILE_UNSAFE');
  }
  if(proposalRun){
   const privateReceipt=loadJsonFile(path.join(workspace,'CLINE_DELIVERY.json'));
   if(privateReceipt.schema!=='ZGMINI_CLINE_DELIVERY_RECEIPT_V1'||
    privateReceipt.status!=='DELIVERED'||
    privateReceipt.code!=='DEV_PRIVATE_DELIVERY_VERIFIED'||
    privateReceipt.requestId!==report.requestId||
    privateReceipt.sourceSha!==report.requestedSourceSha||
    privateReceipt.sha256!==developmentDelivery.sha256||
    privateReceipt.bytes!==developmentDelivery.bytes||
    privateReceipt.repository!=='ansqhd5774-Choi/zgmini-private-results'||
    privateReceipt.proposalOnly!==true||
    privateReceipt.path!=='cline-development/'+report.requestId+'/'+
     report.requestedSourceSha+'/'+developmentDelivery.sha256+'.json')
    return skipped('DEV_PRIVATE_RECEIPT_MISMATCH');
   const proposalBytes=fs.readFileSync(path.join(workspace,proposalName));
   if(proposalBytes.length!==report.result?.proposal.bytes||
    createHash('sha256').update(proposalBytes).digest('hex')!==report.result?.proposal.sha256)
    return skipped('DEV_PROPOSAL_LOCAL_MISMATCH');
  }
  const result=loadJsonFile(path.join(workspace,'RESULT.json'));
  if(expected.includes(coreStage)&&
   !isDeepStrictEqual(loadJsonFile(path.join(workspace,coreStage)),{stage:'CORE_STATUS_DONE'}))
   return skipped('WORKSPACE_STAGE_UNVERIFIED');
  if(!isDeepStrictEqual(result,report)||
   (!reused&&!isDeepStrictEqual(loadJsonFile(path.join(workspace,'worker-result.json')),report.result)))
   return skipped('WORKSPACE_RESULT_MISMATCH');
  // The engine and uploader derive this text from the same report fields.
  // A differing local copy is evidence to retain, even after remote upload.
  const expectedText=Object.entries(report)
   .filter(([key])=>key!=='result'&&key!=='prior')
   .map(([key,value])=>`${key}=${typeof value==='object'?JSON.stringify(value):value}`)
   .join('\r\n')+'\r\n';
  if(!fs.readFileSync(path.join(workspace,'RESULT.txt')).equals(Buffer.from(expectedText,'utf8')))
   return skipped('WORKSPACE_RESULT_MISMATCH');

  // Remove the pointer last: an interrupted cleanup remains inspectable.
  for(const name of expected)fs.unlinkSync(path.join(workspace,name));
  fs.rmdirSync(workspace);
  fs.unlinkSync(pointerFile);
  return {status:'CLEANED',files:expected.length+1};
 }catch{
  // Fail closed. A cleanup problem cannot turn an already-published report
  // into an execution failure or trigger a repeat of the original operation.
  return skipped('TEMP_CLEANUP_DEFERRED');
 }
}
