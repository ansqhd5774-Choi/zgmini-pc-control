import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {collectFixed8917Evidence} from './native-8917-evidence-readonly.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const sourceSha='9c5f3bba20bcc00b7caa0d13c3780ee4f3200852';
const manifestSha256='5e292c5b213b6e6472bad9e9e34065f571ae0a1e2101c6ec6f01986886523714';
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'native-8917-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const relative='scripts/pc-writer/sec-guard-runtime-config.mjs';
 fs.mkdirSync(path.join(root,'scripts','pc-writer'),{recursive:true});
 fs.writeFileSync(path.join(root,relative),'unapproved bytes');
 const files=[{path:relative,sha256:sha('unapproved bytes'),size:16}];
 const snapshot=()=>({nativeCore:{status:'PASS',selected:{status:'VERIFIED',sourceSha,manifestSha256}},selectedReleaseInventory:{status:'PASS',scope:'NATIVE_RELEASE_MANIFEST_ONLY',sourceSha,manifestSha256,files,fileCount:files.length,inventorySha256:sha(JSON.stringify(files))}});
 return {root,home:root,snapshot,relative};
}
test('rejects unverified selection before file access',()=>assert.throws(()=>collectFixed8917Evidence({snapshot:()=>({})}),/UNVERIFIED/));
test('rejects changed source identity',t=>{const f=fixture(t);assert.throws(()=>collectFixed8917Evidence({...f,snapshot:()=>{const s=f.snapshot();s.nativeCore.selected.sourceSha='0'.repeat(40);return s;}}),/UNVERIFIED/);});
test('rejects bytes outside the fixed SHA256 approval',t=>{const f=fixture(t);assert.throws(()=>collectFixed8917Evidence(f),/UNVERIFIED/);});
test('rejects invalid inventory digest',t=>{const f=fixture(t);assert.throws(()=>collectFixed8917Evidence({...f,snapshot:()=>{const s=f.snapshot();s.selectedReleaseInventory.inventorySha256='0'.repeat(64);return s;}}),/UNVERIFIED/);});
test('rejects symbolic link leaf',t=>{const f=fixture(t);const leaf=path.join(f.root,f.relative),other=path.join(f.root,'other');fs.renameSync(leaf,other);try{fs.symlinkSync(other,leaf,'file');}catch(e){if(e.code==='EPERM'){t.skip('symlink privilege unavailable');return;}throw e;}assert.throws(()=>collectFixed8917Evidence(f),/UNVERIFIED/);});
