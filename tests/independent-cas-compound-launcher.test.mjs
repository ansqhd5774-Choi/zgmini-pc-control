import test from 'node:test';import assert from 'node:assert/strict';
import {candidatePaths} from '../controller/pc-source-readonly.mjs';
import {candidatePaths as independentPaths} from '../tools/independent-writer/pc-source-readonly.mjs';
for(const parse of [candidatePaths,independentPaths]){
 test('compound backup launcher paths retain the final extension',()=>{
  const file='E:\\ZGmini\\data\\pc-writer\\cutover-evidence\\run-local-core.vbs.r38-865e799b8991.vbs';
  assert.deepEqual(parse('origin = "'+file+'"'),[file]);
  assert.deepEqual(parse('"E:\\ZGmini\\run.cmd" "'+file+'"'),['E:\\ZGmini\\run.cmd',file]);
 });
 test('unsupported trailing extensions do not admit a shorter script prefix',()=>{
  assert.deepEqual(parse('"E:\\ZGmini\\run.vbs.backup.exe"'),[]);
  assert.deepEqual(parse('"E:\\ZGmini\\run.mjs.extra"'),[]);
 });
}
