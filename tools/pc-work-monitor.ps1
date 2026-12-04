[CmdletBinding()]
param(
    [string]$Root = 'E:\ZGmini',
    [ValidateRange(3,60)][int]$IntervalSeconds = 5,
    [ValidateRange(5,40)][int]$HistoryLimit = 12,
    [switch]$Once,
    [switch]$Json,
    [switch]$LibraryOnly
)

# Read-only local observer. No HTTP, provider requests, process control or log writes.
$script:PreviousProcesses = @{}
$script:RecordCache = @{}
$script:NextWorkNumber = 0
$script:WorkNumbers = @{}
$script:BackgroundRoles = @('독립 Controller 감시','복구 경로 감시','유지보수 수신기','Controller 관리','대기 프로세스','Runner 접수 대기','Runner 시작기')
function Get-MonitorText($Value, [int]$Limit = 100) {
    if ($Value -isnot [string]) { return '' }
    return ($Value -replace '[\x00-\x1f\x7f]', ' ').Substring(0, [Math]::Min($Limit, $Value.Length))
}
function Read-MonitorRecord([string]$File) {
    try {
        $item = Get-Item -LiteralPath $File -ErrorAction Stop
        if ($item.PSIsContainer -or $item.Length -gt 262144 -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $null }
        for ($parent = $item.Directory; $null -ne $parent; $parent = $parent.Parent) {
            if ($parent.Attributes -band [IO.FileAttributes]::ReparsePoint) { return $null }
        }
        $key = "$($item.LastWriteTimeUtc.Ticks)/$($item.Length)"
        if ($script:RecordCache.ContainsKey($File) -and $script:RecordCache[$File].Key -eq $key) { return $script:RecordCache[$File] }
        $value = Get-Content -LiteralPath $File -Raw -ErrorAction Stop | ConvertFrom-Json -ErrorAction Stop
        $record = [pscustomobject]@{ Key=$key; Value=$value; Modified=$item.LastWriteTimeUtc; File=$item.Name }
        if ($script:RecordCache.Count -ge 150) { $script:RecordCache.Clear() }
        $script:RecordCache[$File] = $record
        return $record
    } catch { return $null }
}
function Get-ReportedProgress($Value) {
    $done = $Value.completed
    $total = $Value.total
    $numericTypes = @([byte],[int16],[int32],[int64],[single],[double],[decimal])
    if ($null -eq $done -or $null -eq $total -or $done.GetType() -notin $numericTypes -or $total.GetType() -notin $numericTypes) { return $null }
    if ([double]::IsNaN([double]$done) -or [double]::IsInfinity([double]$done) -or [double]::IsNaN([double]$total) -or [double]::IsInfinity([double]$total)) { return $null }
    if ($total -le 0 -or $done -lt 0 -or $done -gt $total) { return $null }
    return [pscustomobject]@{ Completed=$done; Total=$total; Percent=[Math]::Round(100.0 * $done / $total,1) }
}
function Get-MonitorScriptName([string]$Command) {
    $match = [regex]::Matches($Command, '(?i)(?:^|[\\/\s"])([a-z0-9_.-]+\.(?:mjs|cjs|js|py|ps1|cmd|bat|vbs))(?=["\s]|$)')
    if ($match.Count) { return $match[0].Groups[1].Value }
    return ''
}
function Get-MonitorRole([string]$Name, [string]$ScriptName) {
    switch -Regex ($ScriptName) {
        '^runner-watchdog' { return '독립 Controller 감시' }
        '^independent-recovery' { return '복구 경로 감시' }
        '^maintenance-agent' { return '유지보수 수신기' }
        '^supervisor' { return 'Controller 관리' }
        '^standby' { return '대기 프로세스' }
        '^local-cycle' { return '예약 수집·계산·게시' }
        '^collect-local' { return '자료 수집' }
        '^run-local' { return '계산·게시' }
        '^run\.cmd' { return 'Runner 시작기' }
        default {
            if ($Name -match '^Runner\.Worker') { return 'Actions 작업 실행' }
            if ($Name -match '^Runner\.Listener') { return 'Runner 접수 대기' }
            return 'PC 작업'
        }
    }
}
function Get-MonitorActionPaths([string]$Command) {
    foreach ($token in [regex]::Matches([Environment]::ExpandEnvironmentVariables($Command), '"([^"]+)"|([^\s"]+)')) {
        $value=if ($token.Groups[1].Success) {$token.Groups[1].Value} else {$token.Groups[2].Value}
        $value=$value.Replace('/','\')
        if ($value -match '^[a-zA-Z]:\\.*\.(vbs|cmd|bat|ps1|mjs|cjs|js|py|exe)$') {
            if ([IO.Path]::GetFileName($value) -match '^(node|python[0-9]*|powershell|pwsh|cmd|wscript|cscript|dotnet)\.exe$') {continue}
            try { [IO.Path]::GetFullPath($value).ToLowerInvariant() } catch {}
        }
    }
}
function Set-MonitorTaskGroups($Tasks, $RawProcesses, $Scheduled) {
    $background=$script:BackgroundRoles
    $processes=@{}; foreach ($p in $RawProcesses) {$processes[[int]$p.ProcessId]=$p}
    $launchers=@{}
    foreach ($scheduledTask in $Scheduled) {
        if (!$scheduledTask.Recurring -or $scheduledTask.State -ne 'Running') { continue }
        foreach ($actionPath in $scheduledTask.ActionPaths) {
            foreach ($p in $RawProcesses) {
                # IgnoreNew triggers may advance LastRun while the older family
                # is still running. Do not lose its recurring classification.
                if ((([datetime]$p.CreationDate)-([datetime]$scheduledTask.LastRun)).TotalSeconds -gt 30) {continue}
                if (@(Get-MonitorActionPaths $p.CommandLine) -contains $actionPath) {
                    $launchers[[int]$p.ProcessId]=[pscustomobject]@{Name=$scheduledTask.Name;Interval=$scheduledTask.RepeatInterval}
                }
            }
        }
    }
    # Shared child entrypoints can also be direct scheduled actions. The outer
    # verified launcher wins, so one process family never splits across tasks.
    foreach ($candidatePid in @($launchers.Keys)) {
        $current=[int]$candidatePid;$seen=@{}
        for ($depth=0;$depth -lt 64 -and $processes.ContainsKey($current) -and !$seen.ContainsKey($current);$depth++) {
            $seen[$current]=$true;$child=$processes[$current];$parentPid=[int]$child.ParentProcessId
            if (!$processes.ContainsKey($parentPid) -or [datetime]$processes[$parentPid].CreationDate -gt [datetime]$child.CreationDate) {break}
            if ($launchers.ContainsKey($parentPid)) {$launchers.Remove($candidatePid);break}
            $current=$parentPid
        }
    }
    foreach ($task in $Tasks) {
        $group=if ($task.Role -in $background) {'BACKGROUND'} else {'WORK'}
        $origin=$null; $rootPid=$null; $current=[int]$task.PID; $seen=@{}
        if ($group -ne 'BACKGROUND') {
            for ($depth=0; $depth -lt 64 -and $processes.ContainsKey($current) -and !$seen.ContainsKey($current); $depth++) {
                $seen[$current]=$true
                if ($launchers.ContainsKey($current)) {$origin=$launchers[$current];$rootPid=$current;break}
                $child=$processes[$current];$parentPid=[int]$child.ParentProcessId
                if (!$processes.ContainsKey($parentPid)) {break}
                # A recycled parent PID must not move unrelated work into a recurring group.
                if ([datetime]$processes[$parentPid].CreationDate -gt [datetime]$child.CreationDate) {break}
                $current=$parentPid
            }
        }
        if ($origin) {$group='RECURRING'}
        $task | Add-Member -Force NoteProperty Group $group
        $task | Add-Member -Force NoteProperty ScheduledTask $(if ($origin) {$origin.Name} else {$null})
        $task | Add-Member -Force NoteProperty RepeatInterval $(if ($origin) {$origin.Interval} else {$null})
        $task | Add-Member -Force NoteProperty RecurringRootPID $rootPid
    }
}
function Convert-MonitorProcess($Process, $Metrics, $ProgressRecord, [datetime]$Now) {
    $scriptName = Get-MonitorScriptName $Process.CommandLine
    $role=Get-MonitorRole $Process.Name $scriptName
    $start = [datetime]$Process.CreationDate
    $identity = "$($Process.ProcessId)/$($start.ToUniversalTime().Ticks)"
    if ($role -notin $script:BackgroundRoles -and !$script:WorkNumbers.ContainsKey($identity)) {$script:NextWorkNumber++;$script:WorkNumbers[$identity]=$script:NextWorkNumber}
    $cpu = [double]$Metrics.CPU
    $io = [double]$Process.ReadTransferCount + [double]$Process.WriteTransferCount
    $activity = '첫 관찰'
    $lastActivity = $null
    $delta = $null
    if ($script:PreviousProcesses.ContainsKey($identity)) {
        $previous = $script:PreviousProcesses[$identity]
        $delta = [Math]::Max(0, $cpu - $previous.CPU)
        $lastActivity = $previous.LastActivity
        if ($delta -gt 0.01 -or $io -gt $previous.IO) { $activity='CPU/IO 활동'; $lastActivity=$Now }
        else { $activity='변화 없음·대기/정체 미확정' }
    }
    $script:PreviousProcesses[$identity] = @{CPU=$cpu; IO=$io; LastActivity=$lastActivity}
    $title = Get-MonitorRole $Process.Name $scriptName
    $stage = if ($scriptName) { $scriptName } else { $Process.Name }
    $progress = $null
    $heartbeat = $null
    $reportState = '진행 기록 미제공'
    $issueNumber = $null
    if ($null -ne $ProgressRecord) {
        $v = $ProgressRecord.Value
        $reportedStart=[datetime]::MinValue; $reportedAt=[datetime]::MinValue
        if ($v.schema -eq 'ZGMINI_WORK_PROGRESS_V1' -and $v.pid -eq $Process.ProcessId -and
            [datetime]::TryParse([string]$v.startedAt,[ref]$reportedStart) -and
            [Math]::Abs(($reportedStart.ToUniversalTime()-$start.ToUniversalTime()).TotalSeconds) -le 5 -and
            [datetime]::TryParse([string]$v.at,[ref]$reportedAt) -and
            $reportedAt.ToUniversalTime() -ge $start.ToUniversalTime() -and $reportedAt.ToUniversalTime() -le $Now.ToUniversalTime().AddSeconds(5)) {
            $heartbeat=$reportedAt.ToUniversalTime().ToString('o')
            $reportState=if (($Now.ToUniversalTime()-$reportedAt.ToUniversalTime()).TotalSeconds -gt 90) {'진행 보고 오래됨·정체 미확정'} else {'진행 보고 수신'}
            $reportedTitle=Get-MonitorText $v.title 60
            if ($reportedTitle) { $title=$reportedTitle }
            $reportedStage=Get-MonitorText $v.stage 100
            if ($reportedStage) { $stage=$reportedStage }
            if ($reportState -eq '진행 보고 수신') { $progress=Get-ReportedProgress $v }
            if ($v.issueNumber -is [int] -or $v.issueNumber -is [long]) {if ($v.issueNumber -gt 0) {$issueNumber=$v.issueNumber}}
        }
    }
    return [pscustomobject]@{
        Number=$script:WorkNumbers[$identity]; IssueNumber=$issueNumber
        PID=[int]$Process.ProcessId; ParentPID=[int]$Process.ParentProcessId; Title=$title; Stage=$stage; Role=$role
        StartedAt=$start.ToUniversalTime().ToString('o'); ElapsedMinutes=[Math]::Round(($Now-$start).TotalMinutes,1)
        WorkingMB=if ($Metrics) {[Math]::Round($Metrics.WorkingSet64/1MB)} else {$null}
        PrivateMB=if ($Metrics) {[Math]::Round($Metrics.PrivateMemorySize64/1MB)} else {$null}
        CPUDeltaSeconds=$delta; ReadOperations=$Process.ReadOperationCount; WriteOperations=$Process.WriteOperationCount
        Activity=$activity; LastObservedActivityAt=if ($lastActivity) {$lastActivity.ToUniversalTime().ToString('o')} else {$null}
        Progress=$progress; ReportState=$reportState; HeartbeatAt=$heartbeat
    }
}
function Get-PCWorkSnapshot {
    $now=Get-Date
    $os=Get-CimInstance Win32_OperatingSystem -ErrorAction Stop
    $metrics=@{}; $allMetrics=@(Get-Process)
    foreach ($p in $allMetrics) { $metrics[[int]$p.Id]=$p }
    $raw=@(Get-CimInstance Win32_Process -ErrorAction Stop)
    $selected=@($raw | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -notmatch 'pc-work-monitor\.ps1|pc-work-monitor\.cmd' -and ($_.Name -match '^Runner\.(Listener|Worker)(\.exe)?$' -or
        ($_.CommandLine -and $_.CommandLine.Replace('/','\').IndexOf($Root.Replace('/','\'),[StringComparison]::OrdinalIgnoreCase) -ge 0 -and
        $_.Name -match '^(node|python|python3|powershell|pwsh|cmd|wscript|cscript|dotnet)\.exe$')) })
    $tasks=@(foreach ($p in $selected) {
        $progressFile=Join-Path $Root "automation\work-progress\$($p.ProcessId).json"
        Convert-MonitorProcess $p $metrics[[int]$p.ProcessId] (Read-MonitorRecord $progressFile) $now
    })
    # Attach the child executable as the actual current stage; do not infer % from CPU.
    foreach ($task in $tasks) {
        $children=@($tasks | Where-Object { $_.ParentPID -eq $task.PID })
        if ($children.Count -and $null -eq $task.Progress) { $task.Stage='하위: '+(($children | ForEach-Object {$_.Stage}) -join ', ') }
    }
    $liveIdentities=@{}; foreach ($p in $selected) { $liveIdentities["$($p.ProcessId)/$(([datetime]$p.CreationDate).ToUniversalTime().Ticks)"]=$true }
    foreach ($key in @($script:PreviousProcesses.Keys)) { if (!$liveIdentities.ContainsKey($key)) { $script:PreviousProcesses.Remove($key) } }
    foreach ($key in @($script:WorkNumbers.Keys)) {if (!$liveIdentities.ContainsKey($key)) {$script:WorkNumbers.Remove($key)}}
    $services=@(foreach ($pair in @(
        @('Controller','automation\pc-control\SUPERVISOR_STATUS.json'),
        @('Watchdog','automation\pc-watchdog\STATUS.json'),
        @('독립 접수','automation\pc-watchdog\INDEPENDENT_CONTROLLER_STATUS.json'),
        @('복구 경로','automation\pc-watchdog\INDEPENDENT_RECOVERY_STATUS.json'),
        @('유지보수','automation\pc-maintenance\RECEIVER_STATUS.json'))) {
        $record=Read-MonitorRecord (Join-Path $Root $pair[1])
        if ($record) {
            $state=Get-MonitorText $record.Value.state 45; if (!$state) {$state=Get-MonitorText $record.Value.status 45}
            if (!$state) {$state=Get-MonitorText $record.Value.mode 45}
            if (!$state) {$state='상태 미제공'}
            [pscustomobject]@{Name=$pair[0];State=$state;Code=(Get-MonitorText $record.Value.code 90);AgeSeconds=[Math]::Round(($now.ToUniversalTime()-$record.Modified).TotalSeconds)}
        } else { [pscustomobject]@{Name=$pair[0];State='기록 없음/읽기 불가';Code='';AgeSeconds=$null} }
    })
    $historyFiles=@()
    foreach ($source in @(@('data\pc-writer','*last*run*.json'),@('automation\pc-watchdog\independent-cas-receipts','independent-job-*.json'),@('automation\pc-maintenance\ledger','*.json'))) {
        $historyFiles+=@(Get-ChildItem -LiteralPath (Join-Path $Root $source[0]) -Filter $source[1] -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First $HistoryLimit)
    }
    $recent=@(foreach ($file in ($historyFiles | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First $HistoryLimit)) {
        $record=Read-MonitorRecord $file.FullName
        if (!$record) { continue }
        $v=$record.Value
        [pscustomobject]@{Name=$file.BaseName;Status=(Get-MonitorText $v.status 60);Stage=(Get-MonitorText $v.stage 70);Code=(Get-MonitorText $v.code 90);RecordedAt=$record.Modified.ToString('o');Progress=(Get-ReportedProgress $v.progress)}
    })
    $memoryLeaders=@($allMetrics | Group-Object ProcessName | ForEach-Object {
        [pscustomobject]@{Name=$_.Name;Count=$_.Count;WorkingMB=[Math]::Round(($_.Group | Measure-Object WorkingSet64 -Sum).Sum/1MB);PrivateMB=[Math]::Round(($_.Group | Measure-Object PrivateMemorySize64 -Sum).Sum/1MB)}
    } | Sort-Object WorkingMB -Descending | Select-Object -First 8)
    $scheduled=@(Get-ScheduledTask -ErrorAction SilentlyContinue | Where-Object {$_.TaskName -like 'ZGMINI*'} | ForEach-Object {
        $info=Get-ScheduledTaskInfo -InputObject $_ -ErrorAction SilentlyContinue
        $repeats=@($_.Triggers | Where-Object {$_.Repetition.Interval} | ForEach-Object {$_.Repetition.Interval})
        $calendar=@($_.Triggers | Where-Object {$_.CimClass.CimClassName -match 'Daily|Weekly|Monthly'})
        $actionPaths=@($_.Actions | ForEach-Object {Get-MonitorActionPaths ('"'+$_.Execute+'" '+$_.Arguments)} | Where-Object {$_.StartsWith($Root.Replace('/','\').TrimEnd('\').ToLowerInvariant()+'\')})
        [pscustomobject]@{Name=$_.TaskName;State=[string]$_.State;LastRun=$info.LastRunTime;NextRun=$info.NextRunTime;LastResult=$info.LastTaskResult;Recurring=($repeats.Count -gt 0 -or $calendar.Count -gt 0);RepeatInterval=($repeats -join ',');ActionPaths=$actionPaths}
    })
    Set-MonitorTaskGroups $tasks $raw $scheduled
    return [pscustomobject]@{Schema='ZGMINI_PC_WORK_MONITOR_V1';At=$now.ToUniversalTime().ToString('o');Memory=[pscustomobject]@{
        TotalGB=[Math]::Round($os.TotalVisibleMemorySize/1MB,2);UsedGB=[Math]::Round(($os.TotalVisibleMemorySize-$os.FreePhysicalMemory)/1MB,2);FreeMB=[Math]::Round($os.FreePhysicalMemory/1KB)
    };Tasks=$tasks;Services=$services;RecentRecords=$recent;MemoryLeaders=$memoryLeaders;ScheduledTasks=$scheduled;InstallLeasePresent=(Test-Path -LiteralPath (Join-Path $Root 'automation\pc-maintenance\leases\controller-install'))}
}
function Show-MonitorWorkRows($Tasks) {
    foreach ($task in $Tasks) {
        $progress=if ($task.Progress) {"$($task.Progress.Completed)/$($task.Progress.Total) ($($task.Progress.Percent)%)"} else {'진행률 미제공'}
        $started=([datetime]$task.StartedAt).ToLocalTime().ToString('MM-dd HH:mm:ss')
        $request=if ($task.IssueNumber) {" | GitHub #$($task.IssueNumber)"} else {''}
        Write-Host "작업 $($task.Number) | PID $($task.PID)$request | $($task.Title)"
        Write-Host "  시작 $started | 경과 $($task.ElapsedMinutes)분 | RAM $($task.WorkingMB)MB / 전용 $($task.PrivateMB)MB"
        Write-Host "  단계: $(Get-MonitorText $task.Stage 100)"
        Write-Host "  $progress | $($task.Activity) | $($task.ReportState)"
        if ($task.HeartbeatAt -or $task.LastObservedActivityAt) { Write-Host "  진행 보고: $($task.HeartbeatAt) | 관찰된 최근 CPU/IO: $($task.LastObservedActivityAt)" }
    }
}
function Show-PCWorkSnapshot($Snapshot) {
    Clear-Host
    Write-Host "ZGmini 전체 PC 작업 모니터 | $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Cyan
    Write-Host "RAM $($Snapshot.Memory.UsedGB)/$($Snapshot.Memory.TotalGB) GB | 여유 $($Snapshot.Memory.FreeMB) MB | 설치 잠금: $($Snapshot.InstallLeasePresent)"
    Write-Host "`n[현재 업무·기타 실행] 정기 작업 계보가 확인되지 않은 실행을 포함합니다."
    $foreground=@($Snapshot.Tasks | Where-Object {$_.Group -eq 'WORK'})
    if (!$foreground.Count) { Write-Host '현재 관찰된 별도 업무 없음. 정기 반복 작업은 아래에 표시합니다.' }
    Show-MonitorWorkRows $foreground
    Write-Host "`n[정기 반복 작업] 예약 작업과 그 하위 실행을 함께 묶습니다."
    $recurring=@($Snapshot.Tasks | Where-Object {$_.Group -eq 'RECURRING'})
    if (!$recurring.Count) {Write-Host '현재 관찰된 정기 반복 실행 없음'}
    foreach ($family in ($recurring | Group-Object ScheduledTask,RecurringRootPID)) {
        $first=$family.Group[0]
        $interval='달력 일정'
        if ($first.RepeatInterval) {
            try {
                $duration=[Xml.XmlConvert]::ToTimeSpan(($first.RepeatInterval -split ',')[0])
                $interval=if ($duration.TotalHours -ge 1) {"$($duration.TotalHours)시간마다"} elseif ($duration.TotalMinutes -ge 1) {"$($duration.TotalMinutes)분마다"} else {"$($duration.TotalSeconds)초마다"}
            } catch {$interval='등록된 반복 일정'}
        }
        $ram=($family.Group | Measure-Object WorkingMB -Sum).Sum
        $familyStarted=(@($family.Group | Sort-Object StartedAt)[0].StartedAt)
        $familyTime=([datetime]$familyStarted).ToLocalTime().ToString('MM-dd HH:mm:ss')
        Write-Host "--- $($first.ScheduledTask) | $interval | 시작 $familyTime | $($family.Count)개 | RAM 합계 ${ram}MB ---" -ForegroundColor DarkCyan
        Show-MonitorWorkRows $family.Group
    }
    Write-Host '[상주 감시·대기 프로세스]'
    $Snapshot.Tasks | Where-Object {$_.Group -eq 'BACKGROUND'} | Group-Object Role | ForEach-Object {
        Write-Host ("{0}: {1}개 | PID {2}" -f $_.Name,$_.Count,(($_.Group | ForEach-Object {$_.PID}) -join ','))
    }
    Write-Host '[Controller·수신기 상태] 경과 초가 크면 오래된 기록입니다.'
    $Snapshot.Services | Format-Table -AutoSize | Out-Host
    Write-Host '[최근 결과·대기 기록] 과거 결과이며 현재 작업의 완료 증거와 구분합니다.'
    $Snapshot.RecentRecords | Select-Object Name,Status,Stage,Code,@{n='기록시각';e={([datetime]$_.RecordedAt).ToLocalTime().ToString('MM-dd HH:mm:ss')}} | Format-Table -Wrap -AutoSize | Out-Host
    Write-Host '[메모리 상위 앱] WorkingMB=현재 RAM, PrivateMB=전용 커밋(페이지 파일 포함)'
    $Snapshot.MemoryLeaders | Format-Table -AutoSize | Out-Host
    Write-Host '[ZGmini 예약 작업]'
    $Snapshot.ScheduledTasks | Select-Object Name,State,RepeatInterval,LastRun,NextRun,LastResult | Format-Table -AutoSize | Out-Host
    Write-Host "Ctrl+C: 모니터만 종료 | ${IntervalSeconds}초 간격 | 작업 종료·재실행·GitHub 호출 없음"
}
if ($LibraryOnly) { return }
do {
    try {
        $snapshot=Get-PCWorkSnapshot
        if ($Json) { $snapshot | ConvertTo-Json -Depth 10 -Compress }
        else { Show-PCWorkSnapshot $snapshot }
    } catch { Write-Warning '상태 조회에 실패했습니다. 실행 중인 작업에는 영향을 주지 않았습니다.'; if ($Once) { exit 1 } }
    if (!$Once) { Start-Sleep -Seconds $IntervalSeconds }
} while (!$Once)
