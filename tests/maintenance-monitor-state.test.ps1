$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '../tools/pc-work-monitor.ps1') -LibraryOnly
function Check($Condition,$Message) { if (!$Condition) { throw $Message } }
$At=[datetime]::UtcNow
$Record=@{pid=123;at=$At.ToString('o')}
$Process=[pscustomobject]@{ProcessId=123;Name='node.exe';CreationDate=$At.AddMinutes(-1);CommandLine='node.exe E:\ZGmini\automation\pc-maintenance\tools\maintenance-agent.mjs'}
Check ((Get-ZgMaintenanceProcessState $Record @($Process) 'E:\ZGmini') -eq 'RUNNING') 'Matching receiver must be recognized'
$Record.at=$At
Check ((Get-ZgMaintenanceProcessState $Record @($Process) 'E:\ZGmini') -eq 'RUNNING') 'DateTime input must preserve UTC identity'
$Record.at=$At.ToString('o')
Check ((Get-ZgMaintenanceProcessState $Record @([pscustomobject]@{ProcessId=999}) 'E:\ZGmini') -eq 'EXITED') 'Missing receiver must be detected'
$Process.CreationDate=$At.AddMinutes(1)
Check ((Get-ZgMaintenanceProcessState $Record @($Process) 'E:\ZGmini') -eq 'IDENTITY_MISMATCH') 'Reused PID must not prove liveness'
$Process.CreationDate=$At.AddMinutes(-1)
$Process.CommandLine='node.exe E:\other.mjs'
Check ((Get-ZgMaintenanceProcessState $Record @($Process) 'E:\ZGmini') -eq 'IDENTITY_MISMATCH') 'Unrelated node must not prove liveness'
$Service=[pscustomobject]@{Name='유지보수';State='PUBLIC_SOURCE_ONLY';Code='PUBLIC_B_EFFECT_HELD';AgeSeconds=10;ProcessState='RUNNING'}
Check ((Get-ZgComponentHealth $Service).Category -eq 'OK') 'Fresh proven restricted receiver is healthy'
$Service.AgeSeconds=301
Check ((Get-ZgComponentHealth $Service).Category -eq 'WARNING') 'Stale receiver must remain warning'
$Service.AgeSeconds=10;$Service.ProcessState='EXITED'
Check ((Get-ZgComponentHealth $Service).Category -eq 'FAULT') 'Exited receiver must remain fault'
$Service.ProcessState='UNVERIFIED'
Check ((Get-ZgComponentHealth $Service).Category -eq 'WARNING') 'Unknown identity must remain warning'
$Service.ProcessState='RUNNING';$Service.Code='JOB_EXECUTION_FAILED'
Check ((Get-ZgComponentHealth $Service).Category -eq 'FAULT') 'Actual failure must not be suppressed'
$Service.Code='';$Service.State='NEW_UNREGISTERED_MODE'
Check ((Get-ZgComponentHealth $Service).Detail -match 'NEW_UNREGISTERED_MODE') 'Unknown enum must remain diagnosable'
Write-Output 'PASS: maintenance monitor state and process identity regressions'
