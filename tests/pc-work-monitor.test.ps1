$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '../tools/pc-work-monitor.ps1') -LibraryOnly
$checks=0
function Assert-Monitor($Condition,[string]$Message) {
    if (!$Condition) { throw $Message }; $script:checks++
}
$providerNow=[DateTimeOffset]::UtcNow
$providerLine=[pscustomobject]@{normal=1;failed=0;partial=0;unknown=0;total=1}
$providerBody=[pscustomobject]@{functional=[pscustomobject]@{version=1;source='PC_FUNCTIONAL_PROVIDER_V1';inventoryComplete=$true;observedAt=$providerNow.ToString('o');api=$providerLine;http=$providerLine}}
$providerResult=Convert-ZgProviderPublicResponse $providerBody $providerNow
Assert-Monitor ($providerResult.Status -eq 'OK' -and $providerResult.Data.Api.total -eq 1) 'valid public functional evidence remains available'
$providerDecoded=$providerBody | ConvertTo-Json -Depth 5 | ConvertFrom-Json
$providerResult=Convert-ZgProviderPublicResponse $providerDecoded $providerNow
Assert-Monitor ($providerResult.Status -eq 'OK' -and $providerResult.Data.At -eq $providerNow) 'actual JSON timestamp conversion remains compatible with public evidence validation'
Assert-Monitor ((Convert-ZgProviderTime $providerNow.UtcDateTime) -eq $providerNow) 'UTC DateTime retains the exact instant'
Assert-Monitor ((Convert-ZgProviderTime $providerNow.LocalDateTime) -eq $providerNow) 'local DateTime retains the exact instant'
Assert-Monitor ((Convert-ZgProviderTime $providerNow) -eq $providerNow) 'DateTimeOffset retains the explicit offset'
Assert-Monitor ($null -eq (Convert-ZgProviderTime ([datetime]::SpecifyKind($providerNow.DateTime,[DateTimeKind]::Unspecified)))) 'an unspecified DateTime cannot invent a timezone'
$providerResult=Convert-ZgProviderPublicResponse ([pscustomobject]@{status='unknown';coverage='UNVERIFIED'}) $providerNow
Assert-Monitor ($providerResult.Status -eq 'PUBLIC_FUNCTIONAL_UNAVAILABLE' -and $null -eq $providerResult.Data) 'HTTP response without functional inventory is not a transport query failure'
$providerBody.functional.inventoryComplete=$false
$providerResult=Convert-ZgProviderPublicResponse $providerBody $providerNow
Assert-Monitor ($providerResult.Status -eq 'PUBLIC_FUNCTIONAL_UNVERIFIED' -and $null -eq $providerResult.Data) 'unverified inventory never supplies fabricated counts'
$providerBody.functional.inventoryComplete=$true
$providerBody.functional.observedAt=$providerNow.AddHours(-3).ToString('o')
$providerResult=Convert-ZgProviderPublicResponse $providerBody $providerNow
Assert-Monitor ($providerResult.Status -eq 'PUBLIC_FUNCTIONAL_UNVERIFIED' -and $null -eq $providerResult.Data) 'stale evidence is unavailable without being called transport failure'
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

