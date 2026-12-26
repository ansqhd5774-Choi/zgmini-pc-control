import test from 'node:test';
import assert from 'node:assert/strict';
import {projectCore2727ManifestPreimage,projectCore2258ManifestPreimage,CORE_2258_NATIVE_PREIMAGE_PATHS} from '../controller/core-native-readonly.mjs';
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

const commoditiesPaths=["scripts/pc-writer/commodities-v11-collector.mjs","scripts/pc-writer/commodities-v11-storage.mjs","lib/market-score/commodities-v11-catalog.mjs","lib/market-score/commodities-v11-engine.mjs","lib/market-score/commodities-v11-public-domain.mjs","worker/commodities-v11-public-contract.mjs","worker/market-input-validation.mjs","worker/market-retired-public-snapshot-mask.mjs","worker/market-score-r1.mjs"];
test('#2727 fixed projection preserves all nine paths and hashes',()=>{
 const f=fixture(commoditiesPaths),r=projectCore2727ManifestPreimage({...f,completeManifestVerified:true});
 assert.equal(r.status,'PASS');assert.deepEqual(r.files.map(x=>x.path),commoditiesPaths);assert.ok(r.files.every(x=>x.state==='PRESENT'));assert.equal(projectTechnicalEvidence(r).returnContract.status,'COMPLETE');
});
test('#2727 missing file requires verified absence',()=>{
 const f=fixture(commoditiesPaths.slice(0,-1));const input={...f,completeManifestVerified:true};
 assert.equal(projectCore2727ManifestPreimage(input).files.at(-1).state,'ABSENT');
 assert.equal(projectCore2727ManifestPreimage({...input,lstat:()=>({})}).status,'STATE_UNKNOWN');
});
test('#2727 malformed hash, duplicate and manifest mismatch fail closed',()=>{
 for(const mutate of [f=>f.manifest.files[0].sha256='bad',f=>f.manifest.files.push({...f.manifest.files[0]}),f=>f.descriptor.manifestSha256='f'.repeat(64)]){
 const f=fixture(commoditiesPaths);mutate(f);assert.equal(projectCore2727ManifestPreimage({...f,completeManifestVerified:true}).status,'STATE_UNKNOWN');}
 assert.equal(projectCore2727ManifestPreimage({...fixture(commoditiesPaths),completeManifestVerified:false}).status,'STATE_UNKNOWN');
});
