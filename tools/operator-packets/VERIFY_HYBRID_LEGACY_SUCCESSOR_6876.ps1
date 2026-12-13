$ErrorActionPreference = 'Stop'
$LegacyRepo = 'ansqhd5774-Choi/zgmini'
$LegacyPin = '672499108a1be6054d56acf59e31cbfb3342a1dd'
$HybridRepo = 'ansqhd5774-Choi/zgmini-pc-control'
$HybridPin = '9015588ff130c069891e593e685d2144b6bdfc0e'
$Node = 'E:\ZGmini\runtime\node.exe'
$Git = 'C:\Program Files\Git\cmd\git.exe'
$GH = 'C:\Program Files\GitHub CLI\gh.exe'
$Temp = Join-Path $env:TEMP ('ZGMINI-6876-FULL-LEGACY-HYBRID-' + [guid]::NewGuid().ToString('N'))
$LegacyRoot = Join-Path $Temp 'legacy'
$HybridRoot = Join-Path $Temp 'hybrid'
$Files = @(
 @{ Repo=$LegacyRepo; Pin=$LegacyPin; Root=$LegacyRoot; Path='scripts/pc-writer/core-release-native.mjs'; Name='core-release-native.mjs'; Blob='6818d035a51933607551da7498b4ce62e47cb3c5' },
 @{ Repo=$LegacyRepo; Pin=$LegacyPin; Root=$LegacyRoot; Path='scripts/pc-writer/core-release-native.test.mjs'; Name='core-release-native.test.mjs'; Blob='a28eca6fc6ce0cf27b2423fc3bd4fa4b2d35f6df' },
 @{ Repo=$HybridRepo; Pin=$HybridPin; Root=$HybridRoot; Path='sidecar-b/research/hybrid-archive-policy-6876.mjs'; Name='hybrid-archive-policy-6876.mjs'; Blob='97c3d900a26cceafe8ac1b88e420b8b0ccbff531' },
 @{ Repo=$HybridRepo; Pin=$HybridPin; Root=$HybridRoot; Path='sidecar-b/research/hybrid-archive-policy-6876.test.mjs'; Name='hybrid-archive-policy-6876.test.mjs'; Blob='2ab7380d96a2c7ca74df03c7e754e7150f38629f' },
 @{ Repo=$HybridRepo; Pin=$HybridPin; Root=$HybridRoot; Path='sidecar-b/research/archive-successor-action-policy-6876.mjs'; Name='archive-successor-action-policy-6876.mjs'; Blob='0d2a35aabe68fca69baac8166eb8d7dc21191976' },
 @{ Repo=$HybridRepo; Pin=$HybridPin; Root=$HybridRoot; Path='sidecar-b/research/archive-successor-action-policy-6876.test.mjs'; Name='archive-successor-action-policy-6876.test.mjs'; Blob='8ae661b29e713dcbc4b2fea2f6b3a20707f3d057' }
)
$Verified = 0
$Syntax = 0
$LegacyExit = 99
$HybridExit = 99
$AdapterExit = 99
$LegacyPassed = ''
$HybridPassed = ''
$AdapterPassed = ''
$LegacyFailed = ''
$HybridFailed = ''
$AdapterFailed = ''
try {
 foreach ($Exe in @($Node,$Git,$GH)) {
  if (!(Test-Path -LiteralPath $Exe -PathType Leaf)) { throw "REQUIRED_TOOL_MISSING: $Exe" }
 }
 New-Item -ItemType Directory -Path $LegacyRoot -Force | Out-Null
 New-Item -ItemType Directory -Path $HybridRoot -Force | Out-Null

 Write-Host '=== 1. FETCH SIX PINNED FILES AND VERIFY GIT BLOBS ==='
 foreach ($File in $Files) {
  $Encoded = & $GH api "repos/$($File.Repo)/contents/$($File.Path)?ref=$($File.Pin)" --jq .content
  if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($Encoded)) { throw "GITHUB_FETCH_FAILED: $($File.Path)" }
  $Bytes = [Convert]::FromBase64String(($Encoded -replace '\s',''))
  $Target = Join-Path $File.Root $File.Name
  [IO.File]::WriteAllBytes($Target,$Bytes)
  $Actual = (& $Git hash-object -- $Target).Trim()
  if ($LASTEXITCODE -ne 0 -or $Actual -cne $File.Blob) { throw "BLOB_MISMATCH: $($File.Path) expected=$($File.Blob) actual=$Actual" }
  Write-Host "BLOB_PASS $($File.Path) $Actual"
  $Verified++
 }

 Write-Host '=== 2. NODE SYNTAX CHECK: SIX FILES ==='
 foreach ($File in $Files) {
  $Target = Join-Path $File.Root $File.Name
  & $Node --check $Target
  if ($LASTEXITCODE -ne 0) { throw "NODE_SYNTAX_FAILED: $($File.Path)" }
  $Syntax++
 }
 & $Node --version
 if ($LASTEXITCODE -ne 0) { throw 'NODE_VERSION_FAILED' }

 Write-Host '=== 3. LEGACY RECEIPT PRODUCER: 25 TESTS ==='
 Push-Location $LegacyRoot
 try {
  $LegacyOutput = & $Node --test --test-reporter=tap '.\core-release-native.test.mjs' 2>&1
  $LegacyExit = $LASTEXITCODE
  $LegacyOutput | ForEach-Object { Write-Host $_ }
 } finally { Pop-Location }
 $LegacyReport = $LegacyOutput -join [Environment]::NewLine
 $LegacyPassed = [regex]::Match($LegacyReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $LegacyFailed = [regex]::Match($LegacyReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if ($LegacyExit -ne 0 -or $LegacyPassed -ne '25' -or $LegacyFailed -ne '0') { throw 'LEGACY_RECEIPT_TEST_FAILED' }

 Write-Host '=== 4. HYBRID POLICY: 39 TESTS ==='
 Push-Location $HybridRoot
 try {
  $HybridOutput = & $Node --test --test-reporter=tap '.\hybrid-archive-policy-6876.test.mjs' 2>&1
  $HybridExit = $LASTEXITCODE
  $HybridOutput | ForEach-Object { Write-Host $_ }
 } finally { Pop-Location }
 $HybridReport = $HybridOutput -join [Environment]::NewLine
 $HybridPassed = [regex]::Match($HybridReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $HybridFailed = [regex]::Match($HybridReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if ($HybridExit -ne 0 -or $HybridPassed -ne '39' -or $HybridFailed -ne '0') { throw 'HYBRID_POLICY_TEST_FAILED' }

 Write-Host '=== 5. SUCCESSOR ADAPTER: 6 TESTS ==='
 Push-Location $HybridRoot
 try {
  $AdapterOutput = & $Node --test --test-reporter=tap '.\archive-successor-action-policy-6876.test.mjs' 2>&1
  $AdapterExit = $LASTEXITCODE
  $AdapterOutput | ForEach-Object { Write-Host $_ }
 } finally { Pop-Location }
 $AdapterReport = $AdapterOutput -join [Environment]::NewLine
 $AdapterPassed = [regex]::Match($AdapterReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $AdapterFailed = [regex]::Match($AdapterReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 if ($AdapterExit -ne 0 -or $AdapterPassed -ne '6' -or $AdapterFailed -ne '0') { throw 'SUCCESSOR_ADAPTER_TEST_FAILED' }

 $Success = $Verified -eq 6 -and $Syntax -eq 6 -and $LegacyExit -eq 0 -and $HybridExit -eq 0 -and $AdapterExit -eq 0
 [ordered]@{
  issue=6876
  stage='LEGACY-RECEIPT-PRODUCER-PLUS-HYBRID-POLICY-PLUS-SUCCESSOR-ADAPTER'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  legacySourceCommit=$LegacyPin
  hybridSourceCommit=$HybridPin
  verifiedBlobs=$Verified
  expectedBlobs=6
  syntaxChecks=$Syntax
  expectedSyntaxChecks=6
  legacyExpectedTests=25
  legacyPassedTests=$LegacyPassed
  legacyFailedTests=$LegacyFailed
  legacyTestExit=$LegacyExit
  hybridExpectedTests=39
  hybridPassedTests=$HybridPassed
  hybridFailedTests=$HybridFailed
  hybridTestExit=$HybridExit
  adapterExpectedTests=6
  adapterPassedTests=$AdapterPassed
  adapterFailedTests=$AdapterFailed
  adapterTestExit=$AdapterExit
  totalExpectedTests=70
  totalPassedTests=([int]$LegacyPassed+[int]$HybridPassed+[int]$AdapterPassed)
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  status=$(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if (!$Success) { throw 'FULL_LEGACY_HYBRID_ADAPTER_REGRESSION_FAILED' }
 Write-Host 'FINAL_STATUS PASS'
} finally {
 if (Test-Path -LiteralPath $Temp) { Remove-Item -LiteralPath $Temp -Recurse -Force }
}