# #6737 R2: local ledger observations, current generation vs historical, no effects.
$reg=@{'core-status'=$true;'cline-fixed-communication'=$true;'failure-proof'=$true}
$cur='a'*40
$past='b'*40
function New-LedgerFixture($Op,$Status,$Sha,$At) {
    [pscustomobject]@{payloadSha=('c'*64);report=[pscustomobject]@{
        schema='ZGMINI_PC_RESULT_V1';requestId='pc-fixture-1234';jobId='run-1234-1-seat-1';
        controlRepository='ansqhd5774-Choi/zgmini-pc-control';controlSourceSha=$Sha;
        actualExecutionSha=$Sha;operation=$Op;status=$Status;code='FIXTURE_RESULT';
        finishedAt=$At.ToString('o');operationalWrites=0;providerCalls=0;d1Writes=0
    }}
}
$agg=New-ZgLedgerAggregate $reg $cur
$f=New-LedgerFixture 'core-status' 'PASS' $past ($t0.AddHours(-2))
$e=Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0
Assert-Monitor ($e.ControlSha -eq $past) 'ledger accepts bound historical report'
Add-ZgLedgerEvidence $agg $e
$f=New-LedgerFixture 'core-status' 'PASS' $cur ($t0.AddHours(-1))
Add-ZgLedgerEvidence $agg (Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0)
$f=New-LedgerFixture 'core-status' 'FAIL' $cur $t0
Add-ZgLedgerEvidence $agg (Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0)
$cnt=Get-ZgLedgerCounts $agg
Assert-Monitor ($cnt.Total -eq 3 -and $cnt.Observed -eq 1 -and $cnt.EverPass -eq 1 -and $cnt.CurrentPass -eq 0 -and $cnt.CurrentNonPass -eq 1) 'prior PASS does not hide current failure or inflate operation coverage'
$f=New-LedgerFixture 'core-status' 'PASS' $cur $t0
Add-ZgLedgerEvidence $agg (Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0)
Assert-Monitor ((Get-ZgLedgerCounts $agg).CurrentNonPass -eq 1) 'equal-time PASS cannot override non-success'
Assert-Monitor (!$agg.Operations.ContainsKey('failure-proof')) 'unobserved proof operation not executed'
Assert-Monitor (!(Convert-ZgLedgerEvidence $f 'pc-other-1234.json' $reg $t0)) 'wrong file identity rejected'
$f.report.operation='not-registered'
Assert-Monitor (!(Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0)) 'unregistered operation rejected'
$f.report.operation='core-status';$f.report.finishedAt=$t0.AddSeconds(6).ToString('o')
Assert-Monitor (!(Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0)) 'future result rejected'
$f.report.finishedAt=$t0.ToString('o');$f.payloadSha='invalid'
Assert-Monitor (!(Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0)) 'invalid payload digest rejected'
$f=New-LedgerFixture 'cline-fixed-communication' 'PASS' $past ($t0.AddHours(-1))
$f.report.code='CLINE_FIXED_COMMUNICATION_VERIFIED'
$unproved=Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0
Assert-Monitor ($unproved -and !$unproved.ClineProof) 'PASS alone is not model communication evidence'
$f.report | Add-Member -NotePropertyName result -NotePropertyValue ([pscustomobject]@{status='PASS';code=$f.report.code;clineMessageSent=$true;modelInferenceCalls=1;exitCode=0;toolCalls=0})
$e=Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0
Assert-Monitor ($e.ClineProof) 'actual fixed model response receipt accepted'
Add-ZgLedgerEvidence $agg $e
$coverage=[pscustomobject]@{Aggregate=$agg;Complete=$true;Truncated=$false;Index=4;Total=4;Rejected=0}
$row=New-ZgHealthRow 'Cline' '실행 없음' 'OBSERVED'
$r=Get-ZgV8ReceiptRow $row $coverage
Assert-Monitor ($r.Category -eq 'OBSERVED' -and $r.Status -match '과거 버전·현행 미검증') 'historical communication is observed, not current proof'
$coverage.Complete=$false
Assert-Monitor ((Get-ZgLedgerCoverageRow $coverage).Category -eq 'WARNING') 'incomplete scan explicit'
Assert-Monitor ((Get-ZgV8ReceiptRow $row $coverage).Category -eq 'WARNING') 'partial scan cannot certify latest Cline'
$coverage.Complete=$true;$coverage.Truncated=$true
Assert-Monitor ((Get-ZgLedgerCoverageRow $coverage).Category -eq 'WARNING') 'capped inventory remains partial'
$coverage.Truncated=$false
Assert-Monitor ((Get-ZgLedgerCoverageRow $coverage).Category -eq 'OBSERVED') 'history coverage is observation not availability'
Assert-Monitor ((Get-ZgLedgerCoverageRow $null).Category -eq 'WARNING') 'missing coverage remains warning'
Assert-Monitor ((Get-ZgV8ReceiptRow (New-ZgHealthRow '조회기' '67개 모듈 발견' 'WARNING') $coverage).Status -match '파일별 검증 미판정') 'file inventory distinct from operations'
Assert-Monitor ((Get-ZgV8ReceiptRow (New-ZgHealthRow '검증 관련 모듈' '0개 발견' 'WARNING') $coverage).Category -eq 'WARNING') 'missing inventory not normalized'
Assert-Monitor ((Get-ZgV8ReceiptRow (New-ZgHealthRow 'Cline' '모듈 누락' 'WARNING') $coverage).Category -eq 'WARNING') 'module failure preserved'
$f=New-LedgerFixture 'cline-fixed-communication' 'FAIL' $cur $t0
Add-ZgLedgerEvidence $agg (Convert-ZgLedgerEvidence $f 'pc-fixture-1234.json' $reg $t0)
Assert-Monitor ((Get-ZgV8ReceiptRow $row $coverage).Category -eq 'WARNING') 'current communication failure not masked by historical success'

