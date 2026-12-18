// Read-only evidence boundary. Connector observations are not self-authenticating.
import {notificationIdentity,monitorNotificationMarker,verifyMonitorMailObservation} from './7057-monitor-mail-correlation.mjs';
import {parseMonitorReceiverAuthentication} from './7057-monitor-mail-headers.mjs';
export const notificationAttemptMarker=notificationIdentity.attemptMarker;
export const normalizeMailPreview=notificationIdentity.normalizePreview;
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
