import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspect2782NativeFiles,TARGETS} from './native-2782-five-file-readonly.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){
 const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'native-2782-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const file=path.join(root,TARGETS[0]),bytes=Buffer.from('fixture');
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);
 const files=[{path:TARGETS[0],sha256:hash(bytes),size:bytes.length}];
 const selected={status:'VERIFIED',sourceSha:'a'.repeat(40),manifestSha256:'b'.repeat(64),requestId:'12345678-1234-4123-8123-123456789abc'};
 const snapshot=()=>({nativeCore:{status:'PASS',selected:{...selected}},selectedReleaseInventory:{status:'PASS',scope:'NATIVE_RELEASE_MANIFEST_ONLY',sourceSha:selected.sourceSha,manifestSha256:selected.manifestSha256,files,fileCount:files.length,inventorySha256:hash(JSON.stringify(files))}});
 return {root,file,files,selected,snapshot,run:()=>inspect2782NativeFiles({snapshot,rootFor:()=>root})};
}
test('present bytes and four independently absent paths',t=>{const f=fixture(t),r=f.run();assert.equal(r.status,'PASS');assert.equal(r.files.length,5);assert.equal(r.files[0].sha256,f.files[0].sha256);assert.equal(r.files[0].effect,'M');assert.ok(r.files.slice(1).every(x=>x.state==='ABSENT'&&x.effect==='A'&&x.sha256===null));assert.equal(r.operationalWrites,0);});
test('hash mismatch fails closed',t=>{const f=fixture(t);fs.writeFileSync(f.file,'changed');assert.equal(f.run().status,'STATE_UNKNOWN');});
test('manifest present but disk missing fails closed',t=>{const f=fixture(t);fs.unlinkSync(f.file);assert.equal(f.run().status,'STATE_UNKNOWN');});
test('unlisted file collision fails closed',t=>{const f=fixture(t),p=path.join(f.root,TARGETS[1]);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,'unexpected');assert.equal(f.run().status,'STATE_UNKNOWN');});
test('selector drift fails closed',t=>{const f=fixture(t);let n=0;const snapshot=()=>{if(++n===2)f.selected.sourceSha='c'.repeat(40);return f.snapshot();};assert.equal(inspect2782NativeFiles({snapshot,rootFor:()=>f.root}).status,'STATE_UNKNOWN');});
test('duplicate inventory path fails closed',t=>{const f=fixture(t);f.files.push({...f.files[0]});assert.equal(f.run().status,'STATE_UNKNOWN');});
test('symbolic link fails closed',t=>{const f=fixture(t);const p=path.join(f.root,TARGETS[1]);fs.mkdirSync(path.dirname(p),{recursive:true});try{fs.symlinkSync(f.file,p,'file');}catch(e){if(e.code==='EPERM'){t.skip('symlink privilege unavailable');return;}throw e;}assert.equal(f.run().status,'STATE_UNKNOWN');});