# Exercise actual directory scanning, cache invalidation and persisted projection in a fixture.
$PreviousRoot=$Root
$FixtureRoot=Join-Path $env:TEMP ('zgmini-monitor-ledger-'+[guid]::NewGuid().ToString('N'))
try {
    $Root=$FixtureRoot
    $C=Join-Path $Root 'automation\pc-control'
    $LedgerDir=Join-Path $C 'ledger'
    New-Item -ItemType Directory -Path $LedgerDir,(Join-Path $C 'config') -Force | Out-Null
    $HostFile=Join-Path $C 'host.json'
    @{controllerSourceSha=$cur} | ConvertTo-Json -Compress | Set-Content -LiteralPath $HostFile -Encoding UTF8
    @{operations=@{'core-status'=@{grade='A'};'cline-fixed-communication'=@{grade='A'};'unrelated'=@{grade='B'}}} |
        ConvertTo-Json -Depth 4 -Compress | Set-Content -LiteralPath (Join-Path $C 'config\operations.json') -Encoding UTF8
    $f=New-LedgerFixture 'core-status' 'PASS' $cur $t0
    $f | ConvertTo-Json -Depth 8 -Compress | Set-Content -LiteralPath (Join-Path $LedgerDir 'pc-fixture-1234.json') -Encoding UTF8
    'invalid json' | Set-Content -LiteralPath (Join-Path $LedgerDir 'pc-invalid-1234.json') -Encoding UTF8
    Assert-Monitor (Test-ZgLedgerDirectory $LedgerDir) 'native directory ancestor traversal accepts ordinary directories'
    Assert-Monitor (!(Test-ZgLedgerDirectory $HostFile)) 'file is not accepted as ledger directory'
    Assert-Monitor (!(Test-ZgLedgerDirectory (Join-Path $C 'missing'))) 'missing ledger directory rejected'
    $script:ZgLedgerScan=$null
    $s=Get-ZgLedgerCoverage
    for ($j=0;$j -lt 5 -and $s -and !$s.Complete;$j++) { $s=Get-ZgLedgerCoverage }
    if (!$s) { throw ('FIXTURE_LEDGER_SCAN_UNAVAILABLE: '+$script:ZgLedgerFailure) }
    $observed=Get-ZgLedgerCounts $s.Aggregate
    $fixtureSummary="complete=$($s.Complete); scanned=$($s.Index); total=$($s.Total); rejected=$($s.Rejected); valid=$($observed.Valid)"
    Assert-Monitor ($s.Complete -and $s.Index -eq 2 -and $s.Rejected -eq 1) ('real fixture scan counts valid and invalid files: '+$fixtureSummary)
    Assert-Monitor ((Get-ZgLedgerCounts $s.Aggregate).CurrentPass -eq 1) 'real fixture current pass'
    @{controllerSourceSha=$past} | ConvertTo-Json -Compress | Set-Content -LiteralPath $HostFile -Encoding UTF8
    $script:RecordCache.Clear()
    $s=Get-ZgLedgerCoverage
    for ($j=0;$j -lt 5 -and $s -and !$s.Complete;$j++) { $s=Get-ZgLedgerCoverage }
    if (!$s) { throw ('FIXTURE_LEDGER_RESCAN_UNAVAILABLE: '+$script:ZgLedgerFailure) }
    $counts=Get-ZgLedgerCounts $s.Aggregate
    Assert-Monitor ($s.Complete -and $counts.CurrentPass -eq 0 -and $counts.EverPass -eq 1) 'Controller source change invalidates cache and preserves historical pass'
    Remove-Item -LiteralPath $HostFile
    $script:RecordCache.Clear()
    $s=Get-ZgLedgerCoverage
    Assert-Monitor (!$s -and $script:ZgLedgerFailure -eq 'LEDGER_HOST_UNREADABLE') 'missing context exposes bounded failure code'
} finally {
    $Root=$PreviousRoot
    $script:ZgLedgerScan=$null
    $script:RecordCache.Clear()
    if ((Split-Path $FixtureRoot -Leaf) -like 'zgmini-monitor-ledger-*' -and (Test-Path -LiteralPath $FixtureRoot)) {
        Remove-Item -LiteralPath $FixtureRoot -Recurse -Force
    }
}


