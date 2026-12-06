$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '../tools/start-runners.ps1') -LibraryOnly
$now=[datetime]'2026-12-07T00:00:00Z'
$owner=[pscustomobject]@{pid=123;nonce='00000000-0000-4000-8000-000000000001';at='2026-12-04T00:00:00Z'}
if(!(Test-StaleSupervisorIdentity $owner $null $now)){throw 'A successfully observed absent PID should be recoverable'}
$reused=[pscustomobject]@{ProcessId=123;CreationDate=[datetime]'2026-12-05T00:00:00Z';Name='msedgewebview2.exe'}
if(!(Test-StaleSupervisorIdentity $owner $reused $now)){throw 'A matching, newer process birth must prove PID reuse'}
$original=[pscustomobject]@{ProcessId=123;CreationDate=[datetime]'2026-12-04T00:00:01Z';Name='node.exe'}
if(Test-StaleSupervisorIdentity $owner $original $now){throw 'The original or older process must be preserved'}
$sameBoundary=[pscustomobject]@{ProcessId=123;CreationDate=[datetime]'2026-12-04T00:00:05Z';Name='node.exe'}
if(Test-StaleSupervisorIdentity $owner $sameBoundary $now){throw 'A five-second boundary is not proof of PID reuse'}
$mismatch=[pscustomobject]@{ProcessId=124;CreationDate=[datetime]'2026-12-05T00:00:00Z';Name='msedgewebview2.exe'}
if(Test-StaleSupervisorIdentity $owner $mismatch $now){throw 'A different PID must not be archived'}
$missing=New-Object PSObject -Property @{ProcessId=123}
if(Test-StaleSupervisorIdentity $owner $missing $now){throw 'Missing CreationDate must fail closed'}
$nullDate=[pscustomobject]@{ProcessId=123;CreationDate=$null}
if(Test-StaleSupervisorIdentity $owner $nullDate $now){throw 'Null CreationDate must fail closed'}
$invalidDate=[pscustomobject]@{ProcessId=123;CreationDate='not-a-time'}
if(Test-StaleSupervisorIdentity $owner $invalidDate $now){throw 'Invalid CreationDate must fail closed'}
$invalidOwner=[pscustomobject]@{pid=0;nonce='00000000-0000-4000-8000-000000000001';at='2026-12-04T00:00:00Z'}
if(Test-StaleSupervisorIdentity $invalidOwner $null $now){throw 'Invalid owner PID must fail closed'}
$source=Get-Content -LiteralPath (Join-Path $PSScriptRoot '../tools/start-runners.ps1') -Raw
if($source -notlike '*Get-CimInstance Win32_Process -Filter "ProcessId=$ownerPid" -ErrorAction Stop*'){
 throw 'Exact PID CIM observation must make query failures terminating'
}
Write-Output 'PASS: 8 stale Supervisor identity checks and exact PID query contract'
