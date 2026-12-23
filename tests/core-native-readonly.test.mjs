import {createHash} from 'node:crypto';
import test from 'node:test';import assert from 'node:assert/strict';import {classifyNativeCompleted,assertNativeTaskBinding} from '../controller/core-native-readonly.mjs';import {projectNativeCoreDiagnostic} from '../tools/independent-cas-watchdog-runtime.mjs';
const id='12345678-1234-4234-8234-123456789abc',source='a'.repeat(40),hash='b'.repeat(64),start='2026-12-06T00:00:00.000Z',end='2026-12-06T00:01:00.000Z';
function fixture(){const names=['local-cycle.mjs','core-cycle-id.mjs','core-origin-runtime.mjs','core-origin-wmi.mjs'],identity={status:'VERIFIED',sourceSha:source,manifestSha256:hash,files:names.map(n=>({path:'scripts/pc-writer/'+n,sha256:hash}))};const cycle={lane:'core',coreCycleId:id,coreCheckoutSourceSha:source,coreProcessPid:42,coreParentPid:41,coreNodeCreatedAtMs:Date.parse(start),coreCycleStartedAt:start,at:end,coreOriginEvidence:'TASK_ENGINE_WMI_CAPTURED_AT_START',coreOriginCode:'CORE_TASK_ENGINE_CAPTURED_AT_START',coreEntrypointSha256:hash,coreProofFileSha256:Object.fromEntries(names.slice(1).map(n=>[n,hash])),status:'PUBLICATION_NOT_VERIFIED',collectionExit:0,publicationExit:1,coreReleaseExecution:{schema:'ZGMINI_CORE_RELEASE_EXECUTION_V1',pid:42,launcherPid:41,createdAtMs:Date.parse(start),runId:id,nativeOriginVerified:true,coreRelease:{source}},coreResultLineage:{status:'VERIFIED',coreCycleId:id,collection:{coreCycleId:id,at:start,status:'COMPLETE'},writer:{coreCycleId:id,source,at:end,status:'VERIFIED_WITH_GAPS'},allBusinessDataVerified:false}};return {identity,cycle};}
test('Native completed provenance verifies the exact source/cycle while retaining business PARTIAL',()=>{const f=fixture(),r=classifyNativeCompleted(f.cycle,f.identity);assert.equal(r.lineageVerified,true);assert.equal(r.allBusinessDataVerified,false);assert.equal(r.processExitTimeVerified,false);assert.equal(r.finalReportAt,end);});
test('Korea overwrite, reused PID, source, producer hash and child-cycle mismatch are rejected',()=>{for(const mutate of [c=>c.lane='korea',c=>c.coreProcessPid=43,c=>c.coreCheckoutSourceSha='c'.repeat(40),c=>c.coreProofFileSha256['core-cycle-id.mjs']='d'.repeat(64),c=>c.coreResultLineage.writer.coreCycleId='87654321-4321-4321-8321-cba987654321',c=>c.coreNodeCreatedAtMs=undefined]){const f=fixture();mutate(f.cycle);assert.equal(classifyNativeCompleted(f.cycle,f.identity).lineageVerified,false);}});
test('completion time must be between start and its result, not an OS process exit assertion',()=>{const f=fixture();f.cycle.coreResultLineage.writer.at='2026-12-06T00:02:00.000Z';assert.equal(classifyNativeCompleted(f.cycle,f.identity).lineageVerified,false);});
test('public Native query permits selected/running differences and strips private extra fields',()=>{const f=fixture(),completed=classifyNativeCompleted(f.cycle,f.identity),v={status:'PASS',mode:'NATIVE',code:'NATIVE_CORE_OBSERVED',legacySourceSha:'c'.repeat(40),selected:{status:'VERIFIED',sourceSha:'d'.repeat(40),manifestSha256:hash,requestId:id,activationId:id,secret:'PRIVATE'},active:{status:'VERIFIED',verified:true,sourceSha:source,manifestSha256:hash,pid:42,createdAtMs:Date.parse(start),nativeRunId:id,taskOriginVerified:true,command:'PRIVATE'},completed:{...completed,raw:'PRIVATE'},config:'PRIVATE'};const r=projectNativeCoreDiagnostic(v);assert.equal(r.selectedDiffersFromActive,true);assert.equal(r.completed.lineageVerified,true);assert.equal(r.completed.allBusinessDataVerified,false);assert.equal(JSON.stringify(r).includes('PRIVATE'),false);assert.equal(r.completed.processExitAt,null);});

