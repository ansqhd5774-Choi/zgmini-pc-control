// Fixed A-grade capability observation. No Cline task, model generation,
// arbitrary command, package installation, or configuration change.
// Keep local model identifiers private; expose only the fixed target-model presence verdict.
// The model-presence field is boolean only; null means at least one /api/tags identity was not safely recognized.
import {runFixedPowerShell} from './process-inventory-readonly.mjs';
import http from 'node:http';

const SCRIPT=String.raw`$ErrorActionPreference='Stop'
$c=Get-Command -Name cline -CommandType Application,ExternalScript -ErrorAction SilentlyContinue | Select-Object -First 1
$kind='NOT_FOUND'
$launcherHash=$null
if($c){
 $kind='DISCOVERED'
 $p=[string]$c.Source
 if($p -match '^[A-Za-z]:\\' -and (Test-Path -LiteralPath $p -PathType Leaf)){
  $item=Get-Item -LiteralPath $p
  if(-not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){
   $launcherHash=(Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant()
   switch($item.Extension.ToLowerInvariant()){
    '.cmd' {$kind='CMD_WRAPPER'}
    '.ps1' {$kind='POWERSHELL_WRAPPER'}
    '.exe' {$kind='EXECUTABLE'}
    default {$kind='OTHER_LAUNCHER'}
   }
  }
 }
}
# Probe only fixed npm launcher locations, never run a launcher or read npm credentials.
$roots=@()
if($env:APPDATA){$roots+=Join-Path $env:APPDATA 'npm'}
if($env:NPM_CONFIG_PREFIX -and $env:NPM_CONFIG_PREFIX -match '^[A-Za-z]:\\'){$roots+=$env:NPM_CONFIG_PREFIX}
$profileScan='COMPLETE'
try {
 $profiles=@(Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList\*' -ErrorAction Stop | Where-Object {$_.PSChildName -match '^S-1-5-21-'})
 if($profiles.Count -gt 64){$profileScan='PARTIAL'}
 foreach($profile in ($profiles | Select-Object -First 64)){
  $p=[Environment]::ExpandEnvironmentVariables([string]$profile.ProfileImagePath)
  if($p -match '^[A-Za-z]:\\'){$roots+=Join-Path $p 'AppData\Roaming\npm'}
 }
}catch{$profileScan='PARTIAL'}
$npmFound=$false
foreach($root in ($roots | Select-Object -Unique)){
 foreach($leaf in @('cline.cmd','cline.ps1','cline.exe')){
  try {
   $item=Get-Item -LiteralPath (Join-Path $root $leaf) -ErrorAction Stop
   if(-not $item.PSIsContainer -and -not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)){$npmFound=$true}
  }catch [System.Management.Automation.ItemNotFoundException]{}catch{$profileScan='PARTIAL'}
 }
}
$extensions=@()
$extensionRoot=Join-Path $env:USERPROFILE '.vscode\extensions'
if(Test-Path -LiteralPath $extensionRoot -PathType Container){
 $extensions=@(Get-ChildItem -LiteralPath $extensionRoot -Directory | Where-Object {$_.Name -match '^(saoudrizwan\.claude-dev|cline\.cline)-[0-9]'})
}
$providerTimeoutStatus='READ_FAILED'
$providerTimeoutMs=$null
try {
 if([string]::IsNullOrWhiteSpace($env:USERPROFILE) -or $env:USERPROFILE -notmatch '^[A-Za-z]:\\'){
  $providerTimeoutStatus='READ_FAILED'
 } else {
  $directories=@(
   (Join-Path $env:USERPROFILE '.cline'),
   (Join-Path $env:USERPROFILE '.cline\\data'),
   (Join-Path $env:USERPROFILE '.cline\\data\\settings')
  )
  $safePath=$true
  foreach($directory in $directories){
   try{$attributes=[IO.File]::GetAttributes($directory)}
   catch [IO.FileNotFoundException]{$providerTimeoutStatus='FILE_NOT_FOUND';$safePath=$false;break}
   catch [IO.DirectoryNotFoundException]{$providerTimeoutStatus='FILE_NOT_FOUND';$safePath=$false;break}
   if(($attributes -band [IO.FileAttributes]::Directory) -eq 0 -or
      ($attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){
    $providerTimeoutStatus='READ_FAILED';$safePath=$false;break
   }
  }
  if($safePath){
   $providerFile=Join-Path $env:USERPROFILE '.cline\\data\\settings\\providers.json'
   try{$fileAttributes=[IO.File]::GetAttributes($providerFile)}
   catch [IO.FileNotFoundException]{$providerTimeoutStatus='FILE_NOT_FOUND';$fileAttributes=$null}
   catch [IO.DirectoryNotFoundException]{$providerTimeoutStatus='FILE_NOT_FOUND';$fileAttributes=$null}
   if($null -ne $fileAttributes){
    if(($fileAttributes -band [IO.FileAttributes]::Directory) -ne 0 -or
       ($fileAttributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){
     $providerTimeoutStatus='READ_FAILED'
    } else {
     $fileInfo=New-Object IO.FileInfo($providerFile)
     if($fileInfo.Length -gt 65536){$providerTimeoutStatus='READ_FAILED'}
     else {
      $json=[IO.File]::ReadAllText($providerFile,[Text.Encoding]::UTF8)
      $settings=ConvertFrom-Json -InputObject $json -ErrorAction Stop
      $ollamaSettings=$settings.providers.ollama.settings
      if($null -eq $ollamaSettings -or
         -not ($ollamaSettings.PSObject.Properties.Name -contains 'timeout')){
       $providerTimeoutStatus='VALUE_NOT_FOUND'
      } else {
       $value=$ollamaSettings.timeout
       $number=0.0
       $parsed=($value -is [ValueType] -and
        -not ($value -is [bool]) -and
        [double]::TryParse([Convert]::ToString($value,[Globalization.CultureInfo]::InvariantCulture),
         [Globalization.NumberStyles]::Float,[Globalization.CultureInfo]::InvariantCulture,[ref]$number))
       if(-not $parsed -or [double]::IsNaN($number) -or [double]::IsInfinity($number) -or
          $number -lt 1 -or $number -gt 3600000 -or [math]::Floor($number) -ne $number){
        $providerTimeoutStatus='INVALID'
       } else {
        $providerTimeoutStatus='VALID'
        $providerTimeoutMs=[int64]$number
       }
      }
     }
    }
   }
  }
 }
}catch{$providerTimeoutStatus='READ_FAILED';$providerTimeoutMs=$null}
$helpers=[ordered]@{}
foreach($name in @('zg-issue.ps1','zg-pack.ps1','zg-report.ps1')){
 $p=Join-Path 'E:\ZGmini\VScode\tools' $name
 $helpers[$name]=[bool](Test-Path -LiteralPath $p -PathType Leaf)
}
[ordered]@{schema='ZGMINI_CLINE_CAPABILITY_V1';cliDiscovered=[bool]$c;launcherKind=$kind;launcherSha256=$launcherHash;extensionCount=$extensions.Count;helpers=$helpers;npmLauncherFound=$npmFound;profileScan=$profileScan;providerTimeoutStatus=$providerTimeoutStatus;providerTimeoutMs=$providerTimeoutMs} | ConvertTo-Json -Compress -Depth 3`;

