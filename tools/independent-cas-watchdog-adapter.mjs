import {admitIndependentCas} from './independent-cas-intake.mjs';
import {validWriterObservation,validWriterBundleRefreshObservation} from './independent-cas-writer-observation.mjs';
import {validControllerBObservation} from './independent-controller-b-observation.mjs';
const validObservationForRequest=(request,observation)=>request?.operation==='writer-install-preimage-readonly'?validWriterObservation(observation):request?.operation==='writer-bundle-refresh-preimage-readonly'?validWriterBundleRefreshObservation(observation):request?.operation==='controller-b-policy-readonly'?validControllerBObservation(observation):false;
const safe=(status,code)=>({status,code,executionAuthorized:false});
export function selectIndependentCasIntent({repository,issues,readerVerified}={}){
 if(!Array.isArray(issues)||issues.length>1000)return safe('BLOCKED','ISSUE_LIST_INVALID');
 const matches=issues.filter(x=>x?.title==='pc-independent-cas-readonly');
 if(matches.length===0)return safe('IDLE','NO_REQUEST');
 if(matches.length!==1)return safe('BLOCKED','MULTIPLE_REQUESTS');
 const admitted=admitIndependentCas({repository,issue:matches[0],readerVerified});
 if(!admitted.accepted)return safe('BLOCKED','REQUEST_REJECTED');
 return {status:'ADMITTED',issueNumber:admitted.issueNumber,request:admitted.request,
  executionAuthorized:false};
}
export function classifyIndependentCasReceipt({receipt,request,issueNumber}={}){
 if(!receipt)return safe('NEW','NO_RECEIPT');
 if(receipt.schema!=='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'||
    receipt.requestId!==request?.requestId||receipt.issueNumber!==issueNumber||
    receipt.executionAuthorized!==false||
    !['RUNNING','PASS','UNKNOWN','BLOCKED'].includes(receipt.status))
  return safe('BLOCKED','RECEIPT_IDENTITY_MISMATCH');
 if(receipt.status==='RUNNING')return safe('UNKNOWN','INTERRUPTED_REQUEST_REQUIRES_RECONCILIATION');
 if(Object.hasOwn(receipt,'observation')&&!validObservationForRequest(request,receipt.observation))
  return safe('BLOCKED','RECEIPT_OPERATION_OBSERVATION_MISMATCH');
 return safe('EXISTING','DO_NOT_REEXECUTE');
}
export function makeIndependentCasReceipt({request,issueNumber,status,code,at,observation}={}){
 if(!request?.requestId||!Number.isSafeInteger(issueNumber)||issueNumber<1||
    !['RUNNING','PASS','UNKNOWN','BLOCKED'].includes(status)||
    typeof code!=='string'||!/^[A-Z0-9_]{1,80}$/.test(code)||
    typeof at!=='string'||!Number.isFinite(Date.parse(at)))return null;
 if(observation!==undefined&&(status==='RUNNING'||!validObservationForRequest(request,observation)))return null;
 return {schema:'ZGMINI_INDEPENDENT_CAS_RECEIPT_V1',requestId:request.requestId,
  issueNumber,status,code,at,executionAuthorized:false,...(observation===undefined?{}:{observation})};
}

/**
 * Independently validate every matching Issue without granting execution rights.
 * The caller must acquire a durable per-request claim before observing anything.
 * Ambiguous request IDs are rejected rather than arbitrarily selecting a winner.
 */
export function selectIndependentCasIntents({repository,issues,readerVerified}={}){
 if(!Array.isArray(issues)||issues.length>1000)return {status:'BLOCKED',code:'ISSUE_LIST_INVALID',admitted:[],rejected:[],executionAuthorized:false};
 const matches=issues.filter(x=>x?.title==='pc-independent-cas-readonly'&&!x.pull_request);
 if(matches.length===0)return {status:'IDLE',code:'NO_REQUEST',admitted:[],rejected:[],executionAuthorized:false};
 const candidates=[],rejected=[];
 for(const issue of matches){
  const admission=admitIndependentCas({repository,issue,readerVerified});
  if(!admission.accepted){
   rejected.push({issueNumber:Number.isSafeInteger(issue?.number)?issue.number:null,code:'REQUEST_REJECTED'});
   continue;
  }
  candidates.push({issueNumber:admission.issueNumber,request:admission.request,executionAuthorized:false});
 }
 const idCounts=new Map(),issueCounts=new Map();
 for(const item of candidates){
  idCounts.set(item.request.requestId,(idCounts.get(item.request.requestId)??0)+1);
  issueCounts.set(item.issueNumber,(issueCounts.get(item.issueNumber)??0)+1);
 }
 const admitted=[];
 for(const item of candidates){
  if(idCounts.get(item.request.requestId)!==1||issueCounts.get(item.issueNumber)!==1)
   rejected.push({issueNumber:item.issueNumber,code:'DUPLICATE_REQUEST_IDENTITY'});
  else admitted.push(item);
 }
 admitted.sort((a,b)=>a.issueNumber-b.issueNumber);
 return {status:admitted.length?'ADMITTED':'BLOCKED',code:admitted.length?'REQUESTS_VALIDATED':'NO_VALID_REQUESTS',admitted,rejected,executionAuthorized:false};
}
