import test from 'node:test';
import assert from 'node:assert/strict';
import {projectCore2258ManifestPreimage,CORE_2258_NATIVE_PREIMAGE_PATHS} from '../controller/core-native-readonly.mjs';
import {projectTechnicalEvidence} from '../controller/core-source-context.mjs';

const source='a'.repeat(40),manifestSha='b'.repeat(64),closureSha='c'.repeat(64),taskSha='d'.repeat(64);
const requestId='12345678-1234-4234-8234-123456789abc';
const root='E:/ZGmini/projects/core-releases/'+source;
function fixture(paths=CORE_2258_NATIVE_PREIMAGE_PATHS){
 const manifest={schema:'ZGMINI_NATIVE_CORE_RELEASE_V1',source,requestId,root,
  closureSha256:closureSha,launcherBinding:{taskSha256:taskSha},
  files:paths.map((path,i)=>({path,sha256:String(i+1).repeat(64).slice(0,64),size:100+i}))};
 const descriptor={source,requestId,manifestSha256:manifestSha};
 const lstat=()=>{const e=Error('not found');e.code='ENOENT';throw e;};
 return {manifest,descriptor,verifiedManifestSha256:manifestSha,lstat};
}
test('exact committed Native manifest yields the full fixed #2258 runtime and calculator closure',()=>{
 const f=fixture(),r=projectCore2258ManifestPreimage({...f,completeManifestVerified:true});
 assert.equal(r.status,'PASS');assert.equal(r.code,'NATIVE_CORE_MANIFEST_PREIMAGE_VERIFIED');
 assert.equal(r.manifestInventoryVerified,true);assert.equal(r.sourceSha,source);
 assert.equal(r.manifestSha256,manifestSha);assert.equal(r.closureSha256,closureSha);
 assert.equal(r.taskDefinitionSha256,taskSha);assert.equal(r.manifestFileCount,CORE_2258_NATIVE_PREIMAGE_PATHS.length);
 assert.deepEqual(r.files.map(x=>x.path),CORE_2258_NATIVE_PREIMAGE_PATHS);
 assert.ok(r.files.every(x=>x.state==='PRESENT'&&/^[a-f0-9]{64}$/.test(x.sha256)&&x.size>=100));
});
test('a target absent from the verified manifest and absent on disk is explicitly ABSENT',()=>{
 const f=fixture(CORE_2258_NATIVE_PREIMAGE_PATHS.slice(0,-1));
 const r=projectCore2258ManifestPreimage({...f,completeManifestVerified:true});
 assert.equal(r.status,'PASS');assert.equal(r.files.at(-1).state,'ABSENT');
 assert.equal(Object.hasOwn(r.files.at(-1),'sha256'),false);
});
test('a file existing outside the committed manifest is never reported as absent',()=>{
 const f=fixture(CORE_2258_NATIVE_PREIMAGE_PATHS.slice(0,-1));
 const r=projectCore2258ManifestPreimage({...f,completeManifestVerified:true,lstat:()=>({isFile:()=>true})});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'NATIVE_CORE_MANIFEST_UNPINNED_TARGET_PRESENT');
});
test('file absence is not inferred when the fixed path read is denied',()=>{
 const f=fixture(CORE_2258_NATIVE_PREIMAGE_PATHS.slice(0,2));
 const r=projectCore2258ManifestPreimage({...f,completeManifestVerified:true,lstat:()=>{const e=Error('denied');e.code='EACCES';throw e;}});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'NATIVE_CORE_MANIFEST_TARGET_ABSENCE_UNVERIFIED');
});
test('an unverified full manifest cannot produce a PASS preimage',()=>{
 const f=fixture(),r=projectCore2258ManifestPreimage({...f,completeManifestVerified:false});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'NATIVE_CORE_MANIFEST_FULL_VERIFICATION_MISSING');
});
test('manifest source, descriptor, root, closure and Task hash must all bind',()=>{
 const f=fixture();
 for(const mutate of [
  m=>m.source='e'.repeat(40),
  m=>m.root='E:/ZGmini/projects/other',
  m=>m.closureSha256='bad',
  m=>m.launcherBinding.taskSha256='bad',
  m=>m.files[0].sha256='bad',
  m=>m.files[0].size=0,
 ]){
  const x=fixture();mutate(x.manifest);
  assert.equal(projectCore2258ManifestPreimage({...x,completeManifestVerified:true}).status,'STATE_UNKNOWN');
 }
 const x=fixture();x.descriptor.manifestSha256='f'.repeat(64);
 assert.equal(projectCore2258ManifestPreimage({...x,completeManifestVerified:true}).status,'STATE_UNKNOWN');
});
test('duplicate exact allowlisted entries fail closed',()=>{
 const f=fixture();f.manifest.files.push({...f.manifest.files[0]});
 const r=projectCore2258ManifestPreimage({...f,completeManifestVerified:true});
 assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'NATIVE_CORE_MANIFEST_TARGET_DUPLICATE');
});
test('technical evidence projection preserves only bounded hashes, relative paths and states',()=>{
 const f=fixture(),value=projectCore2258ManifestPreimage({...f,completeManifestVerified:true});
 const projected=projectTechnicalEvidence(value);
 assert.equal(projected.returnContract.status,'COMPLETE');
 assert.equal(projected.value.files.length,CORE_2258_NATIVE_PREIMAGE_PATHS.length);
 assert.equal(JSON.stringify(projected).includes('E:/ZGmini'),false);
 assert.equal(projected.value.manifestInventoryVerified,true);
});

test('2783 collector projection is fixed, bounded and read-only',()=>{
 const targets=['scripts/pc-writer/earnings-r5-sec-history-backfill.mjs','scripts/pc-writer/earnings-r5-sec-history-backfill-r3.mjs','scripts/pc-writer/earnings-r5-forward-prospective-cycle-r1.mjs'];
 const f=fixture(),r=projectCore2258ManifestPreimage({...f,completeManifestVerified:true});
 assert.equal(r.status,'PASS');
 for(const path of targets){const expected=f.manifest.files.find(x=>x.path===path);assert.ok(expected);assert.deepEqual(r.files.find(x=>x.path===path),{...expected,state:'PRESENT'});}
 assert.ok(Buffer.byteLength(JSON.stringify(r),'utf8')<=8192);
 for(const key of ['operationalWrites','providerCalls','d1Writes'])assert.equal(r[key],0);
 assert.equal(r.sqliteOpened,false);
 for(const path of targets){const missing=fixture(CORE_2258_NATIVE_PREIMAGE_PATHS.filter(x=>x!==path));const value=projectCore2258ManifestPreimage({...missing,completeManifestVerified:true});assert.equal(value.status,'PASS');assert.deepEqual(value.files.find(x=>x.path===path),{path,state:'ABSENT'});}
});
