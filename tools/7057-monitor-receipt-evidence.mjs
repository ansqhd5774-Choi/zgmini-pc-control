import {createHash} from 'node:crypto';
import {notificationAttemptMarker} from './7057-monitor-mail-provider.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const time=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const positive=x=>Number.isSafeInteger(x)&&x>0;
// Stores correlation evidence only; never grants delivery authority.
export async function storeReceiptEvidence({attempt,correlation,expectedRevision,io}={}){
 const blocked=code=>({status:'BLOCKED',code});
 if(!sha(expectedRevision)||!sha(attempt?.revision)||! /^[a-f0-9]{64}$/.test(attempt?.sha256??'')||typeof io?.readAttempt!=='function'||typeof io?.createOnlyCAS!=='function'||typeof io?.readPinned!=='function')return blocked('INPUT_INVALID');
 let bytes;try{const r=await io.readAttempt({path:attempt.path,revision:attempt.revision});if(r?.revision!==attempt.revision||!Buffer.isBuffer(r.bytes)||r.bytes.length>65536||hash(r.bytes)!==attempt.sha256)return blocked('ATTEMPT_INVALID');bytes=r.bytes;}catch{return blocked('ATTEMPT_READ_FAILED');}
 let a;try{a=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(a.schema!=='ZGMINI_MONITOR_ATTEMPT_V1'||a.marker!==notificationAttemptMarker(a.key,a.attemptId)||attempt.path!=='monitor/7057/attempts/'+hash(a.key.slice(0,a.key.lastIndexOf('/')))+'.json'||!positive(a.issueNumber)||!positive(a.runId)||!time(a.registeredAt))return blocked('ATTEMPT_INVALID');}catch{return blocked('ATTEMPT_INVALID');}
 const c=correlation;
 if(c?.status!=='CORRELATED'||c.productionAuthenticated!==false||c.key!==a.key||c.attemptId!==a.attemptId||c.marker!==a.marker||c.automationId!==a.automationId||typeof c.automationRunId!=='string'||! /^[a-zA-Z0-9-]{1,100}$/.test(c.automationRunId)||typeof c.receiptId!=='string'||! /^gmail:[a-zA-Z0-9_-]{1,100}$/.test(c.receiptId)||!time(c.deliveredAt)||Date.parse(c.deliveredAt)<Date.parse(a.registeredAt))return blocked('CORRELATION_INVALID');
 const record={schema:'ZGMINI_MONITOR_RECEIPT_EVIDENCE_V1',key:a.key,issueNumber:a.issueNumber,runId:a.runId,attemptId:a.attemptId,attemptRevision:attempt.revision,attemptSha256:attempt.sha256,automationId:a.automationId,automationRunId:c.automationRunId,receiptId:c.receiptId,deliveredAt:c.deliveredAt,productionAuthenticated:false};
 const payload=Buffer.from(JSON.stringify(record)+'\n'),digest=hash(payload),path='monitor/7057/receipts/'+digest+'.json';
 let result;try{result=await io.createOnlyCAS({path,expectedRevision,bytes:Buffer.from(payload)});}catch{return {status:'UNKNOWN',code:'WRITE_UNKNOWN'};}
 if(result?.status==='CONFLICT')return blocked('EVIDENCE_CONFLICT');
 if(result?.status!=='COMMITTED'||!sha(result.revision)||result.revision===expectedRevision)return {status:'UNKNOWN',code:'WRITE_UNKNOWN'};
 try{const r=await io.readPinned({path,revision:result.revision});if(r?.revision!==result.revision||!Buffer.isBuffer(r.bytes)||!r.bytes.equals(payload))return {status:'UNKNOWN',code:'READBACK_MISMATCH'};}catch{return {status:'UNKNOWN',code:'READBACK_FAILED'};}
 return {status:'EVIDENCE_STORED',path,revision:result.revision,sha256:digest,productionAuthenticated:false};
}
