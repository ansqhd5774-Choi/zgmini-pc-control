// Read-only evidence boundary. Connector observations are not self-authenticating.
import {createHash} from 'node:crypto';
import {monitorNotificationMarker,verifyMonitorMailObservation} from './7057-monitor-mail-correlation.mjs';
import {parseMonitorReceiverAuthentication} from './7057-monitor-mail-headers.mjs';
export function notificationAttemptMarker(key,attemptId){
 const base=monitorNotificationMarker(key);
 if(typeof attemptId!=='string'||! /^[a-f0-9]{32}$/.test(attemptId))throw Error('ATTEMPT_INVALID');
 return 'ZGMINI-7057-'+createHash('sha256').update(base+'\n'+attemptId).digest('hex');
}
export function normalizeMailPreview(body,marker){
 if(typeof body!=='string'||body.length>1048576)return null;
 // Only the first nonempty result line, optionally following the known mail wrapper.
 const lines=body.replace(/\r\n/g,'\n').split('\n').map(x=>x.trim()).filter(Boolean);
 if(lines[0]?.startsWith('[ChatGPT]('))lines.shift();
 if(lines[0]==='#7057 결과 감시')lines.shift();
 const first=lines[0]??'';
 if(first!==marker&&!first.startsWith(marker+' '))return null;
 return marker+'\n';
}
export async function collectMailEvidence({key,attemptId,automationId,runId,messageId,expectedRecipient,expectedSubject,io}={}){
 const blocked=code=>({status:'BLOCKED',code,productionAuthenticated:false});
 let marker;try{marker=notificationAttemptMarker(key,attemptId);}catch{return blocked('ATTEMPT_INVALID');}
 if(!automationId||!runId||!messageId||typeof io?.readAutomation!=='function'||typeof io?.readMail!=='function')return blocked('PROVIDER_UNAVAILABLE');
 let a,m;try{a=await io.readAutomation(automationId);m=await io.readMail(messageId);}catch{return blocked('PROVIDER_READ_FAILED');}
 if(a?.id!==automationId||a?.run?.id!==runId||a.run.resultRunId!==runId||a.run.status!=='completed'||typeof a.run.resultText!=='string'||!a.run.resultText.startsWith(marker+'\n')||m?.id!==messageId)return blocked('IDENTITY_MISMATCH');
 const preview=normalizeMailPreview(m.body,marker);
 if(!preview)return blocked('MARKER_MISMATCH');
 const base=monitorNotificationMarker(key);
 const result=verifyMonitorMailObservation({key,expectedRecipient,expectedSubject,run:{...a.run,resultText:base+'\n'},mail:{...m,preview:base+'\n',receiverAuthentication:parseMonitorReceiverAuthentication(m.rawMime)}});
 if(result.status!=='CORRELATED')return result;
 return {...result,marker,attemptId,automationId,productionAuthenticated:false};
}
