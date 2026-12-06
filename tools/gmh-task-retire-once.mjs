import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {inspectTask as inspectMarketParquetTask} from './marketparquet-task-source-readonly.mjs';
import {acquireInstallLock,createInstallJournal,releaseInstallClaim} from '../r17-writer-b/r17-b-claim.mjs';

export const OPERATION='gmh-exact-task-retire-once';
export const REQUEST_SCHEMA='ZGMINI_GMH_TASK_RETIRE_REQUEST_V1';
export const TASK='ZGMINI-PC-GetMarketHistory-ETF';
export const PROTECTED_TASK='ZGMINI-PC-MarketParquet-ETF';
export const PINS=Object.freeze({
 xml:'81b97791826e004255fbb433c2e7865889aee6136db94b8b0d4a886ffe97709c',
 action:'4bdbfeaa9dff719ba6e8c48a4b0c94c8deef70e3b8e849de73c4a73fd18965fe',
 principal:'59d7f60d6a374987e726f2f2b09eb8a696e8161e9775c156f5634bdb8767749a',
 helper:'1779d0141bb8ef7eaeb6ccfa3fc6616ad6baa83f3a81f9e59089ac2761e0d171',
 cycle:'be0303b112d6f4471137aa134bf98f696a8a8dfe60d1d13502646c5e0b509d62',
 protectedEntry:'4cad9645ff306cc5d2ea9f86fb8922f78f4b19dd706d6386ec01b0bbabe0b673',
 protectedSchtasksXml:'94e50aef2fe2130a4f2f4fd2706eaa487755567495fcc9eb333a43c5c7d9d7c0'
});
const REPO='ansqhd5774-Choi/zgmini-pc-control',OWNER='ansqhd5774-Choi';
const ROOT=String.raw`E:\ZGmini\data\pc-writer\gmh-task-retire`;
const SHARED=String.raw`E:\ZGmini\data\pc-writer\writer-source-install.lock`;
const HELPER=String.raw`E:\ZGmini\data\theme-market-history-r131\marketparquet-r167\r181-primary.mjs`;
const CYCLE=String.raw`E:\ZGmini\data\theme-market-history-r131\marketparquet-r167\r181-primary-cycle.mjs`;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MANIFEST=/^approvals\/gmh-task-retire\/[a-z0-9-]{6,80}\.json$/;
const SHA40=/^[a-f0-9]{40}$/i,SHA64=/^[a-f0-9]{64}$/i;
const sha=b=>createHash('sha256').update(b).digest('hex');
const need=(x,c)=>{if(!x)throw Object.assign(Error(c),{code:c});};
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const proofs=new WeakSet();
export function runGmhPreflightStage(code,fn){
 if(!/^GMH_RETIRE_[A-Z0-9_]{3,90}$/.test(code))throw Object.assign(Error('GMH_RETIRE_STAGE_CODE_INVALID'),{code:'GMH_RETIRE_STAGE_CODE_INVALID'});
 try{return fn();}catch(error){if(/^GMH_RETIRE_[A-Z0-9_]{3,100}$/.test(error?.code??''))throw error;throw Object.assign(Error(code),{code});}
}
const REVIEWED=['.github/workflows/pc-gmh-exact-retire-once.yml','tools/gmh-task-retire-once.mjs','tools/gmh-task-retire-report.mjs','tools/marketparquet-task-source-readonly.mjs','r17-writer-b/r17-b-claim.mjs'];
const REQUEST_KEYS=['schema','requestId','chatId','operation','controlRepository','approvalManifestPath','approvalManifestSha256'];
const APPROVAL_KEYS=['schema','status','scope','requestId','controlSourceSha','taskName','taskXmlSha256','actionSha256','principalSha256','taskEnabled','taskState','actionCount','triggerCount','runningInstances','sourceProcesses','protectedTaskName','protectedTaskXmlSha256','protectedTaskEnabled','protectedEntrySha256','helperSha256','cycleSha256','maxDisables','allowProviderCalls','allowSourceWrites','allowDatabaseWrites','allowOtherTaskChanges','allowScheduleChanges'];
function runGit(root,args){const r=spawnSync('C:/Program Files/Git/cmd/git.exe',['-C',root,...args],{encoding:null,windowsHide:true,shell:false,timeout:20000,maxBuffer:524288});need(!r.error&&r.status===0,'GMH_RETIRE_GIT_READ_STOP');return r.stdout;}
function fileSha(file,expected){
 const st=fs.lstatSync(file);need(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=16*1024*1024,'GMH_RETIRE_SOURCE_FILE_STOP');
 const real=fs.realpathSync.native(file);need(path.win32.normalize(real).toLowerCase()===path.win32.normalize(file).toLowerCase(),'GMH_RETIRE_SOURCE_ALIAS_STOP');
 const value=sha(fs.readFileSync(file));need(value===expected,'GMH_RETIRE_SOURCE_HASH_STOP');return value;
}
export function authorize({event,env,manifestBytes}){
 need(env.GITHUB_REPOSITORY===REPO&&env.GITHUB_EVENT_NAME==='issues'&&env.GITHUB_EVENT_ACTION==='opened'&&env.GITHUB_RUN_ATTEMPT==='1'&&env.GITHUB_ACTOR===OWNER&&SHA40.test(env.GITHUB_SHA??'')&&SHA40.test(env.ZGMINI_CONTROL_SHA??env.GITHUB_SHA)&&event.repository?.full_name===REPO&&event.repository.id===1442936296&&event.repository.private===false&&event.repository.owner?.id===327938088&&event.sender?.login===OWNER&&event.sender?.id===327938088&&event.issue?.user?.login===OWNER&&event.issue?.user?.id===327938088&&event.issue.title===OPERATION&&!event.issue.pull_request&&event.issue.labels?.some(x=>x.name==='pc-writer-b-install')&&Number.isSafeInteger(event.issue.number)&&event.issue.number>0,'GMH_RETIRE_EVENT_STOP');
 let req;try{req=JSON.parse(event.issue.body)}catch{need(false,'GMH_RETIRE_REQUEST_JSON_STOP')}
 need(exact(req,REQUEST_KEYS)&&req.schema===REQUEST_SCHEMA&&req.operation===OPERATION&&req.controlRepository===REPO&&UUID.test(req.requestId??'')&&UUID.test(req.chatId??'')&&MANIFEST.test(req.approvalManifestPath??'')&&SHA64.test(req.approvalManifestSha256??'')&&Buffer.isBuffer(manifestBytes)&&sha(manifestBytes)===req.approvalManifestSha256,'GMH_RETIRE_REQUEST_STOP');
 let m;try{m=JSON.parse(manifestBytes.toString('utf8'))}catch{need(false,'GMH_RETIRE_MANIFEST_JSON_STOP')}
 need(exact(m,APPROVAL_KEYS)&&m.schema==='ZGMINI_GMH_TASK_RETIRE_APPROVAL_V1'&&m.status==='APPROVED_B'&&m.scope==='W03_GMH_EXACT_TASK_REPLACED_RETIRE'&&m.requestId===req.requestId&&SHA40.test(m.controlSourceSha??'')&&m.taskName===TASK&&m.taskXmlSha256===PINS.xml&&m.actionSha256===PINS.action&&m.principalSha256===PINS.principal&&m.taskEnabled===true&&m.taskState==='Ready'&&m.actionCount===1&&m.triggerCount===1&&m.runningInstances===0&&m.sourceProcesses===0&&m.protectedTaskName===PROTECTED_TASK&&m.protectedTaskXmlSha256===PINS.protectedSchtasksXml&&m.protectedTaskEnabled===false&&m.protectedEntrySha256===PINS.protectedEntry&&m.helperSha256===PINS.helper&&m.cycleSha256===PINS.cycle&&m.maxDisables===1&&['allowProviderCalls','allowSourceWrites','allowDatabaseWrites','allowOtherTaskChanges','allowScheduleChanges'].every(k=>m[k]===false),'GMH_RETIRE_APPROVAL_STOP');
 const proof=Object.freeze({request:Object.freeze(req),manifest:Object.freeze(m),controlSha:env.ZGMINI_CONTROL_SHA??env.GITHUB_SHA});proofs.add(proof);return proof;
}
export function equivalentDefinition(a,b){
 const normalize=s=>s.replace(/<Settings(?:\s[^>]*)?>[\s\S]*?<\/Settings>/i,t=>t.replace(/<Enabled>\s*(?:true|false)\s*<\/Enabled>/gi,'' )).replace(/>\s+</g,'><').replace(/^\uFEFF/,'').trim();
 return typeof a==='string'&&typeof b==='string'&&/<Settings(?:\s|>)/i.test(a)&&/<Settings(?:\s|>)/i.test(b)&&normalize(a)===normalize(b);
}
function powershell(script){
 need(process.platform==='win32','GMH_RETIRE_WINDOWS_REQUIRED_STOP');
 const exe=path.win32.join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
 const r=spawnSync(exe,['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{encoding:'utf8',windowsHide:true,shell:false,timeout:45000,maxBuffer:262144});
 need(!r.error,'GMH_RETIRE_POWERSHELL_LAUNCH_STOP');
 need(r.status===0&&typeof r.stdout==='string'&&r.stdout.length<262144,'GMH_RETIRE_POWERSHELL_EXIT_STOP');
 let x;try{x=JSON.parse(r.stdout.replace(/^\uFEFF/,'').trim())}catch{need(false,'GMH_RETIRE_POWERSHELL_JSON_STOP')}
 if(x?.readFailed===true){
  need(/^GMH_RETIRE_READ_[A-Z0-9_]{3,80}_FAILED$/.test(x.code??''),'GMH_RETIRE_POWERSHELL_READ_CODE_STOP');
  need(false,x.code);
 }
 return x;
}
const READ_SCRIPT=String.raw`$ErrorActionPreference='Stop'
function H([string]$s){$h=[Security.Cryptography.SHA256]::Create();try{return ([BitConverter]::ToString($h.ComputeHash([Text.Encoding]::UTF8.GetBytes($s)))).Replace('-','').ToLowerInvariant()}finally{$h.Dispose()}}
$stage='TASK_SCHEDULER_CONNECT'
try{
 $targetName='ZGMINI-PC-GetMarketHistory-ETF';$protectedName='ZGMINI-PC-MarketParquet-ETF'
 $service=New-Object -ComObject Schedule.Service;$service.Connect()
 $stage='TASK_FOLDER_READ';$folder=$service.GetFolder('\')
 $stage='TARGET_TASK_READ';$target=Get-ScheduledTask -TaskName $targetName -ErrorAction Stop
 $stage='PROTECTED_TASK_READ';$protected=Get-ScheduledTask -TaskName $protectedName -ErrorAction Stop
 $stage='TARGET_XML_READ';$xml=Export-ScheduledTask -TaskName $targetName -ErrorAction Stop
 $stage='PROTECTED_XML_READ';$protectedXml=Export-ScheduledTask -TaskName $protectedName -ErrorAction Stop
 $stage='TARGET_ACTION_READ';$actions=@($target.Actions);$actionText=[string]$actions[0].Execute+([string][char]10)+[string]$actions[0].Arguments
 $stage='SOURCE_PROCESS_READ';$sourceProcesses=[int]@(Get-CimInstance -ClassName Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop | Where-Object {$_.CommandLine -like '*r181-primary-cycle.mjs*'}).Count
 $stage='TASK_LIST_READ';$all=@(Get-ScheduledTask -ErrorAction Stop | Where-Object {$_.TaskName -match '(?i)^ZGMINI[-_ ]'})
 $stage='OTHER_TASK_XML_READ';$otherDefs=@();foreach($t in $all){if($t.TaskName -ne $targetName){$otherXml=Export-ScheduledTask -TaskName $t.TaskName -TaskPath $t.TaskPath -ErrorAction Stop;$otherDefs+=([string]$t.TaskPath+[string]$t.TaskName+'|'+(H([string]$otherXml)))}}
 $otherHash=H(($otherDefs|Sort-Object) -join [string][char]10)
 $stage='TASK_INFO_READ';$ti=Get-ScheduledTaskInfo -TaskName $targetName -ErrorAction Stop
 $pi=Get-ScheduledTaskInfo -TaskName $protectedName -ErrorAction Stop
 $stage='TASK_INSTANCE_COUNT_READ';$runningInstances=[int]$folder.GetTask($targetName).GetInstances(0).Count
 $stage='SNAPSHOT_ENCODE'
 [ordered]@{
  target=[pscustomobject]@{enabled=[bool]$target.Settings.Enabled;state=[string]$target.State;xmlSha256=(H([string]$xml));xmlBase64=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([string]$xml));actionSha256=(H($actionText));actionCount=$actions.Count;triggerCount=@($target.Triggers).Count;principalSha256=(H([string]$target.Principal.UserId));runningInstances=$runningInstances;sourceProcesses=$sourceProcesses;lastTaskResult=[int]$ti.LastTaskResult}
  protected=[pscustomobject]@{enabled=[bool]$protected.Settings.Enabled;state=[string]$protected.State;xmlSha256=(H([string]$protectedXml));xmlBase64=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([string]$protectedXml));lastTaskResult=[int]$pi.LastTaskResult}
  otherTaskDefinitionsSha256=$otherHash
 }|ConvertTo-Json -Compress -Depth 5
}catch{
 [ordered]@{readFailed=$true;code=('GMH_RETIRE_READ_'+$stage+'_FAILED')}|ConvertTo-Json -Compress
}`;
function disableExact(){powershell(String.raw`$ErrorActionPreference='Stop';$s=New-Object -ComObject Schedule.Service;$s.Connect();$t=$s.GetFolder('\').GetTask('ZGMINI-PC-GetMarketHistory-ETF');$t.Enabled=$false;[ordered]@{disabled=[bool](!$t.Enabled)}|ConvertTo-Json -Compress`);}
export function nativeIO(){return {
 acquire:id=>acquireInstallLock({journalRoot:ROOT,requestId:id,sharedLock:SHARED}),
 claim:(lock,id)=>createInstallJournal({journalRoot:ROOT,requestId:id,sharedLock:SHARED,fd:lock.fd}),
 read:nativeRead,
 backup:(bytes,id)=>{const d=path.join(ROOT,id);fs.mkdirSync(d,{recursive:true});const f=path.join(d,'original-gmh-task.xml');const fd=fs.openSync(f,'wx');try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}return sha(fs.readFileSync(f));},
 disable:()=>disableExact(),
 release:(lock,id,retain)=>releaseInstallClaim({fd:lock.fd,sharedLock:SHARED,requestId:id,retain})
};}
export async function retire(proof,io,{digest=sha,marketTask=inspectMarketParquetTask,verifySource=()=>fileSha(HELPER,PINS.helper)===PINS.helper&&fileSha(CYCLE,PINS.cycle)===PINS.cycle}={}){
 need(proofs.has(proof)&&proof.manifest.taskName===TASK,'GMH_RETIRE_PROOF_REQUIRED');
 const id=proof.request.requestId;
 let lock=null,attempted=false,retain=false,releaseFailed=false,result;
 const base={schema:'ZGMINI_GMH_TASK_RETIRE_RESULT_V1',requestId:id,controlSha:proof.controlSha,
  taskDisabled:false,protectedTaskUnchanged:false,providerCalls:0,sourceWrites:0,sqliteWrites:0,
  d1Writes:0,taskChanges:0,noFutureHttpGuaranteed:false,retry:'NO_REPLAY'};
 try{
  lock=await io.acquire(id);
  const before=await io.read(),mp=marketTask();
  need(mp.status==='PASS'&&mp.taskEnabled===false&&
   mp.taskXmlSha256===PINS.protectedSchtasksXml&&mp.entryFileSha256===PINS.protectedEntry&&
   before.target.enabled===true&&before.target.state==='Ready'&&
   before.target.xmlSha256===PINS.xml&&before.target.actionSha256===PINS.action&&
   before.target.principalSha256===PINS.principal&&before.target.actionCount===1&&
   before.target.triggerCount===1&&before.target.runningInstances===0&&before.target.sourceProcesses===0&&
   before.protected.enabled===false&&SHA64.test(before.protected.xmlSha256??'')&&
   SHA64.test(before.otherTaskDefinitionsSha256??'')&&
   verifySource()===true,
   'GMH_RETIRE_PREIMAGE_STOP');
  need(digest(Buffer.from(before.target.xml,'utf8'))===PINS.xml,'GMH_RETIRE_PREIMAGE_XML_STOP');
  await io.claim(lock,id);
  need(await io.backup(Buffer.from(before.target.xml,'utf8'),id)===PINS.xml,
   'GMH_RETIRE_BACKUP_STOP');
  const again=await io.read(),mpAgain=marketTask();
  need(mpAgain.status==='PASS'&&mpAgain.taskEnabled===false&&
   mpAgain.taskXmlSha256===PINS.protectedSchtasksXml&&
   mpAgain.entryFileSha256===PINS.protectedEntry&&
   again.target.enabled===true&&again.target.state==='Ready'&&
   again.target.xmlSha256===PINS.xml&&again.target.actionSha256===PINS.action&&
   again.target.principalSha256===PINS.principal&&again.target.actionCount===1&&
   again.target.triggerCount===1&&again.target.runningInstances===0&&
   again.target.sourceProcesses===0&&again.protected.enabled===false&&
   again.protected.xmlSha256===before.protected.xmlSha256&&
   again.otherTaskDefinitionsSha256===before.otherTaskDefinitionsSha256,
   'GMH_RETIRE_PRE_DISABLE_DRIFT_STOP');
  attempted=true;
  await io.disable();
  const after=await io.read(),mpAfter=marketTask();
  need(after.target.enabled===false&&after.target.state==='Disabled'&&
   after.target.runningInstances===0&&after.target.sourceProcesses===0&&
   after.target.actionSha256===before.target.actionSha256&&
   after.target.principalSha256===before.target.principalSha256&&
   after.target.actionCount===before.target.actionCount&&
   after.target.triggerCount===before.target.triggerCount&&
   equivalentDefinition(before.target.xml,after.target.xml)&&
   after.protected.enabled===false&&
   after.protected.xmlSha256===before.protected.xmlSha256&&
   after.otherTaskDefinitionsSha256===before.otherTaskDefinitionsSha256&&
   mpAfter.status==='PASS'&&mpAfter.taskEnabled===false&&
   mpAfter.taskXmlSha256===PINS.protectedSchtasksXml&&
   mpAfter.entryFileSha256===PINS.protectedEntry&&verifySource()===true,
   'GMH_RETIRE_POSTCHECK_STOP');
  result={...base,status:'PASS',code:'GMH_EXACT_TASK_DISABLED_READBACK_VERIFIED',
   taskDisabled:true,taskChanges:1,protectedTaskUnchanged:true,
   runningInstancesBefore:before.target.runningInstances,
   sourceProcessesBefore:before.target.sourceProcesses,
   beforeXmlSha256:before.target.xmlSha256,afterXmlSha256:after.target.xmlSha256,
   actionSha256:after.target.actionSha256,
   protectedTaskXmlSha256:after.protected.xmlSha256,
   protectedMarketParquetTaskXmlSha256:mpAfter.taskXmlSha256,
   otherTaskDefinitionsSha256:after.otherTaskDefinitionsSha256};
 }catch(e){
  retain=attempted;
  result={...base,status:attempted?'STATE_UNKNOWN':'PREFLIGHT_STOP',
   code:/^GMH_RETIRE_[A-Z0-9_]{3,100}$/.test(e?.code??'')?e.code:'GMH_RETIRE_UNCLASSIFIED_STOP',
   disableAttempted:attempted};
 }finally{
  if(lock)try{await io.release(lock,id,retain)}catch{releaseFailed=true;}
 }
 if(releaseFailed)return {...result,status:'STATE_UNKNOWN',
  code:'GMH_RETIRE_LOCK_RELEASE_UNVERIFIED',lockReleased:false,disableAttempted:attempted};
 return result;
}
function readManifest(root,relative){
 need(MANIFEST.test(relative??''),'GMH_RETIRE_MANIFEST_PATH_STOP');
 need(runGit(root,['ls-files','--error-unmatch','--',relative]).toString().length>0,'GMH_RETIRE_MANIFEST_NOT_TRACKED_STOP');
 const f=path.join(root,...relative.split('/')),st=fs.lstatSync(f);need(st.isFile()&&!st.isSymbolicLink()&&st.size>=200&&st.size<=4096,'GMH_RETIRE_MANIFEST_FILE_STOP');
 return fs.readFileSync(f);
}
export async function entry({event,env,root,io=nativeIO()}={}){
 need(process.platform==='win32','GMH_RETIRE_WINDOWS_REQUIRED_STOP');
 const checkoutSha=env.ZGMINI_CONTROL_SHA??env.GITHUB_SHA;
 need(SHA40.test(checkoutSha),'GMH_RETIRE_CONTROL_SHA_STOP');
 need(runGit(root,['rev-parse','HEAD']).toString().trim()===checkoutSha,'GMH_RETIRE_HEAD_STOP');
 const req=runGmhPreflightStage('GMH_RETIRE_REQUEST_PARSE_STOP',()=>JSON.parse(event?.issue?.body??'{}'));
 const bytes=runGmhPreflightStage('GMH_RETIRE_MANIFEST_READ_STOP',()=>readManifest(root,req.approvalManifestPath));
 const proof=runGmhPreflightStage('GMH_RETIRE_AUTHORIZATION_STOP',()=>authorize({event,env,manifestBytes:bytes}));
 runGmhPreflightStage('GMH_RETIRE_MANIFEST_HASH_STOP',()=>need(sha(bytes)===req.approvalManifestSha256,'GMH_RETIRE_MANIFEST_HASH_MISMATCH_STOP'));
 runGmhPreflightStage('GMH_RETIRE_CONTROL_ANCESTRY_STOP',()=>runGit(root,['merge-base','--is-ancestor',proof.manifest.controlSourceSha,'HEAD']));
 runGmhPreflightStage('GMH_RETIRE_REVIEWED_SOURCE_DIFF_STOP',()=>runGit(root,['diff','--quiet',proof.manifest.controlSourceSha,'HEAD','--',...REVIEWED]));
 runGmhPreflightStage('GMH_RETIRE_WORKTREE_CLEAN_STOP',()=>runGit(root,['diff','--quiet','HEAD','--',...REVIEWED]));
 return retire(proof,io);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 let result,request=null;const controlSha=process.env.ZGMINI_CONTROL_SHA??process.env.GITHUB_SHA;
 try{const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));try{request=JSON.parse(event?.issue?.body??'{}')}catch{}result=await entry({event,env:process.env,root:path.join(process.env.GITHUB_WORKSPACE,'writer-b-control')});}
 catch(e){result={schema:'ZGMINI_GMH_TASK_RETIRE_RESULT_V1',requestId:UUID.test(request?.requestId??'')?request.requestId:null,controlSha:SHA40.test(controlSha??'')?controlSha:null,status:'PREFLIGHT_STOP',code:/^GMH_RETIRE_[A-Z0-9_]{3,100}$/.test(e?.code??'')?e.code:'GMH_RETIRE_ENTRY_UNCLASSIFIED_STOP',taskDisabled:false,taskChanges:0,disableAttempted:false,providerCalls:0,sourceWrites:0,sqliteWrites:0,d1Writes:0,noFutureHttpGuaranteed:false,retry:'NO_REPLAY'};}
 fs.writeFileSync(path.join(process.env.RUNNER_TEMP,'gmh-task-retire-result.json'),JSON.stringify(result)+'\n',{flag:'wx'});
 console.log(result.status+' '+result.code);if(result.status!=='PASS')process.exitCode=1;
}
