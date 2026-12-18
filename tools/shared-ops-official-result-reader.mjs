import {validWriterBundleRefreshObservation} from './independent-cas-writer-observation.mjs';
import {createHash} from 'node:crypto';
import {createRetainedResultReader} from './shared-ops-retained-result-reader.mjs';
import {createIndependentReceiptReader} from './shared-ops-independent-receipt-reader.mjs';
import {createOperationEvidenceReader} from './shared-ops-operation-evidence-reader.mjs';
import {createMaintenanceResultReader} from './shared-ops-maintenance-result-reader.mjs';
import {createGeneralPagedResultReader} from './shared-ops-general-paged-result-reader.mjs';
import {createMaintenanceCommentReader} from './shared-ops-maintenance-comment-reader.mjs';
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const digest=b=>createHash('sha256').update(b).digest('hex');
const need=(ok,code)=>{if(!ok)throw Error(code);};
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const envelope=x=>x&&Object.hasOwn(x,'value')&&x.returnContract?.schema==='ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1'&&['COMPLETE','INCOMPLETE'].includes(x.returnContract.status);
export function createOfficialResultReader({token,repositories,fetchImpl=fetch,authorities={},maxPages=100}={}){
 const base={token,repositories,fetchImpl};
 const retained=createRetainedResultReader({...base,verifyOrigin:authorities.verifyRetainedOrigin});
 const receipt=createIndependentReceiptReader({...base,readProtectedReceipt:authorities.readProtectedReceipt,verifyOrigin:authorities.verifyReceiptOrigin});
 const paged=createOperationEvidenceReader({...base,maxPages,verifyOrigin:authorities.verifyEvidenceOrigin});
 const maintenance=createMaintenanceResultReader({...base,receiptReader:receipt,verifyResultOrigin:authorities.verifyMaintenanceOrigin,readPostcheck:authorities.readPostcheck,verifyEvidenceCompleteness:authorities.verifyMaintenanceEvidenceCompleteness});
 const generalPaged=typeof authorities.verifyGeneralPagedOrigin==='function'?createGeneralPagedResultReader({...base,verifyOrigin:authorities.verifyGeneralPagedOrigin}):null;
 const maintenanceComment=typeof authorities.verifyMaintenanceCommentOrigin==='function'?createMaintenanceCommentReader({...base,receiptReader:receipt,verifyCommentOrigin:authorities.verifyMaintenanceCommentOrigin}):null;
 const pending=new Map();
 async function recover(q){
  const out={schema:'ZGMINI_SHARED_OFFICIAL_RESULT_V1',route:q.route,issueNumber:q.issueNumber,executionStatus:'UNKNOWN',transferStatus:'VERIFIED',evidenceStatus:'UNKNOWN',installationStatus:'UNKNOWN',postcheckStatus:'UNKNOWN',evidenceSha256:null,receiptSha256:null,actualExecutionSha:null,details:null};
  if(q.route==='INDEPENDENT_CAS_WRITER_A'){
   need(typeof authorities.readAuthenticatedWriterBundleReceipt==='function','WRITER_CAS_AUTHORITY_REQUIRED');
   need(hash(q.receiptSha256)&&hash(q.requestBodySha256)&&typeof q.requestId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(q.requestId)&&q.operation==='writer-bundle-refresh-preimage-readonly','WRITER_CAS_INPUT');
   const x=await authorities.readAuthenticatedWriterBundleReceipt({issueNumber:q.issueNumber,requestId:q.requestId,expectedReceiptSha256:q.receiptSha256,expectedRequestBodySha256:q.requestBodySha256});
   const v=x?.receipt;
   need(x?.status==='EXISTING'&&x.executionAuthorized===false&&x.repository==='ansqhd5774-Choi/zgmini-pc-control'&&x.receiptSha256===q.receiptSha256&&x.requestBodySha256===q.requestBodySha256&&x.request?.requestId===q.requestId&&x.request.operation===q.operation&&v?.schema==='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'&&v.issueNumber===q.issueNumber&&v.requestId===q.requestId&&v.executionAuthorized===false&&v.status==='PASS'&&v.code==='WRITER_BUNDLE_REFRESH_PREIMAGE_OBSERVED'&&Number.isFinite(Date.parse(v.at))&&validWriterBundleRefreshObservation(v.observation),'WRITER_CAS_RECEIPT_UNVERIFIED');
   return {...out,executionStatus:'PASS',evidenceStatus:'COMPLETE',receiptSha256:x.receiptSha256,evidenceSha256:x.receiptSha256,details:{request:x.request,observation:v.observation,observedAt:v.at,requestBodySha256:x.requestBodySha256}};
  }
  if(q.route==='GENERAL_PAGED'){
   need(generalPaged,'GENERAL_PAGED_AUTHORITY_REQUIRED');
   const x=await generalPaged.read(q);
   return {...out,executionStatus:x.report.status,evidenceStatus:x.evidenceStatus,evidenceSha256:x.evidenceSha256,actualExecutionSha:x.report.actualExecutionSha,details:x.report};
  }
  if(q.route==='GENERAL_RETAINED'){
   const x=await retained.read(q);
   return {...out,executionStatus:x.report.status,evidenceStatus:'COMPLETE',evidenceSha256:x.evidenceSha256,actualExecutionSha:x.report.actualExecutionSha,details:x.report};
  }
  if(q.route==='INDEPENDENT_B_COMMENT'){
   need(maintenanceComment,'MAINTENANCE_COMMENT_AUTHORITY_REQUIRED');
   const x=await maintenanceComment.read(q);
   return {...out,executionStatus:x.receiptStatus,transferStatus:'SUMMARY_ONLY',evidenceStatus:'INCOMPLETE',evidenceSha256:x.evidenceSha256,receiptSha256:q.receiptSha256,details:x};
  }
  if(q.route==='INDEPENDENT_B'){
   const x=await maintenance.read(q);
   return {...out,executionStatus:x.receiptStatus,evidenceStatus:x.evidenceStatus,installationStatus:x.installationStatus,postcheckStatus:x.postcheckStatus,evidenceSha256:x.evidenceSha256,receiptSha256:q.receiptSha256,details:x};
  }
  const x=await receipt.read({issueNumber:q.issueNumber,grade:'A',expectedSha256:q.receiptSha256});
  Object.assign(out,{executionStatus:x.status,receiptSha256:x.evidenceSha256,actualExecutionSha:x.actualExecutionSha});
  const ref=x.operationEvidenceRef;
  if(ref!==null){
   need(hash(ref.sha256)&&Number.isSafeInteger(ref.bytes)&&ref.bytes>0&&ref.bytes<=32*1024*1024,'OFFICIAL_EVIDENCE_REF');
   if(ref.bytes>=6000){
    const p=await paged.read({issueNumber:q.issueNumber,ref});
    return {...out,evidenceStatus:p.evidenceComplete?'COMPLETE':'INCOMPLETE',evidenceSha256:p.evidenceSha256,details:p.evidence};
   }
   need(envelope(x.operationEvidence),'OFFICIAL_INLINE_UNAVAILABLE');
   const bytes=Buffer.from(JSON.stringify(x.operationEvidence));
   need(bytes.length===ref.bytes&&digest(bytes)===ref.sha256,'OFFICIAL_INLINE_INTEGRITY');
   return {...out,evidenceStatus:x.operationEvidence.returnContract.status,evidenceSha256:ref.sha256,details:x.operationEvidence};
  }
  // A terminal receipt is not proof that technical evidence was returned.
  return out;
 }
 return Object.freeze({read(input){
  need(input&&['GENERAL_RETAINED','GENERAL_PAGED','INDEPENDENT_A','INDEPENDENT_B','INDEPENDENT_B_COMMENT','INDEPENDENT_CAS_WRITER_A'].includes(input.route)&&Number.isSafeInteger(input.issueNumber)&&input.issueNumber>0,'OFFICIAL_ROUTE');
  const keys=input.route==='INDEPENDENT_CAS_WRITER_A'?['route','issueNumber','requestId','operation','receiptSha256','requestBodySha256']:input.route==='INDEPENDENT_B_COMMENT'?['route','issueNumber','receiptSha256','commentId','commentSha256','continuation']:input.route==='GENERAL_PAGED'?['route','issueNumber','repository','revision','expectedSha256','envelopeSha256','requestId','jobId','operation']:input.route==='GENERAL_RETAINED'?['route','issueNumber','repository','revision','expectedSha256','requestId','jobId','operation']:input.route==='INDEPENDENT_A'?['route','issueNumber','receiptSha256']:['route','issueNumber','receiptSha256','revision','resultSha256','continuation'];
  const q=Object.fromEntries(keys.filter(k=>Object.hasOwn(input,k)).map(k=>[k,input[k]]));
  need(Object.values(q).every(v=>['string','number','boolean'].includes(typeof v)),'OFFICIAL_INPUT');
  const key=JSON.stringify(canonical(q));
  if(pending.has(key))return pending.get(key);
  need(pending.size<32,'OFFICIAL_CONCURRENCY_LIMIT');
  const p=Promise.resolve().then(()=>recover(q)).finally(()=>pending.delete(key));
  pending.set(key,p);return p;
 }});
}
