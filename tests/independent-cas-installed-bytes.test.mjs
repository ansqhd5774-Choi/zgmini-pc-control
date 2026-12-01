import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspectInstalledBytes} from '../tools/independent-cas-installed-bytes.mjs';
const files=['maintenance-contract.mjs','maintenance-apply.mjs','maintenance-agent.mjs','maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs','source-bundle-register.mjs'].map(x=>'tools/'+x);
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'cas-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'tools'));
 const startup=path.join(root,'startup.vbs');
 fs.writeFileSync(startup,'startup');
 const manifest={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',files:{},startupSha256:hash('startup')};
 for(const f of files){fs.writeFileSync(path.join(root,f),f);manifest.files[f]=hash(f);}
 const manifestPath=path.join(root,'MAINTENANCE_INSTALL.json');
 fs.writeFileSync(manifestPath,JSON.stringify(manifest));
 return {root,startup,manifest,manifestPath};
}
test('all seven runtime files and startup match',t=>{
 const f=fixture(t),r=inspectInstalledBytes(f);
 assert.equal(r.maintenanceFilesVerified,true);assert.equal(r.startupHashVerified,true);
 assert.equal(r.sourceSha,f.manifest.sourceSha);assert.equal(r.startupSha256,f.manifest.startupSha256);
 assert.equal(r.manifestSha256,hash(fs.readFileSync(f.manifestPath)));
});
test('hardlinked runtime files are rejected',t=>{
 const f=fixture(t),file=path.join(f.root,files[0]),alias=path.join(f.root,'runtime-alias');
 fs.linkSync(file,alias);
 assert.equal(inspectInstalledBytes(f).manifestSha256,null);
});
test('runtime drift rejected',t=>{const f=fixture(t);fs.appendFileSync(path.join(f.root,files[0]),'drift');assert.equal(inspectInstalledBytes(f).maintenanceFilesVerified,false);});
test('startup drift rejected',t=>{const f=fixture(t);fs.appendFileSync(f.startup,'drift');assert.equal(inspectInstalledBytes(f).startupHashVerified,false);});
test('missing runtime rejected',t=>{const f=fixture(t);fs.unlinkSync(path.join(f.root,files[0]));assert.equal(inspectInstalledBytes(f).manifestSha256,null);});
test('extra manifest file rejected',t=>{const f=fixture(t);f.manifest.files.extra='a'.repeat(64);fs.writeFileSync(f.manifestPath,JSON.stringify(f.manifest));assert.equal(inspectInstalledBytes(f).manifestSha256,null);});
test('malformed manifest rejected',t=>{const f=fixture(t);fs.writeFileSync(f.manifestPath,'{');assert.equal(inspectInstalledBytes(f).manifestSha256,null);});
test('runtime drift during Startup observation is rejected after the second read',t=>{
 const f=fixture(t),runtimePath=path.join(f.root,files[0]);let changed=false;
 const io={lstatSync:fs.lstatSync,readFileSync(p,...args){
  const bytes=fs.readFileSync(p,...args);
  if(p===f.startup&&!changed){changed=true;fs.appendFileSync(runtimePath,'late-drift');}
  return bytes;
 }};
 assert.equal(inspectInstalledBytes({...f,io}).manifestSha256,null);
});
test('Startup drift during final runtime reread is rejected',t=>{
 const f=fixture(t),runtimePath=path.join(f.root,files[0]);let reads=0;
 const io={lstatSync:fs.lstatSync,readFileSync(p,...args){
  const bytes=fs.readFileSync(p,...args);
  if(p===runtimePath&&++reads===2)fs.appendFileSync(f.startup,'late-drift');
  return bytes;
 }};
 assert.equal(inspectInstalledBytes({...f,io}).manifestSha256,null);
});
test('manifest changes during observation rejected',t=>{const f=fixture(t);let reads=0;const io={lstatSync:fs.lstatSync,readFileSync(p){const b=fs.readFileSync(p);if(p===f.manifestPath&&++reads===2)return Buffer.from(b.toString().replace('INSTALL_V1','INSTALL_V2'));return b;}};assert.equal(inspectInstalledBytes({...f,io}).manifestSha256,null);});

test('opt-in exact preimage returns seven observed hashes with verified generation',t=>{
 const f=fixture(t);
 f.manifest.sourceSha='a'.repeat(40);
 fs.writeFileSync(f.manifestPath,JSON.stringify(f.manifest));
 const r=inspectInstalledBytes({...f,includeRuntimeHashes:true});
 assert.equal(r.sourceSha,f.manifest.sourceSha);
 assert.deepEqual(r.runtimeSha256,f.manifest.files);
 assert.equal(r.manifestSha256,hash(fs.readFileSync(f.manifestPath)));
 assert.equal(r.startupSha256,hash(fs.readFileSync(f.startup)));
 assert.equal(Object.hasOwn(inspectInstalledBytes(f),'runtimeSha256'),false);
});
test('opt-in preimage does not return hashes for unverified generation',t=>{
 const f=fixture(t);
 assert.equal(inspectInstalledBytes({...f,includeRuntimeHashes:true}).runtimeSha256,null);
 f.manifest.sourceSha='a'.repeat(40);
 fs.writeFileSync(f.manifestPath,JSON.stringify(f.manifest));
 fs.appendFileSync(path.join(f.root,files[0]),'drift');
 const r=inspectInstalledBytes({...f,includeRuntimeHashes:true});
 assert.equal(r.runtimeSha256,null);
 assert.equal(r.manifestSha256,null);
});
test('opt-in exact preimage refuses late runtime drift',t=>{
 const f=fixture(t);
 f.manifest.sourceSha='a'.repeat(40);
 fs.writeFileSync(f.manifestPath,JSON.stringify(f.manifest));
 let changed=false;
 const io={lstatSync:fs.lstatSync,readFileSync(p,...args){
  const bytes=fs.readFileSync(p,...args);
  if(p===f.startup&&!changed){changed=true;fs.appendFileSync(path.join(f.root,files[0]),'late-drift');}
  return bytes;
 }};
 assert.equal(inspectInstalledBytes({...f,io,includeRuntimeHashes:true}).runtimeSha256,null);
});
