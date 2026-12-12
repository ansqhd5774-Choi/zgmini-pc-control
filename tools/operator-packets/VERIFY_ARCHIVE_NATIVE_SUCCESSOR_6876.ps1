#Requires -Version 5.1
# #6876 review-only successor verification. No production paths are written.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$GH='C:\Program Files\GitHub CLI\gh.exe'
$Git='C:\Program Files\Git\cmd\git.exe'
$Node='E:\ZGmini\runtime\node.exe'
$Repo='ansqhd5774-Choi/zgmini-pc-control'
$Pin='7432ebdd41efc43d9d6e48ac8331cf8e407dbd80'
$Temp=Join-Path $env:TEMP ('ZGMINI-6876-SUCCESSOR-TEST-'+[guid]::NewGuid().ToString('N'))
$Review=Join-Path $Temp 'sidecar-b\review-6876-r19c'
$Approved=Join-Path $Temp 'sidecar-b\approved'
$Files=@(
 @{Path='sidecar-b/review-6876-r19c/archive-run.mjs';Blob='d94715032c8efcc5534bccf30c1ec87675d48aae'}
 @{Path='sidecar-b/review-6876-r19c/archive-native-successor-contract-6876.mjs';Blob='5e26cf755742e0f06abe467f49b681f91ff328fb'}
 @{Path='sidecar-b/review-6876-r19c/archive-native-successor-contract-6876.test.mjs';Blob='57b6a84510b222524c1959549fb624586b3d07b8'}
 @{Path='sidecar-b/review-6876-r19c/archive-native-successor-integration-6876.test.mjs';Blob='2d02b29fde9d7070ac4c05eedc9c56c32230ce49'}
 @{Path='sidecar-b/review-6876-r19c/core-release-launcher.mjs';Blob='54bee40e857ad1083ab754e67111fa697f98d88e'}
 @{Path='sidecar-b/review-6876-r19c/r19c-lifecycle.test.mjs';Blob='c592415cb4954f4be383d67b6066458dce9e0559'}
 @{Path='sidecar-b/approved/archive-run-w06-v3.mjs';Blob='3f091bcd4522abf77b9ffb26d97888e15f3eb505'}
)
$Verified=0
$SyntaxPassed=0
$Output=@()
$Exit=99
try {
 foreach($Exe in @($GH,$Git,$Node)){
  if(!(Test-Path -LiteralPath $Exe -PathType Leaf)){throw "REQUIRED_FILE_MISSING: $Exe"}
 }
 New-Item -ItemType Directory -Path $Review -Force | Out-Null
 New-Item -ItemType Directory -Path $Approved -Force | Out-Null

 Write-Host '=== 1. PINNED SOURCE AND BLOB VERIFICATION ==='
 foreach($Spec in $Files){
  $Raw=& $GH api "repos/$Repo/contents/$($Spec.Path)?ref=$Pin"
  if($LASTEXITCODE -ne 0){throw "SOURCE_FETCH_FAILED: $($Spec.Path)"}
  $Obj=$Raw | ConvertFrom-Json
  $Dest=Join-Path $Temp ($Spec.Path.Replace('/','\'))
  New-Item -ItemType Directory -Path (Split-Path $Dest -Parent) -Force | Out-Null
  [IO.File]::WriteAllBytes($Dest,[Convert]::FromBase64String($Obj.content))
  $Blob=(& $Git hash-object -- $Dest).Trim()
  if($LASTEXITCODE -ne 0 -or $Blob -cne $Spec.Blob -or $Obj.sha -cne $Spec.Blob){
   throw "BLOB_MISMATCH: $($Spec.Path)"
  }
  $Verified++
  Write-Host "PASS $Blob $($Spec.Path)"
 }

 Write-Host '=== 2. NODE SYNTAX ==='
 foreach($Spec in $Files){
  $Dest=Join-Path $Temp ($Spec.Path.Replace('/','\'))
  & $Node --check $Dest
  if($LASTEXITCODE -ne 0){throw "NODE_SYNTAX_FAILED: $($Spec.Path)"}
  $SyntaxPassed++
 }
 & $Node --version
 if($LASTEXITCODE -ne 0){throw 'NODE_VERSION_FAILED'}

 Write-Host '=== 3. CONTRACT, INTEGRATION AND LIFECYCLE TESTS ==='
 Push-Location $Review
 try {
  $Output=& $Node --test --test-reporter=tap .\archive-native-successor-contract-6876.test.mjs .\archive-native-successor-integration-6876.test.mjs .\r19c-lifecycle.test.mjs 2>&1
  $Exit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {
  Pop-Location
 }

 $Report=$Output -join [Environment]::NewLine
 $Passed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $Failed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 $Success=($Exit -eq 0 -and $Passed -eq '30' -and $Failed -eq '0')

 [ordered]@{
  issue=6876
  stage='R19-SPLIT-SOURCE-SUCCESSOR-VERIFY'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourceCommit=$Pin
  verifiedBlobs=$Verified
  expectedBlobs=$Files.Count
  syntaxChecks=$SyntaxPassed
  expectedTests=30
  passedTests=$Passed
  failedTests=$Failed
  testExit=$Exit
  existingV3BlobUnchanged=($Files[-1].Blob -ceq '3f091bcd4522abf77b9ffb26d97888e15f3eb505')
  operationalWrites=0
  databaseWrites=0
  providerCalls=0
  taskStarts=0
  productionFilesChanged=0
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if(!$Success){throw 'SUCCESSOR_REGRESSION_FAILED'}
} catch {
 Write-Error $_
 throw
} finally {
 if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}
}
