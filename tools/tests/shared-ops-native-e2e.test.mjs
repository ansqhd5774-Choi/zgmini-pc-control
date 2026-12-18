import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createNativeSourceExecutor,nativeRelativePath} from '../shared-ops-native-source.mjs';
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
const source=fs.readFileSync(new URL('../shared-ops-startup-native.ps1',import.meta.url));
const sha=createHash('sha256').update(source).digest('hex');
const skip=process.platform!=='win32';
const shell=script=>execFileSync(ps,['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from("$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue';"+script,'utf16le').toString('base64')],{encoding:'utf8',timeout:30000,windowsHide:true,stdio:['ignore','pipe','pipe']}).trim();
const quote=s=>"'"+s.replaceAll("'","''")+"'";
const compile="$src=[Text.Encoding]::ASCII.GetString([Convert]::FromBase64String('"+source.toString('base64')+"'));$ast=[ScriptBlock]::Create($src).Ast;$cmd=@($ast.FindAll({param($n) $n -is [System.Management.Automation.Language.CommandAst] -and $n.GetCommandName() -eq 'Add-Type'},$true));if($cmd.Count -ne 1){throw 'AST'};Add-Type -TypeDefinition $cmd[0].CommandElements[2].Value;[StartupNative]::ValidateAbi();";
function fixture(fn){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-native-e2e-'));try{return fn(dir);}catch(e){fs.rmSync(dir,{recursive:true,force:true});throw e;}}
async function withFixture(fn){const dir=fixture(x=>x);try{await fn(dir);}finally{fs.rmSync(dir,{recursive:true,force:true});}}
test('real Windows token and retained relative file handle APIs',{skip},async()=>withFixture(async dir=>{
 const file=path.join(dir,'fixture.bin'),bytes=Buffer.alloc(33001,173);fs.writeFileSync(file,bytes);
 const result=JSON.parse(shell(compile+"[StartupNative]::ValidatePrivileges();$p=[StartupNative]::CreateFileW("+quote(dir)+",0x1200A0,1,[IntPtr]::Zero,3,0x02200000,[IntPtr]::Zero);if($p.IsInvalid){throw 'PARENT'};try{$h=[StartupNative]::OpenChild($p,'fixture.bin',$true);try{$id=[StartupNative]::ReadFileIdentity($h);$acl=[StartupNative]::Descriptor($h);$b=[StartupNative]::ReadBytes($h,33001);$raw=[Security.AccessControl.RawSecurityDescriptor]::new($acl,0);[pscustomobject]@{id=$id;bytes=[Convert]::ToBase64String($b);ownerPresent=($null -ne $raw.Owner);aclLength=$acl.Length}|ConvertTo-Json -Compress}finally{$h.Dispose()}}finally{$p.Dispose()}"));
 assert.deepEqual(Buffer.from(result.bytes,'base64'),bytes);assert.match(result.id[2],/^[A-F0-9]{32}$/);assert.ok(result.ownerPresent);assert.ok(result.aclLength>=20);
 fs.renameSync(file,file+'.renamed');fs.unlinkSync(file+'.renamed');
}));
test('real Windows verified source execution rejects wrong SID',{skip},async()=>withFixture(async dir=>{
 const file=path.join(dir,'fixture.bin');fs.writeFileSync(file,'fixture');
 const execute=createNativeSourceExecutor({readAuthenticatedManifest:()=>({files:{[nativeRelativePath]:sha}}),readProtectedSource:()=>source});
 await assert.rejects(execute({file,sid:'S-1-0-0',allowedMask:0x201200a9}));
}));
test('real Windows verified source full path policy and bytes',{skip},async()=>withFixture(async dir=>{
 const file=path.join(dir,'fixture.bin'),bytes=Buffer.from('native-e2e');fs.writeFileSync(file,bytes);
 const sid=shell('[Security.Principal.WindowsIdentity]::GetCurrent().User.Value');
 const execute=createNativeSourceExecutor({readAuthenticatedManifest:()=>({files:{[nativeRelativePath]:sha}}),readProtectedSource:()=>source});
 const result=await execute({file,sid,allowedMask:0x201200a9});
 assert.deepEqual(Buffer.from(result.bytes,'base64'),bytes);assert.equal(result.rows.at(-1).links,1);assert.equal(result.rows.at(-1).size,bytes.length);assert.match(result.rows.at(-1).fileId128,/^[A-F0-9]{32}$/);
 fs.renameSync(file,file+'.renamed');
}));
