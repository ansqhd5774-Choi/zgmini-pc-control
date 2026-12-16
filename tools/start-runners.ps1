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
function Get-StartBlocks {
    foreach($entry in @(
        @('감시 프로그램 일시정지',"$watchdog\PAUSE"),
        @('감시 프로그램 복구 필요',"$watchdog\GUARDIAN_STOP.txt"),
        @('Controller 작업 배출 중',"$control\DRAIN"),
        @('설치 복구 잠금 잔존','E:\ZGmini\automation\pc-maintenance\leases\controller-install')
    )){if(Test-Path -LiteralPath $entry[1]){$entry[0]}}
}
function Test-StaleSupervisorIdentity($Owner,$Process,[datetime]$Now) {
    $created=[datetime]::MinValue
    if (!$Owner -or $Owner.pid -lt 1 -or $Owner.nonce -notmatch '^[a-f0-9-]{36}$' -or ![datetime]::TryParse([string]$Owner.at,[ref]$created)) {return $false}
    if ($created.ToUniversalTime() -gt $Now.ToUniversalTime().AddSeconds(5)) {return $false}
    if (!$Process) {return $true}
    # A present PID may be reused. Never interpret missing/malformed identity
    # or CIM CreationDate as DateTime.MinValue (which can prove false reuse).
    if (!$Process.PSObject.Properties['ProcessId'] -or
        !$Process.PSObject.Properties['Name'] -or
        !$Process.PSObject.Properties['CreationDate']) {return $false}
    if (($Process.ProcessId -isnot [int] -and $Process.ProcessId -isnot [uint32]) -or
        [long]$Process.ProcessId -ne [long]$Owner.pid) {return $false}
    if ($Process.Name -isnot [string] -or
        $Process.Name -cnotmatch '^[A-Za-z0-9_.-]{1,80}\.exe
}
function Start-VerifiedSupervisor {
    $hostFile=Join-Path $control 'host.json'
    $installed=Get-Content -LiteralPath "$watchdog\INSTALL.json" -Raw|ConvertFrom-Json
    if((Get-FileHash -LiteralPath $hostFile).Hash -ne $installed.externalRuntimeManifestPins.controller.sha256){throw 'Controller manifest mismatch'}
    $manifest=Get-Content -LiteralPath $hostFile -Raw|ConvertFrom-Json
    $controlPrefix=[IO.Path]::GetFullPath($control).TrimEnd('\')+'\'
    foreach($entry in $manifest.controllerFiles.PSObject.Properties){
        $file=[IO.Path]::GetFullPath((Join-Path $control $entry.Name))
        if(!$file.StartsWith($controlPrefix,[StringComparison]::OrdinalIgnoreCase) -or (Get-Item -LiteralPath $file).Attributes -band [IO.FileAttributes]::ReparsePoint -or (Get-FileHash -LiteralPath $file).Hash -ne $entry.Value){throw 'Controller source mismatch'}
    }
    if(@(Get-StartBlocks).Count){throw 'Recovery or pause still active'}
    $lease=Join-Path $control 'leases\supervisor'
    if(Test-Path -LiteralPath $lease){
        $ownerFile=Join-Path $lease 'owner.json'
        $ownerBytes=[IO.File]::ReadAllBytes($ownerFile)
        $owner=[Text.Encoding]::UTF8.GetString($ownerBytes)|ConvertFrom-Json
        $live=Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$owner.pid)"
        if(!(Test-StaleSupervisorIdentity $owner $live (Get-Date))){Write-Host '기존 Supervisor가 실행 중입니다. 중복 실행하지 않습니다.';return}
        $heartbeatFile=Join-Path $control 'SUPERVISOR_STATUS.json'
        $heartbeatBytes=[IO.File]::ReadAllBytes($heartbeatFile)
        $heartbeat=[Text.Encoding]::UTF8.GetString($heartbeatBytes)|ConvertFrom-Json
        if($heartbeat.pid -ne $owner.pid -or $heartbeat.sourceSha -ne $manifest.controllerSourceSha -or ((Get-Date).ToUniversalTime()-([datetime]$heartbeat.at).ToUniversalTime()).TotalSeconds -lt 60){throw 'Supervisor state is not stale'}
        $active=@(Get-CimInstance Win32_Process -Filter "Name='Runner.Listener.exe' OR Name='Runner.Worker.exe'"|Where-Object {$_.ExecutablePath -and $_.ExecutablePath.StartsWith((Join-Path $control 'runners\'),[StringComparison]::OrdinalIgnoreCase)})
        if($active.Count){throw 'Existing operating runner must be reconciled separately'}
        $archive=Join-Path $control ('leases\supervisor.dead-'+[guid]::NewGuid())
        if([IO.Path]::GetFullPath($lease) -ne ($controlPrefix+'leases\supervisor') -or ![IO.Path]::GetFullPath($archive).StartsWith($controlPrefix+'leases\supervisor.dead-',[StringComparison]::OrdinalIgnoreCase)){throw 'Unexpected archive target'}
        foreach($directory in @($control,(Join-Path $control 'leases'),$lease)){if((Get-Item -LiteralPath $directory).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected lease path alias'}}
        $fresh=Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$owner.pid)"
        if(!(Test-StaleSupervisorIdentity $owner $fresh (Get-Date)) -or [Convert]::ToBase64String([IO.File]::ReadAllBytes($ownerFile)) -ne [Convert]::ToBase64String($ownerBytes) -or @(Get-StartBlocks).Count){throw 'Supervisor evidence changed'}
        [IO.Directory]::Move($lease,$archive)
        [IO.File]::WriteAllBytes((Join-Path $archive 'supervisor-status-before.json'),$heartbeatBytes)
        if([Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $archive 'owner.json'))) -ne [Convert]::ToBase64String($ownerBytes)){throw 'Archive verification failed'}
        Write-Host '종료된 Supervisor 기록을 검증·보관했습니다. 다른 앱은 종료하지 않았습니다.'
    }
    if(@(Get-StartBlocks).Count){throw 'Recovery became active'}
    Start-Process -FilePath 'E:\ZGmini\runtime\node.exe' -ArgumentList ('"'+(Join-Path $control 'controller\supervisor.mjs')+'"') -WorkingDirectory $control -WindowStyle Hidden
    Write-Host '검증된 기존 Controller로 Runner 6개 시작을 요청했습니다.'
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
    $seats=@(Get-RunnerSeats)
    $seats|Format-Table -AutoSize|Out-Host
    $running=@($seats|Where-Object {$_.State -eq '실행 중'}).Count
    Write-Host "현재 로컬 실행: $running/6 (GitHub 온라인 상태와는 구분합니다.)"
    $blocks=@(Get-StartBlocks)
    if($blocks.Count){
        Write-Host ('시작 대기 사유: '+($blocks -join ', ')) -ForegroundColor Yellow
        Write-Host '잠금이나 보호 파일을 삭제하지 않았습니다. 설치 복구가 먼저 필요합니다.'
        exit 2
    }
    if($StatusOnly){exit 0}
    if($running -eq 6){Write-Host '이미 6개가 실행 중입니다. 중복 실행하지 않습니다.';exit 0}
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
    $until=(Get-Date).AddSeconds(75)
    do{
        Start-Sleep -Seconds 3
        $blocks=@(Get-StartBlocks)
        if($blocks.Count){Write-Host ('새 차단 상태: '+($blocks -join ', ')) -ForegroundColor Yellow;exit 2}
        $seats=@(Get-RunnerSeats)
        $running=@($seats|Where-Object {$_.State -eq '실행 중'}).Count
        Write-Host "Runner 실행 확인: $running/6"
        if($running -eq 6){$seats|Format-Table -AutoSize|Out-Host;Write-Host '6개 실행 확인 완료.' -ForegroundColor Green;exit 0}
    }while((Get-Date) -lt $until)
    Write-Host '시간 안에 6개 실행을 확인하지 못했습니다. 강제 종료·잠금 해제·재설치는 하지 않았습니다.' -ForegroundColor Yellow
    exit 3
}catch{
    Write-Host '시작하지 못했습니다. 기존 시작 파일과 실행 상태를 확인해야 합니다.' -ForegroundColor Red
    exit 1
}finally{
    if($mutexHeld){$startMutex.ReleaseMutex()}
    if($startMutex){$startMutex.Dispose()}
}
) {return $false}
    if ($Process.CreationDate -isnot [datetime]) {return $false}
    # Mere PID existence is insufficient after logoff, Fast Startup or PID reuse.
    return ($Process.CreationDate.ToUniversalTime() -gt $created.ToUniversalTime().AddSeconds(5))
}
function Start-VerifiedSupervisor {
    $hostFile=Join-Path $control 'host.json'
    $installed=Get-Content -LiteralPath "$watchdog\INSTALL.json" -Raw|ConvertFrom-Json
    if((Get-FileHash -LiteralPath $hostFile).Hash -ne $installed.externalRuntimeManifestPins.controller.sha256){throw 'Controller manifest mismatch'}
    $manifest=Get-Content -LiteralPath $hostFile -Raw|ConvertFrom-Json
    $controlPrefix=[IO.Path]::GetFullPath($control).TrimEnd('\')+'\'
    foreach($entry in $manifest.controllerFiles.PSObject.Properties){
        $file=[IO.Path]::GetFullPath((Join-Path $control $entry.Name))
        if(!$file.StartsWith($controlPrefix,[StringComparison]::OrdinalIgnoreCase) -or (Get-Item -LiteralPath $file).Attributes -band [IO.FileAttributes]::ReparsePoint -or (Get-FileHash -LiteralPath $file).Hash -ne $entry.Value){throw 'Controller source mismatch'}
    }
    if(@(Get-StartBlocks).Count){throw 'Recovery or pause still active'}
    $lease=Join-Path $control 'leases\supervisor'
    if(Test-Path -LiteralPath $lease){
        $ownerFile=Join-Path $lease 'owner.json'
        $ownerBytes=[IO.File]::ReadAllBytes($ownerFile)
        $owner=[Text.Encoding]::UTF8.GetString($ownerBytes)|ConvertFrom-Json
        $live=Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$owner.pid)"
        if(!(Test-StaleSupervisorIdentity $owner $live (Get-Date))){Write-Host '기존 Supervisor가 실행 중입니다. 중복 실행하지 않습니다.';return}
        $heartbeatFile=Join-Path $control 'SUPERVISOR_STATUS.json'
        $heartbeatBytes=[IO.File]::ReadAllBytes($heartbeatFile)
        $heartbeat=[Text.Encoding]::UTF8.GetString($heartbeatBytes)|ConvertFrom-Json
        if($heartbeat.pid -ne $owner.pid -or $heartbeat.sourceSha -ne $manifest.controllerSourceSha -or ((Get-Date).ToUniversalTime()-([datetime]$heartbeat.at).ToUniversalTime()).TotalSeconds -lt 60){throw 'Supervisor state is not stale'}
        $active=@(Get-CimInstance Win32_Process -Filter "Name='Runner.Listener.exe' OR Name='Runner.Worker.exe'"|Where-Object {$_.ExecutablePath -and $_.ExecutablePath.StartsWith((Join-Path $control 'runners\'),[StringComparison]::OrdinalIgnoreCase)})
        if($active.Count){throw 'Existing operating runner must be reconciled separately'}
        $archive=Join-Path $control ('leases\supervisor.dead-'+[guid]::NewGuid())
        if([IO.Path]::GetFullPath($lease) -ne ($controlPrefix+'leases\supervisor') -or ![IO.Path]::GetFullPath($archive).StartsWith($controlPrefix+'leases\supervisor.dead-',[StringComparison]::OrdinalIgnoreCase)){throw 'Unexpected archive target'}
        foreach($directory in @($control,(Join-Path $control 'leases'),$lease)){if((Get-Item -LiteralPath $directory).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected lease path alias'}}
        $fresh=Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$owner.pid)"
        if(!(Test-StaleSupervisorIdentity $owner $fresh (Get-Date)) -or [Convert]::ToBase64String([IO.File]::ReadAllBytes($ownerFile)) -ne [Convert]::ToBase64String($ownerBytes) -or @(Get-StartBlocks).Count){throw 'Supervisor evidence changed'}
        [IO.Directory]::Move($lease,$archive)
        [IO.File]::WriteAllBytes((Join-Path $archive 'supervisor-status-before.json'),$heartbeatBytes)
        if([Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $archive 'owner.json'))) -ne [Convert]::ToBase64String($ownerBytes)){throw 'Archive verification failed'}
        Write-Host '종료된 Supervisor 기록을 검증·보관했습니다. 다른 앱은 종료하지 않았습니다.'
    }
    if(@(Get-StartBlocks).Count){throw 'Recovery became active'}
    Start-Process -FilePath 'E:\ZGmini\runtime\node.exe' -ArgumentList ('"'+(Join-Path $control 'controller\supervisor.mjs')+'"') -WorkingDirectory $control -WindowStyle Hidden
    Write-Host '검증된 기존 Controller로 Runner 6개 시작을 요청했습니다.'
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
    $seats=@(Get-RunnerSeats)
    $seats|Format-Table -AutoSize|Out-Host
    $running=@($seats|Where-Object {$_.State -eq '실행 중'}).Count
    Write-Host "현재 로컬 실행: $running/6 (GitHub 온라인 상태와는 구분합니다.)"
    $blocks=@(Get-StartBlocks)
    if($blocks.Count){
        Write-Host ('시작 대기 사유: '+($blocks -join ', ')) -ForegroundColor Yellow
        Write-Host '잠금이나 보호 파일을 삭제하지 않았습니다. 설치 복구가 먼저 필요합니다.'
        exit 2
    }
    if($StatusOnly){exit 0}
    if($running -eq 6){Write-Host '이미 6개가 실행 중입니다. 중복 실행하지 않습니다.';exit 0}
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
    $until=(Get-Date).AddSeconds(75)
    do{
        Start-Sleep -Seconds 3
        $blocks=@(Get-StartBlocks)
        if($blocks.Count){Write-Host ('새 차단 상태: '+($blocks -join ', ')) -ForegroundColor Yellow;exit 2}
        $seats=@(Get-RunnerSeats)
        $running=@($seats|Where-Object {$_.State -eq '실행 중'}).Count
        Write-Host "Runner 실행 확인: $running/6"
        if($running -eq 6){$seats|Format-Table -AutoSize|Out-Host;Write-Host '6개 실행 확인 완료.' -ForegroundColor Green;exit 0}
    }while((Get-Date) -lt $until)
    Write-Host '시간 안에 6개 실행을 확인하지 못했습니다. 강제 종료·잠금 해제·재설치는 하지 않았습니다.' -ForegroundColor Yellow
    exit 3
}catch{
    Write-Host '시작하지 못했습니다. 기존 시작 파일과 실행 상태를 확인해야 합니다.' -ForegroundColor Red
    exit 1
}finally{
    if($mutexHeld){$startMutex.ReleaseMutex()}
    if($startMutex){$startMutex.Dispose()}
}
