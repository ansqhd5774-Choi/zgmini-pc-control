#Requires -Version 5.1
# #6846 TEMP-only exact Legacy Controller overlay proof. No production side effects.
# No operating paths, Task, scheduler, database, provider, Archive or production writes.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$Repo = 'ansqhd5774-Choi/zgmini-pc-control'
$Pin = 'dfd49c5b4f116fe02d2bb7a1ddecb79c43e1758e'
$Node = 'E:\ZGmini\runtime\node.exe'
$Git = 'C:\Program Files\Git\cmd\git.exe'
$GH = 'C:\Program Files\GitHub CLI\gh.exe'
$Temp = Join-Path $env:TEMP ('ZGMINI-6846-LEGACY-OVERLAY-R8-' + [guid]::NewGuid().ToString('N'))

$Specs = @(
    @{ Path = 'controller/fixed-readonly-bytes.mjs'; Blob = '44658aa767e66643b2c4472bceb1dd4c87ee3fee'; Syntax = $true },
    @{ Path = 'tests/fixed-readonly-bytes.test.mjs'; Blob = '96368cf76d69a4dbc76a8b9384c0a5eabd9e23d8'; Syntax = $true },
    @{ Path = 'controller/legacy-core-invocation-readonly.mjs'; Blob = '930a86e8007362894c5c6a2935a9fa42c8263012'; Syntax = $true },
    @{ Path = 'tests/legacy-core-invocation-readonly.test.mjs'; Blob = 'd47044d4dffeb9fa64d99b72c0258a5919daaaaf'; Syntax = $true },
    @{ Path = 'tests/legacy-core-invocation-hybrid-bridge.test.mjs'; Blob = '77c137de8e0bd96ef3a9b1ddd002f7a24d8982be'; Syntax = $true },
    @{ Path = 'sidecar-b/research/hybrid-archive-policy-6876.mjs'; Blob = '2fc2d000322c534d7d8d16e1d36166e65f9d1163'; Syntax = $true },
    @{ Path = 'sidecar-b/research/hybrid-archive-policy-6876.test.mjs'; Blob = '18922312661117180fbe5e6c0321f0275355fc9b'; Syntax = $true },
    @{ Path = 'sidecar-b/research/archive-successor-action-policy-6876.mjs'; Blob = 'b8c9c0cd65baea0309bc45258f66df510bb4c73b'; Syntax = $true },
    @{ Path = 'sidecar-b/research/archive-successor-action-policy-6876.test.mjs'; Blob = '247074bff788d5e002d00e09fab8947e50f6b5b8'; Syntax = $true },
    @{ Path = 'controller/core-runtime-source-readonly.mjs'; Blob = '2f2b6c883561cb773441e56e56d455e9f03a1e19'; Syntax = $true },
    @{ Path = 'controller/core-native-readonly.mjs'; Blob = '9a2b70cafc854f190eb0ece3254f52a44b2dbf5f'; Syntax = $true },
    @{ Path = 'controller/operations.mjs'; Blob = 'a69300a38a2955261ed2b4ae40c685478ea98f99'; Syntax = $true },
    @{ Path = 'tests/legacy-core-invocation-operation.test.mjs'; Blob = 'd2ec57131d7a32d2878e005fe46dfa357d8d994f'; Syntax = $true },
    @{ Path = 'config/operations.json'; Blob = '7d90002ef107239a8765ef2da1aa95d3f24ca430'; Syntax = $false }
)

function Get-TapCount {
    param(
        [object[]]$Lines,
        [string]$Prefix
    )
    foreach ($Line in $Lines) {
        $Value = [string]$Line
        if ($Value.StartsWith($Prefix, [StringComparison]::Ordinal)) {
            return $Value.Substring($Prefix.Length).Trim()
        }
    }
    return ''
}

