import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
export const nativeRelativePath='tools/shared-ops-startup-native.ps1';
export const nativeBlobSha='685c79bd67d41bbd208fb60dd0d62237a8b83dc9';
const digest=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
// The authority must authenticate the installed manifest and read protected bytes.
// Neither port may be supplied by a public request.
export function createNativeSourceExecutor({readAuthenticatedManifest,readProtectedSource,run=execFileSync}={}){
 if(typeof readAuthenticatedManifest!=='function'||typeof readProtectedSource!=='function')throw Error('SOURCE_AUTHORITY');
 const observe=async()=>{
  const manifest=await readAuthenticatedManifest();
  const pin=manifest?.files?.[nativeRelativePath];
  if(typeof pin!=='string'||!/^[a-f0-9]{64}$/.test(pin)||pin.length!==64)throw Error('SOURCE_PIN');
  const raw=await readProtectedSource(nativeRelativePath);
  if(!Buffer.isBuffer(raw)||raw.length<1||raw.length>65536)throw Error('SOURCE_BYTES');
  const bytes=Buffer.from(raw);
  if(bytes.some(x=>x>127||x===0)||digest(bytes)!==pin||blob(bytes)!==nativeBlobSha)throw Error('SOURCE_INTEGRITY');
  return {bytes,pin};
 };
 return async({file,sid,allowedMask})=>{
  const a=await observe();
  if(typeof file!=='string'||!file||typeof sid!=='string'||!sid||allowedMask!==0x201200a9)throw Error('SOURCE_ARGUMENT');
  const quote=x=>"'"+x.replaceAll("'","''")+"'";
  // Execute the verified in-memory bytes, never reopen a script path.
  const command="$ErrorActionPreference='Stop';$src=[Text.Encoding]::ASCII.GetString([Convert]::FromBase64String("+quote(a.bytes.toString('base64'))+")); & ([ScriptBlock]::Create($src)) -File "+quote(file)+" -Sid "+quote(sid)+" -AllowedMask '201200A9'";
  // stdin avoids Windows command line length limits.
  const result=run(ps,['-NoProfile','-NonInteractive','-Command','-'],{input:command+'\n',encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1048576,stdio:['pipe','pipe','pipe']});
  const b=await observe();
  if(a.pin!==b.pin||!a.bytes.equals(b.bytes))throw Error('SOURCE_DRIFT');
  return JSON.parse(result);
 };
}
