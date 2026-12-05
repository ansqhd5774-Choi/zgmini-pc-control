import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {atomicBytes,compareAndSwapWriterConfigSource,compareAndSwapVersionedWriterConfigSource} from './config-source-cas.mjs';
const A='a'.repeat(40),B='b'.repeat(40),C='c'.repeat(40);
function setup(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-cas-5900-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const file=path.join(root,'config.json');
 const raw=Buffer.from('{\r\n  "enabled": true,\r\n  "source" : "'+A+'",\r\n  "collectionTarget": "pc",\r\n  "unrelated": {"a": 1}\r\n}\r\n');
 fs.writeFileSync(file,raw);return {file,raw};
}
test('only approved source bytes change; rollback restores exact original bytes',t=>{
 const {file,raw}=setup(t);
 assert.deepEqual(compareAndSwapWriterConfigSource(file,raw,A,B,'one'),{changed:true});
 assert.equal(fs.readFileSync(file,'utf8'),raw.toString().replace(A,B));
 atomicBytes(file,raw,'rollback');assert.deepEqual(fs.readFileSync(file),raw);
});
test('same approved source is an exact no-op',t=>{
 const {file,raw}=setup(t);const before=fs.statSync(file).mtimeMs;
 assert.deepEqual(compareAndSwapWriterConfigSource(file,raw,A,A,'noop'),{changed:false});
 assert.equal(fs.statSync(file).mtimeMs,before);assert.deepEqual(fs.readFileSync(file),raw);
});
test('second stale preimage cannot replace new selected source',t=>{
 const {file,raw}=setup(t);compareAndSwapWriterConfigSource(file,raw,A,B,'first');
 assert.throws(()=>compareAndSwapWriterConfigSource(file,raw,A,C,'second'),{code:'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP'});
 assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).source,B);
});
test('other live configuration change cannot be overwritten',t=>{
 const {file,raw}=setup(t);const changed=Buffer.from(raw.toString().replace('true','false'));fs.writeFileSync(file,changed);
 assert.throws(()=>compareAndSwapWriterConfigSource(file,raw,A,B,'drift'),{code:'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP'});assert.deepEqual(fs.readFileSync(file),changed);
});
test('existing temporary replacement is preserved for recovery',t=>{
 const {file,raw}=setup(t);const tmp=file+'.writer-b-collision.tmp';fs.writeFileSync(tmp,'keep');
 assert.throws(()=>compareAndSwapWriterConfigSource(file,raw,A,B,'collision'),{code:'WRITER_B_TEMP_COLLISION_STOP'});assert.deepEqual(fs.readFileSync(file),raw);assert.equal(fs.readFileSync(tmp,'utf8'),'keep');
});
test('wrong source or ambiguous source fields fail closed',t=>{
 const {file,raw}=setup(t);
 assert.throws(()=>compareAndSwapWriterConfigSource(file,raw,C,B,'wrong'),{code:'WRITER_B_CONFIG_CAS_STOP'});
 const duplicate=Buffer.from('{"source":"'+A+'","source":"'+A+'"}');fs.writeFileSync(file,duplicate);
 assert.throws(()=>compareAndSwapWriterConfigSource(file,duplicate,A,B,'duplicate'),{code:'WRITER_B_CONFIG_CAS_STOP'});assert.deepEqual(fs.readFileSync(file),duplicate);
});

test('versioned ABA refuses stale activation receipt after exact source restoration',t=>{
 const {file,raw}=setup(t),a={source:A,receiptSha256:'1'.repeat(64)},b={source:B,receiptSha256:'2'.repeat(64)},a2={source:A,receiptSha256:'3'.repeat(64)};
 let current=a;
 const swap=(expected,from,to,id,expectedActivation)=>compareAndSwapVersionedWriterConfigSource({file,expected,from,to,id,expectedActivation,readVerifiedActivation:()=>current});
 swap(raw,A,B,'first',a);current=b;swap(fs.readFileSync(file),B,A,'back',b);current=a2;
 assert.deepEqual(fs.readFileSync(file),raw);
 assert.throws(()=>swap(raw,A,C,'stale',a),{code:'WRITER_RELEASE_ACTIVATION_DRIFT_STOP'});assert.deepEqual(fs.readFileSync(file),raw);
 assert.deepEqual(swap(raw,A,C,'fresh',a2),{changed:true});
});
test('versioned transition requires verified activation; same generation no-op remains no-op',t=>{
 const {file,raw}=setup(t),a={source:A,receiptSha256:'1'.repeat(64)};
 const args={file,expected:raw,from:A,to:A,id:'noop',expectedActivation:a};
 assert.throws(()=>compareAndSwapVersionedWriterConfigSource(args),{code:'WRITER_RELEASE_ACTIVATION_UNVERIFIED'});
 assert.throws(()=>compareAndSwapVersionedWriterConfigSource({...args,readVerifiedActivation:()=>null}),{code:'WRITER_RELEASE_ACTIVATION_DRIFT_STOP'});
 assert.deepEqual(compareAndSwapVersionedWriterConfigSource({...args,readVerifiedActivation:()=>a}),{changed:false});assert.deepEqual(fs.readFileSync(file),raw);
});
