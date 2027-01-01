import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {collectFixed2782Evidence,collect2782EvidenceInternal} from './native-2782-evidence-readonly.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const sourceSha='730aae2c51883ee28057cd67f7599ec10f725817';
const manifestSha256='d45f3eee74782e02b724899a0aa60d2b21507b2bafedce6e7dab483c400c27d6';
function fixture(t){
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'native-2782-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const relative='scripts/pc-writer/collect-local.mjs';
 fs.mkdirSync(path.join(root,'scripts','pc-writer'),{recursive:true});
 fs.writeFileSync(path.join(root,relative),'unapproved bytes');
 const files=[{path:relative,sha256:sha('unapproved bytes'),size:16}];
 const snapshot=()=>({nativeCore:{status:'PASS',selected:{sourceSha:'0'.repeat(40)},historical:{status:'VERIFIED',sourceSha,manifestSha256,requestId:'bd3676e7-881d-463d-8fff-d5baf0a46023'}},historicalReleaseInventory:{status:'PASS',scope:'NATIVE_RELEASE_MANIFEST_ONLY',sourceSha,manifestSha256,files,fileCount:files.length,inventorySha256:sha(JSON.stringify(files))}});
 return {root,snapshot,relative};
}
test('rejects unverified selection before file access',()=>assert.throws(()=>collectFixed2782Evidence({snapshot:()=>({})}),/UNVERIFIED/));
test('rejects changed source identity',t=>{const f=fixture(t);assert.throws(()=>collectFixed2782Evidence({...f,snapshot:()=>{const s=f.snapshot();s.nativeCore.historical.sourceSha='0'.repeat(40);return s;}}),/UNVERIFIED/);});
test('rejects bytes outside the fixed SHA256 approval',t=>{const f=fixture(t);assert.throws(()=>collectFixed2782Evidence(f));});
test('rejects invalid inventory digest',t=>{const f=fixture(t);assert.throws(()=>collectFixed2782Evidence({...f,snapshot:()=>{const s=f.snapshot();s.historicalReleaseInventory.inventorySha256='0'.repeat(64);return s;}}),/UNVERIFIED/);});
test('rejects symbolic link leaf',t=>{const f=fixture(t);const leaf=path.join(f.root,f.relative),other=path.join(f.root,'other');fs.renameSync(leaf,other);try{fs.symlinkSync(other,leaf,'file');}catch(e){if(e.code==='EPERM'){t.skip('symlink privilege unavailable');return;}throw e;}assert.throws(()=>collectFixed2782Evidence(f),/UNVERIFIED/);});

test('historical four files pass despite changed selected Core and modified bytes fail',t=>{
 const f=fixture(t),pins={},files=[];
 for(let n=0;n<4;n++){
  const relative='scripts/pc-writer/fixture-'+n+'.mjs',bytes=Buffer.from('fixture '+n);
  fs.writeFileSync(path.join(f.root,relative),bytes);
  pins[relative]=sha(bytes);files.push({path:relative,sha256:pins[relative],size:bytes.length});
 }
 const snapshot=()=>{const s=f.snapshot();Object.assign(s.historicalReleaseInventory,{files,fileCount:4,inventorySha256:sha(JSON.stringify(files))});return s;};
 const out=collect2782EvidenceInternal({...f,pins,snapshot});
 assert.equal(out.files.length,4);
 for(const row of out.files)assert.equal(sha(Buffer.from(row.base64,'base64')),row.sha256);
 fs.writeFileSync(path.join(f.root,files[0].path),'modified');
 assert.throws(()=>collect2782EvidenceInternal({...f,pins,snapshot}),/UNVERIFIED/);
});
test('traversal fails before reading',t=>{
 const f=fixture(t);assert.throws(()=>collect2782EvidenceInternal({...f,pins:{'lib/../outside.mjs':sha('x')}}),/UNVERIFIED/);
});
