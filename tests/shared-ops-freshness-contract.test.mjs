import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assessPinnedEvidence,buildSnapshot} from '../tools/shared-ops-snapshot.mjs';
const now='2026-12-21T00:00:00.000Z', observedAt='2026-12-20T00:00:00.000Z', ttl=300000;
const revision='a'.repeat(40);
function fixture(){
 const o={verified:true,observedAt,source:'fixture',value:'policy'};
 const evidencePins={revision};
 const evidenceSha256=createHash('sha256').update(JSON.stringify({id:26,observedAt,pins:evidencePins,source:o.source,value:o.value})).digest('hex');
 o.pinAttestation={authenticated:true,complete:true,checkedAt:now,evidencePins,currentPins:{revision},evidenceSha256};
 return o;
}
for(const [name,mutate,expected] of [
 ['same pin',()=>{},'VALID'],
 ['changed pin',o=>o.pinAttestation.currentPins.revision='b'.repeat(40),'STALE'],
 ['forged digest',o=>o.pinAttestation.evidenceSha256='0'.repeat(64),'STALE'],
 ['incomplete',o=>o.pinAttestation.complete=false,'STALE'],
 ['expired check',o=>o.pinAttestation.checkedAt=observedAt,'STALE'],
 ['unauthenticated',o=>o.pinAttestation.authenticated=false,'STALE'],
 ['missing attestation',o=>delete o.pinAttestation,'STALE']
]){
 test(name,()=>{const o=fixture();mutate(o);assert.equal(buildSnapshot({observations:{26:o},now,maxAgeMs:ttl}).fields[26].status,expected);});
}
test('live state never reuses old observation',()=>{assert.equal(buildSnapshot({observations:{20:fixture()},now,maxAgeMs:ttl}).fields[20].status,'STALE');});
test('historical latest result remains compatible',()=>{const o=fixture();delete o.pinAttestation;assert.equal(buildSnapshot({observations:{15:{...o,latestVerified:true}},now,maxAgeMs:ttl}).fields[15].status,'VALID');});
test('foreign field pin proof cannot override latest historical result',()=>{assert.equal(buildSnapshot({observations:{15:{...fixture(),latestVerified:true}},now,maxAgeMs:ttl}).fields[15].status,'STALE');});
test('change state is independent of proof validity',()=>{const o=fixture();o.pinAttestation.currentPins.revision='b'.repeat(40);assert.deepEqual(assessPinnedEvidence(26,o,now,ttl),{verificationStatus:'VERIFIED',changeStatus:'CHANGED',observationStatus:'FRESH',reusable:false});});

test('invalid supplied pin cannot fall back to fresh observation',()=>{
 const o=fixture();o.observedAt=now;o.pinAttestation.evidenceSha256='0'.repeat(64);
 assert.equal(buildSnapshot({observations:{26:o},now,maxAgeMs:ttl}).fields[26].status,'STALE');
 assert.equal(assessPinnedEvidence(26,o,now,ttl).verificationStatus,'FAILED');
});
test('expired current pin check preserves historical proof validity',()=>{
 const o=fixture();o.pinAttestation.checkedAt=observedAt;
 assert.deepEqual(assessPinnedEvidence(26,o,now,ttl),{verificationStatus:'VERIFIED',changeStatus:'UNKNOWN',observationStatus:'STALE',reusable:false});
});
test('historical-only evidence cannot claim live status',()=>{
 const o={...fixture(),observedAt:now,historicalOnly:true};delete o.pinAttestation;
 assert.equal(buildSnapshot({observations:{20:o},now,maxAgeMs:ttl}).fields[20].status,'STALE');
});
