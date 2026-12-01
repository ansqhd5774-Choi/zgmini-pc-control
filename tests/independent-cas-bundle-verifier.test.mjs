import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {independentCasFiles,independentCasOperationDependencies,independentCasSharedDependencies,independentCasExternalRuntimeDependencies,inspectIndependentCasOperationDependencies,auditIndependentCasImportClosure,inspectIndependentCasStaticClosure,verifyIndependentCasBundle} from '../tools/independent-cas-bundle-verifier.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'cas-bundle-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const files=[];for(const p of independentCasFiles){const target=path.join(root,p);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,p);files.push({path:p,sha256:hash(p)});}const manifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files};return {root,manifest,expectedManifestSha256:hash(JSON.stringify(manifest))};}
test('exact bundle verifies',t=>assert.equal(verifyIndependentCasBundle(fixture(t)).status,'PASS'));
test('manifest hash mismatch rejected',t=>{const x=fixture(t);assert.equal(verifyIndependentCasBundle({...x,expectedManifestSha256:'0'.repeat(64)}).status,'BLOCKED');});
test('missing file rejected',t=>{const x=fixture(t);fs.unlinkSync(path.join(x.root,independentCasFiles[0]));assert.equal(verifyIndependentCasBundle(x).status,'BLOCKED');});
test('modified file rejected',t=>{const x=fixture(t);fs.writeFileSync(path.join(x.root,independentCasFiles[0]),'modified');assert.equal(verifyIndependentCasBundle(x).code,'BUNDLE_FILE_HASH_MISMATCH');});
test('hardlinked bundle module rejected',t=>{
 const x=fixture(t),target=path.join(x.root,independentCasFiles[0]);
 fs.linkSync(target,path.join(x.root,'bundle-alias.mjs'));
 assert.equal(verifyIndependentCasBundle(x).code,'BUNDLE_FILE_TYPE_INVALID');
});
test('reparse parent directory rejected',t=>{
 const x=fixture(t),toolsDir=path.join(x.root,'tools');
 const saved=path.join(x.root,'tools-saved'),outside=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'cas-bundle-outside-'));
 t.after(()=>fs.rmSync(outside,{recursive:true,force:true}));
 fs.renameSync(toolsDir,saved);
 fs.symlinkSync(outside,toolsDir,process.platform==='win32'?'junction':'dir');
 assert.equal(verifyIndependentCasBundle(x).status,'BLOCKED');
});
test('bundle file replaced during read is rejected',t=>{
 const x=fixture(t),target=path.join(x.root,independentCasFiles[0]);let changed=false;
 const io=new Proxy(fs,{get(obj,key){
  if(key==='readFileSync')return (p,...args)=>{
   const bytes=fs.readFileSync(p,...args);
   if(p===target&&!changed){fs.appendFileSync(target,'late-change');changed=true;}
   return bytes;
  };
  return Reflect.get(obj,key);
 }});
 assert.equal(verifyIndependentCasBundle({...x,io}).code,'BUNDLE_FILE_CHANGED_DURING_READ');
});
test('duplicate file entry rejected',t=>{const x=fixture(t);x.manifest.files[1]=x.manifest.files[0];x.expectedManifestSha256=hash(JSON.stringify(x.manifest));assert.equal(verifyIndependentCasBundle(x).code,'BUNDLE_FILE_SET_INVALID');});
test('unlisted extra manifest entry rejected',t=>{const x=fixture(t);x.manifest.files.push({path:'tools/untrusted.mjs',sha256:'a'.repeat(64)});x.expectedManifestSha256=hash(JSON.stringify(x.manifest));assert.equal(verifyIndependentCasBundle(x).status,'BLOCKED');});

