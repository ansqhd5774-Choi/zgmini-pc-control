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

# #6727: deterministic report timestamps; no PC operations or API calls.
$script:ZgV10TransientHealth=@{}
function New-R1Report([string]$State,[string]$Code,[datetime]$At) {
    [pscustomobject]@{Modified=$At;Value=[pscustomobject]@{status=$State;code=$Code;at=$At.ToString('o')}}
}
$t0=[datetime]::UtcNow
$n='설치 복구 실행기'
$c='INSTALLED_RECOVERY_ISSUE_INVENTORY_INVALID'
$cas='독립 CAS'
$transition='CONTROLLER_TRANSITION_ACTIVE'
$r=New-R1Report 'BLOCKED' $c $t0
Assert-Monitor ((Get-ZgV8StatusRow $n $r 240 $false $t0).Category -eq 'OBSERVED') 'R1 first failure is observed'
for ($i=1;$i -le 20;$i++) {
    $row=Get-ZgV8StatusRow $n $r 240 $false ($t0.AddSeconds($i*5))
    if ($row.Category -ne 'OBSERVED' -or $script:ZgV10TransientHealth[$n].Count -ne 1) { throw 'R1 duplicate report counted' }
}
Assert-Monitor ($script:ZgV10TransientHealth[$n].Count -eq 1) 'R1 twenty duplicate reads count once'
$t1=$t0.AddSeconds(60)
$r1=New-R1Report 'BLOCKED' $c $t1
Assert-Monitor ((Get-ZgV8StatusRow $n $r1 240 $false $t1).Category -eq 'WARNING') 'R1 second distinct failure is warning'
$t2=$t0.AddSeconds(119)
$r2=New-R1Report 'BLOCKED' $c $t2
Assert-Monitor ((Get-ZgV8StatusRow $n $r2 240 $false $t2).Category -eq 'WARNING') 'R1 three reports before 120 seconds remain warning'
$t3=$t0.AddSeconds(120)
$r3=New-R1Report 'BLOCKED' $c $t3
Assert-Monitor ((Get-ZgV8StatusRow $n $r3 240 $false $t3).Category -eq 'FAULT') 'R1 persistent failure becomes fault'
$t4=$t0.AddSeconds(121)
Assert-Monitor ((Get-ZgV8StatusRow $n (New-R1Report 'IDLE' 'NO_INSTALLED_RECOVERY_REQUEST' $t4) 240 $false $t4).Category -eq 'WAIT') 'R1 normal recovery'
$t5=$t0.AddSeconds(180)
Assert-Monitor ((Get-ZgV8StatusRow $n (New-R1Report 'BLOCKED' $c $t5) 240 $false $t5).Category -eq 'OBSERVED') 'R1 counter reset after normal recovery'
Assert-Monitor ((Get-ZgV8StatusRow $cas (New-R1Report 'BLOCKED' $transition $t0) 240 $false $t0).Category -eq 'OBSERVED') 'R1 transition initially observed'
Assert-Monitor ((Get-ZgV8StatusRow $cas (New-R1Report 'BLOCKED' $transition $t3) 240 $false $t3).Category -eq 'OBSERVED') 'R1 transition before 240 seconds'
$t6=$t0.AddSeconds(240)
Assert-Monitor ((Get-ZgV8StatusRow $cas (New-R1Report 'BLOCKED' $transition $t6) 240 $false $t6).Category -eq 'WARNING') 'R1 prolonged transition warning'
Assert-Monitor ($script:ZgV10TransientHealth[$n].Count -eq 1) 'R1 component histories isolated'
Assert-Monitor ((Get-ZgV8StatusRow $n (New-R1Report 'RECOVERY_REQUIRED' 'RECOVERY_REQUIRED' $t0) 240 $false $t0).Category -eq 'FAULT') 'R1 recovery-required stays fault'
$other=New-R1Report 'BLOCKED' 'UNRELATED_FAILURE' $t0
Assert-Monitor ((Get-ZgV8StatusRow $n $other 240 $false $t0).Category -eq 'FAULT') 'R1 unrelated failure stays fault'
Assert-Monitor ((Get-ZgV8StatusRow $n $other 240 $false ($t0.AddSeconds(300))).Category -eq 'HISTORICAL') 'R1 stale failure stays historical'
Assert-Monitor ((Get-ZgV8StatusRow $n $other 240 $true $t0).Category -eq 'HISTORICAL') 'R1 event-only failure stays historical'
Assert-Monitor ((Get-ZgV8StatusRow $cas (New-R1Report 'BLOCKED' $c $t0) 240 $false $t0).Category -eq 'FAULT') 'R1 exemptions limited to exact component and code'
$bad=New-R1Report 'BLOCKED' $c $t0
$bad.Value.at='invalid'
Assert-Monitor ((Get-ZgV8StatusRow $n $bad 240 $false $t0).Category -eq 'WARNING') 'R1 malformed producer time is warning'
$bad.Value.at=$t0.AddSeconds(6).ToString('o')
Assert-Monitor ((Get-ZgV8StatusRow $n $bad 240 $false $t0).Category -eq 'WARNING') 'R1 future producer time is warning'
Assert-Monitor ((Get-ZgV8StatusRow $n $null 240 $false $t0).Category -eq 'WARNING') 'R1 missing record is warning'
Assert-Monitor ((Get-ZgV8StatusRow $n $r 240 $false ($t0.AddSeconds(241))).Category -eq 'HISTORICAL') 'R1 stale scoped failure remains historical'
Remove-Variable ZgV10TransientHealth -Scope Script -ErrorAction SilentlyContinue

