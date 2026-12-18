import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolveProtectedStartupPath,verifyProtectedStartupIdentity} from './shared-ops-startup-protection.mjs';
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const hash=b=>createHash('sha256').update(b).digest('hex');
const quote=s=>"'"+s.replaceAll("'","''")+"'";
export function createWindowsStartupPorts({readReceiverIdentity,run=execFileSync,io=fs,platform=process.platform,env=process.env}={}){
 if(platform!=='win32'||env.GITHUB_ACTIONS||env.RUNNER_NAME||typeof readReceiverIdentity!=='function')throw Error('WINDOWS_OWNER_REQUIRED');
 const query=script=>JSON.parse(run(ps,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';"+script],{encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:262144,stdio:['ignore','pipe','ignore']}));
 const readIdentity=async()=>{
  const receiver=await readReceiverIdentity();
  const host=query("$s=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value; $p=Get-ItemProperty -LiteralPath ('HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\ProfileList\\'+$s); [pscustomobject]@{watchdogSid=$s;profilePath=[Environment]::ExpandEnvironmentVariables($p.ProfileImagePath);appData=[Environment]::GetFolderPath('ApplicationData')} | ConvertTo-Json -Compress");
  return {...host,captureSid:receiver?.captureSid,identifySid:receiver?.identifySid};
 };
 const chain=file=>{
  const root=path.win32.parse(file).root,paths=[file];
  for(let q=file;q!==root;){const next=path.win32.dirname(q);if(next===q)throw Error('PATH');paths.push(next);q=next;}
  return paths;
 };
 const readAcl=async(file,sid)=>{
  if(file!==resolveProtectedStartupPath(await readIdentity()))throw Error('PATH');
  const paths=chain(file);
  const script="$s=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;if($s -cne "+quote(sid)+"){throw 'SID'};$trusted=@('S-1-5-18','S-1-5-32-544',$s);$paths=@("+paths.map(quote).join(',')+");"+
   String.raw`$rows=@(foreach($p in $paths){$i=Get-Item -LiteralPath $p -Force;if(($i.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw 'REPARSE'};$a=Get-Acl -LiteralPath $p;$r=[Security.AccessControl.RawSecurityDescriptor]::new($a.GetSecurityDescriptorBinaryForm(),0);if($null -eq $r.DiscretionaryAcl -or $trusted -notcontains $r.Owner.Value){throw 'OWNER'};foreach($ace in $r.DiscretionaryAcl){if($ace -isnot [Security.AccessControl.CommonAce] -or $ace.IsCallback){throw 'ACE'};if($ace.AceQualifier -eq [Security.AccessControl.AceQualifier]::AccessAllowed){if($trusted -notcontains $ace.SecurityIdentifier.Value -and ($ace.AccessMask -band (-bnot ([int]0x201200A9))) -ne 0){throw 'ACCESS'}}elseif($ace.AceQualifier -ne [Security.AccessControl.AceQualifier]::AccessDenied){throw 'ACE'}};[pscustomobject]@{path=$p;sddl=$r.GetSddlForm([Security.AccessControl.AccessControlSections]::All)}});ConvertTo-Json -InputObject $rows -Compress`;
  const rows=query(script);
  if(!Array.isArray(rows)||rows.length!==paths.length||rows.some((r,i)=>r?.path!==paths[i]||typeof r.sddl!=='string'||!r.sddl))throw Error('ACL');
  return hash(JSON.stringify(rows));
 };
 const readStableBytes=async file=>{
  if(file!==resolveProtectedStartupPath(await readIdentity()))throw Error('PATH');
  const inspect=()=>chain(file).map((p,i)=>{const s=io.lstatSync(p);if(s.isSymbolicLink()||(i===0?(!s.isFile()||s.nlink!==1||s.size<1||s.size>131072):!s.isDirectory()))throw Error('FILE');return [s.dev,s.ino,s.size,s.mtimeMs,s.ctimeMs,s.nlink];});
  const before=inspect(),fd=io.openSync(file,'r');
  try{const a=io.fstatSync(fd);if(JSON.stringify([a.dev,a.ino,a.size,a.mtimeMs,a.ctimeMs,a.nlink])!==JSON.stringify(before[0]))throw Error('DRIFT');const bytes=Buffer.alloc(a.size);if(io.readSync(fd,bytes,0,bytes.length,0)!==bytes.length)throw Error('READ');const b=io.fstatSync(fd);if(JSON.stringify([b.dev,b.ino,b.size,b.mtimeMs,b.ctimeMs,b.nlink])!==JSON.stringify(before[0])||JSON.stringify(inspect())!==JSON.stringify(before))throw Error('DRIFT');return bytes;}finally{io.closeSync(fd);}
 };
 return {readIdentity,readAcl,readStableBytes};
}
export async function verifyWindowsStartup(options){try{return await verifyProtectedStartupIdentity({...createWindowsStartupPorts(options),expectedSha256:options.expectedSha256});}catch{return {status:'UNKNOWN'};}}
