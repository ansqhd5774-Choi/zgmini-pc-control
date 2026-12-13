import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {inspectSecDirectoryD1Readback} from '../controller/sec-directory-d1-readback-readonly.mjs';
const operation='sec-directory-d1-readback-readonly';
test('A-grade operation is explicitly registered and dispatched',()=>{
 const config=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 const dispatch=fs.readFileSync(new URL('../controller/operations.mjs',import.meta.url),'utf8');
 assert.deepEqual(config.operations[operation],{grade:'A',timeoutSeconds:90,resource:'light'});
 assert.ok(dispatch.includes("request.operation==='"+operation+"'"));
 assert.ok(dispatch.includes('inspectSecDirectoryD1Readback(dataRoot)'));
});
test('SEC reader pins both parsers and all transitive dependencies',()=>{
 const source=fs.readFileSync(new URL('../controller/sec-directory-d1-readback-readonly.mjs',import.meta.url),'utf8');
 for(const file of ['lib/ionq-submissions-public.mjs','lib/company-public-directory.mjs','lib/company-security-identity.mjs','lib/company-detail-route.mjs'])assert.ok(source.includes(file),file);
 assert.ok(source.includes('approvedIonqNative(dataRoot,config,fileSystem)'));
 assert.ok(source.includes('verifyPinned(relative)'));
 assert.ok(source.includes('for(const [relative,expected] of pinnedFiles)'));
 assert.ok(!source.includes('remote.request('));
});
test('reader fails closed before filesystem or remote access for invalid root',async()=>{
 const result=await inspectSecDirectoryD1Readback('');
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'SEC_DATA_ROOT_INVALID');
 assert.equal(result.d1Writes,0);assert.equal(result.providerCalls,0);
});
test('reader fails closed without approved Native config',async()=>{
 const result=await inspectSecDirectoryD1Readback('/__zgmini_missing_2292__');
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.d1Writes,0);assert.equal(result.operationalWrites,0);
});

test('Native manifest schema, source and root are checked before parser import',()=>{
 const source=fs.readFileSync(new URL('../controller/sec-directory-d1-readback-readonly.mjs',import.meta.url),'utf8');
 assert.ok(source.includes("manifest?.schema!=='ZGMINI_NATIVE_CORE_RELEASE_V1'"));
 assert.ok(source.includes('manifest.source!==config.coreRelease.source'));
 assert.ok(source.includes('manifest.requestId!==config.coreRelease.requestId'));
 assert.ok(source.includes("path.relative(root,path.resolve(manifest.root??''))!==''"));
 assert.ok(source.indexOf('SEC_MANIFEST_IDENTITY_INVALID')<source.indexOf('for(const dependency of DEPENDENCIES)'));
 assert.ok(source.indexOf('for(const [relative] of FILES)verifyPinned(relative)')<source.indexOf('const mod=await import('));
});

test('operator preflight is fixed read-only Native four-file pin inventory',()=>{
 const source=fs.readFileSync(new URL('../tools/operator-packets/VERIFY_SEC_NATIVE_MANIFEST_2292.ps1',import.meta.url),'utf8');
 for(const p of ['lib/ionq-submissions-public.mjs','lib/company-public-directory.mjs','lib/company-security-identity.mjs','lib/company-detail-route.mjs'])assert.ok(source.includes(p),p);
 assert.ok(source.includes('Get-FileHash'));
 assert.ok(source.includes('manifestSha256Matches'));
 assert.ok(source.includes('manifestIdentityMatches'));
 assert.ok(source.includes("status = 'STATE_UNKNOWN'"));
 for(const unsafe of ['Invoke-WebRequest','Invoke-RestMethod','Set-Content','Out-File','Remove-Item','New-Item','Copy-Item','Move-Item','Start-Process','git push','gh api'])assert.ok(!source.includes(unsafe),unsafe);
});

test('operator preflight rejects reparse paths and manifest drift',()=>{
 const source=fs.readFileSync(new URL('../tools/operator-packets/VERIFY_SEC_NATIVE_MANIFEST_2292.ps1',import.meta.url),'utf8');
 assert.ok(source.includes('[IO.FileAttributes]::ReparsePoint'));
 assert.ok(source.includes("'NATIVE_PATH_REDIRECTED'"));
 assert.ok(source.includes("'MANIFEST_CHANGED_DURING_CHECK'"));
 assert.ok(source.includes("foreach ($Directory in $FixedDirs)"));
 assert.ok(source.includes("Get-FileHash -LiteralPath $ManifestPath -Algorithm SHA256"));
});

test('operator preflight covers all ten approved Native files and config drift',()=>{
 const source=fs.readFileSync(new URL('../tools/operator-packets/VERIFY_SEC_NATIVE_MANIFEST_2292.ps1',import.meta.url),'utf8');
 for(const p of [
  'lib/ionq-filing-public.mjs','lib/ionq-financial-history-public.mjs',
  'lib/ionq-supplemental-public.mjs','scripts/pc-writer/d1.mjs',
  'scripts/pc-writer/d1-transient.mjs','scripts/pc-writer/d1-diagnostics.mjs'
 ])assert.ok(source.includes(p),p);
 assert.ok(source.includes("'SEC_NATIVE_TEN_FILES_PIN_VERIFIED'"));
 assert.ok(source.includes("'CONFIG_CHANGED_DURING_CHECK'"));
});

