#Requires -Version 5.1
# #7140 live-receipt A-operation regression verifier. TEMP-only; no host effects.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$Repo='ansqhd5774-Choi/zgmini-pc-control'
$Pin='82ce595c59f360e64b3565faabb338dfa6aac286'
$Node='E:\ZGmini\runtime\node.exe'
$Git='C:\Program Files\Git\cmd\git.exe'
$GH='C:\Program Files\GitHub CLI\gh.exe'
$Temp=Join-Path $env:TEMP ('ZGMINI-7140-A-RECEIPT-'+[guid]::NewGuid().ToString('N'))
$Specs=@(
 @{Path='controller/legacy-core-invocation-readonly.mjs';Blob='65d084a0f0eae9fd5139ed43e813faaeb134948f';Syntax=$true},
 @{Path='controller/legacy-core-invocation-operation.mjs';Blob='ef4ba2481dedfdc502d9a34114002dd66683b03a';Syntax=$true},
 @{Path='controller/operations.mjs';Blob='b24a102d2643250404644cea777980c3cbbc77e1';Syntax=$true},
 @{Path='sidecar-b/research/hybrid-archive-policy-6876.mjs';Blob='2fc2d000322c534d7d8d16e1d36166e65f9d1163';Syntax=$true},
 @{Path='sidecar-b/research/hybrid-archive-policy-6876.test.mjs';Blob='18922312661117180fbe5e6c0321f0275355fc9b';Syntax=$true},
 @{Path='sidecar-b/research/archive-successor-action-policy-6876.mjs';Blob='b8c9c0cd65baea0309bc45258f66df510bb4c73b';Syntax=$true},
 @{Path='sidecar-b/research/archive-successor-action-policy-6876.test.mjs';Blob='247074bff788d5e002d00e09fab8947e50f6b5b8';Syntax=$true},
 @{Path='tests/legacy-core-invocation-hybrid-bridge.test.mjs';Blob='03fd713506f81df501bc1a2f2ffa3fc829f3a55b';Syntax=$true},
 @{Path='tests/legacy-core-invocation-readonly.test.mjs';Blob='d47044d4dffeb9fa64d99b72c0258a5919daaaaf';Syntax=$true},
 @{Path='tests/legacy-core-invocation-operation.test.mjs';Blob='1b9f5a070fefb0e5bb0b5d473325091bb31cefbd';Syntax=$true},
 @{Path='controller/fixed-readonly-bytes.mjs';Blob='94927a3f937a44f40e9867ca83aa54f8763e8cfa';Syntax=$true},
 @{Path='controller/core-runtime-source-readonly.mjs';Blob='2f2b6c883561cb773441e56e56d455e9f03a1e19';Syntax=$true},
 @{Path='controller/core-native-readonly.mjs';Blob='5e23dae8e6a677f93cfba6461fd45c4ad9ba7b97';Syntax=$true},
 @{Path='.github/workflows/cnn-sidecar-b-public-source-ci.yml';Blob='8fbbcce4f9634ac70ab3d0c7a6d4e572c2da4642';Syntax=$false}
)
$BlobPass=0
$SyntaxPass=0
$ReaderPassed='';$ReaderFailed='';$ReaderExit=99
$ConsumerPassed='';$ConsumerFailed='';$ConsumerExit=99
$OperationPassed='';$OperationFailed='';$OperationExit=99
try{
 foreach($Exe in @($Node,$Git,$GH)){
  if(!(Test-Path -LiteralPath $Exe -PathType Leaf)){throw "REQUIRED_TOOL_MISSING: $Exe"}
 }
 New-Item -ItemType Directory -Path $Temp -Force | Out-Null
 Write-Host '=== 1. FETCH 14 EXACT INPUT FILES AND VERIFY GIT BLOBS ==='
 foreach($Spec in $Specs){
  $Encoded=& $GH api "repos/$Repo/contents/$($Spec.Path)?ref=$Pin" --jq .content
  if($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($Encoded)){throw "GITHUB_FETCH_FAILED: $($Spec.Path)"}
  $Bytes=[Convert]::FromBase64String(($Encoded -replace '\s',''))
  $Target=Join-Path $Temp ($Spec.Path -replace '/', [IO.Path]::DirectorySeparatorChar)
  $Parent=Split-Path -Parent $Target
  New-Item -ItemType Directory -Path $Parent -Force | Out-Null
  [IO.File]::WriteAllBytes($Target,$Bytes)
  $Actual=(& $Git hash-object -- $Target).Trim()
  if($LASTEXITCODE -ne 0 -or $Actual -cne $Spec.Blob){throw "BLOB_MISMATCH: $($Spec.Path) expected=$($Spec.Blob) actual=$Actual"}
  $BlobPass++
  Write-Host "BLOB_PASS $Actual $($Spec.Path)"
 }
 Write-Host '=== 2. NODE SYNTAX: 13 JAVASCRIPT FILES ==='
 foreach($Spec in $Specs){
  if(!$Spec.Syntax){continue}
  $Target=Join-Path $Temp ($Spec.Path -replace '/', [IO.Path]::DirectorySeparatorChar)
  & $Node --check $Target
  if($LASTEXITCODE -ne 0){throw "NODE_SYNTAX_FAILED: $($Spec.Path)"}
  $SyntaxPass++
 }
 & $Node --version
 if($LASTEXITCODE -ne 0){throw 'NODE_VERSION_FAILED'}
 Write-Host '=== 3. FIXED-PATH READER: 11 TESTS ==='
 Push-Location $Temp
 try{
  $ReaderOutput=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-readonly.test.mjs' 2>&1
  $ReaderExit=$LASTEXITCODE
  $ReaderOutput | ForEach-Object { Write-Host $_ }
 }finally{Pop-Location}
 $ReaderReport=$ReaderOutput -join [Environment]::NewLine
 $ReaderPassed=[regex]::Match($ReaderReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $ReaderFailed=[regex]::Match($ReaderReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($ReaderExit -ne 0 -or $ReaderPassed -ne '11' -or $ReaderFailed -ne '0'){throw 'LEGACY_RECEIPT_READER_TEST_FAILED'}
 Write-Host '=== 4. HYBRID AND ADAPTER BRIDGE: 52 TESTS ==='
 Push-Location $Temp
 try{
  $ConsumerOutput=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-hybrid-bridge.test.mjs' 2>&1
  $ConsumerExit=$LASTEXITCODE
  $ConsumerOutput | ForEach-Object { Write-Host $_ }
 }finally{Pop-Location}
 $ConsumerReport=$ConsumerOutput -join [Environment]::NewLine
 $ConsumerPassed=[regex]::Match($ConsumerReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $ConsumerFailed=[regex]::Match($ConsumerReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($ConsumerExit -ne 0 -or $ConsumerPassed -ne '52' -or $ConsumerFailed -ne '0'){throw 'HYBRID_ADAPTER_TEST_FAILED'}
 Write-Host '=== 5. EXISTING CORE A OPERATION: 6 TESTS ==='
 Push-Location $Temp
 try{
  $OperationOutput=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-operation.test.mjs' 2>&1
  $OperationExit=$LASTEXITCODE
  $OperationOutput | ForEach-Object { Write-Host $_ }
 }finally{Pop-Location}
 $OperationReport=$OperationOutput -join [Environment]::NewLine
 $OperationPassed=[regex]::Match($OperationReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $OperationFailed=[regex]::Match($OperationReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($OperationExit -ne 0 -or $OperationPassed -ne '6' -or $OperationFailed -ne '0'){throw 'LEGACY_RECEIPT_A_OPERATION_TEST_FAILED'}
 $Success=$BlobPass -eq 14 -and $SyntaxPass -eq 13 -and $ReaderExit -eq 0 -and $ConsumerExit -eq 0 -and $OperationExit -eq 0
 [ordered]@{
  issue=7140
  stage='LIVE_LEGACY_RECEIPT_EXISTING_A_OPERATION_SOURCE_REGRESSION'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourceCommit=$Pin
  verifiedBlobs=$BlobPass
  expectedBlobs=14
  syntaxChecks=$SyntaxPass
  expectedSyntaxChecks=13
  readerExpectedTests=11
  readerPassedTests=$ReaderPassed
  readerFailedTests=$ReaderFailed
  readerTestExit=$ReaderExit
  hybridAdapterExpectedTests=52
  hybridAdapterPassedTests=$ConsumerPassed
  hybridAdapterFailedTests=$ConsumerFailed
  hybridAdapterTestExit=$ConsumerExit
  existingOperationExpectedTests=6
  existingOperationPassedTests=$OperationPassed
  existingOperationFailedTests=$OperationFailed
  existingOperationTestExit=$OperationExit
  totalExpectedTests=69
  totalPassedTests=([int]$ReaderPassed+[int]$ConsumerPassed+[int]$OperationPassed)
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if(!$Success){throw 'LEGACY_RECEIPT_A_OPERATION_REGRESSION_FAILED'}
 Write-Host 'FINAL_STATUS PASS'
}finally{
 if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}
}
