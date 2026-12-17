import path from 'node:path';
import {spawn} from 'node:child_process';

const MAX_OUTPUT_BYTES=2*1024*1024;
const PROCESS_NAMES=Object.freeze([
 'Runner.Listener.exe','Runner.Worker.exe','node.exe','wscript.exe','cscript.exe',
 'powershell.exe','pwsh.exe','cmd.exe','conhost.exe','git.exe','gh.exe',
 'python.exe','pythonw.exe','dism.exe','dismhost.exe','oscdimg.exe','wrangler.exe'
]);

const PROCESS_SCRIPT=String.raw`$ErrorActionPreference='Stop'
$names=@('Runner.Listener.exe','Runner.Worker.exe','node.exe','wscript.exe','cscript.exe','powershell.exe','pwsh.exe','cmd.exe','conhost.exe','git.exe','gh.exe','python.exe','pythonw.exe','dism.exe','dismhost.exe','oscdimg.exe','wrangler.exe')
$all=@(Get-CimInstance -ClassName Win32_Process -ErrorAction Stop)
$selected=@($all | Where-Object { $names -contains $_.Name })
$counts=@($selected | Group-Object Name | Sort-Object Name | ForEach-Object { [pscustomobject]@{name=[string]$_.Name;count=[int]$_.Count} })
$details=@($selected | Sort-Object @{Expression={if($_.Name -in @('Runner.Listener.exe','Runner.Worker.exe')){0}else{1}}},Name,ProcessId | Select-Object -First 60 | ForEach-Object { [pscustomobject]@{name=[string]$_.Name;pid=[int]$_.ProcessId;ppid=[int]$_.ParentProcessId;session=[int]$_.SessionId;workingSetMiB=[int][math]::Floor(([double]$_.WorkingSetSize)/1048576);privateCommitMiB=[int][math]::Floor(([double]$_.PageFileUsage)/1024)} })
[ordered]@{schema='ZGMINI_INDEPENDENT_PROCESS_INVENTORY_V1';observedAtUtc=(Get-Date).ToUniversalTime().ToString('o');totalProcessCount=$all.Count;selectedProcessCount=$selected.Count;processCounts=$counts;processes=$details} | ConvertTo-Json -Compress -Depth 5`;

