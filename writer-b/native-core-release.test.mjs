import test from 'node:test';
import assert from 'node:assert/strict';
import {validateNativeCoreEffect,nativeSelectionRecord,executeNativeCoreRelease} from './native-core-release.mjs';
const effect=()=>({schema:'ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1',mode:'BOOTSTRAP',sourceRepository:'ansqhd5774-Choi/zgmini',candidateSourceSha:'a'.repeat(40),preimageIssueNumber:6026,preimageRequestId:'pc-native-test-20261205',preimageManifestPath:'approvals/writer-preimage/core-native-test.json',preimageManifestSha256:'b'.repeat(64),preimageExecutionSha:'c'.repeat(40),files:[]});
test('bootstrap has only fixed provisioning effects; no Issue-supplied paths or commands',()=>{assert.equal(validateNativeCoreEffect(effect()).mode,'BOOTSTRAP');for(const key of ['command','taskXml','sourceRoot','allowDbChanges','allowD1Writes'])assert.throws(()=>validateNativeCoreEffect({...effect(),[key]:'x'}));});
test('activation requires exact scoped file hashes',()=>{const e={...effect(),mode:'ACTIVATE',files:[{path:'scripts/pc-writer/local-cycle.mjs',change:'M',afterSha256:'d'.repeat(64)}]};assert.equal(validateNativeCoreEffect(e),e);for(const path of ['../escape.mjs','data/pc-writer/config.mjs','scripts/pc-writer/../escape.mjs'])assert.throws(()=>validateNativeCoreEffect({...e,files:[{...e.files[0],path}]}));assert.throws(()=>validateNativeCoreEffect({...e,files:[...e.files,...e.files]}));});
test('restore cannot choose an arbitrary private file',()=>{assert.throws(()=>validateNativeCoreEffect({...effect(),mode:'RESTORE',restoreRequestId:'../../escape'}));assert.equal(validateNativeCoreEffect({...effect(),mode:'RESTORE',restoreRequestId:'12345678-1234-4234-8234-123456789abc'}).mode,'RESTORE');});
test('ABA restore receives a new activation identity even for the same immutable release',()=>{const s={source:'a'.repeat(40),requestId:'12345678-1234-4234-8234-123456789abc',manifestSha256:'b'.repeat(64)};const a=nativeSelectionRecord(s,s.requestId),b=nativeSelectionRecord(s,'12345678-1234-4234-8234-123456789abd');assert.notDeepEqual(a,b);assert.equal(a.source,b.source);assert.equal(a.manifestSha256,b.manifestSha256);});
test('unsealed/copied plans cannot enter the actual Windows transaction',()=>{assert.throws(()=>executeNativeCoreRelease({request:{},plan:{}}),{code:'WRITER_NATIVE_AUTH_REQUIRED'});});

test('initial bootstrap can compose the scoped runtime directly into a new immutable release',()=>{const e={...effect(),files:[{path:'scripts/pc-writer/core-release-native.mjs',change:'A',afterSha256:'d'.repeat(64)}]};assert.equal(validateNativeCoreEffect(e),e);assert.throws(()=>validateNativeCoreEffect({...e,mode:'RESTORE_LEGACY'}));});

test('native CRLF canonicalization accepts only the exact existing Git Blob',async()=>{const {canonicalNativeSourceBytes}=await import('./native-core-release.mjs');const {createHash}=await import('node:crypto');const canonical=Buffer.from('a\nb\n'),oid=createHash('sha1').update(Buffer.from('blob '+canonical.length+'\0')).update(canonical).digest('hex');assert.deepEqual(canonicalNativeSourceBytes(Buffer.from('a\r\nb\r\n'),oid),canonical);assert.throws(()=>canonicalNativeSourceBytes(Buffer.from('changed\r\n'),oid),{code:'WRITER_NATIVE_CANONICAL_SOURCE_STOP'});});

test('bootstrap binds original Config, source and exact A file bytes before registration',async()=>{const {assertNativeBootstrapPreimage}=await import('./native-core-release.mjs');const plan={source:'a'.repeat(40),configBeforeSha256:'b'.repeat(64),overlay:[{path:'scripts/pc-writer/x.mjs',change:'M',beforeSha256:'c'.repeat(64)}]},ledger={report:{result:{sourceHead:plan.source,r6Config:{configSha256:plan.configBeforeSha256},scopedPreimage:{files:[{path:plan.overlay[0].path,expectedEffect:'M',exists:true,sha256:'c'.repeat(64)}]}}}};assert.doesNotThrow(()=>assertNativeBootstrapPreimage({mode:'BOOTSTRAP'},plan,ledger));for(const delta of [{source:'d'.repeat(40)},{configBeforeSha256:'d'.repeat(64)},{overlay:[{...plan.overlay[0],beforeSha256:'d'.repeat(64)}]}])assert.throws(()=>assertNativeBootstrapPreimage({mode:'BOOTSTRAP'},{...plan,...delta},ledger),{code:'WRITER_NATIVE_BOOTSTRAP_A_DRIFT_STOP'});});

