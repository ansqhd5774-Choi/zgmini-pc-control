// #6876 Windows observation adapter, research only. No receipt or effect authority.
import {execFileSync} from 'node:child_process';
import {observeOuterIdentity} from './archive-invocation-binding-6876.mjs';
// Narrow parser: the known launcher chain uses only quoted or unquoted literal
// paths and switches. Reject escapes, embedded quotes and ambiguous input.
export function parseFixedCommandLine(s){
 if(typeof s!=='string'||!s.length||s.length>8192||/[\r\n\0]/.test(s))return null;
 const tokens=[];let i=0;
 while(i<s.length){
  while(i<s.length&&/[ \t]/.test(s[i]))i++;
  if(i===s.length)break;
  const start=i;
  if(s[i]==='"'){
   const end=s.indexOf('"',++i);
   if(end<0||end===i||s[end-1]==='\\')return null;
   tokens.push(s.slice(i,end));i=end+1;
  }else{
   while(i<s.length&&!/[ \t]/.test(s[i]))i++;
   const token=s.slice(start,i);if(token.includes('"'))return null;
   tokens.push(token);
  }
  if(i<s.length&&!/[ \t]/.test(s[i]))return null;
 }
 return tokens.length?tokens:null;
}
export function observeWindowsArchiveIdentity(role){
 if(process.platform!=='win32'||!['producer','consumer'].includes(role))return null;
 try{
  // Fixed command, not caller-supplied script; return only the bounded identity.
  const command="$ErrorActionPreference='Stop';$p=@(Get-CimInstance Win32_Process -Filter \"Name='node.exe' OR Name='wscript.exe'\");$p | Select-Object ProcessId,ParentProcessId,ExecutablePath,CommandLine,@{n='created';e={$_.CreationDate.ToUniversalTime().ToString('o')}} | ConvertTo-Json -Compress";
  const output=execFileSync('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,encoding:'utf8',timeout:5000,maxBuffer:1048576});
  const raw=[].concat(JSON.parse(output)).filter(Boolean);
  const rows=raw.map(r=>({pid:r.ProcessId,parentPid:r.ParentProcessId,exe:r.ExecutablePath,createdMs:Date.parse(r.created),argv:parseFixedCommandLine(r.CommandLine)}));
  // Ignore inaccessible unrelated processes only; a missing ancestor still fails.
  return observeOuterIdentity({rows:rows.filter(r=>r.argv&&r.exe&&Number.isSafeInteger(r.createdMs)),selfPid:process.pid,role});
 }catch{return null}
}
