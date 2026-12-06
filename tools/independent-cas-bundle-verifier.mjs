import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
export const independentCasFiles=Object.freeze([
 'tools/independent-cas-bundle-verifier.mjs',
 'tools/independent-cas-contract.mjs',
 'tools/independent-cas-installed-bytes.mjs',
 'tools/independent-cas-projection.mjs',
 'tools/independent-cas-operation-router.mjs',
 'tools/independent-cas-operation-executor.mjs',
 'tools/independent-cas-operation-handlers.mjs',
 'tools/independent-cas-watchdog-runtime.mjs',
 'tools/independent-cas-intake.mjs',
 'tools/independent-cas-watchdog-adapter.mjs',
 'tools/independent-cas-receipt-store.mjs',
 'tools/independent-cas-local-observation.mjs',
 'tools/independent-cas-readonly-dispatch.mjs',
 'tools/independent-controller-b-observation.mjs',
 'tools/independent-cas-writer-observation.mjs',
 'tools/independent-writer/writer-install-preimage-readonly.mjs',
 'tools/independent-writer/pc-source-readonly.mjs',
 'tools/independent-writer/fixed-readonly-bytes.mjs',
 'tools/independent-writer/preimage-manifest-contract.mjs',
 'tools/independent-writer/native-after-preview-readonly.mjs',
 'tools/independent-writer/insert-only-patch.mjs'
]);
function directDirectoryChain(directory,io){
 const absolute=path.resolve(directory),volume=path.parse(absolute).root;
 if(!volume)return false;
 let cursor=volume;
 const root=io.lstatSync(cursor);
 if(!root.isDirectory()||root.isSymbolicLink())return false;
 for(const part of path.relative(volume,absolute).split(path.sep).filter(Boolean)){
  cursor=path.join(cursor,part);
  const st=io.lstatSync(cursor);
  if(!st.isDirectory()||st.isSymbolicLink())return false;
 }
 return true;
}
export function verifyIndependentCasBundle({root,manifest,expectedManifestSha256,io=fs}={}){
 const blocked=(code)=>({status:'BLOCKED',code,executionAuthorized:false});
 try{
  if(typeof root!=='string'||!path.isAbsolute(root)||!manifest||
   manifest.schema!=='ZGMINI_INDEPENDENT_CAS_BUNDLE_V1'||
   !Array.isArray(manifest.files)||manifest.files.length!==independentCasFiles.length||
   typeof expectedManifestSha256!=='string'||!/^[a-f0-9]{64}$/.test(expectedManifestSha256))
   return blocked('BUNDLE_MANIFEST_INVALID');
  const manifestBytes=Buffer.from(JSON.stringify(manifest));
  if(sha(manifestBytes)!==expectedManifestSha256)return blocked('BUNDLE_MANIFEST_HASH_MISMATCH');
  const expected=new Map(independentCasFiles.map(x=>[x,null]));
  for(const entry of manifest.files){
   if(!entry||!expected.has(entry.path)||expected.get(entry.path)!==null||
     typeof entry.sha256!=='string'||!/^[a-f0-9]{64}$/.test(entry.sha256))
    return blocked('BUNDLE_FILE_SET_INVALID');
   expected.set(entry.path,entry.sha256);
  }
  if(!directDirectoryChain(root,io))return blocked('BUNDLE_ROOT_INVALID');
  for(const [relative,digest] of expected){
   if(!digest||!directDirectoryChain(root,io))return blocked('BUNDLE_ROOT_INVALID');
   const target=path.join(root,relative);
   const rel=path.relative(root,target);
   if(path.isAbsolute(rel)||rel==='..'||rel.startsWith('..'+path.sep))return blocked('BUNDLE_PATH_ESCAPE');
   let cursor=root;
   const parts=rel.split(path.sep);
   for(let i=0;i<parts.length;i++){
    cursor=path.join(cursor,parts[i]);
    const st=io.lstatSync(cursor);
    if(st.isSymbolicLink()||(i<parts.length-1?!st.isDirectory():!st.isFile()||st.nlink!==1))
     return blocked('BUNDLE_FILE_TYPE_INVALID');
   }
   const before=io.lstatSync(target),bytes=io.readFileSync(target),after=io.lstatSync(target);
   if(!directDirectoryChain(root,io)||!after.isFile()||after.isSymbolicLink()||
      after.nlink!==1||before.size!==after.size||before.mtimeMs!==after.mtimeMs||
      before.ctimeMs!==after.ctimeMs||before.ino!==after.ino||before.dev!==after.dev||
      !Buffer.isBuffer(bytes)||bytes.length!==before.size||bytes.length!==after.size)
    return blocked('BUNDLE_FILE_CHANGED_DURING_READ');
   if(sha(bytes)!==digest)return blocked('BUNDLE_FILE_HASH_MISMATCH');
  }
  return {status:'PASS',code:'INDEPENDENT_CAS_BUNDLE_VERIFIED',executionAuthorized:false};
 }catch{return blocked('BUNDLE_VERIFICATION_UNAVAILABLE');}
}

