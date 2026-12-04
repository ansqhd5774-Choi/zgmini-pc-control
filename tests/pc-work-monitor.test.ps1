$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '../tools/pc-work-monitor.ps1') -LibraryOnly
$checks=0
function Assert-Monitor($Condition,[string]$Message) {
    if (!$Condition) { throw $Message }; $script:checks++
}
Assert-Monitor ($null -eq (Get-ReportedProgress @{completed=3;total=0})) 'zero total is unknown'
Assert-Monitor ($null -eq (Get-ReportedProgress @{completed=11;total=10})) 'overrun is not a fabricated percent'
Assert-Monitor ($null -eq (Get-ReportedProgress @{completed='5';total=10})) 'strings are not counts'
Assert-Monitor ($null -eq (Get-ReportedProgress @{completed=[double]::NaN;total=10})) 'NaN is not progress'
Assert-Monitor ((Get-ReportedProgress @{completed=0;total=10}).Percent -eq 0) 'zero completed remains zero'
Assert-Monitor ((Get-ReportedProgress @{completed=5;total=10}).Percent -eq 50) 'reported counts calculate progress'
$now=Get-Date; $start=$now.AddMinutes(-1)
$process=[pscustomobject]@{ProcessId=123;ParentProcessId=12;Name='node.exe';CreationDate=$start;CommandLine='node.exe "E:\ZGmini\jobs\sample-job.mjs" --token PRIVATE_DO_NOT_SHOW';ReadTransferCount=10;WriteTransferCount=5;ReadOperationCount=1;WriteOperationCount=2}
$metrics=[pscustomobject]@{CPU=1;WorkingSet64=1MB;PrivateMemorySize64=2MB}
$progress=[pscustomobject]@{Value=@{schema='ZGMINI_WORK_PROGRESS_V1';pid=123;startedAt=$start.ToUniversalTime().ToString('o');at=$now.ToUniversalTime().ToString('o');title='Sample';stage='Reading';completed=5;total=10;secret='PRIVATE_DO_NOT_SHOW'}}
$row=Convert-MonitorProcess $process $metrics $progress $now
Assert-Monitor ($row.Progress.Percent -eq 50) 'fresh identity-bound progress appears'
Assert-Monitor (($row | ConvertTo-Json -Depth 8) -notmatch 'PRIVATE_DO_NOT_SHOW|CommandLine') 'no credentials or raw arguments in output'
$progress.Value.startedAt=$start.AddMinutes(-1).ToUniversalTime().ToString('o')
$row=Convert-MonitorProcess $process $metrics $progress $now
Assert-Monitor ($null -eq $row.Progress) 'reused PID cannot inherit old progress'
$progress.Value.startedAt=$start.ToUniversalTime().ToString('o'); $progress.Value.at=$now.AddMinutes(-3).ToUniversalTime().ToString('o')
$row=Convert-MonitorProcess $process $metrics $progress $now
Assert-Monitor ($null -eq $row.Progress) 'heartbeat before process start is rejected'
$process.CreationDate=$now.AddMinutes(-10);$progress.Value.startedAt=$process.CreationDate.ToUniversalTime().ToString('o')
$row=Convert-MonitorProcess $process $metrics $progress $now
Assert-Monitor ($row.ReportState -like '*오래됨*' -and $null -eq $row.Progress) 'stale report does not imply running percent or failure'
$metrics.CPU=3
$row=Convert-MonitorProcess $process $metrics $null $now.AddSeconds(5)
Assert-Monitor ($row.Activity -eq 'CPU/IO 활동' -and $null -eq $row.Progress) 'CPU activity is not completion progress'
$root=Join-Path $env:TEMP ('zgmini-monitor-tests-'+[guid]::NewGuid().ToString())
try {
    New-Item -ItemType Directory -Path $root | Out-Null
    $file=Join-Path $root 'large.json'; [IO.File]::WriteAllText($file,('x'*262145))
    Assert-Monitor ($null -eq (Read-MonitorRecord $file)) 'large source data is not loaded'
    [IO.File]::WriteAllText($file,'invalid json')
    Assert-Monitor ($null -eq (Read-MonitorRecord $file)) 'partial JSON is tolerated'
    [IO.File]::WriteAllText($file,'{"status":"PASS"}')
    Assert-Monitor ((Read-MonitorRecord $file).Value.status -eq 'PASS') 'valid status is readable'
} finally {
    $resolved=[IO.Path]::GetFullPath($root)
    $tempRoot=[IO.Path]::GetFullPath($env:TEMP).TrimEnd('\')+'\'
    if (!$resolved.StartsWith($tempRoot,[StringComparison]::OrdinalIgnoreCase) -or (Split-Path $resolved -Leaf) -notlike 'zgmini-monitor-tests-*') { throw 'Unexpected cleanup path' }
    Remove-Item -LiteralPath $resolved -Recurse -Force
}
Write-Output "PASS: $checks monitoring assertions"
