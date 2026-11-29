import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
export const independentCasFiles=Object.freeze([
 'tools/independent-cas-contract.mjs',
 'tools/independent-cas-installed-bytes.mjs',
 'tools/independent-cas-projection.mjs',
 'tools/independent-cas-watchdog-runtime.mjs',
 'tools/independent-cas-intake.mjs',
 'tools/independent-cas-watchdog-adapter.mjs',
 'tools/independent-cas-receipt-store.mjs',
 'tools/independent-cas-local-observation.mjs',
 'tools/independent-cas-readonly-dispatch.mjs'
]);
export function verifyIndependentCasBundle({root,manifest,expectedManifestSha256}={}){
 const blocked=(code)=>({status:'BLOCKED',code,executionAuthorized:false});
 try{
  if(typeof root!=='string'||!path.isAbsolute(root)||!manifest||
   manifest.schema!=='ZGMINI_INDEPENDENT_CAS_BUNDLE_V1'||
   !Array.isArray(manifest.files)||manifest.files.length!==independentCasFiles.length||
   typeof expectedManifestSha256!=='string'||!/^[a-f0-9]{64}$/.test(expectedManifestSha256))
   return blocked('BUNDLE_MANIFEST_INVALID');
  // Validate every ancestor of the fixed bundle root. Checking only the
  // root leaf still follows a symlinked parent and can redirect the bundle.
  for(let current=path.resolve(root);;current=path.dirname(current)){
   const st=fs.lstatSync(current);
   if(!st.isDirectory()||st.isSymbolicLink())return blocked('BUNDLE_ROOT_INVALID');
   if(path.dirname(current)===current)break;
  }
  const manifestBytes=Buffer.from(JSON.stringify(manifest));
  if(sha(manifestBytes)!==expectedManifestSha256)return blocked('BUNDLE_MANIFEST_HASH_MISMATCH');
  const expected=new Map(independentCasFiles.map(x=>[x,null]));
  for(const entry of manifest.files){
   if(!entry||!expected.has(entry.path)||expected.get(entry.path)!==null||
     typeof entry.sha256!=='string'||!/^[a-f0-9]{64}$/.test(entry.sha256))
    return blocked('BUNDLE_FILE_SET_INVALID');
   expected.set(entry.path,entry.sha256);
  }
  for(const [relative,digest] of expected){
   const rootStat=fs.lstatSync(root);
   if(!rootStat.isDirectory()||rootStat.isSymbolicLink())return blocked('BUNDLE_ROOT_INVALID');
   const target=path.join(root,relative);
   const rel=path.relative(root,target);
   if(path.isAbsolute(rel)||rel==='..'||rel.startsWith('..'+path.sep))return blocked('BUNDLE_PATH_ESCAPE');
   let cursor=root;
   const parts=rel.split(path.sep);
   for(let i=0;i<parts.length;i++){
    cursor=path.join(cursor,parts[i]);
    const st=fs.lstatSync(cursor);
    if(st.isSymbolicLink()||(i<parts.length-1?!st.isDirectory():!st.isFile()))
     return blocked('BUNDLE_FILE_TYPE_INVALID');
   }
   if(sha(fs.readFileSync(target))!==digest)return blocked('BUNDLE_FILE_HASH_MISMATCH');
  }
  return {status:'PASS',code:'INDEPENDENT_CAS_BUNDLE_VERIFIED',executionAuthorized:false};
 }catch{return blocked('BUNDLE_VERIFICATION_UNAVAILABLE');}
}
