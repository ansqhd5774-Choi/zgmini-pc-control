import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {nextRuntimeFiles,requireDirectInstalledFiles,requireNoUnfinishedHandoff,requireOriginalStartupBytes,requireReceiverOrigin,requireCurrentReceiverIdentity} from './handoff-maintenance.mjs';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const sha40=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const sha64=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const root='E:/ZGmini/automation/pc-maintenance';
const approvedInstalledSourceSha='e588d2f42e49d5cad734ce6137ada510387810d4';
const approvedTargetSourceSha='21854e1a250f3b4795b20d1fdf00b5da0296da30';
const approvedPriorWorkflowBlobSha='096ed86c8ce75bc5a3a71d638ea57606d6b1d820';


const approvedControllerBPolicy=Object.freeze({
 schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',
 enabled:true,
 workflowId:430972394,
 workflowBlobSha:'d56e7feeeadeb96b5229c324fb6cdb2cbd92e052',
 workflowPath:'.github/workflows/ci-approval-controller-b.yml',
 repositoryVisibility:'public',
 installedSha:'66b8a66c6112441576917e0ac9fbe4d39cbd5eea',
 targetSha:'15c109dcc2e64a9d2d443f50efc7fe4ce06ff807',
 manifestSha256:'8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a'
});
const approvedRuntimeHashes=Object.freeze({
 'tools/maintenance-contract.mjs':'527e71e20c8f12d4698a9b8aa04e9748b74bceaf615f24a775f4f904ca03aa74',
 'tools/maintenance-apply.mjs':'cf0d9c82fa25c343c0d540b6c432c3e6d090c9924474851c22c277867d841096',
 'tools/maintenance-agent.mjs':'0a80b485ddd9d1d78995a38759233b3c60b9273dc5ab37a0e5bf1e47fc350d34',
 'tools/maintenance-lock.mjs':'d53be9486c2c86c816969cc80a3f1c97623f2ee10aae6882ae9fc7ed4dc5fecd',
 'tools/update.mjs':'8b46919994b8b2758be9fd83c35f6155b5625b17d6e3a922200fa5a7375bdc04',
 'tools/maintenance-ancestry.vbs':'0af210b7003347a6c0ee6dcde20c1e74ecb3a8cbcfc9a9a6667702c7d794c516',
 'tools/source-bundle-register.mjs':'af31ab1f6a159aa1d8467d2585eb16750e8a1a293f9ecfb90b85c388d8640d70'
});
export function requireApprovedInstallIdentity(manifest){
 const p=manifest?.ciControllerBPolicy;
 const samePolicy=p&&Object.keys(approvedControllerBPolicy).length===Object.keys(p).length
  &&Object.entries(approvedControllerBPolicy).every(([key,value])=>p[key]===value);
 const files=manifest?.files;
 const sameFiles=files&&Object.keys(files).length===nextRuntimeFiles.length
  &&nextRuntimeFiles.every(rel=>files[rel]===approvedRuntimeHashes[rel]);
 if(manifest?.sourceSha!==approvedTargetSourceSha)
  throw Error('APPROVED_INSTALL_IDENTITY_MISMATCH');
 if(!samePolicy)throw Error('APPROVED_INSTALL_IDENTITY_MISMATCH');
 if(!sameFiles)throw Error('APPROVED_INSTALL_IDENTITY_MISMATCH');
 return true;
}
export function identifyWindowsReceiver(pid,io=fs,exec=execFileSync){
 if(!Number.isSafeInteger(pid)||pid<1||pid>2147483647)throw Error('INVALID_PID');
 const rel='tools/maintenance-ancestry.vbs';
 requireDirectInstalledFiles(root,[rel],io);
 const helper=path.join(root,rel);
 if(hash(io.readFileSync(helper))!=='0af210b7003347a6c0ee6dcde20c1e74ecb3a8cbcfc9a9a6667702c7d794c516')throw Error('HELPER_PIN_MISMATCH');
 const output=exec('C:/Windows/System32/cscript.exe',['//NoLogo',helper,'IDENTIFY',String(pid)],{encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:4096});
 requireDirectInstalledFiles(root,[rel],io);
 if(hash(io.readFileSync(helper))!=='0af210b7003347a6c0ee6dcde20c1e74ecb3a8cbcfc9a9a6667702c7d794c516')throw Error('HELPER_PIN_MISMATCH');
 return output;
}
export const maintenanceAclPolicyCandidate=Object.freeze({
 schema:'ZGMINI_MAINTENANCE_DACL_POLICY_V1',
 revision:'PC-C06-OBSERVED-20261130',
 scope:'EXACT_14_NAMED_OBJECTS_ONLY',
 recursiveDescendantsIncluded:false,
 ownerMetadataIncluded:false,
 scopeLimit:'No claim is made about descendants not individually named in targets or their Windows owner metadata.',
 approvalStatus:'PENDING_OWNER_APPROVAL',
 ownerApproved:false,
 approvalBasis:'Observed-state DACL candidate; not yet Owner-approved',
 operatorAccount:'PC\\c06',
 operatorSid:'S-1-5-21-1827498423-240436441-3347350340-1001',
 targets:Object.freeze([
  ...['.','tools','receivers','leases','backups'].map(label=>Object.freeze({
   label,aces:Object.freeze([
    'NT AUTHORITY\\SYSTEM:(I)(OI)(CI)(F)',
    'PC\\c06:(I)(OI)(CI)(F)'
   ])
  })),
  ...['MAINTENANCE_INSTALL.json',...nextRuntimeFiles].map(label=>Object.freeze({
   label,aces:Object.freeze([
    'NT AUTHORITY\\SYSTEM:(I)(F)',
    'PC\\c06:(I)(F)'
   ])
  })),
  Object.freeze({label:'startup:ZGMINI_PC_MAINTENANCE.vbs',aces:Object.freeze([
   'PC\\CodexSandboxUsers:(I)(RX)',
   'NT AUTHORITY\\SYSTEM:(I)(F)',
   'BUILTIN\\Administrators:(I)(F)',
   'PC\\c06:(I)(F)'
  ])})
 ])
});
export const maintenanceAclPolicyCandidateSha256=hash(Buffer.from(JSON.stringify(maintenanceAclPolicyCandidate)));
const requiredAclObservationPaths=Object.freeze(maintenanceAclPolicyCandidate.targets.map(x=>x.label));
function parseIcaclsEntries(output,target){
 if(typeof output!=='string')return null;
 const rows=output.replace(/\r/g,'').split('\n');
 const first=rows.shift()??'';
 if(first.slice(0,target.length).toLowerCase()!==target.toLowerCase())return null;
 const lines=[first.slice(target.length),...rows].map(x=>x.trim()).filter(Boolean);
 const entries=[];
 for(const line of lines){
  const match=line.match(/^(.+?):((?:\([A-Za-z0-9_-]+\))+)$/
  );
  if(match){
   entries.push(match[1].replace(/\s+/g,' ').toUpperCase()+':'+match[2].toUpperCase());
   continue;
  }
  const summary=/^(?:Successfully processed \d+ files?; Failed processing 0 files?|\d+ 파일을 처리했으며 \d+ 파일은 처리하지 못했습니다\.?)$/i;
  if(summary.test(line))continue;
  return null;
 }
 return entries.length?entries.sort():null;
}
function completeAclObservation(value){
 const statusMatchesPolicy=maintenanceAclPolicyCandidate.ownerApproved===true
  ?value?.status==='ACL_POLICY_VERIFIED'&&value.aclVerified===true
  :value?.status==='ACL_POLICY_MATCHED_UNAPPROVED'&&value.aclVerified===false;
 return statusMatchesPolicy
  &&value.scope==='EXACT_14_NAMED_OBJECTS_ONLY'
  &&value.recursiveDescendantsIncluded===false
  &&value.ownerMetadataIncluded===false
  &&value.policySha256===maintenanceAclPolicyCandidateSha256
  &&Array.isArray(value.entries)
  &&value.entries.length===requiredAclObservationPaths.length
  &&requiredAclObservationPaths.every(label=>{
   const entry=value.entries.find(item=>item?.path===label);
   return typeof entry?.sha256==='string'&&/^[a-f0-9]{64}$/.test(entry.sha256);
  });
}
export function inspectAcl(rootPath,platform=process.platform,spawn=execFileSync,startupPath=null,io=fs){
 if(platform!=='win32')return {status:'NOT_WINDOWS',aclVerified:false};
 const targets=[
  {label:'.',file:false,root:rootPath},
  {label:'tools',file:false,root:path.join(rootPath,'tools')},
  {label:'receivers',file:false,root:path.join(rootPath,'receivers')},
  {label:'leases',file:false,root:path.join(rootPath,'leases')},
  {label:'backups',file:false,root:path.join(rootPath,'backups')},
  {label:'MAINTENANCE_INSTALL.json',file:true,root:path.join(rootPath,'MAINTENANCE_INSTALL.json')},
  ...nextRuntimeFiles.map(rel=>({label:rel,file:true,root:path.join(rootPath,rel)})),
  ...(startupPath?[{label:'startup:ZGMINI_PC_MAINTENANCE.vbs',file:true,root:startupPath}]:[])
 ];
 const entries=[],mismatches=[];
 try{
  for(const item of targets){
   if(item.file){
    const parent=path.dirname(item.root),name=path.basename(item.root);
    requireDirectInstalledFiles(parent,[name],io);
   }else{
    const stat=io.lstatSync(item.root);
    if(!stat.isDirectory()||stat.isSymbolicLink())return {status:'ACL_QUERY_UNAVAILABLE',aclVerified:false};
   }
   const target=path.win32.normalize(item.root);
   const output=spawn('C:/Windows/System32/icacls.exe',[target],{
    encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:32768
   });
   const observed=parseIcaclsEntries(output,target);
   if(!observed)return {status:'ACL_QUERY_UNAVAILABLE',aclVerified:false};
   if(item.file)requireDirectInstalledFiles(path.dirname(item.root),[path.basename(item.root)],io);
   const expected=maintenanceAclPolicyCandidate.targets.find(x=>x.label===item.label)?.aces
    .map(x=>x.toUpperCase()).sort();
   if(!expected)return {status:'ACL_POLICY_DEFINITION_INVALID',aclVerified:false};
   const observedSha256=hash(Buffer.from(observed.join('\n')));
   entries.push({path:item.label,sha256:observedSha256,aceCount:observed.length});
   if(observed.length!==expected.length||observed.some((ace,index)=>ace!==expected[index])){
    mismatches.push({path:item.label,expectedSha256:hash(Buffer.from(expected.join('\n'))),
     observedSha256,expectedAceCount:expected.length,observedAceCount:observed.length});
   }
  }
  if(entries.length!==requiredAclObservationPaths.length)
   return {status:'ACL_QUERY_UNAVAILABLE',aclVerified:false};
  if(mismatches.length)return {status:'ACL_POLICY_MISMATCH',aclVerified:false,
   scope:'EXACT_14_NAMED_OBJECTS_ONLY',recursiveDescendantsIncluded:false,ownerMetadataIncluded:false,
   policyId:maintenanceAclPolicyCandidate.revision,policySha256:maintenanceAclPolicyCandidateSha256,
   entries,mismatches};
  if(maintenanceAclPolicyCandidate.ownerApproved!==true)return {status:'ACL_POLICY_MATCHED_UNAPPROVED',aclVerified:false,
   scope:'EXACT_14_NAMED_OBJECTS_ONLY',recursiveDescendantsIncluded:false,ownerMetadataIncluded:false,
   policyId:maintenanceAclPolicyCandidate.revision,policySha256:maintenanceAclPolicyCandidateSha256,entries};
  return {status:'ACL_POLICY_VERIFIED',aclVerified:true,
   scope:'EXACT_14_NAMED_OBJECTS_ONLY',recursiveDescendantsIncluded:false,ownerMetadataIncluded:false,
   policyId:maintenanceAclPolicyCandidate.revision,policySha256:maintenanceAclPolicyCandidateSha256,entries};
 }catch{return {status:'ACL_QUERY_UNAVAILABLE',aclVerified:false};}
}
export function resolveBackupPath(rootPath,io=fs){
 try{
  const manifestPath=path.join(rootPath,'MAINTENANCE_INSTALL.json');
  requireDirectInstalledFiles(rootPath,['MAINTENANCE_INSTALL.json'],io);
  const stat=io.lstatSync(manifestPath);
  if(stat.size<1||stat.size>131072)return null;
  const bytes=io.readFileSync(manifestPath);
  if(bytes.length!==stat.size)return null;
  const manifest=JSON.parse(bytes.toString('utf8'));
  if(manifest.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||manifest.sourceSha!==approvedTargetSourceSha)return null;
  requireDirectInstalledFiles(rootPath,['MAINTENANCE_INSTALL.json'],io);
  if(!io.readFileSync(manifestPath).equals(bytes))return null;
  return path.join(rootPath,'backups','handoff-'+manifest.sourceSha);
 }catch{return null;}
}
export function inspect(rootPath,io=fs,startupPath=null,identify=null,backupPath=null){
 const result={schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',status:'STATE_UNKNOWN',executionAuthorized:false,operationalWrites:0,receiverVerified:false,aclVerified:false,backupVerified:false,startupVerified:false};
 let stage='ROOT_FILE_DIRECTNESS';
 try{
  const name='MAINTENANCE_INSTALL.json';
  stage='FINAL_RUNTIME_READBACK';
  requireDirectInstalledFiles(rootPath,[name,...nextRuntimeFiles],io);
  const read=rel=>io.readFileSync(path.join(rootPath,rel));
  stage='MANIFEST_READ';
  const stat=io.lstatSync(path.join(rootPath,name));
  if(stat.size<1||stat.size>131072)return result;
  const bytes=read(name);
  if(bytes.length!==stat.size)return result;
  const m=JSON.parse(bytes.toString('utf8'));
  if(m.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1')return result;
  stage='APPROVED_IDENTITY';
  requireApprovedInstallIdentity(m);
  const p=m.ciControllerBPolicy;
  stage='RUNTIME_HASHES';
  if(!nextRuntimeFiles.every(rel=>sha64(m.files[rel])&&hash(read(rel))===m.files[rel]))return result;
  // Handoff journals are trust-boundary inputs too: reject symlinked or hardlinked
  // journal files before the shared helper reads them, otherwise an external
  // PASS record could mask an unfinished in-root handoff.
  stage='HANDOFF_JOURNAL_GUARD';
  for(const journal of io.readdirSync(rootPath).filter(name=>/^handoff-[a-f0-9]{40}\.json$/.test(name))){
   requireDirectInstalledFiles(rootPath,[journal],io);
  }
  stage='HANDOFF_JOURNAL_STATUS';
  requireNoUnfinishedHandoff(rootPath,io);
  stage='LEASE_AND_RECOVERY_MARKERS';
  for(const rel of ['leases/controller-install','leases/receiver/RECOVERY_REQUIRED.json','HANDOFF_RECEIVER_PROBE_GUARD.json','STOP_REQUEST.json']){
   try{io.lstatSync(path.join(rootPath,rel));return result;}catch(e){if(e?.code!=='ENOENT')return result;}
  }
  requireDirectInstalledFiles(rootPath,[name,...nextRuntimeFiles],io);
  if(!read(name).equals(bytes)||!nextRuntimeFiles.every(rel=>hash(read(rel))===m.files[rel]))return result;
  stage='STARTUP_VERIFICATION';
  if(startupPath!==null){
   requireDirectInstalledFiles(path.dirname(startupPath),[path.basename(startupPath)],io);
   requireOriginalStartupBytes(m,io.readFileSync(startupPath));
   requireDirectInstalledFiles(path.dirname(startupPath),[path.basename(startupPath)],io);
   requireOriginalStartupBytes(m,io.readFileSync(startupPath));
   if(!read(name).equals(bytes))return result;
   result.startupVerified=true;
  }
  stage='BACKUP_VERIFICATION';
  if(backupPath!==null){
   const snapshotPath=path.join(backupPath,'SNAPSHOT.json');
   requireDirectInstalledFiles(backupPath,['SNAPSHOT.json'],io);
   const snapshotStat=io.lstatSync(snapshotPath);
   if(snapshotStat.size<1||snapshotStat.size>131072)return result;
   const snapshotBytes=io.readFileSync(snapshotPath);
   if(snapshotBytes.length!==snapshotStat.size)return result;
   const snapshot=JSON.parse(snapshotBytes.toString('utf8'));
   const allowed=new Set([...nextRuntimeFiles,'MAINTENANCE_INSTALL.json','startup.vbs']);
   const entries=Object.entries(snapshot);
   if(entries.length!==nextRuntimeFiles.length+2||entries.some(([rel,digest])=>!allowed.has(rel)||!sha64(digest)))return result;
   // The handoff backup is deliberately the PREVIOUS generation while
   // the live installation is the approved TARGET generation. Bind the
   // archive to its own prior manifest, not to the new live manifest.
   const archivedManifestPath=path.join(backupPath,'MAINTENANCE_INSTALL.json');
   requireDirectInstalledFiles(backupPath,['MAINTENANCE_INSTALL.json'],io);
   const archivedStat=io.lstatSync(archivedManifestPath);
   if(archivedStat.size<1||archivedStat.size>131072)return result;
   const archivedBytes=io.readFileSync(archivedManifestPath);
   if(archivedBytes.length!==archivedStat.size)return result;
   const archived=JSON.parse(archivedBytes.toString('utf8'));
   const priorPolicy={...approvedControllerBPolicy,workflowBlobSha:approvedPriorWorkflowBlobSha};
   const archivedPolicy=archived?.ciControllerBPolicy;
   const samePriorPolicy=archivedPolicy&&Object.keys(priorPolicy).length===Object.keys(archivedPolicy).length
    &&Object.entries(priorPolicy).every(([key,value])=>archivedPolicy[key]===value);
   const archivedFiles=archived?.files;
   if(archived?.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'
      ||archived.sourceSha!==approvedInstalledSourceSha
      ||!sha64(archived.startupSha256)||!samePriorPolicy
      ||!archivedFiles||Object.keys(archivedFiles).length!==nextRuntimeFiles.length
      ||!nextRuntimeFiles.every(rel=>archivedFiles[rel]===approvedRuntimeHashes[rel]))return result;
   const expected=new Map(nextRuntimeFiles.map(rel=>[rel,archivedFiles[rel]]));
   expected.set('MAINTENANCE_INSTALL.json',hash(archivedBytes));
   expected.set('startup.vbs',archived.startupSha256);
   if(entries.some(([rel,digest])=>expected.get(rel)!==digest))return result;
   const observedBackupBytes=new Map();
   for(const [rel,digest] of entries){
    requireDirectInstalledFiles(backupPath,[rel],io);
    const file=path.join(backupPath,rel),fileStat=io.lstatSync(file);
    if(fileStat.size<1||fileStat.size>16777216)return result;
    const fileBytes=io.readFileSync(file);
    if(fileBytes.length!==fileStat.size||hash(fileBytes)!==digest)return result;
    observedBackupBytes.set(rel,fileBytes);
   }
   // Re-read every backup file after the full snapshot pass. A one-time hash
   // is not a stable observation if a file can change before this function
   // returns; bind both bytes and metadata to the same read-only window.
   for(const [rel,priorBytes] of observedBackupBytes){
    const file=path.join(backupPath,rel);
    requireDirectInstalledFiles(backupPath,[rel],io);
    const fileStat=io.lstatSync(file),currentBytes=io.readFileSync(file);
    if(currentBytes.length!==fileStat.size||!currentBytes.equals(priorBytes))return result;
   }
   requireDirectInstalledFiles(backupPath,['SNAPSHOT.json'],io);
   const finalSnapshotStat=io.lstatSync(snapshotPath);
   if(finalSnapshotStat.size!==snapshotBytes.length||
      !io.readFileSync(snapshotPath).equals(snapshotBytes))return result;
   requireDirectInstalledFiles(backupPath,['MAINTENANCE_INSTALL.json'],io);
   if(!io.readFileSync(archivedManifestPath).equals(archivedBytes))return result;
   result.backupVerified=true;
  }
  stage='RECEIVER_VERIFICATION';
  if(identify!==null){
   const ownerRel='leases/receiver/owner.json';
   requireDirectInstalledFiles(rootPath,[ownerRel],io);
   const ownerBytes=read(ownerRel),owner=JSON.parse(ownerBytes.toString('utf8'));
   if(!/^[a-f0-9-]{36}$/.test(owner.nonce??''))return result;
   const proofRel='receivers/'+owner.nonce+'.json';
   requireDirectInstalledFiles(rootPath,[proofRel],io);
   const proofBytes=read(proofRel),proof=JSON.parse(proofBytes.toString('utf8'));
   requireReceiverOrigin(owner,proof,m);
   requireCurrentReceiverIdentity(owner,proof,m,identify(owner.pid));
   requireDirectInstalledFiles(rootPath,[ownerRel,proofRel],io);
   if(!read(ownerRel).equals(ownerBytes)||!read(proofRel).equals(proofBytes)||!read(name).equals(bytes))return result;
   result.receiverVerified=true;
  }
  return {...result,status:'FILES_OBSERVED',sourceSha:m.sourceSha,manifestSha256:hash(bytes),workflowBlobSha:p.workflowBlobSha,workflowId:p.workflowId,runtimeFilesVerified:nextRuntimeFiles.length,unfinishedHandoffObserved:false};
 }catch(error){
  const reason=error?.code??error?.message;
  result.reason=typeof reason==='string'&&/^[A-Z][A-Z0-9_]{2,90}$/.test(reason)
   ?reason:stage;
  return result;
 }
}

const approvedHandoffSourceHashes=Object.freeze({
 'tools/maintenance-contract.mjs':'527e71e20c8f12d4698a9b8aa04e9748b74bceaf615f24a775f4f904ca03aa74',
 'tools/maintenance-apply.mjs':'cf0d9c82fa25c343c0d540b6c432c3e6d090c9924474851c22c277867d841096',
 'tools/maintenance-agent.mjs':'0a80b485ddd9d1d78995a38759233b3c60b9273dc5ab37a0e5bf1e47fc350d34',
 'tools/maintenance-lock.mjs':'d53be9486c2c86c816969cc80a3f1c97623f2ee10aae6882ae9fc7ed4dc5fecd',
 'tools/update.mjs':'8b46919994b8b2758be9fd83c35f6155b5625b17d6e3a922200fa5a7375bdc04',
 'tools/maintenance-ancestry.vbs':'0af210b7003347a6c0ee6dcde20c1e74ecb3a8cbcfc9a9a6667702c7d794c516',
 'tools/source-bundle-register.mjs':'af31ab1f6a159aa1d8467d2585eb16750e8a1a293f9ecfb90b85c388d8640d70',
 'tools/bootstrap-maintenance.mjs':'6b8eba1982b74a344138fa856066e9eba2bad9fc8f6dcfedcc3ef56d788ff1ac',
 'tools/handoff-maintenance.mjs':'af1258f88740183e6a66a99e47e8eb462e9b77ba41265ee6f07dcd4a14455245'
});
const approvedPriorHandoffSourceHashes=Object.freeze({
 'tools/maintenance-contract.mjs':'527e71e20c8f12d4698a9b8aa04e9748b74bceaf615f24a775f4f904ca03aa74',
 'tools/maintenance-apply.mjs':'cf0d9c82fa25c343c0d540b6c432c3e6d090c9924474851c22c277867d841096',
 'tools/maintenance-agent.mjs':'0a80b485ddd9d1d78995a38759233b3c60b9273dc5ab37a0e5bf1e47fc350d34',
 'tools/maintenance-lock.mjs':'d53be9486c2c86c816969cc80a3f1c97623f2ee10aae6882ae9fc7ed4dc5fecd',
 'tools/update.mjs':'8b46919994b8b2758be9fd83c35f6155b5625b17d6e3a922200fa5a7375bdc04',
 'tools/maintenance-ancestry.vbs':'0af210b7003347a6c0ee6dcde20c1e74ecb3a8cbcfc9a9a6667702c7d794c516',
 'tools/source-bundle-register.mjs':'af31ab1f6a159aa1d8467d2585eb16750e8a1a293f9ecfb90b85c388d8640d70',
 'tools/bootstrap-maintenance.mjs':'6b8eba1982b74a344138fa856066e9eba2bad9fc8f6dcfedcc3ef56d788ff1ac',
 'tools/handoff-maintenance.mjs':'e58528d27aa529d8dfea4f4fe8352a644590617ba9fda66630c21fc3a70244b4'
});
const approvedPriorControllerBPolicy=Object.freeze({...approvedControllerBPolicy,workflowBlobSha:approvedPriorWorkflowBlobSha});
const approvalManifestPath='approvals/maintenance-handoffs/'+approvedTargetSourceSha+'.json';
export function requireApprovedPriorInstallIdentity(manifest){
 const p=manifest?.ciControllerBPolicy;
 const samePolicy=p&&Object.keys(approvedPriorControllerBPolicy).length===Object.keys(p).length
  &&Object.entries(approvedPriorControllerBPolicy).every(([key,value])=>p[key]===value);
 const files=manifest?.files;
 const sameFiles=files&&Object.keys(files).length===nextRuntimeFiles.length
  &&nextRuntimeFiles.every(rel=>files[rel]===approvedRuntimeHashes[rel]);
 if(manifest?.sourceSha!==approvedInstalledSourceSha||!samePolicy||!sameFiles)
  throw Error('APPROVED_PRIOR_INSTALL_IDENTITY_MISMATCH');
 return true;
}

// Pre-handoff phase: inspect the installed PRIOR generation. This operation
// never stops the receiver, creates a backup, acquires a lease or writes files.
function checkoutFileMatchesHeadBlob(git,relative,bytes){
 const canonical=git(['rev-parse','HEAD:'+relative]).toString('utf8').trim();
 const worktree=git(['hash-object','--path='+relative,'--stdin'],{input:bytes}).toString('utf8').trim();
 return /^[a-f0-9]{40,64}$/.test(canonical)&&canonical===worktree;
}

export function inspectPreHandoff({
 rootPath=root,repoRoot=path.dirname(path.dirname(fileURLToPath(import.meta.url))),
 platform=process.platform,env=process.env,
 startupPath=env.APPDATA?path.join(env.APPDATA,'Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_MAINTENANCE.vbs'):null,
 io=fs,identify=pid=>identifyWindowsReceiver(pid,io),
 alive=pid=>{try{process.kill(pid,0);return true;}catch(e){return e?.code==='ESRCH'?false:null;}},
 readGroups=()=>execFileSync('C:/Windows/System32/whoami.exe',['/groups'],{encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:32768}),
 git=(args,options={})=>execFileSync('git',args,{cwd:repoRoot,encoding:null,windowsHide:true,timeout:15000,maxBuffer:3000000,env:{...env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},...options}),
 acl=()=>inspectAcl(rootPath,platform,execFileSync,startupPath,io),
}={}){
 const result={schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',phase:'PRE_HANDOFF',
  status:'STATE_UNKNOWN',executionAuthorized:false,operationalWrites:0,
  sourceVerified:false,manifestVerified:false,runtimeFilesVerified:0,
  startupVerified:false,receiverVerified:false,leasesClear:false,
  recoveryClear:false,backupSlotAvailable:false,aclVerified:false};
 const unknown=code=>({...result,reason:code});
 try{
  if(platform!=='win32'||env.GITHUB_ACTIONS||env.RUNNER_NAME||!startupPath||!path.isAbsolute(startupPath))
   return unknown('INDEPENDENT_WINDOWS_OPERATOR_REQUIRED');
  const approvalFile=path.join(repoRoot,approvalManifestPath);
  requireDirectInstalledFiles(repoRoot,[approvalManifestPath],io);
  const approvalBytes=io.readFileSync(approvalFile);
  const approval=JSON.parse(approvalBytes.toString('utf8'));
  const approvalKeys=Object.keys(approvedHandoffSourceHashes);
  const sameApprovalFiles=approval.files&&Object.keys(approval.files).length===approvalKeys.length
   &&approvalKeys.every(rel=>approval.files[rel]===approvedHandoffSourceHashes[rel]);
  const approvedScope=approval.schema==='ZGMINI_MAINTENANCE_HANDOFF_V2'
   &&approval.approved===true&&approval.transition==='SEVEN_TO_SEVEN'
   &&approval.installedSha===approvedInstalledSourceSha
   &&approval.targetSha===approvedTargetSourceSha
   &&approval.scope==='COOPERATIVE_OR_STOPPED_RECEIVER_IN_PLACE'
   &&approval.runtimeChangedFiles?.length===0&&sameApprovalFiles
   &&approval.ciControllerBPolicy?.workflowBlobSha===approvedControllerBPolicy.workflowBlobSha;
  if(!approvedScope)return unknown('APPROVED_HANDOFF_MANIFEST_MISMATCH');
  if(git(['branch','--show-current']).toString().trim()!=='main')
   return unknown('APPROVED_CHECKOUT_MAIN_REQUIRED');
  git(['merge-base','--is-ancestor',approvedTargetSourceSha,'HEAD']);
  if(git(['status','--porcelain','--',...approvalKeys,approvalManifestPath]).toString().trim())
   return unknown('APPROVED_CHECKOUT_SCOPE_DIRTY');
  if(!checkoutFileMatchesHeadBlob(git,approvalManifestPath,approvalBytes))
   return unknown('APPROVAL_CHECKOUT_BYTES_MISMATCH');
  for(const rel of approvalKeys){
   requireDirectInstalledFiles(repoRoot,[rel],io);
   const local=io.readFileSync(path.join(repoRoot,rel));
   if(hash(local)!==approvedHandoffSourceHashes[rel]
    ||!git(['show',approvedTargetSourceSha+':'+rel]).equals(local))
    return unknown('APPROVED_HANDOFF_SOURCE_DRIFT');
  }
  const priorApprovalPath='approvals/maintenance-handoffs/'+approvedInstalledSourceSha+'.json';
  requireDirectInstalledFiles(repoRoot,[priorApprovalPath],io);
  const priorApprovalBytes=io.readFileSync(path.join(repoRoot,priorApprovalPath));
  const priorApproval=JSON.parse(priorApprovalBytes.toString('utf8'));
  const priorPolicy=priorApproval?.ciControllerBPolicy;
  const samePriorPolicy=priorPolicy&&Object.keys(approvedPriorControllerBPolicy).length===Object.keys(priorPolicy).length
   &&Object.entries(approvedPriorControllerBPolicy).every(([key,value])=>priorPolicy[key]===value);
  const priorFiles=priorApproval?.files;
  const priorApprovalKeys=Object.keys(approvedPriorHandoffSourceHashes);
  const samePriorFiles=priorFiles&&Object.keys(priorFiles).length===priorApprovalKeys.length
   &&priorApprovalKeys.every(rel=>priorFiles[rel]===approvedPriorHandoffSourceHashes[rel]);
  if(priorApproval?.schema!=='ZGMINI_MAINTENANCE_HANDOFF_V2'||priorApproval.approved!==true
   ||priorApproval.targetSha!==approvedInstalledSourceSha||!samePriorPolicy||!samePriorFiles
   ||!checkoutFileMatchesHeadBlob(git,priorApprovalPath,priorApprovalBytes))
   return unknown('HISTORICAL_PRIOR_INSTALL_APPROVAL_MISMATCH');
  result.sourceVerified=true;
  requireDirectInstalledFiles(rootPath,['MAINTENANCE_INSTALL.json',...nextRuntimeFiles],io);
  const manifestPath=path.join(rootPath,'MAINTENANCE_INSTALL.json');
  const manifestStat=io.lstatSync(manifestPath);
  if(manifestStat.size<1||manifestStat.size>131072)return unknown('INSTALL_MANIFEST_SIZE_INVALID');
  const manifestBytes=io.readFileSync(manifestPath);
  if(manifestBytes.length!==manifestStat.size)return unknown('INSTALL_MANIFEST_READ_DRIFT');
  const manifest=JSON.parse(manifestBytes.toString('utf8'));
  if(manifest.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1')
   return unknown('INSTALL_MANIFEST_SCHEMA_MISMATCH');
  requireApprovedPriorInstallIdentity(manifest);
  if(!manifest.capabilities?.cooperativeStop)return unknown('COOPERATIVE_STOP_CAPABILITY_MISSING');
  result.manifestVerified=true;
  for(const rel of nextRuntimeFiles){
   const file=path.join(rootPath,rel),stat=io.lstatSync(file),bytes=io.readFileSync(file);
   if(!stat.isFile()||bytes.length!==stat.size||hash(bytes)!==manifest.files[rel])
    return unknown('PRIOR_RUNTIME_HASH_MISMATCH');
  }
  if(!io.readFileSync(manifestPath).equals(manifestBytes))return unknown('INSTALL_MANIFEST_READ_DRIFT');
  result.runtimeFilesVerified=nextRuntimeFiles.length;
  requireDirectInstalledFiles(path.dirname(startupPath),[path.basename(startupPath)],io);
  const startupBytes=io.readFileSync(startupPath);
  requireOriginalStartupBytes(manifest,startupBytes);
  result.startupVerified=true;
  const ownerRel='leases/receiver/owner.json';
  requireDirectInstalledFiles(rootPath,[ownerRel],io);
  const ownerBytes=io.readFileSync(path.join(rootPath,ownerRel));
  const owner=JSON.parse(ownerBytes.toString('utf8'));
  if(!Number.isSafeInteger(owner.pid)||owner.pid<=0||!/^[a-f0-9-]{36}$/.test(owner.nonce??''))
   return unknown('RECEIVER_OWNER_INVALID');
  const proofRel='receivers/'+owner.nonce+'.json';
  requireDirectInstalledFiles(rootPath,[proofRel],io);
  const proofBytes=io.readFileSync(path.join(rootPath,proofRel));
  const proof=JSON.parse(proofBytes.toString('utf8'));
  requireReceiverOrigin(owner,proof,manifest);
  if(alive(owner.pid)!==true)return unknown('PRIOR_RECEIVER_NOT_LIVE');
  requireCurrentReceiverIdentity(owner,proof,manifest,identify(owner.pid));
  result.receiverVerified=true;
  for(const rel of ['leases/controller-install','leases/receiver/RECOVERY_REQUIRED.json',
   'HANDOFF_RECEIVER_PROBE_GUARD.json','STOP_REQUEST.json']){
   try{io.lstatSync(path.join(rootPath,rel));return unknown('ACTIVE_LEASE_OR_RECOVERY_MARKER');}
   catch(e){if(e?.code!=='ENOENT')return unknown('LEASE_STATE_UNKNOWN');}
  }
  const priorJournals=io.readdirSync(rootPath).filter(name=>/^handoff-[a-f0-9]{40}\.json$/.test(name));
  const priorJournalBytes=new Map();
  for(const name of priorJournals){
   requireDirectInstalledFiles(rootPath,[name],io);
   priorJournalBytes.set(name,io.readFileSync(path.join(rootPath,name)));
  }
  requireNoUnfinishedHandoff(rootPath,io);
  result.leasesClear=true;result.recoveryClear=true;
  const backupsPath=path.join(rootPath,'backups');
  try{const stat=io.lstatSync(backupsPath);if(!stat.isDirectory()||stat.isSymbolicLink())return unknown('BACKUP_ROOT_NOT_DIRECT');}
  catch(e){if(e?.code!=='ENOENT')return unknown('BACKUP_ROOT_STATE_UNKNOWN');}
  for(const rel of ['handoff-'+approvedTargetSourceSha+'.json','backups/handoff-'+approvedTargetSourceSha]){
   try{io.lstatSync(path.join(rootPath,rel));return unknown('TARGET_HANDOFF_SLOT_ALREADY_USED');}
   catch(e){if(e?.code!=='ENOENT')return unknown('TARGET_HANDOFF_SLOT_STATE_UNKNOWN');}
  }
  result.backupSlotAvailable=true;
  const groups=readGroups();
  if(typeof groups!=='string'||!groups.includes('S-1-16-8192')||groups.includes('S-1-16-12288'))
   return unknown('HANDOFF_MEDIUM_TOKEN_REQUIRED');
  // ACL inspection may take several seconds. Run it before the final CAS-style
  // re-read so live host and policy bytes cannot drift during the slow observer.
  const aclObservation=acl();
  if(!completeAclObservation(aclObservation))
    return unknown(aclObservation?.status==='ACL_POLICY_MISMATCH'?'ACL_POLICY_MISMATCH'
     :aclObservation?.status==='ACL_POLICY_MATCHED_UNAPPROVED'?'ACL_POLICY_NOT_OWNER_APPROVED':'ACL_OBSERVATION_UNAVAILABLE');

  requireDirectInstalledFiles(repoRoot,[approvalManifestPath,priorApprovalPath,...approvalKeys],io);
  if(git(['branch','--show-current']).toString().trim()!=='main'
    ||!io.readFileSync(approvalFile).equals(approvalBytes)
    ||!io.readFileSync(path.join(repoRoot,priorApprovalPath)).equals(priorApprovalBytes)
    ||!checkoutFileMatchesHeadBlob(git,approvalManifestPath,approvalBytes)
    ||!checkoutFileMatchesHeadBlob(git,priorApprovalPath,priorApprovalBytes))
   return unknown('APPROVED_POLICY_CHANGED_DURING_OBSERVATION');
  for(const rel of approvalKeys){
   requireDirectInstalledFiles(repoRoot,[rel],io);
   const bytes=io.readFileSync(path.join(repoRoot,rel));
   if(hash(bytes)!==approvedHandoffSourceHashes[rel]
     ||!git(['show',approvedTargetSourceSha+':'+rel]).equals(bytes))
    return unknown('APPROVED_SOURCE_CHANGED_DURING_OBSERVATION');
  }
  requireDirectInstalledFiles(rootPath,['MAINTENANCE_INSTALL.json',...nextRuntimeFiles,ownerRel,proofRel],io);
  requireDirectInstalledFiles(path.dirname(startupPath),[path.basename(startupPath)],io);
  if(!io.readFileSync(manifestPath).equals(manifestBytes)
    ||!nextRuntimeFiles.every(rel=>hash(io.readFileSync(path.join(rootPath,rel)))===manifest.files[rel])
    ||!io.readFileSync(path.join(rootPath,ownerRel)).equals(ownerBytes)
    ||!io.readFileSync(path.join(rootPath,proofRel)).equals(proofBytes)
    ||!io.readFileSync(startupPath).equals(startupBytes)||alive(owner.pid)!==true
    ||[...priorJournalBytes].some(([name,bytes])=>{
      try{
       requireDirectInstalledFiles(rootPath,[name],io);
       return !io.readFileSync(path.join(rootPath,name)).equals(bytes);
      }catch{return true;}
     }))
   return unknown('PRE_HANDOFF_STATE_CHANGED_DURING_OBSERVATION');
  // Recheck lease/recovery markers, journal set and the unused target slot after
  // the slow ACL observer; these admission facts can change independently of file hashes.
  for(const rel of ['leases/controller-install','leases/receiver/RECOVERY_REQUIRED.json',
   'HANDOFF_RECEIVER_PROBE_GUARD.json','STOP_REQUEST.json']){
   try{io.lstatSync(path.join(rootPath,rel));return unknown('ACTIVE_LEASE_OR_RECOVERY_MARKER');}
   catch(e){if(e?.code!=='ENOENT')return unknown('LEASE_STATE_UNKNOWN');}
  }
  const finalJournals=io.readdirSync(rootPath).filter(name=>/^handoff-[a-f0-9]{40}\.json$/.test(name));
  if(finalJournals.length!==priorJournals.length
    ||finalJournals.some(name=>!priorJournalBytes.has(name)))
   return unknown('PRE_HANDOFF_STATE_CHANGED_DURING_OBSERVATION');
  requireNoUnfinishedHandoff(rootPath,io);
  for(const rel of ['handoff-'+approvedTargetSourceSha+'.json','backups/handoff-'+approvedTargetSourceSha]){
   try{io.lstatSync(path.join(rootPath,rel));return unknown('TARGET_HANDOFF_SLOT_ALREADY_USED');}
   catch(e){if(e?.code!=='ENOENT')return unknown('TARGET_HANDOFF_SLOT_STATE_UNKNOWN');}
  }
  if(maintenanceAclPolicyCandidate.ownerApproved!==true
    ||aclObservation.status!=='ACL_POLICY_VERIFIED'||aclObservation.aclVerified!==true)
   return unknown('ACL_POLICY_NOT_OWNER_APPROVED');
  return {...result,status:'PRE_HANDOFF_READY',installedSourceSha:manifest.sourceSha,
   targetSourceSha:approvedTargetSourceSha,manifestSha256:hash(manifestBytes),
   startupSha256:hash(startupBytes),workflowBlobSha:manifest.ciControllerBPolicy.workflowBlobSha,
   workflowId:manifest.ciControllerBPolicy.workflowId,receiverOrigin:'ATTESTED',
   receiverHealth:'LIVE',controllerInstallLease:'ABSENT',recoveryMarkers:'ABSENT',
   targetBackupSlot:'AVAILABLE',aclVerified:true,aclObservation};
 }catch(error){
  const reason=error?.code??error?.message;
  return unknown(typeof reason==='string'&&/^[A-Z][A-Z0-9_]{2,90}$/.test(reason)?reason:'PRE_HANDOFF_OBSERVATION_FAILED');
 }
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 let result={schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',status:'STATE_UNKNOWN',
  executionAuthorized:false,operationalWrites:0,reason:'EXPLICIT_PHASE_REQUIRED'};
 if(args.length===2&&args[0]==='--phase'&&args[1]==='pre-handoff'){
  result=inspectPreHandoff();
 }else if(args.length===2&&args[0]==='--phase'&&args[1]==='post-handoff'){
  const backupPath=resolveBackupPath(root);
  result=process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME
   &&process.env.APPDATA&&path.isAbsolute(process.env.APPDATA)&&backupPath
   ?inspect(root,fs,path.join(process.env.APPDATA,'Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_MAINTENANCE.vbs'),identifyWindowsReceiver,backupPath)
   :{schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',phase:'POST_HANDOFF',
     status:'STATE_UNKNOWN',executionAuthorized:false,operationalWrites:0,
     reason:'INDEPENDENT_WINDOWS_OPERATOR_REQUIRED'};
  if(result.status==='FILES_OBSERVED'){
   const startupPath=process.env.APPDATA?path.join(process.env.APPDATA,'Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_MAINTENANCE.vbs'):null;
   const aclObservation=inspectAcl(root,process.platform,execFileSync,startupPath,fs);
   if(!completeAclObservation(aclObservation)){
    result={...result,status:'STATE_UNKNOWN',reason:aclObservation?.status==='ACL_POLICY_MISMATCH'
     ?'ACL_POLICY_MISMATCH':'ACL_OBSERVATION_UNAVAILABLE',aclVerified:false,aclObservation};
   }else if(maintenanceAclPolicyCandidate.ownerApproved!==true
     ||aclObservation.status!=='ACL_POLICY_VERIFIED'||aclObservation.aclVerified!==true){
    result={...result,status:'STATE_UNKNOWN',reason:'ACL_POLICY_NOT_OWNER_APPROVED',aclVerified:false,aclObservation};
   }else result={...result,aclVerified:true,aclObservation};
  }
 }
 console.log(JSON.stringify(result));
 process.exitCode=['PRE_HANDOFF_READY','FILES_OBSERVED'].includes(result.status)?0:1;
}