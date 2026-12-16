[CmdletBinding()]
param([switch]$StatusOnly,[switch]$LibraryOnly)
$ErrorActionPreference='Stop'
$control='E:\ZGmini\automation\pc-control'
$watchdog='E:\ZGmini\automation\pc-watchdog'
$startup=Join-Path ([Environment]::GetFolderPath('Startup')) 'ZGMINI_PC_CONTROL.vbs'

function Get-RunnerSeats {
    $listeners=@(Get-CimInstance Win32_Process -Filter "Name='Runner.Listener.exe'")
    foreach($seat in 1..6){
        $directory=Join-Path $control ('runners\'+$seat.ToString('00')+'\')
        $matches=@($listeners|Where-Object {
            ($_.ExecutablePath -and $_.ExecutablePath.StartsWith($directory,[StringComparison]::OrdinalIgnoreCase)) -or
            ($_.CommandLine -and $_.CommandLine.IndexOf($directory,[StringComparison]::OrdinalIgnoreCase) -ge 0)
        })
        [pscustomobject]@{Seat=$seat;State=if($matches.Count){'실행 중'}else{'꺼짐'};PID=($matches.ProcessId -join ',')}
    }
}
function Get-GitHubRunnerStatus {
    $process=$null
    try {
        $gh=(Get-Command gh.exe -ErrorAction Stop).Source
        $info=New-Object Diagnostics.ProcessStartInfo
        $info.FileName=$gh
        $info.Arguments='api repos/ansqhd5774-Choi/zgmini-pc-control/actions/runners?per_page=100 --jq ".runners | map({name,status,busy})"'
        $info.UseShellExecute=$false;$info.CreateNoWindow=$true
        $info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
        $process=New-Object Diagnostics.Process;$process.StartInfo=$info
        [void]$process.Start()
        $output=$process.StandardOutput.ReadToEndAsync()
        $errors=$process.StandardError.ReadToEndAsync()
        if(!$process.WaitForExit(12000)){
            # Only this invocation's read-only gh child is stopped on timeout.
            $process.Kill();$process.WaitForExit();throw 'GitHub observation timeout'
        }
        if($process.ExitCode -ne 0){throw 'GitHub observation unavailable'}
        $rows=@($output.Result|ConvertFrom-Json)
        if(!$rows.Count){throw 'GitHub response empty'}
        return [pscustomobject]@{Verified=$true;Rows=$rows}
    }catch{return [pscustomobject]@{Verified=$false;Rows=@()}}
    finally{if($process){$process.Dispose()}}
}
function Join-RunnerStatus($Seats,$Remote) {
    foreach($seat in $Seats){
        $name='zgmini-pc-'+([int]$seat.Seat).ToString('00')
        $row=@($Remote.Rows|Where-Object {$_.name -eq $name})
        if($Remote.Verified -and $row.Count -eq 1){
            $state=if($row[0].status -eq 'online'){if($row[0].busy){'online (작업 중)'}else{'online'}}elseif($row[0].status -eq 'offline'){'offline'}else{'확인 불가'}
        }else{$state='확인 불가'}
        [pscustomobject]@{Seat=$seat.Seat;LocalProcess=$seat.State;PID=$seat.PID;GitHub=$state}
    }
}
function Get-StartBlocks {
    foreach($entry in @(
        @('감시 프로그램 일시정지',"$watchdog\PAUSE"),
        @('감시 프로그램 복구 필요',"$watchdog\GUARDIAN_STOP.txt"),
        @('Controller 작업 배출 중',"$control\DRAIN"),
        @('설치 복구 잠금 잔존','E:\ZGmini\automation\pc-maintenance\leases\controller-install')
    )){if(Test-Path -LiteralPath $entry[1]){$entry[0]}}
}
function Start-VerifiedSupervisor {
    $helper=Join-Path $PSScriptRoot 'runner-start-preflight.mjs'
    if(!(Test-Path -LiteralPath $helper)){throw 'RUNNER_START_HELPER_MISSING'}
    $lines=@(& 'E:\ZGmini\runtime\node.exe' $helper --start)
    $helperExit=$LASTEXITCODE
    $result=$lines[-1]|ConvertFrom-Json
    if($helperExit -ne 0 -or $result.status -eq 'BLOCKED'){throw ([string]$result.code)}
    if($result.code -eq 'RUNNER_SUPERVISOR_ALREADY_RUNNING'){
        Write-Host '검증된 기존 Supervisor가 실행 중입니다. 연결 상태를 확인합니다.'
    }else{
        Write-Host '현재 승인된 Controller 검증 완료. Runner 6개 시작을 요청했습니다.'
        if($result.archivedPriorLease){Write-Host '종료된 이전 소유자 기록은 삭제하지 않고 보관했습니다.'}
    }
}
function Save-StartResult([string]$State,[string]$Code,[int]$LocalCount,[int]$OnlineCount) {
    if($StatusOnly){return}
    $record=[ordered]@{at=(Get-Date).ToUniversalTime().ToString('o');status=$State;code=$Code;localCount=$LocalCount;onlineCount=$OnlineCount}
    [IO.File]::WriteAllText((Join-Path $PSScriptRoot 'last-start-result.json'),($record|ConvertTo-Json),[Text.UTF8Encoding]::new($false))
}
if($LibraryOnly){return}
$startMutex=$null;$mutexHeld=$false
if(!$StatusOnly){
    $startMutex=New-Object Threading.Mutex($false,'Local\ZGminiRunnerManualStart')
    try{$mutexHeld=$startMutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$mutexHeld=$true}
    if(!$mutexHeld){Write-Host '다른 창에서 시작을 확인 중입니다. 중복 실행하지 않습니다.';$startMutex.Dispose();exit 4}
}
try {
    Write-Host 'ZGmini 운영 Runner 6개 시작' -ForegroundColor Cyan
    Write-Host '시작 검사: 부팅 이력 · 현재 승인본 공통 검증 (2026-12-16)' -ForegroundColor DarkCyan
    $seats=@(Get-RunnerSeats)
    $remote=Get-GitHubRunnerStatus
    $view=@(Join-RunnerStatus $seats $remote)
    $view|Format-Table -AutoSize|Out-Host
    $running=@($seats|Where-Object {$_.State -eq '실행 중'}).Count
    Write-Host "현재 로컬 실행: $running/6 (GitHub 온라인 상태와는 구분합니다.)"
    $online=@($view|Where-Object {$_.GitHub -like 'online*'}).Count
    Write-Host "GitHub 온라인 확인: $online/6 (확인 불가는 offline 판정이 아닙니다.)"
    $blocks=@(Get-StartBlocks)
    if($blocks.Count){
        Write-Host ('시작 대기 사유: '+($blocks -join ', ')) -ForegroundColor Yellow
        Write-Host '잠금이나 보호 파일을 삭제하지 않았습니다. 설치 복구가 먼저 필요합니다.'
        exit 2
    }
    if($StatusOnly){exit 0}
    if($running -eq 6){
        if($online -eq 6){Save-StartResult 'PASS' 'GITHUB_SIX_RUNNERS_ONLINE' $running $online;Write-Host 'GitHub 6개 온라인 확인 완료. 중복 실행하지 않습니다.' -ForegroundColor Green;exit 0}
        Save-StartResult 'RUNNING' 'GITHUB_CONNECTION_PENDING' $running $online
        Write-Host '로컬 프로세스는 실행 중이나 GitHub 연결은 아직 완료되지 않았거나 확인할 수 없습니다.' -ForegroundColor Yellow
        Write-Host '기존 Runner의 자동 연결을 유지합니다. 중복 실행·재설치·강제 종료하지 않았습니다.'
        exit 3
    }
    $manifest=Get-Content -LiteralPath "$watchdog\INSTALL.json" -Raw|ConvertFrom-Json
    if(!(Test-Path -LiteralPath $startup) -or (Get-FileHash -LiteralPath $startup -Algorithm SHA256).Hash -ne $manifest.startupSha256){
        throw '기존 시작 파일이 없거나 설치 기록과 다릅니다.'
    }
    $guardians=@(Get-CimInstance Win32_Process -Filter "Name='wscript.exe'"|Where-Object {
        $_.CommandLine -and $_.CommandLine.IndexOf($startup,[StringComparison]::OrdinalIgnoreCase) -ge 0
    })
    if(!$guardians.Count){
        Start-Process -FilePath "$env:SystemRoot\System32\wscript.exe" -ArgumentList ('"'+$startup+'"') -WindowStyle Hidden
        Write-Host '기존 시작 프로그램에 실행을 요청했습니다.'
    }else{Write-Host '시작 감시 프로그램은 이미 실행 중입니다. 중복 실행하지 않습니다.'}
    Start-VerifiedSupervisor
    $until=(Get-Date).AddSeconds(240)
    do{
        Start-Sleep -Seconds 3
        $blocks=@(Get-StartBlocks)
        if($blocks.Count){Write-Host ('새 차단 상태: '+($blocks -join ', ')) -ForegroundColor Yellow;exit 2}
        $seats=@(Get-RunnerSeats)
        $running=@($seats|Where-Object {$_.State -eq '실행 중'}).Count
        Write-Host "Runner 실행 확인: $running/6"
        if($running -eq 6){
            $remote=Get-GitHubRunnerStatus
            $view=@(Join-RunnerStatus $seats $remote)
            $online=@($view|Where-Object {$_.GitHub -like 'online*'}).Count
            Write-Host "GitHub 온라인 확인: $online/6"
            if($online -eq 6){Save-StartResult 'PASS' 'GITHUB_SIX_RUNNERS_ONLINE' $running $online;$view|Format-Table -AutoSize|Out-Host;Write-Host 'GitHub 6개 온라인 확인 완료.' -ForegroundColor Green;exit 0}
            Start-Sleep -Seconds 7
        }
    }while((Get-Date) -lt $until)
    $view=@(Join-RunnerStatus $seats (Get-GitHubRunnerStatus))
    $view|Format-Table -AutoSize|Out-Host
    Save-StartResult 'STATE_UNKNOWN' 'GITHUB_CONNECTION_NOT_YET_VERIFIED' $running $online
    Write-Host '시간 안에 GitHub 6개 온라인을 확인하지 못했습니다. 기존 연결 시도는 계속됩니다. 강제 종료·잠금 해제·재설치는 하지 않았습니다.' -ForegroundColor Yellow
    exit 3
}catch{
    $failureCode=[string]$_.Exception.Message
    if($failureCode -notmatch '^[A-Z][A-Z0-9_]{1,99}$'){$failureCode='RUNNER_LAUNCHER_EXECUTION_ERROR'}
    try{Save-StartResult 'BLOCKED' $failureCode ([int]$running) ([int]$online)}catch{}
    Write-Host ('시작 중단 사유: '+$failureCode) -ForegroundColor Red
    Write-Host '동일 실행을 반복하지 말고 이 코드와 last-start-result.json을 확인해 주세요.'
    exit 1
}finally{
    if($mutexHeld){$startMutex.ReleaseMutex()}
    if($startMutex){$startMutex.Dispose()}
}
