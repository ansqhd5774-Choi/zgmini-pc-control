// Fixed, redacted Task Scheduler action and one-hop launcher fingerprint for #6200.
// The request cannot select task names, paths, commands, roots or files.
import {spawnSync} from 'node:child_process';
import path from 'node:path';

export const ACTIVE_TASK_ACTIONS_PROBE='active-task-action-fingerprints-readonly';
export const ACTIVE_TASK_NAMES=Object.freeze([
 'ZGMINI-PC-Breadth-R10V9-Publication',
 'ZGMINI-PC-Breadth-R10V9-Shadow',
 'ZGMINI-PC-CNN-Minute',
 'ZGMINI-PC-Configured-Themes',
 'ZGMINI-PC-GetMarketHistory-ETF',
 'ZGMINI-PC-Local-Core',
 'ZGMINI-PC-Local-Korea',
 'ZGMINI-PC-US-Breadth-R1'
]);

const PS = String.raw`
$ErrorActionPreference='Stop'
$names=@(
 'ZGMINI-PC-Breadth-R10V9-Publication',
 'ZGMINI-PC-Breadth-R10V9-Shadow',
 'ZGMINI-PC-CNN-Minute',
 'ZGMINI-PC-Configured-Themes',
 'ZGMINI-PC-GetMarketHistory-ETF',
 'ZGMINI-PC-Local-Core',
 'ZGMINI-PC-Local-Korea',
 'ZGMINI-PC-US-Breadth-R1'
)
$sha=[Security.Cryptography.SHA256]::Create()
function Hash([string]$value) {
 return ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($value)))).Replace('-','').ToLowerInvariant()
}
function PathClass([string]$value) {
 if([string]::IsNullOrWhiteSpace($value) -or -not [IO.Path]::IsPathRooted($value)){return 'UNKNOWN'}
 try {$full=[IO.Path]::GetFullPath($value).TrimEnd('\').ToLowerInvariant()} catch {return 'UNKNOWN'}
 if($full.StartsWith('e:\zgmini\data\pc-writer\')){return 'DATA'}
 if($full.StartsWith('e:\zgmini\projects\zgmini-earnings-history-pc-release\')){return 'PROJECT'}
 if($full.StartsWith('e:\zgmini\runtime\')){return 'RUNTIME'}
 try {$system=[IO.Path]::GetFullPath($env:SystemRoot).TrimEnd('\').ToLowerInvariant()} catch {return 'UNKNOWN'}
 if($full.StartsWith($system+'\')){return 'SYSTEM'}
 return 'OUTSIDE'
}
function FileProof([string]$value) {
 $scope=PathClass $value
 if($scope -eq 'OUTSIDE'){return @{state='OUTSIDE_ROOT';pathClass=$scope;extension=$null;basename=$null;sha256=$null}}
 if($scope -eq 'UNKNOWN'){return @{state='PATH_UNKNOWN';pathClass=$scope;extension=$null;basename=$null;sha256=$null}}
 try {
  $full=[IO.Path]::GetFullPath($value)
  $root=if($scope -eq 'DATA'){'e:\zgmini\data\pc-writer'} elseif($scope -eq 'PROJECT'){'e:\zgmini\projects\zgmini-earnings-history-pc-release'} elseif($scope -eq 'RUNTIME'){'e:\zgmini\runtime'} else {[IO.Path]::GetFullPath($env:SystemRoot)}
  $prefix=$root.TrimEnd('\')+'\'
  if(-not $full.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase)){
   return @{state='OUTSIDE_ROOT';pathClass='OUTSIDE';extension=$null;basename=$null;sha256=$null}
  }
  $cursor=$full
  while($cursor){
   $node=Get-Item -LiteralPath $cursor -Force -ErrorAction Stop
   if(($node.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){
    return @{state='REPARSE_POINT';pathClass=$scope;extension=$node.Extension.ToLowerInvariant();basename=$node.Name;sha256=$null}
   }
   if($cursor.Equals($root,[StringComparison]::OrdinalIgnoreCase)){break}
   $cursor=[IO.Path]::GetDirectoryName($cursor)
  }
  $item=Get-Item -LiteralPath $full -Force -ErrorAction Stop
  if($item.PSIsContainer){throw 'NOT_FILE'}
  if($item.Length -lt 1 -or $item.Length -gt 1048576){
   return @{state='SIZE_LIMIT';pathClass=$scope;extension=$item.Extension.ToLowerInvariant();basename=$item.Name;sha256=$null}
  }
  $beforeLength=[int64]$item.Length
  $beforeTicks=$item.LastWriteTimeUtc.Ticks
  $bytes=[IO.File]::ReadAllBytes($full)
  $hash1=([BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-','').ToLowerInvariant()
  $after=Get-Item -LiteralPath $full -Force -ErrorAction Stop
  $bytes2=[IO.File]::ReadAllBytes($full)
  $hash2=([BitConverter]::ToString($sha.ComputeHash($bytes2))).Replace('-','').ToLowerInvariant()
  if($bytes.Length -ne $beforeLength -or $after.Length -ne $beforeLength -or
     $after.LastWriteTimeUtc.Ticks -ne $beforeTicks -or $hash1 -ne $hash2){
   return @{state='CHANGED_DURING_READ';pathClass=$scope;extension=$item.Extension.ToLowerInvariant();basename=$item.Name;sha256=$null}
  }
  return @{state='READ';pathClass=$scope;extension=$item.Extension.ToLowerInvariant();basename=$item.Name;sha256=$hash1}
 } catch {
  return @{state='UNREADABLE';pathClass=$scope;extension=$null;basename=$null;sha256=$null}
 }
}
function AddOneHop([string]$value,$proof) {
 if($proof.state -ne 'READ' -or $proof.extension -notin @('.vbs','.cmd','.bat')){return $proof}
 try {
  $before=FileProof $value
  if($before.state -ne 'READ' -or $before.sha256 -ne $proof.sha256){
   $proof.nextEntryState='CHANGED_DURING_READ'
   return $proof
  }
  $text=[IO.File]::ReadAllText([IO.Path]::GetFullPath($value))
  $after=FileProof $value
  if($after.state -ne 'READ' -or $after.sha256 -ne $proof.sha256){
   $proof.nextEntryState='CHANGED_DURING_READ'
   return $proof
  }
  $scriptMatches=[regex]::Matches($text,'(?i)(?<p>(?:[A-Z]:\\|\\\\)[^"\r\n]+?\.(?:mjs|cjs|js|vbs|cmd|bat|ps1))')
  $candidates=@($scriptMatches|ForEach-Object{$_.Groups['p'].Value}|Select-Object -Unique)
  if($candidates.Count -eq 0){$proof.nextEntryState='NOT_FOUND';return $proof}
  if($candidates.Count -ne 1){$proof.nextEntryState='AMBIGUOUS';return $proof}
  $entry=FileProof $candidates[0]
  $proof.nextEntryState=$entry.state
  $proof.nextEntryPathClass=$entry.pathClass
  $proof.nextEntryExtension=$entry.extension
  $proof.nextEntryBasename=$entry.basename
  $proof.nextEntrySha256=$entry.sha256
  return $proof
 } catch {
  $proof.nextEntryState='UNREADABLE'
  return $proof
 }
}

$rows=@()
foreach($name in $names){
 try {
  $task=Get-ScheduledTask -TaskName $name -ErrorAction Stop
  $xml=Export-ScheduledTask -TaskName $name -ErrorAction Stop
  $actions=@($task.Actions)
  $kind='UNKNOWN';$actionHash=$null
  $source=@{state='NOT_FOUND';pathClass='UNKNOWN';extension=$null;basename=$null;sha256=$null}
  if($actions.Count -eq 1){
   $execute=[string]$actions[0].Execute
   $argumentsText=[string]$actions[0].Arguments
   $actionHash=Hash ($execute+[char]10+$argumentsText)
   $leaf=[IO.Path]::GetFileName($execute).ToLowerInvariant()
   if($leaf -eq 'node.exe'){$kind='NODE'}
   elseif($leaf -eq 'cmd.exe'){$kind='CMD'}
   elseif($leaf -in @('wscript.exe','cscript.exe')){$kind='WSCRIPT'}
   elseif($leaf -in @('powershell.exe','pwsh.exe')){$kind='POWERSHELL'}
   elseif($leaf -match '\.(cmd|bat)$'){$kind='BAT'}
   else{$kind='OTHER'}
   $matches=[regex]::Matches($argumentsText,'(?i)"(?<p>(?:[A-Z]:\\|\\\\)[^"]+\.(?:mjs|cjs|js|vbs|cmd|bat|ps1))"')
   $candidates=@($matches|ForEach-Object{$_.Groups['p'].Value}|Select-Object -Unique)
   if($candidates.Count -eq 1){$source=FileProof $candidates[0]
    $source=AddOneHop $candidates[0] $source}
   elseif($candidates.Count -gt 1){$source=@{state='AMBIGUOUS';pathClass='UNKNOWN';extension=$null;basename=$null;sha256=$null}}
   else{$source=@{state='NOT_FOUND';pathClass='UNKNOWN';extension=$null;basename=$null;sha256=$null}}
  }
  $info=Get-ScheduledTaskInfo -TaskName $name -ErrorAction Stop
  $intervals=@();$intervalStatus='NONE'
  try {
   [xml]$taskXml=$xml
   $intervalNodes=$taskXml.SelectNodes("//*[local-name()='Repetition']/*[local-name()='Interval']")
   if($intervalNodes.Count -gt 0){
    $intervalStatus='READ'
    foreach($intervalNode in $intervalNodes){
     try {$intervals+=([int64]([System.Xml.XmlConvert]::ToTimeSpan([string]$intervalNode.InnerText)).TotalSeconds)}
     catch {$intervalStatus='UNVERIFIED'}
    }
   }
  } catch {$intervalStatus='UNVERIFIED'}
  $last=$null;$next=$null
  if($info.LastRunTime -and $info.LastRunTime -gt [datetime]::MinValue){$last=$info.LastRunTime.ToUniversalTime().ToString('o')}
  if($info.NextRunTime -and $info.NextRunTime -gt [datetime]::MinValue){$next=$info.NextRunTime.ToUniversalTime().ToString('o')}
  $rows+=@{
   name=$name;state=[string]$task.State;enabled=[bool]$task.Settings.Enabled
   triggerCount=@($task.Triggers).Count;repetitionIntervalsSeconds=@($intervals)
   repetitionIntervalsStatus=$intervalStatus;actionCount=$actions.Count;actionKind=$kind
   xmlSha256=Hash ([string]$xml);actionSha256=$actionHash;sourceFingerprint=$source
   lastRunUtc=$last;nextRunUtc=$next;lastTaskResult=[int]$info.LastTaskResult
  }
 } catch {
  $rows+=@{
   name=$name;state='Unknown';enabled=$null;triggerCount=0
   repetitionIntervalsSeconds=@();repetitionIntervalsStatus='UNVERIFIED'
   actionCount=0;actionKind='UNKNOWN';xmlSha256=$null;actionSha256=$null
   sourceFingerprint=@{state='UNREADABLE';pathClass='UNKNOWN';extension=$null;basename=$null;sha256=$null}
   lastRunUtc=$null;nextRunUtc=$null;lastTaskResult=$null
  }
 }
}
[ordered]@{
 schema='ZGMINI_ACTIVE_TASK_ACTION_FINGERPRINTS_READONLY_V1'
 observedAtUtc=(Get-Date).ToUniversalTime().ToString('o')
 tasks=@($rows);taskCount=$rows.Count
 operationalWrites=0;providerCalls=0;d1Writes=0;sqliteOpened=$false;taskChanges=0
}|ConvertTo-Json -Compress -Depth 6
`;

