import {selectIndependentCasIntent} from './independent-cas-watchdog-adapter.mjs';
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
 return {status:result.status,code,issueNumber,requestId:request.requestId,executionAuthorized:false,receipt:final.receipt};
}
