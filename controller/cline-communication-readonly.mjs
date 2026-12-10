// Fixed A-grade capability observation. No Cline task, model generation,
// arbitrary command, package installation, or configuration change.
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
$extensions=@()
$extensionRoot=Join-Path $env:USERPROFILE '.vscode\extensions'
if(Test-Path -LiteralPath $extensionRoot -PathType Container){
 $extensions=@(Get-ChildItem -LiteralPath $extensionRoot -Directory | Where-Object {$_.Name -match '^(saoudrizwan\.claude-dev|cline\.cline)-[0-9]'})
}
$helpers=[ordered]@{}
foreach($name in @('zg-issue.ps1','zg-pack.ps1','zg-report.ps1')){
 $p=Join-Path 'E:\ZGmini\VScode\tools' $name
 $helpers[$name]=[bool](Test-Path -LiteralPath $p -PathType Leaf)
}
[ordered]@{schema='ZGMINI_CLINE_CAPABILITY_V1';cliDiscovered=[bool]$c;launcherKind=$kind;launcherSha256=$launcherHash;extensionCount=$extensions.Count;helpers=$helpers} | ConvertTo-Json -Compress -Depth 3`;

const kinds=new Set(['NOT_FOUND','DISCOVERED','CMD_WRAPPER','POWERSHELL_WRAPPER','EXECUTABLE','OTHER_LAUNCHER']);
const helperNames=['zg-issue.ps1','zg-pack.ps1','zg-report.ps1'];
export function sanitizeClineCapability(raw){
 if(raw?.schema!=='ZGMINI_CLINE_CAPABILITY_V1'||typeof raw.cliDiscovered!=='boolean'||!kinds.has(raw.launcherKind)||
    (raw.launcherSha256!==null&&!/^[a-f0-9]{64}$/.test(raw.launcherSha256??''))||
    !Number.isSafeInteger(raw.extensionCount)||raw.extensionCount<0||
    !raw.helpers||!helperNames.every(k=>typeof raw.helpers[k]==='boolean')||
    raw.cliDiscovered===(raw.launcherKind==='NOT_FOUND'))return null;
 return {cli:{status:raw.cliDiscovered?'DISCOVERED':'NOT_FOUND',kind:raw.launcherKind,launcherSha256:raw.launcherSha256},
  extensionCount:raw.extensionCount,helpers:Object.fromEntries(helperNames.map(k=>[k,raw.helpers[k]]))};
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
export async function inspectClineCommunicationReadonly({run=runFixedPowerShell,ollama=readLocalOllamaVersion}={}){
 const safe={operationalWrites:0,providerCalls:0,d1Writes:0,modelInferenceCalls:0,clineMessageSent:false};
 const observed=await run(SCRIPT,{timeoutMs:15000,maxOutputBytes:8192});
 if(observed.status!=='PASS')return {status:'STATE_UNKNOWN',code:'CLINE_CAPABILITY_QUERY_FAILED',...safe};
 let result;
 try{result=sanitizeClineCapability(JSON.parse(observed.stdout.replace(/^\uFEFF/,'').trim()));}catch{}
 if(!result)return {status:'STATE_UNKNOWN',code:'CLINE_CAPABILITY_REPORT_INVALID',...safe};
 return {status:'PASS',code:'CLINE_CAPABILITY_OBSERVED',...safe,...result,ollama:await ollama()};
}