/**
 * Audit-only dependency inventory. Shared files are required by intake,
 * authentication, claim, routing, execution, receipt and runtime bootstrap.
 * Operation files are additional observer-specific dependencies.
 *
 * This inventory never authorizes partial verification. The installed
 * watchdog still imports shared runtime modules and has external dynamic
 * imports that require their own trusted installation manifests.
 */
export const independentCasSharedDependencies=Object.freeze([
 'tools/independent-cas-bundle-verifier.mjs',
 'tools/independent-cas-contract.mjs',
 'tools/independent-cas-installed-bytes.mjs',
 'tools/independent-cas-operation-router.mjs',
 'tools/independent-cas-operation-executor.mjs',
 'tools/independent-cas-operation-handlers.mjs',
 'tools/independent-cas-watchdog-runtime.mjs',
 'tools/independent-cas-intake.mjs',
 'tools/independent-cas-watchdog-adapter.mjs',
 'tools/independent-cas-receipt-store.mjs',
 'tools/independent-cas-readonly-dispatch.mjs'
]);
export const independentCasExternalRuntimeDependencies=Object.freeze([
 'E:/ZGmini/automation/pc-control/controller/engine.mjs',
 'E:/ZGmini/automation/pc-maintenance/tools/maintenance-agent.mjs'
]);
export const independentCasOperationDependencies=Object.freeze({
 'operating-policy-cas-readonly':Object.freeze([
  'tools/independent-cas-projection.mjs',
  'tools/independent-cas-local-observation.mjs'
 ]),
 'controller-b-policy-readonly':Object.freeze([
  'tools/independent-controller-b-observation.mjs'
 ]),
 'writer-install-preimage-readonly':Object.freeze([
  'tools/independent-cas-writer-observation.mjs',
  'tools/independent-writer/writer-install-preimage-readonly.mjs',
  'tools/independent-writer/pc-source-readonly.mjs',
  'tools/independent-writer/fixed-readonly-bytes.mjs',
  'tools/independent-writer/preimage-manifest-contract.mjs'
 ]),
 'writer-bundle-refresh-preimage-readonly':Object.freeze([
  'tools/independent-cas-writer-observation.mjs',
  'tools/independent-writer/writer-install-preimage-readonly.mjs',
  'tools/independent-writer/pc-source-readonly.mjs',
  'tools/independent-writer/fixed-readonly-bytes.mjs',
  'tools/independent-writer/preimage-manifest-contract.mjs'
 ])
});
export function inspectIndependentCasOperationDependencies(operation){
 const operationFiles=independentCasOperationDependencies[operation];
 if(!operationFiles)return {status:'BLOCKED',code:'UNREGISTERED_OPERATION',files:[],sharedFiles:[],operationFiles:[],externalRuntimeFiles:[],executionAuthorized:false};
 const files=[...new Set([...independentCasSharedDependencies,...operationFiles])];
 return {status:'OBSERVED',code:'DEPENDENCY_INVENTORY_ONLY',files,sharedFiles:[...independentCasSharedDependencies],
  operationFiles:[...operationFiles],externalRuntimeFiles:[...independentCasExternalRuntimeDependencies],
  fullBundleRequired:true,executionAuthorized:false};
}

/**
 * Verify a proposed per-operation loading boundary against actual static
 * imports before it can be used to authorize partial bundle verification.
 * All transitive local imports must remain inside the pinned file set.
 */
/**
 * Read-only diagnostic of static imports. Unlike the authorization audit,
 * this intentionally reports dynamic imports as unresolved instead of
 * pretending they are part of a verified closure.
 */