function Invoke-NodeTap {
    param(
        [string]$Label,
        [string]$RelativeTestPath
    )
    Write-Host $Label
    Push-Location $Temp
    try {
        $Lines = @(& $Node --test --test-reporter=tap $RelativeTestPath 2>&1)
        $Code = $LASTEXITCODE
    }
    finally {
        Pop-Location
    }
    foreach ($Line in $Lines) {
        Write-Host ([string]$Line)
    }
    [pscustomobject]@{
        ExitCode = $Code
        Lines = $Lines
        Passed = Get-TapCount -Lines $Lines -Prefix '# pass '
        Failed = Get-TapCount -Lines $Lines -Prefix '# fail '
        Skipped = Get-TapCount -Lines $Lines -Prefix '# skipped '
    }
}

$BlobPass = 0
$SyntaxPass = 0
$HelperPassed = ''
$HelperFailed = ''
$HelperSkipped = ''
$HelperExit = 99
$JunctionRacePassed = $false
$ReaderPassed = ''
$ReaderFailed = ''
$ReaderExit = 99
$HybridPassed = ''
$HybridFailed = ''
$HybridExit = 99
$AdapterPassed = ''
$AdapterFailed = ''
$AdapterExit = 99
$OperationPassed = ''
$OperationFailed = ''
$OperationExit = 99
$OperationRegistrationVerified = $false
$OperationDispatchVerified = $false

