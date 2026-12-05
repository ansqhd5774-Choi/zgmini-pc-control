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
 fs.writeFileSync(file,raw);return {file,raw,root};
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
function versioned(t){
 const s=setup(t),initial={source:A,receiptSha256:'1'.repeat(64)};
 const raw=Buffer.from(s.raw.toString().replace('"enabled": true,','"enabled": true,\r\n  "sourceActivation": "'+initial.receiptSha256+'",'));
 fs.writeFileSync(s.file,raw);let current=initial;
 const intents=[];
 // Actual fsynced test journal; not production authentication or a receiver.
 const recordActivationIntent=intent=>{const fd=fs.openSync(path.join(s.root,'journal.jsonl'),'a');try{fs.writeSync(fd,JSON.stringify(intent)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}intents.push(intent);return intent.receiptSha256;};
 const args=(over={})=>({file:s.file,expected:fs.readFileSync(s.file),from:current.source,to:B,id:'request-one',manifestSha256:'d'.repeat(64),expectedActivation:current,readVerifiedActivation:()=>current,recordActivationIntent,...over});
 const swap=over=>{const r=compareAndSwapVersionedWriterConfigSource(args(over));if(r.changed)current={source:r.source,receiptSha256:r.receiptSha256};return r;};
 return {...s,raw,initial,intents,args,swap,current:()=>current};
}
test('versioned ABA: real file source returns to A but generation never returns to A1',t=>{
 const s=versioned(t);s.swap({});s.swap({to:A,id:'request-two'});
 const back=JSON.parse(fs.readFileSync(s.file,'utf8'));assert.equal(back.source,A);assert.notEqual(back.sourceActivation,s.initial.receiptSha256);
 assert.throws(()=>s.swap({expected:s.raw,from:A,to:C,expectedActivation:s.initial,id:'request-old'}),{code:'WRITER_RELEASE_ACTIVATION_DRIFT_STOP'});
 assert.equal(s.swap({to:C,id:'request-new'}).source,C);
});
test('versioned no-op keeps generation and does not append intent',t=>{
 const s=versioned(t);assert.deepEqual(s.swap({to:A}),{changed:false});assert.equal(s.intents.length,0);assert.deepEqual(fs.readFileSync(s.file),s.raw);
});
test('one file transition preserves unrelated bytes and binds journal intent',t=>{
 const s=versioned(t);const r=s.swap({});const expected=s.raw.toString().replace(A,B).replace(s.initial.receiptSha256,r.receiptSha256);assert.equal(fs.readFileSync(s.file,'utf8'),expected);assert.equal(s.intents.length,1);assert.equal(s.intents[0].receiptSha256,r.receiptSha256);assert.equal(s.intents[0].previousReceiptSha256,s.initial.receiptSha256);
});
test('legacy source transition cannot desynchronize opted-in generation',t=>{
 const s=versioned(t);assert.throws(()=>compareAndSwapWriterConfigSource(s.file,s.raw,A,B,'legacy'),{code:'WRITER_RELEASE_VERSIONED_TRANSITION_REQUIRED'});assert.deepEqual(fs.readFileSync(s.file),s.raw);
});
test('missing bootstrap or unverified authority never writes',t=>{
 const s=setup(t),a={source:A,receiptSha256:'1'.repeat(64)};const args={file:s.file,expected:s.raw,from:A,to:B,id:'request-one',manifestSha256:'d'.repeat(64),expectedActivation:a};
 assert.throws(()=>compareAndSwapVersionedWriterConfigSource(args),{code:'WRITER_RELEASE_ACTIVATION_UNVERIFIED'});
 assert.throws(()=>compareAndSwapVersionedWriterConfigSource({...args,readVerifiedActivation:()=>a}),{code:'WRITER_RELEASE_ACTIVATION_CONFIG_MISMATCH'});assert.deepEqual(fs.readFileSync(s.file),s.raw);
});
test('intent response loss: config unchanged, no automatic replay',t=>{
 const s=versioned(t),real=s.args().recordActivationIntent;
 assert.throws(()=>s.swap({recordActivationIntent:x=>{real(x);throw Error('receipt lost')}}),/receipt lost/);assert.equal(s.intents.length,1);assert.deepEqual(fs.readFileSync(s.file),s.raw);
});
test('intent readback mismatch and live config drift fail closed',t=>{
 const s=versioned(t);assert.throws(()=>s.swap({recordActivationIntent:()=>null}),{code:'WRITER_RELEASE_ACTIVATION_INTENT_UNVERIFIED'});assert.deepEqual(fs.readFileSync(s.file),s.raw);
 const real=s.args().recordActivationIntent,changed=Buffer.from(s.raw.toString().replace('true','false'));assert.throws(()=>s.swap({recordActivationIntent:x=>{const h=real(x);fs.writeFileSync(s.file,changed);return h}}),{code:'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP'});assert.deepEqual(fs.readFileSync(s.file),changed);
});
test('intent recorded but temporary collision leaves original pair intact',t=>{
 const s=versioned(t);const tmp=s.file+'.writer-b-request-one.tmp';fs.writeFileSync(tmp,'retained');assert.throws(()=>s.swap({}),{code:'WRITER_B_TEMP_COLLISION_STOP'});assert.equal(s.intents.length,1);assert.deepEqual(fs.readFileSync(s.file),s.raw);assert.equal(fs.readFileSync(tmp,'utf8'),'retained');
});
