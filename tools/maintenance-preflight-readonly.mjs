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
const approvedTargetSourceSha='3bef39966e43994152950dd821c24871cd83a1bc';
const approvedPriorWorkflowBlobSha='096ed86c8ce75bc5a3a71d638ea57606d6b1d820';
const approvedTargetSourceSha='3bef39966e43994152950dd821c24871cd83a1bc';


const approvedControllerBPolicy=Object.freeze({
 schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',
 enabled:true,
 workflowId:430972394,
 workflowBlobSha:'de8959f3bca02f50da5d1459290d21410bac1f5d',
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
  throw Error('APPROVED_INSTALLED_SOURCE_SHA_MISMATCH');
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
export function inspectAcl(rootPath,platform=process.platform,spawn=execFileSync){
 if(platform!=='win32')return {status:'NOT_WINDOWS',aclVerified:false};
 const targets=['.','tools','receivers','leases','backups'];
 const entries=[];
 try{
  for(const rel of targets){
   const target=path.win32.normalize(rel==='.'?rootPath:path.join(rootPath,rel));
   const output=spawn('C:/Windows/System32/icacls.exe',[target],{encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:32768});
   if(typeof output!=='string'||!output.startsWith(target))return {status:'ACL_QUERY_UNAVAILABLE',aclVerified:false};
   const normalized=output.slice(target.length).split(/\r?\n/).map(x=>x.trim()).filter(Boolean).join('\n');
   if(!normalized)return {status:'ACL_QUERY_UNAVAILABLE',aclVerified:false};
   entries.push({path:rel,sha256:hash(Buffer.from(normalized))});
  }
  return {status:'ACL_OBSERVED_POLICY_UNVERIFIED',aclVerified:false,entries};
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
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const backupPath=resolveBackupPath(root);
 const result=process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME&&process.argv.length===2&&process.env.APPDATA&&path.isAbsolute(process.env.APPDATA)&&backupPath?inspect(root,fs,path.join(process.env.APPDATA,'Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_MAINTENANCE.vbs'),identifyWindowsReceiver,backupPath):{schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',status:'STATE_UNKNOWN',executionAuthorized:false,operationalWrites:0,receiverVerified:false,aclVerified:false,backupVerified:false,startupVerified:false};
 if(result.status==='FILES_OBSERVED')result.aclObservation=inspectAcl(root);
 console.log(JSON.stringify(result));
 process.exitCode=result.status==='FILES_OBSERVED'?0:1;
}
