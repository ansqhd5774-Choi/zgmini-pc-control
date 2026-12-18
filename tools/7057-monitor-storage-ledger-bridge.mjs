// Source-only bridge. Provider and snapshot trust must come from installed Receiver.
import {createHash} from 'node:crypto';
import {appendMonitorLedger,bootstrapMonitorLedger} from './7057-monitor-ledger-writer.mjs';
import {createMonitorLedgerGithubWriter} from './7057-monitor-ledger-github-writer.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const blocked=code=>({status:'BLOCKED',code});
const fields=['key','issueNumber','runId','receiptId','notificationStatus','deliveredAt'];
const canonical=r=>JSON.stringify(fields.map(k=>r?.[k]));
export function createVerifiedLedgerExecution({readVerifiedRecord,readTrustedSnapshot,io}={}){
 if(typeof readVerifiedRecord!=='function'||typeof readTrustedSnapshot!=='function'||!io)throw Error('STORAGE_AUTHORITY_UNAVAILABLE');
 return async function executeVerifiedStorage(request,evidenceBytes){
  if(request?.namespace!=='7057'||!['bootstrap','append'].includes(request.mode)||!Buffer.isBuffer(evidenceBytes)||digest(evidenceBytes)!==request.evidenceSha256)return blocked('STORAGE_EFFECT_INVALID');
  let record,snapshot,expectedSha256,verified;
  try{
   // The provider must independently retrieve and authenticate original observations.
   record=await readVerifiedRecord({evidenceSha256:request.evidenceSha256,evidenceBytes:Buffer.from(evidenceBytes)});
   if(!record||Object.keys(record).length!==fields.length||!fields.every(k=>Object.hasOwn(record,k)))return blocked('RECEIPT_UNVERIFIED');
   record=Object.freeze({...record});
   verified=new Set([canonical(record)]);
   if(request.mode==='append'){
    const trusted=await readTrustedSnapshot(request.expectedRevision);
    if(trusted?.revision!==request.expectedRevision||! /^[a-f0-9]{64}$/.test(trusted.sha256??''))return blocked('SNAPSHOT_UNVERIFIED');
    expectedSha256=trusted.sha256;
    const raw=await io.readPinned(request.expectedRevision);
    if(raw?.revision!==request.expectedRevision||!Buffer.isBuffer(raw.bytes)||raw.bytes.length>1048576||digest(raw.bytes)!==expectedSha256)return blocked('SNAPSHOT_UNVERIFIED');
    snapshot={...raw,bytes:Buffer.from(raw.bytes)};
    const ledger=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(snapshot.bytes));
    if(ledger?.schema!=='ZGMINI_CLINE_MONITOR_LEDGER_V2'||!Array.isArray(ledger.records)||ledger.records.length>4096)return blocked('SNAPSHOT_UNVERIFIED');
    for(const prior of ledger.records){
     if(!prior||Object.keys(prior).length!==fields.length||!fields.every(k=>Object.hasOwn(prior,k)))return blocked('RECEIPT_UNVERIFIED');
     const observed=await readVerifiedRecord({priorRecord:Object.freeze({...prior})});
     if(!observed||canonical(observed)!==canonical(prior))return blocked('RECEIPT_UNVERIFIED');
     verified.add(canonical(prior));
    }
   }
  }catch{return blocked('STORAGE_AUTHORITY_UNAVAILABLE');}
  const verifyReceipt=r=>verified.has(canonical(r));
  return request.mode==='bootstrap'?bootstrapMonitorLedger({expectedRevision:request.expectedRevision,record,verifyReceipt,io}):appendMonitorLedger({snapshot,expectedSha256,record,verifyReceipt,io});
 };
}
export function createGithubVerifiedLedgerExecution({token,fetchImpl,readVerifiedRecord,readTrustedSnapshot}={}){
 return createVerifiedLedgerExecution({readVerifiedRecord,readTrustedSnapshot,io:createMonitorLedgerGithubWriter({token,branch:'main',fetchImpl})});
}