# #6846: cache is scoped to one Listener lifetime and expires after 60 seconds.
$PreviousRunnerCache=$script:ZgRunnerLogCache
$cacheFixture=Join-Path $env:TEMP ('zgmini-runner-cache-tests-'+[guid]::NewGuid().ToString('N'))
try {
    $diag=Join-Path $cacheFixture '_diag'
    New-Item -ItemType Directory -Path $diag -Force | Out-Null
    $exe=Join-Path $cacheFixture 'bin\Runner.Listener.exe'
    $listenerStart=[datetime]::UtcNow.AddMinutes(-1)
    $started=$listenerStart.ToString('o')
    $logName='Runner_'+$listenerStart.ToString('yyyyMMdd-HHmmss')+'-utc.log'
    $logPath=Join-Path $diag $logName
    [IO.File]::WriteAllText($logPath,"Listening for Jobs"+[Environment]::NewLine)
    $script:ZgRunnerLogCache=@{}
    $snapshot=[pscustomobject]@{ComponentPresence=[pscustomobject]@{RunnerIdentity=@([pscustomobject]@{Path=$exe;Started=$started})}}
    $inventory=[pscustomobject]@{Registered=@($cacheFixture)}
    $rows=@(Get-ZgRunnerEvidenceRows $snapshot $inventory)
    Assert-Monitor ($rows.Count -eq 1 -and $rows[0].Status -eq '접수 연결 기록 있음' -and $rows[0].Detail -eq '현재 연결 미확정') 'connection record is not current-connectivity proof'
    [IO.File]::AppendAllText($logPath,"runner connect error"+[Environment]::NewLine)
    $cachedRows=@(Get-ZgRunnerEvidenceRows $snapshot $inventory)
    Assert-Monitor ($cachedRows[0].Status -eq '접수 연결 기록 있음') 'same Listener uses bounded 60-second evidence cache'
    $cacheKey="$exe/$started"
    $script:ZgRunnerLogCache[$cacheKey].At=(Get-Date).AddSeconds(-61)
    $expiredRows=@(Get-ZgRunnerEvidenceRows $snapshot $inventory)
    Assert-Monitor ($expiredRows[0].Status -eq '마지막 연결 오류' -and $expiredRows[0].Category -eq 'WARNING') 'expired cache recomputes latest decisive log state'
    $newListenerStart=[datetime]::UtcNow.AddSeconds(-5)
    $newSnapshot=[pscustomobject]@{ComponentPresence=[pscustomobject]@{RunnerIdentity=@([pscustomobject]@{Path=$exe;Started=$newListenerStart.ToString('o')})}}
    $newLifetimeRows=@(Get-ZgRunnerEvidenceRows $newSnapshot $inventory)
    Assert-Monitor ($newLifetimeRows[0].Status -eq '연결 근거 부족' -and $newLifetimeRows[0].Category -eq 'WARNING') 'new Listener lifetime rejects stale prior log even with an unexpired old cache'
} finally {
    $script:ZgRunnerLogCache=$PreviousRunnerCache
    if (Test-Path -LiteralPath $cacheFixture) { Remove-Item -LiteralPath $cacheFixture -Recurse -Force }
}

