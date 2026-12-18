import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../shared-ops-startup-native.ps1',import.meta.url),'utf8');
for(const name of ['CreateFileW','GetFinalPathNameByHandleW','GetFileInformationByHandle','GetSecurityInfo','LocalFree'])test('native declaration '+name,()=>assert.match(source,new RegExp('extern[^;]*'+name)));
test('native handles retained until readback',()=>assert.match(source,/\$handles\.Add\(\$h\)/));
test('native cleanup',()=>assert.match(source,/finally\{for\(\$j=\$handles.Count-1/));

test('ABI gate precedes handle open',()=>{const gate=source.indexOf('[StartupNative]::ValidateAbi()');assert.ok(gate>=0&&gate<source.indexOf('[StartupNative]::CreateFileW('));});
test('ABI size and pointer width',()=>{assert.match(source,/Marshal\.SizeOf\(typeof\(Info\)\)!=52/);assert.match(source,/IntPtr\.Size!=4 && IntPtr\.Size!=8/);});
test('ABI offsets cover all fields in order',()=>{assert.match(source,/string\[\] fields=\{"Attributes","CreationLow","CreationHigh","AccessLow","AccessHigh","WriteLow","WriteHigh","Volume","SizeHigh","SizeLow","Links","IndexHigh","IndexLow"\}/);assert.match(source,/Marshal\.OffsetOf\(typeof\(Info\),fields\[i\]\)\.ToInt64\(\)!=4L\*i/);});
test('all imports exact Winapi',()=>{const imports=source.match(/\[DllImport\([^\n]+/g);assert.equal(imports.length,16);for(const i of imports){assert.match(i,/ExactSpelling=true/);assert.match(i,/CallingConvention=CallingConvention.Winapi/);}});
test('BOOL explicitly marshalled',()=>assert.match(source,/\[return: MarshalAs\(UnmanagedType.Bool\)\]/));
test('descriptor release checked',()=>assert.match(source,/finally \{if\(p!=IntPtr.Zero && LocalFree\(p\)!=IntPtr.Zero\)throw/));

test('privilege gate precedes native open',()=>{assert.ok(source.indexOf('[StartupNative]::ValidatePrivileges()')>0);assert.ok(source.indexOf('[StartupNative]::ValidatePrivileges()')<source.indexOf('[StartupNative]::CreateFileW('));});
test('backup and restore privileges checked',()=>{assert.match(source,/SeBackupPrivilege/);assert.match(source,/SeRestorePrivilege/);assert.match(source,/attributes&2/);assert.match(source,/TOKEN_PRIVILEGE_ENABLED/);});
test('token query fails closed on malformed layout',()=>assert.match(source,/4L\+12L\*count!=actual/));
test('token query memory released',()=>assert.match(source,/finally\{Marshal.FreeHGlobal\(b\);\}/));
test('token handle scoped',()=>assert.match(source,/using\(token\)/));

test('file ID ABI size and offsets',()=>{assert.match(source,/Marshal\.SizeOf\(typeof\(FileIdInfo\)\)!=24/);for(const [name,offset] of [['VolumeSerialNumber',0],['IdLow',8],['IdHigh',16]])assert.ok(source.includes('Marshal.OffsetOf(typeof(FileIdInfo),"'+name+'").ToInt32()!='+offset));});
test('filesystem allowlist',()=>assert.match(source,/type!="NTFS" && type!="ReFS"/));
test('128 bit file ID query',()=>assert.match(source,/GetFileInformationByHandleEx\(h,18,out id,24\)/));
test('zero file ID denied',()=>assert.match(source,/id.IdLow==0 && id.IdHigh==0/));
test('file identity included in readback',()=>assert.match(source,/filesystem=\$fileIdentity\[0\];volumeSerial64=\$fileIdentity\[1\];fileId128=\$fileIdentity\[2\]/));
test('cross volume path denied',()=>assert.match(source,/throw 'VOLUME_DRIFT'/));

test('no FileStream ownership transfer',()=>assert.doesNotMatch(source,/\[IO\.FileStream\]/));
test('ReadFile uses retained leaf handle',()=>assert.match(source,/ReadBytes\(\$handles\[\$handles.Count-1\]/));
test('partial native reads bounded',()=>assert.match(source,/read==0\|\|read>requested/));
test('failed handle registration disposes handle',()=>assert.match(source,/try\{\$handles.Add\(\$h\)\}catch\{\$h.Dispose\(\);throw\}/));
test('readback precedes reverse cleanup',()=>assert.ok(source.indexOf('[StartupNative]::ReadBytes(')<source.indexOf('}finally{for($j=$handles.Count-1')));

test('native mask mandatory and strict',()=>{assert.match(source,/Mandatory=\$true\)\]\[string\]\$AllowedMask/);assert.ok(source.includes('MASK_FORMAT'));assert.ok(source.includes('MASK_POLICY'));});
test('native mask matches JS policy',async()=>{const {allowedMask}=await import('../shared-ops-startup-protection.mjs');const line=source.match(/\$policy=\[uint32\]\(([^)]+)\)/)[1];const mask=line.split(' -bor ').reduce((a,b)=>a|Number(b),0);assert.equal(mask,allowedMask);assert.equal(mask,0x201200a9);});
test('independent bit policy exhaustive',async()=>{const {permitsUntrustedMask}=await import('../shared-ops-startup-protection.mjs');const allowed=new Set([0,3,5,7,17,20,29]);for(let i=0;i<32;i++)assert.equal(permitsUntrustedMask(2**i),allowed.has(i),'bit '+i);});
test('native ACL uses validated mask',()=>{assert.ok(source.includes('(-bnot ([int]$mask))'));assert.doesNotMatch(source,/0x201200A9/i);assert.ok(source.indexOf("throw 'MASK_POLICY'")<source.indexOf('[StartupNative]::CreateFileW('));});

test('child opens relative to retained parent',()=>assert.match(source,/OpenChild\(\$handles\[\$j-1\]/));
test('native relative root bound',()=>assert.match(source,/a.RootDirectory=parent.DangerousGetHandle\(\)/));
test('relative open rejects reparse traversal',()=>assert.match(source,/a.Attributes=0x1040/));
test('parent reference released',()=>assert.match(source,/if\(retained\)parent.DangerousRelease\(\)/));
test('relative open ABI gate',()=>assert.match(source,/CHILD_ABI/));
test('canonical path and components required',()=>{assert.ok(source.includes('PATH_CANONICAL'));assert.ok(source.includes('PATH_COMPONENT'));});

test('single native execution body',()=>{for(const marker of ['function Read-Info(', '$handles=[Collections.Generic.List', '[StartupNative]::CreateFileW(', '[StartupNative]::ReadBytes(', '[pscustomobject]@{rows='])assert.equal(source.split(marker).length-1,1,marker);});
test('path component validation intact',()=>{const line=source.split('\n').find(x=>x.startsWith('foreach($part'));assert.ok(line.includes("'[. ]$'"));assert.ok(line.endsWith("{throw 'PATH_COMPONENT'}}"));assert.ok(!line.includes('$true'));});
test('no absolute child open fallback',()=>assert.ok(source.includes('if($j -eq 0){$h=[StartupNative]::CreateFileW(')&&source.includes('}else{$h=[StartupNative]::OpenChild(')));

const {execFileSync}=await import('node:child_process');
const {fileURLToPath}=await import('node:url');
const nativePath=fileURLToPath(new URL('../shared-ops-startup-native.ps1',import.meta.url));
const ps='C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';
function windowsCheck(script){
 const prefix="$ErrorActionPreference='Stop';$p='"+nativePath.replaceAll("'","''")+"';";
 const encoded=Buffer.from(prefix+script,'utf16le').toString('base64');
 return execFileSync(ps,['-NoProfile','-NonInteractive','-EncodedCommand',encoded],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:65536}).trim();
}
const parse="$tokens=$null;$errors=$null;$ast=[System.Management.Automation.Language.Parser]::ParseFile($p,[ref]$tokens,[ref]$errors);if($errors.Count -ne 0){throw ($errors | Out-String)};";
test('Windows PowerShell native script parses',{skip:process.platform!=='win32'},()=>{
 assert.equal(windowsCheck(parse+"'PARSE_OK'"),'PARSE_OK');
});
test('Windows CSharp compiles and validates ABI without opening files',{skip:process.platform!=='win32'},()=>{
 const script=parse+"$commands=@($ast.FindAll({param($n) $n -is [System.Management.Automation.Language.CommandAst] -and $n.GetCommandName() -eq 'Add-Type'},$true));if($commands.Count -ne 1){throw 'ADD_TYPE_COUNT'};$elements=$commands[0].CommandElements;if($elements.Count -ne 3 -or $elements[1].ParameterName -ne 'TypeDefinition' -or $elements[2] -isnot [System.Management.Automation.Language.StringConstantExpressionAst]){throw 'ADD_TYPE_SHAPE'};Add-Type -TypeDefinition $elements[2].Value;[StartupNative]::ValidateAbi();'COMPILE_ABI_OK'";
 assert.equal(windowsCheck(script),'COMPILE_ABI_OK');
});

test('thread token queried read only as self',()=>assert.match(source,/OpenThreadToken\(GetCurrentThread\(\),8,true,out token\)/));
test('any impersonation rejected',()=>assert.match(source,/if\(opened\)throw new IOException\("THREAD_IMPERSONATION"\)/));
test('only ERROR_NO_TOKEN permits continuation',()=>assert.match(source,/if\(error!=1008\)throw new IOException\("THREAD_TOKEN_QUERY"\)/));
test('thread token always disposed',()=>assert.match(source,/finally\{if\(token!=null\)token.Dispose\(\);\}/));
test('thread gate inside privilege validation',()=>assert.match(source,/ValidatePrivileges\(\) \{\s*RejectImpersonation\(\);/));
test('thread gate inside native child and read operations',()=>{for(const name of ['OpenChild','ReadBytes','Descriptor','ReadFileIdentity'])assert.match(source,new RegExp(name+'\\([^\\n]+\\) \\{\\s*RejectImpersonation\\(\\);'));});

test('native script ASCII compatible with Windows PowerShell 5.1',()=>assert.doesNotMatch(source,/[^\x00-\x7f]/));
test('native read output buffer explicit',()=>assert.match(source,/ReadFile\(SafeFileHandle h,\[Out\] byte\[\] buffer/));
test('raw ACL descriptor included in readback',()=>assert.ok(source.includes('descriptor=[Convert]::ToBase64String($descriptor)')));
test('invalid or closed handles denied',()=>assert.ok(source.includes('$null -eq $h -or $h.IsInvalid -or $h.IsClosed')));
test('remaining ABI fields checked',()=>assert.ok(source.includes('ABI_FIRST_FIELDS')));

test('system root owner exception bound to native final path and OS system directory',()=>{assert.ok(source.includes('[Environment]::SystemDirectory'));assert.ok(source.includes('$p -ieq $paths[0] -and $p -ieq $systemRoot'));assert.ok(source.includes('$isSystemRoot -and $raw.Owner.Value'));assert.ok(source.indexOf("throw 'FINAL_PATH'")<source.indexOf('$isSystemRoot='));});
test('inherit only ACE requires directory and inheritance flags',()=>{assert.ok(source.includes('if($leaf -or ($flags -band 3) -eq 0)'));assert.ok(source.includes('if(($flags -band (-bnot 31)) -ne 0)'));assert.ok(source.indexOf('$ace.IsCallback')<source.indexOf('if(($flags -band 8)'));});
test('root creation exception preserves global mask',()=>{assert.ok(source.includes('(-bnot ([int]$mask))'));assert.ok(source.includes('if(Test-RootCreateException $isSystemRoot $raw.Owner.Value $ace){continue}'));});

const rootPolicySetup=parse+"$f=@($ast.FindAll({param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq 'Test-RootCreateException'},$true));if($f.Count -ne 1){throw 'FUNCTION_COUNT'};. ([ScriptBlock]::Create($f[0].Extent.Text));$owner='S-1-5-80-956008885-3418522649-1831038044-1853292631-2271478464';";
for(const [name,root,owner,sid,flags,mask,qualifier,callback,expected] of [
 ['exact',true,true,'S-1-5-11',0,4,'AccessAllowed',false,true],
 ['nonroot',false,true,'S-1-5-11',0,4,'AccessAllowed',false,false],
 ['owner',true,false,'S-1-5-11',0,4,'AccessAllowed',false,false],
 ['principal',true,true,'S-1-1-0',0,4,'AccessAllowed',false,false],
 ['flags',true,true,'S-1-5-11',3,4,'AccessAllowed',false,false],
 ['deny',true,true,'S-1-5-11',0,4,'AccessDenied',false,false],
 ['callback',true,true,'S-1-5-11',0,4,'AccessAllowed',true,false],
 ...[2,64,256,65536,262144,524288,1073741824,268435456].map(bit=>['extra bit '+bit,true,true,'S-1-5-11',0,4|bit,'AccessAllowed',false,false])
])test('Windows root creation exception '+name,{skip:process.platform!=='win32'},()=>{
 const script=rootPolicySetup+"$ace=[Security.AccessControl.CommonAce]::new([Security.AccessControl.AceFlags]"+flags+",[Security.AccessControl.AceQualifier]::"+qualifier+","+mask+",[Security.Principal.SecurityIdentifier]::new('"+sid+"'),$"+callback+",$null);$result=Test-RootCreateException $"+root+" "+(owner?"$owner":"'S-1-5-18'")+" $ace;if($result -ne $"+expected+"){throw 'POLICY_RESULT'};'POLICY_OK'";
 assert.equal(windowsCheck(script),'POLICY_OK');
});
