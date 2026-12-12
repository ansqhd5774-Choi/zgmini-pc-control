#Requires -Version 5.1
# #6876 read-only preinstall ACL/principal audit. Never creates or changes files.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$HomePath='E:\ZGmini\data\pc-writer'
$ReceiptRoot=Join-Path $HomePath 'archive-invocation-6876'
$LastRun=Join-Path $HomePath 'local-core-release-last-run.json'
$TaskName='ZGMINI-PC-Local-Core'
$SystemSid='S-1-5-18'
$RightsMask=[int](
 [Security.AccessControl.FileSystemRights]::Write -bor
 [Security.AccessControl.FileSystemRights]::Delete -bor
 [Security.AccessControl.FileSystemRights]::DeleteSubdirectoriesAndFiles -bor
 [Security.AccessControl.FileSystemRights]::ChangePermissions -bor
 [Security.AccessControl.FileSystemRights]::TakeOwnership
)
function Resolve-Sid([string]$name){
 if([string]::IsNullOrWhiteSpace($name)){return $null}
 try{
  if($name -match '^S-1-'){return $name}
  return ([Security.Principal.NTAccount]::new($name)).Translate([Security.Principal.SecurityIdentifier]).Value
 }catch{return $null}
}
function Inspect-Acl([string]$path,[string]$taskSid){
 if(!(Test-Path -LiteralPath $path)){return [ordered]@{path=$path;exists=$false}}
 $item=Get-Item -LiteralPath $path -Force
 $isDir=$item.PSIsContainer
 $reparse=($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0
 $real=$null
 try{$real=[IO.Path]::GetFullPath((Resolve-Path -LiteralPath $path).Path)}catch{}
 $acl=Get-Acl -LiteralPath $path
 $ownerSid=Resolve-Sid $acl.Owner
 $aces=@()
 foreach($ace in $acl.Access){
  $sid=Resolve-Sid $ace.IdentityReference.Value
  $mask=[int]$ace.FileSystemRights
  $write=($ace.AccessControlType -eq 'Allow' -and (($mask -band $RightsMask)-ne 0))
  $aces+=,[ordered]@{
   sid=$sid
   rights=[string]$ace.FileSystemRights
   type=[string]$ace.AccessControlType
   inherited=[bool]$ace.IsInherited
   hasWriteCapability=$write
   allowedByCurrentCandidate=(!$write -or $sid -in @($taskSid,$SystemSid))
  }
 }
 $unexpected=@($aces|Where-Object{$_.hasWriteCapability -and !$_.allowedByCurrentCandidate})
 return [ordered]@{
  path=$path;exists=$true;kind=$(if($isDir){'DIRECTORY'}else{'FILE'})
  reparsePoint=$reparse;resolvedPath=$real;owner=$acl.Owner;ownerSid=$ownerSid
  ownerAllowed=($ownerSid -in @($taskSid,$SystemSid))
  rulesProtected=[bool]$acl.AreAccessRulesProtected
  aceCount=$aces.Count;unexpectedWriteAceCount=$unexpected.Count
  candidateCompatible=(!$reparse -and $ownerSid -in @($taskSid,$SystemSid) -and $unexpected.Count -eq 0)
  aces=$aces
 }
}
$task=Get-ScheduledTask -TaskName $TaskName
$service=Get-CimInstance Win32_Service -Filter "Name='Schedule'"
$userId=[string]$task.Principal.UserId
$groupId=[string]$task.Principal.GroupId
$principal=if($userId){$userId}else{$groupId}
$taskSid=Resolve-Sid $principal
$root=Inspect-Acl $HomePath $taskSid
$receipt=Inspect-Acl $ReceiptRoot $taskSid
$last=Inspect-Acl $LastRun $taskSid
$active=@(Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='wscript.exe'"|Where-Object{
 $_.CommandLine -and ($_.CommandLine -match 'core-release-entry\.mjs|run-local-core\.vbs|archive-run\.mjs')
})
[ordered]@{
 issue=6876;stage='R19-DIR-PREINSTALL-READONLY'
 checkedAt=[DateTimeOffset]::Now.ToString('o')
 taskName=$TaskName;taskState=[string]$task.State
 taskPrincipal=$principal;taskPrincipalSid=$taskSid
 taskLogonType=[string]$task.Principal.LogonType;taskRunLevel=[string]$task.Principal.RunLevel
 scheduleServicePid=[int]$service.ProcessId
 parentDirectory=$root;receiptDirectory=$receipt;fixedRunReceipt=$last
 relatedProcessCount=$active.Count
 relatedProcesses=@($active|ForEach-Object{[ordered]@{
  pid=[int]$_.ProcessId;parentPid=[int]$_.ParentProcessId
  createdAt=$_.CreationDate.ToUniversalTime().ToString('o')
  executable=$_.Name
 }})
 writes=0;taskStarts=0;databaseWrites=0;providerCalls=0
} | ConvertTo-Json -Depth 10
