import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {nextRuntimeFiles,requireDirectInstalledFiles,requireNoUnfinishedHandoff,requireOriginalStartupBytes,requireReceiverOrigin,requireCurrentReceiverIdentity} from './handoff-maintenance.mjs';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const sha40=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const sha64=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const root='E:/ZGmini/automation/pc-maintenance';
export function inspect(rootPath,io=fs,startupPath=null,identify=null){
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
  requireNoUnfinishedHandoff(rootPath,io);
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
 const result=process.platform==='win32'&&process.argv.length===2&&process.env.APPDATA&&path.isAbsolute(process.env.APPDATA)?inspect(root,fs,path.join(process.env.APPDATA,'Microsoft/Windows/Start Menu/Programs/Startup/ZGMINI_PC_MAINTENANCE.vbs')):{status:'STATE_UNKNOWN',executionAuthorized:false,operationalWrites:0};
 console.log(JSON.stringify(result));
 process.exitCode=result.status==='FILES_OBSERVED'?0:1;
}
