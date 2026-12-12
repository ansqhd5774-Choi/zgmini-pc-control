#Requires -Version 5.1
# #6876 Read-only source-role and Native-cycle correlation.
# No Git commands, Task starts, DB/provider calls, file writes, or config changes.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$HomePath='E:\ZGmini\data\pc-writer'
$LegacyRoot='E:\ZGmini\projects\zgmini-earnings-history-pc-release'
$ArchivePath=Join-Path $HomePath 'archive-sidecar-r7\archive-run.mjs'
function Get-Property($Object,[string]$Name){
 if($null -eq $Object){return $null}
 if($Object -is [System.Collections.IDictionary]){
  if($Object.Contains($Name)){return $Object[$Name]}
  return $null
 }
 $p=$Object.PSObject.Properties[$Name]
 if($null -eq $p){return $null}
 return $p.Value
}
function Read-JsonFile([string]$Relative){
 $full=Join-Path $HomePath $Relative
 if(!(Test-Path -LiteralPath $full -PathType Leaf)){return [ordered]@{path=$Relative;exists=$false}}
 $file=Get-Item -LiteralPath $full
 try{$obj=Get-Content -LiteralPath $full -Raw|ConvertFrom-Json}catch{return [ordered]@{path=$Relative;exists=$true;parse='FAILED';lastWriteTime=$file.LastWriteTime.ToString('o')}}
 $row=[ordered]@{path=$Relative;exists=$true;lastWriteTime=$file.LastWriteTime.ToString('o')}
 foreach($name in @('at','status','source','coreCheckoutSourceSha','runId','coreCycleId','pid','createdAtMs','mode','publicationExit','collectionStatus','allBusinessDataVerified','nativeOriginVerified','schema')){$row[$name]=Get-Property $obj $name}
 $release=Get-Property $obj 'coreRelease'
 if($release){$row.coreRelease=[ordered]@{
  source=(Get-Property $release 'source')
  requestId=(Get-Property $release 'requestId')
  manifestSha256=(Get-Property $release 'manifestSha256')
  activationId=(Get-Property $release 'activationId')
 }}
 $exec=Get-Property $obj 'coreReleaseExecution'
 if($exec){
  $execRelease=Get-Property $exec 'coreRelease'
  $row.coreReleaseExecution=[ordered]@{
   runId=(Get-Property $exec 'runId')
   pid=(Get-Property $exec 'pid')
   source=(Get-Property $execRelease 'source')
   requestId=(Get-Property $execRelease 'requestId')
   manifestSha256=(Get-Property $execRelease 'manifestSha256')
   activationId=(Get-Property $execRelease 'activationId')
   nativeOriginVerified=(Get-Property $exec 'nativeOriginVerified')
  }
 }
 $lineage=Get-Property $obj 'coreResultLineage'
 if($lineage){
  $collection=Get-Property $lineage 'collection'
  $writerEvidence=Get-Property $lineage 'writer'
  $row.coreResultLineage=[ordered]@{
   status=(Get-Property $lineage 'status')
   coreCycleId=(Get-Property $lineage 'coreCycleId')
   collectionSource=(Get-Property $collection 'source')
   collectionStatus=(Get-Property $collection 'status')
   writerSource=(Get-Property $writerEvidence 'source')
   writerStatus=(Get-Property $writerEvidence 'status')
   writerMode=(Get-Property $writerEvidence 'mode')
  }
 }
 return $row
}
function Get-FileSha([string]$path){
 if(!(Test-Path -LiteralPath $path -PathType Leaf)){return $null}
 return (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
}
$config=Get-Content -LiteralPath (Join-Path $HomePath 'config.json') -Raw|ConvertFrom-Json
$native=Get-Property $config 'coreRelease'
$install=Get-Property $config 'coreReleaseInstall'
$lock=Read-JsonFile 'local-cycle.lock'
$completed=Read-JsonFile 'local-core-completed-last-run.json'
$coreRun=Read-JsonFile 'local-core-release-last-run.json'
$writer=Read-JsonFile 'local-writer-last-run.json'
$publication=Read-JsonFile 'local-publication-ledger.json'
$archiveRun=Read-JsonFile 'archive-sidecar-r7/last-run.json'
$legacyHead=$null;$legacyError=$null
if(Test-Path -LiteralPath $LegacyRoot -PathType Container){
 $git='C:\Program Files\Git\cmd\git.exe'
 $h=& $git -C $LegacyRoot rev-parse HEAD 2>&1
 if($LASTEXITCODE -eq 0){$legacyHead=([string]$h).Trim()}else{$legacyError=($h -join ' ')}
}
$archiveHash=Get-FileSha $ArchivePath
$archiveText=if(Test-Path -LiteralPath $ArchivePath -PathType Leaf){Get-Content -LiteralPath $ArchivePath -Raw}else{''}
$embeddedPin=[regex]::Match($archiveText,"const APPROVED='([a-f0-9]{40})';").Groups[1].Value
$processRows=@(Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='wscript.exe'"|Where-Object{
 $_.CommandLine -and ($_.CommandLine -match 'core-release-entry\.mjs|local-cycle\.mjs|run-local-core\.vbs|archive-run\.mjs')
}|ForEach-Object{
 [ordered]@{
  pid=[int]$_.ProcessId
  parentPid=[int]$_.ParentProcessId
  name=$_.Name
  createdAt=$_.CreationDate.ToUniversalTime().ToString('o')
 }
})
$selectedSource=Get-Property $native 'source'
$nativeInstallSummary=$null
if($install){$nativeInstallSummary=[ordered]@{source=(Get-Property $install 'source');requestId=(Get-Property $install 'requestId');manifestSha256=(Get-Property $install 'manifestSha256')}}
$writerSource=$writer.source
$publicationSource=$publication.source
$completedSource=$completed.coreCheckoutSourceSha
$completedNativeSource=Get-Property (Get-Property $completed 'coreReleaseExecution') 'source'
$completedCoreReleaseSource=Get-Property (Get-Property $completed 'coreRelease') 'source'
$writerCycle=$writer.coreCycleId
$completedCycle=$completed.coreCycleId
[ordered]@{
 issue=6876
 stage='R19-SOURCE-ROLE-AND-CYCLE-CORRELATION'
 checkedAt=[DateTimeOffset]::Now.ToString('o')
 legacy=[ordered]@{root=$LegacyRoot;head=$legacyHead;headError=$legacyError;configSource=$config.source;headMatchesConfig=($legacyHead -ceq $config.source)}
 nativeSelection=[ordered]@{
  source=$selectedSource
  requestId=(Get-Property $native 'requestId')
  manifestSha256=(Get-Property $native 'manifestSha256')
  activationId=(Get-Property $native 'activationId')
  enabled=(Get-Property $native 'enabled')
 }
 nativeInstall=$nativeInstallSummary
 cycleLock=$lock
 coreCompleted=$completed
 coreLaunchReceipt=$coreRun
 writerLastRun=$writer
 publicationLedger=$publication
 archiveLastRun=$archiveRun
 sourceRoleComparison=[ordered]@{
  legacyHeadEqualsConfigSource=($legacyHead -ceq $config.source)
  selectedNativeEqualsWriterSource=($selectedSource -ceq $writerSource)
  selectedNativeEqualsPublicationSource=($selectedSource -ceq $publicationSource)
  selectedNativeEqualsCompletedNativeSource=($selectedSource -ceq $completedNativeSource)
  selectedNativeEqualsCompletedCoreReleaseSource=($selectedSource -ceq $completedCoreReleaseSource)
  selectedNativeEqualsCompletedCheckoutSource=($selectedSource -ceq $completedSource)
  writerCycleEqualsCompletedCycle=($writerCycle -ceq $completedCycle)
 }
 installedArchive=[ordered]@{
  sha256=$archiveHash
  embeddedApprovedSha=$embeddedPin
  legacySourceMatchesEmbeddedPin=($config.source -ceq $embeddedPin)
  currentLegacyHeadMatchesEmbeddedPin=($legacyHead -ceq $embeddedPin)
  writerSourceMatchesEmbeddedPin=($writerSource -ceq $embeddedPin)
 }
 relatedProcesses=$processRows
 relatedProcessCount=$processRows.Count
 operationalWrites=0
 taskStarts=0
 databaseWrites=0
 providerCalls=0
}|ConvertTo-Json -Depth 12
