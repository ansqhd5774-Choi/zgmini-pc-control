#Requires -Version 5.1
# Generation 2: predecessor 1e103; retains V2 historical verification unchanged.
# Independent elevated Owner only. No Runner/Actions use. Never dispatches or enables variables.
param(
 [Parameter(Mandatory=$true)][ValidateSet('Swap','InstallProof','Recover')][string]$Mode,
 [Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{64}$')][string]$NewScopeSha256,
 [ValidatePattern('^[a-f0-9]{64}$')][string]$NewProofSha256,
 [Parameter(Mandatory=$true)][ValidatePattern('^S-1-5-21-[0-9-]+$')][string]$RunnerSid,
 [Parameter(Mandatory=$true)][string]$ScopeFile,
 [string]$ProofFile,
 [Parameter(Mandatory=$true)][string]$OutputFile,
 [string]$SuccessorClaimPath,
 [switch]$Apply
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$Repo='ansqhd5774-Choi/zgmini-pc-control'
$OldScope='1e1033730fd446614de924d64e42166620209e5fb068a52e61c8c9b7e8928f31'
$OldPolicy='d06eeef8e53a6bb3ad4ee3648acd1b8ffbd07e53226241de849d2302c61b9dad'
$OldProof='ce488eba72c6e4abefb1db6b86d994d9a38a4769ba0844fae3a4d6e66542fa07'
$OldReceipt='14bca72e37b8808b8a6ac6604e4c677bb5a21d97391139546d373c6a0504789c'
$OldReceiptPath='results/native-policy-99ff7015-ad04-470e-8b6d-36ea1adf850f.json'
$OldRequestIds=@('310c8035-7cbb-4158-afde-f759a95c852b','49428fe3-8667-4589-b1a2-8a067dfb536e','db6a4814-d8ea-5343-9539-cf797835c231','d1e33802-9e86-4b4b-ae20-6cfdb0c2c2b8')
$mutex=$null;$held=$false
function Stop-S([string]$code){throw $code}
function Hash-B([byte[]]$b){$h=[Security.Cryptography.SHA256]::Create();try{return ([BitConverter]::ToString($h.ComputeHash($b))).Replace('-','').ToLowerInvariant()}finally{$h.Dispose()}}
function Resolve-SuccessorClaim([string]$hn,$scope,[string]$supplied){
 $rb=[Convert]::FromBase64String($scope.requestBytesBase64)
 $rq=[Text.Encoding]::UTF8.GetString($rb)|ConvertFrom-Json
 if($rq.requestId -in $OldRequestIds -or
  $rq.requestId -notmatch '^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' -or
  (Hash-B $rb) -cne $scope.policy.approvedRequestSha256){Stop-S 'NATIVE_SUCCESSOR_REQUEST_OR_CLAIM_STOP'}
 if($hn -ceq 'PC'){$expected='E:\ZGmini\data\pc-writer\writer-b-install-once\'+$rq.requestId}
 elseif($hn -ceq 'DESKTOP-N62L0NG'){
  $key=Hash-B ([Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject @('B_WRITER_SOURCE',$scope.policy.businessApprovalSha256,$scope.policy.approvedRequestSha256) -Compress)))
  $expected='C:\ProgramData\ZGMINI-CI\NativeWriterBReceipts\native-'+$key+'.json'
 }else{Stop-S 'NATIVE_SUCCESSOR_HOST_STOP'}
 if($supplied -and [IO.Path]::GetFullPath($supplied) -ine $expected){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
 return $expected
}
function Check-OriginalClaim([string]$hn){
 if($hn -ceq 'DESKTOP-N62L0NG'){
  $p='C:\ProgramData\ZGMINI-CI\NativeWriterBReceipts\native-897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65.json'
  Check-PlainPath ([IO.Path]::GetDirectoryName($p));Check-PlainFile $p 32768
  if((Hash-B ([IO.File]::ReadAllBytes($p))) -cne 'b870cd5284979d377219f1d3fa5492da14eebc430927c57bca2ea5550d0ab30f'){Stop-S 'NATIVE_SUCCESSOR_ORIGINAL_CLAIM_DRIFT_STOP'}
 }else{
  # The failed receiver never reached the operating Writer transaction.
  if(Test-Path -LiteralPath 'E:\ZGmini\data\pc-writer\writer-b-install-once\310c8035-7cbb-4158-afde-f759a95c852b'){
   Stop-S 'NATIVE_SUCCESSOR_ORIGINAL_WRITER_STATE_CHANGED_STOP'
  }
 }
}
function Dir-Acl([string]$runnerRights){
 $a=[Security.AccessControl.DirectorySecurity]::new();$a.SetAccessRuleProtection($true,$false)
 $a.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($e in @(@('S-1-5-18','FullControl'),@('S-1-5-32-544','FullControl'),@($RunnerSid,$runnerRights))){
  [void]$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
   [Security.Principal.SecurityIdentifier]::new($e[0]),[Security.AccessControl.FileSystemRights]$e[1],
   [Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit',
   [Security.AccessControl.PropagationFlags]::None,[Security.AccessControl.AccessControlType]::Allow))
 };return $a
}
function File-Acl {
 $a=[Security.AccessControl.FileSecurity]::new();$a.SetAccessRuleProtection($true,$false)
 $a.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($sid in @('S-1-5-18','S-1-5-32-544',$RunnerSid)){
  $rights=if($sid -eq $RunnerSid){[Security.AccessControl.FileSystemRights]::ReadAndExecute}else{[Security.AccessControl.FileSystemRights]::FullControl}
  [void]$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
   [Security.Principal.SecurityIdentifier]::new($sid),$rights,[Security.AccessControl.AccessControlType]::Allow))
 };return $a
}
function Check-Acl([string]$p,$expected){
 $actual=Get-Acl -LiteralPath $p
 if(-not $actual.AreAccessRulesProtected -or
  $actual.GetSecurityDescriptorSddlForm('Access,Owner') -cne $expected.GetSecurityDescriptorSddlForm('Access,Owner')){
  Stop-S 'NATIVE_SUCCESSOR_ACL_STOP'
 }
}
function Check-PlainPath([string]$p){
 for($c=[IO.Path]::GetFullPath($p);$c;$c=[IO.Path]::GetDirectoryName($c)){
  $x=Get-Item -LiteralPath $c -Force
  if(-not $x.PSIsContainer -or ($x.Attributes -band [IO.FileAttributes]::ReparsePoint)){Stop-S 'NATIVE_SUCCESSOR_REPARSE_STOP'}
 }
}
function Check-PlainFile([string]$p,[int]$maxBytes){
 $x=Get-Item -LiteralPath $p -Force
 if($x.PSIsContainer -or ($x.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $x.Length -lt 2 -or $x.Length -gt $maxBytes){
  Stop-S 'NATIVE_SUCCESSOR_FILE_SHAPE_STOP'
 }
}
function Check-RunnerIdentity([string]$hn){
 $matched=$false
 if($hn -eq 'DESKTOP-N62L0NG'){
  $service=@(Get-CimInstance Win32_Service|Where-Object {
   $_.Name -ceq 'actions.runner.ansqhd5774-Choi-zgmini-pc-control.zgmini-handoff-ci-spare-01' -and $_.State -eq 'Running'
  })
  if($service.Count -ne 1){Stop-S 'NATIVE_SUCCESSOR_RUNNER_SERVICE_STOP'}
  $account=[string]$service[0].StartName
  if($account.StartsWith('.\')){$account=$hn+'\'+$account.Substring(2)}
  $sid=([Security.Principal.NTAccount]::new($account)).Translate([Security.Principal.SecurityIdentifier]).Value
  if($sid -cne $RunnerSid){Stop-S 'NATIVE_SUCCESSOR_RUNNER_SID_STOP'}
  $matched=$true
 }else{
  $listeners=@(Get-CimInstance Win32_Process -Filter "Name='Runner.Listener.exe'")
  foreach($p in $listeners){
   if([string]$p.CommandLine -match '(?i)ZGmini\\automation\\pc-control\\runners\\'){
    $owner=Invoke-CimMethod -InputObject $p -MethodName GetOwnerSid
    if($owner.ReturnValue -ne 0 -or $owner.Sid -cne $RunnerSid){Stop-S 'NATIVE_SUCCESSOR_RUNNER_SID_STOP'}
    $matched=$true
   }
  }
 }
 if(-not $matched){Stop-S 'NATIVE_SUCCESSOR_RUNNER_NOT_OBSERVED_STOP'}
}
function Write-Once([string]$p,[byte[]]$b,[bool]$protected=$true){
 if($protected){
  $f=[IO.FileStream]::new($p,[IO.FileMode]::CreateNew,[Security.AccessControl.FileSystemRights]::Write,
   [IO.FileShare]::None,4096,[IO.FileOptions]::WriteThrough,(File-Acl))
 }else{$f=[IO.FileStream]::new($p,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)}
 try{$f.Write($b,0,$b.Length);$f.Flush($true)}finally{$f.Dispose()}
}
function Owner-Host {
 if($PSVersionTable.PSEdition -ne 'Desktop' -or -not $Apply -or $env:GITHUB_ACTIONS -or $env:RUNNER_NAME -or -not [Environment]::UserInteractive){
  Stop-S 'NATIVE_SUCCESSOR_OWNER_CONTEXT_STOP'
 }
 $admin=[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
 if(-not $admin.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){Stop-S 'NATIVE_SUCCESSOR_ADMIN_STOP'}
 $hn=[Environment]::MachineName.ToUpperInvariant()
 if($hn -notin @('PC','DESKTOP-N62L0NG')){Stop-S 'NATIVE_SUCCESSOR_HOST_STOP'}
 $gh=(Get-Command gh.exe -ErrorAction Stop).Source
 $me=& $gh api 'user';if($LASTEXITCODE -ne 0){Stop-S 'NATIVE_SUCCESSOR_OWNER_READ_STOP'}
 $u=($me -join [Environment]::NewLine)|ConvertFrom-Json
 if($u.id -ne 327938088 -or $u.login -cne 'ansqhd5774-Choi'){Stop-S 'NATIVE_SUCCESSOR_OWNER_STOP'}
 $raw=& $gh api ('repos/'+$Repo+'/actions/variables?per_page=100')
 if($LASTEXITCODE -ne 0){Stop-S 'NATIVE_SUCCESSOR_VARIABLE_READ_STOP'}
 $v=($raw -join [Environment]::NewLine)|ConvertFrom-Json
 if($v.total_count -ne @($v.variables).Count){Stop-S 'NATIVE_SUCCESSOR_VARIABLE_READ_STOP'}
 foreach($n in @('ZGMINI_CI_NATIVE_WRITER_B_ENABLED','ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED','ZGMINI_CI_NATIVE_WRITER_B_EXEC_ENABLED')){
  $found=@($v.variables|Where-Object {$_.name -ceq $n})
  if($found.Count -ne 1 -or $found[0].value -cne 'true'){Stop-S 'NATIVE_SUCCESSOR_VARIABLE_PREIMAGE_STOP'}
 };return $hn
}
function Remote-Json([string]$path){
 if($path -notmatch '^results/native-policy-[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.json$'){
  Stop-S 'NATIVE_SUCCESSOR_RECEIPT_PATH_STOP'
 }
 $gh=(Get-Command gh.exe -ErrorAction Stop).Source
 $raw=& $gh api ('repos/'+$Repo+'/contents/'+$path+'?ref=main')
 if($LASTEXITCODE -ne 0){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_READ_STOP'}
 $f=($raw -join [Environment]::NewLine)|ConvertFrom-Json
 if($f.type -cne 'file' -or $f.path -cne $path -or $f.encoding -cne 'base64'){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_PATH_STOP'}
 $b=[Convert]::FromBase64String(($f.content -replace '\s',''))
 return ,$b
}
function Check-OldRoot([string]$path,[string]$hn){
 Check-PlainPath $path;Check-Acl $path (Dir-Acl 'ReadAndExecute')
 $names=@(Get-ChildItem -LiteralPath $path -Force|ForEach-Object {$_.Name}|Sort-Object)
 if(($names -join '|') -cne 'ci-native-writer-b-approved.json|ci-native-writer-b-installed-proof.json|installation-observation.json'){
  Stop-S 'NATIVE_SUCCESSOR_OLD_ROOT_CONTENT_STOP'
 }
 $sp=Join-Path $path 'ci-native-writer-b-approved.json';$pp=Join-Path $path 'ci-native-writer-b-installed-proof.json'
 Check-PlainFile $sp 131072;Check-PlainFile $pp 65536
 $obsFile=Join-Path $path 'installation-observation.json';Check-PlainFile $obsFile 32768
 $sb=[IO.File]::ReadAllBytes($sp);$pb=[IO.File]::ReadAllBytes($pp)
 if((Hash-B $sb) -cne $OldScope -or (Hash-B $pb) -cne $OldProof){Stop-S 'NATIVE_SUCCESSOR_OLD_CAS_STOP'}
 Check-Acl $sp (File-Acl);Check-Acl $pp (File-Acl)
 $s=[Text.Encoding]::UTF8.GetString($sb)|ConvertFrom-Json
 $p=[Text.Encoding]::UTF8.GetString($pb)|ConvertFrom-Json
 if((Hash-B ([Text.Encoding]::UTF8.GetBytes(($s.policy|ConvertTo-Json -Depth 30 -Compress)))) -cne $OldPolicy -or
  $p.schema -cne 'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1' -or
  $p.nativePolicySha256 -cne $OldPolicy -or $p.installationReceiptSha256 -cne $OldReceipt -or
  $p.installationReceiptPath -cne $OldReceiptPath){Stop-S 'NATIVE_SUCCESSOR_OLD_PROOF_STOP'}
 $obPath=Join-Path $path 'installation-observation.json';Check-Acl $obPath (File-Acl)
 $ob=Get-Content -LiteralPath $obPath -Raw|ConvertFrom-Json
 if($ob.host -cne $hn -or $ob.scopeSha256 -cne $OldScope -or $ob.policySha256 -cne $OldPolicy -or $ob.aclVerified -ne $true){
  Stop-S 'NATIVE_SUCCESSOR_OLD_OBSERVATION_STOP'
 }
}
function Check-NewRoot([string]$path,[string]$hn){
 Check-PlainPath $path;Check-Acl $path (Dir-Acl 'ReadAndExecute')
 $names=@(Get-ChildItem -LiteralPath $path -Force|ForEach-Object {$_.Name}|Sort-Object)
 if(($names -join '|') -cne 'ci-native-writer-b-approved.json|installation-observation.json'){Stop-S 'NATIVE_SUCCESSOR_NEW_ROOT_CONTENT_STOP'}
 $sp=Join-Path $path 'ci-native-writer-b-approved.json';Check-PlainFile $sp 131072
 $obFile=Join-Path $path 'installation-observation.json';Check-PlainFile $obFile 32768
 $b=[IO.File]::ReadAllBytes($sp)
 if((Hash-B $b) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_NEW_SCOPE_SHA_STOP'}
 Check-Acl $sp (File-Acl)
 $s=[Text.Encoding]::UTF8.GetString($b)|ConvertFrom-Json
 $approval=[Convert]::FromBase64String($s.approvalBytesBase64);$requestBytes=[Convert]::FromBase64String($s.requestBytesBase64)
 $rq=[Text.Encoding]::UTF8.GetString($requestBytes)|ConvertFrom-Json;$p=$s.policy
 if((Hash-B $approval) -cne 'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda' -or
  (Hash-B $requestBytes) -cne $p.approvedRequestSha256 -or
  $s.schema -cne 'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1' -or
  $p.nativeWriterBControlMode -cne 'PINNED_CHECKOUT_V1' -or
  $p.effect -cne 'B_WRITER_SOURCE' -or $p.enabled -ne $true -or $p.nativeWriterBExecutionEnabled -ne $true -or
  $p.businessApprovalSha256 -cne 'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda' -or
  $p.policyRevision -cne $p.nativeWriterBControlSha -or $p.nativeWriterBControlSha -notmatch '^[a-f0-9]{40}
  $rq.schema -cne 'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1' -or
  $rq.requestId -in $OldRequestIds -or
  $rq.requestId -notmatch '^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' -or
  $rq.chatId -cne 'a67cd0f6-508a-4a73-87e3-88174bd8e52e' -or
  $rq.operation -cne 'pc-writer-source-install' -or $rq.controlRepository -cne $Repo -or
  $rq.approvalManifestPath -cne 'approvals/writer-updates/us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json' -or
  $rq.approvalManifestSha256 -cne 'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda'){
  Stop-S 'NATIVE_SUCCESSOR_NEW_EFFECT_STOP'
 }
 $ob=Get-Content -LiteralPath $obFile -Raw|ConvertFrom-Json
 $obPath=Join-Path $path 'installation-observation.json'
 Check-Acl $obPath (File-Acl)
 if($ob.host -cne $hn -or $ob.scopeSha256 -cne $NewScopeSha256 -or
  $ob.previousScopeSha256 -cne $OldScope -or $ob.backupVerified -ne $true -or $ob.aclVerified -ne $true){
  Stop-S 'NATIVE_SUCCESSOR_NEW_OBSERVATION_STOP'
 }
}
function Check-Transition([string]$oldPath,[string]$newPath){
 $old=Get-Content -LiteralPath (Join-Path $oldPath 'ci-native-writer-b-approved.json') -Raw|ConvertFrom-Json
 $new=Get-Content -LiteralPath (Join-Path $newPath 'ci-native-writer-b-approved.json') -Raw|ConvertFrom-Json
 $mutable=@('approvedRequestSha256','policyRevision','nativeWriterBControlSha','nativeWriterBAdapterSha256','sourceHeadSha','sourceWorkflowBlobSha','sourceWorkflowId','sourceWorkflowPath')
 if($old.approvalBytesBase64 -cne $new.approvalBytesBase64 -or
  @($old.policy.PSObject.Properties).Count -ne @($new.policy.PSObject.Properties).Count){Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'}
 foreach($prop in $old.policy.PSObject.Properties){
  $match=@($new.policy.PSObject.Properties|Where-Object {$_.Name -ceq $prop.Name})
  if($match.Count -ne 1){Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'}
  if($prop.Name -notin $mutable -and
   (ConvertTo-Json -InputObject $prop.Value -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $match[0].Value -Depth 30 -Compress)){
   Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'
  }
 }
 $before=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($old.requestBytesBase64))|ConvertFrom-Json
 $after=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($new.requestBytesBase64))|ConvertFrom-Json
 $after.requestId=$before.requestId
 if((ConvertTo-Json -InputObject $before -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $after -Depth 30 -Compress)){
  Stop-S 'NATIVE_SUCCESSOR_REQUEST_DRIFT_STOP'
 }
}
try{
 if($Mode -eq 'InstallProof' -and (-not $ProofFile -or -not $NewProofSha256)){Stop-S 'NATIVE_SUCCESSOR_PROOF_INPUT_REQUIRED_STOP'}
 $hn=Owner-Host
 $root=if($hn -eq 'PC'){'E:\ZGmini\data\pc-writer\ci-native'}else{'C:\ProgramData\ZGMINI-CI\NativeWriterBPolicy'}
 Check-PlainPath ([IO.Path]::GetDirectoryName($root))
 $OutputFile=[IO.Path]::GetFullPath($OutputFile);Check-PlainPath ([IO.Path]::GetDirectoryName($OutputFile))
 if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_OUTPUT_EXISTS_STOP'}
 $ms=[Security.AccessControl.MutexSecurity]::new();$ms.SetAccessRuleProtection($true,$false)
 $ms.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($sid in @('S-1-5-18','S-1-5-32-544')){
  [void]$ms.AddAccessRule([Security.AccessControl.MutexAccessRule]::new(
   [Security.Principal.SecurityIdentifier]::new($sid),[Security.AccessControl.MutexRights]::FullControl,
   [Security.AccessControl.AccessControlType]::Allow))
 }
 $created=$false;$mutex=[Threading.Mutex]::new($false,'Global\ZGMINI-NativeWriterB-4135-SuccessorOwner',[ref]$created,$ms)
 if($mutex.GetAccessControl().GetSecurityDescriptorSddlForm('Access,Owner') -cne $ms.GetSecurityDescriptorSddlForm('Access,Owner')){Stop-S 'NATIVE_SUCCESSOR_MUTEX_ACL_STOP'}
 try{$held=$mutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$held=$true;Stop-S 'NATIVE_SUCCESSOR_ABANDONED_MUTEX_STOP'}
 if(-not $held){Stop-S 'NATIVE_SUCCESSOR_BUSY_STOP'}
 $prior=Remote-Json $OldReceiptPath
 if((Hash-B $prior) -cne $OldReceipt){Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_SHA_STOP'}
 $priorReceipt=[Text.Encoding]::UTF8.GetString($prior)|ConvertFrom-Json
 if($priorReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1' -or
  $priorReceipt.successorRequestId -cne '310c8035-7cbb-4158-afde-f759a95c852b' -or
  $priorReceipt.nativePolicySha256 -cne $OldPolicy -or
  $priorReceipt.requestSha256 -cne 'fce8e1a74e219d7ea3cb1bd19f670ac173bd9a418d491f1944cf30c4a752390d' -or
  $priorReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or $priorReceipt.hosts.Count -ne 2){
  Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_EFFECT_STOP'
 }
 foreach($hostName in @('PC','DESKTOP-N62L0NG')){
  $hr=@($priorReceipt.hosts|Where-Object {$_.host -ceq $hostName})
  if($hr.Count -ne 1 -or $hr[0].status -cne 'SUCCESSOR_SCOPE_INSTALLED_VERIFIED' -or
   $hr[0].scopeSha256 -cne $OldScope -or $hr[0].policySha256 -cne $OldPolicy -or
   $hr[0].aclVerified -ne $true -or $hr[0].backupVerified -ne $true -or
   $hr[0].independentOperatorVerified -ne $true){
   Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_HOST_STOP'
  }
 }
 Check-RunnerIdentity $hn
 Check-OriginalClaim $hn
 $backup=$root+'.successor-backup-'+$OldScope
 $stage=$root+'.successor-stage-'+$NewScopeSha256
 $intent=$root+'.successor-intent-'+$OldScope+'.json'
 if($Mode -eq 'Swap'){
  if((Test-Path -LiteralPath $intent) -or (Test-Path -LiteralPath $backup) -or (Test-Path -LiteralPath $stage)){
   Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'
  }
  Check-OldRoot $root $hn
  Check-PlainFile $ScopeFile 131072
  $bytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-B $bytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_SCOPE_PACKAGE_SHA_STOP'}
  $new=[Text.Encoding]::UTF8.GetString($bytes)|ConvertFrom-Json
  $rq=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($new.requestBytesBase64))|ConvertFrom-Json
  $claim=Resolve-SuccessorClaim $hn $new $SuccessorClaimPath
  Check-PlainPath ([IO.Path]::GetDirectoryName($claim))
  if(Test-Path -LiteralPath $claim){
   Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'
  }
  [void][IO.Directory]::CreateDirectory($stage,(Dir-Acl 'ReadAndExecute'))
  Write-Once (Join-Path $stage 'ci-native-writer-b-approved.json') $bytes
  $policySha=Hash-B ([Text.Encoding]::UTF8.GetBytes(($new.policy|ConvertTo-Json -Depth 30 -Compress)))
  $obs=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_INSTALLED_VERIFIED';scopeSha256=$NewScopeSha256;
   previousScopeSha256=$OldScope;previousProofSha256=$OldProof;policySha256=$policySha;
   aclVerified=$true;independentOperatorVerified=$true;originalClaimPreserved=$true;successorClaimAbsent=$true;
   backupVerified=$true;aclSha256=(Hash-B ([Text.Encoding]::UTF8.GetBytes((Get-Acl -LiteralPath $stage).Sddl)));
   observedAt=[DateTime]::UtcNow.ToString('o')}
  $obsBytes=[Text.Encoding]::UTF8.GetBytes(($obs|ConvertTo-Json -Compress))
  Write-Once (Join-Path $stage 'installation-observation.json') $obsBytes
  Check-NewRoot $stage $hn
  Check-Transition $root $stage
  $journal=[ordered]@{schema='ZGMINI_NATIVE_POLICY_SUCCESSOR_SWAP_INTENT_V1';host=$hn;
   beforeScopeSha256=$OldScope;afterScopeSha256=$NewScopeSha256;backup=$backup;stage=$stage;requestId=$rq.requestId;
   claimPath=$claim;
   priorProofSha256=$OldProof;priorReceiptSha256=$OldReceipt;createdAt=[DateTime]::UtcNow.ToString('o')}
  Write-Once $intent ([Text.Encoding]::UTF8.GetBytes(($journal|ConvertTo-Json -Compress)))
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_CHANGED_BEFORE_SWAP_STOP'}
  [IO.Directory]::Move($root,$backup)
  try{
   [IO.Directory]::Move($stage,$root);Check-NewRoot $root $hn;Check-OldRoot $backup $hn
   Check-OriginalClaim $hn
   if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'}
   Write-Once $OutputFile $obsBytes
   if((Hash-B ([IO.File]::ReadAllBytes($OutputFile))) -cne (Hash-B $obsBytes)){Stop-S 'NATIVE_SUCCESSOR_REPORT_READBACK_STOP'}
  }catch{
   try{
    if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_RESULT_UNKNOWN_STOP'}
    Check-OriginalClaim $hn
    if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
    if(Test-Path -LiteralPath $root){
     Check-NewRoot $root $hn;$failed=$root+'.failed'
     if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_FAILED_PATH_EXISTS_STOP'}
     [IO.Directory]::Move($root,$failed)
    }
    if(Test-Path -LiteralPath $backup){Check-OldRoot $backup $hn;[IO.Directory]::Move($backup,$root)}
    Check-OldRoot $root $hn
   }catch{Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
   Stop-S 'NATIVE_SUCCESSOR_RESTORED_STOP'
  }
  Write-Output 'status=SUCCESSOR_SCOPE_INSTALLED_VERIFIED;proofInstalled=false;dispatched=false'
 }elseif($Mode -eq 'InstallProof'){
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_SWAP_PREIMAGE_MISSING_STOP'}
  Check-OldRoot $backup $hn;Check-NewRoot $root $hn;Check-Transition $backup $root
  $pi=Get-Item -LiteralPath $ProofFile -Force
  if($pi.PSIsContainer -or ($pi.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $pi.Length -gt 65536){Stop-S 'NATIVE_SUCCESSOR_PROOF_FILE_STOP'}
  $proofBytes=[IO.File]::ReadAllBytes($ProofFile)
  if((Hash-B $proofBytes) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_PACKAGE_SHA_STOP'}
  $proof=[Text.Encoding]::UTF8.GetString($proofBytes)|ConvertFrom-Json
  $newReceiptBytes=Remote-Json $proof.installationReceiptPath
  if((Hash-B $newReceiptBytes) -cne $proof.installationReceiptSha256){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_SHA_STOP'}
  $newReceipt=[Text.Encoding]::UTF8.GetString($newReceiptBytes)|ConvertFrom-Json
  $scope=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if($proof.schema -cne 'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V2' -or
   $proof.nativePolicySha256 -cne (Hash-B ([Text.Encoding]::UTF8.GetBytes(($scope.policy|ConvertTo-Json -Depth 30 -Compress)))) -or
   (ConvertTo-Json -InputObject $proof.policy -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $scope.policy -Depth 30 -Compress) -or
   $proof.previousReceiptSha256 -cne $OldReceipt -or
   $proof.previousEffectKey -cne '897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65' -or
   $newReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V2' -or
   $newReceipt.nativePolicySha256 -cne $proof.nativePolicySha256 -or
   $newReceipt.installationRequestId -cne $proof.installationRequestId -or
   $newReceipt.successorRequestId -cne $proof.successorRequestId -or
   $proof.successorRequestId -cne ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($scope.requestBytesBase64))|ConvertFrom-Json).requestId -or
   $newReceipt.previousReceiptSha256 -cne $OldReceipt -or
   $newReceipt.previousScopeSha256 -cne $OldScope -or $newReceipt.previousProofSha256 -cne $OldProof -or
   $newReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or $newReceipt.hosts.Count -ne 2){
   Stop-S 'NATIVE_SUCCESSOR_PROOF_SCOPE_STOP'
  }
  foreach($hostName in @('PC','DESKTOP-N62L0NG')){
   $rows=@($newReceipt.hosts|Where-Object {$_.host -ceq $hostName})
   if($rows.Count -ne 1 -or $rows[0].scopeSha256 -cne $NewScopeSha256 -or
    $rows[0].policySha256 -cne $proof.nativePolicySha256 -or $rows[0].status -cne 'SUCCESSOR_SCOPE_INSTALLED_VERIFIED' -or
    $rows[0].previousScopeSha256 -cne $OldScope -or $rows[0].previousProofSha256 -cne $OldProof -or
    $rows[0].aclVerified -ne $true -or $rows[0].independentOperatorVerified -ne $true -or
    $rows[0].originalClaimPreserved -ne $true -or $rows[0].successorClaimAbsent -ne $true -or
    $rows[0].backupVerified -ne $true){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_HOST_STOP'}
  }
  $claim=Resolve-SuccessorClaim $hn $scope $SuccessorClaimPath
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'}
  Check-OriginalClaim $hn
  $dest=Join-Path $root 'ci-native-writer-b-installed-proof.json'
  if(Test-Path -LiteralPath $dest){Stop-S 'NATIVE_SUCCESSOR_PROOF_EXISTS_STOP'}
  Write-Once $dest $proofBytes;Check-Acl $dest (File-Acl)
  if((Hash-B ([IO.File]::ReadAllBytes($dest))) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_READBACK_STOP'}
  $out=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_AND_PROOF_VERIFIED';scopeSha256=$NewScopeSha256;
   proofSha256=$NewProofSha256;previousScopeSha256=$OldScope;previousProofSha256=$OldProof;
   previousReceiptSha256=$OldReceipt;backupVerified=$true;aclVerified=$true;variablesChanged=$false;dispatched=$false}
  Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress)))
  Write-Output 'status=SUCCESSOR_SCOPE_AND_PROOF_VERIFIED;dispatched=false'
 }else{
  if(-not (Test-Path -LiteralPath $intent)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PREIMAGE_MISSING_STOP'}
  Check-PlainFile $intent 32768;Check-Acl $intent (File-Acl)
  $journal=Get-Content -LiteralPath $intent -Raw|ConvertFrom-Json
  if($journal.host -cne $hn -or $journal.beforeScopeSha256 -cne $OldScope -or
   $journal.afterScopeSha256 -cne $NewScopeSha256 -or -not $journal.requestId){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  Check-PlainFile $ScopeFile 131072
  $recoveryScopeBytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-B $recoveryScopeBytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_SCOPE_PACKAGE_SHA_STOP'}
  $recoveryScope=[Text.Encoding]::UTF8.GetString($recoveryScopeBytes)|ConvertFrom-Json
  $claim=Resolve-SuccessorClaim $hn $recoveryScope $SuccessorClaimPath
  if($journal.claimPath -cne $claim -or
   $journal.requestId -cne ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($recoveryScope.requestBytesBase64))|ConvertFrom-Json).requestId){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  Check-PlainPath ([IO.Path]::GetDirectoryName($claim))
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
  if(-not (Test-Path -LiteralPath $backup)){
   Check-OldRoot $root $hn
   if(Test-Path -LiteralPath $stage){
    Check-NewRoot $stage $hn
    $abandoned=$stage+'.abandoned'
    if(Test-Path -LiteralPath $abandoned){Stop-S 'NATIVE_SUCCESSOR_ABANDONED_STAGE_PATH_STOP'}
    [IO.Directory]::Move($stage,$abandoned)
   }
   [IO.File]::Delete($intent)
   $noEffect=[ordered]@{host=$hn;status='SUCCESSOR_NO_EFFECT_OLD_SCOPE_VERIFIED';restoredScopeSha256=$OldScope;
    variablesChanged=$false;dispatched=$false}
   Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($noEffect|ConvertTo-Json -Compress)))
   Write-Output 'status=SUCCESSOR_NO_EFFECT_OLD_SCOPE_VERIFIED;dispatched=false'
   exit 0
  }
  if($ProofFile -and (Test-Path -LiteralPath $ProofFile)){
   $candidateProof=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($ProofFile))|ConvertFrom-Json
   if($candidateProof.installationReceiptPath){
    $candidateReceipt=Remote-Json $candidateProof.installationReceiptPath
    if((Hash-B $candidateReceipt) -cne $candidateProof.installationReceiptSha256){
     Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_STATE_UNKNOWN_STOP'
    }
    Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_EXISTS_STOP'
   }
  }
  if(Test-Path -LiteralPath (Join-Path $root 'ci-native-writer-b-installed-proof.json')){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PROOF_EXISTS_STOP'}
  $failed=$root+'.rollback-failed'
  $newLocation=$null
  if(Test-Path -LiteralPath $root){
   Check-NewRoot $root $hn;$newLocation=$root
  }elseif(Test-Path -LiteralPath $stage){
   Check-NewRoot $stage $hn;$newLocation=$stage
  }
  if($null -ne $newLocation){
   if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_STOP'}
   [IO.Directory]::Move($newLocation,$failed)
  }
  Check-OldRoot $backup $hn
  if(Test-Path -LiteralPath $root){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_ROOT_OCCUPIED_STOP'}
  [IO.Directory]::Move($backup,$root);Check-OldRoot $root $hn
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScope;variablesChanged=$false;dispatched=$false}
  Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $code=[string]$_.Exception.Message
 if($code -notmatch '^NATIVE_[A-Z_]+$'){$code='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$code)
 exit 1
}finally{
 if($held -and $mutex){$mutex.ReleaseMutex()}
 if($mutex){$mutex.Dispose()}
}
 -or\n  $p.sourceWorkflowId -ne 434557874 -or\n  $p.sourceWorkflowPath -cne '.github/workflows/native-writer-b-source-review.yml' -or\n  $p.sourceHeadSha -notmatch '^[a-f0-9]{40}
  $rq.schema -cne 'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1' -or
  $rq.requestId -in $OldRequestIds -or
  $rq.requestId -notmatch '^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' -or
  $rq.chatId -cne 'a67cd0f6-508a-4a73-87e3-88174bd8e52e' -or
  $rq.operation -cne 'pc-writer-source-install' -or $rq.controlRepository -cne $Repo -or
  $rq.approvalManifestPath -cne 'approvals/writer-updates/us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json' -or
  $rq.approvalManifestSha256 -cne 'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda'){
  Stop-S 'NATIVE_SUCCESSOR_NEW_EFFECT_STOP'
 }
 $ob=Get-Content -LiteralPath $obFile -Raw|ConvertFrom-Json
 $obPath=Join-Path $path 'installation-observation.json'
 Check-Acl $obPath (File-Acl)
 if($ob.host -cne $hn -or $ob.scopeSha256 -cne $NewScopeSha256 -or
  $ob.previousScopeSha256 -cne $OldScope -or $ob.backupVerified -ne $true -or $ob.aclVerified -ne $true){
  Stop-S 'NATIVE_SUCCESSOR_NEW_OBSERVATION_STOP'
 }
}
function Check-Transition([string]$oldPath,[string]$newPath){
 $old=Get-Content -LiteralPath (Join-Path $oldPath 'ci-native-writer-b-approved.json') -Raw|ConvertFrom-Json
 $new=Get-Content -LiteralPath (Join-Path $newPath 'ci-native-writer-b-approved.json') -Raw|ConvertFrom-Json
 $mutable=@('approvedRequestSha256','policyRevision','nativeWriterBControlSha','nativeWriterBAdapterSha256','sourceHeadSha','sourceWorkflowBlobSha')
 if($old.approvalBytesBase64 -cne $new.approvalBytesBase64 -or
  @($old.policy.PSObject.Properties).Count -ne @($new.policy.PSObject.Properties).Count){Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'}
 foreach($prop in $old.policy.PSObject.Properties){
  $match=@($new.policy.PSObject.Properties|Where-Object {$_.Name -ceq $prop.Name})
  if($match.Count -ne 1){Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'}
  if($prop.Name -notin $mutable -and
   (ConvertTo-Json -InputObject $prop.Value -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $match[0].Value -Depth 30 -Compress)){
   Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'
  }
 }
 $before=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($old.requestBytesBase64))|ConvertFrom-Json
 $after=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($new.requestBytesBase64))|ConvertFrom-Json
 $after.requestId=$before.requestId
 if((ConvertTo-Json -InputObject $before -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $after -Depth 30 -Compress)){
  Stop-S 'NATIVE_SUCCESSOR_REQUEST_DRIFT_STOP'
 }
}
try{
 if($Mode -eq 'InstallProof' -and (-not $ProofFile -or -not $NewProofSha256)){Stop-S 'NATIVE_SUCCESSOR_PROOF_INPUT_REQUIRED_STOP'}
 $hn=Owner-Host
 $root=if($hn -eq 'PC'){'E:\ZGmini\data\pc-writer\ci-native'}else{'C:\ProgramData\ZGMINI-CI\NativeWriterBPolicy'}
 Check-PlainPath ([IO.Path]::GetDirectoryName($root))
 $OutputFile=[IO.Path]::GetFullPath($OutputFile);Check-PlainPath ([IO.Path]::GetDirectoryName($OutputFile))
 if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_OUTPUT_EXISTS_STOP'}
 $ms=[Security.AccessControl.MutexSecurity]::new();$ms.SetAccessRuleProtection($true,$false)
 $ms.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($sid in @('S-1-5-18','S-1-5-32-544')){
  [void]$ms.AddAccessRule([Security.AccessControl.MutexAccessRule]::new(
   [Security.Principal.SecurityIdentifier]::new($sid),[Security.AccessControl.MutexRights]::FullControl,
   [Security.AccessControl.AccessControlType]::Allow))
 }
 $created=$false;$mutex=[Threading.Mutex]::new($false,'Global\ZGMINI-NativeWriterB-4135-SuccessorOwner',[ref]$created,$ms)
 if($mutex.GetAccessControl().GetSecurityDescriptorSddlForm('Access,Owner') -cne $ms.GetSecurityDescriptorSddlForm('Access,Owner')){Stop-S 'NATIVE_SUCCESSOR_MUTEX_ACL_STOP'}
 try{$held=$mutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$held=$true;Stop-S 'NATIVE_SUCCESSOR_ABANDONED_MUTEX_STOP'}
 if(-not $held){Stop-S 'NATIVE_SUCCESSOR_BUSY_STOP'}
 $prior=Remote-Json $OldReceiptPath
 if((Hash-B $prior) -cne $OldReceipt){Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_SHA_STOP'}
 $priorReceipt=[Text.Encoding]::UTF8.GetString($prior)|ConvertFrom-Json
 if($priorReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1' -or
  $priorReceipt.successorRequestId -cne '310c8035-7cbb-4158-afde-f759a95c852b' -or
  $priorReceipt.nativePolicySha256 -cne $OldPolicy -or
  $priorReceipt.requestSha256 -cne 'fce8e1a74e219d7ea3cb1bd19f670ac173bd9a418d491f1944cf30c4a752390d' -or
  $priorReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or $priorReceipt.hosts.Count -ne 2){
  Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_EFFECT_STOP'
 }
 foreach($hostName in @('PC','DESKTOP-N62L0NG')){
  $hr=@($priorReceipt.hosts|Where-Object {$_.host -ceq $hostName})
  if($hr.Count -ne 1 -or $hr[0].status -cne 'SUCCESSOR_SCOPE_INSTALLED_VERIFIED' -or
   $hr[0].scopeSha256 -cne $OldScope -or $hr[0].policySha256 -cne $OldPolicy -or
   $hr[0].aclVerified -ne $true -or $hr[0].backupVerified -ne $true -or
   $hr[0].independentOperatorVerified -ne $true){
   Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_HOST_STOP'
  }
 }
 Check-RunnerIdentity $hn
 Check-OriginalClaim $hn
 $backup=$root+'.successor-backup-'+$OldScope
 $stage=$root+'.successor-stage-'+$NewScopeSha256
 $intent=$root+'.successor-intent-'+$OldScope+'.json'
 if($Mode -eq 'Swap'){
  if((Test-Path -LiteralPath $intent) -or (Test-Path -LiteralPath $backup) -or (Test-Path -LiteralPath $stage)){
   Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'
  }
  Check-OldRoot $root $hn
  Check-PlainFile $ScopeFile 131072
  $bytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-B $bytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_SCOPE_PACKAGE_SHA_STOP'}
  $new=[Text.Encoding]::UTF8.GetString($bytes)|ConvertFrom-Json
  $rq=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($new.requestBytesBase64))|ConvertFrom-Json
  $claim=Resolve-SuccessorClaim $hn $new $SuccessorClaimPath
  Check-PlainPath ([IO.Path]::GetDirectoryName($claim))
  if(Test-Path -LiteralPath $claim){
   Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'
  }
  [void][IO.Directory]::CreateDirectory($stage,(Dir-Acl 'ReadAndExecute'))
  Write-Once (Join-Path $stage 'ci-native-writer-b-approved.json') $bytes
  $policySha=Hash-B ([Text.Encoding]::UTF8.GetBytes(($new.policy|ConvertTo-Json -Depth 30 -Compress)))
  $obs=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_INSTALLED_VERIFIED';scopeSha256=$NewScopeSha256;
   previousScopeSha256=$OldScope;previousProofSha256=$OldProof;policySha256=$policySha;
   aclVerified=$true;independentOperatorVerified=$true;originalClaimPreserved=$true;successorClaimAbsent=$true;
   backupVerified=$true;aclSha256=(Hash-B ([Text.Encoding]::UTF8.GetBytes((Get-Acl -LiteralPath $stage).Sddl)));
   observedAt=[DateTime]::UtcNow.ToString('o')}
  $obsBytes=[Text.Encoding]::UTF8.GetBytes(($obs|ConvertTo-Json -Compress))
  Write-Once (Join-Path $stage 'installation-observation.json') $obsBytes
  Check-NewRoot $stage $hn
  Check-Transition $root $stage
  $journal=[ordered]@{schema='ZGMINI_NATIVE_POLICY_SUCCESSOR_SWAP_INTENT_V1';host=$hn;
   beforeScopeSha256=$OldScope;afterScopeSha256=$NewScopeSha256;backup=$backup;stage=$stage;requestId=$rq.requestId;
   claimPath=$claim;
   priorProofSha256=$OldProof;priorReceiptSha256=$OldReceipt;createdAt=[DateTime]::UtcNow.ToString('o')}
  Write-Once $intent ([Text.Encoding]::UTF8.GetBytes(($journal|ConvertTo-Json -Compress)))
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_CHANGED_BEFORE_SWAP_STOP'}
  [IO.Directory]::Move($root,$backup)
  try{
   [IO.Directory]::Move($stage,$root);Check-NewRoot $root $hn;Check-OldRoot $backup $hn
   Check-OriginalClaim $hn
   if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'}
   Write-Once $OutputFile $obsBytes
   if((Hash-B ([IO.File]::ReadAllBytes($OutputFile))) -cne (Hash-B $obsBytes)){Stop-S 'NATIVE_SUCCESSOR_REPORT_READBACK_STOP'}
  }catch{
   try{
    if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_RESULT_UNKNOWN_STOP'}
    Check-OriginalClaim $hn
    if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
    if(Test-Path -LiteralPath $root){
     Check-NewRoot $root $hn;$failed=$root+'.failed'
     if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_FAILED_PATH_EXISTS_STOP'}
     [IO.Directory]::Move($root,$failed)
    }
    if(Test-Path -LiteralPath $backup){Check-OldRoot $backup $hn;[IO.Directory]::Move($backup,$root)}
    Check-OldRoot $root $hn
   }catch{Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
   Stop-S 'NATIVE_SUCCESSOR_RESTORED_STOP'
  }
  Write-Output 'status=SUCCESSOR_SCOPE_INSTALLED_VERIFIED;proofInstalled=false;dispatched=false'
 }elseif($Mode -eq 'InstallProof'){
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_SWAP_PREIMAGE_MISSING_STOP'}
  Check-OldRoot $backup $hn;Check-NewRoot $root $hn;Check-Transition $backup $root
  $pi=Get-Item -LiteralPath $ProofFile -Force
  if($pi.PSIsContainer -or ($pi.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $pi.Length -gt 65536){Stop-S 'NATIVE_SUCCESSOR_PROOF_FILE_STOP'}
  $proofBytes=[IO.File]::ReadAllBytes($ProofFile)
  if((Hash-B $proofBytes) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_PACKAGE_SHA_STOP'}
  $proof=[Text.Encoding]::UTF8.GetString($proofBytes)|ConvertFrom-Json
  $newReceiptBytes=Remote-Json $proof.installationReceiptPath
  if((Hash-B $newReceiptBytes) -cne $proof.installationReceiptSha256){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_SHA_STOP'}
  $newReceipt=[Text.Encoding]::UTF8.GetString($newReceiptBytes)|ConvertFrom-Json
  $scope=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if($proof.schema -cne 'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V2' -or
   $proof.nativePolicySha256 -cne (Hash-B ([Text.Encoding]::UTF8.GetBytes(($scope.policy|ConvertTo-Json -Depth 30 -Compress)))) -or
   (ConvertTo-Json -InputObject $proof.policy -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $scope.policy -Depth 30 -Compress) -or
   $proof.previousReceiptSha256 -cne $OldReceipt -or
   $proof.previousEffectKey -cne '897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65' -or
   $newReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V2' -or
   $newReceipt.nativePolicySha256 -cne $proof.nativePolicySha256 -or
   $newReceipt.installationRequestId -cne $proof.installationRequestId -or
   $newReceipt.successorRequestId -cne $proof.successorRequestId -or
   $proof.successorRequestId -cne ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($scope.requestBytesBase64))|ConvertFrom-Json).requestId -or
   $newReceipt.previousReceiptSha256 -cne $OldReceipt -or
   $newReceipt.previousScopeSha256 -cne $OldScope -or $newReceipt.previousProofSha256 -cne $OldProof -or
   $newReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or $newReceipt.hosts.Count -ne 2){
   Stop-S 'NATIVE_SUCCESSOR_PROOF_SCOPE_STOP'
  }
  foreach($hostName in @('PC','DESKTOP-N62L0NG')){
   $rows=@($newReceipt.hosts|Where-Object {$_.host -ceq $hostName})
   if($rows.Count -ne 1 -or $rows[0].scopeSha256 -cne $NewScopeSha256 -or
    $rows[0].policySha256 -cne $proof.nativePolicySha256 -or $rows[0].status -cne 'SUCCESSOR_SCOPE_INSTALLED_VERIFIED' -or
    $rows[0].previousScopeSha256 -cne $OldScope -or $rows[0].previousProofSha256 -cne $OldProof -or
    $rows[0].aclVerified -ne $true -or $rows[0].independentOperatorVerified -ne $true -or
    $rows[0].originalClaimPreserved -ne $true -or $rows[0].successorClaimAbsent -ne $true -or
    $rows[0].backupVerified -ne $true){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_HOST_STOP'}
  }
  $claim=Resolve-SuccessorClaim $hn $scope $SuccessorClaimPath
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'}
  Check-OriginalClaim $hn
  $dest=Join-Path $root 'ci-native-writer-b-installed-proof.json'
  if(Test-Path -LiteralPath $dest){Stop-S 'NATIVE_SUCCESSOR_PROOF_EXISTS_STOP'}
  Write-Once $dest $proofBytes;Check-Acl $dest (File-Acl)
  if((Hash-B ([IO.File]::ReadAllBytes($dest))) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_READBACK_STOP'}
  $out=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_AND_PROOF_VERIFIED';scopeSha256=$NewScopeSha256;
   proofSha256=$NewProofSha256;previousScopeSha256=$OldScope;previousProofSha256=$OldProof;
   previousReceiptSha256=$OldReceipt;backupVerified=$true;aclVerified=$true;variablesChanged=$false;dispatched=$false}
  Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress)))
  Write-Output 'status=SUCCESSOR_SCOPE_AND_PROOF_VERIFIED;dispatched=false'
 }else{
  if(-not (Test-Path -LiteralPath $intent)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PREIMAGE_MISSING_STOP'}
  Check-PlainFile $intent 32768;Check-Acl $intent (File-Acl)
  $journal=Get-Content -LiteralPath $intent -Raw|ConvertFrom-Json
  if($journal.host -cne $hn -or $journal.beforeScopeSha256 -cne $OldScope -or
   $journal.afterScopeSha256 -cne $NewScopeSha256 -or -not $journal.requestId){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  Check-PlainFile $ScopeFile 131072
  $recoveryScopeBytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-B $recoveryScopeBytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_SCOPE_PACKAGE_SHA_STOP'}
  $recoveryScope=[Text.Encoding]::UTF8.GetString($recoveryScopeBytes)|ConvertFrom-Json
  $claim=Resolve-SuccessorClaim $hn $recoveryScope $SuccessorClaimPath
  if($journal.claimPath -cne $claim -or
   $journal.requestId -cne ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($recoveryScope.requestBytesBase64))|ConvertFrom-Json).requestId){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  Check-PlainPath ([IO.Path]::GetDirectoryName($claim))
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
  if(-not (Test-Path -LiteralPath $backup)){
   Check-OldRoot $root $hn
   if(Test-Path -LiteralPath $stage){
    Check-NewRoot $stage $hn
    $abandoned=$stage+'.abandoned'
    if(Test-Path -LiteralPath $abandoned){Stop-S 'NATIVE_SUCCESSOR_ABANDONED_STAGE_PATH_STOP'}
    [IO.Directory]::Move($stage,$abandoned)
   }
   [IO.File]::Delete($intent)
   $noEffect=[ordered]@{host=$hn;status='SUCCESSOR_NO_EFFECT_OLD_SCOPE_VERIFIED';restoredScopeSha256=$OldScope;
    variablesChanged=$false;dispatched=$false}
   Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($noEffect|ConvertTo-Json -Compress)))
   Write-Output 'status=SUCCESSOR_NO_EFFECT_OLD_SCOPE_VERIFIED;dispatched=false'
   exit 0
  }
  if($ProofFile -and (Test-Path -LiteralPath $ProofFile)){
   $candidateProof=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($ProofFile))|ConvertFrom-Json
   if($candidateProof.installationReceiptPath){
    $candidateReceipt=Remote-Json $candidateProof.installationReceiptPath
    if((Hash-B $candidateReceipt) -cne $candidateProof.installationReceiptSha256){
     Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_STATE_UNKNOWN_STOP'
    }
    Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_EXISTS_STOP'
   }
  }
  if(Test-Path -LiteralPath (Join-Path $root 'ci-native-writer-b-installed-proof.json')){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PROOF_EXISTS_STOP'}
  $failed=$root+'.rollback-failed'
  $newLocation=$null
  if(Test-Path -LiteralPath $root){
   Check-NewRoot $root $hn;$newLocation=$root
  }elseif(Test-Path -LiteralPath $stage){
   Check-NewRoot $stage $hn;$newLocation=$stage
  }
  if($null -ne $newLocation){
   if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_STOP'}
   [IO.Directory]::Move($newLocation,$failed)
  }
  Check-OldRoot $backup $hn
  if(Test-Path -LiteralPath $root){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_ROOT_OCCUPIED_STOP'}
  [IO.Directory]::Move($backup,$root);Check-OldRoot $root $hn
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScope;variablesChanged=$false;dispatched=$false}
  Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $code=[string]$_.Exception.Message
 if($code -notmatch '^NATIVE_[A-Z_]+$'){$code='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$code)
 exit 1
}finally{
 if($held -and $mutex){$mutex.ReleaseMutex()}
 if($mutex){$mutex.Dispose()}
}
 -or $p.sourceWorkflowBlobSha -notmatch '^[a-f0-9]{40}
  $rq.schema -cne 'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1' -or
  $rq.requestId -in $OldRequestIds -or
  $rq.requestId -notmatch '^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' -or
  $rq.chatId -cne 'a67cd0f6-508a-4a73-87e3-88174bd8e52e' -or
  $rq.operation -cne 'pc-writer-source-install' -or $rq.controlRepository -cne $Repo -or
  $rq.approvalManifestPath -cne 'approvals/writer-updates/us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json' -or
  $rq.approvalManifestSha256 -cne 'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda'){
  Stop-S 'NATIVE_SUCCESSOR_NEW_EFFECT_STOP'
 }
 $ob=Get-Content -LiteralPath $obFile -Raw|ConvertFrom-Json
 $obPath=Join-Path $path 'installation-observation.json'
 Check-Acl $obPath (File-Acl)
 if($ob.host -cne $hn -or $ob.scopeSha256 -cne $NewScopeSha256 -or
  $ob.previousScopeSha256 -cne $OldScope -or $ob.backupVerified -ne $true -or $ob.aclVerified -ne $true){
  Stop-S 'NATIVE_SUCCESSOR_NEW_OBSERVATION_STOP'
 }
}
function Check-Transition([string]$oldPath,[string]$newPath){
 $old=Get-Content -LiteralPath (Join-Path $oldPath 'ci-native-writer-b-approved.json') -Raw|ConvertFrom-Json
 $new=Get-Content -LiteralPath (Join-Path $newPath 'ci-native-writer-b-approved.json') -Raw|ConvertFrom-Json
 $mutable=@('approvedRequestSha256','policyRevision','nativeWriterBControlSha','nativeWriterBAdapterSha256','sourceHeadSha','sourceWorkflowBlobSha')
 if($old.approvalBytesBase64 -cne $new.approvalBytesBase64 -or
  @($old.policy.PSObject.Properties).Count -ne @($new.policy.PSObject.Properties).Count){Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'}
 foreach($prop in $old.policy.PSObject.Properties){
  $match=@($new.policy.PSObject.Properties|Where-Object {$_.Name -ceq $prop.Name})
  if($match.Count -ne 1){Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'}
  if($prop.Name -notin $mutable -and
   (ConvertTo-Json -InputObject $prop.Value -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $match[0].Value -Depth 30 -Compress)){
   Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'
  }
 }
 $before=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($old.requestBytesBase64))|ConvertFrom-Json
 $after=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($new.requestBytesBase64))|ConvertFrom-Json
 $after.requestId=$before.requestId
 if((ConvertTo-Json -InputObject $before -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $after -Depth 30 -Compress)){
  Stop-S 'NATIVE_SUCCESSOR_REQUEST_DRIFT_STOP'
 }
}
try{
 if($Mode -eq 'InstallProof' -and (-not $ProofFile -or -not $NewProofSha256)){Stop-S 'NATIVE_SUCCESSOR_PROOF_INPUT_REQUIRED_STOP'}
 $hn=Owner-Host
 $root=if($hn -eq 'PC'){'E:\ZGmini\data\pc-writer\ci-native'}else{'C:\ProgramData\ZGMINI-CI\NativeWriterBPolicy'}
 Check-PlainPath ([IO.Path]::GetDirectoryName($root))
 $OutputFile=[IO.Path]::GetFullPath($OutputFile);Check-PlainPath ([IO.Path]::GetDirectoryName($OutputFile))
 if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_OUTPUT_EXISTS_STOP'}
 $ms=[Security.AccessControl.MutexSecurity]::new();$ms.SetAccessRuleProtection($true,$false)
 $ms.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($sid in @('S-1-5-18','S-1-5-32-544')){
  [void]$ms.AddAccessRule([Security.AccessControl.MutexAccessRule]::new(
   [Security.Principal.SecurityIdentifier]::new($sid),[Security.AccessControl.MutexRights]::FullControl,
   [Security.AccessControl.AccessControlType]::Allow))
 }
 $created=$false;$mutex=[Threading.Mutex]::new($false,'Global\ZGMINI-NativeWriterB-4135-SuccessorOwner',[ref]$created,$ms)
 if($mutex.GetAccessControl().GetSecurityDescriptorSddlForm('Access,Owner') -cne $ms.GetSecurityDescriptorSddlForm('Access,Owner')){Stop-S 'NATIVE_SUCCESSOR_MUTEX_ACL_STOP'}
 try{$held=$mutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$held=$true;Stop-S 'NATIVE_SUCCESSOR_ABANDONED_MUTEX_STOP'}
 if(-not $held){Stop-S 'NATIVE_SUCCESSOR_BUSY_STOP'}
 $prior=Remote-Json $OldReceiptPath
 if((Hash-B $prior) -cne $OldReceipt){Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_SHA_STOP'}
 $priorReceipt=[Text.Encoding]::UTF8.GetString($prior)|ConvertFrom-Json
 if($priorReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1' -or
  $priorReceipt.successorRequestId -cne '310c8035-7cbb-4158-afde-f759a95c852b' -or
  $priorReceipt.nativePolicySha256 -cne $OldPolicy -or
  $priorReceipt.requestSha256 -cne 'fce8e1a74e219d7ea3cb1bd19f670ac173bd9a418d491f1944cf30c4a752390d' -or
  $priorReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or $priorReceipt.hosts.Count -ne 2){
  Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_EFFECT_STOP'
 }
 foreach($hostName in @('PC','DESKTOP-N62L0NG')){
  $hr=@($priorReceipt.hosts|Where-Object {$_.host -ceq $hostName})
  if($hr.Count -ne 1 -or $hr[0].status -cne 'SUCCESSOR_SCOPE_INSTALLED_VERIFIED' -or
   $hr[0].scopeSha256 -cne $OldScope -or $hr[0].policySha256 -cne $OldPolicy -or
   $hr[0].aclVerified -ne $true -or $hr[0].backupVerified -ne $true -or
   $hr[0].independentOperatorVerified -ne $true){
   Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_HOST_STOP'
  }
 }
 Check-RunnerIdentity $hn
 Check-OriginalClaim $hn
 $backup=$root+'.successor-backup-'+$OldScope
 $stage=$root+'.successor-stage-'+$NewScopeSha256
 $intent=$root+'.successor-intent-'+$OldScope+'.json'
 if($Mode -eq 'Swap'){
  if((Test-Path -LiteralPath $intent) -or (Test-Path -LiteralPath $backup) -or (Test-Path -LiteralPath $stage)){
   Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'
  }
  Check-OldRoot $root $hn
  Check-PlainFile $ScopeFile 131072
  $bytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-B $bytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_SCOPE_PACKAGE_SHA_STOP'}
  $new=[Text.Encoding]::UTF8.GetString($bytes)|ConvertFrom-Json
  $rq=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($new.requestBytesBase64))|ConvertFrom-Json
  $claim=Resolve-SuccessorClaim $hn $new $SuccessorClaimPath
  Check-PlainPath ([IO.Path]::GetDirectoryName($claim))
  if(Test-Path -LiteralPath $claim){
   Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'
  }
  [void][IO.Directory]::CreateDirectory($stage,(Dir-Acl 'ReadAndExecute'))
  Write-Once (Join-Path $stage 'ci-native-writer-b-approved.json') $bytes
  $policySha=Hash-B ([Text.Encoding]::UTF8.GetBytes(($new.policy|ConvertTo-Json -Depth 30 -Compress)))
  $obs=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_INSTALLED_VERIFIED';scopeSha256=$NewScopeSha256;
   previousScopeSha256=$OldScope;previousProofSha256=$OldProof;policySha256=$policySha;
   aclVerified=$true;independentOperatorVerified=$true;originalClaimPreserved=$true;successorClaimAbsent=$true;
   backupVerified=$true;aclSha256=(Hash-B ([Text.Encoding]::UTF8.GetBytes((Get-Acl -LiteralPath $stage).Sddl)));
   observedAt=[DateTime]::UtcNow.ToString('o')}
  $obsBytes=[Text.Encoding]::UTF8.GetBytes(($obs|ConvertTo-Json -Compress))
  Write-Once (Join-Path $stage 'installation-observation.json') $obsBytes
  Check-NewRoot $stage $hn
  Check-Transition $root $stage
  $journal=[ordered]@{schema='ZGMINI_NATIVE_POLICY_SUCCESSOR_SWAP_INTENT_V1';host=$hn;
   beforeScopeSha256=$OldScope;afterScopeSha256=$NewScopeSha256;backup=$backup;stage=$stage;requestId=$rq.requestId;
   claimPath=$claim;
   priorProofSha256=$OldProof;priorReceiptSha256=$OldReceipt;createdAt=[DateTime]::UtcNow.ToString('o')}
  Write-Once $intent ([Text.Encoding]::UTF8.GetBytes(($journal|ConvertTo-Json -Compress)))
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_CHANGED_BEFORE_SWAP_STOP'}
  [IO.Directory]::Move($root,$backup)
  try{
   [IO.Directory]::Move($stage,$root);Check-NewRoot $root $hn;Check-OldRoot $backup $hn
   Check-OriginalClaim $hn
   if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'}
   Write-Once $OutputFile $obsBytes
   if((Hash-B ([IO.File]::ReadAllBytes($OutputFile))) -cne (Hash-B $obsBytes)){Stop-S 'NATIVE_SUCCESSOR_REPORT_READBACK_STOP'}
  }catch{
   try{
    if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_RESULT_UNKNOWN_STOP'}
    Check-OriginalClaim $hn
    if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
    if(Test-Path -LiteralPath $root){
     Check-NewRoot $root $hn;$failed=$root+'.failed'
     if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_FAILED_PATH_EXISTS_STOP'}
     [IO.Directory]::Move($root,$failed)
    }
    if(Test-Path -LiteralPath $backup){Check-OldRoot $backup $hn;[IO.Directory]::Move($backup,$root)}
    Check-OldRoot $root $hn
   }catch{Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
   Stop-S 'NATIVE_SUCCESSOR_RESTORED_STOP'
  }
  Write-Output 'status=SUCCESSOR_SCOPE_INSTALLED_VERIFIED;proofInstalled=false;dispatched=false'
 }elseif($Mode -eq 'InstallProof'){
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_SWAP_PREIMAGE_MISSING_STOP'}
  Check-OldRoot $backup $hn;Check-NewRoot $root $hn;Check-Transition $backup $root
  $pi=Get-Item -LiteralPath $ProofFile -Force
  if($pi.PSIsContainer -or ($pi.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $pi.Length -gt 65536){Stop-S 'NATIVE_SUCCESSOR_PROOF_FILE_STOP'}
  $proofBytes=[IO.File]::ReadAllBytes($ProofFile)
  if((Hash-B $proofBytes) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_PACKAGE_SHA_STOP'}
  $proof=[Text.Encoding]::UTF8.GetString($proofBytes)|ConvertFrom-Json
  $newReceiptBytes=Remote-Json $proof.installationReceiptPath
  if((Hash-B $newReceiptBytes) -cne $proof.installationReceiptSha256){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_SHA_STOP'}
  $newReceipt=[Text.Encoding]::UTF8.GetString($newReceiptBytes)|ConvertFrom-Json
  $scope=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if($proof.schema -cne 'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V2' -or
   $proof.nativePolicySha256 -cne (Hash-B ([Text.Encoding]::UTF8.GetBytes(($scope.policy|ConvertTo-Json -Depth 30 -Compress)))) -or
   (ConvertTo-Json -InputObject $proof.policy -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $scope.policy -Depth 30 -Compress) -or
   $proof.previousReceiptSha256 -cne $OldReceipt -or
   $proof.previousEffectKey -cne '897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65' -or
   $newReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V2' -or
   $newReceipt.nativePolicySha256 -cne $proof.nativePolicySha256 -or
   $newReceipt.installationRequestId -cne $proof.installationRequestId -or
   $newReceipt.successorRequestId -cne $proof.successorRequestId -or
   $proof.successorRequestId -cne ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($scope.requestBytesBase64))|ConvertFrom-Json).requestId -or
   $newReceipt.previousReceiptSha256 -cne $OldReceipt -or
   $newReceipt.previousScopeSha256 -cne $OldScope -or $newReceipt.previousProofSha256 -cne $OldProof -or
   $newReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or $newReceipt.hosts.Count -ne 2){
   Stop-S 'NATIVE_SUCCESSOR_PROOF_SCOPE_STOP'
  }
  foreach($hostName in @('PC','DESKTOP-N62L0NG')){
   $rows=@($newReceipt.hosts|Where-Object {$_.host -ceq $hostName})
   if($rows.Count -ne 1 -or $rows[0].scopeSha256 -cne $NewScopeSha256 -or
    $rows[0].policySha256 -cne $proof.nativePolicySha256 -or $rows[0].status -cne 'SUCCESSOR_SCOPE_INSTALLED_VERIFIED' -or
    $rows[0].previousScopeSha256 -cne $OldScope -or $rows[0].previousProofSha256 -cne $OldProof -or
    $rows[0].aclVerified -ne $true -or $rows[0].independentOperatorVerified -ne $true -or
    $rows[0].originalClaimPreserved -ne $true -or $rows[0].successorClaimAbsent -ne $true -or
    $rows[0].backupVerified -ne $true){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_HOST_STOP'}
  }
  $claim=Resolve-SuccessorClaim $hn $scope $SuccessorClaimPath
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'}
  Check-OriginalClaim $hn
  $dest=Join-Path $root 'ci-native-writer-b-installed-proof.json'
  if(Test-Path -LiteralPath $dest){Stop-S 'NATIVE_SUCCESSOR_PROOF_EXISTS_STOP'}
  Write-Once $dest $proofBytes;Check-Acl $dest (File-Acl)
  if((Hash-B ([IO.File]::ReadAllBytes($dest))) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_READBACK_STOP'}
  $out=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_AND_PROOF_VERIFIED';scopeSha256=$NewScopeSha256;
   proofSha256=$NewProofSha256;previousScopeSha256=$OldScope;previousProofSha256=$OldProof;
   previousReceiptSha256=$OldReceipt;backupVerified=$true;aclVerified=$true;variablesChanged=$false;dispatched=$false}
  Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress)))
  Write-Output 'status=SUCCESSOR_SCOPE_AND_PROOF_VERIFIED;dispatched=false'
 }else{
  if(-not (Test-Path -LiteralPath $intent)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PREIMAGE_MISSING_STOP'}
  Check-PlainFile $intent 32768;Check-Acl $intent (File-Acl)
  $journal=Get-Content -LiteralPath $intent -Raw|ConvertFrom-Json
  if($journal.host -cne $hn -or $journal.beforeScopeSha256 -cne $OldScope -or
   $journal.afterScopeSha256 -cne $NewScopeSha256 -or -not $journal.requestId){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  Check-PlainFile $ScopeFile 131072
  $recoveryScopeBytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-B $recoveryScopeBytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_SCOPE_PACKAGE_SHA_STOP'}
  $recoveryScope=[Text.Encoding]::UTF8.GetString($recoveryScopeBytes)|ConvertFrom-Json
  $claim=Resolve-SuccessorClaim $hn $recoveryScope $SuccessorClaimPath
  if($journal.claimPath -cne $claim -or
   $journal.requestId -cne ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($recoveryScope.requestBytesBase64))|ConvertFrom-Json).requestId){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  Check-PlainPath ([IO.Path]::GetDirectoryName($claim))
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
  if(-not (Test-Path -LiteralPath $backup)){
   Check-OldRoot $root $hn
   if(Test-Path -LiteralPath $stage){
    Check-NewRoot $stage $hn
    $abandoned=$stage+'.abandoned'
    if(Test-Path -LiteralPath $abandoned){Stop-S 'NATIVE_SUCCESSOR_ABANDONED_STAGE_PATH_STOP'}
    [IO.Directory]::Move($stage,$abandoned)
   }
   [IO.File]::Delete($intent)
   $noEffect=[ordered]@{host=$hn;status='SUCCESSOR_NO_EFFECT_OLD_SCOPE_VERIFIED';restoredScopeSha256=$OldScope;
    variablesChanged=$false;dispatched=$false}
   Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($noEffect|ConvertTo-Json -Compress)))
   Write-Output 'status=SUCCESSOR_NO_EFFECT_OLD_SCOPE_VERIFIED;dispatched=false'
   exit 0
  }
  if($ProofFile -and (Test-Path -LiteralPath $ProofFile)){
   $candidateProof=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($ProofFile))|ConvertFrom-Json
   if($candidateProof.installationReceiptPath){
    $candidateReceipt=Remote-Json $candidateProof.installationReceiptPath
    if((Hash-B $candidateReceipt) -cne $candidateProof.installationReceiptSha256){
     Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_STATE_UNKNOWN_STOP'
    }
    Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_EXISTS_STOP'
   }
  }
  if(Test-Path -LiteralPath (Join-Path $root 'ci-native-writer-b-installed-proof.json')){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PROOF_EXISTS_STOP'}
  $failed=$root+'.rollback-failed'
  $newLocation=$null
  if(Test-Path -LiteralPath $root){
   Check-NewRoot $root $hn;$newLocation=$root
  }elseif(Test-Path -LiteralPath $stage){
   Check-NewRoot $stage $hn;$newLocation=$stage
  }
  if($null -ne $newLocation){
   if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_STOP'}
   [IO.Directory]::Move($newLocation,$failed)
  }
  Check-OldRoot $backup $hn
  if(Test-Path -LiteralPath $root){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_ROOT_OCCUPIED_STOP'}
  [IO.Directory]::Move($backup,$root);Check-OldRoot $root $hn
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScope;variablesChanged=$false;dispatched=$false}
  Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $code=[string]$_.Exception.Message
 if($code -notmatch '^NATIVE_[A-Z_]+$'){$code='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$code)
 exit 1
}finally{
 if($held -and $mutex){$mutex.ReleaseMutex()}
 if($mutex){$mutex.Dispose()}
}
 -or
  $rq.schema -cne 'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1' -or
  $rq.requestId -in $OldRequestIds -or
  $rq.requestId -notmatch '^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' -or
  $rq.chatId -cne 'a67cd0f6-508a-4a73-87e3-88174bd8e52e' -or
  $rq.operation -cne 'pc-writer-source-install' -or $rq.controlRepository -cne $Repo -or
  $rq.approvalManifestPath -cne 'approvals/writer-updates/us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json' -or
  $rq.approvalManifestSha256 -cne 'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda'){
  Stop-S 'NATIVE_SUCCESSOR_NEW_EFFECT_STOP'
 }
 $ob=Get-Content -LiteralPath $obFile -Raw|ConvertFrom-Json
 $obPath=Join-Path $path 'installation-observation.json'
 Check-Acl $obPath (File-Acl)
 if($ob.host -cne $hn -or $ob.scopeSha256 -cne $NewScopeSha256 -or
  $ob.previousScopeSha256 -cne $OldScope -or $ob.backupVerified -ne $true -or $ob.aclVerified -ne $true){
  Stop-S 'NATIVE_SUCCESSOR_NEW_OBSERVATION_STOP'
 }
}
function Check-Transition([string]$oldPath,[string]$newPath){
 $old=Get-Content -LiteralPath (Join-Path $oldPath 'ci-native-writer-b-approved.json') -Raw|ConvertFrom-Json
 $new=Get-Content -LiteralPath (Join-Path $newPath 'ci-native-writer-b-approved.json') -Raw|ConvertFrom-Json
 $mutable=@('approvedRequestSha256','policyRevision','nativeWriterBControlSha','nativeWriterBAdapterSha256','sourceHeadSha','sourceWorkflowBlobSha')
 if($old.approvalBytesBase64 -cne $new.approvalBytesBase64 -or
  @($old.policy.PSObject.Properties).Count -ne @($new.policy.PSObject.Properties).Count){Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'}
 foreach($prop in $old.policy.PSObject.Properties){
  $match=@($new.policy.PSObject.Properties|Where-Object {$_.Name -ceq $prop.Name})
  if($match.Count -ne 1){Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'}
  if($prop.Name -notin $mutable -and
   (ConvertTo-Json -InputObject $prop.Value -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $match[0].Value -Depth 30 -Compress)){
   Stop-S 'NATIVE_SUCCESSOR_POLICY_DRIFT_STOP'
  }
 }
 $before=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($old.requestBytesBase64))|ConvertFrom-Json
 $after=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($new.requestBytesBase64))|ConvertFrom-Json
 $after.requestId=$before.requestId
 if((ConvertTo-Json -InputObject $before -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $after -Depth 30 -Compress)){
  Stop-S 'NATIVE_SUCCESSOR_REQUEST_DRIFT_STOP'
 }
}
try{
 if($Mode -eq 'InstallProof' -and (-not $ProofFile -or -not $NewProofSha256)){Stop-S 'NATIVE_SUCCESSOR_PROOF_INPUT_REQUIRED_STOP'}
 $hn=Owner-Host
 $root=if($hn -eq 'PC'){'E:\ZGmini\data\pc-writer\ci-native'}else{'C:\ProgramData\ZGMINI-CI\NativeWriterBPolicy'}
 Check-PlainPath ([IO.Path]::GetDirectoryName($root))
 $OutputFile=[IO.Path]::GetFullPath($OutputFile);Check-PlainPath ([IO.Path]::GetDirectoryName($OutputFile))
 if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_OUTPUT_EXISTS_STOP'}
 $ms=[Security.AccessControl.MutexSecurity]::new();$ms.SetAccessRuleProtection($true,$false)
 $ms.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($sid in @('S-1-5-18','S-1-5-32-544')){
  [void]$ms.AddAccessRule([Security.AccessControl.MutexAccessRule]::new(
   [Security.Principal.SecurityIdentifier]::new($sid),[Security.AccessControl.MutexRights]::FullControl,
   [Security.AccessControl.AccessControlType]::Allow))
 }
 $created=$false;$mutex=[Threading.Mutex]::new($false,'Global\ZGMINI-NativeWriterB-4135-SuccessorOwner',[ref]$created,$ms)
 if($mutex.GetAccessControl().GetSecurityDescriptorSddlForm('Access,Owner') -cne $ms.GetSecurityDescriptorSddlForm('Access,Owner')){Stop-S 'NATIVE_SUCCESSOR_MUTEX_ACL_STOP'}
 try{$held=$mutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$held=$true;Stop-S 'NATIVE_SUCCESSOR_ABANDONED_MUTEX_STOP'}
 if(-not $held){Stop-S 'NATIVE_SUCCESSOR_BUSY_STOP'}
 $prior=Remote-Json $OldReceiptPath
 if((Hash-B $prior) -cne $OldReceipt){Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_SHA_STOP'}
 $priorReceipt=[Text.Encoding]::UTF8.GetString($prior)|ConvertFrom-Json
 if($priorReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1' -or
  $priorReceipt.successorRequestId -cne '310c8035-7cbb-4158-afde-f759a95c852b' -or
  $priorReceipt.nativePolicySha256 -cne $OldPolicy -or
  $priorReceipt.requestSha256 -cne 'fce8e1a74e219d7ea3cb1bd19f670ac173bd9a418d491f1944cf30c4a752390d' -or
  $priorReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or $priorReceipt.hosts.Count -ne 2){
  Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_EFFECT_STOP'
 }
 foreach($hostName in @('PC','DESKTOP-N62L0NG')){
  $hr=@($priorReceipt.hosts|Where-Object {$_.host -ceq $hostName})
  if($hr.Count -ne 1 -or $hr[0].status -cne 'SUCCESSOR_SCOPE_INSTALLED_VERIFIED' -or
   $hr[0].scopeSha256 -cne $OldScope -or $hr[0].policySha256 -cne $OldPolicy -or
   $hr[0].aclVerified -ne $true -or $hr[0].backupVerified -ne $true -or
   $hr[0].independentOperatorVerified -ne $true){
   Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_HOST_STOP'
  }
 }
 Check-RunnerIdentity $hn
 Check-OriginalClaim $hn
 $backup=$root+'.successor-backup-'+$OldScope
 $stage=$root+'.successor-stage-'+$NewScopeSha256
 $intent=$root+'.successor-intent-'+$OldScope+'.json'
 if($Mode -eq 'Swap'){
  if((Test-Path -LiteralPath $intent) -or (Test-Path -LiteralPath $backup) -or (Test-Path -LiteralPath $stage)){
   Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'
  }
  Check-OldRoot $root $hn
  Check-PlainFile $ScopeFile 131072
  $bytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-B $bytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_SCOPE_PACKAGE_SHA_STOP'}
  $new=[Text.Encoding]::UTF8.GetString($bytes)|ConvertFrom-Json
  $rq=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($new.requestBytesBase64))|ConvertFrom-Json
  $claim=Resolve-SuccessorClaim $hn $new $SuccessorClaimPath
  Check-PlainPath ([IO.Path]::GetDirectoryName($claim))
  if(Test-Path -LiteralPath $claim){
   Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'
  }
  [void][IO.Directory]::CreateDirectory($stage,(Dir-Acl 'ReadAndExecute'))
  Write-Once (Join-Path $stage 'ci-native-writer-b-approved.json') $bytes
  $policySha=Hash-B ([Text.Encoding]::UTF8.GetBytes(($new.policy|ConvertTo-Json -Depth 30 -Compress)))
  $obs=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_INSTALLED_VERIFIED';scopeSha256=$NewScopeSha256;
   previousScopeSha256=$OldScope;previousProofSha256=$OldProof;policySha256=$policySha;
   aclVerified=$true;independentOperatorVerified=$true;originalClaimPreserved=$true;successorClaimAbsent=$true;
   backupVerified=$true;aclSha256=(Hash-B ([Text.Encoding]::UTF8.GetBytes((Get-Acl -LiteralPath $stage).Sddl)));
   observedAt=[DateTime]::UtcNow.ToString('o')}
  $obsBytes=[Text.Encoding]::UTF8.GetBytes(($obs|ConvertTo-Json -Compress))
  Write-Once (Join-Path $stage 'installation-observation.json') $obsBytes
  Check-NewRoot $stage $hn
  Check-Transition $root $stage
  $journal=[ordered]@{schema='ZGMINI_NATIVE_POLICY_SUCCESSOR_SWAP_INTENT_V1';host=$hn;
   beforeScopeSha256=$OldScope;afterScopeSha256=$NewScopeSha256;backup=$backup;stage=$stage;requestId=$rq.requestId;
   claimPath=$claim;
   priorProofSha256=$OldProof;priorReceiptSha256=$OldReceipt;createdAt=[DateTime]::UtcNow.ToString('o')}
  Write-Once $intent ([Text.Encoding]::UTF8.GetBytes(($journal|ConvertTo-Json -Compress)))
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_CHANGED_BEFORE_SWAP_STOP'}
  [IO.Directory]::Move($root,$backup)
  try{
   [IO.Directory]::Move($stage,$root);Check-NewRoot $root $hn;Check-OldRoot $backup $hn
   Check-OriginalClaim $hn
   if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'}
   Write-Once $OutputFile $obsBytes
   if((Hash-B ([IO.File]::ReadAllBytes($OutputFile))) -cne (Hash-B $obsBytes)){Stop-S 'NATIVE_SUCCESSOR_REPORT_READBACK_STOP'}
  }catch{
   try{
    if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_RESULT_UNKNOWN_STOP'}
    Check-OriginalClaim $hn
    if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
    if(Test-Path -LiteralPath $root){
     Check-NewRoot $root $hn;$failed=$root+'.failed'
     if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_FAILED_PATH_EXISTS_STOP'}
     [IO.Directory]::Move($root,$failed)
    }
    if(Test-Path -LiteralPath $backup){Check-OldRoot $backup $hn;[IO.Directory]::Move($backup,$root)}
    Check-OldRoot $root $hn
   }catch{Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
   Stop-S 'NATIVE_SUCCESSOR_RESTORED_STOP'
  }
  Write-Output 'status=SUCCESSOR_SCOPE_INSTALLED_VERIFIED;proofInstalled=false;dispatched=false'
 }elseif($Mode -eq 'InstallProof'){
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_SWAP_PREIMAGE_MISSING_STOP'}
  Check-OldRoot $backup $hn;Check-NewRoot $root $hn;Check-Transition $backup $root
  $pi=Get-Item -LiteralPath $ProofFile -Force
  if($pi.PSIsContainer -or ($pi.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $pi.Length -gt 65536){Stop-S 'NATIVE_SUCCESSOR_PROOF_FILE_STOP'}
  $proofBytes=[IO.File]::ReadAllBytes($ProofFile)
  if((Hash-B $proofBytes) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_PACKAGE_SHA_STOP'}
  $proof=[Text.Encoding]::UTF8.GetString($proofBytes)|ConvertFrom-Json
  $newReceiptBytes=Remote-Json $proof.installationReceiptPath
  if((Hash-B $newReceiptBytes) -cne $proof.installationReceiptSha256){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_SHA_STOP'}
  $newReceipt=[Text.Encoding]::UTF8.GetString($newReceiptBytes)|ConvertFrom-Json
  $scope=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if($proof.schema -cne 'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V2' -or
   $proof.nativePolicySha256 -cne (Hash-B ([Text.Encoding]::UTF8.GetBytes(($scope.policy|ConvertTo-Json -Depth 30 -Compress)))) -or
   (ConvertTo-Json -InputObject $proof.policy -Depth 30 -Compress) -cne (ConvertTo-Json -InputObject $scope.policy -Depth 30 -Compress) -or
   $proof.previousReceiptSha256 -cne $OldReceipt -or
   $proof.previousEffectKey -cne '897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65' -or
   $newReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V2' -or
   $newReceipt.nativePolicySha256 -cne $proof.nativePolicySha256 -or
   $newReceipt.installationRequestId -cne $proof.installationRequestId -or
   $newReceipt.successorRequestId -cne $proof.successorRequestId -or
   $proof.successorRequestId -cne ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($scope.requestBytesBase64))|ConvertFrom-Json).requestId -or
   $newReceipt.previousReceiptSha256 -cne $OldReceipt -or
   $newReceipt.previousScopeSha256 -cne $OldScope -or $newReceipt.previousProofSha256 -cne $OldProof -or
   $newReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or $newReceipt.hosts.Count -ne 2){
   Stop-S 'NATIVE_SUCCESSOR_PROOF_SCOPE_STOP'
  }
  foreach($hostName in @('PC','DESKTOP-N62L0NG')){
   $rows=@($newReceipt.hosts|Where-Object {$_.host -ceq $hostName})
   if($rows.Count -ne 1 -or $rows[0].scopeSha256 -cne $NewScopeSha256 -or
    $rows[0].policySha256 -cne $proof.nativePolicySha256 -or $rows[0].status -cne 'SUCCESSOR_SCOPE_INSTALLED_VERIFIED' -or
    $rows[0].previousScopeSha256 -cne $OldScope -or $rows[0].previousProofSha256 -cne $OldProof -or
    $rows[0].aclVerified -ne $true -or $rows[0].independentOperatorVerified -ne $true -or
    $rows[0].originalClaimPreserved -ne $true -or $rows[0].successorClaimAbsent -ne $true -or
    $rows[0].backupVerified -ne $true){Stop-S 'NATIVE_SUCCESSOR_RECEIPT_HOST_STOP'}
  }
  $claim=Resolve-SuccessorClaim $hn $scope $SuccessorClaimPath
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_STATE_STOP'}
  Check-OriginalClaim $hn
  $dest=Join-Path $root 'ci-native-writer-b-installed-proof.json'
  if(Test-Path -LiteralPath $dest){Stop-S 'NATIVE_SUCCESSOR_PROOF_EXISTS_STOP'}
  Write-Once $dest $proofBytes;Check-Acl $dest (File-Acl)
  if((Hash-B ([IO.File]::ReadAllBytes($dest))) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_READBACK_STOP'}
  $out=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_AND_PROOF_VERIFIED';scopeSha256=$NewScopeSha256;
   proofSha256=$NewProofSha256;previousScopeSha256=$OldScope;previousProofSha256=$OldProof;
   previousReceiptSha256=$OldReceipt;backupVerified=$true;aclVerified=$true;variablesChanged=$false;dispatched=$false}
  Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress)))
  Write-Output 'status=SUCCESSOR_SCOPE_AND_PROOF_VERIFIED;dispatched=false'
 }else{
  if(-not (Test-Path -LiteralPath $intent)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PREIMAGE_MISSING_STOP'}
  Check-PlainFile $intent 32768;Check-Acl $intent (File-Acl)
  $journal=Get-Content -LiteralPath $intent -Raw|ConvertFrom-Json
  if($journal.host -cne $hn -or $journal.beforeScopeSha256 -cne $OldScope -or
   $journal.afterScopeSha256 -cne $NewScopeSha256 -or -not $journal.requestId){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  Check-PlainFile $ScopeFile 131072
  $recoveryScopeBytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-B $recoveryScopeBytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_SCOPE_PACKAGE_SHA_STOP'}
  $recoveryScope=[Text.Encoding]::UTF8.GetString($recoveryScopeBytes)|ConvertFrom-Json
  $claim=Resolve-SuccessorClaim $hn $recoveryScope $SuccessorClaimPath
  if($journal.claimPath -cne $claim -or
   $journal.requestId -cne ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($recoveryScope.requestBytesBase64))|ConvertFrom-Json).requestId){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  Check-PlainPath ([IO.Path]::GetDirectoryName($claim))
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
  if(-not (Test-Path -LiteralPath $backup)){
   Check-OldRoot $root $hn
   if(Test-Path -LiteralPath $stage){
    Check-NewRoot $stage $hn
    $abandoned=$stage+'.abandoned'
    if(Test-Path -LiteralPath $abandoned){Stop-S 'NATIVE_SUCCESSOR_ABANDONED_STAGE_PATH_STOP'}
    [IO.Directory]::Move($stage,$abandoned)
   }
   [IO.File]::Delete($intent)
   $noEffect=[ordered]@{host=$hn;status='SUCCESSOR_NO_EFFECT_OLD_SCOPE_VERIFIED';restoredScopeSha256=$OldScope;
    variablesChanged=$false;dispatched=$false}
   Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($noEffect|ConvertTo-Json -Compress)))
   Write-Output 'status=SUCCESSOR_NO_EFFECT_OLD_SCOPE_VERIFIED;dispatched=false'
   exit 0
  }
  if($ProofFile -and (Test-Path -LiteralPath $ProofFile)){
   $candidateProof=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($ProofFile))|ConvertFrom-Json
   if($candidateProof.installationReceiptPath){
    $candidateReceipt=Remote-Json $candidateProof.installationReceiptPath
    if((Hash-B $candidateReceipt) -cne $candidateProof.installationReceiptSha256){
     Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_STATE_UNKNOWN_STOP'
    }
    Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_EXISTS_STOP'
   }
  }
  if(Test-Path -LiteralPath (Join-Path $root 'ci-native-writer-b-installed-proof.json')){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PROOF_EXISTS_STOP'}
  $failed=$root+'.rollback-failed'
  $newLocation=$null
  if(Test-Path -LiteralPath $root){
   Check-NewRoot $root $hn;$newLocation=$root
  }elseif(Test-Path -LiteralPath $stage){
   Check-NewRoot $stage $hn;$newLocation=$stage
  }
  if($null -ne $newLocation){
   if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_STOP'}
   [IO.Directory]::Move($newLocation,$failed)
  }
  Check-OldRoot $backup $hn
  if(Test-Path -LiteralPath $root){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_ROOT_OCCUPIED_STOP'}
  [IO.Directory]::Move($backup,$root);Check-OldRoot $root $hn
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScope;variablesChanged=$false;dispatched=$false}
  Write-Once $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $code=[string]$_.Exception.Message
 if($code -notmatch '^NATIVE_[A-Z_]+$'){$code='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$code)
 exit 1
}finally{
 if($held -and $mutex){$mutex.ReleaseMutex()}
 if($mutex){$mutex.Dispose()}
}
