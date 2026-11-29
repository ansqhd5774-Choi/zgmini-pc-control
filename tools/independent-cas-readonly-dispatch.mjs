import {selectIndependentCasIntent} from './independent-cas-watchdog-adapter.mjs';
import {claimIndependentCasReceipt,finalizeIndependentCasReceipt} from './independent-cas-receipt-store.mjs';
const blocked=(code)=>({status:'BLOCKED',code,executionAuthorized:false});
export async function processIndependentCasReadOnly({repository,issues,readerVerified,receiptDirectory,trustedRoot=receiptDirectory,at,observe}={}){
 const selected=selectIndependentCasIntent({repository,issues,readerVerified});
 if(selected.status!=='ADMITTED')return selected;
 if(typeof observe!=='function')return blocked('OBSERVER_UNAVAILABLE');
 const issueNumber=selected.issueNumber,request=selected.request;
 const claim=claimIndependentCasReceipt({directory:receiptDirectory,trustedRoot,request,issueNumber,at});
 if(claim.status!=='CLAIMED')return claim;
 let result;
 try{
  result=await observe({request,identity:{ownerVerified:true,repositoryVerified:true,readerVerified:true}});
  if(!result||!['PASS','UNKNOWN','BLOCKED'].includes(result.status)||result.executionAuthorized!==false)
   result=blocked('OBSERVER_RESULT_INVALID');
 }catch{result={status:'UNKNOWN',code:'OBSERVER_EXCEPTION',executionAuthorized:false};}
 const code=typeof result.code==='string'&&/^[A-Z0-9_]{1,80}$/.test(result.code)?result.code:'OBSERVER_RESULT_INVALID';
 const final=finalizeIndependentCasReceipt({directory:receiptDirectory,trustedRoot,request,issueNumber,
  status:result.status,code,at:new Date().toISOString()});
 if(final.status!=='FINALIZED'&&final.status!=='EXISTING')return {status:'UNKNOWN',code:'RECEIPT_FINALIZE_UNCERTAIN',executionAuthorized:false};
 return {status:result.status,code,issueNumber,requestId:request.requestId,executionAuthorized:false,receipt:final.receipt};
}
