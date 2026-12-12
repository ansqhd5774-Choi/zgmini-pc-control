#Requires -Version 5.1
# #6876 R2 read-only Writer-B commit-chain and Archive source/ledger audit.
# No fetch, checkout, reset, config edits, file writes, Task starts, DB or provider calls.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$GitExe='C:\Program Files\Git\cmd\git.exe'
$SourceRoot='E:\ZGmini\projects\zgmini-earnings-history-pc-release'
$PcHome='E:\ZGmini\data\pc-writer'
$ApprovedSha='c8ed53a3991212dd1778742cda8a86ac133e0796'
$ExpectedCurrentSha='72e78ff9fa311840b573973198db2a48fdda76ad'
$ArchivePath=Join-Path $PcHome 'archive-sidecar-r7\archive-run.mjs'
function Quote-GitArgument([string]$Value){
 if($Value -notmatch '[\s"]'){return $Value}
 return '"'+$Value.Replace('"','\"')+'"'
}
function Invoke-LocalGit([string[]]$GitArgs){
 $psi=New-Object System.Diagnostics.ProcessStartInfo
 $psi.FileName=$GitExe
 $allArgs=@('-C',$SourceRoot)+$GitArgs
 $psi.Arguments=(($allArgs|ForEach-Object{Quote-GitArgument ([string]$_)}) -join ' ')
 $psi.WorkingDirectory=$SourceRoot
 $psi.UseShellExecute=$false
 $psi.CreateNoWindow=$true
 $psi.RedirectStandardOutput=$true
 $psi.RedirectStandardError=$true
 $proc=New-Object System.Diagnostics.Process
 $proc.StartInfo=$psi
 if(!$proc.Start()){throw 'GIT_PROCESS_START_FAILED'}
 $outTask=$proc.StandardOutput.ReadToEndAsync()
 $errTask=$proc.StandardError.ReadToEndAsync()
 $proc.WaitForExit()
 $outText=$outTask.Result
 $errText=$errTask.Result
 $lines=[string[]]@()
 if($outText.Length -gt 0){$lines=[string[]]@($outText -split "\r?\n"|Where-Object{$_ -ne ''})}
 return [pscustomobject]@{ExitCode=$proc.ExitCode;Lines=$lines;Error=$errText}
}
function Get-OptionalProperty($Object,[string]$Name){
 if($null -eq $Object){return $null}
 $property=$Object.PSObject.Properties[$Name]
 if($null -eq $property){return $null}
 return $property.Value
}
function Read-JsonProjection([string]$RelativePath){
 $file=Join-Path $PcHome $RelativePath
 if(!(Test-Path -LiteralPath $file -PathType Leaf)){return [ordered]@{file=$RelativePath;exists=$false}}
 try{$obj=Get-Content -LiteralPath $file -Raw|ConvertFrom-Json}catch{return [ordered]@{file=$RelativePath;exists=$true;parse='FAILED'}}
 $keys=@('at','status','source','runId','coreCycleId','mode','requestId','manifestSha256','activationId','approvedSha','reason','publication','publicationExit','collectionStatus')
 $result=[ordered]@{file=$RelativePath;exists=$true;lastWriteTime=(Get-Item -LiteralPath $file).LastWriteTime.ToString('o')}
 foreach($key in $keys){$result[$key]=Get-OptionalProperty $obj $key}
 return $result
}
if(!(Test-Path -LiteralPath $SourceRoot -PathType Container)){throw 'SOURCE_DIRECTORY_MISSING'}
$headResult=Invoke-LocalGit @('rev-parse','HEAD')
if($headResult.ExitCode -ne 0 -or $headResult.Lines.Count -ne 1){throw 'CURRENT_HEAD_READ_FAILED'}
$CurrentHeadSha=$headResult.Lines[0].Trim()
$branchResult=Invoke-LocalGit @('branch','--show-current')
if($branchResult.ExitCode -ne 0){throw 'BRANCH_READ_FAILED'}
$CurrentBranch=if($branchResult.Lines.Count -gt 0){$branchResult.Lines[0]}else{'(DETACHED)'}
$approvedObjectResult=Invoke-LocalGit @('cat-file','-e',"$ApprovedSha^{commit}")
$ApprovedCommitExists=($approvedObjectResult.ExitCode -eq 0)
if(!$ApprovedCommitExists){throw 'APPROVED_COMMIT_OBJECT_MISSING'}
$currentMeta=Invoke-LocalGit @('show','-s','--format=%H%n%P%n%ct%n%s',$CurrentHeadSha)
if($currentMeta.ExitCode -ne 0){throw 'CURRENT_COMMIT_METADATA_FAILED'}
$baseResult=Invoke-LocalGit @('merge-base',$ApprovedSha,$CurrentHeadSha)
if($baseResult.ExitCode -ne 0 -or $baseResult.Lines.Count -ne 1){throw 'MERGE_BASE_NOT_FOUND'}
$revResult=Invoke-LocalGit @('rev-list','--reverse','--topo-order',"$ApprovedSha..$CurrentHeadSha")
if($revResult.ExitCode -ne 0){throw 'REV_LIST_FAILED'}
$countResult=Invoke-LocalGit @('rev-list','--left-right','--count',"$ApprovedSha...$CurrentHeadSha")
if($countResult.ExitCode -ne 0){throw 'REV_COUNT_FAILED'}
$commitRows=@()
$previousSha=$ApprovedSha
$linearFirstParent=$true
$nonMergeCount=0
$mergeCount=0
$exactMessageCount=0
$otherMessageCount=0
foreach($commitSha in $revResult.Lines){
 $meta=Invoke-LocalGit @('show','-s','--format=%H%x09%P%x09%ct%x09%s',$commitSha)
 if($meta.ExitCode -ne 0 -or $meta.Lines.Count -ne 1){throw 'COMMIT_METADATA_FAILED'}
 $parts=$meta.Lines[0] -split [char]9,4
 if($parts.Count -ne 4){throw 'COMMIT_METADATA_FORMAT_INVALID'}
 $parentList=@($parts[1] -split ' '|Where-Object{$_})
 $parentMatches=($parentList.Count -eq 1 -and $parentList[0] -ceq $previousSha)
 if(!$parentMatches){$linearFirstParent=$false}
 if($parentList.Count -gt 1){$mergeCount++}else{$nonMergeCount++}
 $messageExact=($parts[3] -ceq 'Approved Writer B exact manifest file overlay')
 if($messageExact){$exactMessageCount++}else{$otherMessageCount++}
 $changed=Invoke-LocalGit @('diff-tree','--no-commit-id','--name-status','-r',$commitSha)
 if($changed.ExitCode -ne 0){throw 'COMMIT_FILE_LIST_FAILED'}
 $commitRows+=,[ordered]@{
  sha=$parts[0]
  parents=$parentList
  parentMatchesPrevious=$parentMatches
  committedAtUtc=[DateTimeOffset]::FromUnixTimeSeconds([long]$parts[2]).ToString('o')
  subject=$parts[3]
  exactWriterBOverlaySubject=$messageExact
  changedPathCount=$changed.Lines.Count
  changedPaths=$changed.Lines
 }
 $previousSha=$commitSha
}
$config=Get-Content -LiteralPath (Join-Path $PcHome 'config.json') -Raw|ConvertFrom-Json
$coreRelease=Get-OptionalProperty $config 'coreRelease'
$publicationLedger=Read-JsonProjection 'local-publication-ledger.json'
$writerLastRun=Read-JsonProjection 'local-writer-last-run.json'
$coreLastRun=Read-JsonProjection 'local-core-release-last-run.json'
$archiveLastRun=Read-JsonProjection 'archive-sidecar-r7/last-run.json'
$archiveFileSha=if(Test-Path -LiteralPath $ArchivePath -PathType Leaf){(Get-FileHash -LiteralPath $ArchivePath -Algorithm SHA256).Hash.ToLowerInvariant()}else{$null}
$archiveText=if(Test-Path -LiteralPath $ArchivePath -PathType Leaf){Get-Content -LiteralPath $ArchivePath -Raw}else{''}
$archiveEmbeddedSha=[regex]::Match($archiveText,"const APPROVED='([a-f0-9]{40})';").Groups[1].Value
$worktree=Invoke-LocalGit @('status','--porcelain','--untracked-files=no')
if($worktree.ExitCode -ne 0){throw 'WORKTREE_STATUS_FAILED'}
[ordered]@{
 issue=6876
 stage='R19-WRITER-B-CHAIN-AND-LEDGER-AUDIT-R2'
 checkedAt=[DateTimeOffset]::Now.ToString('o')
 sourcePath=$SourceRoot
 branch=$CurrentBranch
 currentHeadSha=$CurrentHeadSha
 expectedCurrentHeadMatches=($CurrentHeadSha -ceq $ExpectedCurrentSha)
 currentCommitMetadata=$currentMeta.Lines
 approvedCommitSha=$ApprovedSha
 approvedCommitExists=$ApprovedCommitExists
 commonAncestor=$baseResult.Lines[0]
 commitsAfterApproval=$revResult.Lines.Count
 leftRightCounts=$countResult.Lines[0]
 allCommitsSingleParentLinearFromApproval=$linearFirstParent
 singleParentCommitCount=$nonMergeCount
 mergeCommitCount=$mergeCount
 exactWriterBOverlaySubjectCount=$exactMessageCount
 otherCommitSubjectCount=$otherMessageCount
 commitRows=$commitRows
 configSource=$config.source
 configEnabled=$config.enabled
 collectionTarget=$config.collectionTarget
 coreReleaseSource=(Get-OptionalProperty $coreRelease 'source')
 coreReleaseRequestId=(Get-OptionalProperty $coreRelease 'requestId')
 coreReleaseManifestSha256=(Get-OptionalProperty $coreRelease 'manifestSha256')
 publicationLedger=$publicationLedger
 writerLastRun=$writerLastRun
 coreLastRun=$coreLastRun
 archiveLastRun=$archiveLastRun
 installedArchiveSha256=$archiveFileSha
 embeddedArchiveApprovedSha=$archiveEmbeddedSha
 embeddedPinMatches=($archiveEmbeddedSha -ceq $ApprovedSha)
 trackedWorktreeClean=($worktree.Lines.Count -eq 0)
 trackedStatus=$worktree.Lines
 operationalWrites=0
 taskStarts=0
 databaseWrites=0
 providerCalls=0
}|ConvertTo-Json -Depth 14
