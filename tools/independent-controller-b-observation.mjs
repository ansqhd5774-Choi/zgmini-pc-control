// Fixed-scope Controller B policy observation; no issue admission or execution authority.
// This module is source-only until independently reviewed and installed.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const hash=b=>createHash('sha256').update(b).digest('hex');
const unknown=code=>({schema:'ZGMINI_INDEPENDENT_CONTROLLER_B_OBSERVATION_V1',status:'UNKNOWN',code,executionAuthorized:false,operationalWrites:0});
const OBSERVED_KEYS=['schema','status','code','manifestSha256','installedSourceSha',
 'policySchema','workflowId','workflowBlobSha','workflowReferenceState','matchingRuntimeFiles',
 'executionAuthorized','operationalWrites'];
const UNKNOWN_KEYS=['schema','status','code','executionAuthorized','operationalWrites'];
// B observations may be persisted only in their two bounded, non-authorizing
// shapes. Do not accept arbitrary fields, paths, tokens, or execution grants.
export function validControllerBObservation(value){
 const record=value!==null&&typeof value==='object'&&!Array.isArray(value);
 if(!record)return false;
 const keys=Object.keys(value);
 if(value.schema!=='ZGMINI_INDEPENDENT_CONTROLLER_B_OBSERVATION_V1'||
    value.executionAuthorized!==false||value.operationalWrites!==0||
    typeof value.code!=='string'||!/^[A-Z0-9_]{1,80}$/.test(value.code))return false;
 if(value.status==='UNKNOWN')
  return keys.length===UNKNOWN_KEYS.length&&UNKNOWN_KEYS.every(k=>Object.hasOwn(value,k));
 return value.status==='OBSERVED'&&keys.length===OBSERVED_KEYS.length&&
  OBSERVED_KEYS.every(k=>Object.hasOwn(value,k))&&
  SHA64.test(value.manifestSha256??'')&&SHA40.test(value.installedSourceSha??'')&&
  value.policySchema==='ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2'&&
  value.workflowId===430972394&&
  value.workflowBlobSha==='d56e7feeeadeb96b5229c324fb6cdb2cbd92e052'&&
  value.workflowReferenceState==='RETIRED_REFERENCE_ONLY'&&value.matchingRuntimeFiles===7&&value.code==='CONTROLLER_B_POLICY_BYTES_OBSERVED';
}
// Local manifest bytes can be observed, but the pinned public B workflow is
// retired in the current single-PC design. Such evidence must never become a
// PASS for live B readiness or imply an executable receiver.
export function controllerBObservationResult(observation){
 if(!validControllerBObservation(observation))
  return {status:'UNKNOWN',code:'CONTROLLER_B_OBSERVATION_UNVERIFIED',executionAuthorized:false};
 if(observation.status==='UNKNOWN')
  return {status:'UNKNOWN',code:observation.code,executionAuthorized:false,observation};
 return {status:'UNKNOWN',code:'CONTROLLER_B_WORKFLOW_REFERENCE_RETIRED',
  executionAuthorized:false,observation};
}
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
  const policyKeys=['schema','enabled','workflowId','workflowBlobSha','workflowPath',
   'repositoryVisibility','installedSha','targetSha','manifestSha256'];
  if(Object.keys(policy).length!==policyKeys.length||!policyKeys.every(k=>Object.hasOwn(policy,k))||
     policy.schema!=='ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2'||policy.enabled!==true||
     policy.workflowId!==430972394||policy.workflowBlobSha!=='d56e7feeeadeb96b5229c324fb6cdb2cbd92e052'||
     policy.workflowPath!=='.github/workflows/ci-approval-controller-b.yml'||
     policy.repositoryVisibility!=='public'||
     policy.installedSha!=='66b8a66c6112441576917e0ac9fbe4d39cbd5eea'||
     policy.targetSha!=='15c109dcc2e64a9d2d443f50efc7fe4ce06ff807'||
     policy.manifestSha256!=='8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a')
   return unknown('CONTROLLER_B_POLICY_INVALID');
  return {schema:'ZGMINI_INDEPENDENT_CONTROLLER_B_OBSERVATION_V1',status:'OBSERVED',
   code:'CONTROLLER_B_POLICY_BYTES_OBSERVED',manifestSha256:hash(manifestBytes),
   installedSourceSha:manifest.sourceSha,policySchema:policy.schema,
   workflowId:policy.workflowId,workflowBlobSha:policy.workflowBlobSha,
   workflowReferenceState:'RETIRED_REFERENCE_ONLY',matchingRuntimeFiles,executionAuthorized:false,operationalWrites:0};
 }catch{return unknown('CONTROLLER_B_OBSERVATION_UNVERIFIED');}
}
