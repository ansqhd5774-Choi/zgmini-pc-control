// #8072 Fixed Windows read-only evidence readers. No checkout, fetch, or writes.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {activationReady} from './shared-ops-watchdog-health.mjs';
import {createApprovedSourceVerifier} from './shared-ops-approved-source.mjs';
import {sharedOpsAuthFilesV2} from './shared-ops-install-approval.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',home='E:/ZGmini/automation/pc-watchdog';
const gh='C:/Program Files/GitHub CLI/gh.exe';
const hex=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const digest=b=>createHash('sha256').update(b).digest('hex');
function directDir(p){for(let q=path.resolve(p);;q=path.dirname(q)){const s=fs.lstatSync(q);if(!s.isDirectory()||s.isSymbolicLink())throw Error('UNTRUSTED_DIRECTORY');if(path.dirname(q)===q)break;}}
function readFixed(p){directDir(path.dirname(p));const a=fs.lstatSync(p);if(!a.isFile()||a.isSymbolicLink()||a.nlink!==1||a.size<1||a.size>4194304)throw Error('UNTRUSTED_FILE');const bytes=fs.readFileSync(p),z=fs.lstatSync(p);directDir(path.dirname(p));if(!z.isFile()||z.isSymbolicLink()||z.nlink!==1||bytes.length!==a.size||['size','mtimeMs','ctimeMs','ino','dev'].some(k=>a[k]!==z[k]))throw Error('FILE_CHANGED');return bytes;}
function api(endpoint){return JSON.parse(execFileSync(gh,['api','--method','GET',endpoint],{encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:8388608}));}
function main(){const r=api('repos/'+repository);if(r.id!==1442936296||r.owner?.id!==327938088||r.full_name!==repository||r.default_branch!=='main')throw Error('REPO_IDENTITY');const x=api('repos/'+repository+'/git/ref/heads/main');if(x.ref!=='refs/heads/main'||x.object?.type!=='commit'||!hex(x.object.sha,40))throw Error('MAIN_IDENTITY');return x.object.sha;}
function sourceFile(ref,rel){if(!hex(ref,40)||!rel.split('/').every(s=>/^[a-zA-Z0-9_.-]+$/.test(s)&&s!=='.'&&s!=='..'))throw Error('SOURCE_PATH');const x=api('repos/'+repository+'/contents/'+rel+'?ref='+ref);if(x.type!=='file'||x.path!==rel||x.encoding!=='base64'||!hex(x.sha,40)||!Number.isSafeInteger(x.size)||x.size<1||x.size>4194304)throw Error('SOURCE_FILE');const bytes=Buffer.from(x.content,'base64');const blob=createHash('sha1').update('blob '+bytes.length).update(Buffer.from([0])).update(bytes).digest('hex');if(bytes.length!==x.size||blob!==x.sha)throw Error('SOURCE_BLOB');return bytes;}
function absent(p){try{fs.lstatSync(p);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}}
function quiet(){return [home+'/PAUSE',home+'/GUARDIAN_STOP.txt',home+'/recovery-lane-install/active','E:/ZGmini/automation/pc-control/DRAIN','E:/ZGmini/automation/pc-maintenance/leases/controller-install','E:/ZGmini/automation/pc-maintenance/leases/controller-recovery'].every(absent);}
export function createProtectedApprovedSourceVerifier({validateInstallApproval,independentCasFiles,readProtectedAcl}={}){
 if(process.platform!=='win32'||process.env.GITHUB_ACTIONS||process.env.RUNNER_NAME)throw Error('PROTECTED_HOST_REQUIRED');
 if(typeof readProtectedAcl!=='function')throw Error('ATTEST_ACL_REQUIRED');
 const allowed=new Set([...independentCasFiles,'tools/runner-watchdog.mjs','watchdog-b/guardian-rotate.vbs',...sharedOpsAuthFilesV2]);
 async function readAuthenticatedGeneration(binding){
  if(binding.repository!==repository||!quiet())return null;
  const installBytes=readFixed(home+'/INSTALL.json');if(digest(installBytes)!==binding.installManifestSha256)return null;
  directDir(home);const entries=fs.readdirSync(home,{withFileTypes:true});if(entries.length>10000)return null;
  const matches=[];
  for(const e of entries){const m=/^independent-cas-install-(.+)\.json$/.exec(e.name);if(!m||!uuid.test(m[1]))continue;
   const journalBytes=readFixed(path.join(home,e.name)),j=JSON.parse(journalBytes);if(j.sourceSha!==binding.sourceSha||j.status!=='PASS')continue;
   const base=home+'/backups/independent-cas-'+m[1],checkpointBytes=readFixed(base+'/POSTCHECK.json'),c=JSON.parse(checkpointBytes);if(c.manifestSha256!==binding.installManifestSha256)continue;
   matches.push({requestId:m[1],journalBytes,checkpointBytes,snapshotBytes:readFixed(base+'/SNAPSHOT.json'),checkpoint:c});
  }
  if(matches.length!==1)return null;
  const g=matches[0],area=home+'/recovery-lane-install';directDir(area);const archives=fs.readdirSync(area,{withFileTypes:true});if(archives.length>10000)return null;
  const owners=[];for(const e of archives){if(!e.name.startsWith('cas-released-')||!uuid.test(e.name.slice(13)))continue;const raw=readFixed(path.join(area,e.name,'owner.json'));if(digest(raw)===g.checkpoint.transitionOwnerSha256)owners.push(raw);}
  if(owners.length!==1)return null;
  const mainSha=main(),approvalBytes=sourceFile(mainSha,'approvals/independent-cas-activations/'+g.requestId+'.json');
  if(!quiet()||!readFixed(home+'/INSTALL.json').equals(installBytes))return null;
  return {...g,mainSha,approvalBytes,installBytes,transitionOwnerBytes:owners[0]};
 }
 async function readAuthenticatedSourceFile(q){
  if(q.repository!==repository||!allowed.has(q.path)||!hex(q.mainSha,40)||!hex(q.sourceSha,40))return null;
  if(q.mainSha!==q.sourceSha){const c=api('repos/'+repository+'/compare/'+q.sourceSha+'...'+q.mainSha);if(c.status!=='ahead'||c.merge_base_commit?.sha!==q.sourceSha)return null;}
  return sourceFile(q.sourceSha,q.path);
 }
 const verifyApprovedSource=createApprovedSourceVerifier({readAuthenticatedGeneration,readAuthenticatedSourceFile,validateInstallApproval,independentCasFiles});
 async function verifyCurrentHost(binding){
  try{
   if(!quiet()||await verifyApprovedSource(binding)!==true)return false;
   const g=await readAuthenticatedGeneration(binding);if(!g)return false;
   const a=validateInstallApproval(JSON.parse(g.approvalBytes));
   const script='E:/ZGmini/automation/pc-control/watchdog-b/guardian-rotate.vbs';
   const acl=readProtectedAcl();if(!hex(acl,64))return false;
   const stamp=()=>{const x=fs.lstatSync(script);return JSON.stringify([x.dev,x.ino,x.size,x.mtimeMs,x.ctimeMs,x.nlink]);};
   const initialStamp=stamp();
   const approved=await readAuthenticatedSourceFile({repository,mainSha:g.mainSha,sourceSha:binding.sourceSha,path:'watchdog-b/guardian-rotate.vbs'});
   if(!Buffer.isBuffer(approved)||digest(approved)!==a.files['watchdog-b/guardian-rotate.vbs']||!readFixed(script).equals(approved))return false;
   const ownerFile=home+'/receiver/owner.json',statusFile=home+'/STATUS.json';
   const ownerBytes=readFixed(ownerFile),owner=JSON.parse(ownerBytes),status=JSON.parse(readFixed(statusFile));
   if(owner.pid!==process.pid||typeof owner.nonce!=='string'||!owner.nonce||!activationReady(status,owner.pid,false))return false;
   if(!quiet()||readProtectedAcl()!==acl||!readFixed(script).equals(approved)||stamp()!==initialStamp||!readFixed(ownerFile).equals(ownerBytes)||digest(readFixed(home+'/INSTALL.json'))!==binding.installManifestSha256)return false;
   const result=execFileSync('C:/Windows/System32/cscript.exe',['//Nologo',script,'ATTEST',String(owner.pid)],{encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:4096});
   if(result.trim()!=='WATCHDOG_RUNTIME_ATTESTED'||readProtectedAcl()!==acl||stamp()!==initialStamp||!readFixed(script).equals(approved)||!readFixed(ownerFile).equals(ownerBytes)||!activationReady(JSON.parse(readFixed(statusFile)),owner.pid,false)||!quiet())return false;
   return digest(readFixed(home+'/INSTALL.json'))===binding.installManifestSha256;
  }catch{return false;}
 }
 return Object.freeze({verifyApprovedSource,verifyCurrentHost});
}
