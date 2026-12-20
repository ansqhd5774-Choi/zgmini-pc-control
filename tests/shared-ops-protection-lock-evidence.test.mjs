import test from 'node:test';
import assert from 'node:assert/strict';
import {createProtectionLockEvidenceCollector} from '../tools/shared-ops-protection-lock-evidence.mjs';
const now='2026-12-20T12:00:00.000Z',a='a'.repeat(64),b='b'.repeat(64);
const p=()=>({authenticated:true,publicationAllowed:true,latestVerified:true,evidenceSha256:a,observedAt:now,records:Object.fromEntries(['config-json','quota-runner','run-local','core-task','korea-task','retired-iran-task'].map(k=>[k,k==='retired-iran-task'?{approvalVerified:true,approvedState:'APPROVED_RETIRED_ABSENT',actualState:'APPROVED_RETIRED_ABSENT',absenceVerified:true}:{approvalVerified:true,approvedSha256:a,actualSha256:a}]))});
const l=()=>({authenticated:true,publicationAllowed:true,latestVerified:true,evidenceSha256:b,observedAt:now,records:Object.fromEntries(['controller-install','pc-job-heavy-memory','result-upload','writer-source'].map(k=>[k,{ownershipVerified:true,readbackVerified:true,state:'RELEASED'}]))});
const collect=(x,y)=>createProtectionLockEvidenceCollector({readProtection:async()=>x,readLocks:async()=>y}).collect({now,maxAgeMs:300000});
test('complete authenticated scopes',async()=>assert.deepEqual(Object.keys(await collect(p(),l())),['17','22']));
test('approved hash drift is reported, never protected',async()=>{const x=p();x.records['core-task'].actualSha256=b;assert.equal((await collect(x,l()))[17].value.rows.find(r=>r.key==='core-task').state,'UNPROTECTED');});
for(const [name,mutate] of [['missing',x=>delete x.records['core-task']],['unapproved',x=>x.records['core-task'].approvalVerified=false],['expired',x=>x.observedAt='2026-12-20T11:54:00.000Z'],['unauthenticated',x=>x.authenticated=false],['superseded',x=>x.latestVerified=false],['invalid digest',x=>x.evidenceSha256='bad']]){
 test(name+' protection isolated',async()=>{const x=p();mutate(x);assert.deepEqual(Object.keys(await collect(x,l())),['22']);});
}
test('partial lock evidence rejected',async()=>{const y=l();delete y.records['result-upload'];assert.deepEqual(Object.keys(await collect(p(),y)),['17']);});
test('candidate clear is not release',async()=>{const y=l();y.records['writer-source'].state='CANDIDATE_CLEAR_NOT_AUTHORIZED';assert.deepEqual(Object.keys(await collect(p(),y)),['17']);});
test('unverified owner rejected',async()=>{const y=l();y.records['controller-install'].ownershipVerified=false;assert.deepEqual(Object.keys(await collect(p(),y)),['17']);});

test('retired Iran absence must be independently verified',async()=>{const x=p();x.records['retired-iran-task'].absenceVerified=false;assert.deepEqual(Object.keys(await collect(x,l())),['22']);});
test('retired Iran hash cannot substitute for absence',async()=>{const x=p();x.records['retired-iran-task']={approvalVerified:true,approvedSha256:a,actualSha256:a};assert.deepEqual(Object.keys(await collect(x,l())),['22']);});
