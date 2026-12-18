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
test('all imports exact Winapi',()=>{const imports=source.match(/\[DllImport\([^\n]+/g);assert.equal(imports.length,10);for(const i of imports){assert.match(i,/ExactSpelling=true/);assert.match(i,/CallingConvention=CallingConvention.Winapi/);}});
test('BOOL explicitly marshalled',()=>assert.match(source,/\[return: MarshalAs\(UnmanagedType.Bool\)\]/));
test('descriptor release checked',()=>assert.match(source,/finally \{if\(p!=IntPtr.Zero && LocalFree\(p\)!=IntPtr.Zero\)throw/));

test('privilege gate precedes native open',()=>{assert.ok(source.indexOf('[StartupNative]::ValidatePrivileges()')>0);assert.ok(source.indexOf('[StartupNative]::ValidatePrivileges()')<source.indexOf('[StartupNative]::CreateFileW('));});
test('backup and restore privileges checked',()=>{assert.match(source,/SeBackupPrivilege/);assert.match(source,/SeRestorePrivilege/);assert.match(source,/attributes&2/);assert.match(source,/TOKEN_PRIVILEGE_ENABLED/);});
test('token query fails closed on malformed layout',()=>assert.match(source,/4L\+12L\*count!=actual/));
test('token query memory released',()=>assert.match(source,/finally\{Marshal.FreeHGlobal\(b\);\}/));
test('token handle scoped',()=>assert.match(source,/using\(token\)/));
