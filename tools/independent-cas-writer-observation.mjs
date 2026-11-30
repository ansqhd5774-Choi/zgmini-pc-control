// Fixed approved Writer A scope. No caller-selected paths, shell or B authority.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {inspectWriterInstallPreimage} from './independent-writer/writer-install-preimage-readonly.mjs';
export const writerScope=Object.freeze({scope:'APPROVED_MANIFEST',
 sourceRoot:'projects/zgmini-earnings-history-pc-release',
 manifestPath:'approvals/writer-preimage/us-breadth-r2-backfill-20261127.json',
 manifestSha256:'2091a2efb32ccbf4f9304fc12935bb65196adaa6ac649060c8afa8417fd44d5d',
 files:Object.freeze(['local-cycle.mjs','marketparquet-paid-store.mjs','us-breadth-paid-r2-cycle.mjs','us-breadth-paid-r2-stored.mjs'].map(n=>Object.freeze({path:'scripts/pc-writer/'+n,change:'M'})))});
const ids=['localCycle','paidStore','paidCycle','paidStored'];
import fs from 'node:fs';
import path from 'node:path';
import {independentCasFiles as bundleRefreshFiles} from './independent-cas-bundle-verifier.mjs';
const refreshSha=b=>createHash('sha256').update(b).digest('hex');
const refreshExact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const refreshHex=(v,n)=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const sha=(v,n)=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v);
const optionalSha=(v,n)=>v===null||sha(v,n);
export function validWriterObservation(o){
 return exact(o,['schema','evidenceLevel','scopeSha256','files','source','coreTaskSha256','configSha256','installationAuthorized'])&&
  o.evidenceLevel==='FIXED_CHECKOUT_NOT_LIVE_CORE_PROCESS'&&
  o.schema==='ZGMINI_INDEPENDENT_WRITER_PREIMAGE_V1'&&o.scopeSha256===writerScope.manifestSha256&&o.installationAuthorized===false&&
  optionalSha(o.coreTaskSha256,64)&&optionalSha(o.configSha256,64)&&
  exact(o.source,['head','configApprovedSha','checkpointSha','identityConsistent','taskLinked'])&&
  ['head','configApprovedSha','checkpointSha'].every(k=>optionalSha(o.source[k],40))&&
  typeof o.source.identityConsistent==='boolean'&&typeof o.source.taskLinked==='boolean'&&
  Array.isArray(o.files)&&o.files.length===4&&o.files.every((f,i)=>
   exact(f,['id','state','sha256','trackedDirty'])&&f.id===ids[i]&&['PRESENT','ABSENT','UNKNOWN'].includes(f.state)&&
   (f.state==='PRESENT'?sha(f.sha256,64):f.sha256===null)&&[true,false,null].includes(f.trackedDirty));
}
export function projectWriterObservation(raw,taskBytes){
 const hex=(v,n)=>sha(v,n)?v:null;
 const observation={schema:'ZGMINI_INDEPENDENT_WRITER_PREIMAGE_V1',evidenceLevel:'FIXED_CHECKOUT_NOT_LIVE_CORE_PROCESS',scopeSha256:writerScope.manifestSha256,
  files:writerScope.files.map((entry,i)=>{const f=raw?.scopedPreimage?.files?.find(x=>x.path===entry.path);const state=f?.state==='PRESENT'&&hex(f.sha256,64)?'PRESENT':f?.state==='ABSENT'?'ABSENT':'UNKNOWN';return {id:ids[i],state,sha256:state==='PRESENT'?f.sha256:null,trackedDirty:typeof f?.trackedDirty==='boolean'?f.trackedDirty:null};}),
  source:{head:hex(raw?.sourceHead,40),configApprovedSha:hex(raw?.approvedConfigSource,40),checkpointSha:hex(raw?.checkpointSource,40),identityConsistent:raw?.sourceIdentityConsistent===true,taskLinked:raw?.coreTaskSourceLinked===true},
  coreTaskSha256:Buffer.isBuffer(taskBytes)?createHash('sha256').update(taskBytes).digest('hex'):null,
  configSha256:hex(raw?.r6Config?.configSha256,64),installationAuthorized:false};
 return validWriterObservation(observation)?observation:null;
}
export function observeIndependentWriter({inspect=inspectWriterInstallPreimage,queryTask=()=>execFileSync('C:/Windows/System32/schtasks.exe',['/Query','/TN','ZGMINI-PC-Local-Core','/XML'],{windowsHide:true,timeout:15000,maxBuffer:262144,stdio:['ignore','pipe','ignore']})}={}){
 try{
  const task=queryTask();if(!Buffer.isBuffer(task)||task.length<10||task.length>262144)throw Error('TASK_UNVERIFIED');
  const raw=inspect('E:/ZGmini/data',{coreTaskXml:task,approvedPreimageScope:writerScope});
  const observation=projectWriterObservation(raw,task);
  const complete=raw?.status==='PASS'&&raw.operationalWrites===0&&raw.providerCalls===0&&raw.d1Writes===0&&raw.sqliteOpened===false&&observation?.files.every(f=>f.state!=='UNKNOWN');
  return {status:complete?'PASS':'UNKNOWN',code:complete?'WRITER_PREIMAGE_READONLY_OBSERVED':'WRITER_PREIMAGE_OBSERVATION_UNVERIFIED',executionAuthorized:false,...(observation?{observation}:{})};
 }catch{return {status:'UNKNOWN',code:'WRITER_PREIMAGE_OBSERVATION_UNAVAILABLE',executionAuthorized:false};}
}
export function formatWriterReceipt(r){
 if(!exact(r,['schema','requestId','issueNumber','status','code','at','executionAuthorized','observation'])||
  r.schema!=='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'||r.executionAuthorized!==false||
  !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.requestId??'')||
  !Number.isSafeInteger(r.issueNumber)||r.issueNumber<1||!['PASS','UNKNOWN'].includes(r.status)||
  !['WRITER_PREIMAGE_READONLY_OBSERVED','WRITER_PREIMAGE_OBSERVATION_UNVERIFIED'].includes(r.code)||
  typeof r.at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(r.at)||!Number.isFinite(Date.parse(r.at))||!validWriterObservation(r.observation))return null;
 return '<!-- zgmini-independent-writer:'+r.requestId+' -->\nIndependent Watchdog Writer A result\n```json\n'+JSON.stringify(r,null,2)+'\n```';
}
).test(v);
export function validWriterBundleRefreshObservation(o){
 return refreshExact(o,['schema','bundleManifestSha256','installManifestSha256','watchdogSourceSha256','approvedTargetSourceSha','receiptPathAclSha256','moduleHashes','installationAuthorized'])&&o.schema==='ZGMINI_INDEPENDENT_CAS_WRITER_REFRESH_PREIMAGE_V1'&&['bundleManifestSha256','installManifestSha256','watchdogSourceSha256','receiptPathAclSha256'].every(k=>refreshHex(o[k],64))&&refreshHex(o.approvedTargetSourceSha,40)&&o.installationAuthorized===false&&Array.isArray(o.moduleHashes)&&o.moduleHashes.length===bundleRefreshFiles.length&&o.moduleHashes.every((x,i)=>refreshExact(x,['path','sha256'])&&x.path===bundleRefreshFiles[i]&&refreshHex(x.sha256,64));
}
function stableFixedFile(root,relative,io=fs,limit=4194304){
 const target=path.join(root,relative),resolved=path.resolve(target),base=path.resolve(root),rel=path.relative(base,resolved);
 if(path.isAbsolute(rel)||rel==='..'||rel.startsWith('..'+path.sep))throw Error('REFRESH_PATH_ESCAPE');
 let cursor=base;const rootStat=io.lstatSync(cursor);if(!rootStat.isDirectory()||rootStat.isSymbolicLink())throw Error('REFRESH_ROOT_UNTRUSTED');
 const parts=rel.split(path.sep);for(let i=0;i<parts.length;i++){cursor=path.join(cursor,parts[i]);const st=io.lstatSync(cursor);if(st.isSymbolicLink()||(i<parts.length-1?!st.isDirectory():!st.isFile()||st.nlink!==1))throw Error('REFRESH_FILE_TYPE_INVALID');}
 const before=io.lstatSync(target);if(before.size<1||before.size>limit)throw Error('REFRESH_FILE_SIZE_INVALID');
 const bytes=io.readFileSync(target),after=io.lstatSync(target);if(!Buffer.isBuffer(bytes)||bytes.length!==before.size||after.size!==before.size||after.mtimeMs!==before.mtimeMs||after.ctimeMs!==before.ctimeMs||after.ino!==before.ino||after.dev!==before.dev||after.nlink!==1)throw Error('REFRESH_FILE_CHANGED_DURING_READ');return bytes;
}
export function projectWriterBundleRefreshObservation({installBytes,watchdogBytes,moduleBytes,policy,receiptAcl}={}){
 try{if(!Buffer.isBuffer(installBytes)||!Buffer.isBuffer(watchdogBytes)||!Array.isArray(moduleBytes)||moduleBytes.length!==bundleRefreshFiles.length||receiptAcl?.status!=='OBSERVED'||!refreshHex(receiptAcl.sha256,64))return null;
 const installed=JSON.parse(installBytes.toString('utf8')),p=installed?.independentCasPolicy,keys=['schema','scope','enabled','repository','repositoryId','ownerId','bundleManifest','bundleManifestSha256','receiptPathAclSha256'];
 if(!p||Object.keys(p).length!==keys.length||!keys.every(k=>Object.hasOwn(p,k))||p.schema!=='ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1'||p.scope!=='INDEPENDENT_CAS_READONLY_V1'||p.enabled!==true||p.repository!=='ansqhd5774-Choi/zgmini-pc-control'||p.repositoryId!==1442936296||p.ownerId!==327938088||p.bundleManifest?.schema!=='ZGMINI_INDEPENDENT_CAS_BUNDLE_V1'||!Array.isArray(p.bundleManifest.files)||p.bundleManifest.files.length!==bundleRefreshFiles.length||p.receiptPathAclSha256!==receiptAcl.sha256||p.bundleManifestSha256!==policy?.bundleManifestSha256||refreshSha(Buffer.from(JSON.stringify(p.bundleManifest)))!==p.bundleManifestSha256||!refreshHex(installed.approvedTargetSourceSha,40)||!refreshHex(installed.sha256,64)||refreshSha(watchdogBytes)!==installed.sha256)return null;
 const moduleHashes=[];for(let i=0;i<bundleRefreshFiles.length;i++){const rel=bundleRefreshFiles[i],entry=p.bundleManifest.files[i],bytes=moduleBytes[i];if(!Buffer.isBuffer(bytes)||entry?.path!==rel||!refreshHex(entry.sha256,64))return null;const digest=refreshSha(bytes);if(digest!==entry.sha256)return null;moduleHashes.push({path:rel,sha256:digest});}
 const observation={schema:'ZGMINI_INDEPENDENT_CAS_WRITER_REFRESH_PREIMAGE_V1',bundleManifestSha256:p.bundleManifestSha256,installManifestSha256:refreshSha(installBytes),watchdogSourceSha256:refreshSha(watchdogBytes),approvedTargetSourceSha:installed.approvedTargetSourceSha,receiptPathAclSha256:receiptAcl.sha256,moduleHashes,installationAuthorized:false};return validWriterBundleRefreshObservation(observation)?observation:null;
 }catch{return null;}
}
export function observeIndependentWriterBundleRefresh({root='E:/ZGmini/automation/pc-control',installPath='watchdog/INSTALL.json',watchdogPath='watchdog/runner-watchdog.mjs',policy,readAcl,io=fs}={}){
 try{if(typeof readAcl!=='function'||!policy)return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_INPUT_UNVERIFIED',executionAuthorized:false};const acl=readAcl();if(acl?.status!=='OBSERVED'||acl.sha256!==policy.receiptPathAclSha256)return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_ACL_UNVERIFIED',executionAuthorized:false};
 const installBytes=stableFixedFile(root,installPath,io,131072),watchdogBytes=stableFixedFile(root,watchdogPath,io,4194304),moduleBytes=bundleRefreshFiles.map(rel=>stableFixedFile(root,rel,io,4194304));const observation=projectWriterBundleRefreshObservation({installBytes,watchdogBytes,moduleBytes,policy,receiptAcl:acl});if(!observation)return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_PREIMAGE_UNVERIFIED',executionAuthorized:false};
 const installAgain=stableFixedFile(root,installPath,io,131072),watchdogAgain=stableFixedFile(root,watchdogPath,io,4194304),modulesAgain=bundleRefreshFiles.map(rel=>stableFixedFile(root,rel,io,4194304));if(!installAgain.equals(installBytes)||!watchdogAgain.equals(watchdogBytes)||modulesAgain.some((b,i)=>!b.equals(moduleBytes[i])))return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_CHANGED_DURING_OBSERVATION',executionAuthorized:false};const aclAgain=readAcl();if(aclAgain?.status!=='OBSERVED'||aclAgain.sha256!==acl.sha256)return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_ACL_CHANGED',executionAuthorized:false};return {status:'PASS',code:'WRITER_BUNDLE_REFRESH_PREIMAGE_OBSERVED',executionAuthorized:false,observation};
 }catch{return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_OBSERVATION_UNAVAILABLE',executionAuthorized:false};}
}
export function formatWriterBundleRefreshReceipt(r){
 const nl=String.fromCharCode(10),fence=String.fromCharCode(96).repeat(3);
 if(!refreshExact(r,['schema','requestId','issueNumber','status','code','at','executionAuthorized','observation'])||
  r.schema!=='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'||r.executionAuthorized!==false||
  !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.requestId??'')||
  !Number.isSafeInteger(r.issueNumber)||r.issueNumber<1||!['PASS','UNKNOWN'].includes(r.status)||
  !['WRITER_BUNDLE_REFRESH_PREIMAGE_OBSERVED','WRITER_BUNDLE_REFRESH_PREIMAGE_UNVERIFIED'].includes(r.code)||
  typeof r.at!=='string'||!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$/.test(r.at)||
  !Number.isFinite(Date.parse(r.at))||!validWriterBundleRefreshObservation(r.observation))return null;
 return '<!-- zgmini-independent-writer-refresh:'+r.requestId+' -->'+nl+
  'Independent Watchdog Writer A bundle refresh preimage'+nl+fence+'json'+nl+
  JSON.stringify(r,null,2)+nl+fence;
}

