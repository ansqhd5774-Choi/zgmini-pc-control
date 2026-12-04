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
$rowAgain=Convert-MonitorProcess $process $metrics $null $now.AddSeconds(6)
Assert-Monitor ($row.Number -eq $rowAgain.Number) 'work number stays stable between refreshes'
Assert-Monitor ($row.StartedAt -eq $process.CreationDate.ToUniversalTime().ToString('o')) 'actual process start is retained'
$birth=$now.AddMinutes(-5)
$raw=@(
    [pscustomobject]@{ProcessId=100;ParentProcessId=1;CreationDate=$birth;CommandLine='wscript.exe "E:\ZGmini\launch\core.vbs"'},
    [pscustomobject]@{ProcessId=101;ParentProcessId=100;CreationDate=$birth.AddSeconds(1);CommandLine='cmd.exe /c helper.cmd'},
    [pscustomobject]@{ProcessId=102;ParentProcessId=101;CreationDate=$birth.AddSeconds(2);CommandLine='E:\ZGmini\runtime\node.exe "E:\ZGmini\jobs\run-local.mjs"'},
    [pscustomobject]@{ProcessId=200;ParentProcessId=1;CreationDate=$now;CommandLine='node.exe E:\ZGmini\jobs\research.mjs'},
    [pscustomobject]@{ProcessId=300;ParentProcessId=100;CreationDate=$birth.AddMinutes(-1);CommandLine='node.exe E:\ZGmini\jobs\orphan.mjs'},
    [pscustomobject]@{ProcessId=400;ParentProcessId=1;CreationDate=$now;CommandLine='wscript.exe E:\ZGmini\other\core.vbs'},
    [pscustomobject]@{ProcessId=500;ParentProcessId=1;CreationDate=$now;CommandLine='wscript.exe E:\ZGmini\launch\core.vbs'}
)
$scheduled=@(
    [pscustomobject]@{Name='Core';State='Running';LastRun=$birth;Recurring=$true;RepeatInterval='PT5M';ActionPaths=@('e:\zgmini\launch\core.vbs')},
    [pscustomobject]@{Name='SharedChild';State='Running';LastRun=$birth;Recurring=$true;RepeatInterval='PT1H';ActionPaths=@('e:\zgmini\jobs\run-local.mjs')}
)
$tasks=@(100,102,200,300,400,500 | ForEach-Object {[pscustomobject]@{PID=$_;Role='PC 작업'}})
$tasks+= [pscustomobject]@{PID=600;Role='대기 프로세스';Title='renamed by progress'}
Set-MonitorTaskGroups $tasks $raw $scheduled
Assert-Monitor ($tasks[0].Group -eq 'RECURRING') 'exact scheduled launcher groups correctly'
Assert-Monitor ($tasks[1].ScheduledTask -eq 'Core') 'descendants through unlisted intermediate process stay with outer task'
Assert-Monitor ($tasks[2].Group -eq 'WORK') 'separate manual job remains current work'
Assert-Monitor ($tasks[3].Group -eq 'WORK') 'recycled parent PID does not inherit recurring identity'
Assert-Monitor ($tasks[4].Group -eq 'WORK') 'same basename in different directory does not match'
Assert-Monitor ($tasks[5].Group -eq 'WORK') 'later manual launch of same file is not attributed to older scheduled start'
Assert-Monitor ($tasks[6].Group -eq 'BACKGROUND') 'background role does not depend on renamed title'
$scheduled[0].LastRun=$now
Set-MonitorTaskGroups $tasks $raw $scheduled
Assert-Monitor ($tasks[0].Group -eq 'RECURRING' -and $tasks[1].ScheduledTask -eq 'Core') 'next ignored trigger does not move ongoing recurring family back to current work'
Assert-Monitor (@(Get-MonitorActionPaths 'E:\ZGmini\runtime\node.exe E:\ZGmini\jobs\sample.mjs').Count -eq 1) 'shared interpreter is not a scheduled identity'
$progress.Value.startedAt=$process.CreationDate.ToUniversalTime().ToString('o');$progress.Value.at=$now.ToUniversalTime().ToString('o');$progress.Value.issueNumber=1234
$reported=Convert-MonitorProcess $process $metrics $progress $now
Assert-Monitor ($reported.IssueNumber -eq 1234) 'verified progress can identify GitHub request number'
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
