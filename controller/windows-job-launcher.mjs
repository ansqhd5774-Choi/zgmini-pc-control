import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {WINDOWS_OUTER_JOB_LOCK_SOURCE} from './windows-outer-job-lock-source.mjs';
import {WINDOWS_JOB_SOURCE} from './windows-job-source.mjs';
const script=fileURLToPath(new URL('./windows-job-source.mjs',import.meta.url));
const python='C:/Users/c06/AppData/Local/Python/pythoncore-3.15-64/python.exe';
// The installed host must supply an independently approved executable digest.
export function verifyWindowsPythonExecutable(file,pin,io=fs){
 if(typeof pin!=='string'||!/^[a-f0-9]{64}$/.test(pin)||!path.isAbsolute(file))return false;
 let fd;
 try{
  const before=io.lstatSync(file);
  if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||path.relative(file,io.realpathSync.native(file))!=='')return false;
  fd=io.openSync(file,'r');
  const opened=io.fstatSync(fd);
  if(!opened.isFile()||opened.nlink!==1||opened.dev!==before.dev||opened.ino!==before.ino)return false;
  const digest=createHash('sha256').update(io.readFileSync(fd)).digest('hex');
  const after=io.lstatSync(file),final=io.fstatSync(fd);
  return digest===pin&&after.isFile()&&!after.isSymbolicLink()&&after.nlink===1&&
   after.dev===opened.dev&&after.ino===opened.ino&&after.size===opened.size&&
   after.mtimeMs===opened.mtimeMs&&final.size===opened.size&&final.mtimeMs===opened.mtimeMs&&
   path.relative(file,io.realpathSync.native(file))==='';
 }catch{return false;}finally{if(fd!==undefined)try{io.closeSync(fd);}catch{}}
}
// Lock primitive only: not an execution authorization or a containment receipt.
export const PYTHON_LOCK_SOURCE="$ErrorActionPreference='Stop'\n$ProgressPreference='SilentlyContinue'\n$handles=New-Object 'System.Collections.Generic.List[Microsoft.Win32.SafeHandles.SafeFileHandle]'\ntry {\n Add-Type -TypeDefinition @'\nusing System;\nusing System.Runtime.InteropServices;\nusing Microsoft.Win32.SafeHandles;\npublic static class ZgminiPathLock {\n [StructLayout(LayoutKind.Sequential)]\n public struct Info { public uint Attributes; public uint ReparseTag; }\n [DllImport(\"kernel32.dll\", CharSet=CharSet.Unicode, ExactSpelling=true, SetLastError=true)]\n public static extern SafeFileHandle CreateFileW(string path,uint access,uint share,IntPtr security,uint disposition,uint flags,IntPtr template);\n [DllImport(\"kernel32.dll\", SetLastError=true)]\n [return:MarshalAs(UnmanagedType.Bool)]\n public static extern bool GetFileInformationByHandleEx(SafeFileHandle handle,int cls,out Info info,uint size);\n public static SafeFileHandle Lock(string path,bool directory) {\n  var h=CreateFileW(path,directory?0x80u:0x80000000u,1,IntPtr.Zero,3,0x02200000,IntPtr.Zero);\n  if(h.IsInvalid){h.Dispose();throw new System.IO.IOException(\"PATH_LOCK_FAILED\");}\n  Info i;\n  if(!GetFileInformationByHandleEx(h,9,out i,8)||(i.Attributes&0x400)!=0||((i.Attributes&0x10)!=0)!=directory){\n   h.Dispose();throw new System.IO.IOException(\"PATH_TYPE_REJECTED\");\n  }\n  return h;\n }\n}\n'@\n $file=$env:ZGMINI_LOCK_FILE\n $pin=$env:ZGMINI_LOCK_PIN\n if ($pin -cnotmatch '^[a-f0-9]{64}$') { throw 'PIN_INVALID' }\n $file=[System.IO.Path]::GetFullPath($file)\n if ($file -notmatch '^[A-Za-z]:\\\\' -or $file.Substring(2).Contains(':')) { throw 'PATH_INVALID' }\n $root=[System.IO.Path]::GetPathRoot($file)\n $parts=$file.Substring($root.Length).Split('\\')\n $current=$root\n $handles.Add([ZgminiPathLock]::Lock($current,$true))\n for($i=0;$i -lt $parts.Length-1;$i++){\n  if([string]::IsNullOrEmpty($parts[$i])){throw 'PATH_INVALID'}\n  $current=[System.IO.Path]::Combine($current,$parts[$i])\n  $handles.Add([ZgminiPathLock]::Lock($current,$true))\n }\n $handle=[ZgminiPathLock]::Lock($file,$false)\n $handles.Add($handle)\n $stream=New-Object System.IO.FileStream($handle,[System.IO.FileAccess]::Read)\n try {\n  $sha=[System.Security.Cryptography.SHA256]::Create()\n  try { $actual=[BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLowerInvariant() } finally { $sha.Dispose() }\n  if ($actual -cne $pin) { throw 'PIN_MISMATCH' }\n  # Lock-only protocol deliberately cannot authorize an external process launch.\n  [Console]::WriteLine('ZGMINI_PYTHON_LOCK_V1')\n  [Console]::Out.Flush()\n  [void][Console]::ReadLine()\n } finally { $stream.Dispose() }\n} catch { exit 1 } finally {\n for($i=$handles.Count-1;$i -ge 0;$i--){$handles[$i].Dispose()}\n}\n";
export function acquirePythonFileLock(file,pin,env){
 return new Promise(resolve=>{
  const systemRoot=env?.SystemRoot;
  if(process.platform!=='win32'||typeof systemRoot!=='string'||!path.isAbsolute(systemRoot)||!path.isAbsolute(file)||!/^[a-f0-9]{64}$/.test(pin??''))return resolve(null);
  const exe=path.join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  const child=spawn(exe,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(PYTHON_LOCK_SOURCE,'utf16le').toString('base64')],{windowsHide:true,env:{SystemRoot:systemRoot,WINDIR:systemRoot,TEMP:env.TEMP,TMP:env.TMP,ZGMINI_LOCK_FILE:file,ZGMINI_LOCK_PIN:pin},stdio:['pipe','pipe','pipe']});
  let settled=false,alive=true,stdout='';
  const closed=new Promise(r=>child.once('close',r));
  const release=()=>{try{child.stdin.end();}catch{}return closed;};
  const fail=()=>{alive=false;try{child.kill();}catch{}if(!settled){settled=true;clearTimeout(timer);resolve(null);}};
  const timer=setTimeout(fail,40000);
  child.on('error',fail);child.on('exit',fail);child.stdin.on('error',fail);child.stderr.on('data',fail);
  child.stdout.on('data',b=>{stdout+=b.toString('utf8');if(stdout.length>128)return fail();if(!settled&&stdout.trim()==='ZGMINI_PYTHON_LOCK_V1'){settled=true;clearTimeout(timer);resolve(Object.freeze({release,isAlive:()=>alive&&child.exitCode===null&&child.signalCode===null,executionAuthorized:false}));}});
 });
}
export function validateWindowsJobReceipt(value,exitCode,signal){
 return exitCode===0&&signal===null&&value!==null&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).sort().join(',')==='activeProcesses,exitCode,schema,terminationVerified,timedOut'&&
 value.schema==='ZGMINI_WINDOWS_JOB_V1'&&value.terminationVerified===true&&value.activeProcesses===0&&
 typeof value.timedOut==='boolean'&&Number.isSafeInteger(value.exitCode)&&value.exitCode>=0&&value.exitCode<=0xffffffff;
}
export function brokerEnvironment(env,file,pin,args,cwd){
 const allowed=['SystemRoot','ComSpec','PATH','TEMP','TMP','LOCALAPPDATA','APPDATA','USERPROFILE','HOMEDRIVE','HOMEPATH'];
 const clean=Object.fromEntries(allowed.filter(k=>typeof env?.[k]==='string'&&env[k].length&&!env[k].includes('\0')).map(k=>[k,env[k]]));
 if(!path.win32.isAbsolute(clean.SystemRoot??'')||!path.win32.isAbsolute(file)||!path.win32.isAbsolute(cwd)||!/^[a-f0-9]{64}$/.test(pin??''))return null;
 const quote=v=>'"'+v.replace(/(\\*)"/g,'$1$1\\"').replace(/(\\+)$/,'$1$1')+'"';
 if(![file,...args].every(v=>typeof v==='string'&&!/[\0\r\n]/.test(v)))return null;
 return {...clean,WINDIR:clean.SystemRoot,ZGMINI_LOCK_FILE:file,ZGMINI_LOCK_PIN:pin,ZGMINI_OUTER_COMMAND:[file,...args].map(quote).join(' '),ZGMINI_OUTER_CWD:cwd};
}
export function validateOuterJobReceipt(stdout,code,signal){
 if(typeof stdout!=='string')return null;
 const lines=stdout.trim().split(/\r?\n/);
 if(lines.length!==2||lines[1]!=='ZGMINI_OUTER_JOB_ZERO_V1')return null;
 try{const v=JSON.parse(lines[0]);return validateWindowsJobReceipt(v,code,signal)?v:null;}catch{return null;}
}
export function windowsJobTimeBudget(ms){
 if(!Number.isSafeInteger(ms)||ms<180000)return null;
 return {nativeMs:120000,launcherMs:150000};
}
export async function launchWindowsJob({worker,input,output,env,host,ms}){
 const unknown={code:null,timedOut:false,terminationUnknown:true,pid:null};
 try{
  const budget=windowsJobTimeBudget(ms);
  if(process.platform!=='win32'||!budget)return unknown;
  if(!verifyWindowsPythonExecutable(python,host?.gmailPythonSha256))return unknown;
  const pin=host?.controllerFiles?.['controller/windows-job-source.mjs'];
  const st=fs.lstatSync(script);
  if(!/^[a-f0-9]{64}$/.test(pin??'')||!st.isFile()||st.isSymbolicLink()||st.nlink!==1||
   path.relative(script,fs.realpathSync.native(script))!==''||createHash('sha256').update(fs.readFileSync(script)).digest('hex')!==pin)return unknown;
  return await new Promise(resolve=>{
   const childEnv=brokerEnvironment(env,python,host.gmailPythonSha256,['-I','-S','-B','-',process.execPath,worker,input,output,String(budget.nativeMs)],path.dirname(input));
   if(!childEnv)return resolve(unknown);
   const brokerFile=fileURLToPath(new URL('./windows-outer-job-lock-source.mjs',import.meta.url));
   const brokerPin=host?.controllerFiles?.['controller/windows-outer-job-lock-source.mjs'];
   if(!verifyWindowsPythonExecutable(brokerFile,brokerPin))return resolve(unknown);
   const exe=path.join(childEnv.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
   const child=spawn(exe,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(WINDOWS_OUTER_JOB_LOCK_SOURCE,'utf16le').toString('base64')],{env:childEnv,cwd:path.dirname(input),windowsHide:true,stdio:['pipe','pipe','pipe']});
   let done=false,stdout='',stderr=false;
   const finish=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value);};
   const fail=()=>{try{child.kill();}catch{}finish({...unknown,pid:child.pid??null});};
   const timer=setTimeout(fail,budget.launcherMs);
   child.stdout.on('data',b=>{stdout+=b.toString('utf8');if(stdout.length>4096)fail();});
   child.stderr.on('data',()=>{stderr=true;});
   child.stdin.on('error',fail);child.stdin.end(WINDOWS_JOB_SOURCE,'utf8');
   child.stdout.on('error',fail);child.stderr.on('error',fail);child.on('error',fail);
   child.on('close',(code,signal)=>{try{const v=validateOuterJobReceipt(stdout,code,signal);if(stderr||!v)return finish({...unknown,pid:child.pid??null});finish({code:v.exitCode,timedOut:v.timedOut,terminationUnknown:false,containmentVerified:true,pid:child.pid??null});}catch{finish({...unknown,pid:child.pid??null});}});
  });
 }catch{return unknown;}
}