# #6837 provider health fixtures, no live network or operational DB.
$pn=[DateTimeOffset]::Parse('2026-12-11T10:00:00Z')
$good=@{version=1;source='PC_FUNCTIONAL_PROVIDER_V1';inventoryComplete=$true;observedAt=$pn.AddMinutes(-1).ToString('o');api=@{normal=14;failed=0;partial=0;unknown=0;total=14};http=@{normal=22;failed=0;partial=0;unknown=0;total=22}}
Assert-Monitor ((Convert-ZgFunctionalSummary $good $pn).Api.normal -eq 14) 'provider verified counts'
$good.api.normal=13;$good.api.unknown=1
Assert-Monitor ((Convert-ZgFunctionalSummary $good $pn).Api.unknown -eq 1) 'unknown distinct from failure'
$good.api.normal=12
Assert-Monitor ($null -eq (Convert-ZgFunctionalSummary $good $pn)) 'inconsistent counts rejected'
$good.api.normal=13;$good.api.unknown='1'
Assert-Monitor ($null -eq (Convert-ZgFunctionalSummary $good $pn)) 'string counts rejected'
$good.api.unknown=1;$good.observedAt=$pn.AddHours(-2).AddSeconds(-1).ToString('o')
Assert-Monitor ($null -eq (Convert-ZgFunctionalSummary $good $pn)) 'stale counts rejected'
$good.observedAt=$pn.AddSeconds(1).ToString('o')
Assert-Monitor ($null -eq (Convert-ZgFunctionalSummary $good $pn)) 'future counts rejected'
$good.observedAt=$pn.ToString('o');$good.inventoryComplete=$false
Assert-Monitor ($null -eq (Convert-ZgFunctionalSummary $good $pn)) 'unverified inventory rejected'
$good.inventoryComplete=$true;$good.source='PC_COMMUNICATION_STATE_V1'
Assert-Monitor ($null -eq (Convert-ZgFunctionalSummary $good $pn)) 'transport not substituted for functional counts'
$rk='example.com:0123456789abcdef0123456789abcdef'
$first=$pn.AddMinutes(-20).ToUnixTimeMilliseconds()
$last=$pn.AddMinutes(-2).ToUnixTimeMilliseconds()
$state=@{communicationVersion=1;active=@{};communicationSeen=@{};events=@()}
$state.active[$rk]=@{label='example.com';since=$first;lastSeen=$last;detail='503, TIMEOUT'}
$state.communicationSeen[$rk]=@{at=$last;outcome='FAILED'}
$state.events=@(@{key=$rk;at=$first;status='COMMUNICATION_FAILED'})
$state=$state | ConvertTo-Json -Depth 8 | ConvertFrom-Json
$x=Convert-ZgTransportAlerts $state $pn
Assert-Monitor ($x.Status -eq 'OBSERVED' -and $x.Active.Count -eq 1) 'persisted incident observed'
Assert-Monitor ($x.Active[0].Code -eq '503, TIMEOUT' -and $x.Active[0].Seconds -eq 1200) 'actual codes and initial time preserved'
Assert-Monitor ((Convert-ZgTransportAlerts $state $pn.AddMinutes(1)).Active[0].Seconds -eq 1260) 'duration based on producer not monitor start'
$state.active.PSObject.Properties[$rk].Value.detail='PRIVATE_DO_NOT_SHOW'
$x=Convert-ZgTransportAlerts $state $pn
Assert-Monitor ($x.Active[0].Code -eq 'CODE_UNVERIFIED') 'raw arbitrary detail not exposed'
$state.communicationSeen.PSObject.Properties[$rk].Value.at=$first
Assert-Monitor ((Convert-ZgTransportAlerts $state $pn).Status -eq 'PARTIAL') 'inconsistent state not green'
$state.active=[pscustomobject]@{}
$state.events+= [pscustomobject]@{key=$rk;at=$last;status='COMMUNICATION_RECOVERED'}
$x=Convert-ZgTransportAlerts $state $pn
Assert-Monitor ($x.Active.Count -eq 0 -and $x.Recovered.Count -eq 1 -and $x.Recovered[0].Seconds -eq 1080) 'recovery duration from retained events'
Assert-Monitor ($x.Recovered[0].Code -eq 'CODE_UNVERIFIED') 'missing historical code not fabricated'
$state.events=@($state.events[1])
$x=Convert-ZgTransportAlerts $state $pn
Assert-Monitor ($null -eq $x.Recovered[0].First -and $null -eq $x.Recovered[0].Seconds) 'truncated recovery has unknown duration'
Assert-Monitor ((Convert-ZgTransportAlerts $null $pn).Status -eq 'UNAVAILABLE') 'missing alert state not healthy'


