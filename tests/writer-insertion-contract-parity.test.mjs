import {execFileSync} from 'node:child_process';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import{createHash}from'node:crypto';
import{validateInsertions as a,validatePreimageApproval,WRITER_INSERTION_CONTRACT_VERSION}from'../controller/preimage-manifest-contract.mjs';
import{validateInsertions as b}from'../writer-b/insert-only-patch.mjs';
import{validateInsertions as independent}from'../tools/independent-writer/preimage-manifest-contract.mjs';
import{validateNativeCoreEffect,bindApprovedNativeTaskCadence}from'../writer-b/native-core-release.mjs';
import{writerGuardDiagnosticProjection}from'../tools/maintenance-contract.mjs';
const source=new URL('../controller/preimage-manifest-contract.mjs',import.meta.url),mirror=new URL('../tools/independent-writer/preimage-manifest-contract.mjs',import.meta.url);
const valid=()=>({anchor:'  // original normal anchor',position:'after',text:'  // normal LF insertion\n'});
test('B reuses A exact function; closed independent bundle is byte-identical',()=>{assert.equal(a,b);assert.equal(fs.readFileSync(source).equals(fs.readFileSync(mirror)),true);assert.equal(WRITER_INSERTION_CONTRACT_VERSION,'ZGMINI_WRITER_INSERTIONS_V1');});
test('A, B and independent paths have identical valid/invalid insertion verdicts',()=>{
 const cases=[valid(),{...valid(),anchor:'normal anchor with r n 0'},{...valid(),anchor:'bad\nanchor'},{...valid(),text:'literal backslash n\\n'},{...valid(),text:'bad\r\n'},{...valid(),position:'arbitrary'},{...valid(),extra:true},{...valid(),text:'x'.repeat(4097)+'\n'}];
 for(const op of cases){const outcomes=[a,b,independent].map(f=>{try{f([op]);return 'PASS'}catch(e){return e.code+'|'+e.guardCheck}});assert.equal(new Set(outcomes).size,1);}
 assert.doesNotThrow(()=>a([cases[1]]));assert.throws(()=>a([cases[3]]),{code:'WRITER_B_INSERT_CONTRACT_STOP',guardCheck:'INSERT_TEXT_TERMINAL_LF'});
});
test('real #6433 scope and B effect both validate with the same approved bytes',()=>{
 const read=p=>execFileSync('git',['show','HEAD:'+p],{cwd:new URL('..',import.meta.url)});const path='approvals/writer-preimage/ionq-sec-runtime-native-after-v2-20261208.json',bytes=read(path);const effect=JSON.parse(read('approvals/writer-effects/ionq-sec-runtime-native-after-v2-20261208.json'));
 const scope=validatePreimageApproval(bytes,{manifestPath:path,expectedSha256:effect.preimageManifestSha256});assert.equal(validateNativeCoreEffect(effect),effect);
 for(const f of effect.files){assert.deepEqual(scope.files.find(x=>x.path===f.path).nativeAfter.insertions,f.insertions);assert.doesNotThrow(()=>a(f.insertions,{filePath:f.path}));}
});
test('insertion failures expose only a fixed subcondition through the existing report boundary',()=>{
 let error;try{a([{...valid(),text:'sensitive-literal\\n'}])}catch(e){error=e}
 assert.deepEqual(writerGuardDiagnosticProjection(error),{guardCheck:'INSERT_TEXT_TERMINAL_LF'});assert.doesNotMatch(JSON.stringify(writerGuardDiagnosticProjection(error)),/sensitive/);
 assert.deepEqual(writerGuardDiagnosticProjection({code:error.code,guardCheck:'sensitive'}),{});
});

test('Native ACTIVATE accepts only exact owner-confirmed cadence transition #6442',()=>{
 const old='dd81987c7efa4b1e343af30329a580613bb920dec89c1aa7a436ef935f0bb028';
 const next='721de2326f827d2d09cfb16b5053e73e46f84ec19e21a3cbfad061e0799e7c39';
 const binding=Object.freeze({taskSha256:old,leaf:'fixed-launcher',beforeSha256:'a'.repeat(64),afterSha256:'b'.repeat(64)});
 assert.equal(bindApprovedNativeTaskCadence(binding,old,{mode:'ACTIVATE'}),binding);
 assert.deepEqual(bindApprovedNativeTaskCadence(binding,next,{mode:'ACTIVATE'}),{...binding,taskSha256:next});
 assert.equal(binding.taskSha256,old);
 for(const mode of ['BOOTSTRAP','RESTORE','RESTORE_LEGACY',undefined])assert.throws(()=>bindApprovedNativeTaskCadence(binding,next,{mode}),{code:'WRITER_NATIVE_LAUNCHER_DRIFT_STOP'});
 assert.throws(()=>bindApprovedNativeTaskCadence(binding,'f'.repeat(64),{mode:'ACTIVATE'}),{code:'WRITER_NATIVE_LAUNCHER_DRIFT_STOP'});
 assert.throws(()=>bindApprovedNativeTaskCadence({...binding,taskSha256:'e'.repeat(64)},next,{mode:'ACTIVATE'}),{code:'WRITER_NATIVE_LAUNCHER_DRIFT_STOP'});
});
