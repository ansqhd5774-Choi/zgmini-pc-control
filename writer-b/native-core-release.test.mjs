import test from 'node:test';
import assert from 'node:assert/strict';
import {validateNativeCoreEffect,nativeSelectionRecord,executeNativeCoreRelease} from './native-core-release.mjs';
import {restoreNativeEntryUpgrade} from './native-core-release.mjs';
import {createHash} from 'node:crypto';
const effect=()=>({schema:'ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1',mode:'BOOTSTRAP',sourceRepository:'ansqhd5774-Choi/zgmini',candidateSourceSha:'a'.repeat(40),preimageIssueNumber:6026,preimageRequestId:'pc-native-test-20261205',preimageManifestPath:'approvals/writer-preimage/core-native-test.json',preimageManifestSha256:'b'.repeat(64),preimageExecutionSha:'c'.repeat(40),files:[]});
test('stable entry upgrade allows only one exact existing native entry source file',()=>{
 const f={path:'scripts/pc-writer/core-release-native.mjs',change:'M',afterSha256:'d'.repeat(64)};
 const e={...effect(),mode:'UPGRADE_ENTRY',files:[f]};assert.equal(validateNativeCoreEffect(e),e);
 for(const files of [[],[f,f],[{...f,change:'A'}],[{...f,path:'scripts/pc-writer/local-cycle.mjs'}],[{...f,insertions:[]}],[{...f,candidateSha256:'e'.repeat(64)}]])assert.throws(()=>validateNativeCoreEffect({...e,files}));
 for(const delta of [{command:'x'},{taskXml:'x'},{sourceRoot:'x'},{mode:'UPGRADE_ANY_FILE'}])assert.throws(()=>validateNativeCoreEffect({...e,...delta}));
});
function rollbackFixture(){
 const configBefore=Buffer.from('old-config'),configAfter=Buffer.from('new-config'),entryBefore=Buffer.from('old-entry'),entryAfter=Buffer.from('new-entry');
 const state={config:configAfter,entry:entryAfter,writes:[]};
 return {state,args:{configBefore,configAfter,entryBefore,entryBeforeSha256:createHash('sha256').update(entryBefore).digest('hex'),entryAfterSha256:createHash('sha256').update(entryAfter).digest('hex'),
  readConfig:()=>state.config,readEntry:()=>state.entry,
  writeConfig:b=>{state.writes.push('config');state.config=b;},writeEntry:b=>{state.writes.push('entry');state.entry=b;}}};
}
test('entry upgrade rollback restores exact backed-up config and entry, then independently reads both',()=>{
 const {state,args}=rollbackFixture();assert.equal(restoreNativeEntryUpgrade(args).status,'ROLLBACK_VERIFIED');
 assert.deepEqual(state.config,args.configBefore);assert.deepEqual(state.entry,args.entryBefore);assert.deepEqual(state.writes,['config','entry']);
 assert.equal(restoreNativeEntryUpgrade(args).status,'ROLLBACK_VERIFIED');assert.equal(state.writes.length,2);
});
test('failed upgrade before config activation restores only entry',()=>{
 const {state,args}=rollbackFixture();state.config=args.configBefore;args.configAfter=null;
 assert.equal(restoreNativeEntryUpgrade(args).status,'ROLLBACK_VERIFIED');assert.deepEqual(state.writes,['entry']);
});
for(const target of ['config','entry'])test(`entry upgrade rollback preserves concurrent ${target} changes`,()=>{
 const {state,args}=rollbackFixture();state[target]=Buffer.from('concurrent-change');assert.throws(()=>restoreNativeEntryUpgrade(args));assert.equal(state.writes.length,0);
});
for(const target of ['Config','Entry'])test(`entry upgrade rollback does not claim success after ${target} readback failure`,()=>{
 const {args}=rollbackFixture();args['write'+target]=()=>{};assert.throws(()=>restoreNativeEntryUpgrade(args));
});
test('entry upgrade rollback rejects a corrupted backup before changing config or entry',()=>{
 const {state,args}=rollbackFixture();args.entryBefore=Buffer.from('corrupted');assert.throws(()=>restoreNativeEntryUpgrade(args),{code:'WRITER_NATIVE_ENTRY_ROLLBACK_INPUT_STOP'});assert.equal(state.writes.length,0);
});
test('bootstrap has only fixed provisioning effects; no Issue-supplied paths or commands',()=>{assert.equal(validateNativeCoreEffect(effect()).mode,'BOOTSTRAP');for(const key of ['command','taskXml','sourceRoot','allowDbChanges','allowD1Writes'])assert.throws(()=>validateNativeCoreEffect({...effect(),[key]:'x'}));});
test('activation requires exact scoped file hashes',()=>{const e={...effect(),mode:'ACTIVATE',files:[{path:'scripts/pc-writer/local-cycle.mjs',change:'M',afterSha256:'d'.repeat(64)}]};assert.equal(validateNativeCoreEffect(e),e);for(const path of ['../escape.mjs','data/pc-writer/config.mjs','scripts/pc-writer/../escape.mjs'])assert.throws(()=>validateNativeCoreEffect({...e,files:[{...e.files[0],path}]}));assert.throws(()=>validateNativeCoreEffect({...e,files:[...e.files,...e.files]}));});
test('restore cannot choose an arbitrary private file',()=>{assert.throws(()=>validateNativeCoreEffect({...effect(),mode:'RESTORE',restoreRequestId:'../../escape'}));assert.equal(validateNativeCoreEffect({...effect(),mode:'RESTORE',restoreRequestId:'12345678-1234-4234-8234-123456789abc'}).mode,'RESTORE');});
test('ABA restore receives a new activation identity even for the same immutable release',()=>{const s={source:'a'.repeat(40),requestId:'12345678-1234-4234-8234-123456789abc',manifestSha256:'b'.repeat(64)};const a=nativeSelectionRecord(s,s.requestId),b=nativeSelectionRecord(s,'12345678-1234-4234-8234-123456789abd');assert.notDeepEqual(a,b);assert.equal(a.source,b.source);assert.equal(a.manifestSha256,b.manifestSha256);});
test('unsealed/copied plans cannot enter the actual Windows transaction',()=>{assert.throws(()=>executeNativeCoreRelease({request:{},plan:{}}),{code:'WRITER_NATIVE_AUTH_REQUIRED'});});