const STATES=new Set(['Ready','Running','Disabled','Queued','Unknown']);
const KINDS=new Set(['NODE','CMD','BAT','WSCRIPT','POWERSHELL','OTHER','UNKNOWN']);
const FILE_STATES=new Set(['READ','OUTSIDE_ROOT','PATH_UNKNOWN','NOT_FOUND','AMBIGUOUS','MISSING','NOT_FILE','SIZE_LIMIT','REPARSE_POINT','CHANGED_DURING_READ','UNREADABLE']);
const SHA=/^[a-f0-9]{64}$/;
const safeSha=x=>typeof x==='string'&&SHA.test(x)?x:null;

export function sanitizeActiveTaskActionFingerprints(raw){
 if(raw?.schema!=='ZGMINI_ACTIVE_TASK_ACTION_FINGERPRINTS_READONLY_V1'||typeof raw.observedAtUtc!=='string'||!Number.isFinite(Date.parse(raw.observedAtUtc))||
  !Array.isArray(raw.tasks)||raw.tasks.length!==8||raw.taskCount!==8)return null;
 const rows=raw.tasks.map((r,i)=>{
  if(r?.name!==ACTIVE_TASK_NAMES[i]||!STATES.has(r.state)||!(typeof r.enabled==='boolean'||r.enabled===null)||
   !KINDS.has(r.actionKind)||!Number.isSafeInteger(r.triggerCount)||r.triggerCount<0||r.triggerCount>64||
   !Array.isArray(r.repetitionIntervalsSeconds)||r.repetitionIntervalsSeconds.length>64||!['READ','NONE','UNVERIFIED'].includes(r.repetitionIntervalsStatus)||
   r.repetitionIntervalsSeconds.some(v=>!Number.isSafeInteger(v)||v<0||v>31536000)||
   !Number.isSafeInteger(r.actionCount)||r.actionCount<0||r.actionCount>16||
   !(r.xmlSha256===null||SHA.test(r.xmlSha256))||!(r.actionSha256===null||SHA.test(r.actionSha256))||
   !(r.lastTaskResult===null||Number.isSafeInteger(r.lastTaskResult)))return null;
  const f=r.sourceFingerprint;
  if(!f||!FILE_STATES.has(f.state)||!['DATA','PROJECT','RUNTIME','SYSTEM','OUTSIDE','UNKNOWN'].includes(f.pathClass)||
   !(f.extension===null||(typeof f.extension==='string'&&/^\.[a-z0-9]{1,12}$/.test(f.extension)))||
   !(f.basename===null||(typeof f.basename==='string'&&/^[A-Za-z0-9_. -]{1,120}$/.test(f.basename)))||
   !(f.sha256===null||SHA.test(f.sha256))||
   (Object.hasOwn(f,'nextEntryState')&&!FILE_STATES.has(f.nextEntryState))||
   (Object.hasOwn(f,'nextEntryPathClass')&&!['DATA','PROJECT','RUNTIME','SYSTEM','OUTSIDE','UNKNOWN'].includes(f.nextEntryPathClass))||
   (Object.hasOwn(f,'nextEntryExtension')&&!(f.nextEntryExtension===null||['.mjs','.cjs','.js','.vbs','.cmd','.bat','.ps1'].includes(f.nextEntryExtension)))||
   (Object.hasOwn(f,'nextEntryBasename')&&!(f.nextEntryBasename===null||(typeof f.nextEntryBasename==='string'&&/^[A-Za-z0-9_. -]{1,120}$/.test(f.nextEntryBasename))))||
   (Object.hasOwn(f,'nextEntrySha256')&&!(f.nextEntrySha256===null||safeSha(f.nextEntrySha256))))return null;
  const time=v=>v===null||(typeof v==='string'&&Number.isFinite(Date.parse(v)));
  if(!time(r.lastRunUtc)||!time(r.nextRunUtc))return null;
  return {name:r.name,state:r.state,enabled:r.enabled,triggerCount:r.triggerCount,
   repetitionIntervalsSeconds:r.repetitionIntervalsSeconds,repetitionIntervalsStatus:r.repetitionIntervalsStatus,actionCount:r.actionCount,
   actionKind:r.actionKind,xmlSha256:safeSha(r.xmlSha256),actionSha256:safeSha(r.actionSha256),
   sourceFingerprint:{state:f.state,pathClass:f.pathClass,extension:f.extension,basename:f.basename,sha256:f.state==='READ'&&['DATA','PROJECT','RUNTIME','SYSTEM'].includes(f.pathClass)?safeSha(f.sha256):null,
    ...(f.nextEntryState?{nextEntryState:f.nextEntryState,nextEntryPathClass:f.nextEntryPathClass??null,nextEntryExtension:f.nextEntryExtension??null,nextEntryBasename:f.nextEntryState==='READ'?f.nextEntryBasename??null:null,nextEntrySha256:f.nextEntryState==='READ'&&['DATA','PROJECT','RUNTIME','SYSTEM'].includes(f.nextEntryPathClass)?safeSha(f.nextEntrySha256):null}:{})},
   lastRunUtc:r.lastRunUtc,nextRunUtc:r.nextRunUtc,lastTaskResult:r.lastTaskResult};
 });
 if(rows.some(x=>!x))return null;
 return {schema:raw.schema,observedAtUtc:raw.observedAtUtc,tasks:rows,taskCount:8,
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,taskChanges:0};
}

