// Shared consistency contract; no provider access or authorization.
export function bindReobservedReceipt(identity,receipt){
 const fail=()=>({status:'BLOCKED',code:'RECEIPT_JOB_MISMATCH',productionAuthenticated:false});
 if(!/^[a-zA-Z0-9-]{1,100}\/[a-f0-9]{40}\/[a-f0-9]{64}$/.test(identity?.key??'')||!Number.isSafeInteger(identity.issueNumber)||identity.issueNumber<1||!Number.isSafeInteger(identity.runId)||identity.runId<1)return fail();
 if(receipt?.status!=='REOBSERVED'||receipt.productionAuthenticated!==false||receipt.key!==identity.key||receipt.issueNumber!==identity.issueNumber||receipt.runId!==identity.runId||!/^gmail:[a-zA-Z0-9_-]{1,100}$/.test(receipt.receiptId??'')||! /^[a-f0-9]{64}$/.test(receipt.evidenceSha256??''))return fail();
 return {status:'BOUND',key:identity.key,issueNumber:identity.issueNumber,runId:identity.runId,receiptId:receipt.receiptId,evidenceSha256:receipt.evidenceSha256,productionAuthenticated:false};
}
