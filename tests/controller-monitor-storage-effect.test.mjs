import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {executeMonitorStorageEffect} from '../tools/monitor-storage-effect.mjs';
const bytes=Buffer.from('fixture'),effect={schema:'ZGMINI_MONITOR_STORAGE_EFFECT_V1',requestId:'12345678-1234-4234-8234-123456789abc',namespace:'alpha',mode:'bootstrap',expectedRevision:'1'.repeat(40),evidenceSha256:createHash('sha256').update(bytes).digest('hex')};
function fixture(){let n=0;return {count:()=>n,ports:{verifyOrigin:()=>true,readAuthenticatedEvidence:()=>({bytes}),claimOnce:()=>({status:'CLAIMED'}),executeVerifiedStorage:()=>{n++;return {status:'RECORDED',revision:'2'.repeat(40),blobSha:'3'.repeat(40),sha256:'4'.repeat(64)};}}};}
test('missing authority blocks',async()=>assert.equal((await executeMonitorStorageEffect({effect,namespace:'alpha'})).code,'STORAGE_AUTHORITY_UNAVAILABLE'));
test('namespace and arbitrary input blocked',async()=>{const f=fixture();for(const e of [{...effect,namespace:'beta'},{...effect,path:'other'}])assert.equal((await executeMonitorStorageEffect({effect:e,namespace:'alpha',ports:f.ports})).status,'BLOCKED');assert.equal(f.count(),0);});
test('evidence mismatch and duplicate claim block',async()=>{const f=fixture();f.ports.readAuthenticatedEvidence=()=>({bytes:Buffer.from('wrong')});assert.equal((await executeMonitorStorageEffect({effect,namespace:'alpha',ports:f.ports})).code,'STORAGE_EVIDENCE_INVALID');f.ports.readAuthenticatedEvidence=()=>({bytes});f.ports.claimOnce=()=>({status:'EXISTS'});assert.equal((await executeMonitorStorageEffect({effect,namespace:'alpha',ports:f.ports})).code,'STORAGE_CLAIM_NOT_ACQUIRED');assert.equal(f.count(),0);});
test('fixture executes once',async()=>{const f=fixture();assert.equal((await executeMonitorStorageEffect({effect,namespace:'alpha',ports:f.ports})).status,'RECORDED');assert.equal(f.count(),1);});
test('uncertain execution not retried',async()=>{const f=fixture();let n=0;f.ports.executeVerifiedStorage=()=>{n++;throw Error('timeout');};assert.equal((await executeMonitorStorageEffect({effect,namespace:'alpha',ports:f.ports})).status,'UNKNOWN');assert.equal(n,1);});
