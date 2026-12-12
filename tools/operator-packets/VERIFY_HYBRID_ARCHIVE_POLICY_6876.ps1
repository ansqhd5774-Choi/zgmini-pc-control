#Requires -Version 5.1
# #6876 hybrid policy prototype verifier. Downloads to TEMP only; no production effects.
[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$GH='C:\Program Files\GitHub CLI\gh.exe'
$Git='C:\Program Files\Git\cmd\git.exe'
$Node='E:\ZGmini\runtime\node.exe'
$Repo='ansqhd5774-Choi/zgmini-pc-control'
$Pin='2519d7206ae27d081d5253e3082aad288469200f'
$Temp=Join-Path $env:TEMP ('ZGMINI-6876-HYBRID-POLICY-'+[guid]::NewGuid().ToString('N'))
$Files=@(
 @{Path='sidecar-b/research/hybrid-archive-policy-6876.mjs';Blob='da60da36692d5e29bb879e6237d6fbe5532101a8'}
 @{Path='sidecar-b/research/hybrid-archive-policy-6876.test.mjs';Blob='cf547c9bd716efdf900841cb5d3fe887b50cedb9'}
)
$Verified=0;$Syntax=0;$TestExit=99;$Output=@()
try {
 foreach($Exe in @($GH,$Git,$Node)){if(!(Test-Path -LiteralPath $Exe -PathType Leaf)){throw "REQUIRED_TOOL_MISSING: $Exe"}}
 New-Item -ItemType Directory -Path $Temp -Force|Out-Null
 Write-Host '=== SOURCE AND GIT BLOB ==='
 foreach($Spec in $Files){
  $Raw=& $GH api "repos/$Repo/contents/$($Spec.Path)?ref=$Pin"
  if($LASTEXITCODE -ne 0){throw "SOURCE_FETCH_FAILED: $($Spec.Path)"}
  $Obj=$Raw|ConvertFrom-Json
  $Dest=Join-Path $Temp ([IO.Path]::GetFileName($Spec.Path))
  [IO.File]::WriteAllBytes($Dest,[Convert]::FromBase64String($Obj.content))
  $Blob=(& $Git hash-object -- $Dest).Trim()
  if($LASTEXITCODE -ne 0 -or $Blob -cne $Spec.Blob -or $Obj.sha -cne $Spec.Blob){throw "BLOB_MISMATCH: $($Spec.Path)"}
  $Verified++
  Write-Host "PASS $Blob $($Spec.Path)"
 }
 Write-Host '=== NODE SYNTAX ==='
 foreach($Spec in $Files){
  $Dest=Join-Path $Temp ([IO.Path]::GetFileName($Spec.Path))
  & $Node --check $Dest
  if($LASTEXITCODE -ne 0){throw "NODE_SYNTAX_FAILED: $($Spec.Path)"}
  $Syntax++
 }
 & $Node --version
 if($LASTEXITCODE -ne 0){throw 'NODE_VERSION_FAILED'}
 Write-Host '=== HYBRID POLICY REGRESSION ==='
 Push-Location $Temp
 try{
  $Output=& $Node --test --test-reporter=tap .\hybrid-archive-policy-6876.test.mjs 2>&1
  $TestExit=$LASTEXITCODE
  $Output|ForEach-Object{Write-Host $_}
 }finally{Pop-Location}
 $Report=$Output -join [Environment]::NewLine
 $Passed=[regex]::Match($Report,'(?m)^# pass (\d+)\s*$').Groups[1].Value
 $Failed=[regex]::Match($Report,'(?m)^# fail (\d+)\s*$').Groups[1].Value
 $Success=($TestExit -eq 0 -and $Passed -eq '39' -and $Failed -eq '0')
 [ordered]@{
  issue=6876
  stage='HYBRID-NATIVE-LEGACY-POLICY-PROTOTYPE'
  checkedAt=[DateTimeOffset]::Now.ToString('o')
  sourceCommit=$Pin
  verifiedBlobs=$Verified
  syntaxChecks=$Syntax
  expectedTests=39
  passedTests=$Passed
  failedTests=$Failed
  testExit=$TestExit
  productionFilesChanged=0
  taskStarts=0
  databaseWrites=0
  providerCalls=0
  operationalWrites=0
  status=$(if($Success){'PASS'}else{'FAIL'})
 }|ConvertTo-Json -Depth 5
 if(!$Success){throw 'HYBRID_POLICY_REGRESSION_FAILED'}
}catch{Write-Error $_;throw}
finally{if(Test-Path -LiteralPath $Temp){Remove-Item -LiteralPath $Temp -Recurse -Force}}