const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const sha=(v,n)=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v);
const optionalSha=(v,n)=>v===null||sha(v,n);
export function validWriterObservation(o){
 return exact(o,['schema','evidenceLevel','scopeSha256','files','source','coreTaskSha256','configSha256','installationAuthorized'])&&
  o.evidenceLevel==='FIXED_CHECKOUT_NOT_LIVE_CORE_PROCESS'&&
  o.schema==='ZGMINI_INDEPENDENT_WRITER_PREIMAGE_V1'&&o.scopeSha256===writerScope.manifestSha256&&o.installationAuthorized===false&&
  optionalSha(o.coreTaskSha256,64)&&optionalSha(o.configSha256,64)&&
  exact(o.source,['head','configApprovedSha','checkpointSha','identityConsistent','taskLinked'])&&
  ['head','configApprovedSha','checkpointSha'].every(k=>optionalSha(o.source[k],40))&&
  typeof o.source.identityConsistent==='boolean'&&typeof o.source.taskLinked==='boolean'&&
  Array.isArray(o.files)&&o.files.length===4&&o.files.every((f,i)=>
   exact(f,['id','state','sha256','trackedDirty'])&&f.id===ids[i]&&['PRESENT','ABSENT','UNKNOWN'].includes(f.state)&&
   (f.state==='PRESENT'?sha(f.sha256,64):f.sha256===null)&&[true,false,null].includes(f.trackedDirty));
}
export function projectWriterObservation(raw,taskBytes){
 const hex=(v,n)=>sha(v,n)?v:null;
 const observation={schema:'ZGMINI_INDEPENDENT_WRITER_PREIMAGE_V1',evidenceLevel:'FIXED_CHECKOUT_NOT_LIVE_CORE_PROCESS',scopeSha256:writerScope.manifestSha256,
  files:writerScope.files.map((entry,i)=>{const f=raw?.scopedPreimage?.files?.find(x=>x.path===entry.path);const state=f?.state==='PRESENT'&&hex(f.sha256,64)?'PRESENT':f?.state==='ABSENT'?'ABSENT':'UNKNOWN';return {id:ids[i],state,sha256:state==='PRESENT'?f.sha256:null,trackedDirty:typeof f?.trackedDirty==='boolean'?f.trackedDirty:null};}),
  source:{head:hex(raw?.sourceHead,40),configApprovedSha:hex(raw?.approvedConfigSource,40),checkpointSha:hex(raw?.checkpointSource,40),identityConsistent:raw?.sourceIdentityConsistent===true,taskLinked:raw?.coreTaskSourceLinked===true},
  coreTaskSha256:Buffer.isBuffer(taskBytes)?createHash('sha256').update(taskBytes).digest('hex'):null,
  configSha256:hex(raw?.r6Config?.configSha256,64),installationAuthorized:false};
 return validWriterObservation(observation)?observation:null;
}
export function observeIndependentWriter({inspect=inspectWriterInstallPreimage,queryTask=()=>execFileSync('C:/Windows/System32/schtasks.exe',['/Query','/TN','ZGMINI-PC-Local-Core','/XML'],{windowsHide:true,timeout:15000,maxBuffer:262144,stdio:['ignore','pipe','ignore']})}={}){
 try{
  const task=queryTask();if(!Buffer.isBuffer(task)||task.length<10||task.length>262144)throw Error('TASK_UNVERIFIED');
  const raw=inspect('E:/ZGmini/data',{coreTaskXml:task,approvedPreimageScope:writerScope});
  const observation=projectWriterObservation(raw,task);
  const complete=raw?.status==='PASS'&&raw.operationalWrites===0&&raw.providerCalls===0&&raw.d1Writes===0&&raw.sqliteOpened===false&&observation?.files.every(f=>f.state!=='UNKNOWN');
  return {status:complete?'PASS':'UNKNOWN',code:complete?'WRITER_PREIMAGE_READONLY_OBSERVED':'WRITER_PREIMAGE_OBSERVATION_UNVERIFIED',executionAuthorized:false,...(observation?{observation}:{})};
 }catch{return {status:'UNKNOWN',code:'WRITER_PREIMAGE_OBSERVATION_UNAVAILABLE',executionAuthorized:false};}
}
export function formatWriterReceipt(r){
 if(!exact(r,['schema','requestId','issueNumber','status','code','at','executionAuthorized','observation'])||
  r.schema!=='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'||r.executionAuthorized!==false||
  !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.requestId??'')||
  !Number.isSafeInteger(r.issueNumber)||r.issueNumber<1||!['PASS','UNKNOWN'].includes(r.status)||
  !['WRITER_PREIMAGE_READONLY_OBSERVED','WRITER_PREIMAGE_OBSERVATION_UNVERIFIED'].includes(r.code)||
  typeof r.at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(r.at)||!Number.isFinite(Date.parse(r.at))||!validWriterObservation(r.observation))return null;
 return '<!-- zgmini-independent-writer:'+r.requestId+' -->\nIndependent Watchdog Writer A result\n```json\n'+JSON.stringify(r,null,2)+'\n```';
}
