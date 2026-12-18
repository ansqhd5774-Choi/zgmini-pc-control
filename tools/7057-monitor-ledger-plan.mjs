// Pure append planning; no storage or notification side effects.
import {createHash} from 'node:crypto';
const keyPattern=/^[a-zA-Z0-9-]{1,100}\/[a-f0-9]{40}\/[a-f0-9]{64}$/;
const digest=b=>createHash('sha256').update(b).digest('hex');
function validRecord(r){
 return r&&keyPattern.test(r.key??'')&&Number.isSafeInteger(r.issueNumber)&&r.issueNumber>0&&Number.isSafeInteger(r.runId)&&r.runId>0&&typeof r.receiptId==='string'&&/^[a-zA-Z0-9:_-]{1,200}$/.test(r.receiptId)&&r.notificationStatus==='DELIVERED'&&Number.isFinite(Date.parse(r.deliveredAt));
}
export function planMonitorLedgerAppend({bytes,expectedSha256,blobSha,record,verifyReceipt}={}){
 const fail=code=>({status:'BLOCKED',code});
 if(!Buffer.isBuffer(bytes)||bytes.length>1048576||digest(bytes)!==expectedSha256||! /^[a-f0-9]{40}$/.test(blobSha??''))return fail('SNAPSHOT_INVALID');
 let data;try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return fail('SNAPSHOT_INVALID');}
 if(data?.schema!=='ZGMINI_CLINE_MONITOR_LEDGER_V2'||!Array.isArray(data.records)||!data.records.every(validRecord)||!validRecord(record)||typeof verifyReceipt!=='function')return fail('RECORD_INVALID');
 const prefixes=new Set(),receipts=new Set();
 for(const item of data.records){const prefix=item.key.slice(0,item.key.lastIndexOf('/'));if(prefixes.has(prefix)||receipts.has(item.receiptId))return fail('LEDGER_CONFLICT');prefixes.add(prefix);receipts.add(item.receiptId);}
 try{if(![...data.records,record].every(item=>verifyReceipt(item)===true))return fail('RECEIPT_UNVERIFIED');}catch{return fail('RECEIPT_UNVERIFIED');}
 const prior=data.records.find(x=>x.key.slice(0,x.key.lastIndexOf('/'))===record.key.slice(0,record.key.lastIndexOf('/')));
 if(prior)return prior.key===record.key&&prior.receiptId===record.receiptId&&prior.issueNumber===record.issueNumber&&prior.runId===record.runId&&prior.deliveredAt===record.deliveredAt?{status:'UNCHANGED'}:fail('LEDGER_CONFLICT');
 if(receipts.has(record.receiptId))return fail('LEDGER_CONFLICT');
 const next=Buffer.from(JSON.stringify({schema:data.schema,records:[...data.records,record]})+'\n');
 if(next.length>1048576)return fail('LEDGER_LIMIT');
 return {status:'PLANNED',expectedBlobSha:blobSha,bytes:next,sha256:digest(next)};
}

 // Read-only projection of V2 receipts; verifier must be independently trusted.
export function readVerifiedMonitorLedger({bytes,expectedSha256,verifyReceipt}={}){
 const invalid={complete:false,durableVerified:false,keys:[]};
 if(!Buffer.isBuffer(bytes)||bytes.length>1048576||digest(bytes)!==expectedSha256||typeof verifyReceipt!=='function')return invalid;
 try{
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(data?.schema!=='ZGMINI_CLINE_MONITOR_LEDGER_V2'||!Array.isArray(data.records))return invalid;
  const prefixes=new Set(),receipts=new Set(),keys=[];
  for(const record of data.records){
   if(!validRecord(record)||verifyReceipt(record)!==true)return invalid;
   const prefix=record.key.slice(0,record.key.lastIndexOf('/'));
   if(prefixes.has(prefix)||receipts.has(record.receiptId))return invalid;
   prefixes.add(prefix);receipts.add(record.receiptId);keys.push(record.key);
  }
  return {complete:true,durableVerified:true,keys};
 }catch{return invalid;}
}
