[CmdletBinding()]
param(
    [string]$Root = 'E:\ZGmini',
    [ValidateRange(3,60)][int]$IntervalSeconds = 5,
    [ValidateRange(5,40)][int]$HistoryLimit = 12,
    [switch]$Once,
    [switch]$Json,
    [switch]$LibraryOnly
)

# Read-only observer: existing health/quota queries only; no provider requests, task control or log writes.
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
    };Tasks=$tasks;Services=$services;ComponentPresence=[pscustomobject]@{
        RunnerIdentity=@($raw | Where-Object {
            $_.Name -match '^Runner\.Listener(\.exe)?$' -and $_.ExecutablePath
        } | ForEach-Object {
            [pscustomobject]@{Path=$_.ExecutablePath;Started=([datetime]$_.CreationDate).ToUniversalTime().ToString('o')}
        })

        RunnerPaths=@($raw | Where-Object {
            $_.Name -match '^Runner\.Listener(\.exe)?$' -and
            $_.ExecutablePath
        } | ForEach-Object { $_.ExecutablePath })
        RunnerListener=@($raw | Where-Object {
            $_.Name -match '^Runner\.Listener(\.exe)?$'
        }).Count
        RunnerWorker=@($raw | Where-Object {
            $_.Name -match '^Runner\.Worker(\.exe)?$'
        }).Count
        Cline=@($raw | Where-Object {
            $_.Name -match '^cline(\.exe)?$'
        }).Count
        Ollama=@($raw | Where-Object {
            $_.Name -match '^ollama(\.exe)?$'
        }).Count
    };RecentRecords=$recent;MemoryLeaders=$memoryLeaders;ScheduledTasks=$scheduled;InstallLeasePresent=(Test-Path -LiteralPath (Join-Path $Root 'automation\pc-maintenance\leases\controller-install'))}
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

# ZGMINI_COMPONENT_HEALTH_V2

$script:ZgHealthObservations = @{}

function Get-ZgComponentHealth($Service) {

    $State = ([string]$Service.State).Trim().ToUpperInvariant()
    $Code = ([string]$Service.Code).Trim().ToUpperInvariant()
    $Age = $Service.AgeSeconds

    $Failure = (
        $State -match '^(FAILED|FAIL|ERROR|FAULTED|CRASHED|UNHEALTHY)$' -or
        $Code -match '(^|_)(FAILED|FAILURE|ERROR|FATAL|CRASHED|TIMEOUT)($|_)'
    )

    $Unknown = (
        $State -match '^(UNKNOWN|UNAVAILABLE|STALE)$' -or
        $Code -match '(^|_)(UNKNOWN|UNAVAILABLE|STALE)($|_)'
    )

    $Status = '확인 불가'
    $Category = 'WARNING'

    if ($null -eq $Age -or $Age -lt 0) {
        $Status = '상태 기록 확인 불가'
    }
    elseif ($Age -gt (Get-ZgHealthAgeLimit $Service.Name)) {

        if ($Failure) {
            $Status = '최근 장애·기록 지연'
            $Category = 'HISTORICAL'
        }
        else {
            $Status = '상태 기록 지연'
        }
    }
    elseif ($Failure) {
        $Status = '장애'
        $Category = 'FAULT'
    }
    elseif ($State -match '^(OFF|DISABLED)$') {
        $Status = 'OFF'
        $Category = 'OFF'
    }
    elseif ($State -match '^(PAUSED|SUSPENDED)$') {
        $Status = '일시정지'
    }
    elseif ($State -match '^(STOPPED|EXITED|TERMINATED)$') {
        $Status = '정지·원인 미확인'
    }
    elseif ($Unknown) {
        $Status = '확인 불가'
    }
    elseif (
        $State -match '^(QUEUED|PENDING|ACCEPTED)$'
    ) {
        $Status = '접수 대기'
        $Category = 'WAIT'
    }
    elseif (
        $State -match '^(RUNNING|BUSY|EXECUTING|PROCESSING)$'
    ) {
        $Status = '실행 중'
        $Category = 'RUNNING'
    }
    elseif (
        $State -match '^(IDLE|READY|WAITING|POLL_WAIT|STANDBY)$'
    ) {
        $Status = '대기'
        $Category = 'WAIT'
    }
    elseif (
        $State -match '^(LISTENING|HEALTHY|OK|ACTIVE|PASS)$'
    ) {
        $Status = '정상 보고'
        $Category = 'OK'
    }

    return [pscustomobject]@{
        Name       = $Service.Name
        Status     = $Status
        Category   = $Category
        State      = $State
        Code       = $Code
        AgeSeconds = $Age
    }
}

function New-ZgHealthRow {
    param(
        [string]$Name,
        [string]$Status,
        [string]$Category,
        [string]$Detail = '',
        [string]$Code = '',
        $AgeSeconds = $null
    )

    [pscustomobject]@{
        Name       = $Name
        Status     = $Status
        Category   = $Category
        Detail     = $Detail
        Code       = $Code
        AgeSeconds = $AgeSeconds
    }
}

function Get-ZgHealthColor([string]$Category) {

    switch ($Category) {
        'OK'         { return 'Green' }
        'RUNNING'    { return 'Cyan' }
        'OBSERVED'   { return 'Cyan' }
        'WAIT'       { return 'Gray' }
        'OFF'        { return 'DarkGray' }
        'FAULT'      { return 'Red' }
        'HISTORICAL' { return 'Yellow' }
        default      { return 'Yellow' }
    }
}

function Get-ZgDisplayWidth([string]$Text) {

    $Width = 0

    foreach ($Character in $Text.ToCharArray()) {

        if ([int]$Character -ge 0x1100) {
            $Width += 2
        }
        else {
            $Width++
        }
    }

    return $Width
}

function Format-ZgHealthName([string]$Name) {

    $Padding = [math]::Max(
        1,
        24 - (Get-ZgDisplayWidth $Name)
    )

    return ($Name + (' ' * $Padding))
}

function Get-ZgObservationDuration($Row) {

    $Key = [string]$Row.Name

    if ($Row.Category -notin @(
        'FAULT', 'WARNING', 'HISTORICAL'
    )) {
        $script:ZgHealthObservations.Remove($Key)
        return ''
    }

    $Signature = "$($Row.Category)|$($Row.Status)|$($Row.Code)"
    $Now = [datetime]::UtcNow

    if (
        !$script:ZgHealthObservations.ContainsKey($Key) -or
        $script:ZgHealthObservations[$Key].Signature -ne $Signature
    ) {
        $script:ZgHealthObservations[$Key] = @{
            Signature = $Signature
            FirstSeen = $Now
        }
    }

    $Elapsed = $Now -
        $script:ZgHealthObservations[$Key].FirstSeen

    return (
        '관측 {0}분 {1}초' -f
        [math]::Floor($Elapsed.TotalMinutes),
        $Elapsed.Seconds
    )
}


# ZGMINI_COMPONENT_HEALTH_V3

$script:ZgV3Cache = $null
$script:ZgV3CacheAt = [datetime]::MinValue
$script:ZgOllamaTask = $null
$script:ZgOllamaClient = $null
$script:ZgOllamaLast = [datetime]::MinValue
$script:ZgOllamaState = 'INITIALIZING'

function Get-ZgHealthAgeLimit([string]$Name) {
    switch ($Name) {
        'Controller' { return 60 }
        'Watchdog'   { return 60 }
        '독립 접수'   { return 90 }
        '복구 경로'   { return 120 }
        '유지보수'    { return 300 }
        default      { return 120 }
    }
}

function Get-ZgV3Inventory {

    if (
        $null -ne $script:ZgV3Cache -and
        ((Get-Date) - $script:ZgV3CacheAt).TotalSeconds -lt 60
    ) {
        return $script:ZgV3Cache
    }

    $ControllerDir = Join-Path $Root 'automation\pc-control\controller'
    $RunnerDir = Join-Path $Root 'automation\pc-control\runners'

    $Files = @(
        Get-ChildItem -LiteralPath $ControllerDir `
            -File -Filter '*.mjs' -ErrorAction Stop
    )

    $Readers = @(
        $Files | Where-Object {
            $_.Name -match 'readonly'
        }
    )

    $Verifiers = @(
        $Files | Where-Object {
            $_.Name -match 'verif|validat|audit|attest|readback|integrity'
        }
    )

    $Registered = @(
        Get-ChildItem -LiteralPath $RunnerDir `
            -Directory -ErrorAction Stop |
        Where-Object {
            Test-Path -LiteralPath (
                Join-Path $_.FullName '.runner'
            )
        } |
        ForEach-Object { $_.FullName }
    )

    $ClineModules = @(
        $Files | Where-Object {
            $_.Name -in @(
                'cline-communication-readonly.mjs',
                'cline-fixed-communication.mjs'
            )
        }
    ).Count

    $script:ZgV3Cache = [pscustomobject]@{
        Readers = $Readers.Count
        Verifiers = $Verifiers.Count
        Registered = $Registered
        ClineModules = $ClineModules
    }

    $script:ZgV3CacheAt = Get-Date

    return $script:ZgV3Cache
}

