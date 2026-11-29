import fs from 'node:fs';
import {createHash} from 'node:crypto';

const ROOT='E:/ZGmini/automation/pc-maintenance';
const FILE=ROOT+'/MAINTENANCE_INSTALL.json';
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const unknown=()=>({schema:'ZGMINI_CI_CONTROLLER_B_POLICY_CAS_READONLY_V1',status:'STATE_UNKNOWN',code:'CI_POLICY_CAS_READONLY_UNAVAILABLE',policyCas:null,executionAuthorized:false,operationalWrites:0});

// Source-only candidate. No CLI, network, writes or public transport.
export function inspectPolicyCas(filesystem=fs){
 try{
  const dirs=['E:/','E:/ZGmini','E:/ZGmini/automation',ROOT];
  const ancestors=[];
  const sameIdentity=(a,b)=>a.dev===b.dev&&a.ino===b.ino;
  const sameFile=(a,b)=>b.isFile()&&b.nlink===1&&sameIdentity(a,b)&&a.size===b.size&&a.mtimeMs===b.mtimeMs&&a.ctimeMs===b.ctimeMs;
  for(const dir of dirs){
   const s=filesystem.lstatSync(dir);
   if(!s.isDirectory()||s.isSymbolicLink())return unknown();
   ancestors.push(s);
  }
  const before=filesystem.lstatSync(FILE);
  if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||before.size<1||before.size>131072)return unknown();
  const fd=filesystem.openSync(FILE,'r');
  let bytes;
  try{
   const opened=filesystem.fstatSync(fd);
   if(!sameFile(before,opened))return unknown();
   bytes=filesystem.readFileSync(fd);
   const after=filesystem.fstatSync(fd);
   if(!sameFile(before,after))return unknown();
   const current=filesystem.lstatSync(FILE);
   if(current.isSymbolicLink()||!sameFile(before,current))return unknown();
   for(let i=0;i<dirs.length;i++){
    const currentDir=filesystem.lstatSync(dirs[i]);
    if(!currentDir.isDirectory()||currentDir.isSymbolicLink()||!sameIdentity(ancestors[i],currentDir))return unknown();
   }
  }finally{filesystem.closeSync(fd);}
  if(!Buffer.isBuffer(bytes)||bytes.length!==before.size)return unknown();
  let m;
  try{m=JSON.parse(bytes.toString('utf8'));}catch{return {...unknown(),diagnostic:'MANIFEST_JSON_INVALID'};}
  const p=m?.ciControllerBPolicy;
  const diagnostic=reason=>({...unknown(),diagnostic:reason});
  if(!m||m.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1')return diagnostic('MANIFEST_SCHEMA_UNSUPPORTED');
  if(!p||typeof p!=='object'||Array.isArray(p))return diagnostic('POLICY_MISSING_OR_INVALID');
  if(!['ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V1','ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2'].includes(p.schema))return diagnostic('POLICY_SCHEMA_UNSUPPORTED');
  if(p.enabled===false)return diagnostic('POLICY_DISABLED');
  if(!m.files||typeof m.files!=='object'||Array.isArray(m.files)||Object.keys(m.files).length!==7)return diagnostic('MANIFEST_FILE_INVENTORY_MISMATCH');
  if(!sha(m.sourceSha)||typeof m.startupSha256!=='string'||!/^[a-f0-9]{64}$/.test(m.startupSha256)||p.enabled!==true||!Number.isSafeInteger(p.workflowId)||p.workflowId<=0||!sha(p.workflowBlobSha)||p.workflowPath!=='.github/workflows/ci-approval-controller-b.yml')return diagnostic('POLICY_IDENTITY_INVALID');
  if(p.schema.endsWith('_V2')&&(p.repositoryVisibility!=='public'||!sha(p.installedSha)||!sha(p.targetSha)||p.installedSha===p.targetSha||typeof p.manifestSha256!=='string'||!/^[a-f0-9]{64}$/.test(p.manifestSha256)))return diagnostic('POLICY_PUBLIC_SCOPE_INVALID');
  const keys=['schema','enabled','workflowId','workflowBlobSha','workflowPath',...(p.schema.endsWith('_V2')?['repositoryVisibility','installedSha','targetSha','manifestSha256']:[])];
  if(Object.keys(p).length!==keys.length||!keys.every(k=>Object.hasOwn(p,k)))return diagnostic('POLICY_FIELDS_MISMATCH');
  return {...unknown(),status:'PASS',code:'CI_POLICY_CAS_READONLY_OBSERVED',policyCas:{sourceSha:m.sourceSha,installedManifestSha256:createHash('sha256').update(bytes).digest('hex'),workflowId:p.workflowId,workflowBlobSha:p.workflowBlobSha}};
 }catch{return unknown();}
}

// Local-only comparison. The caller must obtain expected from an independently
// approved maintenance scope; this helper does not authenticate that scope.
export function comparePolicyCas(observation,expected){
 const keys=['sourceSha','installedManifestSha256','workflowId','workflowBlobSha'];
 const valid=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))&&sha(v.sourceSha)&&typeof v.installedManifestSha256==='string'&&/^[a-f0-9]{64}$/.test(v.installedManifestSha256)&&Number.isSafeInteger(v.workflowId)&&v.workflowId>0&&sha(v.workflowBlobSha);
 const verified=observation?.schema==='ZGMINI_CI_CONTROLLER_B_POLICY_CAS_READONLY_V1'&&observation.status==='PASS'&&observation.code==='CI_POLICY_CAS_READONLY_OBSERVED'&&observation.executionAuthorized===false&&observation.operationalWrites===0&&valid(observation.policyCas)&&valid(expected);
 return Object.freeze({schema:'ZGMINI_CI_POLICY_CAS_COMPARISON_V1',comparison:!verified?'STATE_UNKNOWN':keys.every(k=>observation.policyCas[k]===expected[k])?'MATCH':'MISMATCH',executionAuthorized:false,operationalWrites:0});
}
