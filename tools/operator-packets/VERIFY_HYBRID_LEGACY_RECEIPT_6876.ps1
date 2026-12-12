#Requires -Version 5.1
# #6876 combined Legacy receipt producer + hybrid policy consumer verifier.
# Downloads exact pinned source files into TEMP only; no production writes.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$GH='C:\Program Files\GitHub CLI\gh.exe'
$Git='C:\Program Files\Git\cmd\git.exe'
$Node='E:\ZGmini\runtime\node.exe'
$LegacyRepo='ansqhd5774-Choi/zgmini'
$LegacyPin='b8bf88e750f13df69bc8b5b7491d2f3ad6bcc26e'
$HybridRepo='ansqhd5774-Choi/zgmini-pc-control'
$HybridPin='f4c2f333b51378f6d83a16e8a2b35f2b1020d3f3'
$Temp=Join-Path $env:TEMP ('ZGMINI-6876-COMBINED-VERIFY-'+[guid]::NewGuid().ToString('N'))
$LegacyRoot=Join-Path $Temp 'legacy'
$HybridRoot=Join-Path $Temp 'hybrid'
$Files=@(
 @{Repo=$LegacyRepo;Pin=$LegacyPin;Root=$LegacyRoot;Path='scripts/pc-writer/core-release-native.mjs';Name='core-release-native.mjs';Blob='9489f6aa6fb0a9a64c20b621d2169618376480b8'}
 @{Repo=$LegacyRepo;Pin=$LegacyPin;Root=$LegacyRoot;Path='scripts/pc-writer/core-release-native.test.mjs';Name='core-release-native.test.mjs';Blob='568fdcde1e1087d3b80be3115333cb91371bf3fa'}
 @{Repo=$HybridRepo;Pin=$HybridPin;Root=$HybridRoot;Path='sidecar-b/research/hybrid-archive-policy-6876.mjs';Name='hybrid-archive-policy-6876.mjs';Blob='97c3d900a26cceafe8ac1b88e420b8b0ccbff531'}
 @{Repo=$HybridRepo;Pin=$HybridPin;Root=$HybridRoot;Path='sidecar-b/research/hybrid-archive-policy-6876.test.mjs';Name='hybrid-archive-policy-6876.test.mjs';Blob='2ab7380d96a2c7ca74df03c7e754e7150f38629f'}
)
$Verified=0
$Syntax=0
$LegacyOutput=@()
$HybridOutput=@()
$LegacyExit=99
$HybridExit=99
try {
 foreach($Exe in @($GH,$Git,$Node)){
  if(!(Test-Path -LiteralPath $Exe -PathType Leaf)){throw "REQUIRED_TOOL_MISSING: $Exe"}
 }
 New-Item -ItemType Directory -Path $LegacyRoot -Force | Out-Null
 New-Item -ItemType Directory -Path $HybridRoot -Force | Out-Null

 Write-Host '=== 1. FETCH AND VERIFY FOUR PINNED GIT BLOBS ==='
 foreach($Spec in $Files){
  $Raw=& $GH api "repos/$($Spec.Repo)/contents/$($Spec.Path)?ref=$($Spec.Pin)"
  if($LASTEXITCODE -ne 0){throw "SOURCE_FETCH_FAILED: $($Spec.Repo)/$($Spec.Path)"}
  $Obj=$Raw | ConvertFrom-Json
  $Dest=Join-Path $Spec.Root $Spec.Name
  [IO.File]::WriteAllBytes($Dest,[Convert]::FromBase64String($Obj.content))
  $Blob=(& $Git hash-object -- $Dest).Trim()
  if($LASTEXITCODE -ne 0 -or $Blob -cne $Spec.Blob -or $Obj.sha -cne $Spec.Blob){
   throw "BLOB_MISMATCH: $($Spec.Path)"
  }
  $Verified++
  Write-Host "PASS $Blob $($Spec.Repo)/$($Spec.Path)"
 }

 Write-Host '=== 2. NODE SYNTAX: FOUR FILES ==='
 foreach($Spec in $Files){
  $Dest=Join-Path $Spec.Root $Spec.Name
  & $Node --check $Dest
  if($LASTEXITCODE -ne 0){throw "NODE_SYNTAX_FAILED: $($Spec.Path)"}
  $Syntax++
 }
 & $Node --version
 if($LASTEXITCODE -ne 0){throw 'NODE_VERSION_FAILED'}

 Write-Host '=== 3. LEGACY FIXED-ENTRY RECEIPT PRODUCER: 22 TESTS ==='
 Push-Location $LegacyRoot
 try{
  $LegacyOutput=& $Node --test --test-reporter=tap .\core-release-native.test.mjs 2>&1
  $LegacyExit=$LASTEXITCODE
  $LegacyOutput | ForEach-Object { Write-Host $_ }
 }finally{Pop-Location}
 $LegacyReport=$LegacyOutput -join [Environment]::NewLine
 $LegacyPassed=[regex]::Match($LegacyReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $LegacyFailed=[regex]::Match($LegacyReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if($LegacyExit -ne 0 -or $LegacyPassed -ne '22' -or $LegacyFailed -ne '0'){
  throw 'LEGACY_RECEIPT_PRODUCER_TEST_FAILED'
 }

 Write-Host '=== 4. HYBRID POLICY CONSUMER: 39 TESTS ==='
 Push-Location $HybridRoot
 try{
  $HybridOutput=& $Node --test --test-reporter=tap .\hybrid-archive-policy-6876.test.mjs 2>&1
  $HybridExit=$LASTEXITCODE
  $HybridOutput | ForEach-Object { Write-Host $_ }
 }finally{Pop-Location}
 $HybridReport=$HybridOutput -join [Environment]::NewLine
 $HybridPassed=[regex]::Match($HybridReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $HybridFailed=[regex]::Match($HybridReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 $Success=(
  $HybridExit -eq 0 -and $HybridPassed -eq '39' -and $HybridFailed -eq '0' -and
  $LegacyExit -eq 0 -and $LegacyPassed -eq '22' -and $LegacyFailed -eq '0'
 )
 [ordered]@{
  issue=6876
  stage='LEGACY-RECEIPT-PRODUCER-PLUS-HYBRID-CONSUMER'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  legacySourceCommit=$LegacyPin
  hybridSourceCommit=$HybridPin
  verifiedBlobs=$Verified
  expectedBlobs=4
  syntaxChecks=$Syntax
  expectedSyntaxChecks=4
  legacyExpectedTests=22
  legacyPassedTests=$LegacyPassed
  legacyFailedTests=$LegacyFailed
  legacyTestExit=$LegacyExit
  hybridExpectedTests=39
  hybridPassedTests=$HybridPassed
  hybridFailedTests=$HybridFailed
  hybridTestExit=$HybridExit
  totalExpectedTests=61
  totalPassedTests=([int]$LegacyPassed+[int]$HybridPassed)
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if(!$Success){throw 'COMBINED_HYBRID_LEGACY_REGRESSION_FAILED'}
 Write-Host 'FINAL_STATUS: PASS'
}
catch{
 Write-Error $_
 throw
}
finally{
 if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}
}
