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
const shell=script=>{
 const input="$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue';try{"+script+";exit 0}catch{[Console]::Error.WriteLine($_.Exception.Message);exit 1}\n";
 return execFileSync(ps,['-NoProfile','-NonInteractive','-Command','-'],{input,encoding:'utf8',timeout:30000,maxBuffer:1048576,windowsHide:true,stdio:['pipe','pipe','pipe']}).trim();
};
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
 await assert.rejects(execute({file,sid:'S-1-0-0',allowedMask:0x201200a9}),e=>e.status!==0 && /(?:^|\s)SID(?:\s|$)/.test(String(e.stderr??'')) && /FullyQualifiedErrorId\s*:\s*SID\b/.test(String(e.stderr??'')));
}));
async function withProtectedFixture(fn){
 const base=shell("$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;$profile=(Get-ItemProperty -LiteralPath ('HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\ProfileList\\'+$sid)).ProfileImagePath;$profile=[Environment]::ExpandEnvironmentVariables($profile);$roaming=[Environment]::GetFolderPath([Environment+SpecialFolder]::ApplicationData);if($roaming -ine [IO.Path]::Combine($profile,'AppData','Roaming')){throw 'PROFILE_PATH'};$roaming");
 const dir=fs.mkdtempSync(path.join(base,'zgmini-native-e2e-'));
 try{await fn(dir);}finally{fs.rmSync(dir,{recursive:true,force:true});}
}
test('real Windows verified source full path policy and bytes',{skip},async()=>withProtectedFixture(async dir=>{
 const file=path.join(dir,'fixture.bin'),bytes=Buffer.from('native-e2e');fs.writeFileSync(file,bytes);
 const sid=shell('[Security.Principal.WindowsIdentity]::GetCurrent().User.Value');
 const execute=createNativeSourceExecutor({readAuthenticatedManifest:()=>({files:{[nativeRelativePath]:sha}}),readProtectedSource:()=>source});
 let result;
 try{result=await execute({file,sid,allowedMask:0x201200a9});}
 catch(e){
  if(/FullyQualifiedErrorId\s*:\s*(?:OWNER|ACCESS|ACE)\b/.test(String(e.stderr??''))){
   const chain=[file];while(chain[0]!==path.parse(file).root)chain.unshift(path.dirname(chain[0]));
   const rows=JSON.parse(shell("$trusted=@('S-1-5-18','S-1-5-32-544',"+quote(sid)+");$paths=@("+chain.map(quote).join(',')+");$rows=@(foreach($p in $paths){try{$a=Get-Acl -LiteralPath $p;$r=[Security.AccessControl.RawSecurityDescriptor]::new($a.GetSecurityDescriptorBinaryForm(),0);$o=$r.Owner.Value;$kind=if($o -eq $trusted[0]){'SYSTEM'}elseif($o -eq $trusted[1]){'ADMINISTRATORS'}elseif($o -eq $trusted[2]){'CURRENT_USER'}elseif($o -eq 'S-1-5-80-956008885-3418522649-1831038044-1853292631-2271478464'){'TRUSTED_INSTALLER'}else{'OTHER'};[pscustomobject]@{ownerKind=$kind;ownerTrusted=($trusted -contains $o);daclPresent=($null -ne $r.DiscretionaryAcl);aces=@(foreach($ace in $r.DiscretionaryAcl){$common=$ace -is [Security.AccessControl.CommonAce];$principal='UNAVAILABLE';$maskHex=$null;$outside=$null;$qualifier=$null;$callback=$null;if($common){$s=$ace.SecurityIdentifier.Value;$principal=if($s -eq $trusted[0]){'SYSTEM'}elseif($s -eq $trusted[1]){'ADMINISTRATORS'}elseif($s -eq $trusted[2]){'CURRENT_USER'}elseif($s -eq 'S-1-5-80-956008885-3418522649-1831038044-1853292631-2271478464'){'TRUSTED_INSTALLER'}elseif($s -eq 'S-1-5-32-545'){'USERS'}elseif($s -eq 'S-1-5-11'){'AUTHENTICATED_USERS'}elseif($s -eq 'S-1-1-0'){'EVERYONE'}elseif($s -eq 'S-1-3-0'){'CREATOR_OWNER'}else{'OTHER'};$maskHex=$ace.AccessMask.ToString('X8');$outside=($ace.AccessMask -band (-bnot 0x201200A9)).ToString('X8');$qualifier=$ace.AceQualifier.ToString();$callback=$ace.IsCallback};[pscustomobject]@{type=$ace.AceType.ToString();flags=$ace.AceFlags.ToString();flagsValue=[int]$ace.AceFlags;inheritOnly=(([int]$ace.AceFlags -band 8) -ne 0);principal=$principal;mask=$maskHex;outsideMask=$outside;qualifier=$qualifier;callback=$callback}})}}catch{[pscustomobject]@{diagnostic='UNAVAILABLE'}}});ConvertTo-Json -InputObject $rows -Compress"));
   assert.fail('ACL_READONLY_DIAGNOSTIC '+JSON.stringify(rows.map((row,index)=>({depth:index,...row}))));
  }
  throw e;
 }
 assert.deepEqual(Buffer.from(result.bytes,'base64'),bytes);assert.equal(result.rows.at(-1).links,1);assert.equal(result.rows.at(-1).size,bytes.length);assert.match(result.rows.at(-1).fileId128,/^[A-F0-9]{32}$/);
 fs.renameSync(file,file+'.renamed');
}));

