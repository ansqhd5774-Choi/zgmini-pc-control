#Requires -Version 5.1
# #7140 independent Legacy receipt proof and installed A-operation contract verifier.
# TEMP-only: fetch immutable blobs, syntax and fixture tests; no production side effects.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$Repo='ansqhd5774-Choi/zgmini-pc-control'
$Pin='2623149363bec19d46d6422eeb3940498d83760e'
$Node='E:\ZGmini\runtime\node.exe'
$Git='C:\Program Files\Git\cmd\git.exe'
$GH='C:\Program Files\GitHub CLI\gh.exe'
$Temp=Join-Path $env:TEMP ('ZGMINI-7140-RECEIPT-PROOF-'+[guid]::NewGuid().ToString('N'))
$Specs=@(
 @{Path='controller/legacy-core-invocation-readonly.mjs';Blob='930a86e8007362894c5c6a2935a9fa42c8263012';Syntax=$true},
 @{Path='tests/legacy-core-invocation-readonly.test.mjs';Blob='d47044d4dffeb9fa64d99b72c0258a5919daaaaf';Syntax=$true},
 @{Path='tests/legacy-core-invocation-hybrid-bridge.test.mjs';Blob='77c137de8e0bd96ef3a9b1ddd002f7a24d8982be';Syntax=$true},
 @{Path='sidecar-b/research/hybrid-archive-policy-6876.mjs';Blob='2fc2d000322c534d7d8d16e1d36166e65f9d1163';Syntax=$true},
 @{Path='sidecar-b/research/hybrid-archive-policy-6876.test.mjs';Blob='18922312661117180fbe5e6c0321f0275355fc9b';Syntax=$true},
 @{Path='sidecar-b/research/archive-successor-action-policy-6876.mjs';Blob='b8c9c0cd65baea0309bc45258f66df510bb4c73b';Syntax=$true},
 @{Path='sidecar-b/research/archive-successor-action-policy-6876.test.mjs';Blob='247074bff788d5e002d00e09fab8947e50f6b5b8';Syntax=$true},
 @{Path='controller/fixed-readonly-bytes.mjs';Blob='94927a3f937a44f40e9867ca83aa54f8763e8cfa';Syntax=$true},
 @{Path='controller/core-runtime-source-readonly.mjs';Blob='2f2b6c883561cb773441e56e56d455e9f03a1e19';Syntax=$true},
 @{Path='controller/core-native-readonly.mjs';Blob='5e23dae8e6a677f93cfba6461fd45c4ad9ba7b97';Syntax=$true},
 @{Path='controller/operations.mjs';Blob='31db72f40c4124327dfe8b92660820d96a304fe7';Syntax=$true},
 @{Path='tests/legacy-core-invocation-operation.test.mjs';Blob='d2ec57131d7a32d2878e005fe46dfa357d8d994f';Syntax=$true},
 @{Path='config/operations.json';Blob='fe85832a2948872dc82ef35d3e75f0a752a71b7a';Syntax=$false}
)
$BlobPass=0
$SyntaxPass=0
$ReaderPassed=''
$ReaderFailed=''
$HybridPassed=''
$HybridFailed=''
$AdapterPassed=''
$AdapterFailed=''
$OperationPassed=''
$OperationFailed=''
$ReaderExit=99
$HybridExit=99
$AdapterExit=99
$OperationExit=99
try{
 foreach($Exe in @($Node,$Git,$GH)){
  if(!(Test-Path -LiteralPath $Exe -PathType Leaf)){throw "REQUIRED_TOOL_MISSING: $Exe"}
 }
 New-Item -ItemType Directory -Path $Temp -Force | Out-Null
 Write-Host '=== 1. FETCH 13 EXACT INPUT FILES AND VERIFY GIT BLOBS ==='
 foreach($Spec in $Specs){
  $Encoded=& $GH api "repos/$Repo/git/blobs/$($Spec.Blob)" --jq .content
  if($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($Encoded)){throw "GITHUB_BLOB_FETCH_FAILED: $($Spec.Path)"}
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
 Write-Host '=== 2. NODE SYNTAX: ALL 12 JAVASCRIPT FILES ==='
 foreach($Spec in $Specs){
  if(!$Spec.Syntax){continue}
  $Target=Join-Path $Temp ($Spec.Path -replace '/', [IO.Path]::DirectorySeparatorChar)
  & $Node --check $Target
  if($LASTEXITCODE -ne 0){throw "NODE_SYNTAX_FAILED: $($Spec.Path)"}
  $SyntaxPass++
 }
 & $Node --version
 if($LASTEXITCODE -ne 0){throw 'NODE_VERSION_FAILED'}
 Write-Host '=== 3. FIXED-PATH LEGACY RECEIPT READER: 11 TESTS ==='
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
 Write-Host '=== 4. HYBRID EXECUTION POLICY: 43 TESTS ==='
 Push-Location $Temp
 try{
  $HybridOutput=& $Node --test --test-reporter=tap '.\sidecar-b\research\hybrid-archive-policy-6876.test.mjs' 2>&1
  $HybridExit=$LASTEXITCODE
  $HybridOutput | ForEach-Object { Write-Host $_ }
 }finally{Pop-Location}
 $HybridReport=$HybridOutput -join [Environment]::NewLine
 $HybridPassed=[regex]::Match($HybridReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $HybridFailed=[regex]::Match($HybridReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($HybridExit -ne 0 -or $HybridPassed -ne '43' -or $HybridFailed -ne '0'){throw 'HYBRID_POLICY_TEST_FAILED'}
 Write-Host '=== 5. SUCCESSOR ADAPTER: 9 TESTS ==='
 Push-Location $Temp
 try{
  $AdapterOutput=& $Node --test --test-reporter=tap '.\sidecar-b\research\archive-successor-action-policy-6876.test.mjs' 2>&1
  $AdapterExit=$LASTEXITCODE
  $AdapterOutput | ForEach-Object { Write-Host $_ }
 }finally{Pop-Location}
 $AdapterReport=$AdapterOutput -join [Environment]::NewLine
 $AdapterPassed=[regex]::Match($AdapterReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $AdapterFailed=[regex]::Match($AdapterReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($AdapterExit -ne 0 -or $AdapterPassed -ne '9' -or $AdapterFailed -ne '0'){throw 'SUCCESSOR_ADAPTER_TEST_FAILED'}
 Write-Host '=== 6. LIVE RECEIPT A-OPERATION PROJECTION: 4 TESTS ==='
 Push-Location $Temp
 try{
  $OperationOutput=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-operation.test.mjs' 2>&1
  $OperationExit=$LASTEXITCODE
  $OperationOutput | ForEach-Object { Write-Host $_ }
 }finally{Pop-Location}
 $OperationReport=$OperationOutput -join [Environment]::NewLine
 $OperationPassed=[regex]::Match($OperationReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $OperationFailed=[regex]::Match($OperationReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($OperationExit -ne 0 -or $OperationPassed -ne '4' -or $OperationFailed -ne '0'){throw 'LEGACY_RECEIPT_OPERATION_TEST_FAILED'}
 $Success=$BlobPass -eq 13 -and $SyntaxPass -eq 12 -and
  $ReaderExit -eq 0 -and $HybridExit -eq 0 -and $AdapterExit -eq 0 -and $OperationExit -eq 0
 [ordered]@{
  issue=7140
  stage='INDEPENDENT_LEGACY_RECEIPT_SOURCE_PROOF_AND_LIVE_A_OPERATION'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourceCommit=$Pin
  verifiedBlobs=$BlobPass
  expectedBlobs=13
  syntaxChecks=$SyntaxPass
  expectedSyntaxChecks=12
  readerExpectedTests=11
  readerPassedTests=$ReaderPassed
  readerFailedTests=$ReaderFailed
  readerTestExit=$ReaderExit
  hybridExpectedTests=43
  hybridPassedTests=$HybridPassed
  hybridFailedTests=$HybridFailed
  hybridTestExit=$HybridExit
  adapterExpectedTests=9
  adapterPassedTests=$AdapterPassed
  adapterFailedTests=$AdapterFailed
  adapterTestExit=$AdapterExit
  operationExpectedTests=4
  operationPassedTests=$OperationPassed
  operationFailedTests=$OperationFailed
  operationTestExit=$OperationExit
  totalExpectedTests=67
  totalPassedTests=([int]$ReaderPassed+[int]$HybridPassed+[int]$AdapterPassed+[int]$OperationPassed)
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if(!$Success){throw 'LEGACY_RECEIPT_PROOF_REGRESSION_FAILED'}
 Write-Host 'FINAL_STATUS PASS'
}finally{
 if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}
}
