import test from 'node:test';
import assert from 'node:assert/strict';
import {observeOuterIdentity as observe,compareInvocation as compare} from './archive-invocation-binding-6876.mjs';
const w='C:/Windows/System32/wscript.exe',n='E:/ZGmini/runtime/node.exe',h='E:/ZGmini/data/pc-writer/';
const outer=h+'archive-sidecar-r7/run-original-then-archive.vbs',inner=h+'cutover-evidence/inflation-r37-2026-10-20T19-39-19-549Z/run-local-core.vbs';
const row=(pid,parentPid,createdMs,exe,argv)=>({pid,parentPid,createdMs,exe,argv});
const producer=()=>[row(1,99,100,w,[w,outer]),row(2,1,200,w,[w,inner]),row(3,2,300,w,[w,'//B','//Nologo',inner+'.r38-865e799b8991.vbs']),row(4,3,400,n,[n,h+'core-release-entry.mjs','--publish'])];
const consumer=()=>[row(1,99,100,w,[w,outer]),row(5,1,500,n,[n,h+'archive-sidecar-r7/archive-run.mjs','--quiet'])];
const fixture=()=>({producer:observe({rows:producer(),selfPid:4,role:'producer'}),consumer:observe({rows:consumer(),selfPid:5,role:'consumer'}),runId:'12345678-1234-4123-8123-123456789abc',sourceSha:'a'.repeat(40)});
test('exact expected producer chain',()=>assert.deepEqual(fixture().producer,{outerPid:1,outerCreatedMs:100,processPid:4,processCreatedMs:400}));
test('exact expected consumer chain',()=>assert.deepEqual(fixture().consumer,{outerPid:1,outerCreatedMs:100,processPid:5,processCreatedMs:500}));
test('matching outer never grants execution authority',()=>assert.deepEqual(compare(fixture()),{eligible:true,executionAuthorized:false,code:'SAME_OUTER_IDENTITY_CANDIDATE'}));
for(const [name,mutate] of [
 ['missing parent',r=>r.splice(2,1)],['duplicate pid',r=>r.push({...r[0]})],['wrong executable',r=>r[2].exe=n],['wrong leaf',r=>r[2].argv[3]='other'],['wrong origin',r=>r[0].argv[1]='other'],['unexpected argument',r=>r[3].argv.push('--other')],['parent newer',r=>r[2].createdMs=401],['cycle',r=>r[3].parentPid=4],['invalid timestamp',r=>r[1].createdMs=NaN]
])test(name,()=>{const rows=producer();mutate(rows);assert.equal(observe({rows,selfPid:4,role:'producer'}),null)});
for(const [name,mutate] of [
 ['reused outer pid',f=>f.consumer.outerCreatedMs=101],['other outer',f=>f.consumer.outerPid=7],['older consumer',f=>f.consumer.processCreatedMs=399],['same producer pid',f=>f.consumer.processPid=4],['missing source',f=>delete f.sourceSha],['wrong run id',f=>f.runId='invalid'],['missing producer',f=>delete f.producer]
])test(name,()=>{const f=fixture();mutate(f);assert.equal(compare(f).eligible,false)});
test('unknown role',()=>assert.equal(observe({rows:producer(),selfPid:4,role:'unknown'}),null));
test('empty input',()=>assert.equal(compare().eligible,false));
