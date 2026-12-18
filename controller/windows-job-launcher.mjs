import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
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
export const PYTHON_LOCK_SOURCE="$ErrorActionPreference='Stop'\ntry {\n $file=$env:ZGMINI_LOCK_FILE\n $pin=$env:ZGMINI_LOCK_PIN\n if ($pin -cnotmatch '^[a-f0-9]{64}(value,exitCode,signal){
 return exitCode===0&&signal===null&&value!==null&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).sort().join(',')==='activeProcesses,exitCode,schema,terminationVerified,timedOut'&&
 value.schema==='ZGMINI_WINDOWS_JOB_V1'&&value.terminationVerified===true&&value.activeProcesses===0&&
 typeof value.timedOut==='boolean'&&Number.isSafeInteger(value.exitCode)&&value.exitCode>=0&&value.exitCode<=0xffffffff;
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
   const child=spawn(python,['-I','-S','-B','-',process.execPath,worker,input,output,String(budget.nativeMs)],{env,cwd:path.dirname(input),windowsHide:true,stdio:['pipe','pipe','pipe']});
   let done=false,stdout='',stderr=false;
   const finish=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value);};
   const fail=()=>{try{child.kill();}catch{}finish({...unknown,pid:child.pid??null});};
   const timer=setTimeout(fail,budget.launcherMs);
   child.stdout.on('data',b=>{stdout+=b.toString('utf8');if(stdout.length>4096)fail();});
   child.stderr.on('data',()=>{stderr=true;});
   child.stdin.on('error',fail);child.stdin.end(WINDOWS_JOB_SOURCE,'utf8');
   child.stdout.on('error',fail);child.stderr.on('error',fail);child.on('error',fail);
   child.on('close',(code,signal)=>{try{const v=JSON.parse(stdout);if(stderr||!validateWindowsJobReceipt(v,code,signal))return finish({...unknown,pid:child.pid??null});finish({code:v.exitCode,timedOut:v.timedOut,terminationUnknown:false,containmentVerified:true,pid:child.pid??null});}catch{finish({...unknown,pid:child.pid??null});}});
  });
 }catch{return unknown;}
}
) { throw 'PIN_INVALID' }\n $stream=[System.IO.File]::Open($file,[System.IO.FileMode]::Open,[System.IO.FileAccess]::Read,[System.IO.FileShare]::Read)\n try {\n  $sha=[System.Security.Cryptography.SHA256]::Create()\n  try { $actual=[BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLowerInvariant() } finally { $sha.Dispose() }\n  if ($actual -cne $pin) { throw 'PIN_MISMATCH' }\n  [Console]::WriteLine('ZGMINI_PYTHON_LOCK_V1')\n  [Console]::Out.Flush()\n  [void][Console]::ReadLine()\n } finally { $stream.Dispose() }\n} catch { exit 1 }\n";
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
  const timer=setTimeout(fail,10000);
  child.on('error',fail);child.on('exit',fail);child.stdin.on('error',fail);child.stderr.on('data',fail);
  child.stdout.on('data',b=>{stdout+=b.toString('utf8');if(stdout.length>128)return fail();if(!settled&&stdout.trim()==='ZGMINI_PYTHON_LOCK_V1'){settled=true;clearTimeout(timer);resolve({release,isAlive:()=>alive&&child.exitCode===null&&child.signalCode===null});}});
 });
}
export function validateWindowsJobReceipt(value,exitCode,signal){
 return exitCode===0&&signal===null&&value!==null&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).sort().join(',')==='activeProcesses,exitCode,schema,terminationVerified,timedOut'&&
 value.schema==='ZGMINI_WINDOWS_JOB_V1'&&value.terminationVerified===true&&value.activeProcesses===0&&
 typeof value.timedOut==='boolean'&&Number.isSafeInteger(value.exitCode)&&value.exitCode>=0&&value.exitCode<=0xffffffff;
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
   const child=spawn(python,['-I','-S','-B','-',process.execPath,worker,input,output,String(budget.nativeMs)],{env,cwd:path.dirname(input),windowsHide:true,stdio:['pipe','pipe','pipe']});
   let done=false,stdout='',stderr=false;
   const finish=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value);};
   const fail=()=>{try{child.kill();}catch{}finish({...unknown,pid:child.pid??null});};
   const timer=setTimeout(fail,budget.launcherMs);
   child.stdout.on('data',b=>{stdout+=b.toString('utf8');if(stdout.length>4096)fail();});
   child.stderr.on('data',()=>{stderr=true;});
   child.stdin.on('error',fail);child.stdin.end(WINDOWS_JOB_SOURCE,'utf8');
   child.stdout.on('error',fail);child.stderr.on('error',fail);child.on('error',fail);
   child.on('close',(code,signal)=>{try{const v=JSON.parse(stdout);if(stderr||!validateWindowsJobReceipt(v,code,signal))return finish({...unknown,pid:child.pid??null});finish({code:v.exitCode,timedOut:v.timedOut,terminationUnknown:false,containmentVerified:true,pid:child.pid??null});}catch{finish({...unknown,pid:child.pid??null});}});
  });
 }catch{return unknown;}
}
