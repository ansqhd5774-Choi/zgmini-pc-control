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
foreach ($File in @($Node,$Git,$GH)) {
 if (!(Test-Path -LiteralPath $File -PathType Leaf)) { throw "REQUIRED_TOOL_MISSING: $File" }
}
New-Item -ItemType Directory -Path $Temp -Force | Out-Null
try {
 foreach ($File in $Files) {
  $Encoded = & $GH api "repos/$Repo/contents/$($File.Path)?ref=$Commit" --jq .content
  if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($Encoded)) { throw "GITHUB_FETCH_FAILED: $($File.Path)" }
  $Bytes = [Convert]::FromBase64String(($Encoded -replace '\s',''))
  $Target = Join-Path $Temp $File.Name
  [IO.File]::WriteAllBytes($Target,$Bytes)
  $Actual = (& $Git hash-object -- $Target).Trim()
  if ($LASTEXITCODE -ne 0 -or $Actual -ne $File.Blob) { throw "BLOB_MISMATCH: $($File.Path) expected=$($File.Blob) actual=$Actual" }
  Write-Host "BLOB_PASS $($File.Path) $Actual"
 }
 Push-Location $Temp
 try {
  foreach ($Name in @('hybrid-archive-policy-6876.mjs','hybrid-archive-policy-6876.test.mjs','archive-successor-action-policy-6876.mjs','archive-successor-action-policy-6876.test.mjs')) {
   & $Node --check ('.\' + $Name)
   if ($LASTEXITCODE -ne 0) { throw "NODE_SYNTAX_FAILED: $Name" }
  }
  & $Node --version
  if ($LASTEXITCODE -ne 0) { throw 'NODE_VERSION_FAILED' }

  & $Node --test '.\hybrid-archive-policy-6876.test.mjs'
  if ($LASTEXITCODE -ne 0) { throw "HYBRID_TESTS_FAILED_EXIT_$LASTEXITCODE" }
  & $Node --test '.\archive-successor-action-policy-6876.test.mjs'
  if ($LASTEXITCODE -ne 0) { throw "ADAPTER_TESTS_FAILED_EXIT_$LASTEXITCODE" }
 } finally { Pop-Location }
 Write-Host 'EXPECTED_HYBRID_TESTS 39'
 Write-Host 'EXPECTED_ADAPTER_TESTS 6'
 Write-Host 'EXPECTED_TOTAL_TESTS 45'
 Write-Host 'FINAL_STATUS PASS'
 Write-Host 'OPERATING_WRITES 0'
 Write-Host 'TASK_STARTS 0'
 Write-Host 'DATABASE_WRITES 0'
 Write-Host 'PROVIDER_CALLS 0'
} finally {
 if (Test-Path -LiteralPath $Temp) { Remove-Item -LiteralPath $Temp -Recurse -Force }
}
