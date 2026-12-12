#Requires -Version 5.1
# #6876 Local Git lineage audit. Read-only: no fetch/checkout/reset/config edit/task.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$Git='C:\Program Files\Git\cmd\git.exe'
$Source='E:\ZGmini\projects\zgmini-earnings-history-pc-release'
$HomePath='E:\ZGmini\data\pc-writer'
$Approved='c8ed53a3991212dd1778742cda8a86ac133e0796'
$ExpectedHead='72e78ff9fa311840b573973198db2a48fdda76ad'
$Archive=Join-Path $HomePath 'archive-sidecar-r7\archive-run.mjs'
function Quote-Arg([string]$value){
 if($value -notmatch '[\s"]'){return $value}
 return '"'+$value.Replace('"','\"')+'"'
}
function Invoke-Git([string[]]$gitArgs){
 $psi=New-Object System.Diagnostics.ProcessStartInfo
 $psi.FileName=$Git
 $all=@('-C',$Source)+$gitArgs
 $psi.Arguments=(($all|ForEach-Object{Quote-Arg ([string]$_)}) -join ' ')
 $psi.WorkingDirectory=$Source
 $psi.UseShellExecute=$false
 $psi.CreateNoWindow=$true
 $psi.RedirectStandardOutput=$true
 $psi.RedirectStandardError=$true
 $p=New-Object System.Diagnostics.Process
 $p.StartInfo=$psi
 if(!$p.Start()){throw 'GIT_PROCESS_START_FAILED'}
 $stdoutTask=$p.StandardOutput.ReadToEndAsync()
 $stderrTask=$p.StandardError.ReadToEndAsync()
 $p.WaitForExit()
 $stdout=$stdoutTask.Result
 $stderr=$stderrTask.Result
 $lines=@()
 if($stdout.Length -gt 0){$lines=@($stdout -split "\r?\n"|Where-Object{$_ -ne ''})}
 return [pscustomobject]@{ExitCode=$p.ExitCode;Lines=[string[]]$lines;Error=$stderr}
}
if(!(Test-Path -LiteralPath $Source -PathType Container)){throw 'SOURCE_DIRECTORY_MISSING'}
$headResult=Invoke-Git @('rev-parse','HEAD')
if($headResult.ExitCode -ne 0 -or $headResult.Lines.Count -ne 1){throw 'CURRENT_HEAD_UNAVAILABLE'}
$head=$headResult.Lines[0].Trim()
$branchResult=Invoke-Git @('branch','--show-current')
if($branchResult.ExitCode -ne 0){throw 'BRANCH_READ_FAILED'}
$branchName=if($branchResult.Lines.Count){$branchResult.Lines[0]}else{'(DETACHED)'}
$approvedResult=Invoke-Git @('cat-file','-e',"$Approved^{commit}")
$approvedExists=($approvedResult.ExitCode -eq 0)
$headMeta=Invoke-Git @('show','-s','--format=%H%n%P%n%ct%n%s',$head)
if($headMeta.ExitCode -ne 0){throw 'CURRENT_COMMIT_METADATA_FAILED'}
$config=Get-Content -LiteralPath (Join-Path $HomePath 'config.json') -Raw|ConvertFrom-Json
$archiveHash=if(Test-Path -LiteralPath $Archive -PathType Leaf){(Get-FileHash -LiteralPath $Archive -Algorithm SHA256).Hash.ToLowerInvariant()}else{$null}
$archiveText=if(Test-Path -LiteralPath $Archive -PathType Leaf){Get-Content -LiteralPath $Archive -Raw}else{''}
$pin=[regex]::Match($archiveText,"const APPROVED='([a-f0-9]{40})';").Groups[1].Value
$status=Invoke-Git @('status','--porcelain','--untracked-files=no')
if($status.ExitCode -ne 0){throw 'WORKTREE_STATUS_FAILED'}
$report=[ordered]@{
 issue=6876
 stage='R19-APPROVED-SOURCE-COMPARISON'
 checkedAt=[DateTimeOffset]::Now.ToString('o')
 sourcePath=$Source
 branch=$branchName
 head=$head
 headMatchesExpected=($head -ceq $ExpectedHead)
 currentCommit=($headMeta.Lines -join [Environment]::NewLine)
 configSource=$config.source
 configMatchesHead=($config.source -ceq $head)
 configEnabled=$config.enabled
 collectionTarget=$config.collectionTarget
 approvedSha=$Approved
 approvedCommitExists=$approvedExists
 trackedWorktreeClean=($status.Lines.Count -eq 0)
 trackedStatus=$status.Lines
 archiveFileSha256=$archiveHash
 archiveEmbeddedApprovedSha=$pin
 archiveEmbeddedPinMatches=($pin -ceq $Approved)
 operationalWrites=0;taskStarts=0;databaseWrites=0;providerCalls=0
}
if($approvedExists){
 $approvedMeta=Invoke-Git @('show','-s','--format=%H%n%P%n%ct%n%s',$Approved)
 $a=Invoke-Git @('merge-base','--is-ancestor',$Approved,$head)
 $b=Invoke-Git @('merge-base','--is-ancestor',$head,$Approved)
 $counts=Invoke-Git @('rev-list','--left-right','--count',"$Approved...$head")
 $base=Invoke-Git @('merge-base',$Approved,$head)
 $names=Invoke-Git @('diff','--name-status',"$Approved...$head")
 $stat=Invoke-Git @('diff','--stat',"$Approved...$head")
 $log=Invoke-Git @('log','--oneline','--decorate','--max-count=20',"$Approved..$head")
 if($a.ExitCode -notin @(0,1) -or $b.ExitCode -notin @(0,1)){throw 'ANCESTRY_COMMAND_FAILED'}
 if($base.ExitCode -notin @(0,1)){throw 'MERGE_BASE_COMMAND_FAILED'}
 foreach($r in @($counts,$names,$stat,$log)){if($r.ExitCode -ne 0){throw ('GIT_COMPARISON_FAILED: '+$r.Error)}}
 $report.approvedCommit=$approvedMeta.Lines -join [Environment]::NewLine
 $report.approvedIsAncestor=($a.ExitCode -eq 0)
 $report.currentIsAncestorOfApproved=($b.ExitCode -eq 0)
 $report.leftRightCounts=if($counts.Lines.Count){$counts.Lines[0]}else{$null}
 $report.mergeBase=if($base.ExitCode -eq 0 -and $base.Lines.Count){$base.Lines[0]}else{$null}
 $report.hasCommonAncestor=($base.ExitCode -eq 0)
 $report.changedFiles=$names.Lines
 $report.diffStat=$stat.Lines
 $report.aheadCommits=$log.Lines
 $report.ancestryStatus='COMPARED'
}else{
 $report.ancestryStatus='NOT_COMPARABLE_APPROVED_OBJECT_MISSING'
}
$report|ConvertTo-Json -Depth 8