const taskFixture=(interval='PT5M')=>Buffer.from('<?xml version="1.0"?><Task><Triggers><CalendarTrigger><Repetition><Interval>'+interval+'</Interval><Duration>P1D</Duration></Repetition><StartBoundary>2026-12-09T00:00:00</StartBoundary><Enabled>true</Enabled></CalendarTrigger></Triggers><Principals><Principal><UserId>fixed-owner</UserId></Principal></Principals><Actions><Exec><Command>fixed-launcher</Command><Arguments>fixed</Arguments></Exec></Actions></Task>');
test('Native Task snapshot accepts only cadence drift against the authenticated original bytes',async()=>{
 const {sameNativeTaskExceptCadence,bindNativeTaskSnapshot}=await import('./native-core-release.mjs');
 const {sha256}=await import('./contract.mjs');
 const old=taskFixture(),current=taskFixture('PT30M'),binding={taskSha256:sha256(old),leaf:'fixed',afterSha256:'a'.repeat(64)};
 assert.equal(sameNativeTaskExceptCadence(old,current),true);
 const fresh=bindNativeTaskSnapshot({binding,baselineTaskBytes:old,taskBytes:current});
 assert.equal(fresh.taskSha256,sha256(current));assert.equal(binding.taskSha256,sha256(old));assert.equal(fresh.leaf,binding.leaf);
 assert.equal(bindNativeTaskSnapshot({binding,taskBytes:old}),binding);
 assert.throws(()=>bindNativeTaskSnapshot({binding,baselineTaskBytes:taskFixture('PT6M'),taskBytes:current}),{code:'WRITER_NATIVE_LAUNCHER_DRIFT_STOP'});
 for(const [a,b] of [['fixed-launcher','other-launcher'],['fixed</Arguments>','other</Arguments>'],['fixed-owner','other-owner'],['<Enabled>true','<Enabled>false'],['2026-12-09','2026-12-10'],['P1D','P2D']]){
  const changed=Buffer.from(current.toString().replace(a,b));
  assert.equal(sameNativeTaskExceptCadence(old,changed),false);
  assert.throws(()=>bindNativeTaskSnapshot({binding,baselineTaskBytes:old,taskBytes:changed}),{code:'WRITER_NATIVE_LAUNCHER_DRIFT_STOP'});
 }
 for(const xml of [current.toString().replace('</Triggers>','</Triggers><Triggers></Triggers>'),current.toString().replace('</Repetition>','</Repetition><Repetition><Interval>PT30M</Interval></Repetition>'),current.toString().replace('<Triggers>','<Other>').replace('</Triggers>','</Other>'),current.toString().replace('PT30M','invalid'),'<not-task/>'])assert.equal(sameNativeTaskExceptCadence(old,Buffer.from(xml)),false);
 const wide=b=>Buffer.concat([Buffer.from([255,254]),Buffer.from(b.toString(),'utf16le')]);
 assert.equal(sameNativeTaskExceptCadence(wide(old),wide(current)),true);
});


test('Legacy effect exact replacements only; Native effects and extra grants refused',async()=>{
 const {validateLegacyEffect}=await import('./legacy-effect-contract.mjs');
 const e={...effect(),schema:'ZGMINI_WRITER_LEGACY_EFFECT_V1',mode:'ACTIVATE',files:[{path:'scripts/pc-writer/run-local.mjs',change:'M',afterSha256:'d'.repeat(64)}]};
 assert.equal(validateLegacyEffect(e),e);
 for(const delta of [{schema:'ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1'},{mode:'RESTORE'},{command:'x'},{sourceRoot:'x'},{allowTaskDefinitionChanges:true},{files:[]},{files:[{...e.files[0],change:'A'}]},{files:[{...e.files[0],afterSha256:'bad'}]},{files:[{...e.files[0],path:'../x.mjs'}]},{files:[e.files[0],{...e.files[0],path:e.files[0].path.toUpperCase()}]}])assert.throws(()=>validateLegacyEffect({...e,...delta}));
 assert.throws(()=>validateNativeCoreEffect(e));
});
test('Legacy effect must match exact authenticated A file scope and clean preimage metadata',async()=>{
 const {assertLegacyEffectScope}=await import('./legacy-effect-contract.mjs');
 const e={...effect(),schema:'ZGMINI_WRITER_LEGACY_EFFECT_V1',mode:'ACTIVATE',files:[{path:'scripts/pc-writer/run-local.mjs',change:'M',afterSha256:'d'.repeat(64)}]};
 const request={sourceSha:e.candidateSourceSha,requestId:e.preimageRequestId,preimageManifestPath:e.preimageManifestPath,preimageManifestSha256:e.preimageManifestSha256};
 const scope={manifestPath:e.preimageManifestPath,manifestSha256:e.preimageManifestSha256,files:[{path:e.files[0].path,change:'M'}]};
 const row={path:e.files[0].path,expectedEffect:'M',exists:true,state:'PRESENT',trackedDirty:false,sha256:'e'.repeat(64)};
 const result={scopedPreimage:{files:[row]}};
 assert.equal(assertLegacyEffectScope(e,{request,scope,result}),e);
 for(const delta of [{trackedDirty:true},{exists:false},{sha256:null},{path:'scripts/pc-writer/other.mjs'},{expectedEffect:'A'}])assert.throws(()=>assertLegacyEffectScope(e,{request,scope,result:{scopedPreimage:{files:[{...row,...delta}]}}}),{code:'WRITER_LEGACY_A_SCOPE_STOP'});
 assert.throws(()=>assertLegacyEffectScope(e,{request:{...request,sourceSha:'f'.repeat(40)},scope,result}));
 assert.throws(()=>assertLegacyEffectScope(e,{request,scope:{...scope,files:[...scope.files,...scope.files]},result}));
});
