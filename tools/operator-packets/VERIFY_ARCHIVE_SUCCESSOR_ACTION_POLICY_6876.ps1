$ErrorActionPreference = 'Stop'
$Repo = 'ansqhd5774-Choi/zgmini-pc-control'
$Commit = '390b1e9e721bcee48ecf53705095880e289c79e0'
$Node = 'E:\ZGmini\runtime\node.exe'
$Git = 'C:\Program Files\Git\cmd\git.exe'
$GH = 'C:\Program Files\GitHub CLI\gh.exe'
$Temp = Join-Path $env:TEMP ('ZGMINI-6876-ACTION-POLICY-' + [guid]::NewGuid().ToString('N'))
$Files = @(
 @{ Path='sidecar-b/research/archive-successor-action-policy-6876.mjs'; Name='archive-successor-action-policy-6876.mjs'; Blob='88cfd183a04f4429ea2b644d2865c16680c6f55f' },
 @{ Path='sidecar-b/research/archive-successor-action-policy-6876.test.mjs'; Name='archive-successor-action-policy-6876.test.mjs'; Blob='ff1bc9162c5d0135b045e732620c54537092246a' }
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
  & $Node --check '.\archive-successor-action-policy-6876.mjs'
  if ($LASTEXITCODE -ne 0) { throw 'POLICY_SYNTAX_FAILED' }
  & $Node --check '.\archive-successor-action-policy-6876.test.mjs'
  if ($LASTEXITCODE -ne 0) { throw 'TEST_SYNTAX_FAILED' }
  & $Node --test '.\archive-successor-action-policy-6876.test.mjs'
  if ($LASTEXITCODE -ne 0) { throw "TESTS_FAILED_EXIT_$LASTEXITCODE" }
 } finally { Pop-Location }
 Write-Host 'FINAL_STATUS PASS'
 Write-Host 'OPERATING_WRITES 0'
 Write-Host 'TASK_STARTS 0'
 Write-Host 'DATABASE_WRITES 0'
 Write-Host 'PROVIDER_CALLS 0'
} finally {
 if (Test-Path -LiteralPath $Temp) { Remove-Item -LiteralPath $Temp -Recurse -Force }
}
