// Pure correlation of trusted connector observations; not a credential or transport.
import {createHash} from 'node:crypto';
export function monitorNotificationMarker(key){
 if(typeof key!=='string'||! /^[a-zA-Z0-9-]{1,100}\/[a-f0-9]{40}\/[a-f0-9]{64}$/.test(key))throw Error('KEY_INVALID');
 return 'ZGMINI-7057-'+createHash('sha256').update(key).digest('hex');
}
export function verifyMonitorMailObservation({key,run,mail,expectedRecipient,expectedSubject}={}){
 const fail=code=>({status:'BLOCKED',code});
 let marker;try{marker=monitorNotificationMarker(key);}catch{return fail('KEY_INVALID');}
 if(!run||run.status!=='completed'||typeof run.id!=='string'||!run.id||run.resultRunId!==run.id||typeof run.resultText!=='string'||!run.resultText.startsWith(marker+'\n'))return fail('RUN_UNVERIFIED');
 if(!mail||typeof mail.id!=='string'||! /^[a-zA-Z0-9_-]{1,200}$/.test(mail.id)||mail.from!=='noreply@tm.openai.com'||typeof expectedRecipient!=='string'||!expectedRecipient||mail.to?.length!==1||mail.to[0]!==expectedRecipient||typeof expectedSubject!=='string'||!expectedSubject||mail.subject!==expectedSubject)return fail('MAIL_IDENTITY_MISMATCH');
 // Authentication results must be extracted from the trusted Gmail receiving boundary.
 // Arbitrary message headers or caller assertions are not a production trust source.
 const auth=mail.receiverAuthentication;
 if(auth?.receiver!=='mx.google.com'||auth.spf!=='pass'||auth.dkim!=='pass'||auth.dkimDomain!=='tm.openai.com'||auth.dmarc!=='pass'||auth.fromDomain!=='tm.openai.com')return fail('MAIL_AUTH_UNVERIFIED');
 if(typeof mail.preview!=='string'||!mail.preview.startsWith(marker+'\n'))return fail('MARKER_MISMATCH');
 const completed=Date.parse(run.completedAt),received=Date.parse(mail.receivedAt);
 if(!Number.isFinite(completed)||!Number.isFinite(received)||received<completed||received-completed>3600000)return fail('TIME_MISMATCH');
 return {status:'CORRELATED',key,marker,automationRunId:run.id,receiptId:'gmail:'+mail.id,deliveredAt:new Date(received).toISOString(),productionAuthenticated:false};
}
