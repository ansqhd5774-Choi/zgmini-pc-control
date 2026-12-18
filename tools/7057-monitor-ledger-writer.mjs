// Source-only CAS orchestration. No production credentials or default writer.
import {createHash} from 'node:crypto';
import {planMonitorLedgerAppend} from './7057-monitor-ledger-plan.mjs';
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const valid=s=>s&&Buffer.isBuffer(s.bytes)&&s.bytes.length<=1048576&&blob(s.bytes)===s.blobSha&&/^[a-f0-9]{40}$/.test(s.revision??'');
export async function appendMonitorLedger({snapshot,expectedSha256,record,verifyReceipt,io}={}){
 if(!valid(snapshot)||typeof io?.compareAndSwap!=='function'||typeof io?.readPinned!=='function')return {status:'BLOCKED',code:'WRITER_INPUT_INVALID'};
 const plan=planMonitorLedgerAppend({bytes:snapshot.bytes,blobSha:snapshot.blobSha,expectedSha256,record,verifyReceipt});
 if(plan.status!=='PLANNED')return plan;
 const expectedBlob=blob(plan.bytes);
 let result;
 try{result=await io.compareAndSwap({expectedBlobSha:snapshot.blobSha,expectedRevision:snapshot.revision,bytes:Buffer.from(plan.bytes)});}
 catch{return {status:'UNKNOWN',code:'CAS_OUTCOME_UNKNOWN'};}
 if(result?.status==='CONFLICT')return {status:'BLOCKED',code:'CAS_CONFLICT'};
 if(result?.status!=='COMMITTED'||result.blobSha!==expectedBlob||! /^[a-f0-9]{40}$/.test(result.revision??'')||result.revision===snapshot.revision)return {status:'UNKNOWN',code:'CAS_OUTCOME_UNKNOWN'};
 let readback;
 try{readback=await io.readPinned(result.revision);}catch{return {status:'UNKNOWN',code:'READBACK_FAILED'};}
 if(!valid(readback)||readback.revision!==result.revision||readback.blobSha!==expectedBlob||!readback.bytes.equals(plan.bytes))return {status:'UNKNOWN',code:'READBACK_MISMATCH'};
 return {status:'RECORDED',revision:result.revision,blobSha:expectedBlob,sha256:plan.sha256};
}

export async function bootstrapMonitorLedger({expectedRevision,record,verifyReceipt,io}={}){
 if(!/^[a-f0-9]{40}$/.test(expectedRevision??'')||typeof io?.bootstrapInventory!=='function'||typeof io?.readPinned!=='function')return {status:'BLOCKED',code:'WRITER_INPUT_INVALID'};
 // Empty bytes are an in-memory planning seed only, never a stored ledger.
 const seed=Buffer.from(JSON.stringify({schema:'ZGMINI_CLINE_MONITOR_LEDGER_V2',records:[]})+'\n');
 const plan=planMonitorLedgerAppend({bytes:seed,expectedSha256:createHash('sha256').update(seed).digest('hex'),blobSha:blob(seed),record,verifyReceipt});
 if(plan.status!=='PLANNED')return plan;
 const expectedBlob=blob(plan.bytes);
 let result;
 try{result=await io.bootstrapInventory({expectedRevision,bytes:Buffer.from(plan.bytes),verifyReceipt});}catch{return {status:'UNKNOWN',code:'CAS_OUTCOME_UNKNOWN'};}
 if(result?.status==='CONFLICT')return {status:'BLOCKED',code:'CAS_CONFLICT'};
 if(result?.status==='BLOCKED')return {status:'BLOCKED',code:'BOOTSTRAP_REJECTED'};
 if(result?.status!=='COMMITTED'||result.blobSha!==expectedBlob||! /^[a-f0-9]{40}$/.test(result.revision??'')||result.revision===expectedRevision)return {status:'UNKNOWN',code:'CAS_OUTCOME_UNKNOWN'};
 let readback;
 try{readback=await io.readPinned(result.revision);}catch{return {status:'UNKNOWN',code:'READBACK_FAILED'};}
 if(!valid(readback)||readback.revision!==result.revision||readback.blobSha!==expectedBlob||!readback.bytes.equals(plan.bytes))return {status:'UNKNOWN',code:'READBACK_MISMATCH'};
 return {status:'RECORDED',revision:result.revision,blobSha:expectedBlob,sha256:plan.sha256};
}
