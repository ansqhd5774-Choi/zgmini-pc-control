import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compareSelectedNativeReleaseReadonly as compare} from './native-release-comparison-readonly.mjs';
const sourceSha='a'.repeat(40),manifestSha256='b'.repeat(64),files=[{path:'a.mjs',size:1,sha256:'c'.repeat(64)}];
const inventorySha256=createHash('sha256').update(JSON.stringify(files)).digest('hex');
const inventory={status:'PASS',scope:'NATIVE_RELEASE_MANIFEST_ONLY',sourceSha,manifestSha256,files,fileCount:1,inventorySha256};
const snapshot=()=>({nativeCore:{status:'PASS',selected:{status:'VERIFIED',sourceSha,manifestSha256}},selectedReleaseInventory:inventory});
const collect=async({expectedPaths}={})=>({complete:true,scope:'NATIVE_RELEASE_MANIFEST_ONLY',sourceSha,files,fileCount:1,inventorySha256,expectedPathCount:expectedPaths?.length,scopePathsSha256:createHash('sha256').update(JSON.stringify([...expectedPaths].sort())).digest('hex')});
test('integrated verified selection comparison',async()=>{const r=await compare({sourceSha,readSnapshot:snapshot,collect});assert.equal(r.status,'PASS');assert.equal(r.matchPercent,100);assert.equal(r.selectionScope,'SELECTED_NOT_ACTIVE_PROCESS');});
test('rejects selection drift',async()=>{let n=0;const r=await compare({sourceSha,collect,readSnapshot:()=>++n===1?snapshot():{nativeCore:{status:'PASS',selected:null}}});assert.equal(r.code,'SELECTED_RELEASE_CHANGED');});
test('rejects unverified initial snapshot before remote call',async()=>{let called=false;const r=await compare({sourceSha,readSnapshot:()=>({}),collect:async()=>{called=true;}});assert.equal(r.status,'STATE_UNKNOWN');assert.equal(called,false);});
test('rejects wrong remote commit',async()=>{const r=await compare({sourceSha,readSnapshot:snapshot,collect:async input=>({...await collect(input),sourceSha:'d'.repeat(40)})});assert.equal(r.code,'REMOTE_SOURCE_UNVERIFIED');});

test('rejects remote comparison outside selected manifest closure',async()=>{const r=await compare({sourceSha,readSnapshot:snapshot,collect:async()=>({...(await collect({expectedPaths:['a.mjs']})),scopePathsSha256:'0'.repeat(64)})});assert.equal(r.code,'REMOTE_SCOPE_UNVERIFIED');});
test('passes only selected manifest paths to remote collector',async()=>{let seen=null;const r=await compare({sourceSha,readSnapshot:snapshot,collect:async input=>{seen=input.expectedPaths;return collect(input);}});assert.equal(r.status,'PASS');assert.deepEqual(seen,['a.mjs']);});