const SERVICE_TASK_SCRIPT=String.raw`$ErrorActionPreference='Stop'
$services=@();$serviceStatus='OK'
try{$services=@(Get-CimInstance -ClassName Win32_Service -ErrorAction Stop | Where-Object {$_.Name -match '(?i)^(actions\.runner\.|zgmini)'} | Sort-Object Name | Select-Object -First 24 | ForEach-Object {[pscustomobject]@{name=[string]$_.Name;state=[string]$_.State;startMode=[string]$_.StartMode}})}catch{$serviceStatus='UNAVAILABLE'}
$tasks=@();$taskStatus='OK'
try{$tasks=@(Get-ScheduledTask -ErrorAction Stop | Where-Object {$_.TaskName -match '(?i)^ZGMINI[-_ ]'} | Sort-Object TaskName | Select-Object -First 48 | ForEach-Object {[pscustomobject]@{name=[string]$_.TaskName;state=[string]$_.State}})}catch{$taskStatus='UNAVAILABLE'}
# Bounded fingerprint for the one obsolete candidate; no XML, command line or arguments leave the PC.
$taskFingerprints=@();$taskFingerprintStatus='OK'
try{
 $targetName='ZGMINI-PC-GetMarketHistory-ETF'
 $target=Get-ScheduledTask -TaskName $targetName -ErrorAction Stop
 $xml=Export-ScheduledTask -TaskName $targetName -ErrorAction Stop
 $utf8=[Text.Encoding]::UTF8
 $hash=New-Object Security.Cryptography.SHA256CryptoServiceProvider
 $xmlHash=([BitConverter]::ToString($hash.ComputeHash($utf8.GetBytes([string]$xml)))).Replace('-','').ToLowerInvariant()
 $actions=@($target.Actions)
 if($actions.Count -ne 1){throw 'ACTION_COUNT'}
 $actionText=[string]$actions[0].Execute+([string][char]10)+[string]$actions[0].Arguments
 $actionHash=([BitConverter]::ToString($hash.ComputeHash($utf8.GetBytes($actionText)))).Replace('-','').ToLowerInvariant()
 $principalHash=([BitConverter]::ToString($hash.ComputeHash($utf8.GetBytes([string]$target.Principal.UserId)))).Replace('-','').ToLowerInvariant()
 $hash.Dispose()
 $service=New-Object -ComObject Schedule.Service;$service.Connect()
 $comTask=$service.GetFolder('\').GetTask($targetName)
 $instances=[int]$comTask.GetInstances(0).Count
 $sourceProcesses=[int]@(Get-CimInstance -ClassName Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop | Where-Object { $_.CommandLine -like '*r181-primary-cycle.mjs*' }).Count
 $info=Get-ScheduledTaskInfo -TaskName $targetName -ErrorAction Stop
 $lastRun=$null
 if($info.LastRunTime -and $info.LastRunTime -gt [datetime]::MinValue){$lastRun=$info.LastRunTime.ToUniversalTime().ToString('o')}
 $taskFingerprints=@([pscustomobject]@{name=$targetName;enabled=[bool]$target.Settings.Enabled;state=[string]$target.State;xmlSha256=$xmlHash;actionSha256=$actionHash;actionCount=$actions.Count;triggerCount=@($target.Triggers).Count;principalSha256=$principalHash;runningInstances=$instances;sourceProcesses=$sourceProcesses;lastRunTimeUtc=$lastRun;lastTaskResult=[int]$info.LastTaskResult})
}catch{$taskFingerprintStatus='UNAVAILABLE'}
$startup=@();$startupStatus='OK'
try{$folder=Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup';if(Test-Path -LiteralPath $folder -PathType Container){$startup=@(Get-ChildItem -LiteralPath $folder -File -ErrorAction Stop | Where-Object {$_.Name -match '(?i)^ZGMINI[-_. ]'} | Select-Object -First 24 | ForEach-Object {[string]$_.Name})}}catch{$startupStatus='UNAVAILABLE'}
[ordered]@{schema='ZGMINI_INDEPENDENT_SERVICE_TASK_INVENTORY_V1';observedAtUtc=(Get-Date).ToUniversalTime().ToString('o');services=$services;serviceStatus=$serviceStatus;tasks=$tasks;taskStatus=$taskStatus;taskFingerprints=$taskFingerprints;taskFingerprintStatus=$taskFingerprintStatus;startup=$startup;startupStatus=$startupStatus} | ConvertTo-Json -Compress -Depth 4`;

