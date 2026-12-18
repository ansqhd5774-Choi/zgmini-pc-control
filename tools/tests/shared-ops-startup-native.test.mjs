import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../shared-ops-startup-native.ps1',import.meta.url),'utf8');
for(const name of ['CreateFileW','GetFinalPathNameByHandleW','GetFileInformationByHandle','GetSecurityInfo','LocalFree'])test('native declaration '+name,()=>assert.match(source,new RegExp('extern[^;]*'+name)));
test('native handles retained until readback',()=>assert.match(source,/\$handles\.Add\(\$h\)/));
test('native cleanup',()=>assert.match(source,/finally\{for\(\$j=\$handles.Count-1/));