test('all operation dependency entries are pinned in the installed full bundle',()=>{
 for(const [operation,files] of Object.entries(independentCasOperationDependencies)){
  assert.ok(files.length>0,operation);
  assert.equal(new Set(files).size,files.length,operation);
  for(const file of files)assert.ok(independentCasFiles.includes(file),operation+': '+file);
  const inspected=inspectIndependentCasOperationDependencies(operation);
  assert.equal(inspected.status,'OBSERVED');
  assert.equal(inspected.executionAuthorized,false);
  assert.deepEqual(inspected.operationFiles,files);
  assert.ok(independentCasSharedDependencies.every(file=>inspected.files.includes(file)));
 }
});
test('dependency inventory does not grant an unregistered operation',()=>{
 assert.deepEqual(inspectIndependentCasOperationDependencies('unregistered-write'),{
  status:'BLOCKED',code:'UNREGISTERED_OPERATION',files:[],sharedFiles:[],operationFiles:[],externalRuntimeFiles:[],executionAuthorized:false
 });
});
test('dependency inventory does not permit skipping full bundle verification',t=>{
 const x=fixture(t),files=inspectIndependentCasOperationDependencies('controller-b-policy-readonly').files;
 const unrelated=independentCasFiles.find(p=>!files.includes(p));
 fs.writeFileSync(path.join(x.root,unrelated),'modified');
 assert.equal(verifyIndependentCasBundle(x).status,'BLOCKED');
});

test('static import audit detects unpinned transitive module',()=>{
 const entry='tools/independent-cas-watchdog-runtime.mjs';
 const dependency='tools/independent-cas-readonly-dispatch.mjs';
 const readSource=file=>file===entry?"import './independent-cas-readonly-dispatch.mjs';":'';
 const result=auditIndependentCasImportClosure({entry,files:[entry],readSource});
 assert.equal(result.code,'IMPORT_AUDIT_UNPINNED_DEPENDENCY');
 assert.equal(result.detail,dependency);
});
test('static import audit accepts a fully pinned acyclic closure',()=>{
 const entry='tools/independent-cas-watchdog-runtime.mjs';
 const dependency='tools/independent-cas-readonly-dispatch.mjs';
 const readSource=file=>file===entry?"import {x} from './independent-cas-readonly-dispatch.mjs';":'export const x=1;';
 const result=auditIndependentCasImportClosure({entry,files:[entry,dependency],readSource});
 assert.equal(result.status,'OBSERVED');
 assert.deepEqual(result.files,[dependency,entry].sort());
 assert.equal(result.executionAuthorized,false);
});
test('static import audit refuses unregistered local modules and dynamic imports',()=>{
 const entry='tools/independent-cas-watchdog-runtime.mjs';
 const base={entry,files:[entry]};
 assert.equal(auditIndependentCasImportClosure({...base,readSource:()=> "import './unregistered.mjs';"}).code,
  'IMPORT_AUDIT_UNREGISTERED_DEPENDENCY');
 assert.equal(auditIndependentCasImportClosure({...base,readSource:()=> "await import('./independent-cas-readonly-dispatch.mjs')"}).code,
  'IMPORT_AUDIT_DYNAMIC_IMPORT_REVIEW');
});
test('static import audit rejects a missing source and duplicate file entries',()=>{
 const entry='tools/independent-cas-watchdog-runtime.mjs';
 assert.equal(auditIndependentCasImportClosure({entry,files:[entry],readSource:()=>null}).code,'IMPORT_AUDIT_SOURCE_UNAVAILABLE');
 assert.equal(auditIndependentCasImportClosure({entry,files:[entry,entry],readSource:()=>''}).code,'IMPORT_AUDIT_FILE_SET_INVALID');
});

test('static import audit follows multiline named imports',()=>{
 const entry='tools/independent-cas-watchdog-runtime.mjs';
 const dependency='tools/independent-cas-readonly-dispatch.mjs';
 const source="import {\\n  processIndependentCasReadOnlyBatch,\\n  processIndependentCasReadOnly\\n} from './independent-cas-readonly-dispatch.mjs';";
 const result=auditIndependentCasImportClosure({entry,files:[entry],readSource:()=>source});
 assert.equal(result.code,'IMPORT_AUDIT_UNPINNED_DEPENDENCY');
 assert.equal(result.detail,dependency);
});

test('static import audit follows export-star and namespace imports',()=>{
 const entry='tools/independent-cas-watchdog-runtime.mjs';
 const dependency='tools/independent-cas-readonly-dispatch.mjs';
 for(const declaration of [
  "export * from './independent-cas-readonly-dispatch.mjs';",
  "export * as dispatch from './independent-cas-readonly-dispatch.mjs';",
  "import * as dispatch from './independent-cas-readonly-dispatch.mjs';",
  "import dispatch, * as namespace from './independent-cas-readonly-dispatch.mjs';"
 ]){
  const out=auditIndependentCasImportClosure({entry,files:[entry],readSource:()=>declaration});
  assert.equal(out.code,'IMPORT_AUDIT_UNPINNED_DEPENDENCY',declaration);
  assert.equal(out.detail,dependency,declaration);
 }
});

