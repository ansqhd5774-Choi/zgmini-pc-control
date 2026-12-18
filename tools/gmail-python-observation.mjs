import {spawn} from 'node:child_process';
import path from 'node:path';
import {PYTHON_LOCK_SOURCE} from '../controller/windows-job-launcher.mjs';
import {PYTHON_PATH} from './gmail-python-pin-contract.mjs';
export const OBSERVATION_SCHEMA='ZGMINI_GMAIL_PYTHON_OBSERVATION_V1';
// Observe PE version metadata without executing an unapproved interpreter.
const native=String.raw`
 [StructLayout(LayoutKind.Sequential)]
 public struct Identity {
  public uint attributes,creationLow,creationHigh,accessLow,accessHigh,writeLow,writeHigh,volume,sizeHigh,sizeLow,links,indexHigh,indexLow;
 }
 [DllImport("kernel32.dll",SetLastError=true)]
 [return:MarshalAs(UnmanagedType.Bool)]
 public static extern bool GetFileInformationByHandle(SafeFileHandle h,out Identity info);
 public static Identity Identify(SafeFileHandle h) {
  if(Marshal.SizeOf(typeof(Identity))!=52||Marshal.OffsetOf(typeof(Identity),"volume").ToInt32()!=28||Marshal.OffsetOf(typeof(Identity),"links").ToInt32()!=40||Marshal.OffsetOf(typeof(Identity),"indexLow").ToInt32()!=48)throw new System.IO.IOException("IDENTITY_ABI");
  Identity i;
  if(!GetFileInformationByHandle(h,out i)||i.links!=1||(i.attributes&0x410)!=0)throw new System.IO.IOException("IDENTITY_REJECTED");
  return i;
 }
`;
function replaceOnce(source,from,to){
 if(source.split(from).length!==2)throw Error('OBSERVATION_SOURCE_DRIFT');
 return source.replace(from,()=>to);
}
export function observationSource(){
 let s=replaceOnce(PYTHON_LOCK_SOURCE,' public static SafeFileHandle Lock(',native+' public static SafeFileHandle Lock(');
 s=replaceOnce(s,'directory?0x80u:0x80000000u','0x80000000u');
 s=replaceOnce(s,'  [void][Console]::ReadLine()','  # Observation completes without retaining a live lock.');
 s=replaceOnce(s,' $stream=New-Object', ' $identity=[ZgminiPathLock]::Identify($handle)\n $stream=New-Object');
 s=replaceOnce(s,"  [Console]::WriteLine('ZGMINI_PYTHON_LOCK_V1')",String.raw`  $v=[System.Diagnostics.FileVersionInfo]::GetVersionInfo($file)
  $version=('{0}.{1}.{2}' -f $v.ProductMajorPart,$v.ProductMinorPart,$v.ProductBuildPart)
  $after=[ZgminiPathLock]::Identify($handle)
  if($identity.volume -ne $after.volume -or $identity.indexHigh -ne $after.indexHigh -or $identity.indexLow -ne $after.indexLow -or $identity.sizeHigh -ne $after.sizeHigh -or $identity.sizeLow -ne $after.sizeLow -or $identity.writeHigh -ne $after.writeHigh -or $identity.writeLow -ne $after.writeLow){throw 'IDENTITY_CHANGED'}
  $receipt=[ordered]@{schema='ZGMINI_GMAIL_PYTHON_OBSERVATION_V1';path=$file;sha256=$actual;version=$version;versionKind='PE_PRODUCT_VERSION';volume=('{0:x8}' -f $identity.volume);fileId=('{0:x8}{1:x8}' -f $identity.indexHigh,$identity.indexLow);links=$identity.links}
  [Console]::WriteLine(($receipt|ConvertTo-Json -Compress))`);
 return s;
}
export function validateObservation(value,pin){
 const fields=['schema','path','sha256','version','versionKind','volume','fileId','links'];
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==fields.length||!fields.every(k=>Object.hasOwn(value,k)))return null;
 if(value.schema!==OBSERVATION_SCHEMA||value.path!==PYTHON_PATH||typeof pin!=='string'||!/^[a-f0-9]{64}$/.test(pin)||value.sha256!==pin||value.version!=='3.15.150'||value.versionKind!=='PE_PRODUCT_VERSION'||typeof value.volume!=='string'||!/^[a-f0-9]{8}$/.test(value.volume)||typeof value.fileId!=='string'||!/^[a-f0-9]{16}$/.test(value.fileId)||value.fileId==='0000000000000000'||value.links!==1)return null;
 return Object.freeze({...value});
}
// Read-only, bounded broker. No Host writes, no execution of Python.
export async function observeApprovedPython(pin){
 if(process.platform!=='win32'||typeof pin!=='string'||!/^[a-f0-9]{64}$/.test(pin))return null;
 const root=process.env.SystemRoot;
 if(!root||!path.win32.isAbsolute(root))return null;
 return new Promise(resolve=>{
  let child;
  try{child=spawn(path.win32.join(root,'System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(observationSource(),'utf16le').toString('base64')],{windowsHide:true,env:{SystemRoot:root,WINDIR:root,TEMP:process.env.TEMP,TMP:process.env.TMP,ZGMINI_LOCK_FILE:PYTHON_PATH,ZGMINI_LOCK_PIN:pin},stdio:['pipe','pipe','pipe']});}catch{return resolve(null);}
  let out='',bad=false,done=false;
  const finish=v=>{if(done)return;done=true;clearTimeout(timer);resolve(v);};
  const fail=()=>{bad=true;try{child.kill();}catch{}finish(null);};
  const timer=setTimeout(fail,40000);
  child.on('error',fail);child.stdin.on('error',fail);child.stdout.on('error',fail);child.stderr.on('error',fail);
  child.stderr.on('data',()=>{bad=true;});
  child.stdout.on('data',b=>{out+=b.toString('utf8');if(out.length>4096)fail();});
  child.on('close',(code,signal)=>{try{finish(!bad&&code===0&&signal===null?validateObservation(JSON.parse(out),pin):null);}catch{finish(null);}});
  child.stdin.end();
 });
}
// Historical observation only: registration must revalidate under a fresh lock.
export async function planObservedPythonPin(pin){
 const observation=await observeApprovedPython(pin);
 if(!observation)throw Error('PIN_OBSERVATION_UNVERIFIED');
 // PE metadata is not an executed runtime version; do not authorize registration.
 return Object.freeze({observation,registrationAuthorized:false});
}
