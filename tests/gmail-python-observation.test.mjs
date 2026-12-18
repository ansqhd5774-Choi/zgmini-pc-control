import test from 'node:test';
import assert from 'node:assert/strict';
import {observationSource,validateObservation,observeApprovedPython,OBSERVATION_SCHEMA} from '../tools/gmail-python-observation.mjs';
import {PYTHON_PATH} from '../tools/gmail-python-pin-contract.mjs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
const pin='a'.repeat(64);
const fixture=()=>({schema:OBSERVATION_SCHEMA,path:PYTHON_PATH,sha256:pin,version:'3.15.150',versionKind:'PE_PRODUCT_VERSION',volume:'12345678',fileId:'1234567890abcdef',links:1});
test('strict observation receipt accepted and frozen',()=>assert.ok(Object.isFrozen(validateObservation(fixture(),pin))));
for(const [key,value] of Object.entries({schema:'wrong',path:'other',sha256:'b'.repeat(64),version:'3.14.0',versionKind:'EXECUTED',volume:'bad',fileId:'0000000000000000',links:2,extra:true}))test('reject '+key,()=>assert.equal(validateObservation({...fixture(),[key]:value},pin),null));
test('missing receipt field rejected',()=>{const f=fixture();delete f.links;assert.equal(validateObservation(f,pin),null);});
test('invalid pin rejected without spawn',async()=>assert.equal(await observeApprovedPython('bad'),null));
test('generated source retains lock and ABI checks',()=>{const s=observationSource();for(const v of ['Marshal.SizeOf(typeof(Identity))!=52','i.links!=1','0x80000000u,1','IDENTITY_CHANGED','PE_PRODUCT_VERSION','PIN_MISMATCH'])assert.ok(s.includes(v),v);assert.ok(!s.includes('[Console]::ReadLine()'));});
test('Windows PowerShell parser accepts generated observation source',{skip:process.platform!=='win32'},()=>{
 const exe=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const command='$tokens=$null;$errors=$null;[void][System.Management.Automation.Language.Parser]::ParseInput([Console]::In.ReadToEnd(),[ref]$tokens,[ref]$errors);if($errors.Count){$errors|Out-String|Write-Error;exit 1}';
 const r=spawnSync(exe,['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(command,'utf16le').toString('base64')],{input:observationSource(),encoding:'utf8',timeout:20000});
 assert.equal(r.status,0,JSON.stringify({error:r.error?.message,stderr:r.stderr}));
});

test('release version is not numeric PE product version',()=>assert.equal(validateObservation({...fixture(),version:'3.15.0'},pin),null));
test('adjacent numeric PE build rejected',()=>assert.equal(validateObservation({...fixture(),version:'3.15.151'},pin),null));
