import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {collectFixed8917Evidence,inspect8917Journal,collect8917EvidenceInternal} from './native-8917-evidence-readonly.mjs';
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

const request='7c3d9a21-6f84-4b52-9e17-a8d0c45f263b';
const effect='22691f2cea912741607936ab1e1d4b132426fc51d66e553fec88211c76e0d47e';
const claim=Buffer.from(JSON.stringify({schema:'ZGMINI_WRITER_SCOPED_EFFECT_CLAIM_V1',requestId:request,effectSha256:effect}));
test('absent journal, claim and lock remain absent',()=>assert.deepEqual(inspect8917Journal(),{journal:null,claim:null,lock:null}));
test('owned claim and lock with finalized journal',()=>{
 const journal=Buffer.from('{"status":"CLAIMED"}\n{"phase":"FINALIZED"}\n');
 const r=inspect8917Journal({journal,claim,lock:Buffer.from(request)});
 assert.equal(r.journal.lastPhase,'FINALIZED');assert.equal(r.journal.sha256,sha(journal));
 assert.equal(r.claim.owned,true);assert.equal(r.lock.owned,true);
});
test('foreign lock is not owned',()=>assert.equal(inspect8917Journal({lock:Buffer.from('other')}).lock.owned,false));
test('partial effect claim without journal is preserved',()=>{const r=inspect8917Journal({claim});assert.equal(r.claim.owned,true);assert.equal(r.journal,null);});
test('recovery-required journal is not finalized',()=>assert.equal(inspect8917Journal({journal:Buffer.from('{"status":"CLAIMED"}\n{"phase":"RECOVERY_REQUIRED"}\n')}).journal.lastPhase,'RECOVERY_REQUIRED'));
test('foreign claim fails closed',()=>assert.throws(()=>inspect8917Journal({claim:Buffer.from('{}')}),/UNVERIFIED/));
test('journal missing initial claim fails closed',()=>assert.throws(()=>inspect8917Journal({journal:Buffer.from('{"phase":"FINALIZED"}')}),/UNVERIFIED/));

test('six synthetic files pass real fixed-byte reads and stable inventory',t=>{
 const f=fixture(t),pins={},files=[];
 for(let n=0;n<6;n++){
  const leaf='fixture-'+n+'.mjs',relative='scripts/pc-writer/'+leaf,bytes=Buffer.from('fixture '+n);
  fs.writeFileSync(path.join(f.root,relative),bytes);
  pins[leaf]=sha(bytes);files.push({path:relative,sha256:pins[leaf],size:bytes.length});
 }
 const snapshot=()=>{const s=f.snapshot();Object.assign(s.selectedReleaseInventory,{files,fileCount:6,inventorySha256:sha(JSON.stringify(files))});return s;};
 const out=collect8917EvidenceInternal({...f,pins,snapshot});
 assert.equal(out.files.length,6);assert.equal(out.journal,null);assert.equal(out.lock,null);
 for(const row of out.files)assert.equal(sha(Buffer.from(row.base64,'base64')),row.sha256);
 let count=0;
 assert.throws(()=>collect8917EvidenceInternal({...f,pins,snapshot:()=>{const s=snapshot();if(++count===2)s.nativeCore.selected.sourceSha='0'.repeat(40);return s;}}),/UNVERIFIED/);
});
