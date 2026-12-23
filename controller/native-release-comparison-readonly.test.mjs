import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {compareSelectedNativeReleaseReadonly as compare} from './native-release-comparison-readonly.mjs';
import {collectRemoteInventory} from './native-release-remote-inventory.mjs';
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
test('#7370 registers core-native-release-comparison-readonly as bounded light A operation',()=>{
 const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 assert.deepEqual(policy.operations['core-native-release-comparison-readonly'],{grade:'A',timeoutSeconds:300,resource:'light'});
 const ops=fs.readFileSync(new URL('./operations.mjs',import.meta.url),'utf8');
 assert.equal([...ops.matchAll(/request\.operation\s*===\s*'core-native-release-comparison-readonly'/g)].length,1);
 const engine=fs.readFileSync(new URL('./engine.mjs',import.meta.url),'utf8');
 assert.match(engine,/core-native-release-comparison-readonly/);
});
test('#7370 collectRemoteInventory preserves sorted order under concurrency and fails closed on corrupt blob',async()=>{
 const gitSha1=buf=>createHash('sha1').update(Buffer.concat([Buffer.from('blob '+buf.length+'\0'),buf])).digest('hex');
 const items=[
  {path:'a.mjs',buf:Buffer.from('alpha'),delay:40},
  {path:'b.mjs',buf:Buffer.from('bravo'),delay:5},
  {path:'c.mjs',buf:Buffer.from('charlie'),delay:25},
  {path:'d.mjs',buf:Buffer.from('delta'),delay:10},
 ];
 const bySha=new Map(items.map(i=>[gitSha1(i.buf),i]));
 const entries=items.map(i=>({path:i.path,type:'blob',mode:'100644',sha:gitSha1(i.buf),size:i.buf.length}));
 const ok=await collectRemoteInventory({
  sourceSha,
  expectedPaths:['d.mjs','a.mjs','c.mjs','b.mjs'],
  concurrency:4,
  readCommitTree:async sha=>({sourceSha:sha,truncated:false,entries}),
  readBlob:async sha=>{const it=bySha.get(sha);await new Promise(r=>setTimeout(r,it.delay));return it.buf;},
 });
 assert.equal(ok.complete,true);
 assert.deepEqual(ok.files.map(f=>f.path),['a.mjs','b.mjs','c.mjs','d.mjs']);

 const bad=await collectRemoteInventory({
  sourceSha,
  expectedPaths:['a.mjs','b.mjs'],
  concurrency:4,
  readCommitTree:async sha=>({sourceSha:sha,truncated:false,entries:entries.slice(0,2)}),
  readBlob:async sha=>{const it=bySha.get(sha);return it.path==='b.mjs'?Buffer.from('corrupt'):it.buf;},
 });
 assert.equal(bad.complete,false);
 assert.equal(bad.code,'BLOB_UNVERIFIED');
});

test('preserves bounded remote failure codes without accepting unverified source',async()=>{
 for(const code of ['INVALID_SCOPE','TREE_UNVERIFIED','TREE_PATH_DUPLICATE','SCOPED_ENTRY_UNVERIFIED','BYTE_BUDGET_EXCEEDED','BLOB_UNVERIFIED','REMOTE_READ_FAILED']){
  const r=await compare({sourceSha,readSnapshot:snapshot,collect:async()=>({complete:false,status:'STATE_UNKNOWN',code})});
  assert.deepEqual(r,{status:'STATE_UNKNOWN',code,operationalWrites:0,d1Writes:0,sqliteOpened:false});
 }
 const r=await compare({sourceSha,readSnapshot:snapshot,collect:async()=>({complete:false,status:'STATE_UNKNOWN',code:'UNTRUSTED_DETAIL'})});
 assert.equal(r.code,'REMOTE_SOURCE_UNVERIFIED');
});