# Execute the exact embedded reader with a disposable SQLite fixture when Node supports node:sqlite.
$fixtureNode=Get-Command node.exe -ErrorAction SilentlyContinue
if (!$fixtureNode) {$fixtureNode=Get-Command node -ErrorAction SilentlyContinue}
if ($fixtureNode) {
    & $fixtureNode.Source --no-warnings -e "require('node:sqlite')" 2>$null
    if ($LASTEXITCODE -eq 0) {
        $source=Get-Content -LiteralPath (Join-Path $PSScriptRoot '../tools/pc-work-monitor.ps1') -Raw
        $reader=[regex]::Match($source,"(?s)const \{DatabaseSync\}=require\('node:sqlite'\);.*?process\.exitCode=1\}")
        Assert-Monitor ($reader.Success) 'exact embedded SQLite reader located'
        $fixtureDir=Join-Path $env:TEMP ('zgmini-provider-fixture-'+[guid]::NewGuid().ToString('N'))
        $oldDb=$env:ZG_MONITOR_DB;$oldExpected=$env:ZG_MONITOR_EXPECTED
        try {
            New-Item -ItemType Directory -Path $fixtureDir | Out-Null
            $env:ZG_MONITOR_DB=Join-Path $fixtureDir 'core.sqlite'
            $setup=@'
const {DatabaseSync}=require('node:sqlite');
const db=new DatabaseSync(process.env.ZG_MONITOR_DB);
const now=Date.parse('2026-12-11T10:00:00Z');
const out={version:1,source:'PC_FUNCTIONAL_PROVIDER_V1',inventoryComplete:true,observedAt:new Date(now).toISOString(),api:{normal:0,failed:0,partial:0,unknown:1,total:1},http:{normal:1,failed:0,partial:0,unknown:0,total:1}};
const input={observedAt:out.observedAt,inventoryComplete:true,publicationEligible:true,historicalAudit:false,roster:[{host:'api.example.com',method:'API',requiredRoles:['theme'],lifecycle:'ACTIVE'},{host:'www.example.com',method:'HTTP',requiredRoles:['calendar'],lifecycle:'ACTIVE'}],evidence:[{host:'www.example.com',method:'HTTP',role:'calendar',verdict:'NORMAL',observedAt:now-1000,validThrough:now+1000,outputVerified:true}]};
db.exec('CREATE TABLE public_feed_snapshots_v1(kind TEXT,feed_key TEXT,snapshot_key TEXT,body TEXT,stored_at TEXT)');
const st=db.prepare('INSERT INTO public_feed_snapshots_v1 VALUES(?,?,?,?,?)');
st.run('input','functional-provider-evidence-v1','current',JSON.stringify(input),out.observedAt);
st.run('output','functional-connection-health-v1','current',JSON.stringify(out),out.observedAt);
db.close();console.log(JSON.stringify(out));
'@
            $env:ZG_MONITOR_EXPECTED=($setup | & $fixtureNode.Source --no-warnings -)
            Assert-Monitor ($LASTEXITCODE -eq 0) 'fixture database created'
            $before=(Get-FileHash -LiteralPath $env:ZG_MONITOR_DB -Algorithm SHA256).Hash
            $result=$reader.Value | & $fixtureNode.Source --no-warnings -
            $exit=$LASTEXITCODE;$v=$result | ConvertFrom-Json
            Assert-Monitor ($exit -eq 0 -and $v.status -eq 'VERIFIED' -and $v.rows.Count -eq 1) 'exact reader replays fixture'
            Assert-Monitor ($v.rows[0].roles[0].code -eq 'MISSING_ROLE_EVIDENCE') 'missing role evidence identified'
            Assert-Monitor ((Get-FileHash -LiteralPath $env:ZG_MONITOR_DB -Algorithm SHA256).Hash -eq $before) 'fixture database bytes unchanged'
            $expected=$env:ZG_MONITOR_EXPECTED | ConvertFrom-Json
            $expected.api.normal=1;$expected.api.unknown=0
            $env:ZG_MONITOR_EXPECTED=$expected | ConvertTo-Json -Depth 5 -Compress
            $result=$reader.Value | & $fixtureNode.Source --no-warnings -
            $exit=$LASTEXITCODE
            Assert-Monitor ($exit -ne 0 -and ($result | ConvertFrom-Json).status -eq 'UNVERIFIED') 'public mismatch rejects local detail'
        } finally {
            $env:ZG_MONITOR_DB=$oldDb;$env:ZG_MONITOR_EXPECTED=$oldExpected
            Remove-Item -LiteralPath $fixtureDir -Recurse -Force
        }
    } else {Write-Output 'SKIP: node:sqlite unavailable'}
} else {Write-Output 'SKIP: node executable unavailable'}