# #6737: current poll evidence never rewrites the historical event.
function New-HandoffPollReport($State,$Code,$At) {
    [pscustomobject]@{Modified=$At;Value=[pscustomobject]@{schema='ZGMINI_HANDOFF_POLL_STATUS_V1';status=$State;code=$Code;at=$At.ToString('o');phase='QUEUE_PARSE';issueNumber=$null}}
}
$old=New-R1Report 'BLOCKED' 'HANDOFF_UNCLASSIFIED' ($t0.AddHours(-3))
$idle=New-HandoffPollReport 'IDLE' 'HANDOFF_NO_REQUEST' $t0
$row=Get-ZgHandoffPollRow $idle $old $true $t0
Assert-Monitor ($row.Category -eq 'WAIT' -and $row.Detail -match 'HANDOFF_UNCLASSIFIED') 'current idle and historical event are separate'
Assert-Monitor ($old.Value.status -eq 'BLOCKED') 'historical record unchanged'
Assert-Monitor ((Get-ZgHandoffPollRow $null $old $false $t0).Category -eq 'HISTORICAL') 'legacy event-only fallback'
Assert-Monitor ((Get-ZgHandoffPollRow $null $old $true $t0).Category -eq 'WARNING') 'invalid existing current record is warning'
Assert-Monitor ((Get-ZgHandoffPollRow $idle $old $true ($t0.AddSeconds(241))).Category -eq 'WARNING') 'stale current status is not idle'
Assert-Monitor ((Get-ZgHandoffPollRow (New-HandoffPollReport 'BLOCKED' 'HANDOFF_QUEUE_READ_FAILED' $t0) $old $true $t0).Category -eq 'FAULT') 'current failure remains fault'
Assert-Monitor ((Get-ZgHandoffPollRow (New-HandoffPollReport 'UNKNOWN' 'HANDOFF_QUEUE_COVERAGE_UNVERIFIED' $t0) $old $true $t0).Category -eq 'WARNING') 'incomplete inventory not idle'
Assert-Monitor ((Get-ZgHandoffPollRow (New-HandoffPollReport 'WAITING' 'HANDOFF_TRANSITION_DEFERRED' $t0) $old $true $t0).Category -eq 'WAIT') 'scoped transition deferral'
Assert-Monitor ((Get-ZgHandoffPollRow (New-HandoffPollReport 'IDLE' 'HANDOFF_UNCLASSIFIED' $t0) $old $true $t0).Category -eq 'WARNING') 'unknown idle code rejected'
Assert-Monitor ((Get-ZgHandoffPollRow (New-HandoffPollReport 'RUNNING' 'HANDOFF_SOURCE_PREPARING' $t0) $old $true $t0).Category -eq 'RUNNING') 'running distinct from historical'

Write-Output "PASS: $checks monitoring assertions"