export function inspectIndependentCasStaticClosure({entry,readSource}={}){
 const deny=(code,detail=null)=>({status:'UNKNOWN',code,detail,executionAuthorized:false});
 if(!independentCasFiles.includes(entry)||typeof readSource!=='function')
  return deny('STATIC_CLOSURE_INPUT_INVALID');
 const visited=new Set(),queue=[entry],dynamic=[];
 try{
  while(queue.length){
   const file=queue.shift();
   if(visited.has(file))continue;
   if(!independentCasFiles.includes(file))return deny('STATIC_CLOSURE_UNREGISTERED_DEPENDENCY',file);
   const source=readSource(file);
   if(typeof source!=='string')return deny('STATIC_CLOSURE_SOURCE_UNAVAILABLE',file);
   visited.add(file);
   if(/\bimport\s*\(/.test(source)||/\brequire\s*\(/.test(source))dynamic.push(file);
   const specifiers=[...source.matchAll(/\b(?:import|export)\s+(?:(?:\{[^}]*\}|\*(?:\s+as\s+\w+)?|[\w$]+(?:\s*,\s*(?:\{[^}]*\}|\*\s+as\s+\w+))?)\s+from\s*)?['"]([^'"]+)['"]/g)].map(m=>m[1]);
   for(const specifier of specifiers){
    if(!specifier.startsWith('.'))continue;
    const dependency=path.posix.normalize(path.posix.join(path.posix.dirname(file),specifier));
    if(!independentCasFiles.includes(dependency))return deny('STATIC_CLOSURE_UNREGISTERED_DEPENDENCY',dependency);
    queue.push(dependency);
   }
  }
  return {status:'OBSERVED',code:dynamic.length?'STATIC_CLOSURE_DYNAMIC_IMPORTS_UNRESOLVED':'STATIC_CLOSURE_OBSERVED',
   files:[...visited].sort(),dynamicImportFiles:dynamic.sort(),executionAuthorized:false};
 }catch{return deny('STATIC_CLOSURE_SOURCE_UNAVAILABLE');}
}
export function auditIndependentCasImportClosure({entry,files,readSource}={}){
 const deny=(code,detail=null)=>({status:'BLOCKED',code,detail,executionAuthorized:false});
 if(typeof entry!=='string'||!independentCasFiles.includes(entry)||
    !Array.isArray(files)||files.length<1||typeof readSource!=='function')
  return deny('IMPORT_AUDIT_INPUT_INVALID');
 const allowed=new Set(files);
 if(allowed.size!==files.length||!files.every(x=>independentCasFiles.includes(x))||!allowed.has(entry))
  return deny('IMPORT_AUDIT_FILE_SET_INVALID');
 const visited=new Set(),queue=[entry];
 try{
  while(queue.length){
   const file=queue.shift();
   if(visited.has(file))continue;
   if(!allowed.has(file))return deny('IMPORT_AUDIT_UNPINNED_DEPENDENCY',file);
   visited.add(file);
   const source=readSource(file);
   if(typeof source!=='string')return deny('IMPORT_AUDIT_SOURCE_UNAVAILABLE',file);
   // This is a conservative audit, not a JavaScript parser. Dynamic imports
   // require explicit review; no regex-derived list grants execution rights.
   if(/\bimport\s*\(/.test(source)||/\brequire\s*\(/.test(source))
    return deny('IMPORT_AUDIT_DYNAMIC_IMPORT_REVIEW',file);
   // Multiline import/export declarations are common. A line-only matcher
   // silently omits them, incorrectly claiming a complete dependency graph.
   const specifiers=[...source.matchAll(/\b(?:import|export)\s+(?:(?:\{[^}]*\}|\*(?:\s+as\s+\w+)?|[\w$]+(?:\s*,\s*(?:\{[^}]*\}|\*\s+as\s+\w+))?)\s+from\s*)?['"]([^'"]+)['"]/g)].map(m=>m[1]);
   for(const specifier of specifiers){
    if(!specifier.startsWith('.'))continue;
    const dependency=path.posix.normalize(path.posix.join(path.posix.dirname(file),specifier));
    if(!independentCasFiles.includes(dependency))return deny('IMPORT_AUDIT_UNREGISTERED_DEPENDENCY',dependency);
    if(!allowed.has(dependency))return deny('IMPORT_AUDIT_UNPINNED_DEPENDENCY',dependency);
    queue.push(dependency);
   }
  }
  return {status:'OBSERVED',code:'IMPORT_CLOSURE_AUDITED',files:[...visited].sort(),executionAuthorized:false};
 }catch{return deny('IMPORT_AUDIT_SOURCE_UNAVAILABLE');}
}
