import {randomBytes,createHash} from 'node:crypto';
import {notificationAttemptMarker} from './7057-monitor-mail-provider.mjs';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=b=>createHash('sha256').update(b).digest('hex');
// Separate record owner only. IO must enforce branch-head CAS and create-only semantics.
export async function registerNotificationAttempt({key,automationId,issueNumber,runId,expectedRevision,io}={}){
 const blocked=code=>({status:'BLOCKED',code});
 if(!sha(expectedRevision)||typeof automationId!=='string'||!/^Automation_[a-f0-9]{32}$/.test(automationId)||!Number.isSafeInteger(issueNumber)||issueNumber<1||!Number.isSafeInteger(runId)||runId<1||typeof io?.createOnlyCAS!=='function'||typeof io?.readPinned!=='function')return blocked('INPUT_INVALID');
 const attemptId=randomBytes(16).toString('hex');
 let marker;try{marker=notificationAttemptMarker(key,attemptId);}catch{return blocked('KEY_INVALID');}
 // One pending attempt per request/source, including conflicting proposal hashes.
 const slot=hash(key.slice(0,key.lastIndexOf('/')));
 const path='monitor/7057/attempts/'+slot+'.json';
 const record={schema:'ZGMINI_MONITOR_ATTEMPT_V1',key,attemptId,marker,automationId,issueNumber,runId,registeredAt:new Date().toISOString()};
 const bytes=Buffer.from(JSON.stringify(record)+'\n');
 let result;try{result=await io.createOnlyCAS({path,expectedRevision,bytes:Buffer.from(bytes)});}catch{return {status:'UNKNOWN',code:'WRITE_UNKNOWN'};}
 if(result?.status==='CONFLICT')return blocked('ATTEMPT_CONFLICT');
 if(result?.status!=='COMMITTED'||!sha(result.revision)||result.revision===expectedRevision)return {status:'UNKNOWN',code:'WRITE_UNKNOWN'};
 let read;try{read=await io.readPinned({path,revision:result.revision});}catch{return {status:'UNKNOWN',code:'READBACK_FAILED'};}
 if(read?.revision!==result.revision||!Buffer.isBuffer(read.bytes)||!read.bytes.equals(bytes))return {status:'UNKNOWN',code:'READBACK_MISMATCH'};
 return {status:'REGISTERED',record,path,revision:result.revision,sha256:hash(bytes),productionAuthenticated:false};
}