export async function inspectActiveTaskActionFingerprintsReadonly(options={}){
 const {platform=process.platform,systemRoot=process.env.SystemRoot,spawnImpl=spawnSync,timeoutMs=45000,maxOutputBytes=65536,env=process.env}=options;
 if(platform!=='win32'||typeof systemRoot!=='string'||!path.win32.isAbsolute(systemRoot))
  return {status:'STATE_UNKNOWN',code:'POWERSHELL_NOT_AVAILABLE',taskFingerprints:null,
   operationalWrites:0,providerCalls:0,d1Writes:0,taskChanges:0};
 const executable=path.win32.join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const encoded=Buffer.from(PS,'utf16le').toString('base64');
 let proc;
 try{proc=spawnImpl(executable,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',encoded],
  {encoding:'utf8',windowsHide:true,shell:false,timeout:timeoutMs,maxBuffer:maxOutputBytes,env:{...env}});}
 catch{return {status:'STATE_UNKNOWN',code:'POWERSHELL_SPAWN_FAILED',taskFingerprints:null,
  operationalWrites:0,providerCalls:0,d1Writes:0,taskChanges:0};}
 if(proc?.error||proc?.status!==0||proc?.signal||typeof proc?.stdout!=='string')
  return {status:'STATE_UNKNOWN',code:proc?.error?.code==='ETIMEDOUT'?'POWERSHELL_TIMEOUT':'POWERSHELL_QUERY_FAILED',
   taskFingerprints:null,operationalWrites:0,providerCalls:0,d1Writes:0,taskChanges:0};
 const stdout=proc.stdout;
 let raw;
 try{raw=JSON.parse(stdout.replace(/^\\uFEFF/,'').trim());}catch{
  return {status:'STATE_UNKNOWN',code:'TASK_ACTION_FINGERPRINT_JSON_INVALID',taskFingerprints:null,
   operationalWrites:0,providerCalls:0,d1Writes:0,taskChanges:0};
 }
 const safe=sanitizeActiveTaskActionFingerprints(raw);
 if(!safe)return {status:'STATE_UNKNOWN',code:'TASK_ACTION_FINGERPRINT_SHAPE_INVALID',taskFingerprints:null,
  operationalWrites:0,providerCalls:0,d1Writes:0,taskChanges:0};
 const complete=safe.tasks.every(x=>x.state!=='Unknown'&&x.enabled!==null&&x.actionCount===1&&x.repetitionIntervalsStatus!=='UNVERIFIED'&&x.xmlSha256&&x.actionSha256&&x.sourceFingerprint.state==='READ'&&['DATA','PROJECT','RUNTIME','SYSTEM'].includes(x.sourceFingerprint.pathClass)&&x.sourceFingerprint.sha256&&(!['.vbs','.cmd','.bat'].includes(x.sourceFingerprint.extension)||(x.sourceFingerprint.nextEntryState==='READ'&&x.sourceFingerprint.nextEntrySha256)));
 return {status:complete?'PASS':'PARTIAL',
  code:complete?'ACTIVE_TASK_ACTIONS_FINGERPRINTED':'ACTIVE_TASK_ACTIONS_PARTIAL',
  taskFingerprints:safe.tasks,observedAtUtc:safe.observedAtUtc,taskCount:8,
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,taskChanges:0};
}
