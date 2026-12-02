import {selectIndependentCasIntent,selectIndependentCasIntents} from './independent-cas-watchdog-adapter.mjs';
import {claimIndependentCasReceipt,finalizeIndependentCasReceipt} from './independent-cas-receipt-store.mjs';
const blocked=(code)=>({status:'BLOCKED',code,executionAuthorized:false});
export async function processIndependentCasReadOnly({repository,issues,readerVerified,receiptDirectory,trustedRoot=receiptDirectory,at,observe,verifyTrustedPath=()=>true}={}){
 const selected=selectIndependentCasIntent({repository,issues,readerVerified});
 if(selected.status!=='ADMITTED')return selected;
 if(typeof observe!=='function')return blocked('OBSERVER_UNAVAILABLE');
 const issueNumber=selected.issueNumber,request=selected.request;
 // Re-read the pinned ACL and complete path chain immediately before the durable claim.
 let trusted=false;
 try{trusted=verifyTrustedPath()===true;}catch{}
 if(!trusted)return {status:'BLOCKED',code:'RECEIPT_TRUST_CHANGED_BEFORE_CLAIM',executionAuthorized:false};
 const claim=claimIndependentCasReceipt({directory:receiptDirectory,trustedRoot,request,issueNumber,at});
 // Reconciled terminal receipts are not new observations. Surface their
 // original outcome to batch status and publisher without re-executing.
 if(claim.status==='EXISTING'&&claim.receipt&&
    ['PASS','UNKNOWN','BLOCKED'].includes(claim.receipt.status))
  return {status:claim.receipt.status,code:claim.receipt.code,
   issueNumber,requestId:request.requestId,receipt:claim.receipt,
   replayed:true,executionAuthorized:false};
 if(claim.status!=='CLAIMED')return claim;
 let result;
 try{
  result=await observe({request,identity:{ownerVerified:true,repositoryVerified:true,readerVerified:true}});
  if(!result||!['PASS','UNKNOWN','BLOCKED'].includes(result.status)||result.executionAuthorized!==false)
   result=blocked('OBSERVER_RESULT_INVALID');
 }catch{result={status:'UNKNOWN',code:'OBSERVER_EXCEPTION',executionAuthorized:false};}
 // Observation can take time. Never write a terminal receipt using an ACL/path
 // trust decision made before the observer began.
 trusted=false;
 try{trusted=verifyTrustedPath()===true;}catch{}
 if(!trusted)return {status:'UNKNOWN',code:'RECEIPT_TRUST_CHANGED_AFTER_OBSERVATION',issueNumber,requestId:request.requestId,executionAuthorized:false};
 const code=typeof result.code==='string'&&/^[A-Z0-9_]{1,80}$/.test(result.code)?result.code:'OBSERVER_RESULT_INVALID';
 const final=finalizeIndependentCasReceipt({directory:receiptDirectory,trustedRoot,request,issueNumber,
  status:result.status,code,at:new Date().toISOString(),observation:result.observation});
 if(final.status!=='FINALIZED'&&final.status!=='EXISTING')return {status:'UNKNOWN',code:'RECEIPT_FINALIZE_UNCERTAIN',executionAuthorized:false};
 // The persisted terminal receipt is authoritative even if another poll
 // completed the same claim first. Never report a speculative observer result.
 const persisted=final.receipt;
 if(!persisted||!['PASS','UNKNOWN','BLOCKED'].includes(persisted.status)||
    persisted.issueNumber!==issueNumber||persisted.requestId!==request.requestId)
  return {status:'UNKNOWN',code:'RECEIPT_FINALIZE_UNCERTAIN',executionAuthorized:false};
 return {status:persisted.status,code:persisted.code,issueNumber,
  requestId:request.requestId,executionAuthorized:false,receipt:persisted,
  ...(final.status==='EXISTING'?{replayed:true}:{})};
}

/**
 * Process independently authenticated requests using the existing durable
 * per-request claim/receipt path. Invalid and ambiguous identities never
 * reach the observer. Each failure is scoped to its own Issue.
 */
export async function processIndependentCasReadOnlyBatch(options={}){
 const {repository,issues,readerVerified}=options;
 const selection=selectIndependentCasIntents({repository,issues,readerVerified});
 if(selection.status==='IDLE'||selection.code==='ISSUE_LIST_INVALID')return selection;
 const results=[];
 for(const item of selection.admitted){
  // Bind the selected request to the exact original body. A duplicate Issue
  // number or a mutated body must not silently dispatch a different request.
  const matching=issues.filter(x=>x?.number===item.issueNumber);
  const issue=matching.length===1?matching[0]:null;
  let bound=false;
  try{
   const parsed=JSON.parse(issue?.body??'');
   bound=parsed?.requestId===item.request.requestId&&
    JSON.stringify(parsed)===JSON.stringify(item.request);
  }catch{}
  if(!issue||!bound){
   results.push({status:'BLOCKED',code:'REQUEST_CHANGED_AFTER_SELECTION',issueNumber:item.issueNumber,executionAuthorized:false});
   continue;
  }
  try{
   const result=await processIndependentCasReadOnly({...options,issues:[issue]});
   results.push({...result,issueNumber:item.issueNumber,executionAuthorized:false});
  }catch{
   results.push({status:'UNKNOWN',code:'REQUEST_PROCESSING_EXCEPTION',issueNumber:item.issueNumber,executionAuthorized:false});
  }
 }
 // A batch containing only failed observations is not a successful poll.
 // Keep the individual outcomes so mixed batches remain independently useful.
 const passed=results.filter(x=>x.status==='PASS').length;
 const failed=results.filter(x=>x.status==='UNKNOWN'||x.status==='BLOCKED').length;
 // Rejected requests are failed intake, not a successful batch. A valid
 // request must still run independently when its neighbor is rejected.
 const hasFailures=failed>0||selection.rejected.length>0;
 const status=!results.length?'BLOCKED':hasFailures?'PARTIAL':'PROCESSED';
 const code=!results.length?'NO_VALID_REQUESTS':hasFailures?'BATCH_HAS_FAILURES':'BATCH_PROCESSED';
 return {status,code,results,rejected:selection.rejected,
  counts:{passed,failed,rejected:selection.rejected.length},
  executionAuthorized:false};
}
