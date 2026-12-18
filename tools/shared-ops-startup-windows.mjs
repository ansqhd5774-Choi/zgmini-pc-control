import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {allowedMask,resolveProtectedStartupPath,verifyProtectedStartupIdentity} from './shared-ops-startup-protection.mjs';
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const hash=b=>createHash('sha256').update(b).digest('hex');
const serialize=v=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x);
const quote=s=>"'"+s.replaceAll("'","''")+"'";
export function createWindowsStartupPorts({readReceiverIdentity,run=execFileSync,io=fs,platform=process.platform,env=process.env}={}){
 if(platform!=='win32'||env.GITHUB_ACTIONS||env.RUNNER_NAME||typeof readReceiverIdentity!=='function')throw Error('WINDOWS_OWNER_REQUIRED');
 const query=script=>JSON.parse(run(ps,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false);"+script],{encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:262144,stdio:['ignore','pipe','ignore']}));
 const readIdentity=async()=>{
  const receiver=await readReceiverIdentity();
  const host=query("$s=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value; $p=Get-ItemProperty -LiteralPath ('HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\ProfileList\\'+$s); [pscustomobject]@{watchdogSid=$s;profilePath=[Environment]::ExpandEnvironmentVariables($p.ProfileImagePath);appData=[Environment]::GetFolderPath('ApplicationData')} | ConvertTo-Json -Compress");
  if(!host||typeof host!=='object'||Array.isArray(host)||Object.keys(host).sort().join(',')!=='appData,profilePath,watchdogSid'||Object.values(host).some(v=>typeof v!=='string'||!v))throw Error('HOST');
  const r=receiver;
  if(!r||!Number.isSafeInteger(r.pid)||r.pid<1||r.pid>2147483647||!Number.isSafeInteger(r.bootAt)||r.bootAt<1||typeof r.nonce!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(r.nonce)||typeof r.creationDate!=='string'||!/^\d{14}\.\d{6}[+-]\d{3}$/.test(r.creationDate)||typeof r.sessionId!=='string'||!/^\d{1,9}$/.test(r.sessionId)||typeof r.sourceSha!=='string'||!/^[a-f0-9]{40}$/.test(r.sourceSha)||typeof r.startupSha256!=='string'||!/^[a-f0-9]{64}$/.test(r.startupSha256))throw Error('RECEIVER');
  const receiverBinding=hash(JSON.stringify([r.pid,r.nonce,r.bootAt,r.creationDate,r.sessionId,r.captureSid,r.identifySid,r.sourceSha,r.startupSha256]));
  return {...host,captureSid:r.captureSid,identifySid:r.identifySid,receiverBinding,startupSha256:r.startupSha256};
 };
 const chain=file=>{
  const root=path.win32.parse(file).root,paths=[file];
  for(let q=file;q!==root;){const next=path.win32.dirname(q);if(next===q)throw Error('PATH');paths.push(next);q=next;}
  return paths.reverse();
 };
 const readAcl=async(file,sid)=>{
  if(file!==resolveProtectedStartupPath(await readIdentity()))throw Error('PATH');
  const paths=chain(file);
  const script="$s=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;if($s -cne "+quote(sid)+"){throw 'SID'};$trusted=@('S-1-5-18','S-1-5-32-544',$s);$paths=@("+paths.map(quote).join(',')+");"+
   String.raw`$rows=@(foreach($p in $paths){$i=Get-Item -LiteralPath $p -Force;if(($i.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw 'REPARSE'};$a=Get-Acl -LiteralPath $p;$r=[Security.AccessControl.RawSecurityDescriptor]::new($a.GetSecurityDescriptorBinaryForm(),0);if($null -eq $r.DiscretionaryAcl -or $trusted -notcontains $r.Owner.Value){throw 'OWNER'};foreach($ace in $r.DiscretionaryAcl){if($ace -isnot [Security.AccessControl.CommonAce] -or $ace.IsCallback){throw 'ACE'};if($ace.AceQualifier -eq [Security.AccessControl.AceQualifier]::AccessAllowed){if($trusted -notcontains $ace.SecurityIdentifier.Value -and ($ace.AccessMask -band (-bnot ([int]${allowedMask}))) -ne 0){throw 'ACCESS'}}elseif($ace.AceQualifier -ne [Security.AccessControl.AceQualifier]::AccessDenied){throw 'ACE'}};[pscustomobject]@{path=$p;sddl=$r.GetSddlForm([Security.AccessControl.AccessControlSections]::All)}});ConvertTo-Json -InputObject $rows -Compress`;
  const rows=query(script);
  if(!Array.isArray(rows)||rows.length!==paths.length||rows.some((r,i)=>r?.path!==paths[i]||typeof r.sddl!=='string'||!r.sddl))throw Error('ACL');
  return hash(JSON.stringify(rows));
 };
 const readStableBytes=async file=>{
  if(file!==resolveProtectedStartupPath(await readIdentity()))throw Error('PATH');
  const inspect=()=>chain(file).map((p,i)=>{const s=io.lstatSync(p,{bigint:true});if(s.isSymbolicLink()||(i===chain(file).length-1?(!s.isFile()||s.nlink!==1n||s.size<1n||s.size>131072n):!s.isDirectory()))throw Error('FILE');return [s.dev,s.ino,s.size,s.mtimeMs,s.ctimeMs,s.nlink];});
  const before=inspect(),fd=io.openSync(file,'r');
  try{const a=io.fstatSync(fd,{bigint:true});if(serialize([a.dev,a.ino,a.size,a.mtimeMs,a.ctimeMs,a.nlink])!==serialize(before.at(-1)))throw Error('DRIFT');const bytes=Buffer.alloc(Number(a.size));for(let offset=0;offset<bytes.length;){const n=io.readSync(fd,bytes,offset,bytes.length-offset,offset);if(!Number.isInteger(n)||n<=0||n>bytes.length-offset)throw Error('READ');offset+=n;}const b=io.fstatSync(fd);if(serialize([b.dev,b.ino,b.size,b.mtimeMs,b.ctimeMs,b.nlink])!==serialize(before.at(-1))||serialize(inspect())!==serialize(before))throw Error('DRIFT');return bytes;}finally{io.closeSync(fd);}
 };
 return {readIdentity,readAcl,readStableBytes};
}
export async function verifyWindowsStartup(options){try{return await verifyProtectedStartupIdentity({...createWindowsStartupPorts(options),expectedSha256:options.expectedSha256});}catch{return {status:'UNKNOWN'};}}
