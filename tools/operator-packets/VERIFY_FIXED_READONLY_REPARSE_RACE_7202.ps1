#Requires -Version 5.1
# #7202 TEMP-only Windows fixed-read helper / directory-junction race proof.
# No operating paths, Task, scheduler, database, provider, Archive or production writes.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$Repo='ansqhd5774-Choi/zgmini-pc-control'
$Pin='0a1928c8c2081fabd10e2b87bdf91eadec848d84'
$Node='E:\ZGmini\runtime\node.exe'
$Git='C:\Program Files\Git\cmd\git.exe'
$GH='C:\Program Files\GitHub CLI\gh.exe'
$Temp=Join-Path $env:TEMP ('ZGMINI-7202-REPARSE-RACE-'+[guid]::NewGuid().ToString('N'))
$Specs=@(
 @{Path='controller/fixed-readonly-bytes.mjs';Blob='5f61d661b9b1898c4acca73b5199b16011ad2c74';Syntax=$true},
 @{Path='tests/fixed-readonly-bytes.test.mjs';Blob='e422c49e203cd955ca8ce02b3be8fddfdf3c5946';Syntax=$true},
 @{Path='controller/legacy-core-invocation-readonly.mjs';Blob='930a86e8007362894c5c6a2935a9fa42c8263012';Syntax=$true},
 @{Path='tests/legacy-core-invocation-readonly.test.mjs';Blob='d47044d4dffeb9fa64d99b72c0258a5919daaaaf';Syntax=$true},
 @{Path='tests/legacy-core-invocation-hybrid-bridge.test.mjs';Blob='77c137de8e0bd96ef3a9b1ddd002f7a24d8982be';Syntax=$true},
 @{Path='sidecar-b/research/hybrid-archive-policy-6876.mjs';Blob='2fc2d000322c534d7d8d16e1d36166e65f9d1163';Syntax=$true},
 @{Path='sidecar-b/research/hybrid-archive-policy-6876.test.mjs';Blob='18922312661117180fbe5e6c0321f0275355fc9b';Syntax=$true},
 @{Path='sidecar-b/research/archive-successor-action-policy-6876.mjs';Blob='b8c9c0cd65baea0309bc45258f66df510bb4c73b';Syntax=$true},
 @{Path='sidecar-b/research/archive-successor-action-policy-6876.test.mjs';Blob='247074bff788d5e002d00e09fab8947e50f6b5b8';Syntax=$true},
 @{Path='controller/core-runtime-source-readonly.mjs';Blob='2f2b6c883561cb773441e56e56d455e9f03a1e19';Syntax=$true},
 @{Path='controller/core-native-readonly.mjs';Blob='9a2b70cafc854f190eb0ece3254f52a44b2dbf5f';Syntax=$true},
 @{Path='controller/operations.mjs';Blob='31db72f40c4124327dfe8b92660820d96a304fe7';Syntax=$true},
 @{Path='tests/legacy-core-invocation-operation.test.mjs';Blob='d2ec57131d7a32d2878e005fe46dfa357d8d994f';Syntax=$true},
 @{Path='config/operations.json';Blob='fe85832a2948872dc82ef35d3e75f0a752a71b7a';Syntax=$false}
)
$BlobPass=0
$SyntaxPass=0
$HelperPassed='';$HelperFailed='';$HelperSkipped='';$HelperExit=99;$JunctionRacePassed=$false;$HelperPassValid=$false
$ReaderPassed='';$ReaderFailed='';$ReaderExit=99
$HybridPassed='';$HybridFailed='';$HybridExit=99
$AdapterPassed='';$AdapterFailed='';$AdapterExit=99
$OperationPassed='';$OperationFailed='';$OperationExit=99
try {
 foreach($Exe in @($Node,$Git,$GH)) {
  if(!(Test-Path -LiteralPath $Exe -PathType Leaf)){throw "REQUIRED_TOOL_MISSING: $Exe"}
 }
 New-Item -ItemType Directory -Path $Temp -Force | Out-Null

 Write-Host '=== 1. FETCH 14 EXACT INPUT BLOBS AND VERIFY LOCAL GIT OBJECTS ==='
 foreach($Spec in $Specs) {
  $Encoded=& $GH api "repos/$Repo/git/blobs/$($Spec.Blob)" --jq .content
  if($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($Encoded)){throw "GIT_BLOB_FETCH_FAILED: $($Spec.Path)"}
  $Bytes=[Convert]::FromBase64String(($Encoded -replace '\s',''))
  $Target=Join-Path $Temp ($Spec.Path -replace '/', [IO.Path]::DirectorySeparatorChar)
  New-Item -ItemType Directory -Path (Split-Path -Parent $Target) -Force | Out-Null
  [IO.File]::WriteAllBytes($Target,$Bytes)
  $Actual=(& $Git hash-object -- $Target).Trim()
  if($LASTEXITCODE -ne 0 -or $Actual -cne $Spec.Blob){throw "BLOB_MISMATCH: $($Spec.Path) expected=$($Spec.Blob) actual=$Actual"}
  $BlobPass++
  Write-Host "BLOB_PASS $Actual $($Spec.Path)"
 }

 Write-Host '=== 2. NODE SYNTAX: ALL 13 JAVASCRIPT FILES ==='
 foreach($Spec in $Specs) {
  if(!$Spec.Syntax){continue}
  $Target=Join-Path $Temp ($Spec.Path -replace '/', [IO.Path]::DirectorySeparatorChar)
  & $Node --check $Target
  if($LASTEXITCODE -ne 0){throw "NODE_SYNTAX_FAILED: $($Spec.Path)"}
  $SyntaxPass++
 }
 & $Node --version
 if($LASTEXITCODE -ne 0){throw 'NODE_VERSION_FAILED'}

 Write-Host '=== 3. FIXED READ HELPER, WINDOWS JUNCTION RACE INCLUDED: 10 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\fixed-readonly-bytes.test.mjs' 2>&1
  $HelperExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $HelperPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $HelperFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*

 Write-Host '=== 4. LEGACY RECEIPT READER: 11 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-readonly.test.mjs' 2>&1
  $ReaderExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $ReaderPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $ReaderFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($ReaderExit -ne 0 -or $ReaderPassed -ne '11' -or $ReaderFailed -ne '0'){throw 'LEGACY_RECEIPT_READER_TEST_FAILED'}

 Write-Host '=== 5. HYBRID EXECUTION POLICY: 43 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\hybrid-archive-policy-6876.test.mjs' 2>&1
  $HybridExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $HybridPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $HybridFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($HybridExit -ne 0 -or $HybridPassed -ne '43' -or $HybridFailed -ne '0'){throw 'HYBRID_POLICY_TEST_FAILED'}

 Write-Host '=== 6. SUCCESSOR ADAPTER: 9 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\archive-successor-action-policy-6876.test.mjs' 2>&1
  $AdapterExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $AdapterPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $AdapterFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($AdapterExit -ne 0 -or $AdapterPassed -ne '9' -or $AdapterFailed -ne '0'){throw 'SUCCESSOR_ADAPTER_TEST_FAILED'}

 Write-Host '=== 7. A-OPERATION PROJECTION: 4 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-operation.test.mjs' 2>&1
  $OperationExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $OperationPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $OperationFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($OperationExit -ne 0 -or $OperationPassed -ne '4' -or $OperationFailed -ne '0'){throw 'A_OPERATION_PROJECTION_TEST_FAILED'}

 $Success=$BlobPass -eq 14 -and $SyntaxPass -eq 13 -and $JunctionRacePassed -and
  $HelperExit -eq 0 -and $ReaderExit -eq 0 -and $HybridExit -eq 0 -and
  $AdapterExit -eq 0 -and $OperationExit -eq 0
 [ordered]@{
  issue=7202
  stage='WINDOWS_FIXED_READONLY_REPARSE_RACE_TEMP_PROOF'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourceCommit=$Pin
  verifiedBlobs=$BlobPass
  expectedBlobs=14
  syntaxChecks=$SyntaxPass
  expectedSyntaxChecks=13
  helperExpectedTests=10
  helperPassedTests=$HelperPassed
  helperFailedTests=$HelperFailed
  helperSkippedTests=$HelperSkipped
  helperTestExit=$HelperExit
  windowsJunctionRacePassed=$JunctionRacePassed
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
  totalExpectedTests=77
  totalPassedTests=([int]$HelperPassed+[int]$ReaderPassed+[int]$HybridPassed+[int]$AdapterPassed+[int]$OperationPassed)
  totalSkippedTests=([int]$HelperSkipped)
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  sqliteOpened=$false
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if(!$Success){throw 'WINDOWS_FIXED_READONLY_REPARSE_RACE_PROOF_FAILED'}
 Write-Host 'FINAL_STATUS PASS'
} finally {
 if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}
}
).Groups[1].Value
 $HelperSkipped=[regex]::Match($Report,'(?m)^# skipped (\d+)\s*

 Write-Host '=== 4. LEGACY RECEIPT READER: 11 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-readonly.test.mjs' 2>&1
  $ReaderExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $ReaderPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $ReaderFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($ReaderExit -ne 0 -or $ReaderPassed -ne '11' -or $ReaderFailed -ne '0'){throw 'LEGACY_RECEIPT_READER_TEST_FAILED'}

 Write-Host '=== 5. HYBRID EXECUTION POLICY: 43 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\hybrid-archive-policy-6876.test.mjs' 2>&1
  $HybridExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $HybridPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $HybridFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($HybridExit -ne 0 -or $HybridPassed -ne '43' -or $HybridFailed -ne '0'){throw 'HYBRID_POLICY_TEST_FAILED'}

 Write-Host '=== 6. SUCCESSOR ADAPTER: 9 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\archive-successor-action-policy-6876.test.mjs' 2>&1
  $AdapterExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $AdapterPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $AdapterFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($AdapterExit -ne 0 -or $AdapterPassed -ne '9' -or $AdapterFailed -ne '0'){throw 'SUCCESSOR_ADAPTER_TEST_FAILED'}

 Write-Host '=== 7. A-OPERATION PROJECTION: 4 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-operation.test.mjs' 2>&1
  $OperationExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $OperationPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $OperationFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($OperationExit -ne 0 -or $OperationPassed -ne '4' -or $OperationFailed -ne '0'){throw 'A_OPERATION_PROJECTION_TEST_FAILED'}

 $Success=$BlobPass -eq 14 -and $SyntaxPass -eq 13 -and $JunctionRacePassed -and
  $HelperExit -eq 0 -and $ReaderExit -eq 0 -and $HybridExit -eq 0 -and
  $AdapterExit -eq 0 -and $OperationExit -eq 0
 [ordered]@{
  issue=7202
  stage='WINDOWS_FIXED_READONLY_REPARSE_RACE_TEMP_PROOF'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourceCommit=$Pin
  verifiedBlobs=$BlobPass
  expectedBlobs=14
  syntaxChecks=$SyntaxPass
  expectedSyntaxChecks=13
  helperExpectedTests=10
  helperPassedTests=$HelperPassed
  helperFailedTests=$HelperFailed
  helperTestExit=$HelperExit
  windowsJunctionRacePassed=$JunctionRacePassed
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
  totalExpectedTests=77
  totalPassedTests=([int]$HelperPassed+[int]$ReaderPassed+[int]$HybridPassed+[int]$AdapterPassed+[int]$OperationPassed)
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  sqliteOpened=$false
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if(!$Success){throw 'WINDOWS_FIXED_READONLY_REPARSE_RACE_PROOF_FAILED'}
 Write-Host 'FINAL_STATUS PASS'
} finally {
 if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}
}
).Groups[1].Value
 $JunctionRacePassed=$Report -match '(?m)^ok 10 - Windows directory-junction swap after realpath and before open fails closed on handle identity\s*

 Write-Host '=== 4. LEGACY RECEIPT READER: 11 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-readonly.test.mjs' 2>&1
  $ReaderExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $ReaderPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $ReaderFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($ReaderExit -ne 0 -or $ReaderPassed -ne '11' -or $ReaderFailed -ne '0'){throw 'LEGACY_RECEIPT_READER_TEST_FAILED'}

 Write-Host '=== 5. HYBRID EXECUTION POLICY: 43 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\hybrid-archive-policy-6876.test.mjs' 2>&1
  $HybridExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $HybridPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $HybridFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($HybridExit -ne 0 -or $HybridPassed -ne '43' -or $HybridFailed -ne '0'){throw 'HYBRID_POLICY_TEST_FAILED'}

 Write-Host '=== 6. SUCCESSOR ADAPTER: 9 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\archive-successor-action-policy-6876.test.mjs' 2>&1
  $AdapterExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $AdapterPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $AdapterFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($AdapterExit -ne 0 -or $AdapterPassed -ne '9' -or $AdapterFailed -ne '0'){throw 'SUCCESSOR_ADAPTER_TEST_FAILED'}

 Write-Host '=== 7. A-OPERATION PROJECTION: 4 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-operation.test.mjs' 2>&1
  $OperationExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $OperationPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $OperationFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($OperationExit -ne 0 -or $OperationPassed -ne '4' -or $OperationFailed -ne '0'){throw 'A_OPERATION_PROJECTION_TEST_FAILED'}

 $Success=$BlobPass -eq 14 -and $SyntaxPass -eq 13 -and $JunctionRacePassed -and
  $HelperExit -eq 0 -and $ReaderExit -eq 0 -and $HybridExit -eq 0 -and
  $AdapterExit -eq 0 -and $OperationExit -eq 0
 [ordered]@{
  issue=7202
  stage='WINDOWS_FIXED_READONLY_REPARSE_RACE_TEMP_PROOF'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourceCommit=$Pin
  verifiedBlobs=$BlobPass
  expectedBlobs=14
  syntaxChecks=$SyntaxPass
  expectedSyntaxChecks=13
  helperExpectedTests=10
  helperPassedTests=$HelperPassed
  helperFailedTests=$HelperFailed
  helperTestExit=$HelperExit
  windowsJunctionRacePassed=$JunctionRacePassed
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
  totalExpectedTests=77
  totalPassedTests=([int]$HelperPassed+[int]$ReaderPassed+[int]$HybridPassed+[int]$AdapterPassed+[int]$OperationPassed)
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  sqliteOpened=$false
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if(!$Success){throw 'WINDOWS_FIXED_READONLY_REPARSE_RACE_PROOF_FAILED'}
 Write-Host 'FINAL_STATUS PASS'
} finally {
 if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}
}

 $AllowedSymlinkSkip=($HelperSkipped -eq '0') -or ($HelperSkipped -eq '1' -and $Report -match '(?m)^ok 4 - symlinks cannot read outside-root private files # SKIP SYMLINK_UNVERIFIED: Windows symlink creation denied \((EPERM|EACCES)\)\s*

 Write-Host '=== 4. LEGACY RECEIPT READER: 11 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-readonly.test.mjs' 2>&1
  $ReaderExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $ReaderPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $ReaderFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($ReaderExit -ne 0 -or $ReaderPassed -ne '11' -or $ReaderFailed -ne '0'){throw 'LEGACY_RECEIPT_READER_TEST_FAILED'}

 Write-Host '=== 5. HYBRID EXECUTION POLICY: 43 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\hybrid-archive-policy-6876.test.mjs' 2>&1
  $HybridExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $HybridPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $HybridFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($HybridExit -ne 0 -or $HybridPassed -ne '43' -or $HybridFailed -ne '0'){throw 'HYBRID_POLICY_TEST_FAILED'}

 Write-Host '=== 6. SUCCESSOR ADAPTER: 9 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\archive-successor-action-policy-6876.test.mjs' 2>&1
  $AdapterExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $AdapterPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $AdapterFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($AdapterExit -ne 0 -or $AdapterPassed -ne '9' -or $AdapterFailed -ne '0'){throw 'SUCCESSOR_ADAPTER_TEST_FAILED'}

 Write-Host '=== 7. A-OPERATION PROJECTION: 4 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-operation.test.mjs' 2>&1
  $OperationExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $OperationPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $OperationFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($OperationExit -ne 0 -or $OperationPassed -ne '4' -or $OperationFailed -ne '0'){throw 'A_OPERATION_PROJECTION_TEST_FAILED'}

 $Success=$BlobPass -eq 14 -and $SyntaxPass -eq 13 -and $JunctionRacePassed -and
  $HelperExit -eq 0 -and $ReaderExit -eq 0 -and $HybridExit -eq 0 -and
  $AdapterExit -eq 0 -and $OperationExit -eq 0
 [ordered]@{
  issue=7202
  stage='WINDOWS_FIXED_READONLY_REPARSE_RACE_TEMP_PROOF'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourceCommit=$Pin
  verifiedBlobs=$BlobPass
  expectedBlobs=14
  syntaxChecks=$SyntaxPass
  expectedSyntaxChecks=13
  helperExpectedTests=10
  helperPassedTests=$HelperPassed
  helperFailedTests=$HelperFailed
  helperTestExit=$HelperExit
  windowsJunctionRacePassed=$JunctionRacePassed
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
  totalExpectedTests=77
  totalPassedTests=([int]$HelperPassed+[int]$ReaderPassed+[int]$HybridPassed+[int]$AdapterPassed+[int]$OperationPassed)
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  sqliteOpened=$false
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if(!$Success){throw 'WINDOWS_FIXED_READONLY_REPARSE_RACE_PROOF_FAILED'}
 Write-Host 'FINAL_STATUS PASS'
} finally {
 if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}
}
)
 $HelperPassValid=($HelperPassed -eq '10' -and $HelperSkipped -eq '0') -or ($HelperPassed -eq '9' -and $HelperSkipped -eq '1')
 if($HelperExit -ne 0 -or !$HelperPassValid -or $HelperFailed -ne '0' -or !$AllowedSymlinkSkip -or !$JunctionRacePassed){throw 'FIXED_READONLY_OR_WINDOWS_REPARSE_RACE_FAILED'}

 Write-Host '=== 4. LEGACY RECEIPT READER: 11 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-readonly.test.mjs' 2>&1
  $ReaderExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $ReaderPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $ReaderFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($ReaderExit -ne 0 -or $ReaderPassed -ne '11' -or $ReaderFailed -ne '0'){throw 'LEGACY_RECEIPT_READER_TEST_FAILED'}

 Write-Host '=== 5. HYBRID EXECUTION POLICY: 43 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\hybrid-archive-policy-6876.test.mjs' 2>&1
  $HybridExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $HybridPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $HybridFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($HybridExit -ne 0 -or $HybridPassed -ne '43' -or $HybridFailed -ne '0'){throw 'HYBRID_POLICY_TEST_FAILED'}

 Write-Host '=== 6. SUCCESSOR ADAPTER: 9 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\sidecar-b\research\archive-successor-action-policy-6876.test.mjs' 2>&1
  $AdapterExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $AdapterPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $AdapterFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($AdapterExit -ne 0 -or $AdapterPassed -ne '9' -or $AdapterFailed -ne '0'){throw 'SUCCESSOR_ADAPTER_TEST_FAILED'}

 Write-Host '=== 7. A-OPERATION PROJECTION: 4 TESTS ==='
 Push-Location $Temp
 try {
  $Output=& $Node --test --test-reporter=tap '.\tests\legacy-core-invocation-operation.test.mjs' 2>&1
  $OperationExit=$LASTEXITCODE
  $Output | ForEach-Object { Write-Host $_ }
 } finally {Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $OperationPassed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $OperationFailed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($OperationExit -ne 0 -or $OperationPassed -ne '4' -or $OperationFailed -ne '0'){throw 'A_OPERATION_PROJECTION_TEST_FAILED'}

 $Success=$BlobPass -eq 14 -and $SyntaxPass -eq 13 -and $JunctionRacePassed -and
  $HelperExit -eq 0 -and $ReaderExit -eq 0 -and $HybridExit -eq 0 -and
  $AdapterExit -eq 0 -and $OperationExit -eq 0
 [ordered]@{
  issue=7202
  stage='WINDOWS_FIXED_READONLY_REPARSE_RACE_TEMP_PROOF'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourceCommit=$Pin
  verifiedBlobs=$BlobPass
  expectedBlobs=14
  syntaxChecks=$SyntaxPass
  expectedSyntaxChecks=13
  helperExpectedTests=10
  helperPassedTests=$HelperPassed
  helperFailedTests=$HelperFailed
  helperTestExit=$HelperExit
  windowsJunctionRacePassed=$JunctionRacePassed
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
  totalExpectedTests=77
  totalPassedTests=([int]$HelperPassed+[int]$ReaderPassed+[int]$HybridPassed+[int]$AdapterPassed+[int]$OperationPassed)
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  sqliteOpened=$false
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if(!$Success){throw 'WINDOWS_FIXED_READONLY_REPARSE_RACE_PROOF_FAILED'}
 Write-Host 'FINAL_STATUS PASS'
} finally {
 if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}
}
