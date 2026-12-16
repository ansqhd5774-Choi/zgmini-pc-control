$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '../tools/start-runners.ps1') -LibraryOnly
$owner=[pscustomobject]@{pid=123;nonce='00000000-0000-4000-8000-000000000001';at='2026-12-04T00:00:00Z'}
if(!(Test-StaleSupervisorIdentity $owner $null (Get-Date))){throw 'Dead owner should be recoverable'}
$reused=[pscustomobject]@{ProcessId=123;CreationDate=[datetime]'2026-12-05T00:00:00Z';Name='msedgewebview2.exe'}
if(!(Test-StaleSupervisorIdentity $owner $reused (Get-Date))){throw 'Reused PID is not old supervisor'}
$original=[pscustomobject]@{ProcessId=123;CreationDate=[datetime]'2026-12-04T00:00:01Z';Name='node.exe'}
if(Test-StaleSupervisorIdentity $owner $original (Get-Date)){throw 'Original live supervisor must be preserved'}
$bad=[pscustomobject]@{pid=123;nonce='bad';at='invalid'}
if(Test-StaleSupervisorIdentity $bad $null (Get-Date)){throw 'Invalid owner evidence must stop'}
$invalidProcesses=@(
 [pscustomobject]@{ProcessId=123;CreationDate=$null;Name='node.exe'},
 [pscustomobject]@{ProcessId=123;Name='node.exe'},
 [pscustomobject]@{ProcessId=123;CreationDate='invalid';Name='node.exe'},
 [pscustomobject]@{ProcessId=123;CreationDate='2026-12-05T00:00:00Z';Name='node.exe'},
 [pscustomobject]@{ProcessId=456;CreationDate=[datetime]'2026-12-05T00:00:00Z';Name='node.exe'},
 [pscustomobject]@{CreationDate=[datetime]'2026-12-05T00:00:00Z';Name='node.exe'},
 [pscustomobject]@{ProcessId=123;CreationDate=[datetime]'2026-12-05T00:00:00Z';Name=$null},
 [pscustomobject]@{ProcessId=123;CreationDate=[datetime]'2026-12-05T00:00:00Z';Name='../unsafe.exe'},
 [pscustomobject]@{ProcessId=123;CreationDate=[datetime]'2026-12-04T00:00:05Z';Name='node.exe'}
)
foreach($candidate in $invalidProcesses){
 if(Test-StaleSupervisorIdentity $owner $candidate (Get-Date)){
  throw ('Unverified or original identity must not allow recovery: '+($candidate|ConvertTo-Json -Compress))
 }
}
Write-Output ('PASS: '+(4+$invalidProcesses.Count)+' stale Supervisor identity checks')
