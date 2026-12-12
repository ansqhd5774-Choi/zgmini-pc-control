#Requires -Version 5.1
# #6876 read-only Writer-B successor chain + Archive ledger source audit.
# No fetch/checkout/reset/config writes/files/Task/DB/provider effects.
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
function Quote-Arg([string]$v){if($v -notmatch '[\s"]'){return $v};return '"'+$v.Replace('"','\"')+'"'}
function Invoke-Git([string[]]$args0){
 $psi=New-Object System.Diagnostics.ProcessStartInfo
 $psi.FileName=$Git;$all=@('-C',$Source)+$args0
 $psi.Arguments=(($all|ForEach-Object{Quote-Arg ([string]$_)}) -join ' ')
 $psi.WorkingDirectory=$Source;$psi.UseShellExecute=$false;$psi.CreateNoWindow=$true
 $psi.RedirectStandardOutput=$true;$psi.RedirectStandardError=$true
 $p=New-Object System.Diagnostics.Process;$p.StartInfo=$psi
 if(!$p.Start()){throw 'GIT_START_FAILED'}
 $ot=$p.StandardOutput.ReadToEndAsync();$et=$p.StandardError.ReadToEndAsync();$p.WaitForExit()
 $lines=@();if($ot.Result.Length){$lines=@($ot.Result -split "\r?\n"|Where-Object{$_ -ne ''})}
 return [pscustomobject]@{ExitCode=$p.ExitCode;Lines=[string[]]$lines;Error=$et.Result}
}
function Opt($o,[string]$key){$p=$o.PSObject.Properties[$key];if($null -eq $p){return $null};return $p.Value}
function Read-Record([string]$name){
 $f=Join-Path $HomePath $name
 if(!(Test-Path -LiteralPath $f -PathType Leaf)){return [ordered]@{file=$name;exists=$false}}
 try{$o=Get-Content -LiteralPath $f -Raw|ConvertFrom-Json}catch{return [ordered]@{file=$name;exists=$true;parse='FAILED'}}
 $pick=@('at','status','source','runId','coreCycleId','mode','requestId','manifestSha256','activationId','approvedSha','reason','publication','publicationExit','collectionStatus')
 $v=[ordered]@{file=$name;exists=$true;lastWriteTime=(Get-Item -LiteralPath $f).LastWriteTime.ToString('o')}
 foreach($k in $pick){$v[$k]=Opt $o $k}
 return $v
}
if(!(Test-Path -LiteralPath $Source -PathType Container)){throw 'SOURCE_DIR_MISSING'}
$head=(Invoke-Git @('rev-parse','HEAD')).Lines[0]
$branch=(Invoke-Git @('branch','--show-current')).Lines
$branchName=if($branch.Count){$branch[0]}else{'(DETACHED)'}
$approved=Invoke-Git @('cat-file','-e',"$Approved^{commit}")
if($approved.ExitCode -ne 0){throw 'APPROVED_COMMIT_OBJECT_MISSING'}
$headMeta=Invoke-Git @('show','-s','--format=%H%n%P%n%ct%n%s',$head)
$base=Invoke-Git @('merge-base',$Approved,$head)
if($base.ExitCode -ne 0){throw 'MERGE_BASE_MISSING'}
$rev=Invoke-Git @('rev-list','--reverse','--topo-order',"$Approved..$head")
if($rev.ExitCode -ne 0){throw 'REV_LIST_FAILED'}
$commits=@()
$prior=$Approved
$linear=$true
foreach($sha in $rev.Lines){
 $meta=Invoke-Git @('show','-s','--format=%H%x09%P%x09%ct%x09%s',$sha)
 if($meta.ExitCode -ne 0 -or $meta.Lines.Count -ne 1){throw 'COMMIT_META_FAILED'}
 $parts=$meta.Lines[0] -split [char]9,4
 $parents=@($parts[1] -split ' ' | Where-Object{$_})
 if($parents.Count -ne 1 -or $parents[0] -cne $prior){$linear=$false}
 $files=Invoke-Git @('diff-tree','--no-commit-id','--name-status','-r',$sha)
 if($files.ExitCode -ne 0){throw 'COMMIT_FILES_FAILED'}
 $commits+=,[ordered]@{
  sha=$parts[0];parent=$parts[1];parentMatchesPrevious=($parents.Count -eq 1 -and $parents[0] -ceq $prior)
  committedAtUtc=[DateTimeOffset]::FromUnixTimeSeconds([long]$parts[2]).ToString('o')
  subject=$parts[3];subjectMatchesExpected=($parts[3] -ceq 'Approved Writer B exact manifest file overlay')
  changedPathCount=$files.Lines.Count;changedPaths=$files.Lines
 }
 $prior=$sha
}
$cfg=Get-Content -LiteralPath (Join-Path $HomePath 'config.json') -Raw|ConvertFrom-Json
$ledger=Read-Record 'local-publication-ledger.json'
$writer=Read-Record 'local-writer-last-run.json'
$core=Read-Record 'local-core-release-last-run.json'
$archiveReport=Read-Record 'archive-sidecar-r7/last-run.json'
$archiveHash=if(Test-Path -LiteralPath $Archive -PathType Leaf){(Get-FileHash -LiteralPath $Archive -Algorithm SHA256).Hash.ToLowerInvariant()}else{$null}
$archiveText=if(Test-Path -LiteralPath $Archive -PathType Leaf){Get-Content -LiteralPath $Archive -Raw}else{''}
$embedded=[regex]::Match($archiveText,"const APPROVED='([a-f0-9]{40})';").Groups[1].Value
$status=Invoke-Git @('status','--porcelain','--untracked-files=no')
$counts=Invoke-Git @('rev-list','--left-right','--count',"$Approved...$head")
[ordered]@{
 issue=6876
 stage='R19-WRITER-B-CHAIN-AND-LEDGER-AUDIT'
 checkedAt=[DateTimeOffset]::Now.ToString('o')
 sourcePath=$Source;branch=$branchName;head=$head
 expectedHeadMatches=($head -ceq $ExpectedHead)
 approvedSha=$Approved;commonAncestor=$base.Lines[0]
 commitCountAfterApproval=$rev.Lines.Count
 leftRightCounts=if($counts.Lines.Count){$counts.Lines[0]}else{$null}
 allCommitsSingleParentLinearFromApproval=$linear
 commitMessageExactCount=@($commits|Where-Object{$_.subjectMatchesExpected}).Count
 commitMessageOtherCount=@($commits|Where-Object{!$_.subjectMatchesExpected}).Count
 commits=$commits
 currentCommitMetadata=$headMeta.Lines
 config=[ordered]@{source=$cfg.source;enabled=$cfg.enabled;collectionTarget=$cfg.collectionTarget}
 publicationLedger=$ledger
 writerLastRun=$writer
 coreLastRun=$core
 archiveLastRun=$archiveReport
 archiveFileSha256=$archiveHash
 archiveEmbeddedApprovedSha=$embedded
 archivePinMatches=($embedded -ceq $Approved)
 trackedWorktreeClean=($status.ExitCode -eq 0 -and $status.Lines.Count -eq 0)
 trackedStatus=$status.Lines
 operationalWrites=0;taskStarts=0;databaseWrites=0;providerCalls=0
}|ConvertTo-Json -Depth 12