test('installed runtime refuses partial loading until dynamic imports are reviewed',()=>{
 const entry='tools/independent-cas-watchdog-runtime.mjs';
 const readSource=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
 // Runtime dynamically imports the A/B/C engine and maintenance agent.
 // The audit must never certify this entrypoint as a safe partial bundle.
 const full=auditIndependentCasImportClosure({entry,files:independentCasFiles,readSource});
 assert.equal(full.code,'IMPORT_AUDIT_DYNAMIC_IMPORT_REVIEW');
 assert.equal(full.executionAuthorized,false);
 for(const operation of Object.keys(independentCasOperationDependencies)){
  const proposed=[entry,...independentCasOperationDependencies[operation]];
  const result=auditIndependentCasImportClosure({entry,files:proposed,readSource});
  assert.equal(result.code,'IMPORT_AUDIT_DYNAMIC_IMPORT_REVIEW',operation);
  assert.equal(result.executionAuthorized,false);
 }
});

test('diagnostic reveals all runtime static dependencies without authorizing dynamic imports',()=>{
 const entry='tools/independent-cas-watchdog-runtime.mjs';
 const result=inspectIndependentCasStaticClosure({entry,
  readSource:file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8')});
 assert.equal(result.status,'OBSERVED');
 assert.equal(result.code,'STATIC_CLOSURE_DYNAMIC_IMPORTS_UNRESOLVED');
 assert.ok(result.files.includes(entry));
  for(const file of ['tools/independent-cas-bundle-verifier.mjs','tools/independent-cas-operation-router.mjs','tools/independent-cas-operation-executor.mjs','tools/independent-cas-operation-handlers.mjs'])
   assert.ok(result.files.includes(file),file);
  assert.ok(result.files.every(file=>independentCasFiles.includes(file)));
 assert.ok(result.dynamicImportFiles.includes(entry));
 assert.equal(result.executionAuthorized,false);
});
test('static closure diagnostic rejects an unregistered local import',()=>{
 const entry='tools/independent-cas-watchdog-runtime.mjs';
 const result=inspectIndependentCasStaticClosure({entry,
  readSource:()=> "import './unregistered.mjs';"});
 assert.equal(result.code,'STATIC_CLOSURE_UNREGISTERED_DEPENDENCY');
 assert.equal(result.executionAuthorized,false);
});

test('operation dependency inventory includes shared runtime and operation-specific files without authorizing partial verification',()=>{
 for(const operation of Object.keys(independentCasOperationDependencies)){
  const result=inspectIndependentCasOperationDependencies(operation);
  assert.equal(result.status,'OBSERVED',operation);
  assert.equal(result.code,'DEPENDENCY_INVENTORY_ONLY',operation);
  assert.equal(result.executionAuthorized,false,operation);
  assert.equal(result.fullBundleRequired,true,operation);
  assert.deepEqual(result.sharedFiles,[...independentCasSharedDependencies],operation);
  assert.deepEqual(result.operationFiles,[...independentCasOperationDependencies[operation]],operation);
  assert.ok(result.files.every(file=>independentCasFiles.includes(file)),operation);
  assert.ok(independentCasSharedDependencies.every(file=>result.files.includes(file)),operation);
  assert.ok(independentCasOperationDependencies[operation].every(file=>result.files.includes(file)),operation);
  assert.deepEqual(result.externalRuntimeFiles,[...independentCasExternalRuntimeDependencies],operation);
 }
});
test('shared and operation-specific dependency inventory contains no duplicates or unpinned paths',()=>{
 assert.equal(new Set(independentCasSharedDependencies).size,independentCasSharedDependencies.length);
 assert.ok(independentCasSharedDependencies.every(file=>independentCasFiles.includes(file)));
 for(const files of Object.values(independentCasOperationDependencies)){
  assert.equal(new Set(files).size,files.length);
  assert.ok(files.every(file=>independentCasFiles.includes(file)));
 }
 assert.equal(inspectIndependentCasOperationDependencies('unknown').executionAuthorized,false);
});