test('initial bootstrap can compose the scoped runtime directly into a new immutable release',()=>{const e={...effect(),files:[{path:'scripts/pc-writer/core-release-native.mjs',change:'A',afterSha256:'d'.repeat(64)}]};assert.equal(validateNativeCoreEffect(e),e);assert.throws(()=>validateNativeCoreEffect({...e,mode:'RESTORE_LEGACY'}));});

test('native CRLF canonicalization accepts only the exact existing Git Blob',async()=>{const {canonicalNativeSourceBytes}=await import('./native-core-release.mjs');const {createHash}=await import('node:crypto');const canonical=Buffer.from('a\nb\n'),oid=createHash('sha1').update(Buffer.from('blob '+canonical.length+'\0')).update(canonical).digest('hex');assert.deepEqual(canonicalNativeSourceBytes(Buffer.from('a\r\nb\r\n'),oid),canonical);assert.throws(()=>canonicalNativeSourceBytes(Buffer.from('changed\r\n'),oid),{code:'WRITER_NATIVE_CANONICAL_SOURCE_STOP'});});

test('bootstrap binds original Config, source and exact A file bytes before registration',async()=>{const {assertNativeBootstrapPreimage}=await import('./native-core-release.mjs');const plan={source:'a'.repeat(40),configBeforeSha256:'b'.repeat(64),overlay:[{path:'scripts/pc-writer/x.mjs',change:'M',beforeSha256:'c'.repeat(64)}]},ledger={report:{result:{sourceHead:plan.source,r6Config:{configSha256:plan.configBeforeSha256},scopedPreimage:{files:[{path:plan.overlay[0].path,expectedEffect:'M',exists:true,sha256:'c'.repeat(64)}]}}}};assert.doesNotThrow(()=>assertNativeBootstrapPreimage({mode:'BOOTSTRAP'},plan,ledger));for(const delta of [{source:'d'.repeat(40)},{configBeforeSha256:'d'.repeat(64)},{overlay:[{...plan.overlay[0],beforeSha256:'d'.repeat(64)}]}])assert.throws(()=>assertNativeBootstrapPreimage({mode:'BOOTSTRAP'},{...plan,...delta},ledger),{code:'WRITER_NATIVE_BOOTSTRAP_A_DRIFT_STOP'});});

const taskFixture=(interval='PT5M')=>Buffer.from('<?xml version="1.0"?><Task><Triggers><CalendarTrigger><Repetition><Interval>'+interval+'</Interval><Duration>P1D</Duration></Repetition><StartBoundary>2026-12-09T00:00:00</StartBoundary><Enabled>true</Enabled></CalendarTrigger></Triggers><Principals><Principal><UserId>fixed-owner</UserId></Principal></Principals><Actions><Exec><Command>fixed-launcher</Command><Arguments>fixed</Arguments></Exec></Actions></Task>');
test('GUI author display metadata and cadence preserve all execution and security values',async()=>{
 const {sameNativeTaskExceptCadence,bindNativeTaskSnapshot}=await import('./native-core-release.mjs');
 const {sha256}=await import('./contract.mjs');
 const info=(interval,author='',separator='\r\n')=>Buffer.from(taskFixture(interval).toString().replace('<Task>','<Task><RegistrationInfo>'+separator+(author?'<Author>'+author+'</Author>'+separator:'')+'<Description>fixed</Description>'+separator+'<SecurityDescriptor>fixed-security</SecurityDescriptor>'+separator+'<URI>fixed-uri</URI>'+separator+'</RegistrationInfo>'));
 const old=info('PT30M'),current=info('PT1H','gui-display-author','\r\r\n');
 assert.equal(sameNativeTaskExceptCadence(old,current),true);
 const binding={taskSha256:sha256(old),leaf:'fixed',afterSha256:'a'.repeat(64)};
 assert.equal(bindNativeTaskSnapshot({binding,baselineTaskBytes:old,taskBytes:current}).taskSha256,sha256(current));
 for(const [a,b] of [['fixed-security','changed-security'],['fixed-owner','different-owner'],['fixed-launcher','other-launcher'],['<Arguments>fixed','<Arguments>changed'],['<Description>fixed','<Description>changed'],['fixed-uri','changed-uri']])
  assert.equal(sameNativeTaskExceptCadence(old,Buffer.from(current.toString().replace(a,b))),false);
 for(const value of ['<Author>one</Author><Author>two</Author>','<Author><UserId>nested</UserId></Author>','<Unknown>value</Unknown>']){
  const malformed=Buffer.from(current.toString().replace('<Author>gui-display-author</Author>',value));
  assert.equal(sameNativeTaskExceptCadence(old,malformed),false);
 }
});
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
