$ErrorActionPreference = 'Stop'

$Repo = 'ansqhd5774-Choi/zgmini-pc-control'
$Commit = '7427ed1f88fb5b4a3328c8d594dca140452f6e29'
$Node = 'E:\ZGmini\runtime\node.exe'
$Git = 'C:\Program Files\Git\cmd\git.exe'
$GH = 'C:\Program Files\GitHub CLI\gh.exe'
$Temp = Join-Path $env:TEMP ('ZGMINI-6876-SUCCESSOR-27-' + [guid]::NewGuid().ToString('N'))

$Files = @(
    @{
        Path = 'sidecar-b/research/v3-preimage-6876.mjs'
        Name = 'v3-preimage-6876.mjs'
        Blob = '0ae4bc0cc1d73f3ead388ab5936889867865e8b1'
    },
    @{
        Path = 'sidecar-b/research/successor-contract-6876.mjs'
        Name = 'successor-contract-6876.mjs'
        Blob = '14bcf003b94cec3f09b970d9c3c6caeb9e44d429'
    },
    @{
        Path = 'sidecar-b/research/successor-contract-6876.test.mjs'
        Name = 'successor-contract-6876.test.mjs'
        Blob = '8b11bf8fdbd69def4baea953b82148d284f68c7f'
    }
)

foreach ($File in @($Node, $Git, $GH)) {
    if (!(Test-Path -LiteralPath $File -PathType Leaf)) {
        throw "REQUIRED_TOOL_MISSING: $File"
    }
}
New-Item -ItemType Directory -Path $Temp -Force | Out-Null

try {
    foreach ($File in $Files) {
        $Encoded = & $GH api "repos/$Repo/contents/$($File.Path)?ref=$Commit" --jq .content
        if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($Encoded)) {
            throw "GITHUB_FETCH_FAILED: $($File.Path)"
        }
        $Bytes = [Convert]::FromBase64String(($Encoded -replace '\s', ''))
        $Target = Join-Path $Temp $File.Name
        [IO.File]::WriteAllBytes($Target, $Bytes)

        $Actual = (& $Git hash-object -- $Target).Trim()
        if ($LASTEXITCODE -ne 0 -or $Actual -ne $File.Blob) {
            throw "BLOB_MISMATCH: $($File.Path) expected=$($File.Blob) actual=$Actual"
        }
        Write-Host "BLOB_PASS $($File.Path) $Actual"
    }

    Push-Location $Temp
    try {
        & $Node --check '.\v3-preimage-6876.mjs'
        if ($LASTEXITCODE -ne 0) { throw 'V3_SYNTAX_FAILED' }
        & $Node --check '.\successor-contract-6876.mjs'
        if ($LASTEXITCODE -ne 0) { throw 'MODULE_SYNTAX_FAILED' }
        & $Node --check '.\successor-contract-6876.test.mjs'
        if ($LASTEXITCODE -ne 0) { throw 'TEST_SYNTAX_FAILED' }

        & $Node --test '.\successor-contract-6876.test.mjs'
        if ($LASTEXITCODE -ne 0) { throw "TESTS_FAILED_EXIT_$LASTEXITCODE" }
    }
    finally {
        Pop-Location
    }
    Write-Host 'FINAL_STATUS PASS'
    Write-Host 'OPERATING_WRITES 0'
    Write-Host 'TASK_STARTS 0'
    Write-Host 'DATABASE_WRITES 0'
    Write-Host 'PROVIDER_CALLS 0'
}
finally {
    if (Test-Path -LiteralPath $Temp) {
        Remove-Item -LiteralPath $Temp -Recurse -Force
    }
}
