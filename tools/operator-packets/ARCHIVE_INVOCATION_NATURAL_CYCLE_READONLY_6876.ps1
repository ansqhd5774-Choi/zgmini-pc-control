#Requires -Version 5.1
# #6876 read-only natural-cycle readiness. Never starts, stops or changes Task.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$TaskName='ZGMINI-PC-Local-Core'
$H='E:\ZGmini\data\pc-writer'
$Receipt=Join-Path $H 'archive-invocation-6876'
$ExpectedSid='S-1-5-21-1827498423-240436441-3347350340-1001'
$ExpectedSddl='a3b163bd5ab74f0728f3ff871171f531f1d0f4de9e231c130ee8c1fc81f4fade'
function Resolve-Sid($name){
 try{if([string]$name -match '^S-1-'){return [string]$name};return ([Security.Principal.NTAccount]::new([string]$name)).Translate([Security.Principal.SecurityIdentifier]).Value}catch{return $null}
}
$task=Get-ScheduledTask -TaskName $TaskName
$info=Get-ScheduledTaskInfo -TaskName $TaskName
$service=Get-CimInstance Win32_Service -Filter "Name='Schedule'"
$principal=if($task.Principal.UserId){[string]$task.Principal.UserId}else{[string]$task.Principal.GroupId}
$sid=Resolve-Sid $principal
$dir=Get-Item -LiteralPath $Receipt -Force
if(!$dir.PSIsContainer -or (($dir.Attributes -band [IO.FileAttributes]::ReparsePoint)-ne 0)){throw 'RECEIPT_DIRECTORY_UNSAFE'}
$acl=Get-Acl -LiteralPath $Receipt
$sha=[Security.Cryptography.SHA256]::Create()
try{$sddl=[BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($acl.Sddl))).Replace('-','').ToLowerInvariant()}finally{$sha.Dispose()}
$entries=@(Get-ChildItem -LiteralPath $Receipt -Force|ForEach-Object{
 [ordered]@{name=$_.Name;length=$_.Length;directory=$_.PSIsContainer;reparse=(($_.Attributes -band [IO.FileAttributes]::ReparsePoint)-ne 0)}
})
$rows=@(Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='wscript.exe'"|Where-Object{
 $_.CommandLine -and ($_.CommandLine -match 'core-release-entry\.mjs|run-local-core\.vbs|archive-run\.mjs')
})
[ordered]@{
 issue=6876
 stage='R19-NATURAL-CYCLE-READINESS'
 checkedAt=[DateTimeOffset]::Now.ToString('o')
 taskName=$TaskName;taskState=[string]$task.State
 lastRunTime=$info.LastRunTime;lastTaskResult=$info.LastTaskResult
 nextRunTime=$info.NextRunTime
 principal=$principal;principalSid=$sid;principalMatches=($sid -ceq $ExpectedSid)
 logonType=[string]$task.Principal.LogonType;runLevel=[string]$task.Principal.RunLevel
 actions=@($task.Actions|ForEach-Object{[ordered]@{execute=$_.Execute;arguments=$_.Arguments;workingDirectory=$_.WorkingDirectory}})
 triggers=@($task.Triggers|ForEach-Object{[ordered]@{enabled=$_.Enabled;startBoundary=$_.StartBoundary;type=$_.CimClass.CimClassName}})
 scheduleServicePid=[int]$service.ProcessId;scheduleServiceState=[string]$service.State
 receiptDirectory=$Receipt;receiptOwner=$acl.Owner;receiptSddlSha256=$sddl
 receiptSddlMatchesProvisioned=($sddl -ceq $ExpectedSddl)
 receiptEntryCount=$entries.Count;receiptEntries=$entries
 relatedProcessCount=$rows.Count
 commandLinesRedacted=$true
 relatedProcesses=@($rows|ForEach-Object{$line=[string]$_.CommandLine;$bytes=[Text.Encoding]::UTF8.GetBytes($line);$hash=[Security.Cryptography.SHA256]::Create();try{$lineHash=[BitConverter]::ToString($hash.ComputeHash($bytes)).Replace('-','').ToLowerInvariant()}finally{$hash.Dispose()};[ordered]@{pid=[int]$_.ProcessId;parentPid=[int]$_.ParentProcessId;createdAt=$_.CreationDate.ToUniversalTime().ToString('o');name=$_.Name;commandLineSha256=$lineHash;hasCoreEntry=($line -match 'core-release-entry\\.mjs');hasLeafVbs=($line -match 'run-local-core\\.vbs');hasArchiveRunner=($line -match 'archive-run\\.mjs')}})
 writes=0;taskStarts=0;databaseWrites=0;providerCalls=0
}|ConvertTo-Json -Depth 8
