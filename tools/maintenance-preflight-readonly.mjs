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
  if(manifest.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||!sha40(manifest.sourceSha))return null;
  requireDirectInstalledFiles(rootPath,['MAINTENANCE_INSTALL.json'],io);
  if(!io.readFileSync(manifestPath).equals(bytes))return null;
  return path.join(rootPath,'backups','handoff-'+manifest.sourceSha);
 }catch{return null;}
}
export function inspect(rootPath,io=fs,startupPath=null,identify=null,backupPath=null){
 const result={schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',status:'STATE_UNKNOWN',executionAuthorized:false,operationalWrites:0,receiverVerified:false,aclVerified:false,backupVerified:false,startupVerified:false};
 try{
  const name='MAINTENANCE_INSTALL.json';
  requireDirectInstalledFiles(rootPath,[name,...nextRuntimeFiles],io);
  const read=rel=>io.readFileSync(path.join(rootPath,rel));
  const stat=io.lstatSync(path.join(rootPath,name));
  if(stat.size<1||stat.size>131072)return result;
  const bytes=read(name);
  if(bytes.length!==stat.size)return result;
  const m=JSON.parse(bytes.toString('utf8'));
  const p=m.ciControllerBPolicy;
  if(m.schema!=='ZGMINI_PC_MAINTENANCE_INSTALL_V1'||!sha40(m.sourceSha)||!p||p.schema!=='ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2'||p.repositoryVisibility!=='public'||p.workflowId!==430972394||p.workflowPath!=='.github/workflows/ci-approval-controller-b.yml'||!sha40(p.workflowBlobSha)||typeof p.enabled!=='boolean'||!sha40(p.installedSha)||!sha40(p.targetSha)||p.installedSha===p.targetSha||!sha64(p.manifestSha256))return result;
  if(Object.keys(m.files??{}).length!==nextRuntimeFiles.length||!nextRuntimeFiles.every(rel=>sha64(m.files[rel])&&hash(read(rel))===m.files[rel]))return result;
  // Handoff journals are trust-boundary inputs too: reject symlinked or hardlinked
  // journal files before the shared helper reads them, otherwise an external
  // PASS record could mask an unfinished in-root handoff.
  for(const journal of io.readdirSync(rootPath).filter(name=>/^handoff-[a-f0-9]{40}\.json$/.test(name))){
   requireDirectInstalledFiles(rootPath,[journal],io);
  }
  requireNoUnfinishedHandoff(rootPath,io);
  for(const rel of ['leases/controller-install','leases/receiver/RECOVERY_REQUIRED.json','HANDOFF_RECEIVER_PROBE_GUARD.json','STOP_REQUEST.json']){
   try{io.lstatSync(path.join(rootPath,rel));return result;}catch(e){if(e?.code!=='ENOENT')return result;}
  }
  requireDirectInstalledFiles(rootPath,[name,...nextRuntimeFiles],io);
  if(!read(name).equals(bytes)||!nextRuntimeFiles.every(rel=>hash(read(rel))===m.files[rel]))return result;
  if(startupPath!==null){
   requireDirectInstalledFiles(path.dirname(startupPath),[path.basename(startupPath)],io);
   requireOriginalStartupBytes(m,io.readFileSync(startupPath));
   requireDirectInstalledFiles(path.dirname(startupPath),[path.basename(startupPath)],io);
   requireOriginalStartupBytes(m,io.readFileSync(startupPath));
   if(!read(name).equals(bytes))return result;
   result.startupVerified=true;
  }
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
   // A self-consistent backup is not necessarily the backup of THIS installed
   // generation. Bind every snapshot digest to the live install manifest and
   // startup pin before reporting it verified.
   if(!sha64(m.startupSha256)||!sha64(m.files?.[nextRuntimeFiles[0]]))return result;
   const expected=new Map(nextRuntimeFiles.map(rel=>[rel,m.files[rel]]));
   expected.set('MAINTENANCE_INSTALL.json',hash(bytes));
   expected.set('startup.vbs',m.startupSha256);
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
   result.backupVerified=true;
  }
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
 }catch{return result;}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const backupPath=resolveBackupPath(root);
 const result=process.platform==='win32'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME&&process.argv.length===2&&process.env.APPDATA&&path.isAbsolute(process.env.APPDATA)&&backupPath?inspect(root,fs,path.join(process.env.APPDATA,'Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_MAINTENANCE.vbs'),identifyWindowsReceiver,backupPath):{schema:'ZGMINI_MAINTENANCE_PREFLIGHT_READONLY_V1',status:'STATE_UNKNOWN',executionAuthorized:false,operationalWrites:0,receiverVerified:false,aclVerified:false,backupVerified:false,startupVerified:false};
 if(result.status==='FILES_OBSERVED')result.aclObservation=inspectAcl(root);
 console.log(JSON.stringify(result));
 process.exitCode=result.status==='FILES_OBSERVED'?0:1;
}
