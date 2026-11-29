import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {independentCasFiles,verifyIndependentCasBundle} from '../tools/independent-cas-bundle-verifier.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'cas-bundle-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const files=[];for(const p of independentCasFiles){const target=path.join(root,p);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,p);files.push({path:p,sha256:hash(p)});}const manifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files};return {root,manifest,expectedManifestSha256:hash(JSON.stringify(manifest))};}
test('exact bundle verifies',t=>assert.equal(verifyIndependentCasBundle(fixture(t)).status,'PASS'));
test('manifest hash mismatch rejected',t=>{const x=fixture(t);assert.equal(verifyIndependentCasBundle({...x,expectedManifestSha256:'0'.repeat(64)}).status,'BLOCKED');});
test('missing file rejected',t=>{const x=fixture(t);fs.unlinkSync(path.join(x.root,independentCasFiles[0]));assert.equal(verifyIndependentCasBundle(x).status,'BLOCKED');});
test('modified file rejected',t=>{const x=fixture(t);fs.writeFileSync(path.join(x.root,independentCasFiles[0]),'modified');assert.equal(verifyIndependentCasBundle(x).code,'BUNDLE_FILE_HASH_MISMATCH');});
test('duplicate file entry rejected',t=>{const x=fixture(t);x.manifest.files[1]=x.manifest.files[0];x.expectedManifestSha256=hash(JSON.stringify(x.manifest));assert.equal(verifyIndependentCasBundle(x).code,'BUNDLE_FILE_SET_INVALID');});
test('unlisted extra manifest entry rejected',t=>{const x=fixture(t);x.manifest.files.push({path:'tools/untrusted.mjs',sha256:'a'.repeat(64)});x.expectedManifestSha256=hash(JSON.stringify(x.manifest));assert.equal(verifyIndependentCasBundle(x).status,'BLOCKED');});

test('reject bundle root beneath a symlinked parent',t=>{
 const x=fixture(t),parent=path.dirname(x.root),base=path.basename(x.root);
 const alias=path.join(parent,base+'-alias');
 try{fs.symlinkSync(parent,alias,'junction');}catch(error){
  if(['EPERM','EACCES','ENOTSUP'].includes(error?.code))return t.skip('directory symlinks unavailable');
  throw error;
 }
 const linkedRoot=path.join(alias,base);
 assert.equal(verifyIndependentCasBundle({...x,root:linkedRoot}).code,'BUNDLE_ROOT_INVALID');
});