const kinds=new Set(['NOT_FOUND','DISCOVERED','CMD_WRAPPER','POWERSHELL_WRAPPER','EXECUTABLE','OTHER_LAUNCHER']);
const helperNames=['zg-issue.ps1','zg-pack.ps1','zg-report.ps1'];
const providerTimeoutStates=new Set(['FILE_NOT_FOUND','VALUE_NOT_FOUND','VALID','INVALID','READ_FAILED']);
export function sanitizeClineCapability(raw){
 if(raw?.schema!=='ZGMINI_CLINE_CAPABILITY_V1'||typeof raw.cliDiscovered!=='boolean'||!kinds.has(raw.launcherKind)||
    (raw.launcherSha256!==null&&!/^[a-f0-9]{64}$/.test(raw.launcherSha256??''))||
    !Number.isSafeInteger(raw.extensionCount)||raw.extensionCount<0||
    !raw.helpers||!helperNames.every(k=>typeof raw.helpers[k]==='boolean')||
    !providerTimeoutStates.has(raw.providerTimeoutStatus)||
    (raw.providerTimeoutStatus==='VALID'?
      (!Number.isSafeInteger(raw.providerTimeoutMs)||raw.providerTimeoutMs<1||raw.providerTimeoutMs>3600000):
      raw.providerTimeoutMs!==null)||
    raw.cliDiscovered===(raw.launcherKind==='NOT_FOUND'))return null;
 return {cli:{status:raw.cliDiscovered?'DISCOVERED':'NOT_FOUND',kind:raw.launcherKind,launcherSha256:raw.launcherSha256},
  npm:{status:typeof raw.npmLauncherFound==='boolean'&&['COMPLETE','PARTIAL'].includes(raw.profileScan)?(raw.npmLauncherFound?'FOUND':raw.profileScan==='COMPLETE'?'NOT_FOUND_IN_DEFAULT_PATHS':'UNKNOWN'):'UNKNOWN',scope:'DEFAULT_PROFILE_PATHS_AND_CURRENT_PREFIX'},
  extensionCount:raw.extensionCount,helpers:Object.fromEntries(helperNames.map(k=>[k,raw.helpers[k]])),
  providerTimeout:{status:raw.providerTimeoutStatus,timeoutMs:raw.providerTimeoutMs}};
}
export function readLocalOllamaVersion({request=http.request}={}){
 return new Promise(resolve=>{
  let req,done=false,timer;
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value);};
  const unavailable=()=>finish({status:'UNAVAILABLE'});
  timer=setTimeout(()=>{unavailable();req?.destroy();},5000);
  try{
   req=request({hostname:'127.0.0.1',port:11434,path:'/api/version',method:'GET',agent:false},res=>{
    if(res.statusCode!==200){res.resume();unavailable();return;}
    let size=0;const chunks=[];
    res.on('data',b=>{size+=b.length;if(size>1024){unavailable();req.destroy();return;}chunks.push(Buffer.from(b));});
    res.on('error',unavailable);
    res.on('end',()=>{
     try{
      const v=JSON.parse(Buffer.concat(chunks).toString('utf8')).version;
      const m=typeof v==='string'&&/^(\d{1,6})\.(\d{1,6})\.(\d{1,6})(?:[-+][A-Za-z0-9.-]{1,40})?$/.exec(v);
      if(!m)return unavailable();
      finish({status:'REACHABLE',majorVersion:Number(m[1]),minorVersion:Number(m[2]),patchVersion:Number(m[3])});
     }catch{unavailable();}
    });
   });
   req.on('error',unavailable);
   req.end();
  }catch{unavailable();}
 });
}
export function readLocalOllamaModels({request=http.request}={}){
 return new Promise(resolve=>{
  let req,done=false,timer;
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value);};
  const unavailable=()=>finish({status:'UNAVAILABLE'});
  timer=setTimeout(()=>{unavailable();req?.destroy();},5000);
  try{
   req=request({hostname:'127.0.0.1',port:11434,path:'/api/tags',method:'GET',agent:false},res=>{
    if(res.statusCode!==200){res.resume();unavailable();return;}
    let size=0;const chunks=[];
    res.on('data',b=>{size+=b.length;if(size>262144){unavailable();req?.destroy();return;}chunks.push(Buffer.from(b));});
    res.on('error',unavailable);
    res.on('end',()=>{
     try{
      const models=JSON.parse(Buffer.concat(chunks).toString('utf8')).models;
      if(!Array.isArray(models))return unavailable();
      const names=models.map(m=>m?.name??m?.model);
      const namesValid=names.every(n=>typeof n==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,119}$/.test(n));
      finish({status:'REACHABLE',modelCount:models.length,targetModelInstalled:namesValid?names.some(n=>n==='qwen3:8b'):null});
     }catch{unavailable();}
    });
   });
   req.on('error',unavailable);req.end();
  }catch{unavailable();}
 });
}
export async function inspectClineCommunicationReadonly({run=runFixedPowerShell,ollama=readLocalOllamaVersion,models=readLocalOllamaModels}={}){
 const safe={operationalWrites:0,providerCalls:0,d1Writes:0,modelInferenceCalls:0,clineMessageSent:false};
 const observed=await run(SCRIPT,{timeoutMs:15000,maxOutputBytes:8192});
 if(observed.status!=='PASS')return {status:'STATE_UNKNOWN',code:'CLINE_CAPABILITY_QUERY_FAILED',...safe};
 let result;
 try{result=sanitizeClineCapability(JSON.parse(observed.stdout.replace(/^\uFEFF/,'').trim()));}catch{}
 if(!result)return {status:'STATE_UNKNOWN',code:'CLINE_CAPABILITY_REPORT_INVALID',...safe};
 return {status:'PASS',code:'CLINE_CAPABILITY_OBSERVED',...safe,...result,ollama:await ollama(),ollamaModels:await models()};
}
