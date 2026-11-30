// Fixed-scope Controller B policy observation; no issue admission or execution authority.
// This module is source-only until independently reviewed and installed.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const hash=b=>createHash('sha256').update(b).digest('hex');
const unknown=code=>({schema:'ZGMINI_INDEPENDENT_CONTROLLER_B_OBSERVATION_V1',status:'UNKNOWN',code,executionAuthorized:false,operationalWrites:0});
const FILES=Object.freeze(['maintenance-contract.mjs','maintenance-apply.mjs','maintenance-agent.mjs','maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs','source-bundle-register.mjs'].map(n=>'tools/'+n));
function readPinned(io,root,relative,max=1048576){
 const target=path.join(root,relative);
 if(path.relative(root,target).startsWith('..')||path.isAbsolute(path.relative(root,target)))throw Error('PATH_ESCAPE');
 let cursor=root;
 for(const part of relative.split('/')){
  cursor=path.join(cursor,part);
  const st=io.lstatSync(cursor);
  if(st.isSymbolicLink())throw Error('ALIAS');
 }
 const before=io.lstatSync(target);
 if(!before.isFile()||before.nlink!==1||before.size<1||before.size>max)throw Error('FILE_INVALID');
 const bytes=io.readFileSync(target),after=io.lstatSync(target);
 if(!Buffer.isBuffer(bytes)||bytes.length!==before.size||before.ino!==after.ino||before.dev!==after.dev||
    before.size!==after.size||before.mtimeMs!==after.mtimeMs||before.ctimeMs!==after.ctimeMs)throw Error('FILE_CHANGED');
 return bytes;
}
export function observeIndependentControllerB({root='E:/ZGmini/automation/pc-maintenance',expectedManifestSha256,io=fs}={}){
 if(typeof root!=='string'||!path.isAbsolute(root)||!SHA64.test(expectedManifestSha256??''))
  return unknown('REQUEST_INVALID');
 try{
  const real=io.realpathSync(root);
  if(path.normalize(real).toLowerCase()!==path.normalize(root).toLowerCase()||
     !io.lstatSync(root).isDirectory()||io.lstatSync(root).isSymbolicLink())
   return unknown('ROOT_UNTRUSTED');
  const manifestBytes=readPinned(io,root,'MAINTENANCE_INSTALL.json',131072);
  if(hash(manifestBytes)!==expectedManifestSha256)return unknown('MANIFEST_HASH_MISMATCH');
  const manifest=JSON.parse(manifestBytes.toString('utf8'));
  if(!SHA40.test(manifest?.sourceSha??'')||!manifest.files||typeof manifest.files!=='object'||Array.isArray(manifest.files))
   return unknown('MANIFEST_INVALID');
  let matchingRuntimeFiles=0;
  for(const relative of FILES){
   if(!SHA64.test(manifest.files[relative]??''))return unknown('RUNTIME_MANIFEST_INVALID');
   if(hash(readPinned(io,root,relative))!==manifest.files[relative])return unknown('RUNTIME_HASH_MISMATCH');
   matchingRuntimeFiles++;
  }
  const policy=manifest.ciControllerBPolicy;
  if(!policy||typeof policy!=='object'||Array.isArray(policy))
   return unknown('CONTROLLER_B_POLICY_ABSENT');
  if(typeof policy.schema!=='string'||typeof policy.workflowId!=='string'||
     !SHA40.test(policy.workflowBlobSha??''))
   return unknown('CONTROLLER_B_POLICY_INVALID');
  return {schema:'ZGMINI_INDEPENDENT_CONTROLLER_B_OBSERVATION_V1',status:'OBSERVED',
   code:'CONTROLLER_B_POLICY_BYTES_OBSERVED',manifestSha256:hash(manifestBytes),
   installedSourceSha:manifest.sourceSha,policySchema:policy.schema,
   workflowId:policy.workflowId,workflowBlobSha:policy.workflowBlobSha,
   matchingRuntimeFiles,executionAuthorized:false,operationalWrites:0};
 }catch{return unknown('CONTROLLER_B_OBSERVATION_UNVERIFIED');}
}
