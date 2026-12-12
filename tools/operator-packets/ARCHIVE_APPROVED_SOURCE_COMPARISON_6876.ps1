#Requires -Version 5.1
# #6876 read-only comparison of approved Archive source vs installed checkout.
# No checkout, fetch, reset, config write, file write or Task execution.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$Git='C:\Program Files\Git\cmd\git.exe'
$Source='E:\ZGmini\projects\zgmini-earnings-history-pc-release'
$H='E:\ZGmini\data\pc-writer'
$Approved='c8ed53a3991212dd1778742cda8a86ac133e0796'
$ExpectedLegacy='72e78ff9fa311840b573973198db2a48fdda76ad'
$Archive=Join-Path $H 'archive-sidecar-r7\archive-run.mjs'
function Invoke-Git([string[]]$GitArgs){
 $out=& $script:Git -C $Source @GitArgs 2>&1
 $code=$LASTEXITCODE
 if($code -ne 0){throw ('GIT_COMMAND_FAILED: '+($GitArgs -join ' ')+' : '+($out -join ' '))}
 return [pscustomobject]@{Lines=[string[]]@($out)}
}
if(!(Test-Path -LiteralPath $Source -PathType Container)){throw 'SOURCE_DIRECTORY_MISSING'}
$head=(Invoke-Git @('rev-parse','HEAD')).Lines[0].Trim()
$branchLines=(Invoke-Git @('branch','--show-current')).Lines
$branchName=if($branchLines.Count -gt 0){$branchLines[0]}else{'(DETACHED)'}
$headMeta=(Invoke-Git @('show','-s','--format=%H%n%P%n%ct%n%s',$head)).Lines
$approvedExists=$true
try{$approvedMeta=(Invoke-Git @('show','-s','--format=%H%n%P%n%ct%n%s',$Approved)).Lines}catch{$approvedExists=$false;$approvedMeta=@()}
if(!$approvedExists){
 $config=Get-Content -LiteralPath (Join-Path $H 'config.json') -Raw|ConvertFrom-Json
 $archiveHash=if(Test-Path -LiteralPath $Archive -PathType Leaf){(Get-FileHash -LiteralPath $Archive -Algorithm SHA256).Hash.ToLowerInvariant()}else{$null}
 $archiveText=if(Test-Path -LiteralPath $Archive -PathType Leaf){Get-Content -LiteralPath $Archive -Raw}else{''}
 $pin=[regex]::Match($archiveText,"const APPROVED='([a-f0-9]{40})';").Groups[1].Value
 $status=(Invoke-Git @('status','--porcelain','--untracked-files=no')).Lines
 [ordered]@{
  issue=6876;stage='R19-APPROVED-SOURCE-COMPARISON'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourcePath=$Source;branch=$branchName;head=$head
  headMatchesExpectedLegacy=($head -ceq $ExpectedLegacy)
  configSource=$config.source;configMatchesHead=($config.source -ceq $head)
  configEnabled=$config.enabled;collectionTarget=$config.collectionTarget
  approvedSha=$Approved;approvedCommitExists=$false
  approvedIsAncestor=$null;currentIsAncestorOfApproved=$null
  ancestryStatus='NOT_COMPARABLE_APPROVED_OBJECT_MISSING'
  trackedWorktreeClean=($status.Count -eq 0);trackedStatus=$status
  archiveFileSha256=$archiveHash;archiveEmbeddedApprovedSha=$pin
  archiveEmbeddedPinMatches=($pin -ceq $Approved)
  writes=0;taskStarts=0;databaseWrites=0;providerCalls=0
 }|ConvertTo-Json -Depth 6
 return
}
& $Git -C $Source merge-base --is-ancestor $Approved $head 2>$null
$approvedAncestorExit=$LASTEXITCODE
if($approvedAncestorExit -gt 1){throw 'APPROVED_ANCESTRY_CHECK_FAILED'}
$approvedAncestor=($approvedAncestorExit -eq 0)
& $Git -C $Source merge-base --is-ancestor $head $Approved 2>$null
$headAncestorExit=$LASTEXITCODE
if($headAncestorExit -gt 1){throw 'CURRENT_ANCESTRY_CHECK_FAILED'}
$headAncestor=($headAncestorExit -eq 0)
$counts=(Invoke-Git @('rev-list','--left-right','--count',"$Approved...$head")).Lines[0]
$mergeBase=$null
try{$mergeBase=(Invoke-Git @('merge-base',$Approved,$head)).Lines[0]}catch{}
$diffNames=(Invoke-Git @('diff','--name-status',"$Approved...$head")).Lines
$diffStat=(Invoke-Git @('diff','--stat',"$Approved...$head")).Lines
$log=(Invoke-Git @('log','--oneline','--decorate','--max-count=20',"$Approved..$head")).Lines
$config=Get-Content -LiteralPath (Join-Path $H 'config.json') -Raw|ConvertFrom-Json
$archiveHash=if(Test-Path -LiteralPath $Archive -PathType Leaf){(Get-FileHash -LiteralPath $Archive -Algorithm SHA256).Hash.ToLowerInvariant()}else{$null}
$archiveText=if(Test-Path -LiteralPath $Archive -PathType Leaf){Get-Content -LiteralPath $Archive -Raw}else{''}
$pin=[regex]::Match($archiveText,"const APPROVED='([a-f0-9]{40})';").Groups[1].Value
$status=(Invoke-Git @('status','--porcelain','--untracked-files=no')).Lines
[ordered]@{
 issue=6876
 stage='R19-APPROVED-SOURCE-COMPARISON'
 checkedAt=[DateTimeOffset]::Now.ToString('o')
 sourcePath=$Source
 branch=$branchName
 head=$head
 headMatchesExpectedLegacy=($head -ceq $ExpectedLegacy)
 configSource=$config.source
 configMatchesHead=($config.source -ceq $head)
 configEnabled=$config.enabled
 collectionTarget=$config.collectionTarget
 approvedSha=$Approved
 approvedCommitExists=$approvedExists
 approvedCommit=($approvedMeta -join [Environment]::NewLine)
 currentCommit=($headMeta -join [Environment]::NewLine)
 approvedIsAncestor=$approvedAncestor
 currentIsAncestorOfApproved=$headAncestor
 leftRightCounts=$counts
 mergeBase=$mergeBase
 aheadCommits=$log
 changedFiles=$diffNames
 diffStat=$diffStat
 trackedWorktreeClean=($status.Count -eq 0)
 trackedStatus=$status
 archiveFileSha256=$archiveHash
 archiveEmbeddedApprovedSha=$pin
 archiveEmbeddedPinMatches=($pin -ceq $Approved)
 writes=0;taskStarts=0;databaseWrites=0;providerCalls=0
}|ConvertTo-Json -Depth 8