# #6846: use the actual file reader; no Runner or PC operation.
$runnerFixture=Join-Path $env:TEMP ('zgmini-runner-log-tests-'+[guid]::NewGuid().ToString('N'))
try {
    New-Item -ItemType Directory -Path $runnerFixture | Out-Null
    $listenerStart=[datetime]::UtcNow.AddMinutes(-1)
    $logName='Runner_'+$listenerStart.ToString('yyyyMMdd-HHmmss')+'-utc.log'
    $logPath=Join-Path $runnerFixture $logName
    [IO.File]::WriteAllText($logPath,"Listening for Jobs"+[Environment]::NewLine)
    Assert-Monitor ((Get-ZgRunnerLogFileState $logPath $listenerStart) -eq 'CONNECTED_RECORDED') 'small log records connection'
    $noise=('x'*2048)+[Environment]::NewLine
    $large=$noise*1100
    [IO.File]::WriteAllText($logPath,"Listening for Jobs"+[Environment]::NewLine+$large)
    Assert-Monitor ((Get-Item -LiteralPath $logPath).Length -gt 2097152) 'fixture exceeds former tail threshold'
    Assert-Monitor ((Get-ZgRunnerLogFileState $logPath $listenerStart) -eq 'CONNECTED_RECORDED') 'large log retains decisive record outside tail400'
    [IO.File]::AppendAllText($logPath,"runner connect error"+[Environment]::NewLine)
    Assert-Monitor ((Get-ZgRunnerLogFileState $logPath $listenerStart) -eq 'ERROR') 'later error overrides earlier connection'
    [IO.File]::AppendAllText($logPath,"runner reconnected"+[Environment]::NewLine)
    Assert-Monitor ((Get-ZgRunnerLogFileState $logPath $listenerStart) -eq 'CONNECTED_RECORDED') 'later connection overrides earlier error'
    Assert-Monitor ((Get-ZgRunnerLogFileState $logPath $listenerStart.AddMinutes(2)) -eq 'UNKNOWN') 'invalid lifetime rejected'
    [IO.File]::WriteAllText($logPath,$large)
    Assert-Monitor ((Get-ZgRunnerLogFileState $logPath $listenerStart) -eq 'UNKNOWN') 'no decisive record remains unknown'
    $handle=[IO.File]::OpenWrite($logPath)
    try { $handle.SetLength(33554433) } finally { $handle.Dispose() }
    Assert-Monitor ((Get-ZgRunnerLogFileState $logPath $listenerStart) -eq 'UNKNOWN') 'oversize log rejected'
} finally {
    Remove-Item -LiteralPath $runnerFixture -Recurse -Force
}


