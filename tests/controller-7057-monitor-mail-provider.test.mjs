import test from 'node:test';
import assert from 'node:assert/strict';
import {notificationAttemptMarker,normalizeMailPreview,collectMailEvidence} from '../tools/7057-monitor-mail-provider.mjs';
const key='request-1/'+'a'.repeat(40)+'/'+'b'.repeat(64),attemptId='1'.repeat(32),marker=notificationAttemptMarker(key,attemptId);
const raw='Authentication-Results: mx.google.com; dkim=pass header.i=@tm.openai.com; spf=pass; dmarc=pass header.from=tm.openai.com\r\n\r\nbody';
function fixture(){const a={id:'automation-1',run:{id:'run-1',resultRunId:'run-1',status:'completed',resultText:marker+'\nresult',completedAt:'2026-12-18T00:00:00Z'}},m={id:'mail-1',from:'noreply@tm.openai.com',to:['fixture@example.com'],subject:'[Task Update] fixture',body:'[ChatGPT](https://example.invalid)\n\n#7057 결과 감시\n\n'+marker+' result...',rawMime:raw,receivedAt:'2026-12-18T00:00:07Z'};return {a,m,args:{key,attemptId,automationId:a.id,runId:a.run.id,messageId:m.id,expectedRecipient:m.to[0],expectedSubject:m.subject,io:{readAutomation:async()=>a,readMail:async()=>m}}};}
test('attempt markers differ',()=>assert.notEqual(marker,notificationAttemptMarker(key,'2'.repeat(32))));
test('invalid attempt rejected',()=>assert.throws(()=>notificationAttemptMarker(key,'bad')));
test('known wrapper normalized',()=>assert.equal(normalizeMailPreview(fixture().m.body,marker),marker+'\n'));
test('marker buried in body rejected',()=>assert.equal(normalizeMailPreview('other\n'+marker,marker),null));
test('marker suffix rejected',()=>assert.equal(normalizeMailPreview(marker+'x',marker),null));
test('correlation cannot authorize production',async()=>{const r=await collectMailEvidence(fixture().args);assert.equal(r.status,'CORRELATED');assert.equal(r.productionAuthenticated,false);});
test('wrong automation rejected',async()=>{const f=fixture();f.a.id='other';assert.equal((await collectMailEvidence(f.args)).code,'IDENTITY_MISMATCH');});
test('wrong run rejected',async()=>{const f=fixture();f.a.run.resultRunId='other';assert.equal((await collectMailEvidence(f.args)).code,'IDENTITY_MISMATCH');});
test('wrong mail rejected',async()=>{const f=fixture();f.m.id='other';assert.equal((await collectMailEvidence(f.args)).code,'IDENTITY_MISMATCH');});
test('wrong attempt rejected',async()=>{const f=fixture();f.args.attemptId='2'.repeat(32);assert.equal((await collectMailEvidence(f.args)).code,'IDENTITY_MISMATCH');});
test('missing authentication rejected',async()=>{const f=fixture();f.m.rawMime='';assert.equal((await collectMailEvidence(f.args)).code,'MAIL_AUTH_UNVERIFIED');});
test('provider failure blocks',async()=>{const f=fixture();f.args.io.readMail=async()=>{throw Error('offline')};assert.equal((await collectMailEvidence(f.args)).code,'PROVIDER_READ_FAILED');});

import {createNotificationIdentity} from '../tools/monitor-notification-identity.mjs';
import {createHash} from 'node:crypto';
test('legacy notification identity remains byte identical',()=>{
 const base='ZGMINI-7057-'+createHash('sha256').update(key).digest('hex');
 assert.equal(marker,'ZGMINI-7057-'+createHash('sha256').update(base+'\n'+attemptId).digest('hex'));
});
test('independent monitor namespaces reuse identical code without cross correlation',()=>{
 const a=createNotificationIdentity({namespace:'MONITOR-A',heading:'Monitor A'}),b=createNotificationIdentity({namespace:'MONITOR-B',heading:'Monitor B'});
 const x=a.attemptMarker(key,attemptId),y=b.attemptMarker(key,attemptId);
 assert.notEqual(x,y);assert.equal(a.normalizePreview('Monitor A\n'+x,x),x+'\n');assert.equal(b.normalizePreview('Monitor B\n'+y,y),y+'\n');assert.equal(a.normalizePreview('Monitor B\n'+y,y),null);assert.equal(b.normalizePreview('Monitor A\n'+x,x),null);
});
test('invalid namespace and multiline heading rejected',()=>{
 assert.throws(()=>createNotificationIdentity({namespace:'../bad',heading:'A'}));assert.throws(()=>createNotificationIdentity({namespace:'VALID',heading:'A\nB'}));
});