test('real Windows Temp fixture rejects explicit untrusted modify ACE',{skip},async()=>withFixture(async dir=>{
 const file=path.join(dir,'fixture.bin');fs.writeFileSync(file,'negative-fixture');
 const sid=shell('[Security.Principal.WindowsIdentity]::GetCurrent().User.Value');
 shell("$p="+quote(file)+";$a=Get-Acl -LiteralPath $p;$rule=[Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),[Security.AccessControl.FileSystemRights]::Modify,[Security.AccessControl.AccessControlType]::Allow);$a.AddAccessRule($rule);Set-Acl -LiteralPath $p -AclObject $a;$r=[Security.AccessControl.RawSecurityDescriptor]::new((Get-Acl -LiteralPath $p).GetSecurityDescriptorBinaryForm(),0);if(-not @($r.DiscretionaryAcl | Where-Object {$_.SecurityIdentifier.Value -eq 'S-1-1-0' -and $_.AceQualifier -eq 'AccessAllowed' -and ($_.AccessMask -band 2) -ne 0}).Count){throw 'FIXTURE_ACE'}");
 const execute=createNativeSourceExecutor({readAuthenticatedManifest:()=>({files:{[nativeRelativePath]:sha}}),readProtectedSource:()=>source});
 await assert.rejects(execute({file,sid,allowedMask:0x201200a9}),e=>e.status!==0 && /FullyQualifiedErrorId\s*:\s*ACCESS\b/.test(String(e.stderr??'')));
}));

for(const targetKind of ['leaf','directory'])test('real Windows protected '+targetKind+' isolated dangerous ACE and restoration',{skip},async()=>withProtectedFixture(async dir=>{
 const child=path.join(dir,'child');fs.mkdirSync(child);
 const file=path.join(child,'fixture.bin'),bytes=Buffer.from('isolated-acl');fs.writeFileSync(file,bytes);
 const target=targetKind==='leaf'?file:child;
 const sid=shell('[Security.Principal.WindowsIdentity]::GetCurrent().User.Value');
 const execute=createNativeSourceExecutor({readAuthenticatedManifest:()=>({files:{[nativeRelativePath]:sha}}),readProtectedSource:()=>source});
 const args={file,sid,allowedMask:0x201200a9};
 const before=await execute(args);
 assert.deepEqual(Buffer.from(before.bytes,'base64'),bytes);
 const chain=before.rows.map(r=>r.path);
 assert.ok(chain.includes(target));
 const snapshot=()=>JSON.parse(shell("$paths=@("+chain.map(quote).join(',')+");$rows=@(foreach($p in $paths){[Convert]::ToBase64String((Get-Acl -LiteralPath $p).GetSecurityDescriptorBinaryForm())});ConvertTo-Json -InputObject $rows -Compress"));
 const original=snapshot(),index=chain.indexOf(target);
 assert.equal(original.length,chain.length);
 try{
  shell("$p="+quote(target)+";$a=Get-Acl -LiteralPath $p;$rule=[Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),[Security.AccessControl.FileSystemRights]::Modify,[Security.AccessControl.InheritanceFlags]::None,[Security.AccessControl.PropagationFlags]::None,[Security.AccessControl.AccessControlType]::Allow);$a.AddAccessRule($rule);Set-Acl -LiteralPath $p -AclObject $a;$r=[Security.AccessControl.RawSecurityDescriptor]::new((Get-Acl -LiteralPath $p).GetSecurityDescriptorBinaryForm(),0);if(-not @($r.DiscretionaryAcl | Where-Object {$_ -is [Security.AccessControl.CommonAce] -and -not $_.IsCallback -and $_.SecurityIdentifier.Value -eq 'S-1-1-0' -and $_.AceQualifier -eq 'AccessAllowed' -and [int]$_.AceFlags -eq 0 -and ($_.AccessMask -band 2) -ne 0}).Count){throw 'FIXTURE_ACE'}");
  const changed=snapshot();
  assert.notEqual(changed[index],original[index]);
  assert.deepEqual(changed.filter((_,i)=>i!==index),original.filter((_,i)=>i!==index));
  await assert.rejects(execute(args),e=>e.status!==0 && /FullyQualifiedErrorId\s*:\s*ACCESS\b/.test(String(e.stderr??'')));
  assert.deepEqual(snapshot(),changed);
 }finally{
  shell("$p="+quote(target)+";$a=Get-Acl -LiteralPath $p;$a.SetSecurityDescriptorBinaryForm([Convert]::FromBase64String("+quote(original[index])+"),[Security.AccessControl.AccessControlSections]::Access);Set-Acl -LiteralPath $p -AclObject $a");
 }
 assert.deepEqual(snapshot(),original);
 const after=await execute(args);
 assert.deepEqual(Buffer.from(after.bytes,'base64'),bytes);
 assert.deepEqual(after.rows.map(r=>[r.path,r.fileId128,r.volumeSerial64,r.descriptor]),before.rows.map(r=>[r.path,r.fileId128,r.volumeSerial64,r.descriptor]));
}));