test('operator preflight rechecks complete config and every Native pin before PASS',()=>{
 const source=fs.readFileSync(new URL('../tools/operator-packets/VERIFY_SEC_NATIVE_MANIFEST_2292.ps1',import.meta.url),'utf8');
 assert.ok(source.includes('$InitialConfigHash'));
 assert.ok(source.includes("'CONFIG_CHANGED_DURING_CHECK'"));
 assert.ok(source.includes("'NATIVE_FILE_CHANGED_DURING_CHECK'"));
 assert.ok(source.includes('foreach ($Entry in $Report.files)'));
 const recheck=source.indexOf('foreach ($Entry in $Report.files)');
 const pass=source.indexOf("$Report.status = 'PASS'");
 assert.ok(recheck>0&&pass>recheck);
});

test('Native manifest identity binds selected requestId in both reader and operator preflight',()=>{
 const reader=fs.readFileSync(new URL('../controller/sec-directory-d1-readback-readonly.mjs',import.meta.url),'utf8');
 const preflight=fs.readFileSync(new URL('../tools/operator-packets/VERIFY_SEC_NATIVE_MANIFEST_2292.ps1',import.meta.url),'utf8');
 assert.ok(reader.includes('manifest.requestId!==config.coreRelease.requestId'));
 assert.ok(preflight.includes('$Manifest.requestId -ceq $Selector.requestId'));
});

test('operator Native preflight rejects globally duplicated inventory paths',()=>{
 const source=fs.readFileSync(new URL('../tools/operator-packets/VERIFY_SEC_NATIVE_MANIFEST_2292.ps1',import.meta.url),'utf8');
 assert.ok(source.includes('[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)'));
 assert.ok(source.includes('$SeenPaths.Add($InventoryFile.path)'));
 assert.ok(source.includes('$Manifest.files.Count -gt 100000'));
 assert.ok(source.includes("'MANIFEST_INVENTORY_INVALID'"));
 assert.ok(source.indexOf('MANIFEST_INVENTORY_INVALID')<source.indexOf('foreach ($Relative in $Required)'));
});

test('operator preflight bounds config and manifest bytes before JSON parsing',()=>{
 const source=fs.readFileSync(new URL('../tools/operator-packets/VERIFY_SEC_NATIVE_MANIFEST_2292.ps1',import.meta.url),'utf8');
 assert.ok(source.includes('$ConfigInfo.Length -gt 131072'));
 assert.ok(source.includes('$ManifestInfo.Length -gt 33554432'));
 assert.ok(source.includes("'CONFIG_SIZE_INVALID'"));
 assert.ok(source.includes("'MANIFEST_SIZE_INVALID'"));
 assert.ok(source.indexOf('$ConfigInfo.Length -gt 131072')<source.indexOf('ConvertFrom-Json'));
 assert.ok(source.indexOf('$ManifestInfo.Length -gt 33554432')<source.lastIndexOf('ConvertFrom-Json'));
});

test('operator validates closure metadata and rejects unsafe global Native inventory paths',()=>{
 const source=fs.readFileSync(new URL('../tools/operator-packets/VERIFY_SEC_NATIVE_MANIFEST_2292.ps1',import.meta.url),'utf8');
 assert.ok(source.includes("$Manifest.executionConfigSha256 -cnotmatch '^[a-f0-9]{64}$'"));
 assert.ok(source.includes("$Manifest.closureSha256 -cnotmatch '^[a-f0-9]{64}$'"));
 assert.ok(source.includes("'MANIFEST_CLOSURE_METADATA_INVALID'"));
 assert.ok(source.includes("$InventoryFile.path -match '(^|/)"));
 assert.ok(source.includes("$InventoryFile.sha256 -cnotmatch '^[a-f0-9]{64}$'"));
 assert.ok(source.includes("'MANIFEST_INVENTORY_INVALID'"));
});

test('Native ten-file preflight A is registered, dispatched, and never calls D1',async()=>{
 const config=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 const dispatch=fs.readFileSync(new URL('../controller/operations.mjs',import.meta.url),'utf8');
 const source=fs.readFileSync(new URL('../controller/sec-directory-d1-readback-readonly.mjs',import.meta.url),'utf8');
 assert.deepEqual(config.operations['sec-native-ten-file-preflight-readonly'],{grade:'A',timeoutSeconds:90,resource:'light'});
 assert.ok(dispatch.includes("request.operation==='sec-native-ten-file-preflight-readonly'"));
 assert.ok(dispatch.includes('inspectSecDirectoryD1Readback(dataRoot,{preflightOnly:true})'));
 assert.ok(source.indexOf('if(preflightOnly===true)')<source.indexOf('const remote=client('));
 assert.ok(source.includes("filesChecked:10"));
 const invalid=await inspectSecDirectoryD1Readback('not-absolute',{preflightOnly:true});
 assert.equal(invalid.status,'STATE_UNKNOWN');
 assert.equal(invalid.code,'SEC_DATA_ROOT_INVALID');
 assert.equal(invalid.providerCalls,0);
 assert.equal(invalid.d1Writes,0);
 assert.equal(invalid.operationalWrites,0);
});
