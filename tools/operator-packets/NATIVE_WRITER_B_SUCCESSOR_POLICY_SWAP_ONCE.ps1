#Requires -Version 5.1
# Independent elevated Owner only. Never run in Actions or a Runner.
# Guarded activated #4135 successor swap, proof installation and explicit rollback.
param(
 [Parameter(Mandatory=$true)][ValidateSet('Swap','InstallProof','Recover')][string]$Mode,
 [Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{64}$')][string]$NewScopeSha256,
 [Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{64}$')][string]$NewProofSha256,
 [Parameter(Mandatory=$true)][ValidatePattern('^S-1-5-21-[0-9-]+$')][string]$RunnerSid,
 [Parameter(Mandatory=$true)][string]$ScopeFile,
 [Parameter(Mandatory=$true)][string]$ProofFile,
 [Parameter(Mandatory=$true)][string]$OutputFile,
 [string]$SuccessorClaimPath,
 [switch]$Apply
)
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$OldScopeSha='270193a4fd8b5ccd244bcd664cf3d5f2b4bdbba3a2008554b1ec213041f27e41'
$OldPolicySha='d16e0d0d80607afc3d899994fea0a8f8833c6a5c4b90989ffefdaa2d047841ec'
$OldProofSha='cb6b081441bc827ec9c5a9105cc2cf98bd57d881b4eb1b5b69dfd908856cf1a0'
$OldReceiptSha='a5243e0fe55c1bca18def241ec08a66eaac79ce099ac610f0512e56947f26c57'
$OldReceiptPath='results/native-policy-656f5fa9-5ba0-4b52-b70c-fc0c6e3576ab.json'
$OldRequestIds=@('db6a4814-d8ea-5343-9539-cf797835c231','d1e33802-9e86-4b4b-ae20-6cfdb0c2c2b8')
$repo='ansqhd5774-Choi/zgmini-pc-control'
$mutex=$null;$held=$false;$root=$null;$backup=$null;$stage=$null
function Stop-S([string]$code){throw $code}
function Hash-Bytes([byte[]]$bytes){
 $h=[Security.Cryptography.SHA256]::Create()
 try{return ([BitConverter]::ToString($h.ComputeHash($bytes))).Replace('-','').ToLowerInvariant()}finally{$h.Dispose()}
}
function New-DirAcl([string]$rights){
 $a=[Security.AccessControl.DirectorySecurity]::new()
 $a.SetAccessRuleProtection($true,$false)
 $a.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($s in @(@('S-1-5-18','FullControl'),@('S-1-5-32-544','FullControl'),@($RunnerSid,$rights))){
  $r=[Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($s[0]),
   [Security.AccessControl.FileSystemRights]$s[1],[Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit',
   [Security.AccessControl.PropagationFlags]::None,[Security.AccessControl.AccessControlType]::Allow)
  [void]$a.AddAccessRule($r)
 };return $a
}
function New-FileAcl {
 $a=[Security.AccessControl.FileSecurity]::new()
 $a.SetAccessRuleProtection($true,$false)
 $a.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($sid in @('S-1-5-18','S-1-5-32-544',$RunnerSid)){
  $rights=if($sid -eq $RunnerSid){[Security.AccessControl.FileSystemRights]::ReadAndExecute}else{[Security.AccessControl.FileSystemRights]::FullControl}
  [void]$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
   [Security.Principal.SecurityIdentifier]::new($sid),$rights,[Security.AccessControl.AccessControlType]::Allow))
 };return $a
}
function Exact-Acl([string]$p,$expected){
 $a=Get-Acl -LiteralPath $p
 if(-not $a.AreAccessRulesProtected -or $a.GetSecurityDescriptorSddlForm('Access,Owner') -cne $expected.GetSecurityDescriptorSddlForm('Access,Owner')){
  Stop-S 'NATIVE_SUCCESSOR_ACL_DRIFT_STOP'
 };return $a.GetSecurityDescriptorSddlForm('Access,Owner')
}
function Plain-Path([string]$p){
 for($c=[IO.Path]::GetFullPath($p);$c;$c=[IO.Path]::GetDirectoryName($c)){
  $i=Get-Item -LiteralPath $c -Force
  if(-not $i.PSIsContainer -or ($i.Attributes -band [IO.FileAttributes]::ReparsePoint)){Stop-S 'NATIVE_SUCCESSOR_PATH_ALIAS_STOP'}
 }
}
function Write-New([string]$p,[byte[]]$b,[bool]$protected=$true){
 if($protected){
  $f=[IO.FileStream]::new($p,[IO.FileMode]::CreateNew,[Security.AccessControl.FileSystemRights]::Write,
   [IO.FileShare]::None,4096,[IO.FileOptions]::WriteThrough,(New-FileAcl))
 }else{$f=[IO.FileStream]::new($p,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)}
 try{$f.Write($b,0,$b.Length);$f.Flush($true)}finally{$f.Dispose()}
}
function Require-OwnerAndHost {
 if($PSVersionTable.PSEdition -ne 'Desktop' -or -not $Apply -or $env:GITHUB_ACTIONS -or $env:RUNNER_NAME -or -not [Environment]::UserInteractive){
  Stop-S 'NATIVE_SUCCESSOR_INDEPENDENT_OWNER_REQUIRED_STOP'
 }
 $u=[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
 if(-not $u.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){Stop-S 'NATIVE_SUCCESSOR_ADMIN_REQUIRED_STOP'}
 $hn=[Environment]::MachineName.ToUpperInvariant()
 if($hn -notin @('PC','DESKTOP-N62L0NG')){Stop-S 'NATIVE_SUCCESSOR_HOST_STOP'}
 $gh=(Get-Command gh.exe -ErrorAction Stop).Source
 $who=& $gh api 'user';if($LASTEXITCODE -ne 0){Stop-S 'NATIVE_SUCCESSOR_OWNER_READ_STOP'}
 $identity=($who -join [Environment]::NewLine)|ConvertFrom-Json
 if($identity.id -ne 327938088 -or $identity.login -cne 'ansqhd5774-Choi'){Stop-S 'NATIVE_SUCCESSOR_OWNER_STOP'}
 $vars=& $gh api ('repos/'+$repo+'/actions/variables?per_page=100')
 if($LASTEXITCODE -ne 0){Stop-S 'NATIVE_SUCCESSOR_VARIABLE_READ_STOP'}
 $v=($vars -join [Environment]::NewLine)|ConvertFrom-Json
 if($v.total_count -ne @($v.variables).Count){Stop-S 'NATIVE_SUCCESSOR_VARIABLE_READ_STOP'}
 foreach($name in @('ZGMINI_CI_NATIVE_WRITER_B_ENABLED','ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED','ZGMINI_CI_NATIVE_WRITER_B_EXEC_ENABLED')){
  $x=@($v.variables|Where-Object {$_.name -ceq $name})
  if($x.Count -gt 1 -or ($x.Count -eq 1 -and $x[0].value -cne 'true')){Stop-S 'NATIVE_SUCCESSOR_VARIABLE_PREIMAGE_STOP'}
 };return $hn
}
function Read-RemotePriorReceipt {
 $gh=(Get-Command gh.exe -ErrorAction Stop).Source
 $t=& $gh api ('repos/'+$repo+'/contents/'+$OldReceiptPath+'?ref=main')
 if($LASTEXITCODE -ne 0){Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_READ_STOP'}
 $f=($t -join [Environment]::NewLine)|ConvertFrom-Json
 if($f.type -cne 'file' -or $f.path -cne $OldReceiptPath -or $f.encoding -cne 'base64'){Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_PATH_STOP'}
 $b=[Convert]::FromBase64String(($f.content -replace '\s',''))
 if((Hash-Bytes $b) -cne $OldReceiptSha){Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_SHA_STOP'}
 $r=[Text.Encoding]::UTF8.GetString($b)|ConvertFrom-Json
 if($r.schema -cne 'ZGMINI_NATIVE_POLICY_INSTALL_RECEIPT_V1' -or
  $r.requestId -cne 'db6a4814-d8ea-5343-9539-cf797835c231' -or
  $r.status -cne 'POLICY_INSTALLED_VERIFIED' -or
  $r.nativePolicySha256 -cne $OldPolicySha -or
  $r.requestSha256 -cne '15fe91a91915e10551698de38200ff7c1f354fdae61ce117248b31182c8f35fa' -or
  $r.hosts.Count -ne 2){
  Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_EFFECT_STOP'
 }
 foreach($expectedHost in @('PC','DESKTOP-N62L0NG')){
  $h=@($r.hosts|Where-Object {$_.host -ceq $expectedHost})
  if($h.Count -ne 1 -or $h[0].status -cne 'SCOPE_INSTALLED_VERIFIED' -or
   $h[0].scopeSha256 -cne $OldScopeSha -or $h[0].policySha256 -cne $OldPolicySha -or
   $h[0].aclVerified -ne $true -or $h[0].backupVerified -ne $true -or
   $h[0].independentOperatorVerified -ne $true){Stop-S 'NATIVE_SUCCESSOR_PRIOR_RECEIPT_HOST_STOP'}
 };return $b
}
function Verify-OldRoot([string]$candidate){
 Plain-Path $candidate
 [void](Exact-Acl $candidate (New-DirAcl 'ReadAndExecute'))
 $names=@(Get-ChildItem -LiteralPath $candidate -Force|ForEach-Object {$_.Name}|Sort-Object)
 if(($names -join '|') -cne 'ci-native-writer-b-approved.json|ci-native-writer-b-installed-proof.json|installation-observation.json'){
  Stop-S 'NATIVE_SUCCESSOR_OLD_ROOT_CONTENT_STOP'
 }
 $sp=Join-Path $candidate 'ci-native-writer-b-approved.json';$pp=Join-Path $candidate 'ci-native-writer-b-installed-proof.json'
 $sb=[IO.File]::ReadAllBytes($sp);$pb=[IO.File]::ReadAllBytes($pp)
 if((Hash-Bytes $sb) -cne $OldScopeSha -or (Hash-Bytes $pb) -cne $OldProofSha){Stop-S 'NATIVE_SUCCESSOR_OLD_SCOPE_PROOF_CAS_STOP'}
 [void](Exact-Acl $sp (New-FileAcl));[void](Exact-Acl $pp (New-FileAcl))
 $s=[Text.Encoding]::UTF8.GetString($sb)|ConvertFrom-Json;$p=$s.policy
 if((Hash-Bytes ([Text.Encoding]::UTF8.GetBytes(($p|ConvertTo-Json -Depth 30 -Compress)))) -cne $OldPolicySha){Stop-S 'NATIVE_SUCCESSOR_OLD_POLICY_STOP'}
 $proof=[Text.Encoding]::UTF8.GetString($pb)|ConvertFrom-Json
 if($proof.schema -cne 'ZGMINI_CI_NATIVE_POLICY_INSTALLED_PROOF_V1' -or
  $proof.nativePolicySha256 -cne $OldPolicySha -or $proof.installationReceiptSha256 -cne $OldReceiptSha -or
  $proof.installationReceiptPath -cne $OldReceiptPath){Stop-S 'NATIVE_SUCCESSOR_OLD_PROOF_STOP'}
 $ob=Get-Content -LiteralPath (Join-Path $candidate 'installation-observation.json') -Raw|ConvertFrom-Json
 if($ob.host -cne [Environment]::MachineName.ToUpperInvariant() -or $ob.scopeSha256 -cne $OldScopeSha -or
  $ob.policySha256 -cne $OldPolicySha -or $ob.aclVerified -ne $true){Stop-S 'NATIVE_SUCCESSOR_OLD_OBSERVATION_STOP'}
 return $sb
}
function Verify-NewScope([string]$candidate,[string]$hn){
 Plain-Path $candidate;[void](Exact-Acl $candidate (New-DirAcl 'ReadAndExecute'))
 $names=@(Get-ChildItem -LiteralPath $candidate -Force|ForEach-Object {$_.Name}|Sort-Object)
 if(($names -join '|') -cne 'ci-native-writer-b-approved.json|installation-observation.json'){Stop-S 'NATIVE_SUCCESSOR_NEW_ROOT_CONTENT_STOP'}
 $sp=Join-Path $candidate 'ci-native-writer-b-approved.json';$b=[IO.File]::ReadAllBytes($sp)
 if((Hash-Bytes $b) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_NEW_SCOPE_READBACK_STOP'}
 [void](Exact-Acl $sp (New-FileAcl))
 $s=[Text.Encoding]::UTF8.GetString($b)|ConvertFrom-Json;$p=$s.policy
 $approval=[Convert]::FromBase64String($s.approvalBytesBase64)
 $requestBytes=[Convert]::FromBase64String($s.requestBytesBase64)
 $rq=[Text.Encoding]::UTF8.GetString($requestBytes)|ConvertFrom-Json
 if((Hash-Bytes $approval) -cne 'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda' -or
  (Hash-Bytes $requestBytes) -cne $p.approvedRequestSha256 -or
  $s.schema -cne 'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1' -or
  $p.nativeWriterBControlMode -cne 'PINNED_CHECKOUT_V1' -or
  $p.effect -cne 'B_WRITER_SOURCE' -or $p.enabled -ne $true -or $p.nativeWriterBExecutionEnabled -ne $true -or
  $p.businessApprovalSha256 -cne 'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda' -or
  $p.policyRevision -cne $p.nativeWriterBControlSha -or
  $p.nativeWriterBControlSha -notmatch '^[a-f0-9]{40}
 $ob=Get-Content -LiteralPath (Join-Path $candidate 'installation-observation.json') -Raw|ConvertFrom-Json
 if($ob.host -cne $hn -or $ob.scopeSha256 -cne $NewScopeSha256 -or $ob.previousScopeSha256 -cne $OldScopeSha -or
  $ob.backupVerified -ne $true -or $ob.aclVerified -ne $true){Stop-S 'NATIVE_SUCCESSOR_NEW_OBSERVATION_STOP'}
}
try{
 $hn=Require-OwnerAndHost
 $root=if($hn -eq 'PC'){'E:\ZGmini\data\pc-writer\ci-native'}else{'C:\ProgramData\ZGMINI-CI\NativeWriterBPolicy'}
 $parent=[IO.Path]::GetDirectoryName($root);Plain-Path $parent
 $OutputFile=[IO.Path]::GetFullPath($OutputFile)
 Plain-Path ([IO.Path]::GetDirectoryName($OutputFile))
 if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_OUTPUT_EXISTS_STOP'}
 $sec=[Security.AccessControl.MutexSecurity]::new();$sec.SetAccessRuleProtection($true,$false)
 $sec.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($sid in @('S-1-5-18','S-1-5-32-544')){
  [void]$sec.AddAccessRule([Security.AccessControl.MutexAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),
   [Security.AccessControl.MutexRights]::FullControl,[Security.AccessControl.AccessControlType]::Allow))
 }
 $created=$false;$mutex=[Threading.Mutex]::new($false,'Global\ZGMINI-NativeWriterB-4135-SuccessorOwner',[ref]$created,$sec)
 if($mutex.GetAccessControl().GetSecurityDescriptorSddlForm('Access,Owner') -cne $sec.GetSecurityDescriptorSddlForm('Access,Owner')){Stop-S 'NATIVE_SUCCESSOR_MUTEX_ACL_STOP'}
 try{$held=$mutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$held=$true;Stop-S 'NATIVE_SUCCESSOR_ABANDONED_MUTEX_STOP'}
 if(-not $held){Stop-S 'NATIVE_SUCCESSOR_BUSY_STOP'}
 [void](Read-RemotePriorReceipt)
 $backup=$root+'.successor-backup-'+$OldScopeSha;$stage=$root+'.successor-stage-'+$NewScopeSha256
 $intent=$root+'.successor-intent.json'
 if($Mode -eq 'Swap'){
  if((Test-Path -LiteralPath $intent) -or (Test-Path -LiteralPath $backup) -or (Test-Path -LiteralPath $stage)){Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
  [void](Verify-OldRoot $root)
  $si=Get-Item -LiteralPath $ScopeFile -Force
  if($si.PSIsContainer -or ($si.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $si.Length -gt 131072){Stop-S 'NATIVE_SUCCESSOR_SCOPE_FILE_STOP'}
  $bytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-Bytes $bytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_PACKAGE_SCOPE_SHA_STOP'}
  $new=[Text.Encoding]::UTF8.GetString($bytes)|ConvertFrom-Json
  if($new.policy.approvedRequestSha256 -eq '15fe91a91915e10551698de38200ff7c1f354fdae61ce117248b31182c8f35fa'){Stop-S 'NATIVE_SUCCESSOR_REQUEST_REPLAY_STOP'}
  $newRequest=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($new.requestBytesBase64))|ConvertFrom-Json
  if(-not [IO.Path]::IsPathRooted($SuccessorClaimPath)){Stop-S 'NATIVE_SUCCESSOR_CLAIM_PATH_STOP'}
  $claim=[IO.Path]::GetFullPath($SuccessorClaimPath)
  if($hn -eq 'PC' -and -not $claim.StartsWith('E:\ZGmini\data\pc-writer\',[StringComparison]::OrdinalIgnoreCase)){Stop-S 'NATIVE_SUCCESSOR_CLAIM_PATH_STOP'}
  if($hn -eq 'DESKTOP-N62L0NG' -and -not $claim.StartsWith('C:\ProgramData\ZGMINI-CI\',[StringComparison]::OrdinalIgnoreCase)){Stop-S 'NATIVE_SUCCESSOR_CLAIM_PATH_STOP'}
  if(-not [IO.Path]::GetFileName($claim).Contains($newRequest.requestId)){Stop-S 'NATIVE_SUCCESSOR_CLAIM_ID_STOP'}
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_CLAIM_ALREADY_EXISTS_STOP'}
  [void][IO.Directory]::CreateDirectory($stage,(New-DirAcl 'ReadAndExecute'))
  Write-New (Join-Path $stage 'ci-native-writer-b-approved.json') $bytes
  $obs=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_INSTALLED_VERIFIED';scopeSha256=$NewScopeSha256;
   previousScopeSha256=$OldScopeSha;previousProofSha256=$OldProofSha;
   policySha256=(Hash-Bytes ([Text.Encoding]::UTF8.GetBytes(($new.policy|ConvertTo-Json -Depth 30 -Compress))));
   aclVerified=$true;independentOperatorVerified=$true;originalClaimPreserved=$true;successorClaimAbsent=$true;
   backupVerified=$true;observedAt=[DateTime]::UtcNow.ToString('o')}
  $obsBytes=[Text.Encoding]::UTF8.GetBytes(($obs|ConvertTo-Json -Compress))
  Write-New (Join-Path $stage 'installation-observation.json') $obsBytes
  Verify-NewScope $stage $hn
  $j=[ordered]@{schema='ZGMINI_NATIVE_POLICY_SUCCESSOR_SWAP_INTENT_V1';host=$hn;root=$root;backup=$backup;stage=$stage;
   beforeScopeSha256=$OldScopeSha;afterScopeSha256=$NewScopeSha256;priorProofSha256=$OldProofSha;
   priorReceiptSha256=$OldReceiptSha;createdAt=[DateTime]::UtcNow.ToString('o')}
  Write-New $intent ([Text.Encoding]::UTF8.GetBytes(($j|ConvertTo-Json -Compress)))
  [IO.Directory]::Move($root,$backup)
  try{
   [IO.Directory]::Move($stage,$root);Verify-NewScope $root $hn;[void](Verify-OldRoot $backup)
   Write-New $OutputFile $obsBytes $false
   if((Hash-Bytes ([IO.File]::ReadAllBytes($OutputFile))) -cne (Hash-Bytes $obsBytes)){Stop-S 'NATIVE_SUCCESSOR_REPORT_READBACK_STOP'}
  }catch{
   try{
    if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_RESULT_UNKNOWN_STOP'}
    if(Test-Path -LiteralPath $root){Verify-NewScope $root $hn;$failed=$root+'.failed';if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_FAILED_PATH_EXISTS_STOP'};[IO.Directory]::Move($root,$failed)}
    if(Test-Path -LiteralPath $backup){[void](Verify-OldRoot $backup);[IO.Directory]::Move($backup,$root)}
    [void](Verify-OldRoot $root)
   }catch{Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
   Stop-S 'NATIVE_SUCCESSOR_RESTORED_STOP'
  }
  Write-Output 'status=SUCCESSOR_SCOPE_INSTALLED_VERIFIED;proofInstalled=false;dispatched=false'
 }elseif($Mode -eq 'InstallProof'){
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_SWAP_PREIMAGE_MISSING_STOP'}
  [void](Verify-OldRoot $backup);Verify-NewScope $root $hn
  $pi=Get-Item -LiteralPath $ProofFile -Force
  if($pi.PSIsContainer -or ($pi.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $pi.Length -gt 65536){Stop-S 'NATIVE_SUCCESSOR_PROOF_FILE_STOP'}
  $pb=[IO.File]::ReadAllBytes($ProofFile)
  if((Hash-Bytes $pb) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_PACKAGE_SHA_STOP'}
  $proof=[Text.Encoding]::UTF8.GetString($pb)|ConvertFrom-Json
  if($proof.installationReceiptPath -notmatch '^results/native-policy-[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.json$'){
   Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_PATH_STOP'
  }
  $gh=(Get-Command gh.exe -ErrorAction Stop).Source
  $remoteText=& $gh api ('repos/'+$repo+'/contents/'+$proof.installationReceiptPath+'?ref=main')
  if($LASTEXITCODE -ne 0){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_READ_STOP'}
  $remote=($remoteText -join [Environment]::NewLine)|ConvertFrom-Json
  if($remote.type -cne 'file' -or $remote.path -cne $proof.installationReceiptPath -or $remote.encoding -cne 'base64'){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_PATH_STOP'}
  $remoteBytes=[Convert]::FromBase64String(($remote.content -replace '\s',''))
  if((Hash-Bytes $remoteBytes) -cne $proof.installationReceiptSha256){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_SHA_STOP'}
  $remoteReceipt=[Text.Encoding]::UTF8.GetString($remoteBytes)|ConvertFrom-Json
  if($remoteReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1' -or
   $remoteReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or
   $remoteReceipt.nativePolicySha256 -cne $proof.nativePolicySha256 -or
   $remoteReceipt.installationRequestId -cne $proof.installationRequestId -or
   $remoteReceipt.successorRequestId -cne $proof.successorRequestId -or
   $remoteReceipt.previousReceiptSha256 -cne $OldReceiptSha){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_EFFECT_STOP'}
  $scope=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if($proof.schema -cne 'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1' -or
   $proof.nativePolicySha256 -cne (Hash-Bytes ([Text.Encoding]::UTF8.GetBytes(($scope.policy|ConvertTo-Json -Depth 30 -Compress)))) -or
   $proof.policy.approvedRequestSha256 -cne $scope.policy.approvedRequestSha256 -or
   $proof.previousReceiptSha256 -cne $OldReceiptSha -or $proof.previousEffectKey -eq $null){Stop-S 'NATIVE_SUCCESSOR_PROOF_SCOPE_STOP'}
  $dest=Join-Path $root 'ci-native-writer-b-installed-proof.json'
  if(Test-Path -LiteralPath $dest){Stop-S 'NATIVE_SUCCESSOR_PROOF_EXISTS_STOP'}
  Write-New $dest $pb;[void](Exact-Acl $dest (New-FileAcl))
  if((Hash-Bytes ([IO.File]::ReadAllBytes($dest))) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_READBACK_STOP'}
  $out=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_AND_PROOF_VERIFIED';scopeSha256=$NewScopeSha256;proofSha256=$NewProofSha256;
   previousScopeSha256=$OldScopeSha;previousProofSha256=$OldProofSha;previousReceiptSha256=$OldReceiptSha;
   backupVerified=$true;aclVerified=$true;variablesChanged=$false;dispatched=$false}
  Write-New $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_SCOPE_AND_PROOF_VERIFIED;dispatched=false'
 }else{
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PREIMAGE_MISSING_STOP'}
  $j=Get-Content -LiteralPath $intent -Raw|ConvertFrom-Json
  if($j.host -cne $hn -or $j.beforeScopeSha256 -cne $OldScopeSha -or $j.afterScopeSha256 -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  $current=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if(-not [IO.Path]::IsPathRooted($SuccessorClaimPath)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
  $claim=[IO.Path]::GetFullPath($SuccessorClaimPath)
  if($hn -eq 'PC' -and -not $claim.StartsWith('E:\ZGmini\data\pc-writer\',[StringComparison]::OrdinalIgnoreCase)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
  if($hn -eq 'DESKTOP-N62L0NG' -and -not $claim.StartsWith('C:\ProgramData\ZGMINI-CI\',[StringComparison]::OrdinalIgnoreCase)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
  if(Test-Path -LiteralPath (Join-Path $root 'ci-native-writer-b-installed-proof.json')){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PROOF_ALREADY_INSTALLED_STOP'}
  if(Test-Path -LiteralPath $ProofFile){
   $candidateProof=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($ProofFile))|ConvertFrom-Json
   if($candidateProof.installationReceiptPath -match '^results/native-policy-[a-f0-9-]{36}\.json  Verify-NewScope $root $hn;[void](Verify-OldRoot $backup)
  $failed=$root+'.rollback-failed';if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_EXISTS_STOP'}
  [IO.Directory]::Move($root,$failed);[IO.Directory]::Move($backup,$root);[void](Verify-OldRoot $root)
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScopeSha;variablesChanged=$false;dispatched=$false}
  Write-New $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $c=[string]$_.Exception.Message;if($c -notmatch '^NATIVE_[A-Z_]+$'){$c='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$c);exit 1
}finally{if($held -and $mutex){$mutex.ReleaseMutex()};if($mutex){$mutex.Dispose()}}
){
    $gh=(Get-Command gh.exe -ErrorAction Stop).Source
    & $gh api ('repos/'+$repo+'/contents/'+$candidateProof.installationReceiptPath+'?ref=main') *> $null
    if($LASTEXITCODE -eq 0){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_ALREADY_PUBLISHED_STOP'}
   }
  }
  Verify-NewScope $root $hn;[void](Verify-OldRoot $backup)
  $failed=$root+'.rollback-failed';if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_EXISTS_STOP'}
  [IO.Directory]::Move($root,$failed);[IO.Directory]::Move($backup,$root);[void](Verify-OldRoot $root)
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScopeSha;variablesChanged=$false;dispatched=$false}
  Write-New $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $c=[string]$_.Exception.Message;if($c -notmatch '^NATIVE_[A-Z_]+$'){$c='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$c);exit 1
}finally{if($held -and $mutex){$mutex.ReleaseMutex()};if($mutex){$mutex.Dispose()}}
 -or
  $rq.schema -cne 'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1' -or
  $rq.chatId -cne 'a67cd0f6-508a-4a73-87e3-88174bd8e52e' -or
  $rq.operation -cne 'pc-writer-source-install' -or
  $rq.controlRepository -cne $repo -or
  $rq.approvalManifestPath -cne 'approvals/writer-updates/us-breadth-paid-r2-guarded-fourfile-natural-idle-20261127.json' -or
  $rq.approvalManifestSha256 -cne 'c4f58408f4360f7d03b9c359cda78ce4602c447d86ff15ad538cdb57d820acda' -or
  $rq.requestId -in $OldRequestIds -or
  $rq.requestId -notmatch '^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}
 $ob=Get-Content -LiteralPath (Join-Path $candidate 'installation-observation.json') -Raw|ConvertFrom-Json
 if($ob.host -cne $hn -or $ob.scopeSha256 -cne $NewScopeSha256 -or $ob.previousScopeSha256 -cne $OldScopeSha -or
  $ob.backupVerified -ne $true -or $ob.aclVerified -ne $true){Stop-S 'NATIVE_SUCCESSOR_NEW_OBSERVATION_STOP'}
}
try{
 $hn=Require-OwnerAndHost
 $root=if($hn -eq 'PC'){'E:\ZGmini\data\pc-writer\ci-native'}else{'C:\ProgramData\ZGMINI-CI\NativeWriterBPolicy'}
 $parent=[IO.Path]::GetDirectoryName($root);Plain-Path $parent
 $OutputFile=[IO.Path]::GetFullPath($OutputFile)
 if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_OUTPUT_EXISTS_STOP'}
 $sec=[Security.AccessControl.MutexSecurity]::new();$sec.SetAccessRuleProtection($true,$false)
 $sec.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($sid in @('S-1-5-18','S-1-5-32-544')){
  [void]$sec.AddAccessRule([Security.AccessControl.MutexAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),
   [Security.AccessControl.MutexRights]::FullControl,[Security.AccessControl.AccessControlType]::Allow))
 }
 $created=$false;$mutex=[Threading.Mutex]::new($false,'Global\ZGMINI-NativeWriterB-4135-SuccessorOwner',[ref]$created,$sec)
 if($mutex.GetAccessControl().GetSecurityDescriptorSddlForm('Access,Owner') -cne $sec.GetSecurityDescriptorSddlForm('Access,Owner')){Stop-S 'NATIVE_SUCCESSOR_MUTEX_ACL_STOP'}
 try{$held=$mutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$held=$true;Stop-S 'NATIVE_SUCCESSOR_ABANDONED_MUTEX_STOP'}
 if(-not $held){Stop-S 'NATIVE_SUCCESSOR_BUSY_STOP'}
 [void](Read-RemotePriorReceipt)
 $backup=$root+'.successor-backup-'+$OldScopeSha;$stage=$root+'.successor-stage-'+$NewScopeSha256
 $intent=$root+'.successor-intent.json'
 if($Mode -eq 'Swap'){
  if((Test-Path -LiteralPath $intent) -or (Test-Path -LiteralPath $backup) -or (Test-Path -LiteralPath $stage)){Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
  [void](Verify-OldRoot $root)
  $bytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-Bytes $bytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_PACKAGE_SCOPE_SHA_STOP'}
  $new=[Text.Encoding]::UTF8.GetString($bytes)|ConvertFrom-Json
  if($new.policy.approvedRequestSha256 -eq '15fe91a91915e10551698de38200ff7c1f354fdae61ce117248b31182c8f35fa'){Stop-S 'NATIVE_SUCCESSOR_REQUEST_REPLAY_STOP'}
  [void][IO.Directory]::CreateDirectory($stage,(New-DirAcl 'ReadAndExecute'))
  Write-New (Join-Path $stage 'ci-native-writer-b-approved.json') $bytes
  $obs=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_INSTALLED_VERIFIED';scopeSha256=$NewScopeSha256;
   previousScopeSha256=$OldScopeSha;previousProofSha256=$OldProofSha;
   policySha256=(Hash-Bytes ([Text.Encoding]::UTF8.GetBytes(($new.policy|ConvertTo-Json -Depth 30 -Compress))));
   aclVerified=$true;independentOperatorVerified=$true;originalClaimPreserved=$true;successorClaimAbsent=$true;
   backupVerified=$true;observedAt=[DateTime]::UtcNow.ToString('o')}
  $obsBytes=[Text.Encoding]::UTF8.GetBytes(($obs|ConvertTo-Json -Compress))
  Write-New (Join-Path $stage 'installation-observation.json') $obsBytes
  Verify-NewScope $stage $hn
  $j=[ordered]@{schema='ZGMINI_NATIVE_POLICY_SUCCESSOR_SWAP_INTENT_V1';host=$hn;root=$root;backup=$backup;stage=$stage;
   beforeScopeSha256=$OldScopeSha;afterScopeSha256=$NewScopeSha256;priorProofSha256=$OldProofSha;
   priorReceiptSha256=$OldReceiptSha;createdAt=[DateTime]::UtcNow.ToString('o')}
  Write-New $intent ([Text.Encoding]::UTF8.GetBytes(($j|ConvertTo-Json -Compress)))
  [IO.Directory]::Move($root,$backup)
  try{
   [IO.Directory]::Move($stage,$root);Verify-NewScope $root $hn;[void](Verify-OldRoot $backup)
   Write-New $OutputFile $obsBytes $false
   if((Hash-Bytes ([IO.File]::ReadAllBytes($OutputFile))) -cne (Hash-Bytes $obsBytes)){Stop-S 'NATIVE_SUCCESSOR_REPORT_READBACK_STOP'}
  }catch{
   try{
    if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_RESULT_UNKNOWN_STOP'}
    if(Test-Path -LiteralPath $root){Verify-NewScope $root $hn;$failed=$root+'.failed';if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_FAILED_PATH_EXISTS_STOP'};[IO.Directory]::Move($root,$failed)}
    if(Test-Path -LiteralPath $backup){[void](Verify-OldRoot $backup);[IO.Directory]::Move($backup,$root)}
    [void](Verify-OldRoot $root)
   }catch{Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
   Stop-S 'NATIVE_SUCCESSOR_RESTORED_STOP'
  }
  Write-Output 'status=SUCCESSOR_SCOPE_INSTALLED_VERIFIED;proofInstalled=false;dispatched=false'
 }elseif($Mode -eq 'InstallProof'){
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_SWAP_PREIMAGE_MISSING_STOP'}
  [void](Verify-OldRoot $backup);Verify-NewScope $root $hn
  $pb=[IO.File]::ReadAllBytes($ProofFile)
  if((Hash-Bytes $pb) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_PACKAGE_SHA_STOP'}
  $proof=[Text.Encoding]::UTF8.GetString($pb)|ConvertFrom-Json
  if($proof.installationReceiptPath -notmatch '^results/native-policy-[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.json$'){
   Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_PATH_STOP'
  }
  $gh=(Get-Command gh.exe -ErrorAction Stop).Source
  $remoteText=& $gh api ('repos/'+$repo+'/contents/'+$proof.installationReceiptPath+'?ref=main')
  if($LASTEXITCODE -ne 0){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_READ_STOP'}
  $remote=($remoteText -join [Environment]::NewLine)|ConvertFrom-Json
  if($remote.type -cne 'file' -or $remote.path -cne $proof.installationReceiptPath -or $remote.encoding -cne 'base64'){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_PATH_STOP'}
  $remoteBytes=[Convert]::FromBase64String(($remote.content -replace '\s',''))
  if((Hash-Bytes $remoteBytes) -cne $proof.installationReceiptSha256){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_SHA_STOP'}
  $remoteReceipt=[Text.Encoding]::UTF8.GetString($remoteBytes)|ConvertFrom-Json
  if($remoteReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1' -or
   $remoteReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or
   $remoteReceipt.nativePolicySha256 -cne $proof.nativePolicySha256 -or
   $remoteReceipt.installationRequestId -cne $proof.installationRequestId -or
   $remoteReceipt.successorRequestId -cne $proof.successorRequestId -or
   $remoteReceipt.previousReceiptSha256 -cne $OldReceiptSha){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_EFFECT_STOP'}
  $scope=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if($proof.schema -cne 'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1' -or
   $proof.nativePolicySha256 -cne (Hash-Bytes ([Text.Encoding]::UTF8.GetBytes(($scope.policy|ConvertTo-Json -Depth 30 -Compress)))) -or
   $proof.policy.approvedRequestSha256 -cne $scope.policy.approvedRequestSha256 -or
   $proof.previousReceiptSha256 -cne $OldReceiptSha -or $proof.previousEffectKey -eq $null){Stop-S 'NATIVE_SUCCESSOR_PROOF_SCOPE_STOP'}
  $dest=Join-Path $root 'ci-native-writer-b-installed-proof.json'
  if(Test-Path -LiteralPath $dest){Stop-S 'NATIVE_SUCCESSOR_PROOF_EXISTS_STOP'}
  Write-New $dest $pb;[void](Exact-Acl $dest (New-FileAcl))
  if((Hash-Bytes ([IO.File]::ReadAllBytes($dest))) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_READBACK_STOP'}
  $out=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_AND_PROOF_VERIFIED';scopeSha256=$NewScopeSha256;proofSha256=$NewProofSha256;
   previousScopeSha256=$OldScopeSha;previousProofSha256=$OldProofSha;previousReceiptSha256=$OldReceiptSha;
   backupVerified=$true;aclVerified=$true;variablesChanged=$false;dispatched=$false}
  Write-New $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_SCOPE_AND_PROOF_VERIFIED;dispatched=false'
 }else{
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PREIMAGE_MISSING_STOP'}
  $j=Get-Content -LiteralPath $intent -Raw|ConvertFrom-Json
  if($j.host -cne $hn -or $j.beforeScopeSha256 -cne $OldScopeSha -or $j.afterScopeSha256 -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  $current=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if(-not [IO.Path]::IsPathRooted($SuccessorClaimPath)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
  $claim=[IO.Path]::GetFullPath($SuccessorClaimPath)
  if($hn -eq 'PC' -and -not $claim.StartsWith('E:\ZGmini\data\pc-writer\',[StringComparison]::OrdinalIgnoreCase)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
  if($hn -eq 'DESKTOP-N62L0NG' -and -not $claim.StartsWith('C:\ProgramData\ZGMINI-CI\',[StringComparison]::OrdinalIgnoreCase)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
  if(Test-Path -LiteralPath (Join-Path $root 'ci-native-writer-b-installed-proof.json')){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PROOF_ALREADY_INSTALLED_STOP'}
  if(Test-Path -LiteralPath $ProofFile){
   $candidateProof=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($ProofFile))|ConvertFrom-Json
   if($candidateProof.installationReceiptPath -match '^results/native-policy-[a-f0-9-]{36}\.json  Verify-NewScope $root $hn;[void](Verify-OldRoot $backup)
  $failed=$root+'.rollback-failed';if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_EXISTS_STOP'}
  [IO.Directory]::Move($root,$failed);[IO.Directory]::Move($backup,$root);[void](Verify-OldRoot $root)
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScopeSha;variablesChanged=$false;dispatched=$false}
  Write-New $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $c=[string]$_.Exception.Message;if($c -notmatch '^NATIVE_[A-Z_]+$'){$c='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$c);exit 1
}finally{if($held -and $mutex){$mutex.ReleaseMutex()};if($mutex){$mutex.Dispose()}}
){
    $gh=(Get-Command gh.exe -ErrorAction Stop).Source
    & $gh api ('repos/'+$repo+'/contents/'+$candidateProof.installationReceiptPath+'?ref=main') *> $null
    if($LASTEXITCODE -eq 0){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_ALREADY_PUBLISHED_STOP'}
   }
  }
  Verify-NewScope $root $hn;[void](Verify-OldRoot $backup)
  $failed=$root+'.rollback-failed';if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_EXISTS_STOP'}
  [IO.Directory]::Move($root,$failed);[IO.Directory]::Move($backup,$root);[void](Verify-OldRoot $root)
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScopeSha;variablesChanged=$false;dispatched=$false}
  Write-New $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $c=[string]$_.Exception.Message;if($c -notmatch '^NATIVE_[A-Z_]+$'){$c='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$c);exit 1
}finally{if($held -and $mutex){$mutex.ReleaseMutex()};if($mutex){$mutex.Dispose()}}
){
  Stop-S 'NATIVE_SUCCESSOR_NEW_EFFECT_STOP'
 }
 $ob=Get-Content -LiteralPath (Join-Path $candidate 'installation-observation.json') -Raw|ConvertFrom-Json
 if($ob.host -cne $hn -or $ob.scopeSha256 -cne $NewScopeSha256 -or $ob.previousScopeSha256 -cne $OldScopeSha -or
  $ob.backupVerified -ne $true -or $ob.aclVerified -ne $true){Stop-S 'NATIVE_SUCCESSOR_NEW_OBSERVATION_STOP'}
}
try{
 $hn=Require-OwnerAndHost
 $root=if($hn -eq 'PC'){'E:\ZGmini\data\pc-writer\ci-native'}else{'C:\ProgramData\ZGMINI-CI\NativeWriterBPolicy'}
 $parent=[IO.Path]::GetDirectoryName($root);Plain-Path $parent
 $OutputFile=[IO.Path]::GetFullPath($OutputFile)
 if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_OUTPUT_EXISTS_STOP'}
 $sec=[Security.AccessControl.MutexSecurity]::new();$sec.SetAccessRuleProtection($true,$false)
 $sec.SetOwner([Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))
 foreach($sid in @('S-1-5-18','S-1-5-32-544')){
  [void]$sec.AddAccessRule([Security.AccessControl.MutexAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),
   [Security.AccessControl.MutexRights]::FullControl,[Security.AccessControl.AccessControlType]::Allow))
 }
 $created=$false;$mutex=[Threading.Mutex]::new($false,'Global\ZGMINI-NativeWriterB-4135-SuccessorOwner',[ref]$created,$sec)
 if($mutex.GetAccessControl().GetSecurityDescriptorSddlForm('Access,Owner') -cne $sec.GetSecurityDescriptorSddlForm('Access,Owner')){Stop-S 'NATIVE_SUCCESSOR_MUTEX_ACL_STOP'}
 try{$held=$mutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$held=$true;Stop-S 'NATIVE_SUCCESSOR_ABANDONED_MUTEX_STOP'}
 if(-not $held){Stop-S 'NATIVE_SUCCESSOR_BUSY_STOP'}
 [void](Read-RemotePriorReceipt)
 $backup=$root+'.successor-backup-'+$OldScopeSha;$stage=$root+'.successor-stage-'+$NewScopeSha256
 $intent=$root+'.successor-intent.json'
 if($Mode -eq 'Swap'){
  if((Test-Path -LiteralPath $intent) -or (Test-Path -LiteralPath $backup) -or (Test-Path -LiteralPath $stage)){Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
  [void](Verify-OldRoot $root)
  $bytes=[IO.File]::ReadAllBytes($ScopeFile)
  if((Hash-Bytes $bytes) -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_PACKAGE_SCOPE_SHA_STOP'}
  $new=[Text.Encoding]::UTF8.GetString($bytes)|ConvertFrom-Json
  if($new.policy.approvedRequestSha256 -eq '15fe91a91915e10551698de38200ff7c1f354fdae61ce117248b31182c8f35fa'){Stop-S 'NATIVE_SUCCESSOR_REQUEST_REPLAY_STOP'}
  [void][IO.Directory]::CreateDirectory($stage,(New-DirAcl 'ReadAndExecute'))
  Write-New (Join-Path $stage 'ci-native-writer-b-approved.json') $bytes
  $obs=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_INSTALLED_VERIFIED';scopeSha256=$NewScopeSha256;
   previousScopeSha256=$OldScopeSha;previousProofSha256=$OldProofSha;
   policySha256=(Hash-Bytes ([Text.Encoding]::UTF8.GetBytes(($new.policy|ConvertTo-Json -Depth 30 -Compress))));
   aclVerified=$true;independentOperatorVerified=$true;originalClaimPreserved=$true;successorClaimAbsent=$true;
   backupVerified=$true;observedAt=[DateTime]::UtcNow.ToString('o')}
  $obsBytes=[Text.Encoding]::UTF8.GetBytes(($obs|ConvertTo-Json -Compress))
  Write-New (Join-Path $stage 'installation-observation.json') $obsBytes
  Verify-NewScope $stage $hn
  $j=[ordered]@{schema='ZGMINI_NATIVE_POLICY_SUCCESSOR_SWAP_INTENT_V1';host=$hn;root=$root;backup=$backup;stage=$stage;
   beforeScopeSha256=$OldScopeSha;afterScopeSha256=$NewScopeSha256;priorProofSha256=$OldProofSha;
   priorReceiptSha256=$OldReceiptSha;createdAt=[DateTime]::UtcNow.ToString('o')}
  Write-New $intent ([Text.Encoding]::UTF8.GetBytes(($j|ConvertTo-Json -Compress)))
  [IO.Directory]::Move($root,$backup)
  try{
   [IO.Directory]::Move($stage,$root);Verify-NewScope $root $hn;[void](Verify-OldRoot $backup)
   Write-New $OutputFile $obsBytes $false
   if((Hash-Bytes ([IO.File]::ReadAllBytes($OutputFile))) -cne (Hash-Bytes $obsBytes)){Stop-S 'NATIVE_SUCCESSOR_REPORT_READBACK_STOP'}
  }catch{
   try{
    if(Test-Path -LiteralPath $OutputFile){Stop-S 'NATIVE_SUCCESSOR_RESULT_UNKNOWN_STOP'}
    if(Test-Path -LiteralPath $root){Verify-NewScope $root $hn;$failed=$root+'.failed';if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_FAILED_PATH_EXISTS_STOP'};[IO.Directory]::Move($root,$failed)}
    if(Test-Path -LiteralPath $backup){[void](Verify-OldRoot $backup);[IO.Directory]::Move($backup,$root)}
    [void](Verify-OldRoot $root)
   }catch{Stop-S 'NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP'}
   Stop-S 'NATIVE_SUCCESSOR_RESTORED_STOP'
  }
  Write-Output 'status=SUCCESSOR_SCOPE_INSTALLED_VERIFIED;proofInstalled=false;dispatched=false'
 }elseif($Mode -eq 'InstallProof'){
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_SWAP_PREIMAGE_MISSING_STOP'}
  [void](Verify-OldRoot $backup);Verify-NewScope $root $hn
  $pb=[IO.File]::ReadAllBytes($ProofFile)
  if((Hash-Bytes $pb) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_PACKAGE_SHA_STOP'}
  $proof=[Text.Encoding]::UTF8.GetString($pb)|ConvertFrom-Json
  if($proof.installationReceiptPath -notmatch '^results/native-policy-[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.json$'){
   Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_PATH_STOP'
  }
  $gh=(Get-Command gh.exe -ErrorAction Stop).Source
  $remoteText=& $gh api ('repos/'+$repo+'/contents/'+$proof.installationReceiptPath+'?ref=main')
  if($LASTEXITCODE -ne 0){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_READ_STOP'}
  $remote=($remoteText -join [Environment]::NewLine)|ConvertFrom-Json
  if($remote.type -cne 'file' -or $remote.path -cne $proof.installationReceiptPath -or $remote.encoding -cne 'base64'){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_PATH_STOP'}
  $remoteBytes=[Convert]::FromBase64String(($remote.content -replace '\s',''))
  if((Hash-Bytes $remoteBytes) -cne $proof.installationReceiptSha256){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_SHA_STOP'}
  $remoteReceipt=[Text.Encoding]::UTF8.GetString($remoteBytes)|ConvertFrom-Json
  if($remoteReceipt.schema -cne 'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1' -or
   $remoteReceipt.status -cne 'POLICY_INSTALLED_VERIFIED' -or
   $remoteReceipt.nativePolicySha256 -cne $proof.nativePolicySha256 -or
   $remoteReceipt.installationRequestId -cne $proof.installationRequestId -or
   $remoteReceipt.successorRequestId -cne $proof.successorRequestId -or
   $remoteReceipt.previousReceiptSha256 -cne $OldReceiptSha){Stop-S 'NATIVE_SUCCESSOR_REMOTE_RECEIPT_EFFECT_STOP'}
  $scope=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if($proof.schema -cne 'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1' -or
   $proof.nativePolicySha256 -cne (Hash-Bytes ([Text.Encoding]::UTF8.GetBytes(($scope.policy|ConvertTo-Json -Depth 30 -Compress)))) -or
   $proof.policy.approvedRequestSha256 -cne $scope.policy.approvedRequestSha256 -or
   $proof.previousReceiptSha256 -cne $OldReceiptSha -or $proof.previousEffectKey -eq $null){Stop-S 'NATIVE_SUCCESSOR_PROOF_SCOPE_STOP'}
  $dest=Join-Path $root 'ci-native-writer-b-installed-proof.json'
  if(Test-Path -LiteralPath $dest){Stop-S 'NATIVE_SUCCESSOR_PROOF_EXISTS_STOP'}
  Write-New $dest $pb;[void](Exact-Acl $dest (New-FileAcl))
  if((Hash-Bytes ([IO.File]::ReadAllBytes($dest))) -cne $NewProofSha256){Stop-S 'NATIVE_SUCCESSOR_PROOF_READBACK_STOP'}
  $out=[ordered]@{host=$hn;status='SUCCESSOR_SCOPE_AND_PROOF_VERIFIED';scopeSha256=$NewScopeSha256;proofSha256=$NewProofSha256;
   previousScopeSha256=$OldScopeSha;previousProofSha256=$OldProofSha;previousReceiptSha256=$OldReceiptSha;
   backupVerified=$true;aclVerified=$true;variablesChanged=$false;dispatched=$false}
  Write-New $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_SCOPE_AND_PROOF_VERIFIED;dispatched=false'
 }else{
  if(-not (Test-Path -LiteralPath $intent) -or -not (Test-Path -LiteralPath $backup)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PREIMAGE_MISSING_STOP'}
  $j=Get-Content -LiteralPath $intent -Raw|ConvertFrom-Json
  if($j.host -cne $hn -or $j.beforeScopeSha256 -cne $OldScopeSha -or $j.afterScopeSha256 -cne $NewScopeSha256){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP'}
  $current=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes((Join-Path $root 'ci-native-writer-b-approved.json')))|ConvertFrom-Json
  if(-not [IO.Path]::IsPathRooted($SuccessorClaimPath)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
  $claim=[IO.Path]::GetFullPath($SuccessorClaimPath)
  if($hn -eq 'PC' -and -not $claim.StartsWith('E:\ZGmini\data\pc-writer\',[StringComparison]::OrdinalIgnoreCase)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
  if($hn -eq 'DESKTOP-N62L0NG' -and -not $claim.StartsWith('C:\ProgramData\ZGMINI-CI\',[StringComparison]::OrdinalIgnoreCase)){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP'}
  if(Test-Path -LiteralPath $claim){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP'}
  if(Test-Path -LiteralPath (Join-Path $root 'ci-native-writer-b-installed-proof.json')){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_PROOF_ALREADY_INSTALLED_STOP'}
  if(Test-Path -LiteralPath $ProofFile){
   $candidateProof=[Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($ProofFile))|ConvertFrom-Json
   if($candidateProof.installationReceiptPath -match '^results/native-policy-[a-f0-9-]{36}\.json  Verify-NewScope $root $hn;[void](Verify-OldRoot $backup)
  $failed=$root+'.rollback-failed';if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_EXISTS_STOP'}
  [IO.Directory]::Move($root,$failed);[IO.Directory]::Move($backup,$root);[void](Verify-OldRoot $root)
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScopeSha;variablesChanged=$false;dispatched=$false}
  Write-New $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $c=[string]$_.Exception.Message;if($c -notmatch '^NATIVE_[A-Z_]+$'){$c='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$c);exit 1
}finally{if($held -and $mutex){$mutex.ReleaseMutex()};if($mutex){$mutex.Dispose()}}
){
    $gh=(Get-Command gh.exe -ErrorAction Stop).Source
    & $gh api ('repos/'+$repo+'/contents/'+$candidateProof.installationReceiptPath+'?ref=main') *> $null
    if($LASTEXITCODE -eq 0){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_ALREADY_PUBLISHED_STOP'}
   }
  }
  Verify-NewScope $root $hn;[void](Verify-OldRoot $backup)
  $failed=$root+'.rollback-failed';if(Test-Path -LiteralPath $failed){Stop-S 'NATIVE_SUCCESSOR_ROLLBACK_FAILED_PATH_EXISTS_STOP'}
  [IO.Directory]::Move($root,$failed);[IO.Directory]::Move($backup,$root);[void](Verify-OldRoot $root)
  $out=[ordered]@{host=$hn;status='SUCCESSOR_ROLLED_BACK_VERIFIED';restoredScopeSha256=$OldScopeSha;variablesChanged=$false;dispatched=$false}
  Write-New $OutputFile ([Text.Encoding]::UTF8.GetBytes(($out|ConvertTo-Json -Compress))) $false
  Write-Output 'status=SUCCESSOR_ROLLED_BACK_VERIFIED;dispatched=false'
 }
 exit 0
}catch{
 $c=[string]$_.Exception.Message;if($c -notmatch '^NATIVE_[A-Z_]+$'){$c='NATIVE_SUCCESSOR_STATE_UNKNOWN_NO_RETRY'}
 Write-Output ('status=STOPPED;code='+$c);exit 1
}finally{if($held -and $mutex){$mutex.ReleaseMutex()};if($mutex){$mutex.Dispose()}}