try {
    foreach ($Exe in @($Node, $Git, $GH)) {
        if (!(Test-Path -LiteralPath $Exe -PathType Leaf)) {
            throw "REQUIRED_TOOL_MISSING: $Exe"
        }
    }

    New-Item -ItemType Directory -Path $Temp -Force | Out-Null

    Write-Host '=== 1. FETCH 14 EXACT INPUT BLOBS AND VERIFY LOCAL GIT OBJECTS ==='
    foreach ($Spec in $Specs) {
        $Encoded = & $GH api "repos/$Repo/git/blobs/$($Spec.Blob)" --jq .content
        if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace(($Encoded -join ''))) {
            throw "GIT_BLOB_FETCH_FAILED: $($Spec.Path)"
        }

        $Bytes = [Convert]::FromBase64String((($Encoded -join '') -replace '\s', ''))
        $Target = Join-Path $Temp ($Spec.Path -replace '/', [IO.Path]::DirectorySeparatorChar)
        New-Item -ItemType Directory -Path (Split-Path -Parent $Target) -Force | Out-Null
        [IO.File]::WriteAllBytes($Target, $Bytes)

        $Actual = (& $Git hash-object -- $Target).Trim()
        if ($LASTEXITCODE -ne 0 -or $Actual -cne $Spec.Blob) {
            throw "BLOB_MISMATCH: $($Spec.Path) expected=$($Spec.Blob) actual=$Actual"
        }

        $BlobPass++
        Write-Host "BLOB_PASS $Actual $($Spec.Path)"
    }

    if ($BlobPass -ne 14) {
        throw "BLOB_COUNT_MISMATCH: $BlobPass"
    }

    Write-Host '=== 2. NODE SYNTAX: ALL 13 JAVASCRIPT FILES ==='
    foreach ($Spec in $Specs) {
        if (!$Spec.Syntax) { continue }
        $Target = Join-Path $Temp ($Spec.Path -replace '/', [IO.Path]::DirectorySeparatorChar)
        & $Node --check $Target
        if ($LASTEXITCODE -ne 0) {
            throw "NODE_SYNTAX_FAILED: $($Spec.Path)"
        }
        $SyntaxPass++
    }

    & $Node --version
    if ($LASTEXITCODE -ne 0) { throw 'NODE_VERSION_FAILED' }
    if ($SyntaxPass -ne 13) { throw "SYNTAX_COUNT_MISMATCH: $SyntaxPass" }

    Write-Host '=== 2A. EXACT A-OP REGISTRY AND DISPATCH CONTRACT ==='
    $ConfigPath = Join-Path $Temp 'config/operations.json'
    $OperationsPath = Join-Path $Temp 'controller/operations.mjs'
    $Config = [IO.File]::ReadAllText($ConfigPath) | ConvertFrom-Json
    $Matches = @($Config.operations.PSObject.Properties | Where-Object {
        $_.Name -ceq 'legacy-core-invocation-proof-readonly'
    })
    if ($Matches.Count -ne 1) { throw 'LEGACY_A_OPERATION_REGISTRATION_COUNT_INVALID' }
    $Registration = $Matches[0].Value
    $OperationRegistrationVerified = (
        $Registration.grade -ceq 'A' -and
        $Registration.timeoutSeconds -eq 60 -and
        $Registration.resource -ceq 'light'
    )
    if (!$OperationRegistrationVerified) { throw 'LEGACY_A_OPERATION_REGISTRATION_INVALID' }

    $OperationsText = [IO.File]::ReadAllText($OperationsPath)
    $ImportLine = "import {readLegacyCoreInvocationProof,projectLegacyCoreInvocationProof} from './legacy-core-invocation-readonly.mjs';"
    $DispatchHeader = "if(request.operation==='legacy-core-invocation-proof-readonly')"
    $DispatchReturn = "return projectLegacyCoreInvocationProof(readLegacyCoreInvocationProof());"
    $ImportCount = [regex]::Matches($OperationsText, [regex]::Escape($ImportLine)).Count
    $DispatchPattern = [regex]::Escape($DispatchHeader) + '\s*' + [regex]::Escape($DispatchReturn)
    $DispatchCount = [regex]::Matches($OperationsText, $DispatchPattern).Count
    $OperationDispatchVerified = ($ImportCount -eq 1 -and $DispatchCount -eq 1)
    if (!$OperationDispatchVerified) {
        throw "LEGACY_A_OPERATION_DISPATCH_INVALID: import=$ImportCount dispatch=$DispatchCount"
    }
    $ObserverRegistrationMatches = @($Config.operations.PSObject.Properties | Where-Object {
        $_.Name -ceq 'controller-operating-audit-readonly'
    })
    if ($ObserverRegistrationMatches.Count -ne 1) { throw 'CONTROLLER_HASH_OBSERVER_REGISTRATION_COUNT_INVALID' }
    $ObserverRegistration = $ObserverRegistrationMatches[0].Value
    $ObserverRegistrationVerified = (
        $ObserverRegistration.grade -ceq 'A' -and
        $ObserverRegistration.timeoutSeconds -eq 60 -and
        $ObserverRegistration.resource -ceq 'light'
    )
    if (!$ObserverRegistrationVerified) { throw 'CONTROLLER_HASH_OBSERVER_REGISTRATION_INVALID' }

    $ObserverDefinitionCount = [regex]::Matches($OperationsText, [regex]::Escape('export function inspectPinnedControllerFileEvidence(')).Count
    $ObserverCallCount = [regex]::Matches($OperationsText, [regex]::Escape('const controllerFileEvidence=inspectPinnedControllerFileEvidence({filesystem,controlRoot,host});')).Count
    $ObserverDispatch = "if(request.operation==='controller-operating-audit-readonly')return inspectControllerOperatingAuditReadonly();"
    $ObserverDispatchCount = [regex]::Matches($OperationsText, [regex]::Escape($ObserverDispatch)).Count
    $ObserverEvidenceCount = [regex]::Matches($OperationsText, [regex]::Escape('controllerFileEvidence,')).Count
    $ObserverPreserved = ($ObserverDefinitionCount -eq 1 -and $ObserverCallCount -eq 1 -and $ObserverDispatchCount -eq 1 -and $ObserverEvidenceCount -eq 1)
    if (!$ObserverPreserved) {
        throw "CONTROLLER_HASH_OBSERVER_NOT_PRESERVED: definition=$ObserverDefinitionCount call=$ObserverCallCount dispatch=$ObserverDispatchCount evidence=$ObserverEvidenceCount"
    }

    Write-Host 'REGISTRY_PASS operation=legacy-core-invocation-proof-readonly grade=A timeout=60 resource=light'
    Write-Host 'DISPATCH_PASS fixed-reader-import=1 fixed-dispatch=1'
    Write-Host 'OBSERVER_PRESERVATION_PASS operation=controller-operating-audit-readonly grade=A timeout=60 resource=light definition=1 call=1 dispatch=1 evidence=1'

    Write-Host '=== 3. FIXED READ HELPER, WINDOWS JUNCTION RACE INCLUDED ==='
    $Helper = Invoke-NodeTap -Label 'HELPER_TAP_BEGIN' -RelativeTestPath '.\tests\fixed-readonly-bytes.test.mjs'
    $HelperExit = $Helper.ExitCode
    $HelperPassed = $Helper.Passed
    $HelperFailed = $Helper.Failed
    $HelperSkipped = $Helper.Skipped

    $HelperLines = @($Helper.Lines | ForEach-Object { [string]$_ })
    $RaceLine = $HelperLines | Where-Object {
        $_.StartsWith('ok 10 - Windows directory-junction swap after realpath and before open fails closed on handle identity', [StringComparison]::Ordinal)
    } | Select-Object -First 1
    $JunctionRacePassed = $null -ne $RaceLine

    $KnownSymlinkSkip = $false
    foreach ($Line in $HelperLines) {
        if ($Line.StartsWith('ok 4 - symlinks cannot read outside-root private files # SKIP SYMLINK_UNVERIFIED:', [StringComparison]::Ordinal) -and
            ($Line.Contains('(EPERM)') -or $Line.Contains('(EACCES)'))) {
            $KnownSymlinkSkip = $true
        }
    }

    $HelperCountsValid = ($HelperPassed -eq '10' -and $HelperSkipped -eq '0') -or
        ($HelperPassed -eq '9' -and $HelperSkipped -eq '1' -and $KnownSymlinkSkip)

    if ($HelperExit -ne 0 -or !$HelperCountsValid -or $HelperFailed -ne '0' -or !$JunctionRacePassed) {
        throw "HELPER_TEST_FAILED: exit=$HelperExit pass=$HelperPassed fail=$HelperFailed skipped=$HelperSkipped junctionRace=$JunctionRacePassed"
    }

    Write-Host '=== 4. LEGACY RECEIPT READER: 11 TESTS ==='
    $Reader = Invoke-NodeTap -Label 'LEGACY_READER_TAP_BEGIN' -RelativeTestPath '.\tests\legacy-core-invocation-readonly.test.mjs'
    $ReaderExit = $Reader.ExitCode
    $ReaderPassed = $Reader.Passed
    $ReaderFailed = $Reader.Failed
    if ($ReaderExit -ne 0 -or $ReaderPassed -ne '11' -or $ReaderFailed -ne '0') {
        throw "LEGACY_RECEIPT_READER_TEST_FAILED: exit=$ReaderExit pass=$ReaderPassed fail=$ReaderFailed"
    }

    Write-Host '=== 5. HYBRID EXECUTION POLICY: 43 TESTS ==='
    $Hybrid = Invoke-NodeTap -Label 'HYBRID_POLICY_TAP_BEGIN' -RelativeTestPath '.\sidecar-b\research\hybrid-archive-policy-6876.test.mjs'
    $HybridExit = $Hybrid.ExitCode
    $HybridPassed = $Hybrid.Passed
    $HybridFailed = $Hybrid.Failed
    if ($HybridExit -ne 0 -or $HybridPassed -ne '43' -or $HybridFailed -ne '0') {
        throw "HYBRID_POLICY_TEST_FAILED: exit=$HybridExit pass=$HybridPassed fail=$HybridFailed"
    }

    Write-Host '=== 6. SUCCESSOR ADAPTER: 9 TESTS ==='
    $Adapter = Invoke-NodeTap -Label 'SUCCESSOR_ADAPTER_TAP_BEGIN' -RelativeTestPath '.\sidecar-b\research\archive-successor-action-policy-6876.test.mjs'
    $AdapterExit = $Adapter.ExitCode
    $AdapterPassed = $Adapter.Passed
    $AdapterFailed = $Adapter.Failed
    if ($AdapterExit -ne 0 -or $AdapterPassed -ne '9' -or $AdapterFailed -ne '0') {
        throw "SUCCESSOR_ADAPTER_TEST_FAILED: exit=$AdapterExit pass=$AdapterPassed fail=$AdapterFailed"
    }

    Write-Host '=== 7. A-OPERATION PROJECTION: 4 TESTS ==='
    $Operation = Invoke-NodeTap -Label 'A_OPERATION_TAP_BEGIN' -RelativeTestPath '.\tests\legacy-core-invocation-operation.test.mjs'
    $OperationExit = $Operation.ExitCode
    $OperationPassed = $Operation.Passed
    $OperationFailed = $Operation.Failed
    if ($OperationExit -ne 0 -or $OperationPassed -ne '4' -or $OperationFailed -ne '0') {
        throw "A_OPERATION_PROJECTION_TEST_FAILED: exit=$OperationExit pass=$OperationPassed fail=$OperationFailed"
    }

    $TotalPassed = [int]$HelperPassed + [int]$ReaderPassed + [int]$HybridPassed + [int]$AdapterPassed + [int]$OperationPassed
    $TotalSkipped = [int]$HelperSkipped
    $TotalCompleted = $TotalPassed + $TotalSkipped
    $Success = $BlobPass -eq 14 -and $SyntaxPass -eq 13 -and $TotalCompleted -eq 77 -and
        $TotalSkipped -le 1 -and $JunctionRacePassed -and $OperationRegistrationVerified -and $OperationDispatchVerified

    $Result = [ordered]@{
        issue = 6846
        stage = 'LEGACY_RECEIPT_CONTROLLER_OVERLAY_TEMP_PROOF'
        checkedAt = [DateTimeOffset]::Now.ToString('o')
        sourceCommit = $Pin
        verifiedBlobs = $BlobPass
        expectedBlobs = 14
        syntaxChecks = $SyntaxPass
        expectedSyntaxChecks = 13
        operationRegistrationVerified = $OperationRegistrationVerified
        operationDispatchVerified = $OperationDispatchVerified
        helperExpectedTests = 10
        helperPassedTests = $HelperPassed
        helperFailedTests = $HelperFailed
        helperSkippedTests = $HelperSkipped
        helperTestExit = $HelperExit
        windowsJunctionRacePassed = $JunctionRacePassed
        readerExpectedTests = 11
        readerPassedTests = $ReaderPassed
        readerFailedTests = $ReaderFailed
        readerTestExit = $ReaderExit
        hybridExpectedTests = 43
        hybridPassedTests = $HybridPassed
        hybridFailedTests = $HybridFailed
        hybridTestExit = $HybridExit
        adapterExpectedTests = 9
        adapterPassedTests = $AdapterPassed
        adapterFailedTests = $AdapterFailed
        adapterTestExit = $AdapterExit
        operationExpectedTests = 4
        operationPassedTests = $OperationPassed
        operationFailedTests = $OperationFailed
        operationTestExit = $OperationExit
        totalExpectedTests = 77
        totalPassedTests = $TotalPassed
        totalCompletedTests = $TotalCompleted
        totalSkippedTests = $TotalSkipped
        productionFilesChanged = 0
        taskStarts = 0
        databaseWrites = 0
        providerCalls = 0
        operationalWrites = 0
        sqliteOpened = $false
        status = $(if ($Success) { 'PASS' } else { 'FAIL' })
    }

    $Result | ConvertTo-Json -Depth 5
    if (!$Success) { throw 'WINDOWS_FIXED_READONLY_REPARSE_RACE_PROOF_FAILED' }
    Write-Host 'FINAL_STATUS PASS'
}
finally {
    if (Test-Path -LiteralPath $Temp) {
        Remove-Item -LiteralPath $Temp -Recurse -Force
    }
}