function Get-ZgOllamaHealth {

    try {
        if (
            $null -ne $script:ZgOllamaTask -and
            $script:ZgOllamaTask.IsCompleted
        ) {
            try {
                $Body = $script:ZgOllamaTask.GetAwaiter().GetResult()
                $Data = $Body | ConvertFrom-Json -ErrorAction Stop

                if (!$Data.version) {
                    throw 'INVALID_VERSION_RESPONSE'
                }

                $script:ZgOllamaState = 'OK'
            }
            catch {
                $script:ZgOllamaState = 'FAILED'
            }
            finally {
                $script:ZgOllamaTask = $null
            }
        }

        if (
            $null -eq $script:ZgOllamaTask -and
            ((Get-Date) - $script:ZgOllamaLast).TotalSeconds -ge 60
        ) {
            $script:ZgOllamaLast = Get-Date

            if ($null -eq $script:ZgOllamaClient) {
                Add-Type -AssemblyName System.Net.Http

                $Handler = New-Object System.Net.Http.HttpClientHandler
                $Handler.UseProxy = $false
                $Handler.AllowAutoRedirect = $false

                $script:ZgOllamaClient = New-Object `
                    System.Net.Http.HttpClient -ArgumentList $Handler

                $script:ZgOllamaClient.Timeout = `
                    [TimeSpan]::FromSeconds(3)
            }

            $script:ZgOllamaTask = `
                $script:ZgOllamaClient.GetStringAsync(
                    'http://127.0.0.1:11434/api/version'
                )
        }
    }
    catch {
        $script:ZgOllamaState = 'FAILED'
        $script:ZgOllamaTask = $null
    }

    return $script:ZgOllamaState
}

# ZGMINI_COMPONENT_HEALTH_V4
$script:ZgRateSamples=@{}
$script:ZgRunnerLogCache=@{}
function Get-ZgRateTrend($Name,$Remaining,$Reset,$At) {
    if ($null -eq $At) { return $null }
    $At=[datetime]$At
    $Old=$script:ZgRateSamples[$Name]
    if (!$Old -or $Old.Reset -ne $Reset -or $Remaining -gt $Old.Remaining) {
        $script:ZgRateSamples[$Name]=@{Reset=$Reset;Remaining=$Remaining;At=$At;Rate=$null}
        return $null
    }
    $Minutes=($At-$Old.At).TotalMinutes
    if ($Minutes -gt 0) {
        $Rate=if ($Remaining -eq 0 -or $Old.Remaining -eq 0) { $null } else { ($Old.Remaining-$Remaining)/$Minutes }
        $script:ZgRateSamples[$Name]=@{Reset=$Reset;Remaining=$Remaining;At=$At;Rate=$Rate}
        return $Rate
    }
    if ($Remaining -eq 0) { return $null }
    return $Old.Rate
}
function Get-ZgRunnerLogState($Lines,[string]$State='UNKNOWN') {
    foreach ($Line in $Lines) {
        if ($Line -match '(?i)session deleted|runner connect error|connection.*fail|session.*fail|HTTP Status: (Conflict|Unauthorized|Forbidden)|reconnecting') { $State='ERROR' }
        elseif ($Line -match '(?i)listening for jobs|runner reconnected') { $State='CONNECTED_RECORDED' }
    }
    return $State
}
# Scan in file order without retaining the full log or losing older decisive records.
# A stable file observation is not evidence of a live connection.
function Get-ZgRunnerLogFileState([string]$Path,[datetime]$ListenerStartUtc) {
    $Stream=$null; $Reader=$null
    try {
        $Before=Get-Item -LiteralPath $Path -ErrorAction Stop
        if ($Before.PSIsContainer -or $Before.Length -gt 33554432 -or
            ($Before.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
            $Before.LastWriteTimeUtc -lt $ListenerStartUtc) { return 'UNKNOWN' }
        for ($Parent=$Before.Directory; $null -ne $Parent; $Parent=$Parent.Parent) {
            if ($Parent.Attributes -band [IO.FileAttributes]::ReparsePoint) { return 'UNKNOWN' }
        }
        $M=[regex]::Match($Before.Name,'^Runner_(\d{8}-\d{6})-utc\.log
    foreach ($Dir in $Inventory.Registered) {
        $Seat=Split-Path -Leaf $Dir
        $Exe=Join-Path $Dir 'bin\Runner.Listener.exe'
        $Live=@($Snapshot.ComponentPresence.RunnerIdentity | Where-Object { $_.Path -eq $Exe })
        if ($Live.Count -ne 1) {
            New-ZgHealthRow "Runner $Seat" '실행 식별 불가' 'WARNING' "일치 $($Live.Count)개"
            continue
        }
        try {
            $Key="$Exe/$($Live[0].Started)"
            $Cached=$script:ZgRunnerLogCache[$Key]
            if (!$Cached -or ((Get-Date)-$Cached.At).TotalSeconds -ge 60) {
                $Log=Get-ChildItem -LiteralPath (Join-Path $Dir '_diag') -Filter 'Runner_*.log' -File -ErrorAction Stop | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
                $State='UNKNOWN'
                if ($Log -and $Log.Length -le 33554432 -and $Log.LastWriteTimeUtc -ge ([datetime]$Live[0].Started).ToUniversalTime()) {
                    # Require log filename timestamp to belong to current listener lifetime.
                    $M=[regex]::Match($Log.Name,'^Runner_(\d{8}-\d{6})-utc\.log$')
                    if ($M.Success) {
                        $LogStart=[datetime]::ParseExact($M.Groups[1].Value,'yyyyMMdd-HHmmss',[Globalization.CultureInfo]::InvariantCulture,[Globalization.DateTimeStyles]::AssumeUniversal).ToUniversalTime()
                        if ($LogStart -ge ([datetime]$Live[0].Started).ToUniversalTime().AddSeconds(-10)) {
                            $State=Get-ZgRunnerLogFileState $Log.FullName ([datetime]$Live[0].Started).ToUniversalTime()
                        }
                    }
                }
                if ($script:ZgRunnerLogCache.Count -gt 32) { $script:ZgRunnerLogCache.Clear() }
                $Cached=@{At=Get-Date;State=$State}
                $script:ZgRunnerLogCache[$Key]=$Cached
            }
            switch ($Cached.State) {
                'ERROR' { New-ZgHealthRow "Runner $Seat" '마지막 연결 오류' 'WARNING' '현재 연결 미확정' }
                'CONNECTED_RECORDED' { New-ZgHealthRow "Runner $Seat" '접수 연결 기록 있음' 'OBSERVED' '현재 연결 미확정' }
                default { New-ZgHealthRow "Runner $Seat" '연결 근거 부족' 'WARNING' }
            }
        } catch { New-ZgHealthRow "Runner $Seat" '로그 확인 불가' 'WARNING' }
    }
}
# END_ZGMINI_COMPONENT_HEALTH_V4

function Get-ZgV3Rows($Snapshot) {

    # Detect the existing recovery marker without changing it.

    $RecoveryMarker = Join-Path $Root `
        'automation\pc-maintenance\leases\controller-install\RECOVERY_REQUIRED.json'

    if (Test-Path -LiteralPath $RecoveryMarker -PathType Leaf) {
        New-ZgHealthRow `
            '설치 복구' '복구 필요' 'FAULT' `
            '' 'RECOVERY_REQUIRED'
    }
    elseif ($Snapshot.InstallLeasePresent) {
        New-ZgHealthRow `
            '설치 잠금' '잠금 존재' 'WARNING'
    }
    else {
        New-ZgHealthRow `
            '설치 잠금' '잠금 없음' 'OK'
    }

    try {
        $Inventory = Get-ZgV3Inventory

        New-ZgHealthRow `
            '조회기' "$($Inventory.Readers)개 모듈 발견" `
            'WARNING' '실행 검증 미확보'

        New-ZgHealthRow `
            '검증 관련 모듈' "$($Inventory.Verifiers)개 발견" `
            'WARNING' '실행 검증 미확보'

        Get-ZgRunnerEvidenceRows $Snapshot $Inventory
        $Expected = @($Inventory.Registered).Count
        $Matched = 0

        foreach ($Dir in $Inventory.Registered) {
            $RunnerExe = Join-Path $Dir 'bin\Runner.Listener.exe'

            if (@(
                $Snapshot.ComponentPresence.RunnerPaths |
                Where-Object { $_ -eq $RunnerExe }
            ).Count -gt 0) {
                $Matched++
            }
        }

        if ($Expected -eq 0) {
            New-ZgHealthRow `
                'Controller Runner' '등록 미확인' 'WARNING'
        }
        elseif ($Matched -lt $Expected) {
            New-ZgHealthRow `
                'Controller Runner' "$Matched/$Expected 관찰" `
                'WARNING' '누락 또는 조회 불가'
        }
        else {
            New-ZgHealthRow `
                'Controller Runner' "$Matched/$Expected 관찰" `
                'OBSERVED' '연결 미검증'
        }

        if ($Inventory.ClineModules -eq 2) {
            New-ZgHealthRow `
                'Cline 통신 모듈' '2/2 설치 관찰' 'OBSERVED'
        }
        else {
            New-ZgHealthRow `
                'Cline 통신 모듈' `
                "$($Inventory.ClineModules)/2 발견" 'WARNING'
        }
    }
    catch {
        New-ZgHealthRow `
            '모듈 인벤토리' '조회 실패' 'WARNING'
    }

    foreach ($Component in @(
        @{Name='Standby';Pattern='^standby\.mjs$'},
        @{Name='AI Router';Pattern='^zg-ai-router\.mjs$'},
        @{Name='MCP';Pattern='^zg-mcp\.mjs$'}
    )) {
        $Count = @(
            $Snapshot.Tasks | Where-Object {
                $_.Stage -match $Component.Pattern
            }
        ).Count

        if ($Count -gt 0) {
            New-ZgHealthRow `
                $Component.Name "$Count 개 관찰" 'OBSERVED'
        }
        else {
            New-ZgHealthRow `
                $Component.Name '실행 미확인' 'WARNING'
        }
    }

    switch (Get-ZgOllamaHealth) {
        'OK' {
            New-ZgHealthRow `
                'Ollama API' '정상 응답' 'OK'
        }
        'FAILED' {
            New-ZgHealthRow `
                'Ollama API' '응답 확인 실패' 'WARNING'
        }
        default {
            New-ZgHealthRow `
                'Ollama API' '확인 중' 'WARNING'
        }
    }
}

# END_ZGMINI_COMPONENT_HEALTH_V3

# ZGMINI_COMPONENT_HEALTH_V5
function Get-ZgV8BaseRows($Snapshot) {
    foreach ($Service in $Snapshot.Services) {
        $H = Get-ZgComponentHealth $Service
        $Detail = if ($null -ne $H.AgeSeconds) { "$($H.AgeSeconds)초 전" } else { '기록 없음' }
        if ($H.Status -eq '일시정지' -and $Snapshot.InstallLeasePresent) { $Detail += ' | 설치 잠금' }
        $Code = if ($H.Category -in @('FAULT','WARNING','HISTORICAL')) { $H.Code } else { '' }
        New-ZgHealthRow $H.Name $H.Status $H.Category $Detail $Code $H.AgeSeconds
    }
    $Extra = @(Get-ZgV3Rows $Snapshot)
    $Seats = @($Extra | Where-Object { $_.Name -match '^Runner \d+$' })
    $ControllerRunner = $Extra | Where-Object { $_.Name -eq 'Controller Runner' } | Select-Object -First 1
    if ($Seats.Count -gt 0) {
        $Good = @($Seats | Where-Object { $_.Category -eq 'OBSERVED' }).Count
        $Bad = @($Seats | Where-Object { $_.Status -eq '마지막 연결 오류' })
        $Uncertain = @($Seats | Where-Object { $_.Category -eq 'WARNING' -and $_.Status -ne '마지막 연결 오류' })
        $Detail = "연결 기록 $Good/$($Seats.Count) | 현재 미확정"
        $Code = ''
        if ($Bad.Count) { $Code = '마지막 연결 오류: ' + (($Bad | ForEach-Object { $_.Name -replace '^Runner ','' }) -join ',') }
        if ($Uncertain.Count) {
            if ($Code) { $Code += ' | ' }
            $Code += '근거 부족: ' + (($Uncertain | ForEach-Object { $_.Name -replace '^Runner ','' }) -join ',')
        }
        $Category = if ($Bad.Count -or $Uncertain.Count -or $ControllerRunner.Category -eq 'WARNING') { 'WARNING' } else { 'OBSERVED' }
        $Label = if ($ControllerRunner) { $ControllerRunner.Status } else { '가동 수 미확인' }
        New-ZgHealthRow 'Controller Runner' $Label $Category $Detail $Code
    } elseif ($ControllerRunner) { $ControllerRunner }
    else { New-ZgHealthRow 'Controller Runner' '등록/연결 미확인' 'WARNING' }
    foreach ($R in $Extra) {
        if ($R.Name -match '^Runner \d+$' -or $R.Name -in @('Controller Runner','Cline 통신 모듈','Ollama API')) { continue }
        $R
    }
    $P = $Snapshot.ComponentPresence
    if ($null -ne $P) {
        New-ZgHealthRow 'Runner 실행기' $(if ($P.RunnerWorker -gt 0) { "$($P.RunnerWorker)개 관찰" } else { '실행 없음' }) $(if ($P.RunnerWorker -gt 0) { 'RUNNING' } else { 'WAIT' })
        $ClineModules = $Extra | Where-Object { $_.Name -eq 'Cline 통신 모듈' } | Select-Object -First 1
        $ClineDetail = if ($ClineModules) { $ClineModules.Status + ' | 통신 미검증' } else { '통신 근거 없음' }
        $ClineStatus = if ($P.Cline -gt 0) { "$($P.Cline)개 관찰" } else { '실행 없음' }
        $ClineCategory = if (!$ClineModules -or $ClineModules.Category -eq 'WARNING') { 'WARNING' } else { 'OBSERVED' }
        New-ZgHealthRow 'Cline' $ClineStatus $ClineCategory $ClineDetail
        $O = $Extra | Where-Object { $_.Name -eq 'Ollama API' } | Select-Object -First 1
        if ($O) { New-ZgHealthRow 'Ollama' $O.Status $O.Category "서버 프로세스 $($P.Ollama)개" $O.Code }
        else { New-ZgHealthRow 'Ollama' '응답 미확인' 'WARNING' }
        New-ZgHealthRow '전체 Runner 접수' "$($P.RunnerListener)개 관찰" 'OBSERVED' '전체 연결 미확정'
    } else { New-ZgHealthRow '프로세스' '수집 결과 없음' 'WARNING' }
    New-ZgHealthRow 'PC Monitor' '정상 실행' 'OK'
}
# ZGMINI_COMPONENT_HEALTH_V8
$script:ZgV8RouterTask=$null
$script:ZgV8RouterClient=$null
$script:ZgV8RouterAttempt=[datetime]::MinValue
$script:ZgV8RouterResult='INITIALIZING'
$script:ZgV8RouterCompleted=$null
$script:ZgV8ReceiptCache=$null
$script:ZgV8ReceiptAt=[datetime]::MinValue

function Get-ZgV8StatusRow(
    $Name,
    $Record,
    [int]$Limit,
    [bool]$EventOnly=$false,
    [datetime]$Now=[datetime]::UtcNow
) {
    if (!(Get-Variable ZgV10TransientHealth -Scope Script -ErrorAction SilentlyContinue)) {
        $script:ZgV10TransientHealth = @{}
    }

    $History = $script:ZgV10TransientHealth

    if (!$Record) {
        $History.Remove($Name)
        return (New-ZgHealthRow $Name '기록 미확인' 'WARNING')
    }

    $V=$Record.Value
    $State=[string]$V.status

    if (!$State) {
        $State=[string]$V.state
    }

    $State=$State.ToUpperInvariant()
    $Code=Get-MonitorText $V.code 90
    $Age=[math]::Round(($Now-$Record.Modified).TotalSeconds)
    $Detail="기록 ${Age}초 전"

    if ($Age -lt 0) {
        $History.Remove($Name)
        return (New-ZgHealthRow $Name '기록 시각 이상' 'WARNING' $Detail $Code)
    }

    $Failure=(
        $State -in @('BLOCKED','FAILED','FAIL','ERROR','RECOVERY_REQUIRED') -or
        $Code -match '(^|_)(FAILED|FAILURE|ERROR|TIMEOUT)($|_)'
    )

    $Transition=(
        $Name -eq '독립 CAS' -and
        $Code -eq 'CONTROLLER_TRANSITION_ACTIVE'
    )

    $Inventory=(
        $Name -eq '설치 복구 실행기' -and
        $Code -eq 'INSTALLED_RECOVERY_ISSUE_INVENTORY_INVALID'
    )

    if (
        $State -eq 'BLOCKED' -and
        ($Transition -or $Inventory) -and
        !$EventOnly -and
        $Age -le $Limit
    ) {
        $Stamp=[datetimeoffset]::MinValue

        $AtProperty=$V.PSObject.Properties['at']

        if (
            !$AtProperty -or
            ![datetimeoffset]::TryParse(
                [string]$AtProperty.Value,
                [Globalization.CultureInfo]::InvariantCulture,
                [Globalization.DateTimeStyles]::AssumeUniversal,
                [ref]$Stamp
            )
        ) {
            $History.Remove($Name)
            return (New-ZgHealthRow $Name '발생 시각 미확인' 'WARNING' $Detail $Code)
        }

        $At=$Stamp.UtcDateTime
        $ProducerAge=($Now-$At).TotalSeconds

        if ($ProducerAge -lt -5 -or $ProducerAge -gt $Limit) {
            $History.Remove($Name)
            return (New-ZgHealthRow $Name '보고 시각 검증 필요' 'WARNING' $Detail $Code)
        }

        $Signature="$State|$Code"
        $Previous=$History[$Name]

        if (
            !$Previous -or
            $Previous.Signature -ne $Signature -or
            ($At-$Previous.Last).TotalSeconds -gt $Limit
        ) {
            $Previous=@{
                Signature=$Signature
                First=$At
                Last=$At
                Count=1
            }
        }
        elseif ($At -lt $Previous.Last) {
            return (New-ZgHealthRow $Name '기록 순서 이상' 'WARNING' $Detail $Code)
        }
        elseif ($At -gt $Previous.Last) {
            $Previous.Count++
            $Previous.Last=$At
        }

        $History[$Name]=$Previous

        $Duration=[math]::Max(
            0,
            ($Previous.Last-$Previous.First).TotalSeconds
        )

        $Detail+=" | 연속 $($Previous.Count)회"

        if ($Transition) {
            if ($Duration -ge 240) {
                return (New-ZgHealthRow $Name '전환 차단 장기화' 'WARNING' $Detail $Code)
            }

            return (New-ZgHealthRow $Name '전환 차단 관찰' 'OBSERVED' $Detail $Code)
        }

        if ($Previous.Count -ge 3 -and $Duration -ge 120) {
            return (New-ZgHealthRow $Name '목록 검증 실패 지속' 'FAULT' $Detail $Code)
        }

        if ($Previous.Count -ge 2) {
            return (New-ZgHealthRow $Name '목록 검증 재관측' 'WARNING' $Detail $Code)
        }

        return (New-ZgHealthRow $Name '일시적 목록 검증 실패' 'OBSERVED' $Detail $Code)
    }

    $History.Remove($Name)

    if ($Failure) {
        if ($Age -gt $Limit -or $EventOnly) {
            return (New-ZgHealthRow $Name '마지막 차단·실패' 'HISTORICAL' $Detail $Code)
        }

        return (New-ZgHealthRow $Name '차단·실패 보고' 'FAULT' $Detail $Code)
    }

    if ($EventOnly) {
        return (New-ZgHealthRow $Name "최근 기록 $State" 'OBSERVED' $Detail $Code)
    }

    if ($Age -gt $Limit) {
        return (New-ZgHealthRow $Name '기록 지연' 'WARNING' $Detail $Code)
    }

    if ($State -in @('OFF','DISABLED')) {
        return (New-ZgHealthRow $Name 'OFF' 'OFF' $Detail $Code)
    }

    if ($State -in @('IDLE','READY','WAITING','QUEUED','NOOP')) {
        return (New-ZgHealthRow $Name '대기 보고' 'WAIT' $Detail $Code)
    }

    if ($State -in @('RUNNING','PROCESSING')) {
        return (New-ZgHealthRow $Name '실행 보고' 'RUNNING' $Detail $Code)
    }

    if ($State -eq 'PROCESSED') {
        return (New-ZgHealthRow $Name '배치 처리 보고' 'OBSERVED' $Detail $Code)
    }

    if ($State -in @('LISTENING','HEALTHY','OK')) {
        return (New-ZgHealthRow $Name '정상 보고' 'OK' $Detail $Code)
    }

    return (New-ZgHealthRow $Name '상태 미확정' 'WARNING' $Detail $Code)
}

function Get-ZgV8Standby($Record,$Tasks) {
    if (!$Record) { return (New-ZgHealthRow 'Standby' '준비 상태 미확인' 'WARNING') }
    $V=$Record.Value
    $Age=([datetime]::UtcNow-$Record.Modified).TotalSeconds
    if ($Age -lt 0 -or $Age -gt 60) { return (New-ZgHealthRow 'Standby' '준비 기록 지연' 'WARNING') }
    $Ready=0; $Seen=@{}
    foreach ($Seat in @(@($V.standbyPid,$V.standbyRole),@($V.secondStandbyPid,$V.secondStandbyRole))) {
        $Id=0
        if (![int]::TryParse([string]$Seat[0],[ref]$Id) -or $Id -le 0 -or $Seen.ContainsKey($Id)) { continue }
        $Seen[$Id]=$true
        if ($Seat[1] -eq 'READY' -and @($Tasks | Where-Object { $_.PID -eq $Id -and $_.Role -eq '대기 프로세스' }).Count -eq 1) { $Ready++ }
    }
    if ($Ready -eq 2 -and $V.standbyReadyCount -eq 2) { return (New-ZgHealthRow 'Standby' '2/2 READY 보고' 'OK' 'PID 대조 완료') }
    return (New-ZgHealthRow 'Standby' "$Ready/2 READY 확인" 'WARNING' '기록과 프로세스 대조')
}

function Get-ZgV8RouterHealth {
    $Now=[datetime]::UtcNow
    try {
        if ($null -ne $script:ZgV8RouterTask -and $script:ZgV8RouterTask.IsCompleted) {
            try {
                $Response=$script:ZgV8RouterTask.GetAwaiter().GetResult()
                try { $script:ZgV8RouterResult=if ($Response.IsSuccessStatusCode) {'OK'} else {'FAILED'} }
                finally { $Response.Dispose() }
            } catch { $script:ZgV8RouterResult='FAILED' }
            finally { $script:ZgV8RouterTask=$null; $script:ZgV8RouterCompleted=$Now }
        }
        if ($null -eq $script:ZgV8RouterTask -and ($Now-$script:ZgV8RouterAttempt).TotalSeconds -ge 60) {
            $script:ZgV8RouterAttempt=$Now
            if (!$script:ZgV8RouterClient) {
                Add-Type -AssemblyName System.Net.Http
                $Handler=New-Object System.Net.Http.HttpClientHandler
                $Handler.UseProxy=$false; $Handler.AllowAutoRedirect=$false
                $script:ZgV8RouterClient=New-Object System.Net.Http.HttpClient -ArgumentList $Handler
                $script:ZgV8RouterClient.Timeout=[TimeSpan]::FromSeconds(3)
            }
            $script:ZgV8RouterTask=$script:ZgV8RouterClient.GetAsync('http://127.0.0.1:4141/health',[System.Net.Http.HttpCompletionOption]::ResponseHeadersRead)
        }
    } catch { $script:ZgV8RouterResult='FAILED'; $script:ZgV8RouterCompleted=$Now; $script:ZgV8RouterTask=$null }
    if ($null -eq $script:ZgV8RouterCompleted -or ($Now-$script:ZgV8RouterCompleted).TotalSeconds -gt 90) { return (New-ZgHealthRow 'AI Router' '응답 확인 중·지연' 'WARNING') }
    if ($script:ZgV8RouterResult -eq 'OK') { return (New-ZgHealthRow 'AI Router' 'Health HTTP 응답' 'OK' '하위 모델 동작 미검증') }
    return (New-ZgHealthRow 'AI Router' 'Health 응답 실패' 'WARNING' '' 'LOCAL_HEALTH_CHECK_FAILED')
}

# ZGMINI_COMPONENT_HEALTH_V9
function Get-ZgV8ReceiptIndex {
    $Now=[datetime]::UtcNow
    if (($Now-$script:ZgV8ReceiptAt).TotalSeconds -lt 120) { return $script:ZgV8ReceiptCache }
    $script:ZgV8ReceiptAt=$Now; $script:ZgV8ReceiptCache=@()
    try {
        $Dir=Join-Path $Root 'automation\pc-watchdog\independent-cas-receipts'
        $Files=@(Get-ChildItem -LiteralPath $Dir -File -Filter 'independent-job-*.json' -ErrorAction Stop | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 200)
        $script:ZgV8ReceiptCache=@(foreach ($File in $Files) {
            if ($File.Length -gt 524288) { continue }
            try {
                $R=Read-MonitorRecord $File.FullName
                if ($R -and $R.Value.issueNumber -gt 0 -and $R.Value.code) { $R }
            } catch { continue }
        })
    } catch { $script:ZgV8ReceiptCache=@() }
    return $script:ZgV8ReceiptCache
}
function Get-ZgV9Latest($Receipts,[string]$Pattern) {
    $MatchesFound=@(foreach ($R in $Receipts) {
        if ([string]$R.Value.code -notmatch $Pattern) { continue }
        try {
            if (!$R.Value.at) { continue }
            $At=([DateTimeOffset]$R.Value.at).UtcDateTime
            if ($At -gt [datetime]::UtcNow.AddSeconds(5)) { continue }
            [pscustomobject]@{At=$At;Value=$R.Value}
        } catch { continue }
    })
    $MatchesFound | Sort-Object @{Expression='At';Descending=$true},@{Expression={if ($_.Value.status -in @('PASS','SUCCEEDED')) {0} else {1}};Descending=$true} | Select-Object -First 1
}

# #6737: registered operation ledger observations, not file-level validation.
# No HTTP, new processes, ledger writes, inference, or changes to execution admission.
$script:ZgLedgerScan=$null
$script:ZgLedgerFailure=''
function Convert-ZgLedgerEvidence($Ledger,[string]$FileName,$Registered,[datetime]$Now) {
    $R=$Ledger.report
    if (!$R -or $R.schema -cne 'ZGMINI_PC_RESULT_V1' -or
        $Ledger.payloadSha -cnotmatch '^[a-f0-9]{64}$' -or
        $R.requestId -cnotmatch '^[a-z0-9][a-z0-9-]{7,79}$' -or
        $FileName -cne ($R.requestId+'.json') -or
        $R.jobId -cnotmatch '^run-[0-9]{1,20}-[0-9]+-seat-[1-6]$' -or
        $R.controlRepository -cne 'ansqhd5774-Choi/zgmini-pc-control' -or
        $R.controlSourceSha -cnotmatch '^[a-f0-9]{40}$' -or
        $R.operation -cnotmatch '^[a-z0-9][a-z0-9-]{0,99}$' -or
        !$Registered.ContainsKey([string]$R.operation) -or
        $R.status -cnotin @('PASS','FAIL','BLOCKED','STATE_UNKNOWN') -or
        $R.code -cnotmatch '^[A-Z0-9_]{1,100}$') { return $null }
    $Stamp=[datetimeoffset]::MinValue
    # Windows PowerShell retains JSON date strings; newer pwsh may parse them.
    if ($R.finishedAt -is [datetimeoffset]) { $Stamp=$R.finishedAt }
    elseif ($R.finishedAt -is [datetime]) {
        if ($R.finishedAt.Kind -eq [DateTimeKind]::Unspecified) { return $null }
        $Stamp=[datetimeoffset]$R.finishedAt
    } elseif ($R.finishedAt -is [string] -and $R.finishedAt -cmatch '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,7})?(Z|[+-]\d{2}:\d{2})$') {
        if (![datetimeoffset]::TryParse([string]$R.finishedAt,[ref]$Stamp)) { return $null }
    } else { return $null }
    if ($Stamp.UtcDateTime -gt $Now.AddSeconds(5)) { return $null }
    $Actual=if ($R.actualExecutionSha -cmatch '^[a-f0-9]{40}$') {[string]$R.actualExecutionSha} else {''}
    $ClineProof=$false
    if ($R.operation -ceq 'cline-fixed-communication' -and $R.status -ceq 'PASS' -and
        $R.code -ceq 'CLINE_FIXED_COMMUNICATION_VERIFIED' -and
        $Actual -ceq $R.controlSourceSha -and $R.result.status -ceq 'PASS' -and
        $R.result.code -ceq $R.code -and $R.result.clineMessageSent -is [bool] -and
        $R.result.clineMessageSent -eq $true -and
        ($R.result.modelInferenceCalls -is [int] -or $R.result.modelInferenceCalls -is [long]) -and $R.result.modelInferenceCalls -eq 1 -and
        ($R.result.exitCode -is [int] -or $R.result.exitCode -is [long]) -and $R.result.exitCode -eq 0 -and
        ($R.result.toolCalls -is [int] -or $R.result.toolCalls -is [long]) -and $R.result.toolCalls -eq 0 -and
        ($R.operationalWrites -is [int] -or $R.operationalWrites -is [long]) -and $R.operationalWrites -eq 0 -and
        ($R.providerCalls -is [int] -or $R.providerCalls -is [long]) -and $R.providerCalls -eq 0 -and
        ($R.d1Writes -is [int] -or $R.d1Writes -is [long]) -and $R.d1Writes -eq 0) { $ClineProof=$true }
    [pscustomobject]@{Operation=[string]$R.operation;Status=[string]$R.status;Code=[string]$R.code;
        At=$Stamp.UtcDateTime;ControlSha=[string]$R.controlSourceSha;ActualSha=$Actual;
        ClineProof=$ClineProof}
}
function Select-ZgLedgerLatest($Old,$New) {
    if (!$Old -or $New.At -gt $Old.At) { return $New }
    if ($New.At -eq $Old.At) {
        # Equal timestamps cannot make a non-success disappear behind PASS.
        if ($Old.Status -eq 'PASS' -and $New.Status -ne 'PASS') { return $New }
        if ($Old.Status -eq 'PASS' -and $New.Status -eq 'PASS' -and $Old.ClineProof -and !$New.ClineProof) { return $New }
    }
    return $Old
}
function New-ZgLedgerAggregate($Registered,[string]$ControllerSha) {
    [pscustomobject]@{Registered=$Registered;ControllerSha=$ControllerSha;Operations=@{};Valid=0}
}
function Add-ZgLedgerEvidence($Aggregate,$Evidence) {
    if (!$Evidence) { return }
    $Aggregate.Valid++
    $Key=$Evidence.Operation
    if (!$Aggregate.Operations.ContainsKey($Key)) {
        $Aggregate.Operations[$Key]=[pscustomobject]@{Latest=$null;Current=$null;Pass=$null;ClinePass=$null}
    }
    $Item=$Aggregate.Operations[$Key]
    $Item.Latest=Select-ZgLedgerLatest $Item.Latest $Evidence
    if ($Evidence.ControlSha -ceq $Aggregate.ControllerSha) {
        $Item.Current=Select-ZgLedgerLatest $Item.Current $Evidence
    }
    if ($Evidence.Status -ceq 'PASS') {
        $Item.Pass=Select-ZgLedgerLatest $Item.Pass $Evidence
        if ($Evidence.ClineProof) { $Item.ClinePass=Select-ZgLedgerLatest $Item.ClinePass $Evidence }
    }
}
function Get-ZgLedgerCounts($Aggregate) {
    $Rows=@($Aggregate.Operations.Values)
    [pscustomobject]@{
        Total=$Aggregate.Registered.Count;Observed=$Aggregate.Operations.Count
        EverPass=@($Rows | Where-Object {$_.Pass}).Count
        CurrentPass=@($Rows | Where-Object {$_.Current -and $_.Current.Status -eq 'PASS'}).Count
        CurrentNonPass=@($Rows | Where-Object {$_.Current -and $_.Current.Status -ne 'PASS'}).Count
        Valid=$Aggregate.Valid
    }
}
function Test-ZgLedgerDirectory([string]$Path) {
    try {
        $D=Get-Item -LiteralPath $Path -ErrorAction Stop
        for (; $null -ne $D; $D=$D.Parent) {
            # .Parent returns a native DirectoryInfo, not necessarily a
            # provider-decorated Get-Item object with PSIsContainer.
            if ($D -isnot [IO.DirectoryInfo] -or !$D.Exists -or
                !($D.Attributes -band [IO.FileAttributes]::Directory) -or
                ($D.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
        }
        return $true
    } catch { return $false }
}
function Read-ZgLedgerEvidenceFile($File,$Registered,[datetime]$Now) {
    try {
        $Before=Get-Item -LiteralPath $File.FullName -ErrorAction Stop
        if ($Before.PSIsContainer -or $Before.Length -le 0 -or $Before.Length -gt 4194304 -or
            ($Before.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $null }
        $Raw=Get-Content -LiteralPath $Before.FullName -Raw -Encoding UTF8 -ErrorAction Stop
        $After=Get-Item -LiteralPath $Before.FullName -ErrorAction Stop
        if ($After.Length -ne $Before.Length -or $After.LastWriteTimeUtc -ne $Before.LastWriteTimeUtc -or
            ($After.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $null }
        Convert-ZgLedgerEvidence ($Raw | ConvertFrom-Json -ErrorAction Stop) $Before.Name $Registered $Now
    } catch { return $null }
}
function Get-ZgLedgerCoverage {
    $Now=[datetime]::UtcNow
    $Stage='LEDGER_CONTEXT_READ_FAILED'
    $script:ZgLedgerFailure=''
    try {
        $Control=Join-Path $Root 'automation\pc-control'
        $Dir=Join-Path $Control 'ledger'
        $HostRecord=Read-MonitorRecord (Join-Path $Control 'host.json')
        $PolicyRecord=Read-MonitorRecord (Join-Path $Control 'config\operations.json')
        if (!$HostRecord) { $Stage='LEDGER_HOST_UNREADABLE';throw $Stage }
        if (!$PolicyRecord) { $Stage='LEDGER_POLICY_UNREADABLE';throw $Stage }
        if ($HostRecord.Value.controllerSourceSha -cnotmatch '^[a-f0-9]{40}$') {
            $Stage='LEDGER_HOST_SOURCE_UNVERIFIED';throw $Stage
        }
        if (!(Test-ZgLedgerDirectory $Dir)) { $Stage='LEDGER_DIRECTORY_UNSAFE_OR_UNREADABLE';throw $Stage }
        $Stage='LEDGER_REGISTRY_UNVERIFIED'
        $Registered=@{}
        foreach ($P in $PolicyRecord.Value.operations.PSObject.Properties) {
            if ($P.Value.grade -ceq 'A' -and $P.Name -cmatch '^[a-z0-9][a-z0-9-]{0,99}$') { $Registered[$P.Name]=$true }
        }
        if (!$Registered.Count) { throw 'LEDGER_REGISTRY_EMPTY' }
        $Stage='LEDGER_INVENTORY_FAILED'
        $Key=$HostRecord.Key+'|'+$PolicyRecord.Key+'|'+$HostRecord.Value.controllerSourceSha
        $S=$script:ZgLedgerScan
        if (!$S -or $S.Key -cne $Key -or ($S.Complete -and ($Now-$S.CompletedAt).TotalSeconds -ge 120)) {
            $Files=@(Get-ChildItem -LiteralPath $Dir -File -Filter '*.json' -ErrorAction Stop |
                Where-Object {$_.Name -cmatch '^[a-z0-9][a-z0-9-]{7,79}\.json$'} |
                Sort-Object @{Expression='LastWriteTimeUtc';Descending=$true},Name)
            $Total=$Files.Count
            $S=[pscustomobject]@{Key=$Key;Aggregate=(New-ZgLedgerAggregate $Registered $HostRecord.Value.controllerSourceSha);
                Files=@($Files | Select-Object -First 2000);Total=$Total;Index=0;Rejected=0;
                Complete=$false;CompletedAt=$null;Truncated=($Total -gt 2000)}
            $script:ZgLedgerScan=$S
        }
        $Stage='LEDGER_SCAN_FAILED'
        if (!$S.Complete) {
            # Incremental, bounded work per UI refresh; no raw result payload retained.
            $Clock=[Diagnostics.Stopwatch]::StartNew()
            $Batch=0
            while ($S.Index -lt $S.Files.Count -and $Batch -lt 200 -and ($Batch -eq 0 -or $Clock.ElapsedMilliseconds -lt 300)) {
                $E=Read-ZgLedgerEvidenceFile $S.Files[$S.Index] $S.Aggregate.Registered $Now
                if ($E) { Add-ZgLedgerEvidence $S.Aggregate $E } else { $S.Rejected++ }
                $S.Index++;$Batch++
            }
            if ($S.Index -eq $S.Files.Count) {
                $S.Complete=$true;$S.CompletedAt=[datetime]::UtcNow;$S.Files=@()
            }
        }
        return $S
    } catch {
        $script:ZgLedgerFailure=$Stage
        $script:ZgLedgerScan=$null
        return $null
    }
}
function Get-ZgLedgerCoverageRow($Coverage) {
    if (!$Coverage) { return (New-ZgHealthRow 'A급 실행 증거' '원장 조회 미확인' 'WARNING' '' $script:ZgLedgerFailure) }
    $C=Get-ZgLedgerCounts $Coverage.Aggregate
    $Status="현행 PASS $($C.CurrentPass)/$($C.Total) | 과거 포함 PASS $($C.EverPass)/$($C.Total)"
    $Detail="관찰 $($C.Observed)/$($C.Total) | 현행 비성공 $($C.CurrentNonPass) | 원장 $($Coverage.Index)/$($Coverage.Total) | 유효 $($C.Valid) | 제외 $($Coverage.Rejected)"
    if (!$Coverage.Complete -or $Coverage.Truncated) {
        return (New-ZgHealthRow 'A급 실행 증거' ($Status+' | 부분 조사') 'WARNING' $Detail)
    }
    # Execution history is not an availability probe or a file-level proof.
    return (New-ZgHealthRow 'A급 실행 증거' ($Status+' | '+$Detail) 'OBSERVED')
}
function Get-ZgV8ReceiptRow($Row,$Coverage) {
    if ($Row.Category -in @('FAULT','OFF')) { return $Row }
    if ($Row.Name -eq 'MCP') {
        return (New-ZgHealthRow $Row.Name ($Row.Status+' | 세션 미검증') $Row.Category $Row.Detail $Row.Code)
    }
    if ($Row.Name -eq 'Controller Runner') {
        $Label=$Row.Status
        if ($Row.Detail) { $Label+=' | '+$Row.Detail }
        return (New-ZgHealthRow $Row.Name $Label $Row.Category '' $Row.Code)
    }
    if ($Row.Name -in @('조회기','검증 관련 모듈')) {
        # File-name inventory alone is neither successful execution nor a fault.
        if ($Row.Status -notmatch '^[1-9][0-9]*개') { return $Row }
        return (New-ZgHealthRow $Row.Name ($Row.Status+' | 파일별 검증 미판정') 'OBSERVED')
    }
    if ($Row.Name -ne 'Cline') { return $Row }
    if ($Row.Category -eq 'WARNING') { return $Row }
    $Item=if ($Coverage) {$Coverage.Aggregate.Operations['cline-fixed-communication']} else {$null}
    if (!$Item) { return (New-ZgHealthRow 'Cline' $Row.Status 'WARNING' '모델 통신 원장 미확인') }
    $Last=$Item.Latest
    $Current=$Item.Current
    if ($Current -and ($Current.Status -ne 'PASS' -or !$Current.ClineProof)) {
        return (New-ZgHealthRow 'Cline' $Row.Status 'WARNING' '현행 통신 비성공 또는 증거 불충분' $Current.Code)
    }
    if (!$Coverage.Complete -or $Coverage.Truncated) {
        return (New-ZgHealthRow 'Cline' $Row.Status 'WARNING' '통신 기록 부분 조사 중' $Last.Code)
    }
    if ($Last.Status -ne 'PASS' -or !$Last.ClineProof) {
        $Category=if ($Current) {'WARNING'} else {'HISTORICAL'}
        return (New-ZgHealthRow 'Cline' $Row.Status $Category '최신 관측 통신 기록 비성공 또는 증거 불충분' $Last.Code)
    }
    $When=$Last.At.ToLocalTime().ToString('MM-dd HH:mm')
    $Version=if ($Last.ControlSha -ceq $Coverage.Aggregate.ControllerSha) {'현행 버전'} else {'과거 버전·현행 미검증'}
    return (New-ZgHealthRow 'Cline' ($Row.Status+" | 통신 PASS 기록 $When | $Version") 'OBSERVED')
}
# END_ZGMINI_COMPONENT_HEALTH_V9

# #6737: current lane health is separate from the last historical event.
function Get-ZgHandoffPollRow($Current,$Historical,[bool]$CurrentFilePresent=$false,[datetime]$Now=[datetime]::UtcNow) {
    $Name='인수인계'
    if (!$Current -and !$CurrentFilePresent) {
        return (Get-ZgV8StatusRow $Name $Historical 240 $true $Now)
    }
    if (!$Current -or $Current.Value.schema -ne 'ZGMINI_HANDOFF_POLL_STATUS_V1') {
        return (New-ZgHealthRow $Name '현재 조회 기록 미확인' 'WARNING')
    }
    $V=$Current.Value
    $Stamp=[datetimeoffset]::MinValue
    if (![datetimeoffset]::TryParse([string]$V.at,[ref]$Stamp)) {
        return (New-ZgHealthRow $Name '현재 조회 시각 미확인' 'WARNING')
    }
    $Age=($Now-$Stamp.UtcDateTime).TotalSeconds
    $FileAge=($Now-$Current.Modified).TotalSeconds
    if ($Age -lt -5 -or $Age -gt 240 -or $FileAge -lt -5 -or $FileAge -gt 240) {
        return (New-ZgHealthRow $Name '현재 조회 기록 지연' 'WARNING' ('기록 {0}초 전' -f [math]::Round($Age)))
    }
    $Code=Get-MonitorText $V.code 90
    if (!$Code) { return (New-ZgHealthRow $Name '현재 조회 코드 미확인' 'WARNING') }
    $Detail='기록 {0}초 전' -f [math]::Round([math]::Max(0,$Age))
    if ($V.phase) { $Detail+=' | '+(Get-MonitorText $V.phase 40) }
    if ($V.issueNumber -gt 0) { $Detail+=' | #'+$V.issueNumber }
    if ($Historical -and $Historical.Value.code) {
        $Detail+=' | 이전 이벤트: '+(Get-MonitorText $Historical.Value.code 90)
    }
    switch ([string]$V.status) {
        'IDLE' {
            if ($Code -eq 'HANDOFF_NO_REQUEST') { return (New-ZgHealthRow $Name '요청 없음·대기' 'WAIT' $Detail $Code) }
        }
        'WAITING' {
            if ($Code -eq 'HANDOFF_TRANSITION_DEFERRED') { return (New-ZgHealthRow $Name '전환 대기' 'WAIT' $Detail $Code) }
        }
        'RUNNING' { return (New-ZgHealthRow $Name '실행 보고' 'RUNNING' $Detail $Code) }
        'PROCESSED' { return (New-ZgHealthRow $Name '처리 보고' 'OBSERVED' $Detail $Code) }
        'BLOCKED' { return (New-ZgHealthRow $Name '현재 차단·실패' 'FAULT' $Detail $Code) }
        'UNKNOWN' { return (New-ZgHealthRow $Name '현재 결과 미확정' 'WARNING' $Detail $Code) }
    }
    return (New-ZgHealthRow $Name '현재 상태 미확정' 'WARNING' $Detail $Code)
}

function Get-ZgV5Rows($Snapshot) {
    $BaseRows=@(Get-ZgV8BaseRows $Snapshot)
    try {
        $Coverage=Get-ZgLedgerCoverage
        $Watchdog=Read-MonitorRecord (Join-Path $Root 'automation\pc-watchdog\STATUS.json')
        foreach ($Row in $BaseRows) {
            switch ($Row.Name) {
                'Standby' { Get-ZgV8Standby $Watchdog $Snapshot.Tasks }
                'AI Router' { Get-ZgV8RouterHealth }
                default { Get-ZgV8ReceiptRow $Row $Coverage }
            }
        }
        Get-ZgLedgerCoverageRow $Coverage
        foreach ($Entry in @(
            @{Name='설치 복구 실행기';File='INSTALLED_RECOVERY_STATUS.json';Limit=240;Event=$false},
            @{Name='독립 CAS';File='INDEPENDENT_CAS_STATUS.json';Limit=240;Event=$false}
        )) {
            $Record=Read-MonitorRecord (Join-Path $Root ('automation\pc-watchdog\'+$Entry.File))
            Get-ZgV8StatusRow $Entry.Name $Record $Entry.Limit $Entry.Event
        }
        $HandoffPollPath=Join-Path $Root 'automation\pc-watchdog\HANDOFF_POLL_STATUS.json'
        $HandoffPoll=Read-MonitorRecord $HandoffPollPath
        $HandoffHistory=Read-MonitorRecord (Join-Path $Root 'automation\pc-watchdog\HANDOFF_STATUS.json')
        Get-ZgHandoffPollRow $HandoffPoll $HandoffHistory (Test-Path -LiteralPath $HandoffPollPath)
    } catch {
        # Preserve existing rows if an added check fails, with explicit warning.
        $BaseRows
        New-ZgHealthRow 'V8 추가 검사' '조회 실패' 'WARNING'
    }
}
# END_ZGMINI_COMPONENT_HEALTH_V8
function Get-ZgV5Summary($Rows) {
    $Counts = @{}
    foreach ($K in @('OK','RUNNING','WAIT','OFF','FAULT','WARNING','HISTORICAL','OBSERVED')) {
        $Counts[$K] = @($Rows | Where-Object { $_.Category -eq $K }).Count
    }
    return $Counts
}
# ZGMINI_COMPONENT_HEALTH_V6
function Show-ZgComponentHealth($Snapshot) {
    try {
        $Severity = @{FAULT=0;HISTORICAL=1;WARNING=2;OK=3;RUNNING=4;WAIT=5;OFF=6;OBSERVED=7}
        $Rows = @(Get-ZgV5Rows $Snapshot | Group-Object Name | ForEach-Object {
            $_.Group | Sort-Object { $Severity[$_.Category] } | Select-Object -First 1
        })
        $Counts = Get-ZgV5Summary $Rows
        $Schedules = @($Snapshot.ScheduledTasks | Where-Object { $null -ne $_ })
        $ScheduleFailures = @($Schedules | Where-Object {
            $_.State -notin @('Disabled','Running') -and $null -ne $_.LastResult -and $_.LastResult -ne 0
        })
        Write-Host '[자동화 시스템 운영 상태]' -ForegroundColor Cyan
        Write-Host ('장애 {0} | 주의 {1} | 과거 장애 {2} | 예약 결과 확인 {3}' -f $Counts.FAULT,$Counts.WARNING,$Counts.HISTORICAL,$ScheduleFailures.Count) -ForegroundColor $(if ($Counts.FAULT) {'Red'} elseif ($Counts.WARNING -or $Counts.HISTORICAL -or $ScheduleFailures.Count) {'Yellow'} else {'Green'})
        Write-Host ('정상 보고 {0} | 실행 {1} | 대기 {2} | OFF {3} | 관찰 {4}' -f $Counts.OK,$Counts.RUNNING,$Counts.WAIT,$Counts.OFF,$Counts.OBSERVED)
        $Order = @{FAULT=0;HISTORICAL=1;WARNING=2;OK=3;RUNNING=4;WAIT=5;OFF=6;OBSERVED=7}
        foreach ($Row in ($Rows | Sort-Object { $Order[$_.Category] })) {
            $Color = Get-ZgHealthColor $Row.Category
            $Duration = Get-ZgObservationDuration $Row
            $Line = (Format-ZgHealthName $Row.Name) + ': ' + $Row.Status
            if ($Duration) { $Line += ' | ' + $Duration }
            Write-Host $Line -ForegroundColor $Color
            if ($Row.Category -in @('FAULT','WARNING','HISTORICAL') -and ($Row.Detail -or $Row.Code)) {
                if ($Row.Detail) { Write-Host ('  ' + $Row.Detail) -ForegroundColor $Color }
                if ($Row.Code) { Write-Host ('  ' + $Row.Code) -ForegroundColor $Color }
            }
        }
        $Running = @($Schedules | Where-Object State -eq 'Running').Count
        $Ready = @($Schedules | Where-Object State -eq 'Ready').Count
        $Off = @($Schedules | Where-Object State -eq 'Disabled').Count
        $Other = $Schedules.Count - $Running - $Ready - $Off
        Write-Host ('[예약 작업] 전체 {0} | 실행 {1} | 대기 {2} | OFF {3} | 기타 {4}' -f $Schedules.Count,$Running,$Ready,$Off,$Other) -ForegroundColor Cyan
        if (!$Schedules.Count) { Write-Host '  예약 작업 조회 근거 없음' -ForegroundColor Yellow }
        foreach ($Task in $ScheduleFailures) {
            $Last = if ($Task.LastRun) { ([datetime]$Task.LastRun).ToString('MM-dd HH:mm') } else { '미확인' }
            Write-Host ('  {0} | 결과 {1} | {2}' -f ($Task.Name -replace '^ZGMINI-PC-',''),$Task.LastResult,$Last) -ForegroundColor Yellow
        }
        Write-Host '관찰=기능 미검증 | 장애 관측 시간=모니터 시작 이후' -ForegroundColor DarkGray
        Write-Host ''
    } catch { Write-Host ('[운영 상태판 오류] ' + $_.Exception.Message) -ForegroundColor Yellow }
}
# END_ZGMINI_COMPONENT_HEALTH_V6
# END_ZGMINI_COMPONENT_HEALTH_V5

# END_ZGMINI_COMPONENT_HEALTH_V2

# ZGMINI_PROVIDER_HEALTH_6837: independent read-only observation, no provider calls.
function Convert-ZgProviderTime($Value) {
    try {
        if ($Value -is [int] -or $Value -is [long]) {
            if ($Value -le 0) { return $null }
            return [DateTimeOffset]::FromUnixTimeMilliseconds([long]$Value)
        }
        if ($Value -is [string] -and $Value -match '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$') {
            return [DateTimeOffset]::Parse($Value,[Globalization.CultureInfo]::InvariantCulture)
        }
    } catch {}
    return $null
}
function Convert-ZgFunctionalSummary($Value,[DateTimeOffset]$Now=[DateTimeOffset]::UtcNow) {
    if ($null -eq $Value -or $Value.version -ne 1 -or $Value.source -cne 'PC_FUNCTIONAL_PROVIDER_V1' -or $Value.inventoryComplete -isnot [bool] -or !$Value.inventoryComplete) { return $null }
    $at=Convert-ZgProviderTime $Value.observedAt
    if ($null -eq $at -or $at -gt $Now -or ($Now-$at).TotalSeconds -gt 7200) { return $null }
    foreach ($line in @($Value.api,$Value.http)) {
        if ($null -eq $line) { return $null }
        foreach ($key in @('normal','failed','partial','unknown','total')) {
            $n=$line.$key
            if (($n -isnot [int] -and $n -isnot [long]) -or $n -lt 0 -or $n -gt 128) { return $null }
        }
        if ($line.total -le 0 -or ($line.normal+$line.failed+$line.partial+$line.unknown) -ne $line.total) { return $null }
    }
    return [pscustomobject]@{At=$at;Api=$Value.api;Http=$Value.http}
}
function Convert-ZgTransportAlerts($Value,[DateTimeOffset]$Now=[DateTimeOffset]::UtcNow) {
    $unavailable=[pscustomobject]@{Status='UNAVAILABLE';Active=@();Recovered=@()}
    if ($null -eq $Value -or $Value.communicationVersion -ne 1 -or $null -eq $Value.active -or $null -eq $Value.communicationSeen) { return $unavailable }
    $active=@();$recovered=@();$invalid=$false
    foreach ($p in $Value.active.PSObject.Properties) {
        if ($p.Name -cnotmatch '^([a-z0-9-]+(?:\.[a-z0-9-]+)+):([a-f0-9]{32})$') { $invalid=$true;continue }
        $hostName=$Matches[1];$route=$Matches[2];$v=$p.Value
        $seen=$Value.communicationSeen.PSObject.Properties[$p.Name]
        $first=Convert-ZgProviderTime $v.since;$last=Convert-ZgProviderTime $v.lastSeen
        if ($null -eq $first -or $null -eq $last -or $first -gt $last -or $last -gt $Now -or $v.label -cne $hostName -or !$seen -or $seen.Value.outcome -cne 'FAILED' -or $seen.Value.at -ne $v.lastSeen) { $invalid=$true;continue }
        $code=if ($v.detail -is [string] -and $v.detail -cmatch '^(?:[45]\d\d|NETWORK_ERROR|TIMEOUT)(?:, (?:[45]\d\d|NETWORK_ERROR|TIMEOUT))*$') {$v.detail} else {'CODE_UNVERIFIED'}
        $active+=[pscustomobject]@{HostName=$hostName;Route=$route;Code=$code;First=$first;Last=$last;Seconds=[long][Math]::Floor(($Now-$first).TotalSeconds)}
    }
    $starts=@{}
    foreach ($e in @($Value.events | Select-Object -Last 200)) {
        if ($e.status -cnotin @('COMMUNICATION_FAILED','COMMUNICATION_RECOVERED') -or $e.key -isnot [string] -or $e.key -cnotmatch '^([a-z0-9-]+(?:\.[a-z0-9-]+)+):([a-f0-9]{32})$') {continue}
        $hostName=$Matches[1];$route=$Matches[2];$at=Convert-ZgProviderTime $e.at
        if ($null -eq $at -or $at -gt $Now) {continue}
        if ($e.status -ceq 'COMMUNICATION_FAILED') {$starts[$e.key]=$at;continue}
        $first=$starts[$e.key];$seconds=$null
        if ($null -ne $first -and $first -le $at) {$seconds=[long][Math]::Floor(($at-$first).TotalSeconds)} else {$first=$null}
        $recovered+=[pscustomobject]@{HostName=$hostName;Route=$route;Code='CODE_UNVERIFIED';First=$first;Last=$at;Seconds=$seconds}
        $starts.Remove($e.key)
    }
    return [pscustomobject]@{Status=$(if($invalid){'PARTIAL'}else{'OBSERVED'});Active=$active;Recovered=@($recovered | Sort-Object Last -Descending | Select-Object -First 5)}
}
function Get-ZgTransportAlerts {
    try {
        $file=Join-Path $Root 'data\pc-writer\data-alert-state.json'
        $item=Get-Item -LiteralPath $file -ErrorAction Stop
        if ($item.PSIsContainer -or $item.Length -gt 8MB -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or !(Test-ZgLedgerDirectory $item.Directory.FullName)) { throw 'UNSAFE_STATE' }
        $length=$item.Length;$ticks=$item.LastWriteTimeUtc.Ticks
        $value=Get-Content -LiteralPath $file -Raw -Encoding UTF8 -ErrorAction Stop | ConvertFrom-Json -ErrorAction Stop
        $after=Get-Item -LiteralPath $file -ErrorAction Stop
        if ($after.Length -ne $length -or $after.LastWriteTimeUtc.Ticks -ne $ticks) {throw 'STATE_CHANGED'}
        return Convert-ZgTransportAlerts $value
    } catch {return Convert-ZgTransportAlerts $null}
}
function Get-ZgProviderPublicState {
    $now=[DateTimeOffset]::UtcNow
    if (!$script:ZgProviderQuery) {
        $script:ZgProviderQuery=@{Client=$null;Task=$null;Data=$null;Attempt=[DateTimeOffset]::MinValue;Status='INITIALIZING';Started=$null}
    }
    $s=$script:ZgProviderQuery
    try {
        if ($s.Task -and $s.Task.IsCompleted) {
            try {
                $raw=$s.Task.GetAwaiter().GetResult()
                if ($raw.Length -gt 65536) {throw 'RESPONSE_TOO_LARGE'}
                $summary=Convert-ZgFunctionalSummary (($raw | ConvertFrom-Json -ErrorAction Stop).functional) $now
                if (!$summary) {throw 'FUNCTIONAL_RESPONSE_UNVERIFIED'}
                $s.Data=$summary;$s.Status='OK'
            } catch {$s.Status='MONITOR_QUERY_FAILED';$s.Data=$null}
            finally {$s.Task=$null}
        }
        if (!$s.Task -and ($now-$s.Attempt).TotalSeconds -ge 60) {
            $s.Attempt=$now
            if (!$s.Client) {
                Add-Type -AssemblyName System.Net.Http -ErrorAction Stop
                $handler=New-Object System.Net.Http.HttpClientHandler
                $handler.AllowAutoRedirect=$false
                $s.Client=[System.Net.Http.HttpClient]::new($handler)
                $s.Client.Timeout=[TimeSpan]::FromSeconds(5)
                $s.Client.MaxResponseContentBufferSize=65536
            }
            $s.Task=$s.Client.GetStringAsync('https://zgmini.kr/api/api-connection-health')
            $s.Started=$now
            if (!$s.Data) {$s.Status='QUERYING'}
        }
    } catch {$s.Status='MONITOR_QUERY_FAILED';$s.Data=$null;$s.Task=$null}
    if ($s.Data -and (($now-$s.Data.At).TotalSeconds -gt 7200 -or $s.Data.At -gt $now)) {$s.Data=$null;$s.Status='SOURCE_STALE'}
    return [pscustomobject]@{Status=$s.Status;Data=$s.Data}
}
function Format-ZgProviderTime($Value) {
    if ($null -eq $Value) {return '미확인'}
    return $Value.ToLocalTime().ToString('yyyy-MM-dd HH:mm:ss zzz')
}

# Read only fixed snapshot keys in a bounded child process. No DB initialization.
function Get-ZgFunctionalLocalState($Public) {
    if (!$Public.Data) {return [pscustomobject]@{Status='PUBLIC_UNVERIFIED';Rows=@()}}
    $key=$Public.Data.At.ToUniversalTime().ToString('o')
    if (!$script:ZgLocalProvider) {$script:ZgLocalProvider=@{Key='';Result=$null;Process=$null;Out=$null;Err=$null;Started=$null;Attempt=[DateTimeOffset]::MinValue}}
    $s=$script:ZgLocalProvider;$now=[DateTimeOffset]::UtcNow
    $pending=[pscustomobject]@{Status='LOCAL_QUERY_PENDING';Rows=@()}
    try {
        if ($s.Process) {
            if ($s.Process.HasExited -and $s.Out.IsCompleted -and $s.Err.IsCompleted) {
                try {
                    $raw=$s.Out.GetAwaiter().GetResult()
                    if ($s.Process.ExitCode -ne 0 -or $raw.Length -gt 262144) {throw 'LOCAL_QUERY_FAILED'}
                    $v=$raw | ConvertFrom-Json -ErrorAction Stop
                    if ($v.status -cne 'VERIFIED') {throw 'LOCAL_EVIDENCE_UNVERIFIED'}
                    $s.Result=$v
                } catch {$s.Result=[pscustomobject]@{Status='LOCAL_EVIDENCE_UNVERIFIED';Rows=@()}}
                finally {$s.Process.Dispose();$s.Process=$null;$s.Out=$null;$s.Err=$null}
            } elseif (($now-$s.Started).TotalSeconds -ge 5) {
                try {if (!$s.Process.HasExited) {$s.Process.Kill()}} catch {}
                $s.Process.Dispose();$s.Process=$null;$s.Out=$null;$s.Err=$null
                $s.Result=[pscustomobject]@{Status='LOCAL_QUERY_TIMEOUT';Rows=@()}
            }
        }
        if (!$s.Process -and ($s.Key -ne $key -or ($now-$s.Attempt).TotalSeconds -ge 60)) {
            $s.Key=$key;$s.Result=$null;$s.Attempt=$now
            $node=Join-Path $Root 'runtime\node.exe'
            $db=Join-Path $Root 'data\pc-writer\storage\core.sqlite'
            foreach ($file in @($node,$db)) {
                $i=Get-Item -LiteralPath $file -ErrorAction Stop
                if ($i.PSIsContainer -or ($i.Attributes -band [IO.FileAttributes]::ReparsePoint) -or !(Test-ZgLedgerDirectory $i.Directory.FullName)) {throw 'LOCAL_PATH_UNVERIFIED'}
            }
            $js=@'
const {DatabaseSync}=require('node:sqlite');
const {gunzipSync}=require('node:zlib');
function main(){
 const expected=JSON.parse(process.env.ZG_MONITOR_EXPECTED);
 const now=Date.parse(expected.observedAt);
 const db=new DatabaseSync(process.env.ZG_MONITOR_DB,{readOnly:true});
 try{
 db.exec('PRAGMA query_only=ON; PRAGMA busy_timeout=1000; BEGIN');
 const stmt=db.prepare("SELECT body,stored_at FROM public_feed_snapshots_v1 WHERE kind=? AND feed_key=? AND snapshot_key='current'");
 const decode=r=>{if(!r||typeof r.body!=='string'||r.body.length>32*1024*1024)throw Error();return JSON.parse(r.body.startsWith('gzip:')?gunzipSync(Buffer.from(r.body.slice(5),'base64'),{maxOutputLength:32*1024*1024}).toString('utf8'):r.body)};
 const input=decode(stmt.get('input','functional-provider-evidence-v1')),out=decode(stmt.get('output','functional-connection-health-v1'));
 const counts=['normal','failed','partial','unknown','total'];
 if(!Number.isSafeInteger(now)||input.inventoryComplete!==true||input.publicationEligible!==true||input.historicalAudit===true||Date.parse(input.observedAt)!==now||Date.parse(out.observedAt)!==now||out.version!==1||out.source!=='PC_FUNCTIONAL_PROVIDER_V1'||out.inventoryComplete!==true)throw Error();
 for(const m of ['api','http'])for(const k of counts)if(out[m]?.[k]!==expected[m]?.[k])throw Error();
 const valid=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9._:-]{0,179}$/.test(x);
 const roster=new Map(),proofs=new Map(),rows=[];
 if(!Array.isArray(input.roster)||input.roster.length>256||!Array.isArray(input.evidence)||input.evidence.length>50000)throw Error();
 for(const r of input.roster){
 const k=r.host+'|'+r.method;
 if(!valid(r.host)||!['API','HTTP'].includes(r.method)||!Array.isArray(r.requiredRoles)||!r.requiredRoles.length||r.requiredRoles.some(x=>!valid(x))||new Set(r.requiredRoles).size!==r.requiredRoles.length||roster.has(k)||!['ACTIVE','RETIRED'].includes(r.lifecycle))throw Error();
 if(r.lifecycle==='RETIRED'&&(!['UNRECOVERABLE','OWNER_POLICY','REPLACED'].includes(r.retirementReason)||r.retirementVerified!==true||!Number.isSafeInteger(r.retiredAt)||r.retiredAt<=0||r.retiredAt>now))throw Error();
 roster.set(k,r);
 }
 for(const e of input.evidence){
 const id=e.host+'|'+e.method,r=roster.get(id),k=id+'|'+e.role,old=proofs.get(k);
 if(!r||!r.requiredRoles.includes(e.role)||!['NORMAL','FAILED','PARTIAL','UNKNOWN'].includes(e.verdict)||!Number.isSafeInteger(e.observedAt)||e.observedAt<=0||e.observedAt>now||!Number.isSafeInteger(e.validThrough)||e.validThrough<e.observedAt)throw Error();
 if(old&&old.observedAt===e.observedAt&&(old.verdict!==e.verdict||old.validThrough!==e.validThrough||old.outputVerified!==e.outputVerified))throw Error();
 if(!old||old.observedAt<e.observedAt)proofs.set(k,e);
 }
 const replay={api:{normal:0,failed:0,partial:0,unknown:0,total:0},http:{normal:0,failed:0,partial:0,unknown:0,total:0}};
 for(const [id,r] of roster){
 if(r.lifecycle!=='ACTIVE')continue;
 const roles=r.requiredRoles.map(role=>{
 const e=proofs.get(id+'|'+role);
 const code=!e?'MISSING_ROLE_EVIDENCE':e.validThrough<now?'EVIDENCE_EXPIRED':e.verdict==='NORMAL'&&e.outputVerified!==true?'OUTPUT_NOT_VERIFIED':e.verdict==='NORMAL'?'NORMAL':'FUNCTIONAL_'+e.verdict;
 const state=['MISSING_ROLE_EVIDENCE','EVIDENCE_EXPIRED','OUTPUT_NOT_VERIFIED'].includes(code)?'UNKNOWN':e.verdict;
 return {role,state,code,observedAt:e?.observedAt??null,validThrough:e?.validThrough??null};
 });
 const states=roles.map(x=>x.state);
 const state=states.every(x=>x==='NORMAL')?'NORMAL':states.includes('PARTIAL')||(states.includes('NORMAL')&&states.includes('FAILED'))?'PARTIAL':states.includes('FAILED')?'FAILED':'UNKNOWN';
 const c=replay[r.method.toLowerCase()];c.total++;c[state.toLowerCase()]++;
 if(state!=='NORMAL')rows.push({host:r.host,method:r.method,state,roles:roles.filter(x=>x.state!=='NORMAL')});
 }
 for(const m of ['api','http'])for(const k of counts)if(replay[m][k]!==out[m][k])throw Error();
 console.log(JSON.stringify({status:'VERIFIED',observedAt:expected.observedAt,rows}));
 }finally{db.close()}
}
try{main()}catch{console.log(JSON.stringify({status:'UNVERIFIED',rows:[]}));process.exitCode=1}
'@
            $info=New-Object System.Diagnostics.ProcessStartInfo
            $info.FileName=$node;$info.Arguments='--no-warnings -'
            $info.UseShellExecute=$false;$info.CreateNoWindow=$true
            $info.RedirectStandardInput=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
            $info.EnvironmentVariables['ZG_MONITOR_DB']=$db
            $info.EnvironmentVariables['ZG_MONITOR_EXPECTED']=(@{observedAt=$key;api=$Public.Data.Api;http=$Public.Data.Http}|ConvertTo-Json -Depth 4 -Compress)
            $info.EnvironmentVariables.Remove('NODE_OPTIONS')
            $proc=New-Object System.Diagnostics.Process;$proc.StartInfo=$info
            try {
                if (!$proc.Start()) {throw 'LOCAL_PROCESS_START_FAILED'}
                $s.Process=$proc;$s.Started=$now
                $s.Out=$proc.StandardOutput.ReadToEndAsync();$s.Err=$proc.StandardError.ReadToEndAsync()
                $proc.StandardInput.Write($js);$proc.StandardInput.Close()
            } catch {try {if (!$proc.HasExited) {$proc.Kill()}} catch {}; $proc.Dispose();$s.Process=$null;throw}
        }
        if ($s.Key -eq $key -and $s.Result) {return $s.Result}
    } catch {return [pscustomobject]@{Status='LOCAL_QUERY_FAILED';Rows=@()}}
    return $pending
}
function Show-ZgFunctionalDetails($Public) {
    $v=Get-ZgFunctionalLocalState $Public
    if ($v.Status -cne 'VERIFIED') {Write-Host ('기능별 상세: '+$v.Status) -ForegroundColor Yellow;return}
    foreach ($row in $v.Rows) {
        $color=if ($row.state -ceq 'FAILED') {'Red'} else {'Yellow'}
        foreach ($role in $row.roles) {
            Write-Host ("{0} | {1} | {2} | {3} | 진단 {4} | 증거 관측 {5}" -f $row.host,$row.method,$role.role,$role.state,$role.code,(Format-ZgProviderTime (Convert-ZgProviderTime $role.observedAt))) -ForegroundColor $color
        }
    }
}

function Show-ZgProviderHealth {
    Write-Host '[외부 데이터 공급자]' -ForegroundColor Cyan
    $public=Get-ZgProviderPublicState
    if ($public.Data) {
        $api=$public.Data.Api
        $http=$public.Data.Http
        Write-Host ("API {0}/{1} | HTTP {2}/{3}" -f $api.normal,$api.total,$http.normal,$http.total)
        Write-Host ("장애 {0} | 부분 {1} | 미확인 {2}" -f ($api.failed+$http.failed),($api.partial+$http.partial),($api.unknown+$http.unknown))
    } else {
        Write-Host ('집계 조회 미확인: '+$public.Status) -ForegroundColor Yellow
    }

    $alerts=Get-ZgTransportAlerts
    if ($alerts.Status -ne 'OBSERVED') {
        Write-Host ('통신 장애 조회 미확인: '+$alerts.Status) -ForegroundColor Yellow
    }
    $providers=@($alerts.Active | Group-Object HostName | Sort-Object Name)
    for ($i=0; $i -lt $providers.Count; $i++) {
        $provider=$providers[$i]
        $codes=@($provider.Group | ForEach-Object {$_.Code -split ',\s*'} | Sort-Object -Unique)
        $codeText=(@($codes | ForEach-Object {
            if ($_ -match '^[45]\d\d$') {'HTTP '+$_}
            elseif ($_ -eq 'CODE_UNVERIFIED') {'오류 코드 미확인'}
            else {$_}
        }) -join ', ')
        Write-Host ("- 장애 {0} | {1} | {2}" -f ($i+1),$provider.Name,$codeText) -ForegroundColor Red
    }
    Write-Host ''
}
# END_ZGMINI_PROVIDER_HEALTH_6837

function Get-ZgV7Frame($Snapshot) {
    $FrameWidth=120
    try { $FrameWidth=[math]::Max(40,$Host.UI.RawUI.WindowSize.Width-1) } catch {}
    Write-Host "ZGmini 전체 PC 작업 모니터 | $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Cyan

    # ZGMINI_GITHUB_RATE_LIMIT_V1

    if (-not (Get-Variable ZgApiMonitor -Scope Script -ErrorAction SilentlyContinue)) {

        $script:ZgApiMonitor = @{
            Data          = $null
            LastSuccess   = $null
            LastAttempt   = [datetime]::MinValue
            Process       = $null
            OutputTask    = $null
            ErrorTask     = $null
            StartedAt     = $null
            Status        = 'INITIALIZING'
            Error         = ''
            RefreshSeconds = 60
            TimeoutSeconds = 10
        }
    }

    $ApiState = $script:ZgApiMonitor
    $ApiNow = Get-Date

    try {

        # Collect completed background request.

        if ($null -ne $ApiState.Process) {

            if (
                $ApiState.Process.HasExited -and
                $ApiState.OutputTask.IsCompleted -and
                $ApiState.ErrorTask.IsCompleted
            ) {

                try {

                    $ApiRaw = $ApiState.OutputTask.GetAwaiter().GetResult()
                    $ApiError = $ApiState.ErrorTask.GetAwaiter().GetResult()

                    if ($ApiState.Process.ExitCode -ne 0) {

                        $ApiState.Status = 'QUERY_FAILED'
                        $ApiState.Error = 'GH_EXIT_' + $ApiState.Process.ExitCode

                    } else {

                        $ApiResult = $ApiRaw | ConvertFrom-Json

                        if (
                            $null -eq $ApiResult.resources.core -or
                            $null -eq $ApiResult.resources.graphql
                        ) {
                            throw 'INVALID_RATE_LIMIT_RESPONSE'
                        }

                        $ApiState.Data = $ApiResult.resources
                        $ApiState.LastSuccess = Get-Date
                        $ApiState.Status = 'OK'
                        $ApiState.Error = ''
                    }

                } finally {

                    $ApiState.Process.Dispose()
                    $ApiState.Process = $null
                    $ApiState.OutputTask = $null
                    $ApiState.ErrorTask = $null
                }

            } elseif (
                ($ApiNow - $ApiState.StartedAt).TotalSeconds -ge
                $ApiState.TimeoutSeconds
            ) {

                try {
                    if (!$ApiState.Process.HasExited) {
                        $ApiState.Process.Kill()
                    }
                } finally {
                    $ApiState.Process.Dispose()
                    $ApiState.Process = $null
                    $ApiState.OutputTask = $null
                    $ApiState.ErrorTask = $null
                    $ApiState.Status = 'QUERY_TIMEOUT'
                    $ApiState.Error = 'TIMEOUT_10_SECONDS'
                }
            }
        }

        # Start a new request only when the cache interval expires.

        if (
            $null -eq $ApiState.Process -and
            ($ApiNow - $ApiState.LastAttempt).TotalSeconds -ge
            $ApiState.RefreshSeconds
        ) {

            $ApiState.LastAttempt = $ApiNow

            $ApiInfo = New-Object System.Diagnostics.ProcessStartInfo

            $ApiInfo.FileName = 'C:\Program Files\GitHub CLI\gh.exe'
            $ApiInfo.Arguments = 'api --hostname github.com rate_limit'
            $ApiInfo.UseShellExecute = $false
            $ApiInfo.CreateNoWindow = $true
            $ApiInfo.RedirectStandardOutput = $true
            $ApiInfo.RedirectStandardError = $true

            $ApiInfo.EnvironmentVariables['GH_PROMPT_DISABLED'] = '1'
            $ApiInfo.EnvironmentVariables['GH_NO_UPDATE_NOTIFIER'] = '1'
            $ApiInfo.EnvironmentVariables['GH_NO_EXTENSION_UPDATE_NOTIFIER'] = '1'

            $ApiProc = New-Object System.Diagnostics.Process
            $ApiProc.StartInfo = $ApiInfo

            try {

                if (!$ApiProc.Start()) {
                    throw 'GH_PROCESS_START_FAILED'
                }

                $ApiState.Process = $ApiProc
                $ApiState.StartedAt = Get-Date
                $ApiState.OutputTask = $ApiProc.StandardOutput.ReadToEndAsync()
                $ApiState.ErrorTask = $ApiProc.StandardError.ReadToEndAsync()
                $ApiState.Status = 'QUERYING'

            } catch {

                try {
                    if (!$ApiProc.HasExited) {
                        $ApiProc.Kill()
                    }
                } catch {}

                $ApiProc.Dispose()

                $ApiState.Process = $null
                $ApiState.OutputTask = $null
                $ApiState.ErrorTask = $null

                throw
            }
        }

    } catch {

        $ApiState.Status = 'QUERY_FAILED'
        $ApiState.Error = $_.Exception.Message

    }

    # Render GitHub API quota independently.

    try {

        Write-Host ''
        Write-Host '[GitHub API 실시간 한도]' -ForegroundColor Cyan

        if ($null -ne $ApiState.Data) {

            foreach ($ApiItem in @(
                @{
                    Name = 'REST API'
                    Data = $ApiState.Data.core
                },
                @{
                    Name = 'GraphQL API'
                    Data = $ApiState.Data.graphql
                }
            )) {

                $ApiLimit = [long]$ApiItem.Data.limit
                $ApiRemaining = [long]$ApiItem.Data.remaining
                $ApiUsed = $ApiLimit - $ApiRemaining

                $ApiPercent = if ($ApiLimit -gt 0) {
                    [math]::Round(
                        100.0 * $ApiRemaining / $ApiLimit,
                        1
                    )
                } else {
                    0
                }

                $ApiColor = if ($ApiPercent -ge 50) {
                    'Green'
                } elseif ($ApiPercent -ge 20) {
                    'Yellow'
                } else {
                    'Red'
                }

                $ApiReset = [DateTimeOffset]::FromUnixTimeSeconds(
                    [long]$ApiItem.Data.reset
                ).ToOffset([TimeSpan]::FromHours(9))

                $ApiSeconds = [math]::Max(
                    0,
                    ($ApiReset - [DateTimeOffset]::UtcNow).TotalSeconds
                )

                $ApiCountdown = [TimeSpan]::FromSeconds($ApiSeconds)

                $ApiBarLength = 20

                $ApiFilled = [int][math]::Floor(
                    $ApiBarLength * $ApiPercent / 100
                )

                $ApiFilled = [math]::Max(
                    0,
                    [math]::Min($ApiBarLength, $ApiFilled)
                )

                $ApiBar = (
                    ('#' * $ApiFilled) +
                    ('-' * ($ApiBarLength - $ApiFilled))
                )

                Write-Host (
                    '{0,-12} [{1}] {2:N0}/{3:N0} ({4:N1}%)' -f
                    $ApiItem.Name,
                    $ApiBar,
                    $ApiRemaining,
                    $ApiLimit,
                    $ApiPercent
                ) -ForegroundColor $ApiColor

                Write-Host (
                    '  사용 {0:N0} | 초기화 {1} KST | 남은 {2}분 {3}초' -f
                    $ApiUsed,
                    $ApiReset.ToString('HH:mm:ss'),
                    [math]::Floor($ApiCountdown.TotalMinutes),
                    $ApiCountdown.Seconds
                )
                try {
                    $Rate=Get-ZgRateTrend $ApiItem.Name $ApiRemaining $ApiItem.Data.reset $ApiState.LastSuccess
                    if ($ApiRemaining -eq 0) {
                        Write-Host '  한도 소진 | 실제 요청 시도량 측정 불가' -ForegroundColor Red
                    } elseif ($ApiSeconds -le 0) {
                        Write-Host '  초기화 시각 경과 | 신규 조회 필요' -ForegroundColor Yellow
                    } elseif ($null -ne $Rate) {
                        $TrendText='  최근 구간 소모 {0:N1}/분 (캐시 기준)' -f $Rate
                        if ($Rate -gt 0 -and $ApiSeconds -gt 0) {
                            $EtaMinutes=$ApiRemaining/$Rate
                            if ($EtaMinutes*60 -lt $ApiSeconds) {
                                $TrendText+=' | 초기화 전 소진 예상 {0:N1}분' -f $EtaMinutes
                            } else { $TrendText+=' | 초기화 전 소진 예상 없음' }
                        }
                        Write-Host $TrendText -ForegroundColor DarkGray
                    } else { Write-Host '  소모 속도: 다음 정상 조회 후 산출' -ForegroundColor DarkGray }
                } catch { Write-Host '  소모 속도 확인 불가' -ForegroundColor Yellow }

            }

            $ApiAge = [math]::Max(
                0,
                [math]::Floor(
                    ((Get-Date) - $ApiState.LastSuccess).TotalSeconds
                )
            )

            Write-Host (
                'API 상태: {0} | 데이터 경과: {1}초 | 조회 주기: 60초' -f
                $ApiState.Status,
                $ApiAge
            ) -ForegroundColor $(if (
                $ApiState.Status -eq 'OK'
            ) {
                'DarkGray'
            } else {
                'Yellow'
            })

        } else {

            Write-Host 'REST API    : 조회값 없음' -ForegroundColor Yellow
            Write-Host 'GraphQL API : 조회값 없음' -ForegroundColor Yellow

            Write-Host (
                'API 상태: ' + $ApiState.Status
            ) -ForegroundColor Yellow
        }

        if ($ApiState.Error) {

            Write-Host (
                'API 오류: ' + $ApiState.Error
            ) -ForegroundColor Red
        }

        Write-Host ''

    } catch {

        Write-Host (
            '[GitHub API 표시 오류] ' + $_.Exception.Message
        ) -ForegroundColor Yellow
    }

    # END_ZGMINI_GITHUB_RATE_LIMIT_V1

    try { Show-ZgProviderHealth } catch { Write-Host '[공급자 모니터 조회 실패] MONITOR_RENDER_FAILED' -ForegroundColor Yellow }
    Show-ZgComponentHealth $Snapshot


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
    $Snapshot.Services | Format-Table -AutoSize | Out-String -Width $FrameWidth | ForEach-Object { Write-Host $_.TrimEnd() }
    Write-Host '[최근 결과·대기 기록] 과거 결과이며 현재 작업의 완료 증거와 구분합니다.'
    $Snapshot.RecentRecords | Select-Object Name,Status,Stage,Code,@{n='기록시각';e={([datetime]$_.RecordedAt).ToLocalTime().ToString('MM-dd HH:mm:ss')}} | Format-Table -Wrap -AutoSize | Out-String -Width $FrameWidth | ForEach-Object { Write-Host $_.TrimEnd() }
    Write-Host '[메모리 상위 앱] WorkingMB=현재 RAM, PrivateMB=전용 커밋(페이지 파일 포함)'
    $Snapshot.MemoryLeaders | Format-Table -AutoSize | Out-String -Width $FrameWidth | ForEach-Object { Write-Host $_.TrimEnd() }
    Write-Host '[ZGmini 예약 작업]'
    $Snapshot.ScheduledTasks | Select-Object Name,State,RepeatInterval,LastRun,NextRun,LastResult | Format-Table -AutoSize | Out-String -Width $FrameWidth | ForEach-Object { Write-Host $_.TrimEnd() }
    Write-Host "Ctrl+C: 모니터만 종료 | ${IntervalSeconds}초 간격 | 운영 작업 종료·재실행 없음 | 상태 조회 전용"
}
# ZGMINI_MONITOR_STABILITY_V7
function Show-PCWorkSnapshot($Snapshot) {
    $Frame=@(Get-ZgV7Frame $Snapshot 6>&1)
    # Clear only after collection; avoid residual lines when the next frame is shorter.
    try { [Console]::Clear() } catch { Clear-Host }
    foreach ($Entry in $Frame) {
        if ($Entry -is [Management.Automation.InformationRecord] -and $Entry.MessageData -is [Management.Automation.HostInformationMessage]) {
            $M=$Entry.MessageData
            $ArgsMap=@{Object=$M.Message;NoNewline=[bool]$M.NoNewLine}
            if ($null -ne $M.ForegroundColor) { $ArgsMap.ForegroundColor=$M.ForegroundColor }
            if ($null -ne $M.BackgroundColor) { $ArgsMap.BackgroundColor=$M.BackgroundColor }
            Write-Host @ArgsMap
        } else { Write-Host ([string]$Entry) }
    }
}
# END_ZGMINI_MONITOR_STABILITY_V7
if ($LibraryOnly) { return }
$ZgMonitorMutex=$null
$ZgMonitorOwnsMutex=$false
try {
    if (!$Once -and !$Json) {
        $ZgMonitorMutex=[System.Threading.Mutex]::new($false,'Local\ZGmini-PC-Work-Monitor-V7')
        try { $ZgMonitorOwnsMutex=$ZgMonitorMutex.WaitOne(0) }
        catch [System.Threading.AbandonedMutexException] { $ZgMonitorOwnsMutex=$true }
        if (!$ZgMonitorOwnsMutex) {
            Write-Warning 'MONITOR_ALREADY_RUNNING: 기존 모니터 창을 사용하십시오.'
            return
        }
    }
do {
    try {
        $snapshot=Get-PCWorkSnapshot
        if ($Json) { $snapshot | ConvertTo-Json -Depth 10 -Compress }
        else { Show-PCWorkSnapshot $snapshot }
    } catch { Write-Warning '상태 조회에 실패했습니다. 실행 중인 작업에는 영향을 주지 않았습니다.'; if ($Once) { exit 1 } }
    if (!$Once) { Start-Sleep -Seconds $IntervalSeconds }
} while (!$Once)
} finally {
    if ($null -ne $ZgMonitorMutex) {
        if ($ZgMonitorOwnsMutex) { $ZgMonitorMutex.ReleaseMutex() }
        $ZgMonitorMutex.Dispose()
    }
}
)
        if (!$M.Success) { return 'UNKNOWN' }
        $LogStart=[datetime]::ParseExact($M.Groups[1].Value,'yyyyMMdd-HHmmss',[Globalization.CultureInfo]::InvariantCulture,[Globalization.DateTimeStyles]::AssumeUniversal).ToUniversalTime()
        if ($LogStart -lt $ListenerStartUtc.AddSeconds(-10)) { return 'UNKNOWN' }
        $Length=$Before.Length
        $Modified=$Before.LastWriteTimeUtc.Ticks
        $Created=$Before.CreationTimeUtc.Ticks
        # Do not share delete: replacement during the open handle must fail.
        $Stream=[IO.File]::Open($Path,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::ReadWrite)
        if ($Stream.Length -ne $Length) { return 'UNKNOWN' }
        $Reader=[IO.StreamReader]::new($Stream,[Text.Encoding]::Default,$true,4096,$true)
        $State='UNKNOWN'
        while (!$Reader.EndOfStream) {
            if ($Stream.Length -ne $Length -or $Stream.Position -gt $Length) { return 'UNKNOWN' }
            $Line=$Reader.ReadLine()
            if ($null -eq $Line) { break }
            $State=Get-ZgRunnerLogState @($Line) $State
        }
        $After=Get-Item -LiteralPath $Path -ErrorAction Stop
        if ($Stream.Length -ne $Length -or $After.Length -ne $Length -or
            $After.LastWriteTimeUtc.Ticks -ne $Modified -or $After.CreationTimeUtc.Ticks -ne $Created -or
            ($After.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return 'UNKNOWN' }
        return $State
    } catch { return 'UNKNOWN' }
    finally {
        if ($Reader) { $Reader.Dispose() }
        if ($Stream) { $Stream.Dispose() }
    }
}
function Get-ZgRunnerEvidenceRows($Snapshot,$Inventory) {
    foreach ($Dir in $Inventory.Registered) {
        $Seat=Split-Path -Leaf $Dir
        $Exe=Join-Path $Dir 'bin\Runner.Listener.exe'
        $Live=@($Snapshot.ComponentPresence.RunnerIdentity | Where-Object { $_.Path -eq $Exe })
        if ($Live.Count -ne 1) {
            New-ZgHealthRow "Runner $Seat" '실행 식별 불가' 'WARNING' "일치 $($Live.Count)개"
            continue
        }
        try {
            $Key="$Exe/$($Live[0].Started)"
            $Cached=$script:ZgRunnerLogCache[$Key]
            if (!$Cached -or ((Get-Date)-$Cached.At).TotalSeconds -ge 60) {
                $Log=Get-ChildItem -LiteralPath (Join-Path $Dir '_diag') -Filter 'Runner_*.log' -File -ErrorAction Stop | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
                $State='UNKNOWN'
                if ($Log -and $Log.Length -le 33554432 -and $Log.LastWriteTimeUtc -ge ([datetime]$Live[0].Started).ToUniversalTime()) {
                    # Require log filename timestamp to belong to current listener lifetime.
                    $M=[regex]::Match($Log.Name,'^Runner_(\d{8}-\d{6})-utc\.log$')
                    if ($M.Success) {
                        $LogStart=[datetime]::ParseExact($M.Groups[1].Value,'yyyyMMdd-HHmmss',[Globalization.CultureInfo]::InvariantCulture,[Globalization.DateTimeStyles]::AssumeUniversal).ToUniversalTime()
                        if ($LogStart -ge ([datetime]$Live[0].Started).ToUniversalTime().AddSeconds(-10)) {
                            $State=Get-ZgRunnerLogState @(if ($Log.Length -le 2097152) { Get-Content -LiteralPath $Log.FullName -ErrorAction Stop } else { Get-Content -LiteralPath $Log.FullName -Tail 400 -ErrorAction Stop })
                        }
                    }
                }
                if ($script:ZgRunnerLogCache.Count -gt 32) { $script:ZgRunnerLogCache.Clear() }
                $Cached=@{At=Get-Date;State=$State}
                $script:ZgRunnerLogCache[$Key]=$Cached
            }
            switch ($Cached.State) {
                'ERROR' { New-ZgHealthRow "Runner $Seat" '마지막 연결 오류' 'WARNING' '현재 연결 미확정' }
                'CONNECTED_RECORDED' { New-ZgHealthRow "Runner $Seat" '접수 연결 기록 있음' 'OBSERVED' '현재 연결 미확정' }
                default { New-ZgHealthRow "Runner $Seat" '연결 근거 부족' 'WARNING' }
            }
        } catch { New-ZgHealthRow "Runner $Seat" '로그 확인 불가' 'WARNING' }
    }
}
# END_ZGMINI_COMPONENT_HEALTH_V4

function Get-ZgV3Rows($Snapshot) {

    # Detect the existing recovery marker without changing it.

    $RecoveryMarker = Join-Path $Root `
        'automation\pc-maintenance\leases\controller-install\RECOVERY_REQUIRED.json'

    if (Test-Path -LiteralPath $RecoveryMarker -PathType Leaf) {
        New-ZgHealthRow `
            '설치 복구' '복구 필요' 'FAULT' `
            '' 'RECOVERY_REQUIRED'
    }
    elseif ($Snapshot.InstallLeasePresent) {
        New-ZgHealthRow `
            '설치 잠금' '잠금 존재' 'WARNING'
    }
    else {
        New-ZgHealthRow `
            '설치 잠금' '잠금 없음' 'OK'
    }

    try {
        $Inventory = Get-ZgV3Inventory

        New-ZgHealthRow `
            '조회기' "$($Inventory.Readers)개 모듈 발견" `
            'WARNING' '실행 검증 미확보'

        New-ZgHealthRow `
            '검증 관련 모듈' "$($Inventory.Verifiers)개 발견" `
            'WARNING' '실행 검증 미확보'

        Get-ZgRunnerEvidenceRows $Snapshot $Inventory
        $Expected = @($Inventory.Registered).Count
        $Matched = 0

        foreach ($Dir in $Inventory.Registered) {
            $RunnerExe = Join-Path $Dir 'bin\Runner.Listener.exe'

            if (@(
                $Snapshot.ComponentPresence.RunnerPaths |
                Where-Object { $_ -eq $RunnerExe }
            ).Count -gt 0) {
                $Matched++
            }
        }

        if ($Expected -eq 0) {
            New-ZgHealthRow `
                'Controller Runner' '등록 미확인' 'WARNING'
        }
        elseif ($Matched -lt $Expected) {
            New-ZgHealthRow `
                'Controller Runner' "$Matched/$Expected 관찰" `
                'WARNING' '누락 또는 조회 불가'
        }
        else {
            New-ZgHealthRow `
                'Controller Runner' "$Matched/$Expected 관찰" `
                'OBSERVED' '연결 미검증'
        }

        if ($Inventory.ClineModules -eq 2) {
            New-ZgHealthRow `
                'Cline 통신 모듈' '2/2 설치 관찰' 'OBSERVED'
        }
        else {
            New-ZgHealthRow `
                'Cline 통신 모듈' `
                "$($Inventory.ClineModules)/2 발견" 'WARNING'
        }
    }
    catch {
        New-ZgHealthRow `
            '모듈 인벤토리' '조회 실패' 'WARNING'
    }

    foreach ($Component in @(
        @{Name='Standby';Pattern='^standby\.mjs$'},
        @{Name='AI Router';Pattern='^zg-ai-router\.mjs$'},
        @{Name='MCP';Pattern='^zg-mcp\.mjs$'}
    )) {
        $Count = @(
            $Snapshot.Tasks | Where-Object {
                $_.Stage -match $Component.Pattern
            }
        ).Count

        if ($Count -gt 0) {
            New-ZgHealthRow `
                $Component.Name "$Count 개 관찰" 'OBSERVED'
        }
        else {
            New-ZgHealthRow `
                $Component.Name '실행 미확인' 'WARNING'
        }
    }

    switch (Get-ZgOllamaHealth) {
        'OK' {
            New-ZgHealthRow `
                'Ollama API' '정상 응답' 'OK'
        }
        'FAILED' {
            New-ZgHealthRow `
                'Ollama API' '응답 확인 실패' 'WARNING'
        }
        default {
            New-ZgHealthRow `
                'Ollama API' '확인 중' 'WARNING'
        }
    }
}

# END_ZGMINI_COMPONENT_HEALTH_V3

# ZGMINI_COMPONENT_HEALTH_V5
function Get-ZgV8BaseRows($Snapshot) {
    foreach ($Service in $Snapshot.Services) {
        $H = Get-ZgComponentHealth $Service
        $Detail = if ($null -ne $H.AgeSeconds) { "$($H.AgeSeconds)초 전" } else { '기록 없음' }
        if ($H.Status -eq '일시정지' -and $Snapshot.InstallLeasePresent) { $Detail += ' | 설치 잠금' }
        $Code = if ($H.Category -in @('FAULT','WARNING','HISTORICAL')) { $H.Code } else { '' }
        New-ZgHealthRow $H.Name $H.Status $H.Category $Detail $Code $H.AgeSeconds
    }
    $Extra = @(Get-ZgV3Rows $Snapshot)
    $Seats = @($Extra | Where-Object { $_.Name -match '^Runner \d+$' })
    $ControllerRunner = $Extra | Where-Object { $_.Name -eq 'Controller Runner' } | Select-Object -First 1
    if ($Seats.Count -gt 0) {
        $Good = @($Seats | Where-Object { $_.Category -eq 'OBSERVED' }).Count
        $Bad = @($Seats | Where-Object { $_.Status -eq '마지막 연결 오류' })
        $Uncertain = @($Seats | Where-Object { $_.Category -eq 'WARNING' -and $_.Status -ne '마지막 연결 오류' })
        $Detail = "연결 기록 $Good/$($Seats.Count) | 현재 미확정"
        $Code = ''
        if ($Bad.Count) { $Code = '마지막 연결 오류: ' + (($Bad | ForEach-Object { $_.Name -replace '^Runner ','' }) -join ',') }
        if ($Uncertain.Count) {
            if ($Code) { $Code += ' | ' }
            $Code += '근거 부족: ' + (($Uncertain | ForEach-Object { $_.Name -replace '^Runner ','' }) -join ',')
        }
        $Category = if ($Bad.Count -or $Uncertain.Count -or $ControllerRunner.Category -eq 'WARNING') { 'WARNING' } else { 'OBSERVED' }
        $Label = if ($ControllerRunner) { $ControllerRunner.Status } else { '가동 수 미확인' }
        New-ZgHealthRow 'Controller Runner' $Label $Category $Detail $Code
    } elseif ($ControllerRunner) { $ControllerRunner }
    else { New-ZgHealthRow 'Controller Runner' '등록/연결 미확인' 'WARNING' }
    foreach ($R in $Extra) {
        if ($R.Name -match '^Runner \d+$' -or $R.Name -in @('Controller Runner','Cline 통신 모듈','Ollama API')) { continue }
        $R
    }
    $P = $Snapshot.ComponentPresence
    if ($null -ne $P) {
        New-ZgHealthRow 'Runner 실행기' $(if ($P.RunnerWorker -gt 0) { "$($P.RunnerWorker)개 관찰" } else { '실행 없음' }) $(if ($P.RunnerWorker -gt 0) { 'RUNNING' } else { 'WAIT' })
        $ClineModules = $Extra | Where-Object { $_.Name -eq 'Cline 통신 모듈' } | Select-Object -First 1
        $ClineDetail = if ($ClineModules) { $ClineModules.Status + ' | 통신 미검증' } else { '통신 근거 없음' }
        $ClineStatus = if ($P.Cline -gt 0) { "$($P.Cline)개 관찰" } else { '실행 없음' }
        $ClineCategory = if (!$ClineModules -or $ClineModules.Category -eq 'WARNING') { 'WARNING' } else { 'OBSERVED' }
        New-ZgHealthRow 'Cline' $ClineStatus $ClineCategory $ClineDetail
        $O = $Extra | Where-Object { $_.Name -eq 'Ollama API' } | Select-Object -First 1
        if ($O) { New-ZgHealthRow 'Ollama' $O.Status $O.Category "서버 프로세스 $($P.Ollama)개" $O.Code }
        else { New-ZgHealthRow 'Ollama' '응답 미확인' 'WARNING' }
        New-ZgHealthRow '전체 Runner 접수' "$($P.RunnerListener)개 관찰" 'OBSERVED' '전체 연결 미확정'
    } else { New-ZgHealthRow '프로세스' '수집 결과 없음' 'WARNING' }
    New-ZgHealthRow 'PC Monitor' '정상 실행' 'OK'
}
# ZGMINI_COMPONENT_HEALTH_V8
$script:ZgV8RouterTask=$null
$script:ZgV8RouterClient=$null
$script:ZgV8RouterAttempt=[datetime]::MinValue
$script:ZgV8RouterResult='INITIALIZING'
$script:ZgV8RouterCompleted=$null
$script:ZgV8ReceiptCache=$null
$script:ZgV8ReceiptAt=[datetime]::MinValue

function Get-ZgV8StatusRow(
    $Name,
    $Record,
    [int]$Limit,
    [bool]$EventOnly=$false,
    [datetime]$Now=[datetime]::UtcNow
) {
    if (!(Get-Variable ZgV10TransientHealth -Scope Script -ErrorAction SilentlyContinue)) {
        $script:ZgV10TransientHealth = @{}
    }

    $History = $script:ZgV10TransientHealth

    if (!$Record) {
        $History.Remove($Name)
        return (New-ZgHealthRow $Name '기록 미확인' 'WARNING')
    }

    $V=$Record.Value
    $State=[string]$V.status

    if (!$State) {
        $State=[string]$V.state
    }

    $State=$State.ToUpperInvariant()
    $Code=Get-MonitorText $V.code 90
    $Age=[math]::Round(($Now-$Record.Modified).TotalSeconds)
    $Detail="기록 ${Age}초 전"

    if ($Age -lt 0) {
        $History.Remove($Name)
        return (New-ZgHealthRow $Name '기록 시각 이상' 'WARNING' $Detail $Code)
    }

    $Failure=(
        $State -in @('BLOCKED','FAILED','FAIL','ERROR','RECOVERY_REQUIRED') -or
        $Code -match '(^|_)(FAILED|FAILURE|ERROR|TIMEOUT)($|_)'
    )

    $Transition=(
        $Name -eq '독립 CAS' -and
        $Code -eq 'CONTROLLER_TRANSITION_ACTIVE'
    )

    $Inventory=(
        $Name -eq '설치 복구 실행기' -and
        $Code -eq 'INSTALLED_RECOVERY_ISSUE_INVENTORY_INVALID'
    )

    if (
        $State -eq 'BLOCKED' -and
        ($Transition -or $Inventory) -and
        !$EventOnly -and
        $Age -le $Limit
    ) {
        $Stamp=[datetimeoffset]::MinValue

        $AtProperty=$V.PSObject.Properties['at']

        if (
            !$AtProperty -or
            ![datetimeoffset]::TryParse(
                [string]$AtProperty.Value,
                [Globalization.CultureInfo]::InvariantCulture,
                [Globalization.DateTimeStyles]::AssumeUniversal,
                [ref]$Stamp
            )
        ) {
            $History.Remove($Name)
            return (New-ZgHealthRow $Name '발생 시각 미확인' 'WARNING' $Detail $Code)
        }

        $At=$Stamp.UtcDateTime
        $ProducerAge=($Now-$At).TotalSeconds

        if ($ProducerAge -lt -5 -or $ProducerAge -gt $Limit) {
            $History.Remove($Name)
            return (New-ZgHealthRow $Name '보고 시각 검증 필요' 'WARNING' $Detail $Code)
        }

        $Signature="$State|$Code"
        $Previous=$History[$Name]

        if (
            !$Previous -or
            $Previous.Signature -ne $Signature -or
            ($At-$Previous.Last).TotalSeconds -gt $Limit
        ) {
            $Previous=@{
                Signature=$Signature
                First=$At
                Last=$At
                Count=1
            }
        }
        elseif ($At -lt $Previous.Last) {
            return (New-ZgHealthRow $Name '기록 순서 이상' 'WARNING' $Detail $Code)
        }
        elseif ($At -gt $Previous.Last) {
            $Previous.Count++
            $Previous.Last=$At
        }

        $History[$Name]=$Previous

        $Duration=[math]::Max(
            0,
            ($Previous.Last-$Previous.First).TotalSeconds
        )

        $Detail+=" | 연속 $($Previous.Count)회"

        if ($Transition) {
            if ($Duration -ge 240) {
                return (New-ZgHealthRow $Name '전환 차단 장기화' 'WARNING' $Detail $Code)
            }

            return (New-ZgHealthRow $Name '전환 차단 관찰' 'OBSERVED' $Detail $Code)
        }

        if ($Previous.Count -ge 3 -and $Duration -ge 120) {
            return (New-ZgHealthRow $Name '목록 검증 실패 지속' 'FAULT' $Detail $Code)
        }

        if ($Previous.Count -ge 2) {
            return (New-ZgHealthRow $Name '목록 검증 재관측' 'WARNING' $Detail $Code)
        }

        return (New-ZgHealthRow $Name '일시적 목록 검증 실패' 'OBSERVED' $Detail $Code)
    }

    $History.Remove($Name)

    if ($Failure) {
        if ($Age -gt $Limit -or $EventOnly) {
            return (New-ZgHealthRow $Name '마지막 차단·실패' 'HISTORICAL' $Detail $Code)
        }

        return (New-ZgHealthRow $Name '차단·실패 보고' 'FAULT' $Detail $Code)
    }

    if ($EventOnly) {
        return (New-ZgHealthRow $Name "최근 기록 $State" 'OBSERVED' $Detail $Code)
    }

    if ($Age -gt $Limit) {
        return (New-ZgHealthRow $Name '기록 지연' 'WARNING' $Detail $Code)
    }

    if ($State -in @('OFF','DISABLED')) {
        return (New-ZgHealthRow $Name 'OFF' 'OFF' $Detail $Code)
    }

    if ($State -in @('IDLE','READY','WAITING','QUEUED','NOOP')) {
        return (New-ZgHealthRow $Name '대기 보고' 'WAIT' $Detail $Code)
    }

    if ($State -in @('RUNNING','PROCESSING')) {
        return (New-ZgHealthRow $Name '실행 보고' 'RUNNING' $Detail $Code)
    }

    if ($State -eq 'PROCESSED') {
        return (New-ZgHealthRow $Name '배치 처리 보고' 'OBSERVED' $Detail $Code)
    }

    if ($State -in @('LISTENING','HEALTHY','OK')) {
        return (New-ZgHealthRow $Name '정상 보고' 'OK' $Detail $Code)
    }

    return (New-ZgHealthRow $Name '상태 미확정' 'WARNING' $Detail $Code)
}

function Get-ZgV8Standby($Record,$Tasks) {
    if (!$Record) { return (New-ZgHealthRow 'Standby' '준비 상태 미확인' 'WARNING') }
    $V=$Record.Value
    $Age=([datetime]::UtcNow-$Record.Modified).TotalSeconds
    if ($Age -lt 0 -or $Age -gt 60) { return (New-ZgHealthRow 'Standby' '준비 기록 지연' 'WARNING') }
    $Ready=0; $Seen=@{}
    foreach ($Seat in @(@($V.standbyPid,$V.standbyRole),@($V.secondStandbyPid,$V.secondStandbyRole))) {
        $Id=0
        if (![int]::TryParse([string]$Seat[0],[ref]$Id) -or $Id -le 0 -or $Seen.ContainsKey($Id)) { continue }
        $Seen[$Id]=$true
        if ($Seat[1] -eq 'READY' -and @($Tasks | Where-Object { $_.PID -eq $Id -and $_.Role -eq '대기 프로세스' }).Count -eq 1) { $Ready++ }
    }
    if ($Ready -eq 2 -and $V.standbyReadyCount -eq 2) { return (New-ZgHealthRow 'Standby' '2/2 READY 보고' 'OK' 'PID 대조 완료') }
    return (New-ZgHealthRow 'Standby' "$Ready/2 READY 확인" 'WARNING' '기록과 프로세스 대조')
}

function Get-ZgV8RouterHealth {
    $Now=[datetime]::UtcNow
    try {
        if ($null -ne $script:ZgV8RouterTask -and $script:ZgV8RouterTask.IsCompleted) {
            try {
                $Response=$script:ZgV8RouterTask.GetAwaiter().GetResult()
                try { $script:ZgV8RouterResult=if ($Response.IsSuccessStatusCode) {'OK'} else {'FAILED'} }
                finally { $Response.Dispose() }
            } catch { $script:ZgV8RouterResult='FAILED' }
            finally { $script:ZgV8RouterTask=$null; $script:ZgV8RouterCompleted=$Now }
        }
        if ($null -eq $script:ZgV8RouterTask -and ($Now-$script:ZgV8RouterAttempt).TotalSeconds -ge 60) {
            $script:ZgV8RouterAttempt=$Now
            if (!$script:ZgV8RouterClient) {
                Add-Type -AssemblyName System.Net.Http
                $Handler=New-Object System.Net.Http.HttpClientHandler
                $Handler.UseProxy=$false; $Handler.AllowAutoRedirect=$false
                $script:ZgV8RouterClient=New-Object System.Net.Http.HttpClient -ArgumentList $Handler
                $script:ZgV8RouterClient.Timeout=[TimeSpan]::FromSeconds(3)
            }
            $script:ZgV8RouterTask=$script:ZgV8RouterClient.GetAsync('http://127.0.0.1:4141/health',[System.Net.Http.HttpCompletionOption]::ResponseHeadersRead)
        }
    } catch { $script:ZgV8RouterResult='FAILED'; $script:ZgV8RouterCompleted=$Now; $script:ZgV8RouterTask=$null }
    if ($null -eq $script:ZgV8RouterCompleted -or ($Now-$script:ZgV8RouterCompleted).TotalSeconds -gt 90) { return (New-ZgHealthRow 'AI Router' '응답 확인 중·지연' 'WARNING') }
    if ($script:ZgV8RouterResult -eq 'OK') { return (New-ZgHealthRow 'AI Router' 'Health HTTP 응답' 'OK' '하위 모델 동작 미검증') }
    return (New-ZgHealthRow 'AI Router' 'Health 응답 실패' 'WARNING' '' 'LOCAL_HEALTH_CHECK_FAILED')
}

# ZGMINI_COMPONENT_HEALTH_V9
function Get-ZgV8ReceiptIndex {
    $Now=[datetime]::UtcNow
    if (($Now-$script:ZgV8ReceiptAt).TotalSeconds -lt 120) { return $script:ZgV8ReceiptCache }
    $script:ZgV8ReceiptAt=$Now; $script:ZgV8ReceiptCache=@()
    try {
        $Dir=Join-Path $Root 'automation\pc-watchdog\independent-cas-receipts'
        $Files=@(Get-ChildItem -LiteralPath $Dir -File -Filter 'independent-job-*.json' -ErrorAction Stop | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 200)
        $script:ZgV8ReceiptCache=@(foreach ($File in $Files) {
            if ($File.Length -gt 524288) { continue }
            try {
                $R=Read-MonitorRecord $File.FullName
                if ($R -and $R.Value.issueNumber -gt 0 -and $R.Value.code) { $R }
            } catch { continue }
        })
    } catch { $script:ZgV8ReceiptCache=@() }
    return $script:ZgV8ReceiptCache
}
function Get-ZgV9Latest($Receipts,[string]$Pattern) {
    $MatchesFound=@(foreach ($R in $Receipts) {
        if ([string]$R.Value.code -notmatch $Pattern) { continue }
        try {
            if (!$R.Value.at) { continue }
            $At=([DateTimeOffset]$R.Value.at).UtcDateTime
            if ($At -gt [datetime]::UtcNow.AddSeconds(5)) { continue }
            [pscustomobject]@{At=$At;Value=$R.Value}
        } catch { continue }
    })
    $MatchesFound | Sort-Object @{Expression='At';Descending=$true},@{Expression={if ($_.Value.status -in @('PASS','SUCCEEDED')) {0} else {1}};Descending=$true} | Select-Object -First 1
}

# #6737: registered operation ledger observations, not file-level validation.
# No HTTP, new processes, ledger writes, inference, or changes to execution admission.
$script:ZgLedgerScan=$null
$script:ZgLedgerFailure=''
function Convert-ZgLedgerEvidence($Ledger,[string]$FileName,$Registered,[datetime]$Now) {
    $R=$Ledger.report
    if (!$R -or $R.schema -cne 'ZGMINI_PC_RESULT_V1' -or
        $Ledger.payloadSha -cnotmatch '^[a-f0-9]{64}$' -or
        $R.requestId -cnotmatch '^[a-z0-9][a-z0-9-]{7,79}$' -or
        $FileName -cne ($R.requestId+'.json') -or
        $R.jobId -cnotmatch '^run-[0-9]{1,20}-[0-9]+-seat-[1-6]$' -or
        $R.controlRepository -cne 'ansqhd5774-Choi/zgmini-pc-control' -or
        $R.controlSourceSha -cnotmatch '^[a-f0-9]{40}$' -or
        $R.operation -cnotmatch '^[a-z0-9][a-z0-9-]{0,99}$' -or
        !$Registered.ContainsKey([string]$R.operation) -or
        $R.status -cnotin @('PASS','FAIL','BLOCKED','STATE_UNKNOWN') -or
        $R.code -cnotmatch '^[A-Z0-9_]{1,100}$') { return $null }
    $Stamp=[datetimeoffset]::MinValue
    # Windows PowerShell retains JSON date strings; newer pwsh may parse them.
    if ($R.finishedAt -is [datetimeoffset]) { $Stamp=$R.finishedAt }
    elseif ($R.finishedAt -is [datetime]) {
        if ($R.finishedAt.Kind -eq [DateTimeKind]::Unspecified) { return $null }
        $Stamp=[datetimeoffset]$R.finishedAt
    } elseif ($R.finishedAt -is [string] -and $R.finishedAt -cmatch '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,7})?(Z|[+-]\d{2}:\d{2})$') {
        if (![datetimeoffset]::TryParse([string]$R.finishedAt,[ref]$Stamp)) { return $null }
    } else { return $null }
    if ($Stamp.UtcDateTime -gt $Now.AddSeconds(5)) { return $null }
    $Actual=if ($R.actualExecutionSha -cmatch '^[a-f0-9]{40}$') {[string]$R.actualExecutionSha} else {''}
    $ClineProof=$false
    if ($R.operation -ceq 'cline-fixed-communication' -and $R.status -ceq 'PASS' -and
        $R.code -ceq 'CLINE_FIXED_COMMUNICATION_VERIFIED' -and
        $Actual -ceq $R.controlSourceSha -and $R.result.status -ceq 'PASS' -and
        $R.result.code -ceq $R.code -and $R.result.clineMessageSent -is [bool] -and
        $R.result.clineMessageSent -eq $true -and
        ($R.result.modelInferenceCalls -is [int] -or $R.result.modelInferenceCalls -is [long]) -and $R.result.modelInferenceCalls -eq 1 -and
        ($R.result.exitCode -is [int] -or $R.result.exitCode -is [long]) -and $R.result.exitCode -eq 0 -and
        ($R.result.toolCalls -is [int] -or $R.result.toolCalls -is [long]) -and $R.result.toolCalls -eq 0 -and
        ($R.operationalWrites -is [int] -or $R.operationalWrites -is [long]) -and $R.operationalWrites -eq 0 -and
        ($R.providerCalls -is [int] -or $R.providerCalls -is [long]) -and $R.providerCalls -eq 0 -and
        ($R.d1Writes -is [int] -or $R.d1Writes -is [long]) -and $R.d1Writes -eq 0) { $ClineProof=$true }
    [pscustomobject]@{Operation=[string]$R.operation;Status=[string]$R.status;Code=[string]$R.code;
        At=$Stamp.UtcDateTime;ControlSha=[string]$R.controlSourceSha;ActualSha=$Actual;
        ClineProof=$ClineProof}
}
function Select-ZgLedgerLatest($Old,$New) {
    if (!$Old -or $New.At -gt $Old.At) { return $New }
    if ($New.At -eq $Old.At) {
        # Equal timestamps cannot make a non-success disappear behind PASS.
        if ($Old.Status -eq 'PASS' -and $New.Status -ne 'PASS') { return $New }
        if ($Old.Status -eq 'PASS' -and $New.Status -eq 'PASS' -and $Old.ClineProof -and !$New.ClineProof) { return $New }
    }
    return $Old
}
function New-ZgLedgerAggregate($Registered,[string]$ControllerSha) {
    [pscustomobject]@{Registered=$Registered;ControllerSha=$ControllerSha;Operations=@{};Valid=0}
}
function Add-ZgLedgerEvidence($Aggregate,$Evidence) {
    if (!$Evidence) { return }
    $Aggregate.Valid++
    $Key=$Evidence.Operation
    if (!$Aggregate.Operations.ContainsKey($Key)) {
        $Aggregate.Operations[$Key]=[pscustomobject]@{Latest=$null;Current=$null;Pass=$null;ClinePass=$null}
    }
    $Item=$Aggregate.Operations[$Key]
    $Item.Latest=Select-ZgLedgerLatest $Item.Latest $Evidence
    if ($Evidence.ControlSha -ceq $Aggregate.ControllerSha) {
        $Item.Current=Select-ZgLedgerLatest $Item.Current $Evidence
    }
    if ($Evidence.Status -ceq 'PASS') {
        $Item.Pass=Select-ZgLedgerLatest $Item.Pass $Evidence
        if ($Evidence.ClineProof) { $Item.ClinePass=Select-ZgLedgerLatest $Item.ClinePass $Evidence }
    }
}
function Get-ZgLedgerCounts($Aggregate) {
    $Rows=@($Aggregate.Operations.Values)
    [pscustomobject]@{
        Total=$Aggregate.Registered.Count;Observed=$Aggregate.Operations.Count
        EverPass=@($Rows | Where-Object {$_.Pass}).Count
        CurrentPass=@($Rows | Where-Object {$_.Current -and $_.Current.Status -eq 'PASS'}).Count
        CurrentNonPass=@($Rows | Where-Object {$_.Current -and $_.Current.Status -ne 'PASS'}).Count
        Valid=$Aggregate.Valid
    }
}
function Test-ZgLedgerDirectory([string]$Path) {
    try {
        $D=Get-Item -LiteralPath $Path -ErrorAction Stop
        for (; $null -ne $D; $D=$D.Parent) {
            # .Parent returns a native DirectoryInfo, not necessarily a
            # provider-decorated Get-Item object with PSIsContainer.
            if ($D -isnot [IO.DirectoryInfo] -or !$D.Exists -or
                !($D.Attributes -band [IO.FileAttributes]::Directory) -or
                ($D.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
        }
        return $true
    } catch { return $false }
}
function Read-ZgLedgerEvidenceFile($File,$Registered,[datetime]$Now) {
    try {
        $Before=Get-Item -LiteralPath $File.FullName -ErrorAction Stop
        if ($Before.PSIsContainer -or $Before.Length -le 0 -or $Before.Length -gt 4194304 -or
            ($Before.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $null }
        $Raw=Get-Content -LiteralPath $Before.FullName -Raw -Encoding UTF8 -ErrorAction Stop
        $After=Get-Item -LiteralPath $Before.FullName -ErrorAction Stop
        if ($After.Length -ne $Before.Length -or $After.LastWriteTimeUtc -ne $Before.LastWriteTimeUtc -or
            ($After.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $null }
        Convert-ZgLedgerEvidence ($Raw | ConvertFrom-Json -ErrorAction Stop) $Before.Name $Registered $Now
    } catch { return $null }
}
function Get-ZgLedgerCoverage {
    $Now=[datetime]::UtcNow
    $Stage='LEDGER_CONTEXT_READ_FAILED'
    $script:ZgLedgerFailure=''
    try {
        $Control=Join-Path $Root 'automation\pc-control'
        $Dir=Join-Path $Control 'ledger'
        $HostRecord=Read-MonitorRecord (Join-Path $Control 'host.json')
        $PolicyRecord=Read-MonitorRecord (Join-Path $Control 'config\operations.json')
        if (!$HostRecord) { $Stage='LEDGER_HOST_UNREADABLE';throw $Stage }
        if (!$PolicyRecord) { $Stage='LEDGER_POLICY_UNREADABLE';throw $Stage }
        if ($HostRecord.Value.controllerSourceSha -cnotmatch '^[a-f0-9]{40}$') {
            $Stage='LEDGER_HOST_SOURCE_UNVERIFIED';throw $Stage
        }
        if (!(Test-ZgLedgerDirectory $Dir)) { $Stage='LEDGER_DIRECTORY_UNSAFE_OR_UNREADABLE';throw $Stage }
        $Stage='LEDGER_REGISTRY_UNVERIFIED'
        $Registered=@{}
        foreach ($P in $PolicyRecord.Value.operations.PSObject.Properties) {
            if ($P.Value.grade -ceq 'A' -and $P.Name -cmatch '^[a-z0-9][a-z0-9-]{0,99}$') { $Registered[$P.Name]=$true }
        }
        if (!$Registered.Count) { throw 'LEDGER_REGISTRY_EMPTY' }
        $Stage='LEDGER_INVENTORY_FAILED'
        $Key=$HostRecord.Key+'|'+$PolicyRecord.Key+'|'+$HostRecord.Value.controllerSourceSha
        $S=$script:ZgLedgerScan
        if (!$S -or $S.Key -cne $Key -or ($S.Complete -and ($Now-$S.CompletedAt).TotalSeconds -ge 120)) {
            $Files=@(Get-ChildItem -LiteralPath $Dir -File -Filter '*.json' -ErrorAction Stop |
                Where-Object {$_.Name -cmatch '^[a-z0-9][a-z0-9-]{7,79}\.json$'} |
                Sort-Object @{Expression='LastWriteTimeUtc';Descending=$true},Name)
            $Total=$Files.Count
            $S=[pscustomobject]@{Key=$Key;Aggregate=(New-ZgLedgerAggregate $Registered $HostRecord.Value.controllerSourceSha);
                Files=@($Files | Select-Object -First 2000);Total=$Total;Index=0;Rejected=0;
                Complete=$false;CompletedAt=$null;Truncated=($Total -gt 2000)}
            $script:ZgLedgerScan=$S
        }
        $Stage='LEDGER_SCAN_FAILED'
        if (!$S.Complete) {
            # Incremental, bounded work per UI refresh; no raw result payload retained.
            $Clock=[Diagnostics.Stopwatch]::StartNew()
            $Batch=0
            while ($S.Index -lt $S.Files.Count -and $Batch -lt 200 -and ($Batch -eq 0 -or $Clock.ElapsedMilliseconds -lt 300)) {
                $E=Read-ZgLedgerEvidenceFile $S.Files[$S.Index] $S.Aggregate.Registered $Now
                if ($E) { Add-ZgLedgerEvidence $S.Aggregate $E } else { $S.Rejected++ }
                $S.Index++;$Batch++
            }
            if ($S.Index -eq $S.Files.Count) {
                $S.Complete=$true;$S.CompletedAt=[datetime]::UtcNow;$S.Files=@()
            }
        }
        return $S
    } catch {
        $script:ZgLedgerFailure=$Stage
        $script:ZgLedgerScan=$null
        return $null
    }
}
function Get-ZgLedgerCoverageRow($Coverage) {
    if (!$Coverage) { return (New-ZgHealthRow 'A급 실행 증거' '원장 조회 미확인' 'WARNING' '' $script:ZgLedgerFailure) }
    $C=Get-ZgLedgerCounts $Coverage.Aggregate
    $Status="현행 PASS $($C.CurrentPass)/$($C.Total) | 과거 포함 PASS $($C.EverPass)/$($C.Total)"
    $Detail="관찰 $($C.Observed)/$($C.Total) | 현행 비성공 $($C.CurrentNonPass) | 원장 $($Coverage.Index)/$($Coverage.Total) | 유효 $($C.Valid) | 제외 $($Coverage.Rejected)"
    if (!$Coverage.Complete -or $Coverage.Truncated) {
        return (New-ZgHealthRow 'A급 실행 증거' ($Status+' | 부분 조사') 'WARNING' $Detail)
    }
    # Execution history is not an availability probe or a file-level proof.
    return (New-ZgHealthRow 'A급 실행 증거' ($Status+' | '+$Detail) 'OBSERVED')
}
function Get-ZgV8ReceiptRow($Row,$Coverage) {
    if ($Row.Category -in @('FAULT','OFF')) { return $Row }
    if ($Row.Name -eq 'MCP') {
        return (New-ZgHealthRow $Row.Name ($Row.Status+' | 세션 미검증') $Row.Category $Row.Detail $Row.Code)
    }
    if ($Row.Name -eq 'Controller Runner') {
        $Label=$Row.Status
        if ($Row.Detail) { $Label+=' | '+$Row.Detail }
        return (New-ZgHealthRow $Row.Name $Label $Row.Category '' $Row.Code)
    }
    if ($Row.Name -in @('조회기','검증 관련 모듈')) {
        # File-name inventory alone is neither successful execution nor a fault.
        if ($Row.Status -notmatch '^[1-9][0-9]*개') { return $Row }
        return (New-ZgHealthRow $Row.Name ($Row.Status+' | 파일별 검증 미판정') 'OBSERVED')
    }
    if ($Row.Name -ne 'Cline') { return $Row }
    if ($Row.Category -eq 'WARNING') { return $Row }
    $Item=if ($Coverage) {$Coverage.Aggregate.Operations['cline-fixed-communication']} else {$null}
    if (!$Item) { return (New-ZgHealthRow 'Cline' $Row.Status 'WARNING' '모델 통신 원장 미확인') }
    $Last=$Item.Latest
    $Current=$Item.Current
    if ($Current -and ($Current.Status -ne 'PASS' -or !$Current.ClineProof)) {
        return (New-ZgHealthRow 'Cline' $Row.Status 'WARNING' '현행 통신 비성공 또는 증거 불충분' $Current.Code)
    }
    if (!$Coverage.Complete -or $Coverage.Truncated) {
        return (New-ZgHealthRow 'Cline' $Row.Status 'WARNING' '통신 기록 부분 조사 중' $Last.Code)
    }
    if ($Last.Status -ne 'PASS' -or !$Last.ClineProof) {
        $Category=if ($Current) {'WARNING'} else {'HISTORICAL'}
        return (New-ZgHealthRow 'Cline' $Row.Status $Category '최신 관측 통신 기록 비성공 또는 증거 불충분' $Last.Code)
    }
    $When=$Last.At.ToLocalTime().ToString('MM-dd HH:mm')
    $Version=if ($Last.ControlSha -ceq $Coverage.Aggregate.ControllerSha) {'현행 버전'} else {'과거 버전·현행 미검증'}
    return (New-ZgHealthRow 'Cline' ($Row.Status+" | 통신 PASS 기록 $When | $Version") 'OBSERVED')
}
# END_ZGMINI_COMPONENT_HEALTH_V9

# #6737: current lane health is separate from the last historical event.
function Get-ZgHandoffPollRow($Current,$Historical,[bool]$CurrentFilePresent=$false,[datetime]$Now=[datetime]::UtcNow) {
    $Name='인수인계'
    if (!$Current -and !$CurrentFilePresent) {
        return (Get-ZgV8StatusRow $Name $Historical 240 $true $Now)
    }
    if (!$Current -or $Current.Value.schema -ne 'ZGMINI_HANDOFF_POLL_STATUS_V1') {
        return (New-ZgHealthRow $Name '현재 조회 기록 미확인' 'WARNING')
    }
    $V=$Current.Value
    $Stamp=[datetimeoffset]::MinValue
    if (![datetimeoffset]::TryParse([string]$V.at,[ref]$Stamp)) {
        return (New-ZgHealthRow $Name '현재 조회 시각 미확인' 'WARNING')
    }
    $Age=($Now-$Stamp.UtcDateTime).TotalSeconds
    $FileAge=($Now-$Current.Modified).TotalSeconds
    if ($Age -lt -5 -or $Age -gt 240 -or $FileAge -lt -5 -or $FileAge -gt 240) {
        return (New-ZgHealthRow $Name '현재 조회 기록 지연' 'WARNING' ('기록 {0}초 전' -f [math]::Round($Age)))
    }
    $Code=Get-MonitorText $V.code 90
    if (!$Code) { return (New-ZgHealthRow $Name '현재 조회 코드 미확인' 'WARNING') }
    $Detail='기록 {0}초 전' -f [math]::Round([math]::Max(0,$Age))
    if ($V.phase) { $Detail+=' | '+(Get-MonitorText $V.phase 40) }
    if ($V.issueNumber -gt 0) { $Detail+=' | #'+$V.issueNumber }
    if ($Historical -and $Historical.Value.code) {
        $Detail+=' | 이전 이벤트: '+(Get-MonitorText $Historical.Value.code 90)
    }
    switch ([string]$V.status) {
        'IDLE' {
            if ($Code -eq 'HANDOFF_NO_REQUEST') { return (New-ZgHealthRow $Name '요청 없음·대기' 'WAIT' $Detail $Code) }
        }
        'WAITING' {
            if ($Code -eq 'HANDOFF_TRANSITION_DEFERRED') { return (New-ZgHealthRow $Name '전환 대기' 'WAIT' $Detail $Code) }
        }
        'RUNNING' { return (New-ZgHealthRow $Name '실행 보고' 'RUNNING' $Detail $Code) }
        'PROCESSED' { return (New-ZgHealthRow $Name '처리 보고' 'OBSERVED' $Detail $Code) }
        'BLOCKED' { return (New-ZgHealthRow $Name '현재 차단·실패' 'FAULT' $Detail $Code) }
        'UNKNOWN' { return (New-ZgHealthRow $Name '현재 결과 미확정' 'WARNING' $Detail $Code) }
    }
    return (New-ZgHealthRow $Name '현재 상태 미확정' 'WARNING' $Detail $Code)
}

function Get-ZgV5Rows($Snapshot) {
    $BaseRows=@(Get-ZgV8BaseRows $Snapshot)
    try {
        $Coverage=Get-ZgLedgerCoverage
        $Watchdog=Read-MonitorRecord (Join-Path $Root 'automation\pc-watchdog\STATUS.json')
        foreach ($Row in $BaseRows) {
            switch ($Row.Name) {
                'Standby' { Get-ZgV8Standby $Watchdog $Snapshot.Tasks }
                'AI Router' { Get-ZgV8RouterHealth }
                default { Get-ZgV8ReceiptRow $Row $Coverage }
            }
        }
        Get-ZgLedgerCoverageRow $Coverage
        foreach ($Entry in @(
            @{Name='설치 복구 실행기';File='INSTALLED_RECOVERY_STATUS.json';Limit=240;Event=$false},
            @{Name='독립 CAS';File='INDEPENDENT_CAS_STATUS.json';Limit=240;Event=$false}
        )) {
            $Record=Read-MonitorRecord (Join-Path $Root ('automation\pc-watchdog\'+$Entry.File))
            Get-ZgV8StatusRow $Entry.Name $Record $Entry.Limit $Entry.Event
        }
        $HandoffPollPath=Join-Path $Root 'automation\pc-watchdog\HANDOFF_POLL_STATUS.json'
        $HandoffPoll=Read-MonitorRecord $HandoffPollPath
        $HandoffHistory=Read-MonitorRecord (Join-Path $Root 'automation\pc-watchdog\HANDOFF_STATUS.json')
        Get-ZgHandoffPollRow $HandoffPoll $HandoffHistory (Test-Path -LiteralPath $HandoffPollPath)
    } catch {
        # Preserve existing rows if an added check fails, with explicit warning.
        $BaseRows
        New-ZgHealthRow 'V8 추가 검사' '조회 실패' 'WARNING'
    }
}
# END_ZGMINI_COMPONENT_HEALTH_V8
function Get-ZgV5Summary($Rows) {
    $Counts = @{}
    foreach ($K in @('OK','RUNNING','WAIT','OFF','FAULT','WARNING','HISTORICAL','OBSERVED')) {
        $Counts[$K] = @($Rows | Where-Object { $_.Category -eq $K }).Count
    }
    return $Counts
}
# ZGMINI_COMPONENT_HEALTH_V6
function Show-ZgComponentHealth($Snapshot) {
    try {
        $Severity = @{FAULT=0;HISTORICAL=1;WARNING=2;OK=3;RUNNING=4;WAIT=5;OFF=6;OBSERVED=7}
        $Rows = @(Get-ZgV5Rows $Snapshot | Group-Object Name | ForEach-Object {
            $_.Group | Sort-Object { $Severity[$_.Category] } | Select-Object -First 1
        })
        $Counts = Get-ZgV5Summary $Rows
        $Schedules = @($Snapshot.ScheduledTasks | Where-Object { $null -ne $_ })
        $ScheduleFailures = @($Schedules | Where-Object {
            $_.State -notin @('Disabled','Running') -and $null -ne $_.LastResult -and $_.LastResult -ne 0
        })
        Write-Host '[자동화 시스템 운영 상태]' -ForegroundColor Cyan
        Write-Host ('장애 {0} | 주의 {1} | 과거 장애 {2} | 예약 결과 확인 {3}' -f $Counts.FAULT,$Counts.WARNING,$Counts.HISTORICAL,$ScheduleFailures.Count) -ForegroundColor $(if ($Counts.FAULT) {'Red'} elseif ($Counts.WARNING -or $Counts.HISTORICAL -or $ScheduleFailures.Count) {'Yellow'} else {'Green'})
        Write-Host ('정상 보고 {0} | 실행 {1} | 대기 {2} | OFF {3} | 관찰 {4}' -f $Counts.OK,$Counts.RUNNING,$Counts.WAIT,$Counts.OFF,$Counts.OBSERVED)
        $Order = @{FAULT=0;HISTORICAL=1;WARNING=2;OK=3;RUNNING=4;WAIT=5;OFF=6;OBSERVED=7}
        foreach ($Row in ($Rows | Sort-Object { $Order[$_.Category] })) {
            $Color = Get-ZgHealthColor $Row.Category
            $Duration = Get-ZgObservationDuration $Row
            $Line = (Format-ZgHealthName $Row.Name) + ': ' + $Row.Status
            if ($Duration) { $Line += ' | ' + $Duration }
            Write-Host $Line -ForegroundColor $Color
            if ($Row.Category -in @('FAULT','WARNING','HISTORICAL') -and ($Row.Detail -or $Row.Code)) {
                if ($Row.Detail) { Write-Host ('  ' + $Row.Detail) -ForegroundColor $Color }
                if ($Row.Code) { Write-Host ('  ' + $Row.Code) -ForegroundColor $Color }
            }
        }
        $Running = @($Schedules | Where-Object State -eq 'Running').Count
        $Ready = @($Schedules | Where-Object State -eq 'Ready').Count
        $Off = @($Schedules | Where-Object State -eq 'Disabled').Count
        $Other = $Schedules.Count - $Running - $Ready - $Off
        Write-Host ('[예약 작업] 전체 {0} | 실행 {1} | 대기 {2} | OFF {3} | 기타 {4}' -f $Schedules.Count,$Running,$Ready,$Off,$Other) -ForegroundColor Cyan
        if (!$Schedules.Count) { Write-Host '  예약 작업 조회 근거 없음' -ForegroundColor Yellow }
        foreach ($Task in $ScheduleFailures) {
            $Last = if ($Task.LastRun) { ([datetime]$Task.LastRun).ToString('MM-dd HH:mm') } else { '미확인' }
            Write-Host ('  {0} | 결과 {1} | {2}' -f ($Task.Name -replace '^ZGMINI-PC-',''),$Task.LastResult,$Last) -ForegroundColor Yellow
        }
        Write-Host '관찰=기능 미검증 | 장애 관측 시간=모니터 시작 이후' -ForegroundColor DarkGray
        Write-Host ''
    } catch { Write-Host ('[운영 상태판 오류] ' + $_.Exception.Message) -ForegroundColor Yellow }
}
# END_ZGMINI_COMPONENT_HEALTH_V6
# END_ZGMINI_COMPONENT_HEALTH_V5

# END_ZGMINI_COMPONENT_HEALTH_V2

# ZGMINI_PROVIDER_HEALTH_6837: independent read-only observation, no provider calls.
function Convert-ZgProviderTime($Value) {
    try {
        if ($Value -is [int] -or $Value -is [long]) {
            if ($Value -le 0) { return $null }
            return [DateTimeOffset]::FromUnixTimeMilliseconds([long]$Value)
        }
        if ($Value -is [string] -and $Value -match '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$') {
            return [DateTimeOffset]::Parse($Value,[Globalization.CultureInfo]::InvariantCulture)
        }
    } catch {}
    return $null
}
function Convert-ZgFunctionalSummary($Value,[DateTimeOffset]$Now=[DateTimeOffset]::UtcNow) {
    if ($null -eq $Value -or $Value.version -ne 1 -or $Value.source -cne 'PC_FUNCTIONAL_PROVIDER_V1' -or $Value.inventoryComplete -isnot [bool] -or !$Value.inventoryComplete) { return $null }
    $at=Convert-ZgProviderTime $Value.observedAt
    if ($null -eq $at -or $at -gt $Now -or ($Now-$at).TotalSeconds -gt 7200) { return $null }
    foreach ($line in @($Value.api,$Value.http)) {
        if ($null -eq $line) { return $null }
        foreach ($key in @('normal','failed','partial','unknown','total')) {
            $n=$line.$key
            if (($n -isnot [int] -and $n -isnot [long]) -or $n -lt 0 -or $n -gt 128) { return $null }
        }
        if ($line.total -le 0 -or ($line.normal+$line.failed+$line.partial+$line.unknown) -ne $line.total) { return $null }
    }
    return [pscustomobject]@{At=$at;Api=$Value.api;Http=$Value.http}
}
function Convert-ZgTransportAlerts($Value,[DateTimeOffset]$Now=[DateTimeOffset]::UtcNow) {
    $unavailable=[pscustomobject]@{Status='UNAVAILABLE';Active=@();Recovered=@()}
    if ($null -eq $Value -or $Value.communicationVersion -ne 1 -or $null -eq $Value.active -or $null -eq $Value.communicationSeen) { return $unavailable }
    $active=@();$recovered=@();$invalid=$false
    foreach ($p in $Value.active.PSObject.Properties) {
        if ($p.Name -cnotmatch '^([a-z0-9-]+(?:\.[a-z0-9-]+)+):([a-f0-9]{32})$') { $invalid=$true;continue }
        $hostName=$Matches[1];$route=$Matches[2];$v=$p.Value
        $seen=$Value.communicationSeen.PSObject.Properties[$p.Name]
        $first=Convert-ZgProviderTime $v.since;$last=Convert-ZgProviderTime $v.lastSeen
        if ($null -eq $first -or $null -eq $last -or $first -gt $last -or $last -gt $Now -or $v.label -cne $hostName -or !$seen -or $seen.Value.outcome -cne 'FAILED' -or $seen.Value.at -ne $v.lastSeen) { $invalid=$true;continue }
        $code=if ($v.detail -is [string] -and $v.detail -cmatch '^(?:[45]\d\d|NETWORK_ERROR|TIMEOUT)(?:, (?:[45]\d\d|NETWORK_ERROR|TIMEOUT))*$') {$v.detail} else {'CODE_UNVERIFIED'}
        $active+=[pscustomobject]@{HostName=$hostName;Route=$route;Code=$code;First=$first;Last=$last;Seconds=[long][Math]::Floor(($Now-$first).TotalSeconds)}
    }
    $starts=@{}
    foreach ($e in @($Value.events | Select-Object -Last 200)) {
        if ($e.status -cnotin @('COMMUNICATION_FAILED','COMMUNICATION_RECOVERED') -or $e.key -isnot [string] -or $e.key -cnotmatch '^([a-z0-9-]+(?:\.[a-z0-9-]+)+):([a-f0-9]{32})$') {continue}
        $hostName=$Matches[1];$route=$Matches[2];$at=Convert-ZgProviderTime $e.at
        if ($null -eq $at -or $at -gt $Now) {continue}
        if ($e.status -ceq 'COMMUNICATION_FAILED') {$starts[$e.key]=$at;continue}
        $first=$starts[$e.key];$seconds=$null
        if ($null -ne $first -and $first -le $at) {$seconds=[long][Math]::Floor(($at-$first).TotalSeconds)} else {$first=$null}
        $recovered+=[pscustomobject]@{HostName=$hostName;Route=$route;Code='CODE_UNVERIFIED';First=$first;Last=$at;Seconds=$seconds}
        $starts.Remove($e.key)
    }
    return [pscustomobject]@{Status=$(if($invalid){'PARTIAL'}else{'OBSERVED'});Active=$active;Recovered=@($recovered | Sort-Object Last -Descending | Select-Object -First 5)}
}
function Get-ZgTransportAlerts {
    try {
        $file=Join-Path $Root 'data\pc-writer\data-alert-state.json'
        $item=Get-Item -LiteralPath $file -ErrorAction Stop
        if ($item.PSIsContainer -or $item.Length -gt 8MB -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or !(Test-ZgLedgerDirectory $item.Directory.FullName)) { throw 'UNSAFE_STATE' }
        $length=$item.Length;$ticks=$item.LastWriteTimeUtc.Ticks
        $value=Get-Content -LiteralPath $file -Raw -Encoding UTF8 -ErrorAction Stop | ConvertFrom-Json -ErrorAction Stop
        $after=Get-Item -LiteralPath $file -ErrorAction Stop
        if ($after.Length -ne $length -or $after.LastWriteTimeUtc.Ticks -ne $ticks) {throw 'STATE_CHANGED'}
        return Convert-ZgTransportAlerts $value
    } catch {return Convert-ZgTransportAlerts $null}
}
function Get-ZgProviderPublicState {
    $now=[DateTimeOffset]::UtcNow
    if (!$script:ZgProviderQuery) {
        $script:ZgProviderQuery=@{Client=$null;Task=$null;Data=$null;Attempt=[DateTimeOffset]::MinValue;Status='INITIALIZING';Started=$null}
    }
    $s=$script:ZgProviderQuery
    try {
        if ($s.Task -and $s.Task.IsCompleted) {
            try {
                $raw=$s.Task.GetAwaiter().GetResult()
                if ($raw.Length -gt 65536) {throw 'RESPONSE_TOO_LARGE'}
                $summary=Convert-ZgFunctionalSummary (($raw | ConvertFrom-Json -ErrorAction Stop).functional) $now
                if (!$summary) {throw 'FUNCTIONAL_RESPONSE_UNVERIFIED'}
                $s.Data=$summary;$s.Status='OK'
            } catch {$s.Status='MONITOR_QUERY_FAILED';$s.Data=$null}
            finally {$s.Task=$null}
        }
        if (!$s.Task -and ($now-$s.Attempt).TotalSeconds -ge 60) {
            $s.Attempt=$now
            if (!$s.Client) {
                Add-Type -AssemblyName System.Net.Http -ErrorAction Stop
                $handler=New-Object System.Net.Http.HttpClientHandler
                $handler.AllowAutoRedirect=$false
                $s.Client=[System.Net.Http.HttpClient]::new($handler)
                $s.Client.Timeout=[TimeSpan]::FromSeconds(5)
                $s.Client.MaxResponseContentBufferSize=65536
            }
            $s.Task=$s.Client.GetStringAsync('https://zgmini.kr/api/api-connection-health')
            $s.Started=$now
            if (!$s.Data) {$s.Status='QUERYING'}
        }
    } catch {$s.Status='MONITOR_QUERY_FAILED';$s.Data=$null;$s.Task=$null}
    if ($s.Data -and (($now-$s.Data.At).TotalSeconds -gt 7200 -or $s.Data.At -gt $now)) {$s.Data=$null;$s.Status='SOURCE_STALE'}
    return [pscustomobject]@{Status=$s.Status;Data=$s.Data}
}
function Format-ZgProviderTime($Value) {
    if ($null -eq $Value) {return '미확인'}
    return $Value.ToLocalTime().ToString('yyyy-MM-dd HH:mm:ss zzz')
}

# Read only fixed snapshot keys in a bounded child process. No DB initialization.
function Get-ZgFunctionalLocalState($Public) {
    if (!$Public.Data) {return [pscustomobject]@{Status='PUBLIC_UNVERIFIED';Rows=@()}}
    $key=$Public.Data.At.ToUniversalTime().ToString('o')
    if (!$script:ZgLocalProvider) {$script:ZgLocalProvider=@{Key='';Result=$null;Process=$null;Out=$null;Err=$null;Started=$null;Attempt=[DateTimeOffset]::MinValue}}
    $s=$script:ZgLocalProvider;$now=[DateTimeOffset]::UtcNow
    $pending=[pscustomobject]@{Status='LOCAL_QUERY_PENDING';Rows=@()}
    try {
        if ($s.Process) {
            if ($s.Process.HasExited -and $s.Out.IsCompleted -and $s.Err.IsCompleted) {
                try {
                    $raw=$s.Out.GetAwaiter().GetResult()
                    if ($s.Process.ExitCode -ne 0 -or $raw.Length -gt 262144) {throw 'LOCAL_QUERY_FAILED'}
                    $v=$raw | ConvertFrom-Json -ErrorAction Stop
                    if ($v.status -cne 'VERIFIED') {throw 'LOCAL_EVIDENCE_UNVERIFIED'}
                    $s.Result=$v
                } catch {$s.Result=[pscustomobject]@{Status='LOCAL_EVIDENCE_UNVERIFIED';Rows=@()}}
                finally {$s.Process.Dispose();$s.Process=$null;$s.Out=$null;$s.Err=$null}
            } elseif (($now-$s.Started).TotalSeconds -ge 5) {
                try {if (!$s.Process.HasExited) {$s.Process.Kill()}} catch {}
                $s.Process.Dispose();$s.Process=$null;$s.Out=$null;$s.Err=$null
                $s.Result=[pscustomobject]@{Status='LOCAL_QUERY_TIMEOUT';Rows=@()}
            }
        }
        if (!$s.Process -and ($s.Key -ne $key -or ($now-$s.Attempt).TotalSeconds -ge 60)) {
            $s.Key=$key;$s.Result=$null;$s.Attempt=$now
            $node=Join-Path $Root 'runtime\node.exe'
            $db=Join-Path $Root 'data\pc-writer\storage\core.sqlite'
            foreach ($file in @($node,$db)) {
                $i=Get-Item -LiteralPath $file -ErrorAction Stop
                if ($i.PSIsContainer -or ($i.Attributes -band [IO.FileAttributes]::ReparsePoint) -or !(Test-ZgLedgerDirectory $i.Directory.FullName)) {throw 'LOCAL_PATH_UNVERIFIED'}
            }
            $js=@'
const {DatabaseSync}=require('node:sqlite');
const {gunzipSync}=require('node:zlib');
function main(){
 const expected=JSON.parse(process.env.ZG_MONITOR_EXPECTED);
 const now=Date.parse(expected.observedAt);
 const db=new DatabaseSync(process.env.ZG_MONITOR_DB,{readOnly:true});
 try{
 db.exec('PRAGMA query_only=ON; PRAGMA busy_timeout=1000; BEGIN');
 const stmt=db.prepare("SELECT body,stored_at FROM public_feed_snapshots_v1 WHERE kind=? AND feed_key=? AND snapshot_key='current'");
 const decode=r=>{if(!r||typeof r.body!=='string'||r.body.length>32*1024*1024)throw Error();return JSON.parse(r.body.startsWith('gzip:')?gunzipSync(Buffer.from(r.body.slice(5),'base64'),{maxOutputLength:32*1024*1024}).toString('utf8'):r.body)};
 const input=decode(stmt.get('input','functional-provider-evidence-v1')),out=decode(stmt.get('output','functional-connection-health-v1'));
 const counts=['normal','failed','partial','unknown','total'];
 if(!Number.isSafeInteger(now)||input.inventoryComplete!==true||input.publicationEligible!==true||input.historicalAudit===true||Date.parse(input.observedAt)!==now||Date.parse(out.observedAt)!==now||out.version!==1||out.source!=='PC_FUNCTIONAL_PROVIDER_V1'||out.inventoryComplete!==true)throw Error();
 for(const m of ['api','http'])for(const k of counts)if(out[m]?.[k]!==expected[m]?.[k])throw Error();
 const valid=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9._:-]{0,179}$/.test(x);
 const roster=new Map(),proofs=new Map(),rows=[];
 if(!Array.isArray(input.roster)||input.roster.length>256||!Array.isArray(input.evidence)||input.evidence.length>50000)throw Error();
 for(const r of input.roster){
 const k=r.host+'|'+r.method;
 if(!valid(r.host)||!['API','HTTP'].includes(r.method)||!Array.isArray(r.requiredRoles)||!r.requiredRoles.length||r.requiredRoles.some(x=>!valid(x))||new Set(r.requiredRoles).size!==r.requiredRoles.length||roster.has(k)||!['ACTIVE','RETIRED'].includes(r.lifecycle))throw Error();
 if(r.lifecycle==='RETIRED'&&(!['UNRECOVERABLE','OWNER_POLICY','REPLACED'].includes(r.retirementReason)||r.retirementVerified!==true||!Number.isSafeInteger(r.retiredAt)||r.retiredAt<=0||r.retiredAt>now))throw Error();
 roster.set(k,r);
 }
 for(const e of input.evidence){
 const id=e.host+'|'+e.method,r=roster.get(id),k=id+'|'+e.role,old=proofs.get(k);
 if(!r||!r.requiredRoles.includes(e.role)||!['NORMAL','FAILED','PARTIAL','UNKNOWN'].includes(e.verdict)||!Number.isSafeInteger(e.observedAt)||e.observedAt<=0||e.observedAt>now||!Number.isSafeInteger(e.validThrough)||e.validThrough<e.observedAt)throw Error();
 if(old&&old.observedAt===e.observedAt&&(old.verdict!==e.verdict||old.validThrough!==e.validThrough||old.outputVerified!==e.outputVerified))throw Error();
 if(!old||old.observedAt<e.observedAt)proofs.set(k,e);
 }
 const replay={api:{normal:0,failed:0,partial:0,unknown:0,total:0},http:{normal:0,failed:0,partial:0,unknown:0,total:0}};
 for(const [id,r] of roster){
 if(r.lifecycle!=='ACTIVE')continue;
 const roles=r.requiredRoles.map(role=>{
 const e=proofs.get(id+'|'+role);
 const code=!e?'MISSING_ROLE_EVIDENCE':e.validThrough<now?'EVIDENCE_EXPIRED':e.verdict==='NORMAL'&&e.outputVerified!==true?'OUTPUT_NOT_VERIFIED':e.verdict==='NORMAL'?'NORMAL':'FUNCTIONAL_'+e.verdict;
 const state=['MISSING_ROLE_EVIDENCE','EVIDENCE_EXPIRED','OUTPUT_NOT_VERIFIED'].includes(code)?'UNKNOWN':e.verdict;
 return {role,state,code,observedAt:e?.observedAt??null,validThrough:e?.validThrough??null};
 });
 const states=roles.map(x=>x.state);
 const state=states.every(x=>x==='NORMAL')?'NORMAL':states.includes('PARTIAL')||(states.includes('NORMAL')&&states.includes('FAILED'))?'PARTIAL':states.includes('FAILED')?'FAILED':'UNKNOWN';
 const c=replay[r.method.toLowerCase()];c.total++;c[state.toLowerCase()]++;
 if(state!=='NORMAL')rows.push({host:r.host,method:r.method,state,roles:roles.filter(x=>x.state!=='NORMAL')});
 }
 for(const m of ['api','http'])for(const k of counts)if(replay[m][k]!==out[m][k])throw Error();
 console.log(JSON.stringify({status:'VERIFIED',observedAt:expected.observedAt,rows}));
 }finally{db.close()}
}
try{main()}catch{console.log(JSON.stringify({status:'UNVERIFIED',rows:[]}));process.exitCode=1}
'@
            $info=New-Object System.Diagnostics.ProcessStartInfo
            $info.FileName=$node;$info.Arguments='--no-warnings -'
            $info.UseShellExecute=$false;$info.CreateNoWindow=$true
            $info.RedirectStandardInput=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
            $info.EnvironmentVariables['ZG_MONITOR_DB']=$db
            $info.EnvironmentVariables['ZG_MONITOR_EXPECTED']=(@{observedAt=$key;api=$Public.Data.Api;http=$Public.Data.Http}|ConvertTo-Json -Depth 4 -Compress)
            $info.EnvironmentVariables.Remove('NODE_OPTIONS')
            $proc=New-Object System.Diagnostics.Process;$proc.StartInfo=$info
            try {
                if (!$proc.Start()) {throw 'LOCAL_PROCESS_START_FAILED'}
                $s.Process=$proc;$s.Started=$now
                $s.Out=$proc.StandardOutput.ReadToEndAsync();$s.Err=$proc.StandardError.ReadToEndAsync()
                $proc.StandardInput.Write($js);$proc.StandardInput.Close()
            } catch {try {if (!$proc.HasExited) {$proc.Kill()}} catch {}; $proc.Dispose();$s.Process=$null;throw}
        }
        if ($s.Key -eq $key -and $s.Result) {return $s.Result}
    } catch {return [pscustomobject]@{Status='LOCAL_QUERY_FAILED';Rows=@()}}
    return $pending
}
function Show-ZgFunctionalDetails($Public) {
    $v=Get-ZgFunctionalLocalState $Public
    if ($v.Status -cne 'VERIFIED') {Write-Host ('기능별 상세: '+$v.Status) -ForegroundColor Yellow;return}
    foreach ($row in $v.Rows) {
        $color=if ($row.state -ceq 'FAILED') {'Red'} else {'Yellow'}
        foreach ($role in $row.roles) {
            Write-Host ("{0} | {1} | {2} | {3} | 진단 {4} | 증거 관측 {5}" -f $row.host,$row.method,$role.role,$role.state,$role.code,(Format-ZgProviderTime (Convert-ZgProviderTime $role.observedAt))) -ForegroundColor $color
        }
    }
}

function Show-ZgProviderHealth {
    Write-Host '[외부 데이터 공급자]' -ForegroundColor Cyan
    $public=Get-ZgProviderPublicState
    if ($public.Data) {
        $api=$public.Data.Api
        $http=$public.Data.Http
        Write-Host ("API {0}/{1} | HTTP {2}/{3}" -f $api.normal,$api.total,$http.normal,$http.total)
        Write-Host ("장애 {0} | 부분 {1} | 미확인 {2}" -f ($api.failed+$http.failed),($api.partial+$http.partial),($api.unknown+$http.unknown))
    } else {
        Write-Host ('집계 조회 미확인: '+$public.Status) -ForegroundColor Yellow
    }

    $alerts=Get-ZgTransportAlerts
    if ($alerts.Status -ne 'OBSERVED') {
        Write-Host ('통신 장애 조회 미확인: '+$alerts.Status) -ForegroundColor Yellow
    }
    $providers=@($alerts.Active | Group-Object HostName | Sort-Object Name)
    for ($i=0; $i -lt $providers.Count; $i++) {
        $provider=$providers[$i]
        $codes=@($provider.Group | ForEach-Object {$_.Code -split ',\s*'} | Sort-Object -Unique)
        $codeText=(@($codes | ForEach-Object {
            if ($_ -match '^[45]\d\d$') {'HTTP '+$_}
            elseif ($_ -eq 'CODE_UNVERIFIED') {'오류 코드 미확인'}
            else {$_}
        }) -join ', ')
        Write-Host ("- 장애 {0} | {1} | {2}" -f ($i+1),$provider.Name,$codeText) -ForegroundColor Red
    }
    Write-Host ''
}
# END_ZGMINI_PROVIDER_HEALTH_6837

function Get-ZgV7Frame($Snapshot) {
    $FrameWidth=120
    try { $FrameWidth=[math]::Max(40,$Host.UI.RawUI.WindowSize.Width-1) } catch {}
    Write-Host "ZGmini 전체 PC 작업 모니터 | $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Cyan

    # ZGMINI_GITHUB_RATE_LIMIT_V1

    if (-not (Get-Variable ZgApiMonitor -Scope Script -ErrorAction SilentlyContinue)) {

        $script:ZgApiMonitor = @{
            Data          = $null
            LastSuccess   = $null
            LastAttempt   = [datetime]::MinValue
            Process       = $null
            OutputTask    = $null
            ErrorTask     = $null
            StartedAt     = $null
            Status        = 'INITIALIZING'
            Error         = ''
            RefreshSeconds = 60
            TimeoutSeconds = 10
        }
    }

    $ApiState = $script:ZgApiMonitor
    $ApiNow = Get-Date

    try {

        # Collect completed background request.

        if ($null -ne $ApiState.Process) {

            if (
                $ApiState.Process.HasExited -and
                $ApiState.OutputTask.IsCompleted -and
                $ApiState.ErrorTask.IsCompleted
            ) {

                try {

                    $ApiRaw = $ApiState.OutputTask.GetAwaiter().GetResult()
                    $ApiError = $ApiState.ErrorTask.GetAwaiter().GetResult()

                    if ($ApiState.Process.ExitCode -ne 0) {

                        $ApiState.Status = 'QUERY_FAILED'
                        $ApiState.Error = 'GH_EXIT_' + $ApiState.Process.ExitCode

                    } else {

                        $ApiResult = $ApiRaw | ConvertFrom-Json

                        if (
                            $null -eq $ApiResult.resources.core -or
                            $null -eq $ApiResult.resources.graphql
                        ) {
                            throw 'INVALID_RATE_LIMIT_RESPONSE'
                        }

                        $ApiState.Data = $ApiResult.resources
                        $ApiState.LastSuccess = Get-Date
                        $ApiState.Status = 'OK'
                        $ApiState.Error = ''
                    }

                } finally {

                    $ApiState.Process.Dispose()
                    $ApiState.Process = $null
                    $ApiState.OutputTask = $null
                    $ApiState.ErrorTask = $null
                }

            } elseif (
                ($ApiNow - $ApiState.StartedAt).TotalSeconds -ge
                $ApiState.TimeoutSeconds
            ) {

                try {
                    if (!$ApiState.Process.HasExited) {
                        $ApiState.Process.Kill()
                    }
                } finally {
                    $ApiState.Process.Dispose()
                    $ApiState.Process = $null
                    $ApiState.OutputTask = $null
                    $ApiState.ErrorTask = $null
                    $ApiState.Status = 'QUERY_TIMEOUT'
                    $ApiState.Error = 'TIMEOUT_10_SECONDS'
                }
            }
        }

        # Start a new request only when the cache interval expires.

        if (
            $null -eq $ApiState.Process -and
            ($ApiNow - $ApiState.LastAttempt).TotalSeconds -ge
            $ApiState.RefreshSeconds
        ) {

            $ApiState.LastAttempt = $ApiNow

            $ApiInfo = New-Object System.Diagnostics.ProcessStartInfo

            $ApiInfo.FileName = 'C:\Program Files\GitHub CLI\gh.exe'
            $ApiInfo.Arguments = 'api --hostname github.com rate_limit'
            $ApiInfo.UseShellExecute = $false
            $ApiInfo.CreateNoWindow = $true
            $ApiInfo.RedirectStandardOutput = $true
            $ApiInfo.RedirectStandardError = $true

            $ApiInfo.EnvironmentVariables['GH_PROMPT_DISABLED'] = '1'
            $ApiInfo.EnvironmentVariables['GH_NO_UPDATE_NOTIFIER'] = '1'
            $ApiInfo.EnvironmentVariables['GH_NO_EXTENSION_UPDATE_NOTIFIER'] = '1'

            $ApiProc = New-Object System.Diagnostics.Process
            $ApiProc.StartInfo = $ApiInfo

            try {

                if (!$ApiProc.Start()) {
                    throw 'GH_PROCESS_START_FAILED'
                }

                $ApiState.Process = $ApiProc
                $ApiState.StartedAt = Get-Date
                $ApiState.OutputTask = $ApiProc.StandardOutput.ReadToEndAsync()
                $ApiState.ErrorTask = $ApiProc.StandardError.ReadToEndAsync()
                $ApiState.Status = 'QUERYING'

            } catch {

                try {
                    if (!$ApiProc.HasExited) {
                        $ApiProc.Kill()
                    }
                } catch {}

                $ApiProc.Dispose()

                $ApiState.Process = $null
                $ApiState.OutputTask = $null
                $ApiState.ErrorTask = $null

                throw
            }
        }

    } catch {

        $ApiState.Status = 'QUERY_FAILED'
        $ApiState.Error = $_.Exception.Message

    }

    # Render GitHub API quota independently.

    try {

        Write-Host ''
        Write-Host '[GitHub API 실시간 한도]' -ForegroundColor Cyan

        if ($null -ne $ApiState.Data) {

            foreach ($ApiItem in @(
                @{
                    Name = 'REST API'
                    Data = $ApiState.Data.core
                },
                @{
                    Name = 'GraphQL API'
                    Data = $ApiState.Data.graphql
                }
            )) {

                $ApiLimit = [long]$ApiItem.Data.limit
                $ApiRemaining = [long]$ApiItem.Data.remaining
                $ApiUsed = $ApiLimit - $ApiRemaining

                $ApiPercent = if ($ApiLimit -gt 0) {
                    [math]::Round(
                        100.0 * $ApiRemaining / $ApiLimit,
                        1
                    )
                } else {
                    0
                }

                $ApiColor = if ($ApiPercent -ge 50) {
                    'Green'
                } elseif ($ApiPercent -ge 20) {
                    'Yellow'
                } else {
                    'Red'
                }

                $ApiReset = [DateTimeOffset]::FromUnixTimeSeconds(
                    [long]$ApiItem.Data.reset
                ).ToOffset([TimeSpan]::FromHours(9))

                $ApiSeconds = [math]::Max(
                    0,
                    ($ApiReset - [DateTimeOffset]::UtcNow).TotalSeconds
                )

                $ApiCountdown = [TimeSpan]::FromSeconds($ApiSeconds)

                $ApiBarLength = 20

                $ApiFilled = [int][math]::Floor(
                    $ApiBarLength * $ApiPercent / 100
                )

                $ApiFilled = [math]::Max(
                    0,
                    [math]::Min($ApiBarLength, $ApiFilled)
                )

                $ApiBar = (
                    ('#' * $ApiFilled) +
                    ('-' * ($ApiBarLength - $ApiFilled))
                )

                Write-Host (
                    '{0,-12} [{1}] {2:N0}/{3:N0} ({4:N1}%)' -f
                    $ApiItem.Name,
                    $ApiBar,
                    $ApiRemaining,
                    $ApiLimit,
                    $ApiPercent
                ) -ForegroundColor $ApiColor

                Write-Host (
                    '  사용 {0:N0} | 초기화 {1} KST | 남은 {2}분 {3}초' -f
                    $ApiUsed,
                    $ApiReset.ToString('HH:mm:ss'),
                    [math]::Floor($ApiCountdown.TotalMinutes),
                    $ApiCountdown.Seconds
                )
                try {
                    $Rate=Get-ZgRateTrend $ApiItem.Name $ApiRemaining $ApiItem.Data.reset $ApiState.LastSuccess
                    if ($ApiRemaining -eq 0) {
                        Write-Host '  한도 소진 | 실제 요청 시도량 측정 불가' -ForegroundColor Red
                    } elseif ($ApiSeconds -le 0) {
                        Write-Host '  초기화 시각 경과 | 신규 조회 필요' -ForegroundColor Yellow
                    } elseif ($null -ne $Rate) {
                        $TrendText='  최근 구간 소모 {0:N1}/분 (캐시 기준)' -f $Rate
                        if ($Rate -gt 0 -and $ApiSeconds -gt 0) {
                            $EtaMinutes=$ApiRemaining/$Rate
                            if ($EtaMinutes*60 -lt $ApiSeconds) {
                                $TrendText+=' | 초기화 전 소진 예상 {0:N1}분' -f $EtaMinutes
                            } else { $TrendText+=' | 초기화 전 소진 예상 없음' }
                        }
                        Write-Host $TrendText -ForegroundColor DarkGray
                    } else { Write-Host '  소모 속도: 다음 정상 조회 후 산출' -ForegroundColor DarkGray }
                } catch { Write-Host '  소모 속도 확인 불가' -ForegroundColor Yellow }

            }

            $ApiAge = [math]::Max(
                0,
                [math]::Floor(
                    ((Get-Date) - $ApiState.LastSuccess).TotalSeconds
                )
            )

            Write-Host (
                'API 상태: {0} | 데이터 경과: {1}초 | 조회 주기: 60초' -f
                $ApiState.Status,
                $ApiAge
            ) -ForegroundColor $(if (
                $ApiState.Status -eq 'OK'
            ) {
                'DarkGray'
            } else {
                'Yellow'
            })

        } else {

            Write-Host 'REST API    : 조회값 없음' -ForegroundColor Yellow
            Write-Host 'GraphQL API : 조회값 없음' -ForegroundColor Yellow

            Write-Host (
                'API 상태: ' + $ApiState.Status
            ) -ForegroundColor Yellow
        }

        if ($ApiState.Error) {

            Write-Host (
                'API 오류: ' + $ApiState.Error
            ) -ForegroundColor Red
        }

        Write-Host ''

    } catch {

        Write-Host (
            '[GitHub API 표시 오류] ' + $_.Exception.Message
        ) -ForegroundColor Yellow
    }

    # END_ZGMINI_GITHUB_RATE_LIMIT_V1

    try { Show-ZgProviderHealth } catch { Write-Host '[공급자 모니터 조회 실패] MONITOR_RENDER_FAILED' -ForegroundColor Yellow }
    Show-ZgComponentHealth $Snapshot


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
    $Snapshot.Services | Format-Table -AutoSize | Out-String -Width $FrameWidth | ForEach-Object { Write-Host $_.TrimEnd() }
    Write-Host '[최근 결과·대기 기록] 과거 결과이며 현재 작업의 완료 증거와 구분합니다.'
    $Snapshot.RecentRecords | Select-Object Name,Status,Stage,Code,@{n='기록시각';e={([datetime]$_.RecordedAt).ToLocalTime().ToString('MM-dd HH:mm:ss')}} | Format-Table -Wrap -AutoSize | Out-String -Width $FrameWidth | ForEach-Object { Write-Host $_.TrimEnd() }
    Write-Host '[메모리 상위 앱] WorkingMB=현재 RAM, PrivateMB=전용 커밋(페이지 파일 포함)'
    $Snapshot.MemoryLeaders | Format-Table -AutoSize | Out-String -Width $FrameWidth | ForEach-Object { Write-Host $_.TrimEnd() }
    Write-Host '[ZGmini 예약 작업]'
    $Snapshot.ScheduledTasks | Select-Object Name,State,RepeatInterval,LastRun,NextRun,LastResult | Format-Table -AutoSize | Out-String -Width $FrameWidth | ForEach-Object { Write-Host $_.TrimEnd() }
    Write-Host "Ctrl+C: 모니터만 종료 | ${IntervalSeconds}초 간격 | 운영 작업 종료·재실행 없음 | 상태 조회 전용"
}
# ZGMINI_MONITOR_STABILITY_V7
function Show-PCWorkSnapshot($Snapshot) {
    $Frame=@(Get-ZgV7Frame $Snapshot 6>&1)
    # Clear only after collection; avoid residual lines when the next frame is shorter.
    try { [Console]::Clear() } catch { Clear-Host }
    foreach ($Entry in $Frame) {
        if ($Entry -is [Management.Automation.InformationRecord] -and $Entry.MessageData -is [Management.Automation.HostInformationMessage]) {
            $M=$Entry.MessageData
            $ArgsMap=@{Object=$M.Message;NoNewline=[bool]$M.NoNewLine}
            if ($null -ne $M.ForegroundColor) { $ArgsMap.ForegroundColor=$M.ForegroundColor }
            if ($null -ne $M.BackgroundColor) { $ArgsMap.BackgroundColor=$M.BackgroundColor }
            Write-Host @ArgsMap
        } else { Write-Host ([string]$Entry) }
    }
}
# END_ZGMINI_MONITOR_STABILITY_V7
if ($LibraryOnly) { return }
$ZgMonitorMutex=$null
$ZgMonitorOwnsMutex=$false
try {
    if (!$Once -and !$Json) {
        $ZgMonitorMutex=[System.Threading.Mutex]::new($false,'Local\ZGmini-PC-Work-Monitor-V7')
        try { $ZgMonitorOwnsMutex=$ZgMonitorMutex.WaitOne(0) }
        catch [System.Threading.AbandonedMutexException] { $ZgMonitorOwnsMutex=$true }
        if (!$ZgMonitorOwnsMutex) {
            Write-Warning 'MONITOR_ALREADY_RUNNING: 기존 모니터 창을 사용하십시오.'
            return
        }
    }
do {
    try {
        $snapshot=Get-PCWorkSnapshot
        if ($Json) { $snapshot | ConvertTo-Json -Depth 10 -Compress }
        else { Show-PCWorkSnapshot $snapshot }
    } catch { Write-Warning '상태 조회에 실패했습니다. 실행 중인 작업에는 영향을 주지 않았습니다.'; if ($Once) { exit 1 } }
    if (!$Once) { Start-Sleep -Seconds $IntervalSeconds }
} while (!$Once)
} finally {
    if ($null -ne $ZgMonitorMutex) {
        if ($ZgMonitorOwnsMutex) { $ZgMonitorMutex.ReleaseMutex() }
        $ZgMonitorMutex.Dispose()
    }
}
