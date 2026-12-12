#Requires -Version 5.1
# #6876 one-directory provisioner. Explicit execution only.
# It never changes the parent ACL, Task definition, Core files, DB, or schedules.
[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)]
 [ValidatePattern('^S-1-[0-9-]+$')]
 [string]$ExpectedTaskSid
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$HomePath='E:\ZGmini\data\pc-writer'
$ReceiptPath=Join-Path $HomePath 'archive-invocation-6876'
$LastRun=Join-Path $HomePath 'local-core-release-last-run.json'
$TaskName='ZGMINI-PC-Local-Core'
$SystemSid='S-1-5-18'
$FullControl=[int][Security.AccessControl.FileSystemRights]::FullControl
function Stop-S([string]$code){throw $code}
function Resolve-Sid([string]$name){
 if([string]::IsNullOrWhiteSpace($name)){return $null}
 try{
  if($name -match '^S-1-'){return $name}
  return ([Security.Principal.NTAccount]::new($name)).Translate([Security.Principal.SecurityIdentifier]).Value
 }catch{return $null}
}
function Get-SafeIdentity([string]$path){
 $item=Get-Item -LiteralPath $path -Force
 if(($item.Attributes -band [IO.FileAttributes]::ReparsePoint)-ne 0){Stop-S 'REPARSE_POINT_STOP'}
 $full=[IO.Path]::GetFullPath($path)
 $resolved=[IO.Path]::GetFullPath((Resolve-Path -LiteralPath $path).Path)
 if($resolved -ine $full){Stop-S 'REALPATH_DRIFT_STOP'}
 $acl=Get-Acl -LiteralPath $path
 $sha=[Security.Cryptography.SHA256]::Create()
 try{$sddlHash=[BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($acl.Sddl))).Replace('-','').ToLowerInvariant()}finally{$sha.Dispose()}
 $ownerSid=Resolve-Sid $acl.Owner
 if($ownerSid -cne $ExpectedTaskSid){Stop-S 'OWNER_SID_MISMATCH'}
 if($acl.AreAccessRulesProtected){Stop-S 'ACL_INHERITANCE_CHANGED'}
 $rules=@($acl.Access)
 if($rules.Count -ne 2){Stop-S 'ACL_ACE_COUNT_MISMATCH'}
 $actual=@()
 foreach($rule in $rules){
  $sid=Resolve-Sid $rule.IdentityReference.Value
  if($rule.AccessControlType -ne [Security.AccessControl.AccessControlType]::Allow){Stop-S 'ACL_DENY_RULE_PRESENT'}
  if([int]$rule.FileSystemRights -ne $FullControl){Stop-S 'ACL_RIGHTS_MISMATCH'}
  if(!$rule.IsInherited){Stop-S 'ACL_NOT_INHERITED'}
  if($sid -notin @($ExpectedTaskSid,$SystemSid)){Stop-S 'ACL_UNEXPECTED_WRITER'}
  $actual+=,$sid
 }
 if(@($actual|Sort-Object -Unique).Count -ne 2){Stop-S 'ACL_IDENTITY_DUPLICATE'}
 if(@($actual|Where-Object{$_ -eq $ExpectedTaskSid}).Count -ne 1 -or
    @($actual|Where-Object{$_ -eq $SystemSid}).Count -ne 1){Stop-S 'ACL_IDENTITY_SET_MISMATCH'}
 return [ordered]@{path=$full;ownerSid=$ownerSid;rulesProtected=$false;aceCount=2;writeSids=@($actual|Sort-Object);sddlSha256=$sddlHash}
}
function Verify-ParentAndReceipt(){
 if(!(Test-Path -LiteralPath $HomePath -PathType Container)){Stop-S 'PARENT_MISSING'}
 $parent=Get-SafeIdentity $HomePath
 if(!(Test-Path -LiteralPath $LastRun -PathType Leaf)){Stop-S 'CORE_RECEIPT_MISSING'}
 $fixed=Get-SafeIdentity $LastRun
 $task=Get-ScheduledTask -TaskName $TaskName
 if([string]$task.State -ne 'Ready'){Stop-S 'TASK_NOT_READY'}
 $principal=if($task.Principal.UserId){[string]$task.Principal.UserId}else{[string]$task.Principal.GroupId}
 if((Resolve-Sid $principal) -cne $ExpectedTaskSid){Stop-S 'TASK_PRINCIPAL_DRIFT'}
 if([string]$task.Principal.LogonType -ne 'Interactive'){Stop-S 'TASK_LOGON_TYPE_DRIFT'}
 if([string]$task.Principal.RunLevel -ne 'Limited'){Stop-S 'TASK_RUN_LEVEL_DRIFT'}
 $service=Get-CimInstance Win32_Service -Filter "Name='Schedule'"
 if(!$service -or [string]$service.State -ne 'Running' -or [int]$service.ProcessId -le 0){Stop-S 'SCHEDULE_SERVICE_UNAVAILABLE'}
 $active=@(Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='wscript.exe'"|Where-Object{
  $_.CommandLine -and ($_.CommandLine -match 'core-release-entry\.mjs|run-local-core\.vbs|archive-run\.mjs')
 })
 if($active.Count -ne 0){Stop-S 'RELATED_PROCESS_ACTIVE'}
 return [ordered]@{parent=$parent;fixedReceipt=$fixed;taskPrincipal=$principal;taskSid=$ExpectedTaskSid;taskState=[string]$task.State;logonType=[string]$task.Principal.LogonType;runLevel=[string]$task.Principal.RunLevel;schedulePid=[int]$service.ProcessId;relatedProcessCount=0}
}
if($ExpectedTaskSid -eq $SystemSid){Stop-S 'TASK_SID_CANNOT_BE_SYSTEM'}
$currentSid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
if($currentSid -cne $ExpectedTaskSid){Stop-S 'CURRENT_USER_MUST_MATCH_TASK_PRINCIPAL'}
$before=Verify-ParentAndReceipt
# Create the fixed path only. This is the sole intended persistent write.
[void][IO.Directory]::CreateDirectory($ReceiptPath)
# Do not auto-delete on post-create uncertainty: a naturally scheduled Core
# may begin using the path immediately after creation. Preserve and report.
$after=Get-SafeIdentity $ReceiptPath
$parentAfter=Get-SafeIdentity $HomePath
$fixedAfter=Get-SafeIdentity $LastRun
if($before.parent.sddlSha256 -cne $parentAfter.sddlSha256){Stop-S 'PARENT_ACL_CHANGED_DURING_PROVISION'}
if($before.fixedReceipt.sddlSha256 -cne $fixedAfter.sddlSha256){Stop-S 'FIXED_RECEIPT_ACL_CHANGED_DURING_PROVISION'}
$taskNow=Get-ScheduledTask -TaskName $TaskName
$serviceNow=Get-CimInstance Win32_Service -Filter "Name='Schedule'"
[ordered]@{
 issue=6876
 stage='R19-RECEIPT-DIRECTORY-PROVISIONED'
 status='PASS'
 at=[DateTimeOffset]::Now.ToString('o')
 directory=$after
 taskPrincipal=$before.taskPrincipal
 taskSid=$before.taskSid
 taskStateAfter=[string]$taskNow.State
 schedulePidAfter=[int]$serviceNow.ProcessId
 parentAclUnchanged=($before.parent.sddlSha256 -ceq $parentAfter.sddlSha256)
 fixedReceiptAclUnchanged=($before.fixedReceipt.sddlSha256 -ceq $fixedAfter.sddlSha256)
 createdOneDirectory=$true
 parentAclChanged=$false
 existingFilesChanged=0
 taskDefinitionChanged=$false
 operationalWrites=1
 databaseWrites=0
 providerCalls=0
 taskStarts=0
}|ConvertTo-Json -Depth 6
}catch{
 # Remove only the exact directory created by this invocation, only if still empty.
 try{
  if(Test-Path -LiteralPath $ReceiptPath -PathType Container){
   $children=@(Get-ChildItem -LiteralPath $ReceiptPath -Force)
   if($children.Count -eq 0){[IO.Directory]::Delete($ReceiptPath,$false)}
  }
 }catch{}
 throw
}
