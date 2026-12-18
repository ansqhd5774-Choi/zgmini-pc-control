import test from 'node:test';
import assert from 'node:assert/strict';
import {registerNotificationAttempt} from '../tools/7057-monitor-attempt-register.mjs';
const key='request-1/'+'a'.repeat(40)+'/'+'b'.repeat(64);
function fixture(){let saved,calls=0;const args={key,automationId:'Automation_'+'1'.repeat(32),issueNumber:8048,runId:123,expectedRevision:'a'.repeat(40),io:{createOnlyCAS:async x=>{calls++;if(saved)return {status:'CONFLICT'};saved=x;return {status:'COMMITTED',revision:'c'.repeat(40)};},readPinned:async x=>({revision:x.revision,bytes:saved.bytes})}};return {args,calls:()=>calls,saved:()=>saved};}
test('registration and exact readback',async()=>{const f=fixture(),r=await registerNotificationAttempt(f.args);assert.equal(r.status,'REGISTERED');assert.match(r.record.attemptId,/^[a-f0-9]{32}$/);assert.equal(r.productionAuthenticated,false);assert.equal(f.calls(),1);assert.equal(f.saved().expectedRevision,f.args.expectedRevision);});
test('duplicate blocked',async()=>{const f=fixture();await registerNotificationAttempt(f.args);assert.equal((await registerNotificationAttempt(f.args)).code,'ATTEMPT_CONFLICT');});
test('conflicting proposal uses same slot',async()=>{const f=fixture(),r=await registerNotificationAttempt(f.args);const g=fixture();g.args.key=key.slice(0,-64)+'d'.repeat(64);assert.equal((await registerNotificationAttempt(g.args)).path,r.path);});
test('invalid key no write',async()=>{const f=fixture();f.args.key='bad';assert.equal((await registerNotificationAttempt(f.args)).code,'KEY_INVALID');assert.equal(f.calls(),0);});
test('invalid revision no write',async()=>{const f=fixture();f.args.expectedRevision='main';assert.equal((await registerNotificationAttempt(f.args)).code,'INPUT_INVALID');assert.equal(f.calls(),0);});
test('write uncertainty no retry',async()=>{const f=fixture();let n=0;f.args.io.createOnlyCAS=async()=>{n++;throw Error('timeout')};assert.equal((await registerNotificationAttempt(f.args)).status,'UNKNOWN');assert.equal(n,1);});
test('readback mismatch blocks',async()=>{const f=fixture();f.args.io.readPinned=async x=>({revision:x.revision,bytes:Buffer.from('bad')});assert.equal((await registerNotificationAttempt(f.args)).code,'READBACK_MISMATCH');});
test('readback error blocks',async()=>{const f=fixture();f.args.io.readPinned=async()=>{throw Error('offline')};assert.equal((await registerNotificationAttempt(f.args)).code,'READBACK_FAILED');});
test('same revision cannot prove commit',async()=>{const f=fixture();f.args.io.createOnlyCAS=async()=>({status:'COMMITTED',revision:f.args.expectedRevision});assert.equal((await registerNotificationAttempt(f.args)).status,'UNKNOWN');});
test('distinct random attempts',async()=>{const a=await registerNotificationAttempt(fixture().args),b=await registerNotificationAttempt(fixture().args);assert.notEqual(a.record.attemptId,b.record.attemptId);});