const unknown=code=>({status:'STATE_UNKNOWN',code,operationalWrites:0,providerCalls:0,d1Writes:0});
const validArray=(value,max)=>Array.isArray(value)?value.slice(0,max):[];
function safeText(value,max=100){return typeof value==='string'?value.replace(/[^a-zA-Z0-9 ._()\-]/g,'?').slice(0,max):'';}
function sanitizeProcessSnapshot(raw){
 if(!raw||raw.schema!=='ZGMINI_INDEPENDENT_PROCESS_INVENTORY_V1'||
    !Number.isSafeInteger(raw.totalProcessCount)||raw.totalProcessCount<0||
    !Number.isSafeInteger(raw.selectedProcessCount)||raw.selectedProcessCount<0||
    !Array.isArray(raw.processCounts)||!Array.isArray(raw.processes))return null;
 const allowed=new Set(PROCESS_NAMES.map(x=>x.toLowerCase()));
 const processCounts=validArray(raw.processCounts,PROCESS_NAMES.length).map(x=>{
  if(!allowed.has(String(x?.name??'').toLowerCase())||!Number.isSafeInteger(x.count)||x.count<0)return null;
  return {name:PROCESS_NAMES.find(n=>n.toLowerCase()===x.name.toLowerCase()),count:x.count};
 });
 if(processCounts.some(x=>x===null))return null;
 const processes=validArray(raw.processes,60).map(x=>{
  if(!allowed.has(String(x?.name??'').toLowerCase())||
     !['pid','ppid','session','workingSetMiB','privateCommitMiB'].every(k=>Number.isSafeInteger(x[k])&&x[k]>=0))return null;
  return {name:PROCESS_NAMES.find(n=>n.toLowerCase()===x.name.toLowerCase()),
   pid:x.pid,ppid:x.ppid,session:x.session,workingSetMiB:x.workingSetMiB,privateCommitMiB:x.privateCommitMiB};
 });
 if(processes.some(x=>x===null))return null;
 return {observedAtUtc:typeof raw.observedAtUtc==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(raw.observedAtUtc)?raw.observedAtUtc:null,totalProcessCount:raw.totalProcessCount,
  selectedProcessCount:raw.selectedProcessCount,processCounts,processes,
  processListTruncated:raw.selectedProcessCount>processes.length};
}
function sanitizeServiceTaskSnapshot(raw){
 if(!raw||raw.schema!=='ZGMINI_INDEPENDENT_SERVICE_TASK_INVENTORY_V1')return null;
 const services=validArray(raw.services,24).map(x=>{
  if(typeof x?.name!=='string'||!/^([a-z0-9_.-]{1,120})$/i.test(x.name)||
     !['Running','Stopped','Start Pending','Stop Pending','Paused','Unknown'].includes(x.state)||
     !['Auto','Manual','Disabled','Boot','System','Unknown'].includes(x.startMode))return null;
  return {name:x.name,state:x.state,startMode:x.startMode};
 });
 const tasks=validArray(raw.tasks,48).map(x=>{
  if(typeof x?.name!=='string'||!/^ZGMINI[-_ ][a-z0-9_. -]{1,120}$/i.test(x.name)||
     !['Ready','Running','Disabled','Queued','Unknown'].includes(x.state))return null;
  return {name:x.name,state:x.state};
 });
 const startup=validArray(raw.startup,24).map(x=>{
  if(typeof x!=='string'||!/^ZGMINI[-_. ][a-z0-9_. -]{1,120}$/i.test(x))return null;
  return x;
 });
 const taskFingerprints=validArray(raw.taskFingerprints,4).map(x=>{
  if(x?.name!=='ZGMINI-PC-GetMarketHistory-ETF'||typeof x.enabled!=='boolean'||
   !['Ready','Running','Disabled','Queued','Unknown'].includes(x.state)||
   !/^[a-f0-9]{64}$/.test(x.xmlSha256??'')||!/^[a-f0-9]{64}$/.test(x.actionSha256??'')||
   !/^[a-f0-9]{64}$/.test(x.principalSha256??'')||x.actionCount!==1||
   !Number.isSafeInteger(x.triggerCount)||x.triggerCount<0||x.triggerCount>64||
   !Number.isSafeInteger(x.runningInstances)||x.runningInstances<0||x.runningInstances>32||
   !Number.isSafeInteger(x.sourceProcesses)||x.sourceProcesses<0||x.sourceProcesses>128||
   !(x.lastRunTimeUtc===null||(typeof x.lastRunTimeUtc==='string'&&Number.isFinite(Date.parse(x.lastRunTimeUtc))))||
   !Number.isSafeInteger(x.lastTaskResult))return null;
  return {name:x.name,enabled:x.enabled,state:x.state,xmlSha256:x.xmlSha256,actionSha256:x.actionSha256,
   actionCount:x.actionCount,triggerCount:x.triggerCount,principalSha256:x.principalSha256,
   runningInstances:x.runningInstances,sourceProcesses:x.sourceProcesses,lastRunTimeUtc:x.lastRunTimeUtc,lastTaskResult:x.lastTaskResult};
 });
 if(services.some(x=>x===null)||tasks.some(x=>x===null)||taskFingerprints.some(x=>x===null)||startup.some(x=>x===null)||
    !['OK','UNAVAILABLE'].includes(raw.serviceStatus)||!['OK','UNAVAILABLE'].includes(raw.taskStatus)||
    !['OK','UNAVAILABLE'].includes(raw.taskFingerprintStatus)||!['OK','UNAVAILABLE'].includes(raw.startupStatus))return null;
 return {observedAtUtc:safeText(raw.observedAtUtc,40),services,serviceStatus:raw.serviceStatus,
  tasks,taskStatus:raw.taskStatus,taskFingerprints,taskFingerprintStatus:raw.taskFingerprintStatus,startup,startupStatus:raw.startupStatus};
}
export async function runFixedPowerShell(script,{platform=process.platform,systemRoot=process.env.SystemRoot,
 spawnImpl=spawn,timeoutMs=45000,maxOutputBytes=MAX_OUTPUT_BYTES,env=process.env}={}){
 if(platform!=='win32'||typeof systemRoot!=='string'||!path.win32.isAbsolute(systemRoot))
  return {status:'STATE_UNKNOWN',code:'POWERSHELL_NOT_AVAILABLE'};
 if(typeof script!=='string'||script.length<1||script.length>65536||
    !Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>60000||
    !Number.isSafeInteger(maxOutputBytes)||maxOutputBytes<1024||maxOutputBytes>MAX_OUTPUT_BYTES)
  return {status:'STATE_UNKNOWN',code:'POWERSHELL_ARGUMENT_INVALID'};
 const executable=path.win32.join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const encoded=Buffer.from(script,'utf16le').toString('base64');
 return await new Promise(resolve=>{
  let child,stdout=Buffer.alloc(0),settled=false,timedOut=false,overflow=false;
  const finish=result=>{if(settled)return;settled=true;clearTimeout(timer);resolve(result);};
  const stop=code=>{
   if(settled)return;
   finish({status:'STATE_UNKNOWN',code});
   try{child?.kill();}catch{}
   child?.stdout?.destroy?.();
   child?.stderr?.destroy?.();
   // Keep the child handle referenced until exit. If kill fails, the Worker
   // remains alive for the engine's bounded process-tree termination.
   // Do not detach an unverified child.
  };
  const timer=setTimeout(()=>{timedOut=true;stop('POWERSHELL_TIMEOUT');},timeoutMs);
  try{
   child=spawnImpl(executable,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',encoded],
    {windowsHide:true,shell:false,stdio:['ignore','pipe','ignore'],env:{...env}});
   child.stdout?.on('data',chunk=>{
    const b=Buffer.from(chunk);
    if(stdout.length+b.length>maxOutputBytes){overflow=true;stop('POWERSHELL_OUTPUT_LIMIT');return;}
    stdout=Buffer.concat([stdout,b]);
   });
   child.once('error',error=>finish({status:'STATE_UNKNOWN',
    code:error?.code==='ENOENT'?'POWERSHELL_NOT_AVAILABLE':'POWERSHELL_SPAWN_FAILED'}));
   child.once('close',(code,signal)=>{
    if(timedOut)return finish({status:'STATE_UNKNOWN',code:'POWERSHELL_TIMEOUT'});
    if(overflow)return finish({status:'STATE_UNKNOWN',code:'POWERSHELL_OUTPUT_LIMIT'});
    if(code!==0||signal)return finish({status:'STATE_UNKNOWN',code:'POWERSHELL_QUERY_FAILED'});
    finish({status:'PASS',stdout:stdout.toString('utf8')});
   });
  }catch{finish({status:'STATE_UNKNOWN',code:'POWERSHELL_SPAWN_FAILED'});}
 });
}
export async function inspectProcessInventoryReadonly(options={}){
 const run=await runFixedPowerShell(PROCESS_SCRIPT,options);
 if(run.status!=='PASS')return {...unknown(run.code),snapshot:null};
 try{
  const raw=JSON.parse(run.stdout.replace(/^\uFEFF/,'').trim()),snapshot=sanitizeProcessSnapshot(raw);
  return snapshot?{status:'PASS',code:'PROCESS_INVENTORY_COLLECTED',snapshot,
   operationalWrites:0,providerCalls:0,d1Writes:0}:{...unknown('PROCESS_REPORT_INVALID'),snapshot:null};
 }catch{return {...unknown('PROCESS_REPORT_INVALID'),snapshot:null};}
}
export async function inspectServiceTaskInventoryReadonly(options={}){
 const run=await runFixedPowerShell(SERVICE_TASK_SCRIPT,options);
 if(run.status!=='PASS')return {...unknown(run.code),snapshot:null};
 try{
  const raw=JSON.parse(run.stdout.replace(/^\uFEFF/,'').trim()),snapshot=sanitizeServiceTaskSnapshot(raw);
  return snapshot?{status:'PASS',code:'SERVICE_TASK_INVENTORY_COLLECTED',snapshot,
   operationalWrites:0,providerCalls:0,d1Writes:0}:{...unknown('SERVICE_TASK_REPORT_INVALID'),snapshot:null};
 }catch{return {...unknown('SERVICE_TASK_REPORT_INVALID'),snapshot:null};}
}
