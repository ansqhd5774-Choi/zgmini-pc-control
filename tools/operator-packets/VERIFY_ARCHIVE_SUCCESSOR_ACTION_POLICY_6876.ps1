$ErrorActionPreference = 'Stop'
$Repo = 'ansqhd5774-Choi/zgmini-pc-control'
$Commit = '9015588ff130c069891e593e685d2144b6bdfc0e'
$Node = 'E:\ZGmini\runtime\node.exe'
$Git = 'C:\Program Files\Git\cmd\git.exe'
$GH = 'C:\Program Files\GitHub CLI\gh.exe'
$Temp = Join-Path $env:TEMP ('ZGMINI-6876-ACTION-POLICY-' + [guid]::NewGuid().ToString('N'))
$Files = @(
 @{ Path='sidecar-b/research/hybrid-archive-policy-6876.mjs'; Name='hybrid-archive-policy-6876.mjs'; Blob='97c3d900a26cceafe8ac1b88e420b8b0ccbff531' },
 @{ Path='sidecar-b/research/hybrid-archive-policy-6876.test.mjs'; Name='hybrid-archive-policy-6876.test.mjs'; Blob='2ab7380d96a2c7ca74df03c7e754e7150f38629f' },
 @{ Path='sidecar-b/research/archive-successor-action-policy-6876.mjs'; Name='archive-successor-action-policy-6876.mjs'; Blob='0d2a35aabe68fca69baac8166eb8d7dc21191976' },
 @{ Path='sidecar-b/research/archive-successor-action-policy-6876.test.mjs'; Name='archive-successor-action-policy-6876.test.mjs'; Blob='8ae661b29e713dcbc4b2fea2f6b3a20707f3d057' }
)
$Verified = 0
$Syntax = 0
$HybridExit = 99
$AdapterExit = 99
$HybridOutput = @()
$AdapterOutput = @()
try {
 foreach ($File in @($Node,$Git,$GH)) {
  if (!(Test-Path -LiteralPath $File -PathType Leaf)) { throw "REQUIRED_TOOL_MISSING: $File" }
 }
 New-Item -ItemType Directory -Path $Temp -Force | Out-Null
 foreach ($File in $Files) {
  $Encoded = & $GH api "repos/$Repo/contents/$($File.Path)?ref=$Commit" --jq .content
  if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($Encoded)) { throw "GITHUB_FETCH_FAILED: $($File.Path)" }
  $Bytes = [Convert]::FromBase64String(($Encoded -replace '\s',''))
  $Target = Join-Path $Temp $File.Name
  [IO.File]::WriteAllBytes($Target,$Bytes)
  $Actual = (& $Git hash-object -- $Target).Trim()
  if ($LASTEXITCODE -ne 0 -or $Actual -cne $File.Blob) { throw "BLOB_MISMATCH: $($File.Path) expected=$($File.Blob) actual=$Actual" }
  Write-Host "BLOB_PASS $($File.Path) $Actual"
  $Verified++
 }
 Push-Location $Temp
 try {
  foreach ($Name in @('hybrid-archive-policy-6876.mjs','hybrid-archive-policy-6876.test.mjs','archive-successor-action-policy-6876.mjs','archive-successor-action-policy-6876.test.mjs')) {
   & $Node --check ('.\' + $Name)
   if ($LASTEXITCODE -ne 0) { throw "NODE_SYNTAX_FAILED: $Name" }
   $Syntax++
  }
  & $Node --version
  if ($LASTEXITCODE -ne 0) { throw 'NODE_VERSION_FAILED' }

  $HybridOutput = & $Node --test --test-reporter=tap '.\hybrid-archive-policy-6876.test.mjs' 2>&1
  $HybridExit = $LASTEXITCODE
  $HybridOutput | ForEach-Object { Write-Host $_ }
  $HybridReport = $HybridOutput -join [Environment]::NewLine
  $HybridPassed = [regex]::Match($HybridReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
  $HybridFailed = [regex]::Match($HybridReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
  if ($HybridExit -ne 0 -or $HybridPassed -ne '39' -or $HybridFailed -ne '0') { throw 'HYBRID_TEST_COUNT_OR_RESULT_MISMATCH' }

  $AdapterOutput = & $Node --test --test-reporter=tap '.\archive-successor-action-policy-6876.test.mjs' 2>&1
  $AdapterExit = $LASTEXITCODE
  $AdapterOutput | ForEach-Object { Write-Host $_ }
  $AdapterReport = $AdapterOutput -join [Environment]::NewLine
  $AdapterPassed = [regex]::Match($AdapterReport,'(?m)^# pass (\d+)\s*$').Groups[1].Value
  $AdapterFailed = [regex]::Match($AdapterReport,'(?m)^# fail (\d+)\s*$').Groups[1].Value
  if ($AdapterExit -ne 0 -or $AdapterPassed -ne '6' -or $AdapterFailed -ne '0') { throw 'ADAPTER_TEST_COUNT_OR_RESULT_MISMATCH' }
 } finally { Pop-Location }

 $Success = $Verified -eq 4 -and $Syntax -eq 4 -and $HybridExit -eq 0 -and $AdapterExit -eq 0
 [ordered]@{
  issue = 6876
  stage = 'RAW_NATIVE_LEGACY_RECEIPT_POLICY_ADAPTER'
  sourceCommit = $Commit
  checkedAt = [DateTimeOffset]::Now.ToString('o')
  verifiedBlobs = $Verified
  expectedBlobs = 4
  syntaxChecks = $Syntax
  expectedSyntaxChecks = 4
  hybridExpected = 39
  hybridPassed = $HybridPassed
  hybridFailed = $HybridFailed
  adapterExpected = 6
  adapterPassed = $AdapterPassed
  adapterFailed = $AdapterFailed
  totalExpected = 45
  totalPassed = ([int]$HybridPassed + [int]$AdapterPassed)
  hybridExit = $HybridExit
  adapterExit = $AdapterExit
  productionFilesChanged = 0
  taskStarts = 0
  databaseWrites = 0
  providerCalls = 0
  operationalWrites = 0
  status = $(if($Success){'PASS'}else{'FAIL'})
 } | ConvertTo-Json -Depth 5
 if (!$Success) { throw 'ARCHIVE_SUCCESSOR_ACTION_POLICY_REGRESSION_FAILED' }
 Write-Host 'FINAL_STATUS PASS'
} finally {
 if (Test-Path -LiteralPath $Temp) { Remove-Item -LiteralPath $Temp -Recurse -Force }
}
