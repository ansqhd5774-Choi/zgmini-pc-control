import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const source=fs.readFileSync(new URL('../tools/operator-packets/VERIFY_ALPACA_NATIVE_MANIFEST_1786.ps1',import.meta.url),'utf8');
test('fixed three paths and no operational commands',()=>{
 assert.deepEqual([...source.matchAll(/'scripts\/pc-writer\/([^']+\.mjs)'/g)].map(m=>m[1]),['quota-fetch.mjs','sector-fear-greed-r3-etf-incremental.mjs','sector-provisional-cycle.mjs']);
 assert.doesNotMatch(source,/\b(?:Set-Content|Out-File|Remove-Item|Invoke-WebRequest|Invoke-RestMethod|Start-Process)\b/i);
});
test('failure paths precede PASS',()=>{
 for(const code of ['MANIFEST_HASH_MISMATCH','REQUIRED_NATIVE_FILE_UNVERIFIED','CONFIG_CHANGED_DURING_CHECK','NATIVE_FILE_CHANGED_DURING_CHECK']) assert.ok(source.indexOf("throw '"+code+"'")>=0 && source.indexOf("throw '"+code+"'")<source.indexOf("$Report.status = 'PASS'"));
});
test('PowerShell parser when available',{skip:process.platform!=='win32'},()=>{
 const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$tokens=$null; $errors=$null; [void][System.Management.Automation.Language.Parser]::ParseInput([Console]::In.ReadToEnd(),[ref]$tokens,[ref]$errors); if($errors.Count){$errors | Out-String | Write-Output; exit 1}"],{input:source,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr+result.stdout);
});
