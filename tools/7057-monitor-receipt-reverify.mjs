import {createHash} from 'node:crypto';
import {collectMailEvidence,notificationAttemptMarker} from './7057-monitor-mail-provider.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const time=x=>typeof x==='string'?Date.parse(x):NaN;
const positive=x=>Number.isSafeInteger(x)&&x>0;
// Independent re-observation is not an authenticated attestation.
export async function reverifyReceiptEvidence({evidence,expectedRecipient,expectedSubject,io}={}){
 const fail=code=>({status:'BLOCKED',code,productionAuthenticated:false});
 if(!sha(evidence?.revision)||!digest(evidence?.sha256)||evidence.path!=='monitor/7057/receipts/'+evidence.sha256+'.json'||!['readEvidence','readAttempt','readAutomation','readMail'].every(k=>typeof io?.[k]==='function'))return fail('INPUT_INVALID');
 async function read(fn,path,revision,expected){const r=await fn({path,revision});if(r?.revision!==revision||!Buffer.isBuffer(r.bytes)||r.bytes.length>65536||hash(r.bytes)!==expected)throw Error('PINNED_INVALID');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(r.bytes));}
 let e,a;
 try{
  e=await read(io.readEvidence,evidence.path,evidence.revision,evidence.sha256);
  if(e.schema!=='ZGMINI_MONITOR_RECEIPT_EVIDENCE_V1'||e.productionAuthenticated!==false||!sha(e.attemptRevision)||!digest(e.attemptSha256)||!positive(e.issueNumber)||!positive(e.runId)||typeof e.receiptId!=='string'||!/^gmail:[a-zA-Z0-9_-]{1,100}$/.test(e.receiptId)||!Number.isFinite(time(e.deliveredAt)))return fail('EVIDENCE_INVALID');
  const marker=notificationAttemptMarker(e.key,e.attemptId);
  a=await read(io.readAttempt,'monitor/7057/attempts/'+hash(e.key.slice(0,e.key.lastIndexOf('/')))+'.json',e.attemptRevision,e.attemptSha256);
  if(a.schema!=='ZGMINI_MONITOR_ATTEMPT_V1'||a.marker!==marker||!['key','attemptId','automationId','issueNumber','runId'].every(k=>a[k]===e[k])||!Number.isFinite(time(a.registeredAt)))return fail('ATTEMPT_MISMATCH');
 }catch{return fail('PINNED_EVIDENCE_INVALID');}
 let observation;
 try{observation=await io.readAutomation(e.automationId);}catch{return fail('PROVIDER_READ_FAILED');}
 const r=observation?.run,registered=time(a.registeredAt),started=time(r?.startedAt),created=time(r?.resultCreatedAt),completed=time(r?.completedAt);
 if(r?.contentTruncated!==false||![started,created,completed].every(Number.isFinite)||started<registered||created<started||completed<created)return fail('RUN_TIMING_UNVERIFIED');
 const c=await collectMailEvidence({key:e.key,attemptId:e.attemptId,automationId:e.automationId,runId:e.automationRunId,messageId:e.receiptId.slice(6),expectedRecipient,expectedSubject,io:{readAutomation:async()=>observation,readMail:io.readMail}});
 if(c.status!=='CORRELATED'||!['key','attemptId','automationId','automationRunId','receiptId','deliveredAt'].every(k=>c[k]===e[k]))return fail('CORRELATION_MISMATCH');
 return {status:'REOBSERVED',evidenceSha256:evidence.sha256,key:e.key,issueNumber:e.issueNumber,runId:e.runId,receiptId:e.receiptId,productionAuthenticated:false};
}
