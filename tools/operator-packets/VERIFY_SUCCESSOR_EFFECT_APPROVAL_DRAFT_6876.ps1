$ErrorActionPreference = 'Stop'
$Repo = 'ansqhd5774-Choi/zgmini-pc-control'
$Commit = 'd3f6c54f927766918b0ffc2f974a0f725e84ba9d'
$Node = 'E:\ZGmini\runtime\node.exe'
$Git = 'C:\Program Files\Git\cmd\git.exe'
$GH = 'C:\Program Files\GitHub CLI\gh.exe'
$Temp = Join-Path $env:TEMP ('ZGMINI-6876-EFFECT-DRAFT-' + [guid]::NewGuid().ToString('N'))
$Files = @(
 @{ Path='sidecar-b/research/v3-preimage-6876.mjs'; Name='v3-preimage-6876.mjs'; Blob='0ae4bc0cc1d73f3ead388ab5936889867865e8b1' },
 @{ Path='sidecar-b/research/successor-effect-approval-shape-6876.mjs'; Name='successor-effect-approval-shape-6876.mjs'; Blob='2102aa1e3aa605c54c0ce64d807e014580ca5056' },
 @{ Path='sidecar-b/research/successor-effect-approval-shape-6876.test.mjs'; Name='successor-effect-approval-shape-6876.test.mjs'; Blob='182b938140d76ff3273ade0f751c00cce781ad2c' }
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
  & $Node --check '.\v3-preimage-6876.mjs'; if ($LASTEXITCODE -ne 0) { throw 'V3_SYNTAX_FAILED' }
  & $Node --check '.\successor-effect-approval-shape-6876.mjs'; if ($LASTEXITCODE -ne 0) { throw 'MODULE_SYNTAX_FAILED' }
  & $Node --check '.\successor-effect-approval-shape-6876.test.mjs'; if ($LASTEXITCODE -ne 0) { throw 'TEST_SYNTAX_FAILED' }
  & $Node --test '.\successor-effect-approval-shape-6876.test.mjs'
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