# #6837: provider health renderer must surface the fixed local functional-role reader.
# The helper itself is separately exercised against a read-only SQLite fixture above.
$script:ZgFunctionalDetailsObserved=$null
$script:ZgFunctionalTestPublic=[pscustomobject]@{
    Status='OK'
    Data=[pscustomobject]@{
        Api=[pscustomobject]@{normal=14;failed=0;partial=0;unknown=0;total=14}
        Http=[pscustomobject]@{normal=21;failed=0;partial=0;unknown=1;total=22}
    }
}
function Get-ZgProviderPublicState { return $script:ZgFunctionalTestPublic }
function Get-ZgTransportAlerts { return [pscustomobject]@{Status='OBSERVED';Active=@();Recovered=@()} }
function Show-ZgFunctionalDetails($Public) { $script:ZgFunctionalDetailsObserved=$Public }
Show-ZgProviderHealth | Out-Null
Assert-Monitor ($null -ne $script:ZgFunctionalDetailsObserved) 'provider monitor invokes local functional detail renderer'
Assert-Monitor ($script:ZgFunctionalDetailsObserved.Data.Http.unknown -eq 1 -and $script:ZgFunctionalDetailsObserved.Data.Http.total -eq 22) 'detail renderer receives exact public snapshot'
Remove-Variable ZgFunctionalDetailsObserved,ZgFunctionalTestPublic -Scope Script -ErrorAction SilentlyContinue

$script:ZgTransportCalls=0
function Get-ZgTransportAlerts {
    $script:ZgTransportCalls++
    return [pscustomobject]@{Status='OBSERVED';Active=@(
        [pscustomobject]@{HostName='data.sec.gov';Code='404';Last=[DateTimeOffset]::Parse('2026-12-14T01:51:38Z')},
        [pscustomobject]@{HostName='data.sec.gov';Code='404';Last=[DateTimeOffset]::Parse('2026-12-14T01:51:37Z')},
        [pscustomobject]@{HostName='production.dataviz.cnn.io';Code='TIMEOUT';Last=[DateTimeOffset]::Parse('2026-12-14T14:51:49Z')}
    );Recovered=@()}
}
$script:ZgFunctionalTestPublic=[pscustomobject]@{Status='OK';Data=[pscustomobject]@{
    Api=[pscustomobject]@{normal=14;failed=0;partial=0;unknown=0;total=14}
    Http=[pscustomobject]@{normal=22;failed=0;partial=0;unknown=0;total=22}
}}
$TransportDetails=$false
$output=Show-ZgProviderHealth 6>&1 | Out-String
Assert-Monitor ($output -match 'API 14/14 \| HTTP 22/22') 'functional totals preserved with unresolved route receipts'
Assert-Monitor ($script:ZgTransportCalls -eq 0) 'default functional view does not read a separate transport verdict'
Assert-Monitor ($output -notmatch 'data\.sec\.gov|TIMEOUT|- 장애') 'unresolved route history is not labeled current provider failure'
$TransportDetails=$true
$output=Show-ZgProviderHealth 6>&1 | Out-String
Assert-Monitor ($script:ZgTransportCalls -eq 1) 'explicit transport details reads existing receipts'
Assert-Monitor ($output -match '기능 장애 집계와 별도' -and $output -match '미해제 경로 2개' -and $output -match '마지막 관측') 'transport history retains identity counts and observation time'
Assert-Monitor ($output -match 'HTTP 404' -and $output -match 'TIMEOUT' -and $output -notmatch '- 장애') 'transport codes remain visible without a second provider-failure label'
$TransportDetails=$false
$script:ZgFunctionalTestPublic.Data.Api.failed=1
$script:ZgFunctionalTestPublic.Data.Api.normal=13
$output=Show-ZgProviderHealth 6>&1 | Out-String
Assert-Monitor ($output -match '장애 1 \| 부분 0 \| 미확인 0') 'actual functional failure is not suppressed'
Assert-Monitor ($script:ZgFunctionalDetailsObserved.Data.Api.failed -eq 1) 'actual functional failure still reaches detailed renderer'
$script:ZgFunctionalTestPublic=[pscustomobject]@{Status='MONITOR_QUERY_FAILED';Data=$null}
$output=Show-ZgProviderHealth 6>&1 | Out-String
Assert-Monitor ($output -match '집계 조회 미확인' -and $output -notmatch 'API 14/14') 'unavailable functional evidence is not fabricated healthy'
Remove-Variable ZgTransportCalls,ZgFunctionalDetailsObserved,ZgFunctionalTestPublic -Scope Script -ErrorAction SilentlyContinue

Write-Output "PASS: $checks monitoring assertions"
