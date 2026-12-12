#Requires -Version 5.1
# #6876 read-only correlation of one natural Task run. Never starts or changes Task.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$H='E:\ZGmini\data\pc-writer'
$TaskName='ZGMINI-PC-Local-Core'
function Get-Optional($object,[string]$name){$property=$object.PSObject.Properties[$name];if($null -eq $property){return $null};return $property.Value}
function Read-JsonSummary([string]$name,[string[]]$fields){
 $p=Join-Path $H $name
 if(!(Test-Path -LiteralPath $p -PathType Leaf)){return [ordered]@{file=$name;exists=$false}}
 $item=Get-Item -LiteralPath $p
 $o=Get-Content -LiteralPath $p -Raw|ConvertFrom-Json
 $v=[ordered]@{file=$name;exists=$true;lastWriteTime=$item.LastWriteTime.ToString('o');bytes=$item.Length}
 foreach($f in $fields){$v[$f]=Get-Optional $o $f}
 $execution=Get-Optional $o 'coreReleaseExecution'
 if($execution){$release=Get-Optional $execution 'coreRelease';$v.coreReleaseExecution=[ordered]@{runId=(Get-Optional $execution 'runId');coreSource=(Get-Optional $release 'source');requestId=(Get-Optional $release 'requestId');exitCode=(Get-Optional $execution 'exitCode')}}
 $lineage=Get-Optional $o 'coreResultLineage'
 if($lineage){$v.lineageStatus=Get-Optional $lineage 'status';$v.lineageCycle=Get-Optional $lineage 'coreCycleId'}
 return $v
}
$task=Get-ScheduledTask -TaskName $TaskName
$info=Get-ScheduledTaskInfo -TaskName $TaskName
$lastAt=$info.LastRunTime
$events=@()
$eventError=$null
try{
 $raw=Get-WinEvent -FilterHashtable @{
  LogName='Microsoft-Windows-TaskScheduler/Operational'
  StartTime=$lastAt.AddMinutes(-2)
  EndTime=$lastAt.AddMinutes(10)
 } -ErrorAction Stop
 $events=@($raw|Where-Object{
  $_.Message -match [regex]::Escape($TaskName) -or
  $_.Message -match 'run-original-then-archive\.vbs|run-local-core\.vbs|core-release-entry\.mjs'
 }|Select-Object -First 30|ForEach-Object{[ordered]@{
  at=$_.TimeCreated.ToString('o');id=$_.Id;level=$_.LevelDisplayName;message=$_.Message
 }})
}catch{$eventError=$_.Exception.Message}
$collectionPath=Join-Path $H 'collection-events.jsonl'
$collection=@()
$malformed=0
if(Test-Path -LiteralPath $collectionPath){
 $tail=@(Get-Content -LiteralPath $collectionPath -Tail 300)
 foreach($line in $tail){
  if(!$line.Trim()){continue}
  try{
   $x=$line|ConvertFrom-Json
   $eventAt=Get-Optional $x 'at'
    if($eventAt -and [DateTime]::Parse($eventAt) -ge $lastAt.AddMinutes(-2)){
    $collection+=,[ordered]@{
     at=$x.at;job=$x.job;status=$x.status;phase=$x.phase
     reason=$x.reason;sourceStatus=$x.sourceStatus;sourceDiagnostic=$x.sourceDiagnostic
     failureDiagnostic=$x.failureDiagnostic;coreCycleId=$x.coreCycleId
    }
   }
  }catch{$malformed++}
 }
}
$r38Dir=Join-Path $H 'earnings-risk-provisional-r23'
$r38=@()
if(Test-Path -LiteralPath $r38Dir){
 foreach($f in @(Get-ChildItem -LiteralPath $r38Dir -File -Filter '*R38*.json'|Sort-Object LastWriteTime -Descending|Select-Object -First 8)){
  try{
   $x=Get-Content -LiteralPath $f.FullName -Raw|ConvertFrom-Json
   $r38+=,[ordered]@{file=$f.Name;lastWriteTime=$f.LastWriteTime.ToString('o');task=(Get-Optional $x 'task');status=(Get-Optional $x 'status');phase=(Get-Optional $x 'phase');at=(Get-Optional $x 'at');startedAt=(Get-Optional $x 'startedAt');finishedAt=(Get-Optional $x 'finishedAt');reason=(Get-Optional $x 'reason');errors=(Get-Optional $x 'errors');exitCode=(Get-Optional $x 'exitCode')}
  }catch{$r38+=,[ordered]@{file=$f.Name;parse='FAILED'}}
 }
}
[ordered]@{
 issue=6876
 stage='R19-LAST-RUN-CORRELATION'
 checkedAt=[DateTimeOffset]::Now.ToString('o')
 taskName=$TaskName;taskState=[string]$task.State
 lastRunTime=$lastAt.ToString('o');lastTaskResult=[int]$info.LastTaskResult
 lastTaskResultHex=('0x{0:X8}' -f [uint32]$info.LastTaskResult)
 nextRunTime=$info.NextRunTime.ToString('o')
 taskActions=@($task.Actions|ForEach-Object{[ordered]@{execute=$_.Execute;arguments=$_.Arguments;workingDirectory=$_.WorkingDirectory}})
 coreLastRun=(Read-JsonSummary 'local-core-release-last-run.json' @('at','source','runId','status','exitCode','code'))
 coreCompleted=(Read-JsonSummary 'local-core-completed-last-run.json' @('at','coreCheckoutSourceSha','status','collectionStatus','publicationExit','coreCycleId'))
 archiveLastRun=(Read-JsonSummary 'archive-sidecar-r7/last-run.json' @('at','status','reason','approvedSha','exitCode','code'))
 r38Reports=$r38
 taskSchedulerEvents=$events;taskSchedulerEventError=$eventError
 recentCollectionEvents=$collection;malformedTailLines=$malformed
 writes=0;taskStarts=0;databaseWrites=0;providerCalls=0
}|ConvertTo-Json -Depth 10
