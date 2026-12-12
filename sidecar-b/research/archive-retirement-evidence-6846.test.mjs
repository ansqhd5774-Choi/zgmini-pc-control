import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyArchiveRetirement as classify} from './archive-retirement-evidence-6846.mjs';
const sourceSha='a'.repeat(40),manifestSha256='b'.repeat(64),nativeRunId='12345678-1234-4123-8123-123456789abc',coreCycleId='22345678-1234-4123-8123-123456789abc';
const fixture=()=>({nativeCore:{mode:'NATIVE',status:'PASS',policyEnabled:true,selected:{status:'VERIFIED'},completed:{status:'VERIFIED',lineageVerified:true,cycleStatus:'COMPLETE',collectionExit:0,publicationExit:0,writerStatus:'VERIFIED',allBusinessDataVerified:true,sourceSha,manifestSha256,nativeRunId,coreCycleId}},invocation:{bindingVerified:true,childExit:0,sourceSha,manifestSha256,nativeRunId,coreCycleId},publication:{bindingVerified:true,sourceSha,coreCycleId,cnnObservedArchive:'VERIFIED',cnnCurrentPublication:'VERIFIED',compositeObserved:'UNCHANGED',compositeObservedPublication:'VERIFIED',deferredDays:0}});
test('eligible evidence never grants execution authority',()=>assert.deepEqual(classify(fixture()),{eligible:true,code:'RETIREMENT_EVIDENCE_ELIGIBLE_ONLY',executionAuthorized:false,operationalWrites:0}));
for(const mode of ['LEGACY','LEGACY_WITH_NATIVE_HISTORY'])test(mode,()=>{const f=fixture();f.nativeCore.mode=mode;assert.equal(classify(f).code,'LEGACY_BEHAVIOR_REQUIRED')});
for(const [name,mutate] of [
 ['missing selection',f=>delete f.nativeCore.selected],
 ['unknown native',f=>f.nativeCore.status='STATE_UNKNOWN'],
 ['disabled',f=>f.nativeCore.policyEnabled=false],
 ['partial',f=>f.nativeCore.completed.allBusinessDataVerified=false],
 ['failed child',f=>f.invocation.childExit=2],
 ['failed publication',f=>f.nativeCore.completed.publicationExit=2],
 ['missing invocation',f=>delete f.invocation],
 ['stale cycle',f=>f.invocation.coreCycleId='32345678-1234-4123-8123-123456789abc'],
 ['wrong run',f=>f.invocation.nativeRunId=f.invocation.coreCycleId],
 ['wrong source',f=>f.invocation.sourceSha='c'.repeat(40)],
 ['wrong manifest',f=>f.invocation.manifestSha256='c'.repeat(64)],
 ['missing publication',f=>delete f.publication],
 ['unbound publication',f=>f.publication.bindingVerified=false],
 ['deferred days',f=>f.publication.deferredDays=1],
 ['wrong publication cycle',f=>f.publication.coreCycleId=f.invocation.nativeRunId],
 ['unverified archive',f=>f.publication.cnnObservedArchive='UNKNOWN']
])test(name,()=>{const f=fixture();mutate(f);const r=classify(f);assert.equal(r.eligible,false);assert.equal(r.executionAuthorized,false)});
test('selection can advance during a verified invocation',()=>{const f=fixture();f.nativeCore.selected.sourceSha='d'.repeat(40);assert.equal(classify(f).eligible,true)});
test('missing inputs fail closed',()=>assert.equal(classify().eligible,false));
