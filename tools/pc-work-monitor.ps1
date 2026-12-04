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
function Convert-MonitorProcess($Process, $Metrics, $ProgressRecord, [datetime]$Now) {
    $scriptName = Get-MonitorScriptName $Process.CommandLine
    $start = [datetime]$Process.CreationDate
    $identity = "$($Process.ProcessId)/$($start.ToUniversalTime().Ticks)"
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
        }
    }
    return [pscustomobject]@{
        PID=[int]$Process.ProcessId; ParentPID=[int]$Process.ParentProcessId; Title=$title; Stage=$stage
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
        [pscustomobject]@{Name=$_.TaskName;State=[string]$_.State;LastRun=$info.LastRunTime;NextRun=$info.NextRunTime;LastResult=$info.LastTaskResult}
    })
    return [pscustomobject]@{Schema='ZGMINI_PC_WORK_MONITOR_V1';At=$now.ToUniversalTime().ToString('o');Memory=[pscustomobject]@{
        TotalGB=[Math]::Round($os.TotalVisibleMemorySize/1MB,2);UsedGB=[Math]::Round(($os.TotalVisibleMemorySize-$os.FreePhysicalMemory)/1MB,2);FreeMB=[Math]::Round($os.FreePhysicalMemory/1KB)
    };Tasks=$tasks;Services=$services;RecentRecords=$recent;MemoryLeaders=$memoryLeaders;ScheduledTasks=$scheduled;InstallLeasePresent=(Test-Path -LiteralPath (Join-Path $Root 'automation\pc-maintenance\leases\controller-install'))}
}
function Show-PCWorkSnapshot($Snapshot) {
    Clear-Host
    Write-Host "ZGmini 전체 PC 작업 모니터 | $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Cyan
    Write-Host "RAM $($Snapshot.Memory.UsedGB)/$($Snapshot.Memory.TotalGB) GB | 여유 $($Snapshot.Memory.FreeMB) MB | 설치 잠금: $($Snapshot.InstallLeasePresent)"
    Write-Host "`n[실행 중 작업·현재 하위 단계] CPU/IO 활동은 완료율이 아닙니다."
    if (!$Snapshot.Tasks.Count) { Write-Host '관찰된 ZGmini 실행 프로세스 없음' }
    $backgroundRoles=@('독립 Controller 감시','복구 경로 감시','유지보수 수신기','Controller 관리','대기 프로세스','Runner 접수 대기','Runner 시작기')
    $foreground=@($Snapshot.Tasks | Where-Object {$_.Title -notin $backgroundRoles})
    foreach ($task in $foreground) {
        $progress=if ($task.Progress) {"$($task.Progress.Completed)/$($task.Progress.Total) ($($task.Progress.Percent)%)"} else {'진행률 미제공'}
        Write-Host "PID $($task.PID) | $($task.Title) | $($task.ElapsedMinutes)분 | RAM $($task.WorkingMB)MB / 전용 $($task.PrivateMB)MB"
        Write-Host "  단계: $(Get-MonitorText $task.Stage 100)"
        Write-Host "  $progress | $($task.Activity) | $($task.ReportState)"
        if ($task.HeartbeatAt -or $task.LastObservedActivityAt) { Write-Host "  진행 보고: $($task.HeartbeatAt) | 관찰된 최근 CPU/IO: $($task.LastObservedActivityAt)" }
    }
    if (!$foreground.Count) { Write-Host '현재 관찰된 수집·계산·설치 작업 없음. 상주 감시/대기는 아래 표시합니다.' }
    Write-Host '[상주 감시·대기 프로세스]'
    $Snapshot.Tasks | Where-Object {$_.Title -in $backgroundRoles} | Group-Object Title | ForEach-Object {
        Write-Host ("{0}: {1}개 | PID {2}" -f $_.Name,$_.Count,(($_.Group | ForEach-Object {$_.PID}) -join ','))
    }
    Write-Host '[Controller·수신기 상태] 경과 초가 크면 오래된 기록입니다.'
    $Snapshot.Services | Format-Table -AutoSize | Out-Host
    Write-Host '[최근 결과·대기 기록] 과거 결과이며 현재 작업의 완료 증거와 구분합니다.'
    $Snapshot.RecentRecords | Select-Object Name,Status,Stage,Code,@{n='기록시각';e={([datetime]$_.RecordedAt).ToLocalTime().ToString('MM-dd HH:mm:ss')}} | Format-Table -Wrap -AutoSize | Out-Host
    Write-Host '[메모리 상위 앱] WorkingMB=현재 RAM, PrivateMB=전용 커밋(페이지 파일 포함)'
    $Snapshot.MemoryLeaders | Format-Table -AutoSize | Out-Host
    Write-Host '[ZGmini 예약 작업]'
    $Snapshot.ScheduledTasks | Format-Table -AutoSize | Out-Host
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