test('Native task binding accepts only authenticated selected cadence changes',()=>{
 const H=b=>createHash('sha256').update(b).digest('hex');
 const xml=(interval,command='fixed.cmd',principal='SYSTEM')=>Buffer.from('<Task><Triggers><TimeTrigger><Repetition><Interval>'+interval+'</Interval></Repetition></TimeTrigger></Triggers><Principals><Principal>'+principal+'</Principal></Principals><Actions><Exec><Command>'+command+'</Command></Exec></Actions></Task>');
 const baselineTaskBytes=xml('PT5M'),taskBytes=xml('PT30M'),leafBytes=Buffer.from('fixed leaf');
 const original={taskSha256:H(baselineTaskBytes),leaf:'E:/fixed.cmd',afterSha256:H(leafBytes)},selected={...original,taskSha256:H(taskBytes)};
 const args={original,selected,baselineTaskBytes,taskBytes,leafBytes};
 assert.doesNotThrow(()=>assertNativeTaskBinding(args));
 assert.doesNotThrow(()=>assertNativeTaskBinding({...args,selected:original,taskBytes:baselineTaskBytes,baselineTaskBytes:null}));
 assert.throws(()=>assertNativeTaskBinding({...args,selected:null}),/NATIVE_CORE_TASK_BASELINE_UNVERIFIED/);
 assert.throws(()=>assertNativeTaskBinding({...args,selected:original}),/NATIVE_CORE_SELECTED_TASK_BINDING_CHANGED/);
 assert.throws(()=>assertNativeTaskBinding({...args,baselineTaskBytes:xml('PT10M')}),/NATIVE_CORE_TASK_BASELINE_UNVERIFIED/);
 assert.throws(()=>assertNativeTaskBinding({...args,leafBytes:Buffer.from('changed')}),/NATIVE_CORE_LAUNCHER_LEAF_CHANGED/);
 for(const changed of [xml('PT30M','other.cmd'),xml('PT30M','fixed.cmd','OTHER')]){
  assert.throws(()=>assertNativeTaskBinding({...args,taskBytes:changed,selected:{...selected,taskSha256:H(changed)}}),/NATIVE_CORE_TASK_NON_CADENCE_DRIFT/);
 }
});


test('Native readonly accepts approved GUI Author metadata but preserves authenticated security and execution values',()=>{
 const H=b=>createHash('sha256').update(b).digest('hex');
 const xml=(interval,author='')=>Buffer.from('<Task><RegistrationInfo>'+author+'<Description>fixed</Description><SecurityDescriptor>fixed-security</SecurityDescriptor><URI>fixed-uri</URI></RegistrationInfo><Triggers><TimeTrigger><Repetition><Interval>'+interval+'</Interval></Repetition></TimeTrigger></Triggers><Principals><Principal><UserId>fixed-owner</UserId></Principal></Principals><Actions><Exec><Command>fixed-launcher</Command><Arguments>fixed</Arguments></Exec></Actions></Task>');
 const baselineTaskBytes=xml('PT5M'),taskBytes=xml('PT30M','\r\n<Author>gui-display-author</Author>\r\n'),leafBytes=Buffer.from('fixed leaf');
 const original={taskSha256:H(baselineTaskBytes),leaf:'E:/fixed.cmd',afterSha256:H(leafBytes)};
 const check=bytes=>assertNativeTaskBinding({original,selected:{...original,taskSha256:H(bytes)},baselineTaskBytes,taskBytes:bytes,leafBytes});
 assert.doesNotThrow(()=>check(taskBytes));
 for(const [a,b] of [['fixed-security','changed-security'],['fixed-owner','changed-owner'],['fixed-launcher','changed-launcher'],['<Arguments>fixed','<Arguments>changed'],['<Description>fixed','<Description>changed'],['fixed-uri','changed-uri'],['<Author>gui-display-author</Author>','<Author>one</Author><Author>two</Author>'],['<Author>gui-display-author</Author>','<Author><UserId>nested</UserId></Author>'],['<Author>gui-display-author</Author>','<Unknown>value</Unknown>']]){
  assert.throws(()=>check(Buffer.from(taskBytes.toString().replace(a,b))),/NATIVE_CORE_TASK_NON_CADENCE_DRIFT/);
 }
});

 test('Native binding mismatch reports only three comparison booleans and remains fail closed',()=>{
 const H=b=>createHash('sha256').update(b).digest('hex');
 const taskBytes=Buffer.from('task'),leafBytes=Buffer.from('leaf');
 const original={leaf:'private-path',afterSha256:H(leafBytes),taskSha256:H(taskBytes)};
 for(const [field,value,key] of [['leaf','other-private-path','launcherLeafMatches'],['afterSha256','a'.repeat(64),'launcherDigestMatches'],['taskSha256','b'.repeat(64),'selectedTaskDigestMatches']]){
  assert.throws(()=>assertNativeTaskBinding({original,selected:{...original,[field]:value},taskBytes,leafBytes}),e=>{
   assert.equal(e.code,'NATIVE_CORE_SELECTED_TASK_BINDING_CHANGED');
   assert.deepEqual(e.bindingComparison,{launcherLeafMatches:true,launcherDigestMatches:true,selectedTaskDigestMatches:true,[key]:false});
   assert.equal(JSON.stringify(e.bindingComparison).includes('private-path'),false);return true;
  });
 }
 });
